import { beforeEach, describe, expect, it, vi } from 'vitest'
import { codeartsRestartTiming, requestAgentTabRenameCommand } from './agent-tab-rename-command'

type StoreState = {
  settings: { agentTabRenameSendsSlashCommand: boolean }
  tabsByWorktree: Record<string, unknown[]>
  paneForegroundAgentByPaneKey: Record<string, unknown>
}

const storeState = vi.hoisted<StoreState>(() => ({
  settings: { agentTabRenameSendsSlashCommand: true },
  tabsByWorktree: {},
  paneForegroundAgentByPaneKey: {}
}))
const LEAF = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

const writeAccepted = vi.hoisted(() =>
  vi.fn<(ptyId: string, data: string, kind: string) => Promise<boolean>>(async () => true)
)
const foregroundProcess = vi.hoisted(() => vi.fn<() => Promise<string | null>>(async () => 'zsh'))

vi.mock('@/store', () => ({
  useAppStore: Object.assign(
    (selector: (state: typeof storeState) => unknown) => selector(storeState),
    {
      getState: () => storeState
    }
  )
}))

vi.mock('@/runtime/hosted-terminals/input/runtime-terminal-verified-input', () => ({
  sendRuntimePtyInputVerified: writeAccepted
}))

function tab(overrides: Record<string, unknown> = {}) {
  return { id: 'tab-1', ptyId: 'pty-1', launchAgent: 'claude', ...overrides }
}

function typedText(): string {
  return writeAccepted.mock.calls.map((call) => call[1]).join('')
}

/** Waits for the whole rename → quit → re-enter sequence, so no case leaks writes into the next. */
async function awaitRestartTyped(): Promise<void> {
  await vi.waitFor(
    () => {
      expect(typedText()).toContain('~/.codeartsdoer/bin/cs-rename --resume')
    },
    { timeout: 4000 }
  )
}

function foregroundCodearts() {
  storeState.tabsByWorktree = { 'wt-1': [tab({ launchAgent: undefined })] }
  storeState.paneForegroundAgentByPaneKey = {
    [`tab-1:${LEAF}`]: { agent: 'codearts', agentEvidence: 'process-read', shellForeground: false }
  }
}

describe('requestAgentTabRenameCommand', () => {
  beforeEach(() => {
    writeAccepted.mockClear()
    foregroundProcess.mockClear()
    foregroundProcess.mockResolvedValue('zsh')
    Object.assign(globalThis, {
      window: { api: { pty: { getForegroundProcess: foregroundProcess } } }
    })
    storeState.settings = { agentTabRenameSendsSlashCommand: true }
    storeState.tabsByWorktree = { 'wt-1': [tab()] }
    storeState.paneForegroundAgentByPaneKey = {}
    codeartsRestartTiming.settleMs = 0
    codeartsRestartTiming.exitRetryMs = 0
    codeartsRestartTiming.pollMs = 1
    codeartsRestartTiming.exitTimeoutMs = 20
  })

  it('types the slash command key by key and ends with Enter', async () => {
    requestAgentTabRenameCommand('tab-1', 'Build logs')

    await vi.waitFor(() => {
      expect(writeAccepted.mock.calls.at(-1)?.[1]).toBe('\r')
    })
    expect(typedText()).toContain('/rename Build logs')
  })

  it('stays silent while the setting is off', () => {
    storeState.settings = { agentTabRenameSendsSlashCommand: false }

    requestAgentTabRenameCommand('tab-1', 'Build logs')

    expect(writeAccepted).not.toHaveBeenCalled()
  })

  it('names a codearts session through its CLI, quoting the title', async () => {
    foregroundCodearts()

    requestAgentTabRenameCommand('tab-1', 'Build logs')

    await awaitRestartTyped()
    expect(typedText()).toContain("!~/.codeartsdoer/bin/cs-rename --restart 'Build logs'")
  })

  it('quits the codearts TUI and re-enters the session so the new title shows', async () => {
    foregroundCodearts()

    requestAgentTabRenameCommand('tab-1', 'Build logs')

    await awaitRestartTyped()
    expect(typedText()).toContain('\x03')
  })

  it('never types the resume command while the agent is still in the foreground', async () => {
    // Why fake timers: the quit loop polls the foreground process, so the wall clock decides the outcome.
    vi.useFakeTimers()
    try {
      foregroundCodearts()
      foregroundProcess.mockResolvedValue('codearts')

      requestAgentTabRenameCommand('tab-1', 'Build logs')

      await vi.advanceTimersByTimeAsync(5_000)
      expect(typedText()).toContain('\x03')
      expect(typedText()).not.toContain('--resume')
    } finally {
      vi.useRealTimers()
    }
  })

  it('stays silent once the foreground is back at the shell', () => {
    storeState.tabsByWorktree = { 'wt-1': [tab({ launchAgent: undefined })] }
    storeState.paneForegroundAgentByPaneKey = {
      [`tab-1:${LEAF}`]: { agent: 'claude', agentEvidence: 'process-read', shellForeground: true }
    }

    requestAgentTabRenameCommand('tab-1', 'Build logs')

    expect(writeAccepted).not.toHaveBeenCalled()
  })

  it('stays silent for a tab with no launched agent or no PTY', () => {
    storeState.tabsByWorktree = { 'wt-1': [tab({ launchAgent: undefined })] }
    requestAgentTabRenameCommand('tab-1', 'Build logs')
    storeState.tabsByWorktree = { 'wt-1': [tab({ ptyId: null })] }
    requestAgentTabRenameCommand('tab-1', 'Build logs')

    expect(writeAccepted).not.toHaveBeenCalled()
  })
})
