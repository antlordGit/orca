import { useCallback } from 'react'
import type { NativeChatPromptShortcut } from '../../NativeChatComposerShortcuts'
import type { NativeChatStructuredComposerSend } from './use-native-chat-structured-composer-send'
import type { NativeChatStructuredComposerTransport } from './native-chat-structured-composer-transport'

/** Sends a saved prompt to the agent without touching the draft the user is writing. */
export function useNativeChatPromptShortcutSend(args: {
  disabled: boolean
  /** Structured transport sends the prompt as a message; the PTY path sends it as a typed request. */
  sendStructured: NativeChatStructuredComposerSend
  sendPty: (retry?: { text: string; imagePaths?: string[] }) => boolean | void
  structuredTransport?: NativeChatStructuredComposerTransport
}): (shortcut: NativeChatPromptShortcut) => void {
  const { disabled, sendStructured, sendPty, structuredTransport } = args
  return useCallback(
    (shortcut: NativeChatPromptShortcut): void => {
      if (disabled) {
        return
      }
      if (structuredTransport) {
        void sendStructured(shortcut.content, [])
        return
      }
      sendPty({ text: shortcut.content })
    },
    [disabled, sendPty, sendStructured, structuredTransport]
  )
}
