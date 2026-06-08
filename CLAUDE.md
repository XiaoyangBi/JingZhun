# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> 项目代号：**Maidan-Studio**（麦当 AI 自媒体助手）
> 形态：节点式 AI 工作流编辑器（自媒体内容生产的 ComfyUI）
> 详细业务背景见 `.claude/CLAUDE.md`、`PRD.md`、`WORKFLOW_DESIGN.md`、`SETUP.md`。

---

## 常用命令

monorepo 用 pnpm workspace。所有命令默认从仓库根目录执行：

```bash
pnpm install                            # 安装全部依赖
pnpm --filter @maidan/web dev           # 启动 Next.js 开发服务（端口被占用时见下文）
pnpm --filter @maidan/web typecheck     # tsc --noEmit，提交前必跑
pnpm --filter @maidan/web build         # 生产构建
pnpm --filter @maidan/web lint          # ESLint
```

dev 服务器默认端口 3030（3000 通常被其他工具占用）：
```bash
cd apps/web && pnpm exec next dev --turbopack -p 3030
# 或 pnpm --filter @maidan/web exec next dev --turbopack -p 3030
```

调试 bl CLI（百炼）：
```bash
bl text chat --message "ping" --non-interactive --output json
bl image generate --prompt "..." --out-dir apps/web/public/generated
```

Supabase MCP 已在 `.mcp.json` 配置（project_ref `aufwxmcxlsdzbegsvhjd`），重启 Claude Code 后可直接调用 `mcp__supabase__*` 工具操作数据库。

---

## 架构关键脉络

### 1. 节点插件化（`apps/web/features/nodes/`）

每个节点是一个独立目录，5 件套：
```
features/nodes/<kind>/
├── definition.ts   元数据（label/category/inputs/outputs/默认配置）
├── canvas.tsx      画布 UI（client）
├── drawer.tsx      详情抽屉（client）
├── execute.ts      服务端执行器（server-only，可选）
└── index.ts        统一 export 上面四项
```

**加新节点 = 新建一个目录 + 在 registry 加一行**，不动其他文件。

两个集中入口：
- `features/nodes/registry.ts`：客户端注册表，仅 `definition + Canvas + Drawer`，**不能 import 任何 execute.ts**（否则 `execa`/`fs` 会被打进浏览器 bundle）。
- `features/nodes/server-registry.ts`：服务端注册表，仅 `execute`，文件顶部 `import 'server-only'`。

### 2. 数据流（`apps/web/lib/runner.ts`）

前端运行器拓扑排序后逐节点执行，每步：
1. `collectInput(nodeId)` 按 edge 聚合上游产物
2. `POST /api/run-node` 服务端走 `executeNodeServer({ kind, input, config })`
3. 写回节点 status + output

边的端口语义：
- `edge.sourceHandle` 决定从上游 `output` 的哪个 key 取值
- `edge.targetHandle` 决定写入下游 `input` 的哪个 key

执行器写法默认要做 **多源容错**（看 cover-gen/execute.ts 的"兼容多种上游"注释）。

特殊错误码：抛 `NodeAwaitingReviewError`（code = `AWAITING_REVIEW`）→ runner 把节点标 `awaiting_review` 并暂停整条流程。

### 3. bl CLI 适配层（`apps/web/lib/server/bl.ts`）

v0.1 阶段所有 AI 调用都通过 `execa('bl', [...])` spawn 子进程：
- `blChatJSON<T>(prompt, opts)`：让 qwen 输出严格 JSON，自动剥 ```json``` 包裹
- `blImageGenerate(opts)`：文生图，落盘到 `apps/web/public/generated/`，转成前端可访问 URL
- `blImageEdit(opts)`：图生图（多参考图合成）

v0.2 上 Vercel 时，把 `lib/server/bl.ts` 替换为直调 DashScope HTTP API（OpenAI 兼容），其他代码不动。

### 4. Skill 模板库（`apps/web/features/skills/`）

把领域知识/写作心法做成 markdown，节点抽屉里通过 `<SkillSelector>` 挂载，运行时拼到 system prompt 之前。

- `builtin/*.md`：内置 skill markdown（不打进 client bundle，server fs 按需读）
- `registry.ts`：客户端 manifest（只暴露 metadata + preview）
- `server.ts`：`getSkillContent(id)` 读 md 全文，带内存缓存

加新 skill：把 md 放进 `builtin/`，在 `registry.ts` 的 `SKILL_MANIFEST` 加一行。`appliesTo` 字段决定哪些节点抽屉里能看到它。

### 5. 模板系统（`apps/web/lib/initial-graph.ts`）

每个 `WorkflowTemplate` = 一组 nodes + edges。当前内置两条：
- `daily-light`：选题 → 评分 → 选题 → 脚本 → 平台/封面（已全部接真实 LLM）
- `omi-xhs`：素材 → 笔记导演 → 资产看板 + 封面 + 多页内容图（Omi 流水线，含图生图）

顶栏的模板切换器调 `useStudio.loadTemplate(id)`。

---

## 共享类型

`packages/types/src/index.ts` 是前后端共享的强类型。新增节点 IO schema 写在这里，**前端 drawer 和服务端 execute 都从这里 import**，避免类型漂移。

---

## 不要做

- ❌ 不要在 `features/nodes/registry.ts` 里 import 任何节点的 `execute.ts`（会打进 client bundle）
- ❌ 不要在前端代码里直接读环境变量 `DASHSCOPE_API_KEY`
- ❌ 不要在 `apps/web/lib/server/*.ts` 里写 React 组件
- ❌ 不要在 Vercel Functions 里 spawn 子进程（v0.1 本地开发例外）
- ❌ 不要给小改动加额外的抽象层；优先复用 `_generic-canvas.tsx` / `_generic-drawer.tsx` fallback
- ❌ 不要在节点 execute 里硬编码模型名，模型应是节点 config 项

## 调试技巧

- 拖图到画布触发 `POST /api/upload-image`，文件落到 `apps/web/public/uploads/`
- 节点失败时 runner 会 `console.error('[runner] <Kind> (<id>) failed: <code> - <message>')`，去 DevTools console 看
- 画布滚轮被截下来给抽屉是有意的（config-drawer.tsx 里 `onWheel.stopPropagation`）
- xyflow 官方仓库已 clone 到 `research/xyflow/`（gitignore 屏蔽），不进 git
