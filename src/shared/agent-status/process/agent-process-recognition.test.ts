import { describe, expect, it } from 'vitest'
import {
  isExpectedAgentProcess,
  isRecognizedAgentType,
  recognizeAgentProcess
} from './agent-process-recognition'

describe('custom agent process recognition', () => {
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
