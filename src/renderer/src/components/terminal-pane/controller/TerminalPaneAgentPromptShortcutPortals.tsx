import { createPortal } from 'react-dom'
import { isTuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent-config'
import { TerminalAgentPromptShortcuts } from '../TerminalAgentPromptShortcuts'
import type { TerminalPaneController } from './use-terminal-pane-controller'

export function TerminalPaneAgentPromptShortcutPortals({
  controller
}: {
  controller: TerminalPaneController
}): React.JSX.Element | null {
  const {
    activePane,
    activePaneIsChatLeaf,
    effectiveChatViewMode,
    isActive,
    isRendererVisible,
    paneTransportsRef,
    tabAgentTypeByLeaf,
    tabId
  } = controller
  if (
    !isActive ||
    !isRendererVisible ||
    (effectiveChatViewMode && activePaneIsChatLeaf) ||
    !activePane
  ) {
    return null
  }
  const agent = tabAgentTypeByLeaf[activePane.leafId]
  if (!agent || !isTuiAgent(agent)) {
    return null
  }
  // Why a getter: the transport map lives in a ref, so it is read when a prompt is sent.
  const getTransport = () => paneTransportsRef.current.get(activePane.id)
  return createPortal(
    <TerminalAgentPromptShortcuts tabId={tabId} agent={agent} getTransport={getTransport} />,
    activePane.container,
    `terminal-agent-prompt-shortcuts-${activePane.id}`
  )
}
