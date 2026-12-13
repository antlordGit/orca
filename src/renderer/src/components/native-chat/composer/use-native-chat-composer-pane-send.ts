import { useNativeChatComposerHandle } from './editor/use-native-chat-composer-handle'
import { useNativeChatComposerInterrupt } from './submit/use-native-chat-composer-interrupt'
import { useNativeChatComposerKeyDown } from './editor/use-native-chat-composer-keydown'
import { useNativeChatComposerSubmit } from './submit/use-native-chat-composer-submit'
import { useNativeChatComposerSessionOptions } from './controls/use-native-chat-composer-session-options'
import { useNativeChatComposerEditSession } from '../queue/editing/use-native-chat-composer-edit-session'
import { useNativeChatContextUsageSummary } from '../usage/use-native-chat-context-usage-summary'
import { useNativeChatDraftEvents } from './editor/use-native-chat-draft-events'
import {
  useNativeChatDictation,
  nativeChatDictationFieldProps
} from './editor/use-native-chat-dictation'
import { useNativeChatPtyComposerSend } from './submit/use-native-chat-pty-composer-send'
import { useNativeChatSteerChordPreview } from './controls/use-native-chat-steer-chord-preview'
import { useNativeChatStructuredComposerSend } from './submit/use-native-chat-structured-composer-send'
import { nativeChatComposerSendState } from './submit/native-chat-composer-send-state'
import type { ForwardedRef } from 'react'
import type { AgentType } from '../../../../../shared/agent-status/contracts/agent-status-types'
import type { NativeChatComposerHandle } from './native-chat-composer-types'
import type { NativeChatComposerProps } from './native-chat-composer-types'
import type { NativeChatComposerPaneInput } from './use-native-chat-composer-pane-input'
import type { NativeChatLaunchSeed } from '../drafts/native-chat-launch-seed'
import type { NativeChatOptimisticSendOutcome } from '../session/terminal/delivery/native-chat-optimistic-send-outcome'
import type { NativeChatStructuredComposerTransport } from './submit/native-chat-structured-composer-transport'

export type NativeChatComposerPaneSendArgs = {
  input: NativeChatComposerPaneInput
  agent: AgentType
  terminalTabId: string
  paneKey: string
  /** Unsent-draft owner; defaults to paneKey, while structured chats share conversation scope. */
  draftScopeKey: string
  structuredTransport: NativeChatStructuredComposerTransport | undefined
  launchSeed: NativeChatLaunchSeed | undefined
  launchPrompt: NativeChatComposerProps['launchPrompt']
  editSession: NativeChatComposerProps['editSession']
  isWorking: boolean
  onStop: NativeChatComposerProps['onStop']
  escapeStops: boolean
  onOptimisticSend: NativeChatComposerProps['onOptimisticSend']
  optimisticSendOutcome: NativeChatOptimisticSendOutcome | undefined
  onSlashCommand: NativeChatComposerProps['onSlashCommand']
  onSubmitted: NativeChatComposerProps['onSubmitted']
  answerCommandLocally: NativeChatComposerProps['answerCommandLocally']
  onSwitchToTerminal: NativeChatComposerProps['onSwitchToTerminal']
  steerHead: NativeChatComposerProps['steerHead']
  /** A launch workspace that has no session yet. */
  pending: boolean
  /** The pane's own ref: its handle plus `submit`, which sends as Enter does. */
  ref: ForwardedRef<NativeChatComposerHandle>
}

/** The composer's send side: the editor handle it exposes, its sends, and what they offer. */
export function useNativeChatComposerPaneSend(args: NativeChatComposerPaneSendArgs) {
  const {
    input,
    agent,
    terminalTabId,
    paneKey,
    draftScopeKey,
    structuredTransport,
    launchSeed,
    launchPrompt,
    editSession,
    isWorking,
    onStop,
    escapeStops,
    onOptimisticSend,
    optimisticSendOutcome,
    onSlashCommand,
    onSubmitted,
    answerCommandLocally,
    onSwitchToTerminal,
    steerHead,
    pending,
    ref
  } = args
  const {
    imeEnterGesture,
    draft,
    setDraft,
    flushDraftAppends,
    caret,
    setCaret,
    activeSuggestion,
    setActiveSuggestion,
    setNotice,
    textareaRef,
    recall,
    resolveTarget,
    hasPty,
    disabled,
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
    fileDrops,
    localHandle,
    root,
    cancelPendingSends,
    trackPendingSend
  } = input
  const { classifySend, clearSkillOrigin, dismiss, handleDraftOrCaretChange, completeItem } = picker

  const handlePasteEvent = useNativeChatComposerHandle(localHandle, {
    resend: (text, imagePaths) => !structuredTransport && sendPty({ text, imagePaths }),
    attachmentScopeKey: draftScopeKey,
    acceptsImages: structuredTransport?.acceptsImages !== false,
    textareaRef,
    isComposing: imeEnterGesture.isComposing,
    caret,
    setDraft,
    setCaret,
    setActiveSuggestion,
    targetKey: JSON.stringify([
      paneKey,
      targetPtyId,
      structuredTransport?.sessionId,
      structuredTransport?.worktreeId,
      structuredTransport?.runtimeEnvironmentId
    ]),
    agent,
    disabled,
    resolveAttachmentOwner: fileDrops.resolveAttachmentOwner,
    attachCopiedFiles: fileDrops.attachExternalPaths,
    captureCopiedFiles: fileDrops.captureCopiedFiles,
    captureExternalPaths: fileDrops.captureExternalPaths,
    beginPendingImageAttachment: attachments.beginPendingImageAttachment,
    // Settles into the scope cache, which outlives a composer a prompt card unmounted.
    resolvePendingImageAttachment: attachments.pendingChips.resolve,
    revealPendingImageAttachment: attachments.revealPendingImageAttachment,
    dropPendingImageAttachment: attachments.dropPendingImageAttachment,
    pastedTextEditor: structuredTransport ? attachments.scopeEditor : null,
    setNotice
  })

  const dictation = useNativeChatDictation(textareaRef, disabled)
  // What option commands and PTY sends share to reach, and read, the agent's input line.
  const ptyCommandTarget = {
    agent,
    disabled,
    resolveTarget,
    onSlashCommand,
    onSubmitted,
    readTerminalDraft: launchSeed?.readTerminalDraft
  }
  const sessionOptions = useNativeChatComposerSessionOptions({
    ...ptyCommandTarget,
    terminalTabId,
    targetPtyId,
    onSwitchToTerminal,
    paneKey,
    structuredTransport
  })
  const contextUsageSummary = useNativeChatContextUsageSummary(structuredTransport)

  // What every send does to the box once it takes the draft.
  const draftEdits = { setDraft, setCaret, clearSkillOrigin }
  const sendStructured = useNativeChatStructuredComposerSend({
    agent,
    draftScopeKey,
    imageAttachments,
    structuredTransport,
    isComposing: imeEnterGesture.isComposing,
    classifySend,
    ...draftEdits
  })

  const ptyCommandRouting = {
    ...ptyCommandTarget,
    ...sessionOptions.ptyCommandRouting,
    answerCommandLocally,
    trackPendingSend,
    ...draftEdits,
    clearImageAttachments: attachments.clearImageAttachments,
    setNotice
  }
  const sendPty = useNativeChatPtyComposerSend({
    draftScopeKey,
    ...ptyCommandRouting,
    draft,
    imageAttachments,
    launchDraft: launchSeed?.launchDraft,
    launchDraftResolved: launchSeed?.launchDraftResolved === true,
    classifySend,
    onOptimisticSend,
    optimisticSendOutcome,
    terminalTabId
  })
  const { goalMode, ...submission } = useNativeChatComposerSubmit({
    agent,
    textareaRef,
    structuredTransport,
    draftScopeKey,
    draft,
    caret,
    imageAttachments,
    disabled,
    ...mentions.submitHold,
    sendPty,
    sendStructured,
    submitEmpty: launchPrompt?.onEmptySubmit,
    orcaCommands: pending || launchPrompt ? undefined : orcaCommands,
    setDraft,
    setCaret
  })

  const { sendHeld, ...sendButton } = nativeChatComposerSendState({
    agent,
    draft,
    messageDelivery: submission.messageDelivery,
    imageAttachments,
    pastedTextSaving: attachments.pastedTextSaving,
    disabled,
    structuredTransport,
    editSession,
    isWorking,
    canStop: hasPty && onStop !== undefined,
    orcaCommand: !pending && !launchPrompt && orcaCommands.matchesDraft(draft),
    goalMode: goalMode.active,
    ...mentions.sendHold,
    sideChatOpening: !pending && !launchPrompt && sideChatOpening(draft),
    sideChatSent: !pending && !launchPrompt && sideChatSent(draft)
  })

  const { send, chooseEditItem, fieldOverrides, dispatchPickerCommand } =
    useNativeChatComposerEditSession({
      editSession,
      root,
      handle: localHandle,
      ref,
      draftScopeKey,
      agent,
      disabled,
      sendHeld,
      ...picker,
      structuredTransport,
      sendStructured,
      ptyCommandRouting: { ...ptyCommandRouting, setActiveSuggestion },
      setNotice,
      submission: { ...submission, goalActive: goalMode.active }
    })

  const interrupt = useNativeChatComposerInterrupt({
    inert: inputOwnedByCard,
    cancelPendingSends,
    isWorking,
    onStop,
    resolveTarget
  })

  const handleKeyDown = useNativeChatComposerKeyDown({
    inputRef: textareaRef,
    autocomplete: mentions.autocomplete,
    mentionFiles: mentions.mentionFiles,
    completeMention: mentions.chooseMention,
    mentionKey: mentions.handleKey,
    activeSuggestion,
    draft,
    recall: editSession ? undefined : recall.recall,
    isComposing: imeEnterGesture.isComposing,
    completePickerItem: editSession ? chooseEditItem : goalMode.interceptPick(completeItem),
    dispatchPickerCommand: editSession
      ? chooseEditItem
      : goalMode.interceptPick(orcaCommands.interceptPick(dispatchPickerCommand)),
    dismissPicker: dismiss,
    interrupt: editSession?.cancel ?? (escapeStops ? interrupt : undefined),
    send,
    hasAttachments: imageAttachments.length > 0,
    ...(!editSession && steerHead ? { steerHead } : {}),
    chordSteersHead: sendButton.chordSteersHead,
    setActiveSuggestion: picker.navigateSuggestion,
    setDraft,
    setCaret
  })

  const pickerOpen = mentions.autocomplete.mode !== 'none'
  const steerChord = useNativeChatSteerChordPreview(root, sendButton, steerHead, send, pickerOpen)

  const draftEvents = useNativeChatDraftEvents({
    draft,
    setDraft,
    setCaret,
    setActiveSuggestion,
    handleDraftOrCaretChange,
    flushDraftAppends,
    flushPendingAttachments: attachments.flushPendingAttachments
  })

  return {
    send,
    sendButton,
    goalMode,
    fieldOverrides,
    handleKeyDown,
    steerChord,
    interrupt,
    draftEvents,
    sessionOptions,
    contextUsageSummary,
    sendPromptShortcut: submission.sendPromptShortcut,
    handlePasteEvent,
    dictation: nativeChatDictationFieldProps(dictation),
    sideChat
  }
}
