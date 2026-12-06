# 自定义功能源码副本

本目录是当前分支相对 `upstream/main` 的自定义功能变更文件副本，保留原仓库相对路径；不含构建产物或 `node_modules`。文件内容与仓库中的对应文件一致，依赖的上游基础实现仍需结合原项目源码使用。

当前基线：已合并 `upstream/main`（`e78062c4015`）。上游在合并过程中把智能体配置、状态与设置拆分成多个子目录，因此本副本中的路径与更早的版本不同：旧的扁平路径（如 `src/shared/tui-agent-config.ts`、`src/renderer/src/lib/agent-catalog.tsx`、`src/renderer/src/components/settings/AgentsPane.tsx`）已删除，取而代之的是拆分后的新路径。

## 功能与来源

- Native Terminal Prompt Shortcuts：`src/shared/agent-prompt-shortcuts.ts`、`src/renderer/src/components/native-chat/use-native-chat-prompt-shortcuts.ts`、`src/renderer/src/components/native-chat/NativeChatComposerShortcuts.tsx`、`src/renderer/src/components/native-chat/native-chat-composer-field-props.ts`、`src/renderer/src/components/native-chat/composer/NativeChatComposerPane.tsx`、`src/renderer/src/components/native-chat/composer/submit/use-native-chat-composer-submit.ts`、`src/renderer/src/components/native-chat/composer/controls/NativeChatComposerActions.tsx`、`src/renderer/src/components/native-chat/composer/editor/NativeChatComposerField.tsx`、`src/renderer/src/components/terminal-pane/TerminalAgentPromptShortcuts.tsx`、`src/renderer/src/components/terminal-pane/controller/TerminalPaneAgentPromptShortcutPortals.tsx`、`src/renderer/src/components/terminal-pane/controller/TerminalPaneSurface.tsx`、相关设置组件及其变更文件。提交：`36528b4e553`。
  - 快捷项列表由 `useNativeChatPromptShortcuts` 从全局设置读取（只对 TUI 智能体生效），发送动作挂在 `useNativeChatComposerSubmit` 返回的 `sendPromptShortcut` 上：有结构化通道时走 `sendStructured`，否则走 PTY 的 `sendPty({ text })`。编辑消息、启动提示词与禁用状态下，快捷按钮不可用。
- CodeBuddy 支持：`src/shared/agent-launch/catalog/`（`tui-agent.ts`、`tui-agent-config.ts`、`tui-agent-selection.ts`、`tui-agent-display-names.ts`）、`src/shared/agent-status/identity/agent-kind.ts`、`src/shared/agent-status/presentation/agent-type-icon-agent.ts`、`src/shared/agent-status/presentation/agent-type-label.ts`、`src/shared/native-chat/input/commands/native-chat-slash-commands.ts`、`src/shared/skills/installation/skills-cli-agent-keys.ts`、`src/shared/telemetry/schemas/telemetry-property-schemas.ts`、本地化及相关测试变更文件。提交：`9ee7a8d6dfa`。
- CodeBuddy SVG 图标：`resources/app-icons/codeBuddy.svg`、`src/renderer/src/lib/agent-catalog/agent-catalog-entries-primary.ts`（旧版为 `src/renderer/src/components/status-bar/icons.tsx`，上游已移除该文件，改为 catalog 条目的 `iconUrl`）。提交：`6c4d7cb5877`。
- 终端提示词快捷栏手动拖动、CodeBuddy 菜单去重：`src/renderer/src/components/terminal-pane/TerminalAgentPromptShortcuts.tsx`、`src/renderer/src/assets/terminal.css`、`src/renderer/src/lib/agent-catalog/agent-catalog-entries-secondary.ts`。提交：`9750a359c33`。
- CodeArts Agent 接入（显示名称 CodeArts，命令和 ID 为 `codearts`）：`src/shared/agent-launch/catalog/` 各文件、`src/shared/agent-status/identity/agent-kind.ts`、`src/shared/agent-status/presentation/agent-type-icon-agent.ts`、`src/shared/telemetry/schemas/telemetry-property-schemas.ts`、`src/renderer/src/lib/agent-catalog/agent-catalog-entries-primary.ts`、`resources/app-icons/codearts.svg`、本地化及相关测试。提交：`432b33b8246`。
  - 上游已自带 `flag-prompt` 注入模式（`--prompt <文本>`），因此 CodeArts 直接用 `promptInjectionMode: 'flag-prompt'`，不再需要旧版的 `argvPromptFlag` 自定义字段。
- 改标签标题联动智能体会话：`src/shared/agent-tab-rename-command.ts`、`src/renderer/src/lib/agent-tab-rename-command.ts`、`src/renderer/src/components/tab-bar/terminal-tabs/use-sortable-tab-rename.ts`、`src/renderer/src/components/settings/agents/AgentsPane.tsx`、`src/renderer/src/components/settings/agent-tab-rename-slash-command-copy.ts`、`src/renderer/src/components/settings/agents/agents-search.ts`、`src/shared/settings/default-global-settings.ts`、`src/shared/settings/global-settings-base.ts`、`src/shared/rpc-contract/client-ui/client-settings-params.ts`、`src/renderer/src/store/slices/settings/create-settings-slice.ts` 及相关测试。提交：`c7b7b0535`。上游把全局设置拆成 `src/shared/settings/`，两个新开关（`agentPromptShortcuts`、`agentTabRenameSendsSlashCommand`）按上游的“功能模块自带设置类型”惯例写在 `src/shared/agent-prompt-shortcuts.ts` 与 `src/shared/agent-tab-rename-command.ts`，再由 `global-settings-base.ts` 组装进 `GlobalSettings`。
- CodeArts 会话改名脚本副本：`bin/cs-rename`，来源 `~/.codeartsdoer/bin/cs-rename`（逐字节一致，未随仓库提交改动）。改标题时 CodeArts 分支发送 `!~/.codeartsdoer/bin/cs-rename --restart '标题'`；脚本沿父进程链找到当前 pane 的 codearts 进程、从其 kernel 日志取出当前会话并直接改数据库，同时写下恢复信息，Orca 随后发 Ctrl+C 退出 TUI、确认回到 shell 后再发 `cs-rename --resume` 原地重进同一会话，**CodeArts 的 TUI 标题要重启后才会刷新**（`exit`/`/exit` 退不掉，只有 Ctrl+C 生效）。
- 浮动快捷命令入口（已由上游实现）：本分支原先在 `src/renderer/src/components/tab-bar/quick-commands/TabBarQuickCommandsButton.tsx`、`TabBarQuickCommandsMenu.tsx` 上预留的受控 `open` / `onOpenChange` 与 `floating` 开关，以及 `src/renderer/src/components/floating-terminal/trigger/floating-terminal-trigger-position.ts` 里的 `FLOATING_QUICK_COMMANDS_TRIGGER_POSITION_STORAGE_KEY`，上游现已自行实现等价能力，合并后本分支与上游一致，无需再单独维护。
- 门禁脚本（仅本 fork 的本地偏离）：`config/scripts/preflight/changed-checks/check-changed-code-quality.mjs` 把 `newTool/` 加入 `ROOT_CODE_QUALITY_IGNORED_PREFIXES`，避免本副本目录里的源码被重复扫描；这是上游没有的本地改动，不属于自定义功能本身。

这份副本包含上述提交实际变更的文件，不是可独立构建的完整应用；未修改仓库原有源码。

## 后续集成上游更新

上游后续提交不会自动包含本目录中的自定义功能。更新上游时，应先在主仓库源码中集成上游，再将本目录中的自定义功能重新应用到更新后的源码；不要把 `newTool` 整目录覆盖到主仓库，也不要将本目录视为独立、完整的源码树。

建议按以下步骤处理：

1. 确认 `upstream` 指向 `stablyai/orca`，获取最新 `upstream/main`，并基于它更新集成分支。
2. 检查上游更新是否改动了本 README 列出的自定义功能文件及其依赖。上游重构或删除了相关接口、组件、类型、配置结构时，先将自定义功能适配到新结构，再继续集成；适配后同步更新本目录的副本路径。
3. 在更新后的主仓库中验证快捷提示词、CodeBuddy 识别与配置、CodeBuddy 图标，以及 CodeArts Agent 识别与配置和图标均正常；运行相关类型检查和测试。
4. 每次新增或修改自定义功能代码，都要把相关源码按原相对路径同步复制到 `newTool/`，并更新“功能与来源”中的功能说明、文件路径和提交标识；这样后续从远程仓库更新代码时，能以此副本为依据重新集成本地功能。副本清单可用 `git diff --name-only upstream/main` 加未跟踪文件得到，与本目录内容一一对应。
5. 对照主仓库与 `newTool/` 中的对应文件，确认副本已同步；保留上游自带而非自定义变更的依赖实现，不要因它们未出现在自定义提交中而删除。

如同步时发生冲突，应逐块判断并保留上游更新与自定义功能的必要语义；不能确定某项改动是否仍需要时，先停止并确认，不要直接丢弃任一侧内容。
