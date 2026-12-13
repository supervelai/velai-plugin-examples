# Velai Pro 插件开发示例仓库 (`velai-plugin-examples`)

[English](./README.md) | [简体中文](./README.zh-CN.md)

[![Verify Plugin Examples](https://github.com/supervelai/velai-plugin-examples/actions/workflows/ci.yml/badge.svg)](https://github.com/supervelai/velai-plugin-examples/actions/workflows/ci.yml)

面向外部开发者与社区的 **Velai Desktop Pro 原生插件（`manifest_version: 2` / `host_api: 2`）官方最小示例与开发脚手架**。

本仓库**零外部 npm 依赖**（仅需 Node.js >= 20），完整演示最新版 Velai Pro 插件系统的核心能力，并内置本地打包、契约校验与 QuickJS 串行沙箱测试工具，开发者可直接 `clone` 后基于示例快速改造、编译并在 Velai Desktop Pro 中本地导入运行。

---

## 内置 3 个渐进式示例（覆盖最新特性）

| # | 目录 | `plugin_id` | 演示的最新版核心能力 | 权限 |
|---|---|---|---|---|
| 1 | [`examples/01-basic-stats`](./examples/01-basic-stats) | `demo.basic` | 零权限极简插件：单文件 HTML + QuickJS 后端 + 严格 JSON Schema 校验 | 无 |
| 2 | [`examples/02-ai-review-workflow`](./examples/02-ai-review-workflow) | `demo.ai-review` | **最新 AI 工作流模板**：`<!-- velai:workflow -->` 自动注入防重发 `velaiWorkflow.run/supports`、`ai.roles`、`host.dirty.set`、`host.draft.insert`，以及 **`workbench.jobs` 多阶段作业（`ai: true` + `gate: true` → `input: "previous"` 级联传递）** | `ai.complete`, `workbench.jobs` |
| 3 | [`examples/03-data-and-tools`](./examples/03-data-and-tools) | `demo.notes-tools` | 账号级持久化存储（`nmas.data.read/write` + CAS `expected_revision`）、**Agent Tools**（`demo.notes_list` / `demo.notes_add` 供对话与小澜助手调用）、三表面（`workspace/chat/assistant`）与 `host.tool.completed` 自动刷新 | `data.read`, `data.write` |

---

## 3 分钟快速上手

### 1. 构建并校验全部示例插件

```bash
# 打包所有示例到 dist/*.velai-plugin 并生成 catalog.json
npm run build

# 运行完整契约校验 + 串行 Broker 沙箱功能测试
npm run verify

# CI 同款一键全检
npm run check
```

### 2. 一键基于最新模板创建你自己的插件

```bash
# 支持三种模板：basic | ai-review | data-tools
npm run new my-first-plugin -- --template ai-review

# 编辑 examples/my-first-plugin/ 下的 manifest.json、backend/index.js、ui/index.html
npm run build && npm run verify
```

### 3. 导入 Velai Desktop Pro 运行

1. 打开 **Velai Desktop Pro → 插件管理 → 导入本地插件**。
2. 选择 `dist/<plugin_id>.velai-plugin` 文件。
3. 核对权限声明并启用，即可在工作台 / 对话侧栏 / 助手中使用。

---

## 最新 V2 插件开发关键规范

1. **QuickJS 后端无 `import` 且严格串行**：`backend/index.js` 必须是单文件 ES Module（仅 `export default async function ({ kind, contribution, input })`），禁止外部 `import`，禁止对 `nmas.*` 并发调用 `Promise.all`。
2. **受管 AI 与 `<!-- velai:workflow -->`**：在 `ui/index.html` 中放置 `<!-- velai:workflow -->`，打包时会自动注入 `shared/velai-workflow.js` 并生成防重发、带 `request_id` 追踪的 `velaiWorkflow.run(action, input)`。
3. **多阶段 AI 后台作业（`workbench.jobs`）**：
   - AI 阶段需同时声明 `"ai": true` 与 `"gate": true`，对应 action 只能声明 `["ai.complete"]` 权限；
   - 后续阶段可声明 `"input": "previous"`，自动接收上一阶段的完整 JSON 输出（≤ 16 KiB）继续落盘或整理。
4. **Agent Tools 契约**：`manifest.tools[*].output_schema` 必须包含必填的 `success: boolean` 与 `status: string`。
5. **权限互斥边界**：
   - `ai.complete` 不可与 `surfaces: ["assistant"]` 或 `host.*.read` 同包声明；
   - `workspace.fs.read` 不可与 `http.request` 同包声明；
   - `manifest.json` 严格 `deny_unknown_fields`，可选字段请直接省略，不要填 `null`。

---

## 目录结构

```text
velai-plugin-examples/
├── examples/
│   ├── 01-basic-stats/          # 零权限极简插件
│   ├── 02-ai-review-workflow/   # 最新 AI 审校 + workbench.jobs 级联作业模板
│   └── 03-data-and-tools/       # 持久化存储 + Agent Tools + 多表面事件同步
├── shared/
│   └── velai-workflow.js        # <!-- velai:workflow --> 注入脚本
├── scripts/
│   ├── new-plugin.mjs           # 一键脚手架
│   ├── pack-all.mjs             # 打包与 catalog.json 生成
│   ├── verify-all.mjs           # 沙箱测试运行器
│   └── lib/                     # 归档 / V2 校验器 / QuickJS 沙箱模拟
├── dist/                        # 预构建插件包（可直接导入）
└── catalog.json                 # 插件清单
```

## License

MIT
