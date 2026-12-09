import { describe, expect, it } from 'vitest'
import {
  isExpectedAgentProcess,
  isRecognizedAgentType,
  recognizeAgentProcess,
  recognizeAgentProcessFromCommandLine
} from './agent-process-recognition'

// Process tables flatten argv, so inline source and script arguments appear as bare tokens.
it.each([
  ['python3 /Users/me/.local/share/uv/tools/kimi-cli/bin/kimi -m kimi-k2', 'kimi'],
  ['sh -c cd /work/codex && make', null],
  ['node server.js --root /Users/me/src/claude', null],
  ['pwsh -NoProfile -ExecutionPolicy Bypass -File C:\\bin\\claude.ps1', 'claude'],
  ['sh - /usr/local/bin/claude', 'claude'],
  ['bash -oe pipefail /usr/local/bin/claude', 'claude'],
  ['python3 -I -c import hermes_bootstrap; hermes_bootstrap.main()', 'hermes']
])('reads only the interpreter entrypoint of %s', (commandLine, agent) => {
  expect(recognizeAgentProcessFromCommandLine(commandLine)?.agent ?? null).toBe(agent)
})

describe('custom agent process recognition (fork)', () => {
  it('recognizes CodeBuddy foreground processes', () => {
    const codebuddy = { agent: 'codebuddy', processName: 'codebuddy' }

    expect(recognizeAgentProcess('codebuddy')).toEqual(codebuddy)
    expect(recognizeAgentProcess('/usr/local/bin/codebuddy')).toEqual(codebuddy)
    expect(
      recognizeAgentProcess(String.raw`C:\Users\dev\AppData\Roaming\npm\codebuddy.cmd`)
    ).toEqual(codebuddy)
    expect(isExpectedAgentProcess('/usr/local/bin/codebuddy', 'codebuddy')).toBe(true)
    expect(isRecognizedAgentType('codebuddy')).toBe(true)
  })

  it('recognizes CodeArts CLI foreground processes', () => {
    const codearts = { agent: 'codearts', processName: 'codearts' }
    expect(recognizeAgentProcess('codearts')).toEqual(codearts)
    expect(recognizeAgentProcess('/usr/local/bin/codearts')).toEqual(codearts)
    expect(
      recognizeAgentProcess(String.raw`C:\Users\dev\AppData\Roaming\npm\codearts.cmd`)
    ).toEqual(codearts)
    expect(isExpectedAgentProcess('/usr/local/bin/codearts', 'codearts')).toBe(true)
    expect(isRecognizedAgentType('codearts')).toBe(true)
  })
})
