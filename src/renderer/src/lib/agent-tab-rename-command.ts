import type { AppState } from '@/store/types'
import type { TerminalTab } from '../../../shared/workspace-layout/terminal-tab-types'
import type { TerminalAgent } from '../../../shared/agent-status/identity/terminal-agent'
import { useAppStore } from '@/store'
import { getTerminalTabOwnerWorktreeId } from '@/store/terminals/ownership/terminal-tab-owner-index'
import { sendRuntimePtyInputVerified } from '@/runtime/hosted-terminals/input/runtime-terminal-verified-input'
import { parsePaneKey } from '../../../shared/workspace-layout/stable-pane-id'
import {
  typeAgentTuiCommand,
  type AgentTuiCommandWriteOutcome
} from '../../../shared/agent-launch/startup/agent-tui-command-typing'
import {
  buildAgentTabRenameCommand,
  buildAgentTabRestartCommands
} from '../../../shared/agent-tab-rename-command'

const CODEARTS_TUI_EXIT_KEY = '\x03'

export const codeartsRestartTiming = {
  settleMs: 1_500,
  exitRetryMs: 2_000,
  pollMs: 200,
  exitTimeoutMs: 10_000
}

export function requestAgentTabRenameCommand(tabId: string, title: string | null): void {
  const state = useAppStore.getState()
  if (state.settings?.agentTabRenameSendsSlashCommand !== true || !title) {
    return
  }
  const ownerWorktreeId = getTerminalTabOwnerWorktreeId(state.tabsByWorktree, tabId)
  const tab = ownerWorktreeId
    ? state.tabsByWorktree[ownerWorktreeId]?.find((entry) => entry.id === tabId)
    : undefined
  if (!tab?.ptyId) {
    return
  }
  const agent = runningAgentOfTab(state, tab)
  const command = buildAgentTabRenameCommand(title, agent)
  if (command) {
    void sendRenameThenRestart(tab.ptyId, agent, command)
  }
}

function runningAgentOfTab(state: AppState, tab: TerminalTab): TerminalAgent | undefined {
  for (const [paneKey, entry] of Object.entries(state.paneForegroundAgentByPaneKey ?? {})) {
    if (parsePaneKey(paneKey)?.tabId === tab.id && entry.agent && !entry.shellForeground) {
      return entry.agent
    }
  }
  return tab.launchAgent
}

async function sendRenameThenRestart(
  ptyId: string,
  agent: TerminalAgent | undefined,
  command: string
): Promise<void> {
  const outcome = await sendCommandToPty(ptyId, command)
  const resumeCommands = buildAgentTabRestartCommands(agent)
  if (outcome !== 'accepted' || resumeCommands.length === 0) {
    return
  }
  try {
    if (!(await quitAgentTui(ptyId))) {
      return
    }
    for (const resume of resumeCommands) {
      await sendCommandToPty(ptyId, resume)
    }
  } catch (error) {
    console.warn('[agent-tab-rename] failed to restart the agent:', describeError(error))
  }
}

async function quitAgentTui(ptyId: string): Promise<boolean> {
  await delay(codeartsRestartTiming.settleMs)
  await writeRawKey(ptyId, CODEARTS_TUI_EXIT_KEY)
  const startedAt = Date.now()
  let retried = false
  while (Date.now() - startedAt < codeartsRestartTiming.exitTimeoutMs) {
    await delay(codeartsRestartTiming.pollMs)
    const foreground = await readForegroundProcess(ptyId)
    if (foreground && !foreground.toLowerCase().includes('codearts')) {
      return true
    }
    if (!retried && Date.now() - startedAt >= codeartsRestartTiming.exitRetryMs) {
      retried = true
      await writeRawKey(ptyId, CODEARTS_TUI_EXIT_KEY)
    }
  }
  return false
}

async function readForegroundProcess(ptyId: string): Promise<string | null> {
  try {
    return (await window.api.pty.getForegroundProcess(ptyId)) ?? null
  } catch {
    return null
  }
}

async function writeRawKey(ptyId: string, key: string): Promise<void> {
  await sendRuntimePtyInputVerified(ptyId, key, 'driving')
}

async function sendCommandToPty(
  ptyId: string,
  command: string
): Promise<AgentTuiCommandWriteOutcome> {
  try {
    return await typeAgentTuiCommand({
      command,
      write: async (key) =>
        (await sendRuntimePtyInputVerified(ptyId, key, 'driving')) ? 'accepted' : 'rejected'
    })
  } catch (error) {
    console.warn('[agent-tab-rename] failed to send rename command:', describeError(error))
    return 'rejected'
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
