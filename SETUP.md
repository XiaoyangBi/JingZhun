# Maidan-Studio 项目配置总览

> 项目根目录：`/Users/caozijian/Desktop/bailian-cli`
> 最后更新：2026-06-05

---

## 📁 文档地图

| 文件 | 用途 |
|---|---|
| `PRD.md` | 业务需求文档（功能模块清单、bl 覆盖度） |
| `WORKFLOW_DESIGN.md` | 节点工作流编辑器设计 v0.2（节点类型/审核机制/模板系统） |
| `EXCALIDRAW_FIT.md` | Excalidraw 适配分析（结论：副画布） |
| `SETUP.md` | 👉 **本文件**：配置总览 + 快速启动 |
| `STACK.md` | 技术栈与工具清单 |
| `ARCHITECTURE.md` | 系统架构与数据流 |
| `supabase/schema.sql` | 数据库表结构 |
| `supabase/README.md` | Supabase 项目配置指南 |
| `.env.example` | 环境变量模板 |
| `.claude/CLAUDE.md` | 给后续 Claude Code 开发的项目指引 |

---

## ✅ 已完成的准备工作

| 项 | 状态 | 备注 |
|---|---|---|
| 百炼 CLI 安装 | ✅ | `bl 1.2.0` @ `/opt/homebrew/bin/bl` |
| API Key 配置 | ✅ | 写入 `~/.bailian/config.json` |
| 4 个 Skills 安装 | ✅ | bailian-cli / bailian-docs-llm-wiki / happyhorse-prompt-studio / spark-video-episode |
| Supabase 项目 | ✅ | project_ref: `aufwxmcxlsdzbegsvhjd` |
| 端到端测试 | ✅ | text chat / image generate 已通 |
| 需求文档 | ✅ | PRD + 工作流设计 + 适配分析 |

---

## 🚀 五大决策（已敲定）

| # | 项 | 决策 |
|---|---|---|
| 1 | 前端节点引擎 | **React Flow（@xyflow/react）** |
| 2 | 运行形态 | **Node 后端 + 浏览器**，部署 Vercel |
| 3 | 后端服务 | **Supabase**（DB + Auth + Storage + Edge Functions） |
| 4 | bl 调用方式 | v0.1 本地 spawn / v0.2 Vercel 改用 DashScope HTTP API |
| 5 | 副画布 | Excalidraw（v0.2 引入做分镜板 / 9 宫格预览） |

---

## ⚠️ 核心架构注意点

### Vercel 与 bl 的兼容性问题

`bl` 是 Node CLI 二进制，Vercel Serverless Functions 不能直接 `spawn`。**必须分两阶段**：

| 阶段 | 后端实现 | 部署目标 |
|---|---|---|
| **v0.1 本地开发** | Node + Hono + `child_process.spawn('bl', [...])` | 本机 `localhost:3000` |
| **v0.2 上线** | Node + Hono + 直调 DashScope HTTP API（OpenAI 兼容） | Vercel Serverless |

**理由**：
- 百炼底层就是 HTTP API，bl CLI 只是封装层，**不依赖 CLI 也能用所有能力**
- Vercel Functions 适合无状态短任务，长视频生成走 `--no-wait` 拿 task_id 异步轮询
- 数据库/存储/认证全交给 Supabase，Vercel 只跑 API 路由和静态前端

---

## 📦 项目结构（计划）

```
maidan-studio/
├── apps/
│   ├── web/                    # Next.js 前端（React Flow 画布）
│   │   ├── app/                # App Router
│   │   ├── components/
│   │   │   ├── canvas/         # React Flow 节点画布
│   │   │   ├── nodes/          # 自定义节点组件
│   │   │   ├── review/         # 审核抽屉
│   │   │   └── excalidraw/     # 副画布（v0.2）
│   │   └── lib/
│   │       ├── supabase.ts     # Supabase 客户端
│   │       └── bl-api.ts       # 调后端 / 直调 DashScope
│   └── api/                    # 后端（v0.1 本地，v0.2 Vercel Functions）
│       ├── routes/
│       │   ├── pipeline.ts     # DAG 调度
│       │   ├── node-run.ts     # 单节点执行
│       │   └── stream.ts       # SSE 推送状态
│       └── adapters/
│           ├── bl-cli.ts       # v0.1 spawn bl
│           └── dashscope.ts    # v0.2 HTTP API
├── packages/
│   ├── nodes/                  # 节点定义（共享前后端）
│   ├── pipeline/               # DAG 调度器
│   └── types/                  # 共享类型
├── supabase/
│   ├── schema.sql              # 表结构
│   ├── policies.sql            # RLS 策略
│   └── functions/              # Edge Functions（可选）
├── .env.example
├── .env.local                  # ⚠️ gitignore
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.json
└── vercel.json
```

---

## 🏃 快速启动（待项目初始化后）

```bash
cd /Users/caozijian/Desktop/bailian-cli
pnpm install
cp .env.example .env.local
# 填入 SUPABASE_URL / SUPABASE_ANON_KEY / DASHSCOPE_API_KEY

# 启动开发
pnpm dev          # 同时启动前端 (3000) 和后端 (3001)
pnpm dev:web      # 仅前端
pnpm dev:api      # 仅后端
```

---

## 🔌 Supabase MCP 接入

```bash
claude mcp add --scope project \
  --transport http \
  supabase \
  "https://mcp.supabase.com/mcp?project_ref=aufwxmcxlsdzbegsvhjd"
```

⚠️ 当前会话尚未生效，重启后我才能直接通过 MCP 调用 Supabase 操作建表/查询。在此之前，`supabase/schema.sql` 可以在 Supabase Dashboard 的 SQL Editor 手动执行。

---

## 📋 下一步行动

1. ✅ 配置文档（本批次产物）
2. ⏭️ 初始化 monorepo 脚手架（`pnpm create next-app` + workspace）
3. ⏭️ 在 Supabase Dashboard 跑 `schema.sql`
4. ⏭️ 写第一个节点（KeywordInput → TopicSearch）走通 e2e
5. ⏭️ React Flow 画布渲染 + 节点状态推送
