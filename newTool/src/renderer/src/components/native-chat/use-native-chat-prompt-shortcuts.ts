import { useMemo } from 'react'
import { useAppStore } from '@/store'
import { listEnabledAgentPromptShortcuts } from '../../../../shared/agent-prompt-shortcuts'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'
import type { NativeChatPromptShortcut } from './NativeChatComposerShortcuts'

/** The enabled shortcuts saved for the agent this composer talks to; other agents get none. */
export function useNativeChatPromptShortcuts(
  agent: string | undefined
): NativeChatPromptShortcut[] {
  const saved = useAppStore((state) => state.settings?.agentPromptShortcuts)
  return useMemo(
    () => (isTuiAgent(agent) ? listEnabledAgentPromptShortcuts(saved, agent) : []),
    [agent, saved]
  )
}
