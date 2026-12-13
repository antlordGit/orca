import { forwardRef } from 'react'
import { NativeChatComposerDetails } from './controls/NativeChatComposerDetails'
import { NativeChatComposerField } from './editor/NativeChatComposerField'
import { NativeChatComposerRoomProvider } from '../NativeChatComposerRoomProvider'
import { useNativeChatComposerPaneInput } from './use-native-chat-composer-pane-input'
import { useNativeChatComposerPaneSend } from './use-native-chat-composer-pane-send'
import type * as C from './native-chat-composer-types'

type ComposerHandle = C.NativeChatComposerHandle

/** Send through the chat’s structured transport or verified PTY route, with agent-aware autocomplete and image handling. */
export const NativeChatComposerPane = forwardRef<ComposerHandle, C.NativeChatComposerProps>(
  function NativeChatComposerPane(
    {
      terminalTabId,
      room,
      editSession,
      paneKey,
      draftScopeKey = paneKey,
      targetPtyId,
      agent,
      canSend = true,
      unavailableHint,
      isWorking = false,
      isStopping = false,
      afterStop,
      onStop,
      escapeStops = true,
      onOptimisticSend,
      optimisticSendOutcome,
      onOptimisticSendCanceled,
      onSlashCommand,
      onSubmitted,
      answerCommandLocally,
      onSwitchToTerminal,
      launchSeed,
      structuredTransport,
      steerHead,
      recallSource,
      inputOwnedByCard = false,
      notices: chatNotices,
      workspacePending: pending = false,
      launchPrompt
    },
    ref
  ): React.JSX.Element {
    const input = useNativeChatComposerPaneInput({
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
    })
    const {
      imeEnterGesture,
      draft,
      activeSuggestion,
      textareaRef,
      hasPty,
      disabled,
      attachDisabled,
      picker,
      orcaCommands,
      sideChat,
      mentions,
      attachments,
      imageAttachments,
      fileDrops,
      root
    } = input

    const send = useNativeChatComposerPaneSend({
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
    })
    const {
      send: sendDraft,
      sendButton,
      goalMode,
      fieldOverrides,
      handleKeyDown,
      steerChord,
      interrupt,
      draftEvents,
      sessionOptions,
      contextUsageSummary,
      sendPromptShortcut,
      handlePasteEvent,
      dictation
    } = send

    const workspace = { terminalTabId, structuredTransport, isWorking }
    const workspaceFooter =
      editSession || launchPrompt ? undefined : <NativeChatComposerDetails {...workspace} />
    return (
      <div ref={root} data-native-chat-composer-scope={draftScopeKey}>
        <NativeChatComposerRoomProvider mentions={mentions}>
          <NativeChatComposerField
            draftScopeKey={draftScopeKey}
            positionTarget={editSession ? undefined : terminalTabId}
            textareaRef={textareaRef}
            sideChat={sideChat}
            draft={draft}
            disabled={disabled}
            hasPty={hasPty}
            canSend={canSend}
            placeholderHint={unavailableHint}
            idleHint={afterStop ? undefined : mentions.hint}
            autocomplete={mentions.autocomplete}
            mentionFiles={mentions.listed}
            activeSuggestion={mentions.activeIndex ?? activeSuggestion}
            notices={mentions.notices}
            imageAttachments={imageAttachments}
            numberImages={Boolean(structuredTransport)}
            attachmentEnvironmentId={structuredTransport?.runtimeEnvironmentId ?? undefined}
            {...sendButton}
            isWorking={isWorking}
            isStopping={isStopping}
            afterStop={afterStop}
            attachDisabled={attachDisabled}
            {...dictation}
            imeEnterGesture={imeEnterGesture}
            {...draftEvents}
            onKeyDown={handleKeyDown}
            onPaste={handlePasteEvent}
            pickerListboxId={picker.listboxId}
            onChoosePickerItem={goalMode.interceptPick(
              orcaCommands.interceptPick(picker.completeItem)
            )}
            goalMode={goalMode}
            onRetrySkills={picker.retrySkills}
            onChooseMentionFile={mentions.chooseMention}
            onRemoveImageAttachment={attachments.removeImageAttachment}
            onAttach={fileDrops.pickAttachments}
            onSend={sendDraft}
            steerPreview={steerChord.preview}
            onSteerPreview={steerChord.runPreview}
            onStop={interrupt}
            sessionOptionsSurface={sessionOptions.surface}
            sessionOptionsSnapshot={sessionOptions.snapshot}
            contextUsage={contextUsageSummary}
            sessionOptionsPickerRequest={structuredTransport?.optionPickerRequest ?? null}
            harnessSwitch={structuredTransport?.harnessSwitch ?? null}
            agent={agent}
            onSelectPromptShortcut={sendPromptShortcut}
            launchPrompt={launchPrompt}
            workspaceFooter={workspaceFooter}
            {...fieldOverrides}
          />
        </NativeChatComposerRoomProvider>
      </div>
    )
  }
)
