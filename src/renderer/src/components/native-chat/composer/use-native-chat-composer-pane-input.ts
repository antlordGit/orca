import { useCallback, useRef } from 'react'
import { useNativeChatComposerCaret } from './editor/use-native-chat-composer-caret'
import { useNativeChatComposerNotice } from './controls/use-native-chat-composer-notice'
import { useNativeChatComposerAppMenuSelection } from './focus/use-native-chat-composer-app-menu-selection'
import { useNativeChatComposerCommandPicker } from './pickers/use-native-chat-composer-command-picker'
import { useNativeChatComposerRecall } from '../drafts/use-native-chat-composer-recall'
import { useNativeChatLaunchDraftAdoption } from '../drafts/use-native-chat-launch-draft-adoption'
import { useNativeChatDraft } from '../drafts/use-native-chat-draft'
import { useNativeChatMobileHoldNotice } from '../host-access/use-native-chat-mobile-hold-notice'
import { useNativeChatComposerAttachments } from '../attachments/chips/use-native-chat-composer-attachments'
import { useNativeChatFileDrops } from '../attachments/intake/use-native-chat-file-drops'
import { useNativeChatSendLifecycle } from '../session/terminal/send/use-native-chat-send-lifecycle'
import { useNativeChatComposerMentions } from '../native-chat-composer-room'
import { useImeEnterGestureOwnership } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import type { AgentType } from '../../../../../shared/agent-status/contracts/agent-status-types'
import type { NativeChatComposerHandle } from './native-chat-composer-types'
import type { NativeChatComposerProps } from './native-chat-composer-types'
import type { NativeChatLaunchSeed } from '../drafts/native-chat-launch-seed'
import type { NativeChatComposerNotice } from './controls/native-chat-composer-notice'
import type { NativeChatRecallSource } from '../drafts/native-chat-sent-prompt-history'
import type { NativeChatStructuredComposerTransport } from './submit/native-chat-structured-composer-transport'
import type { NativeChatOptimisticSendOutcome } from '../session/terminal/delivery/native-chat-optimistic-send-outcome'

export type NativeChatComposerPaneInputArgs = {
  terminalTabId: string
  agent: AgentType
  paneKey: string
  /** Unsent-draft owner; defaults to paneKey, while structured chats share conversation scope. */
  draftScopeKey: string
  targetPtyId: string | null
  canSend: boolean
  unavailableHint?: string
  /** A prompt card owns the input region; the composer stays mounted but hidden. */
  inputOwnedByCard: boolean
  /** A launch workspace that has no session yet. */
  pending: boolean
  editSession: NativeChatComposerProps['editSession']
  launchPrompt: NativeChatComposerProps['launchPrompt']
  room: NativeChatComposerProps['room']
  structuredTransport: NativeChatStructuredComposerTransport | undefined
  launchSeed: NativeChatLaunchSeed | undefined
  recallSource: NativeChatRecallSource | undefined
  chatNotices: readonly NativeChatComposerNotice[] | undefined
  onOptimisticSendCanceled: NativeChatComposerProps['onOptimisticSendCanceled']
  optimisticSendOutcome: NativeChatOptimisticSendOutcome | undefined
}

/** The composer's input side: the draft, its caret, its picker and what the user attached. */
export function useNativeChatComposerPaneInput(args: NativeChatComposerPaneInputArgs) {
  const {
    terminalTabId,
    agent,
    paneKey,
    draftScopeKey,
    targetPtyId,
    canSend,
    unavailableHint,
    inputOwnedByCard,
    pending,
    editSession,
    launchPrompt,
    room,
    structuredTransport,
    launchSeed,
    recallSource,
    chatNotices,
    onOptimisticSendCanceled,
    optimisticSendOutcome
  } = args
  // Own drafts and attachments by pane/conversation so reconnect PTY replacement and UI mode changes cannot discard unsent input.
  const imeEnterGesture = useImeEnterGestureOwnership()
  const { draft, setDraft, flushDraftAppends } = useNativeChatDraft(
    draftScopeKey,
    imeEnterGesture.isComposing
  )
  const caretState = useNativeChatComposerCaret(draftScopeKey, draft.length)
  const { caret, setCaret, activeSuggestion, setActiveSuggestion } = caretState
  useNativeChatLaunchDraftAdoption({
    terminalTabId,
    agent,
    launchSeed,
    draft,
    setDraft,
    setCaret
  })
  const { notices, setNotice } = useNativeChatComposerNotice(
    chatNotices,
    useNativeChatMobileHoldNotice(structuredTransport ? null : targetPtyId, canSend),
    draftScopeKey,
    draft
  )
  const { textareaRef } = useNativeChatComposerAppMenuSelection(imeEnterGesture.isComposing)
  const recall = useNativeChatComposerRecall({
    draft,
    source: recallSource,
    inputRef: textareaRef,
    scopeKey: draftScopeKey
  })
  const { cancelPendingSends, trackPendingSend } = useNativeChatSendLifecycle(
    terminalTabId,
    targetPtyId,
    onOptimisticSendCanceled,
    { inputOwnedByCard, onPendingSendRetired: optimisticSendOutcome?.reject }
  )

  // Why inputOwnedByCard: the hidden field can still hold keyboard focus for a frame.
  const [hasPty, disabled] = structuredTransport
    ? [true, !canSend || unavailableHint !== undefined]
    : [targetPtyId !== null, targetPtyId === null || !canSend || inputOwnedByCard]
  const attachDisabled =
    disabled ||
    (structuredTransport?.runtime === 'remote' && structuredTransport.sessionPending === true)

  const { picker, orcaCommands, sideChat, sideChatOpening, sideChatSent } =
    useNativeChatComposerCommandPicker({
      mode: editSession ? 'edit' : launchPrompt || pending ? 'launch' : undefined,
      agent,
      terminalTabId,
      draftScopeKey: paneKey,
      draft,
      caret,
      recalledFromHistory: recall.active,
      disabled,
      isComposing: imeEnterGesture.isComposing,
      room,
      structuredTransport,
      editor: { textareaRef, setDraft, setCaret, setActiveSuggestion },
      setNotice
    })
  const mentions = useNativeChatComposerMentions(room, draft, picker, {
    terminalTabId,
    structuredWorktreeId: structuredTransport?.worktreeId,
    caret,
    notices
  })

  const resolveTarget = useCallback(
    () => (targetPtyId ? { ptyId: targetPtyId } : null),
    [targetPtyId]
  )

  const attachments = useNativeChatComposerAttachments({
    attachmentScopeKey: draftScopeKey,
    allowWithoutTarget: Boolean(structuredTransport),
    acceptsImages: structuredTransport?.acceptsImages !== false,
    imageReferences: Boolean(structuredTransport),
    caret,
    disabled,
    isComposing: imeEnterGesture.isComposing,
    resolveTarget,
    textareaRef,
    setCaret,
    setDraft,
    setNotice
  })
  const { imageAttachments, attachResolvedPaths, clearImageAttachments } = attachments

  const fileDrops = useNativeChatFileDrops({
    paneKey,
    draftScopeKey,
    targetPtyId,
    structuredTransport,
    terminalTabId,
    structuredWorktreeId: structuredTransport?.worktreeId,
    structuredSession: structuredTransport,
    disabled,
    attachResolvedPaths,
    pendingChips: attachments.pendingChips,
    setNotice
  })

  const localHandle = useRef<NativeChatComposerHandle>(null)
  const root = useRef<HTMLDivElement>(null)

  return {
    imeEnterGesture,
    draft,
    setDraft,
    flushDraftAppends,
    caret,
    setCaret,
    activeSuggestion,
    setActiveSuggestion,
    notices,
    setNotice,
    textareaRef,
    recall,
    resolveTarget,
    hasPty,
    disabled,
    attachDisabled,
    picker,
    orcaCommands,
    sideChat,
    sideChatOpening,
    sideChatSent,
    mentions,
    targetPtyId,
    inputOwnedByCard,
    attachments,
    imageAttachments,
    attachResolvedPaths,
    clearImageAttachments,
    fileDrops,
    localHandle,
    root,
    cancelPendingSends,
    trackPendingSend
  }
}

export type NativeChatComposerPaneInput = ReturnType<typeof useNativeChatComposerPaneInput>
