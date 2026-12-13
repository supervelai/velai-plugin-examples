# Velai Pro Plugin Examples (`velai-plugin-examples`)

[English](./README.md) | [简体中文](./README.zh-CN.md)

[![Verify Plugin Examples](https://github.com/supervelai/velai-plugin-examples/actions/workflows/ci.yml/badge.svg)](https://github.com/supervelai/velai-plugin-examples/actions/workflows/ci.yml)

Official starter kit and progressive native plugin examples (`manifest_version: 2` / `host_api: 2`) for **Velai Desktop Pro**.

This repository has **zero external npm dependencies** (Node.js >= 20 only). It demonstrates the latest Velai Pro plugin architecture and ships with a local packager, contract validator, and serial QuickJS broker test harness so developers can clone, customize, build, and import plugins directly into Velai Desktop Pro.

---

## Included Examples (3 Progressive Templates)

| # | Directory | `plugin_id` | Capabilities Demonstrated | Permissions |
|---|---|---|---|---|
| 1 | [`examples/01-basic-stats`](./examples/01-basic-stats) | `demo.basic` | Zero-permission minimal plugin: single-file HTML + QuickJS backend + strict JSON Schema | None |
| 2 | [`examples/02-ai-review-workflow`](./examples/02-ai-review-workflow) | `demo.ai-review` | **Latest AI workflow**: `<!-- velai:workflow -->` auto-injected `velaiWorkflow.run/supports`, `ai.roles`, `host.dirty.set`, `host.draft.insert`, and **`workbench.jobs` multi-stage pipelines (`ai: true` + `gate: true` → `input: "previous"`)** | `ai.complete`, `workbench.jobs` |
| 3 | [`examples/03-data-and-tools`](./examples/03-data-and-tools) | `demo.notes-tools` | Account-scoped persistence (`nmas.data.read/write` with CAS `expected_revision`), **Agent Tools** (`demo.notes_list` / `demo.notes_add`), multi-surface (`workspace` / `chat` / `assistant`), and `host.tool.completed` auto-refresh | `data.read`, `data.write` |

---

## Quick Start (3 Minutes)

### 1. Build and Verify All Examples

```bash
# Package all examples into dist/*.velai-plugin and generate catalog.json
npm run build

# Run full V2 contract validation + serial QuickJS sandbox tests
npm run verify

# Same full check used in GitHub Actions CI
npm run check
```

### 2. Scaffold Your Own Plugin from a Template

```bash
# Available templates: basic | ai-review | data-tools
npm run new my-first-plugin -- --template ai-review

# Edit examples/my-first-plugin/{manifest.json,backend/index.js,ui/index.html}
npm run build && npm run verify
```

### 3. Import into Velai Desktop Pro

1. Open **Velai Desktop Pro → Plugins → Import Local Plugin**.
2. Select the generated `dist/<plugin_id>.velai-plugin` file.
3. Review the declared permissions, confirm installation, and enable it in your Workspace, Chat sidebar, or Assistant.

---

## Key V2 Plugin Architecture Rules

1. **Self-contained QuickJS backend & serial broker calls**: `backend/index.js` must be a single ES module (`export default async function ({ kind, contribution, input })`) with no external `import` statements. Never run concurrent `nmas.*` calls with `Promise.all` — invoke them serially.
2. **Managed AI & `<!-- velai:workflow -->`**: Place `<!-- velai:workflow -->` in `ui/index.html`; the bundler automatically injects `shared/velai-workflow.js`, exposing `velaiWorkflow.run(action, input)` (with idempotency `request_id` protection) and `velaiWorkflow.supports(hostAction)`.
3. **Multi-stage AI Workbench Jobs (`workbench.jobs`)**:
   - AI stages must declare both `"ai": true` and `"gate": true`, and their backing action must declare only `["ai.complete"]`.
   - Subsequent stages may declare `"input": "previous"` to receive the full JSON output (≤ 16 KiB) of the preceding stage.
4. **Agent Tools contract**: Every `manifest.tools[*].output_schema` must declare required `success: boolean` and `status: string`.
5. **Security boundary combinations**:
   - `ai.complete` cannot be combined with `surfaces: ["assistant"]` or `host.*.read`.
   - `workspace.fs.read` cannot be combined with `http.request`.
   - `manifest.json` uses strict `deny_unknown_fields`; omit optional fields instead of passing `null`.

---

## Repository Structure

```text
velai-plugin-examples/
├── examples/
│   ├── 01-basic-stats/          # Minimal zero-permission plugin
│   ├── 02-ai-review-workflow/   # Latest AI review + workbench.jobs chained pipeline
│   └── 03-data-and-tools/       # CAS persistence + Agent Tools + multi-surface sync
├── shared/
│   └── velai-workflow.js        # Auto-injected helper for <!-- velai:workflow -->
├── scripts/
│   ├── new-plugin.mjs           # Plugin scaffolding CLI
│   ├── pack-all.mjs             # Packager & catalog.json generator
│   ├── verify-all.mjs           # Sandbox test runner
│   └── lib/                     # Archive builder / V2 validator / QuickJS sandbox
├── dist/                        # Pre-built packages ready for local import
└── catalog.json                 # Package manifest catalog
```

## License

MIT
