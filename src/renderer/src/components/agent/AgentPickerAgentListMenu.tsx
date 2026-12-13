// A picker's agent list: each agent on its own row with its own icon, its models in the submenu
// beside it. The shape the tab bar's "+" menu has, so a bot's agent picker reads the same.
import { ChevronRight } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { Command, CommandList } from '@/components/ui/command'
import {
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { AgentPickerModelRow } from './AgentPickerModelRow'
import { agentLaunchSetupModelRows } from './agent-launch-setup-option-rows'
import { useAgentLaunchSetupState } from './agent-launch-setup-state'
import type {
  AgentPickerDraft,
  AgentPickerEntry
} from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { agentPickerDraft } from '../../../../shared/agent-launch/picker/agent-launch-picker'

type Agent = AgentPickerEntry['agent']

/** One agent's models, as the submenu beside its row. */
function AgentModelSubmenu({
  entry,
  draft,
  currentModel,
  onPick
}: {
  entry: AgentPickerEntry
  /** The form's own draft for this agent, so a model pick keeps its other choices. */
  draft: AgentPickerDraft | undefined
  currentModel: string | undefined
  onPick: (agent: Agent, draft: AgentPickerDraft) => void
}): React.JSX.Element {
  const t = useTranslate()
  const state = useAgentLaunchSetupState(entry, draft ?? agentPickerDraft(entry), false, false)
  const rows = agentLaunchSetupModelRows(state.models, state.currentModel, '', false, false)
  const models = rows.rows
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger variant="launch-row" hideChevron>
        <span className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-[13px] font-medium">
          <AgentIcon agent={entry.agent} size={14} />
          <span className="min-w-0 flex-1 truncate text-left">{entry.label}</span>
        </span>
        <span className="flex shrink-0 items-center pr-1 text-muted-foreground">
          <ChevronRight className="size-3.5" />
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        variant="picker"
        className="flex w-72 min-w-0 flex-col"
        aria-label={entry.label}
      >
        <Command shouldFilter={false} surface="inline" density="model">
          <CommandList className="max-h-64 scroll-py-0">
            {models.length ? (
              models.map((model) => (
                <AgentPickerModelRow
                  key={model.id}
                  value={model.id}
                  label={model.label}
                  detail={rows.details.get(model.id)}
                  legacy={Boolean(model.legacy)}
                  current={currentModel === model.id}
                  onSelect={() =>
                    onPick(entry.agent, {
                      agent: entry.agent,
                      surface: entry.defaultSurface,
                      choices: { ...draft?.choices, model: model.id }
                    })
                  }
                />
              ))
            ) : (
              <span className="px-3 py-2 text-xs text-muted-foreground">
                {t('agentPicker.noModels', 'No models match your search.')}
              </span>
            )}
          </CommandList>
        </Command>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/**
 * The agents a form can pick, each with its models in a submenu: the agents the host has, in its
 * own order, each carrying its own icon.
 */
export function AgentPickerAgentListMenu({
  entries,
  agent,
  value,
  onPick
}: {
  entries: readonly AgentPickerEntry[]
  /** The agent the form holds now. */
  agent: Agent | null
  /** The form's own draft for that agent, so a model pick keeps its other choices. */
  value?: AgentPickerDraft
  onPick: (agent: Agent, draft: AgentPickerDraft) => void
}): React.JSX.Element {
  const current = entries.find((entry) => entry.agent === agent)
  return (
    <Command shouldFilter={false} surface="inline" density="model">
      <CommandList className="max-h-72 scroll-py-0">
        {entries.map((entry) => (
          <AgentModelSubmenu
            key={entry.agent}
            entry={entry}
            draft={value?.agent === entry.agent ? value : undefined}
            currentModel={current?.agent === entry.agent ? value?.choices.model : undefined}
            onPick={onPick}
          />
        ))}
      </CommandList>
    </Command>
  )
}
