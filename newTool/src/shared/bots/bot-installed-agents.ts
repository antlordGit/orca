// The agents a bot can be set to on the host it runs on, as its agent picker lists them: the
// agents that host has installed (its CLI probes) plus the ones whose chat program runs there
// without their CLI. The bot runs its agent on that host, so this is that host's list.
import type { TuiAgent } from '../agent-launch/catalog/tui-agent'
import { orderAgentLaunchPickerAgents } from '../agent-launch/picker/agent-launch-picker-rows'
import type { NewTabAgentMenuRow } from '../agent-launch/picker/agent-launch-picker-rows'
import { BOT_AGENTS, type BotAgent } from '../bot-types'

/** What the host reported about its agents. */
export type BotInstalledAgentFacts = {
  /** The host's agent menu rows: what it can run there, and how. */
  rows: readonly NewTabAgentMenuRow[]
  /** The host's default agent, which leads the list when it is among them. */
  defaultAgent?: TuiAgent | 'blank' | null
  /** Agents turned off in the host's Agent settings; never offered. */
  disabledAgents?: Iterable<unknown> | null
}

/**
 * The agents a bot can be set to on its host, in the host's own order: its default first, then the
 * rest as the launcher orders them. A bot's current agent always leads, so a bot can keep an agent
 * the host no longer lists.
 *
 * The host's own list, never this computer's: a bot on a paired host keeps the agents it can run
 * there. Only agents with a native chat qualify, since a bot is a native chat and could not run
 * anything else: an agent the host lists as a CLI only (CodeArts, MiniMax Code and Claude Agent
 * Teams have no native chat runtime) is left out, though the Settings › Agents page still lists it
 * as installed.
 */
export function botInstalledAgents(facts: BotInstalledAgentFacts, current?: BotAgent): BotAgent[] {
  const unavailable = new Set<TuiAgent>()
  const installed = new Set<TuiAgent>()
  for (const row of facts.rows) {
    if (row.kind === 'chat-unavailable') {
      // Its chat cannot start there, so a bot cannot run it either.
      unavailable.add(row.agent)
      continue
    }
    if (row.kind === 'chat' && row.setup) {
      // The row only offers to install the agent first; it is not installed there.
      continue
    }
    if (row.kind === 'cli' && row.chat !== true) {
      // A CLI the host runs, with no chat of its own: the bot's chats could not start it.
      continue
    }
    installed.add(row.agent)
  }
  const offered = orderAgentLaunchPickerAgents(
    facts.defaultAgent ?? null,
    [...installed].filter((agent) => !unavailable.has(agent)),
    facts.disabledAgents ?? null
  ).filter((agent): agent is BotAgent => BOT_AGENTS.includes(agent as BotAgent))
  if (!current || offered.includes(current)) {
    return offered
  }
  return [current, ...offered]
}
