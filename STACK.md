# Maidan-Studio 技术栈与工具清单

> 最后更新：2026-06-05

---

## 一、前端

| 类别 | 选型 | 版本 | 用途 |
|---|---|---|---|
| 框架 | **Next.js** (App Router) | 15.x | React 全栈框架，Vercel 一键部署 |
| 语言 | TypeScript | 5.x | 强类型 |
| 节点画布 | **@xyflow/react** | 12.x | 工作流节点编辑器 |
| 副画布 | **@excalidraw/excalidraw** | 0.17+ | 分镜 / 9 宫格预览（v0.2） |
| 状态 | Zustand | 5.x | 画布状态管理（React Flow 内部就用它） |
| UI 组件 | shadcn/ui + Radix | latest | 配置面板 / 抽屉 / 弹窗 |
| 样式 | Tailwind CSS | 4.x | 原子化样式 |
| 富文本 | Tiptap | 2.x | 脚本/文案编辑器 |
| 表单 | React Hook Form + Zod | latest | 节点配置表单 + 校验 |
| Markdown | react-markdown + remark-gfm | latest | 产物预览 |
| 图标 | Lucide React | latest | — |
| 数据请求 | TanStack Query | 5.x | 服务端状态 |
| WebSocket/SSE | EventSource (原生) | — | 节点状态推送 |

---

## 二、后端

| 类别 | 选型 | 版本 | 用途 |
|---|---|---|---|
| 运行时 | Node.js | ≥ 22.12 | 与 bl CLI 同要求 |
| 框架 | **Hono** | 4.x | 轻量 + 多运行时（本地/Vercel/Edge 通吃） |
| 包管理 | pnpm | 9.x | monorepo 友好 |
| Workspace | pnpm workspace | — | 拆 apps/web + apps/api + packages/* |
| 验证 | Zod | 3.x | 节点输入/输出 schema |
| YAML | yaml | 2.x | 模板序列化 |
| 进程 | execa | 9.x | 替代 child_process（v0.1 调 bl） |
| HTTP | undici / fetch | 原生 | v0.2 调 DashScope |
| 日志 | Pino | 9.x | 结构化日志 |
| 测试 | Vitest | 2.x | 单测 + 集成测试 |

---

## 三、数据 / 后端服务（Supabase）

| 服务 | 用途 |
|---|---|
| **PostgreSQL 17** | 模板 / 运行记录 / 节点产物 / 用户 |
| **Auth** | 邮箱/OAuth 登录（v0.2） |
| **Storage** | 图片 / 视频 / 音频产物 |
| **Realtime** | 节点状态实时推送（替代 SSE 也行） |
| **Edge Functions** | 长任务异步处理（视频生成轮询） |
| **Row Level Security** | 多用户数据隔离 |

---

## 四、AI 能力（百炼）

| 调用方式 | 阶段 | 实现 |
|---|---|---|
| `bl` CLI 子进程 | v0.1 本地开发 | `execa('bl', ['text', 'chat', ...])` |
| DashScope HTTP API | v0.2 Vercel 上线 | `fetch('https://dashscope.aliyuncs.com/...')` |

**模型清单（默认）**：
- 文本：`qwen3.7-max`（默认）/ `qwq-plus`（思考链）
- 图片：`qwen-image-2.0` / `wan2.6-t2i`
- 视频：`happyhorse-1.0-t2v` / `wan2.6-t2v`
- 视觉：`qwen3-vl-plus`
- 多模态：`qwen3.5-omni-plus`
- TTS：`cosyvoice-v3-flash`
- ASR：`fun-asr`

---

## 五、部署

| 服务 | 用途 |
|---|---|
| **Vercel** | 前端 + Hono API 路由 |
| **Supabase Cloud** | DB / Auth / Storage / Functions |
| **GitHub Actions**（可选） | CI / 自动部署 |

---

## 六、开发工具

| 工具 | 用途 |
|---|---|
| Claude Code | 主力 AI 编程伙伴 |
| Supabase MCP | Claude 直连 Supabase 操作 |
| ESLint + Prettier | 代码规范 |
| TypeScript strict | 强类型保障 |
| Husky + lint-staged | Git 钩子 |
| Vitest UI | 测试调试 |

---

## 七、关键依赖一句话说明

```
@xyflow/react       — 主画布（节点 + 边 + 连线校验）
@excalidraw/excalidraw — 副画布（分镜板/9宫格）
hono                — 后端框架，本地 Node 跑也能 Vercel 跑
@supabase/supabase-js — Supabase 客户端
zod                 — 节点 schema 校验
yaml                — 模板 YAML 序列化
execa               — v0.1 调 bl 子进程
zustand             — 画布状态
shadcn/ui           — UI 组件
tiptap              — 富文本编辑（脚本/文案）
```

---

## 八、为什么这么选

| 选择 | 替代方案 | 选它的理由 |
|---|---|---|
| Next.js | Vite + React Router | App Router 的 RSC + 一键 Vercel 部署 |
| Hono | Express / Fastify | 同一套代码本地跑 + Vercel Edge 跑 |
| Supabase | Firebase / 自建 PG | Postgres + Realtime + RLS + 全套免费起步 |
| React Flow | Rete.js / LiteGraph | React 生态最成熟，Dify/n8n 都用 |
| pnpm | npm / yarn | monorepo 性能 + workspace 协议 |
| Tailwind v4 | CSS Modules / Styled | 与 shadcn 配套，开发速度快 |
| Vitest | Jest | Vite 生态原生快 |
