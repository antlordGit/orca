# Orca Codebase 文档

> 项目总览。源码树规模超过单文档展开阈值；受本次仅允许新增本文件的范围约束，以下列出主要源码域摘要，不创建子文档。

## 1. 技术栈

- **Node.js 24**（根 `package.json` 的 `engines.node`）
- **语言**：TypeScript 7（根 `package.json` 的 `devDependencies.typescript`），并包含 JavaScript
- **运行时 / 框架**：Electron 43、Electron Vite 6、React 19、Vite 8（根 `package.json`）
- **包管理器**：pnpm 12.14.0（根 `package.json` 的 `packageManager`）
- **Monorepo 工具**：pnpm workspace
- **测试**：Vitest 5、Playwright 1.64（根 `package.json`）
- **Lint / 格式化**：Oxlint 1.88、Oxfmt 0.74（根 `package.json`）

## 2. 项目目录结构

```text
orca/
├── src/                         # Electron 桌面应用、共享协议及 CLI；主要域如下
│   ├── main/                    # 主进程、运行时、持久化、集成与平台能力
│   ├── renderer/                # React 界面、状态管理、终端与应用交互
│   ├── preload/                 # 主进程与渲染进程间的受控 API
│   ├── shared/                  # 跨进程领域类型、协议、业务规则及校验
│   ├── cli/                     # 命令行入口、运行时及操作处理器
│   ├── packages/process-host/   # 子进程启动、取消、输出与进程树终止
│   ├── wsl-guest/               # WSL 客户端侧运行时组件
│   └── types/                   # 项目级类型声明
├── mobile/                      # Expo 移动伴侣应用与原生模块
├── cloud/                       # Relay、Push 服务及共享契约和数据库 schema
├── native/                      # macOS、Windows、Linux 原生扩展
├── config/                      # 构建、开发、质量门禁及自动化脚本配置
├── tests/                       # Playwright E2E、辅助工具与专项运行器
├── docs/                        # 用户文档、网站内容及项目说明
├── resources/                   # 应用图标、静态资源及发行所需文件
├── .github/                     # CI 工作流、自动化 Action 与仓库协作配置
└── package.json                # 根脚本、依赖及构建入口
```

## 3. 开发命令（核心）

### 构建命令

```bash
# 完整桌面构建（来源：根 package.json > scripts.build；脚本依次运行 build:desktop 与 build:native）
pnpm run build

# CI 发布构建入口（来源：.github/workflows/pr.yml > Build package inputs；通过 CI 调用核对）
pnpm run build:release:parallel
```

根构建脚本的轻量验证：`pnpm run build` 会先调用 `pnpm run build:desktop`，再调用 `pnpm run build:native`；其中 `build:desktop` 依赖 `build:packages`，而 `build:packages` 执行 `pnpm --filter @orca/process-host build`。本次成功运行该 workspace 构建命令，验证仓库定义的构建链入口；未执行全量桌面及原生构建。

### 测试命令

```bash
# 单元测试（来源：根 package.json > scripts.test）
pnpm test

# Electron E2E（来源：根 package.json > scripts.test:e2e）
pnpm run test:e2e
```

### 运行 / 启动命令

```bash
# 本地开发（来源：根 package.json > scripts.dev）
pnpm run dev
```

## 4. 开发环境（简要）

### 前置要求

- Node.js 24
- pnpm 12.14.0

### 配置说明

构建和开发脚本位于根 `package.json`；TypeScript 项目配置位于 `config/tsconfig.*.json`。
