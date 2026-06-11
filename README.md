# Maidan-Studio

> **节点式 AI 自媒体工作流编辑器** — 自媒体内容生产的 ComfyUI
> 阿里云百炼 CLI 6.11 线下分享会 演示项目
>
> 作者：**麦当mdldm**
> 技术栈：Next.js 15 + React Flow + Supabase + 百炼 CLI（bl）

---

## 🎯 它能干什么

把"选题 → 文案 → 平台分发 → 封面 → 多页内容图"这条自媒体内容生产链路，变成**可拖拽、可编排、可保存为模板**的可视化工作流。

每个节点 = 一个百炼 CLI 的能力封装；连线 = 数据从上游产物喂给下游。一个人能当一个内容团队用。

**两条内置生产线：**

| 模板 | 流水线 |
|---|---|
| **小红书日更-轻量版** | 关键词 → 选题搜索 → 多维评分 → 选 1 → 脚本生成 → 三平台改写 + 封面 |
| **Omi 小红书图文-精装版** | 素材 → 笔记导演 → 资产看板 → 封面 + 多页内容图 |

---

## ✨ 核心能力

### 节点画布

- React Flow 节点编辑器，支持拖拽 / 缩放 / 端口类型校验
- 16 个节点开箱即用：选题搜索/评分/筛选、脚本、平台改写、封面、Omi 笔记导演 + 资产看板 + 多页内容图、人工审核、图片输入...
- 端口颜色区分类型（text / image / video / json）
- **节点状态实时可视化**：pending / running / done / error / awaiting_review / locked

### 真实 AI 调用

每个 LLM/图节点都直接调用百炼 CLI，例如：

```
TopicSearch    →  bl text chat（qwen3.7-max，结构化 JSON 输出）
ScriptGen      →  bl text chat（默认 qwen3.7-max，开思考链切 qwq-plus）
CoverGen       →  bl image generate（qwen-image-2.0 / wan2.6-t2i）
AssetGen       →  bl image edit（图生图，IP 形象 + 风格）
XHSContentGen  →  bl image edit（多页并行，concurrency 1-4）
```

### Skill 模板库

把领域知识/写作心法做成 markdown，节点抽屉里挂载即用，运行时拼到 system prompt 之前。

| 内置 Skill | 适用节点 |
|---|---|
| 麦当 · AI 课程制作 | ScriptGen / TopicScore / PromptTemplate |
| 麦当 · 商单写作技巧（结果前置 5 秒钩子） | ScriptGen / PromptTemplate / PlatformAdapt |
| Omi · 资产生成器 | AssetGen |
| Omi · 笔记导演 | NotebookDirector |
| Omi · 封面生成大师 | XHSCoverGen |
| Omi · 内容生成大师 | XHSContentGen |

实测对比：同样选题"用 AI 5 分钟搞定周报"，挂麦当商单 skill 后，开场钩子从「教你用 AI 5 分钟搞定」变成「**周五下午4点，我的周报主管已阅**」——风格落地肉眼可见。

### 拖拽体验

- **图片拖入画布** → 自动上传到 `public/uploads/` → 创建 ImageInput 节点 → 拉线连到 AssetGen 即可作为 IP 形象
- **节点详情抽屉**滚轮独立（不再跟画布打架）
- **图片产物点击放大**（统一全局 PreviewModal，不再外跳）
- **脚本分镜可点开放大**（看完整画面/旁白/字幕）

### 用户系统 + 模板持久化

- 邮箱密码登录 / 注册（Supabase Auth）
- 中间件保护：未登录访问 / 自动跳 /login
- **保存模板**：当前画布写入 Supabase，下次登录可加载
- **我的模板**：列表展示自己保存的工作流，支持加载 / 删除
- RLS 自动隔离用户数据

---

## 🏗️ 技术架构

### 节点插件化（核心特性）

每个节点 = 一个独立目录，五件套：

```
features/nodes/<kind>/
├── definition.ts   元数据（label/category/inputs/outputs/默认配置）
├── canvas.tsx      画布 UI（'use client'）
├── drawer.tsx      详情抽屉（'use client'）
├── execute.ts      服务端执行器（server-only）
└── index.ts        统一 export
```

**加新节点 = 新建一个目录 + 在 registry 加一行**，其他文件不动。

### 客户端 / 服务端注册表物理隔离

- `features/nodes/registry.ts`：客户端注册表，**只 import definition + Canvas + Drawer**，绝不接触 execute.ts
- `features/nodes/server-registry.ts`：服务端注册表，文件顶部 `import 'server-only'`，封装 execute 调度

这样 `execa` / `fs` / `child_process` 等 node-only 模块不会被打进浏览器 bundle。

### 数据流（runner.ts）

前端拓扑排序后逐节点执行：
1. `collectInput(nodeId)` 按 edge 聚合上游产物
2. `POST /api/run-node` 服务端走 `executeNodeServer({ kind, input, config })`
3. 写回节点 status + output

边的端口语义：
- `edge.sourceHandle` 决定从上游 `output` 哪个 key 取值
- `edge.targetHandle` 决定写入下游 `input` 的哪个 key

### bl CLI 适配层

`apps/web/lib/server/bl.ts` 三个核心函数：
- `blChatJSON<T>(prompt, opts)`：让 qwen 输出严格 JSON，自动剥 ```json``` 包裹
- `blImageGenerate(opts)`：文生图，落盘 `public/generated/`
- `blImageEdit(opts)`：图生图，多参考图合成

> v0.2 上 Vercel 时把这一层换成直调 DashScope HTTP API（OpenAI 兼容），其他代码不动。

---

## 🚀 快速开始

### 前置要求

- Node.js ≥ 22.12
- pnpm ≥ 9
- 百炼 CLI（`npm install -g bailian-cli`，见 https://bailian.aliyun.com/cli）
- 百炼 API Key（DASHSCOPE_API_KEY）
- Supabase 项目（**可选**：用于登录 + 模板持久化，不配置就走 Demo 模式）

### 安装

```bash
git clone https://github.com/CzzzzzzJ/bailian-cli.git
cd bailian-cli
pnpm install
```

### 配置 .env.local

复制 `.env.example` 到根目录的 `.env.local`：

```env
# 百炼
DASHSCOPE_API_KEY=sk-your-key

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 跑数据库迁移

在 Supabase Dashboard → SQL Editor 依次执行：

```bash
supabase/schema.sql        # 8 张表 + 触发器
supabase/policies.sql      # RLS 策略
```

### 启动

```bash
# 开发
pnpm --filter @maidan/web exec next dev --turbopack -p 3030

# 类型检查
pnpm --filter @maidan/web typecheck

# 生产构建
pnpm --filter @maidan/web build
```

打开 http://localhost:3030 → 注册账号 → 切换模板 → 改 PromptTemplate 的关键词 → 点运行。

---

## 📁 项目结构

```
bailian-cli/
├── apps/web/                        Next.js 15 应用
│   ├── app/                         App Router（含 /login + API 路由）
│   ├── components/                  通用组件（Studio / Drawer / PreviewModal...）
│   ├── features/
│   │   ├── nodes/                   16 个节点 × 5 件套 + 双 registry
│   │   └── skills/                  Skill 模板库（含 6 个 builtin md）
│   ├── lib/
│   │   ├── store.ts                 Zustand 画布状态
│   │   ├── runner.ts                前端运行器
│   │   ├── initial-graph.ts         内置工作流模板
│   │   └── server/bl.ts             bl CLI 适配层
│   └── middleware.ts                Auth 路由保护
├── packages/types/                  前后端共享 IO schema
├── supabase/                        DB schema / RLS / 配置文档
├── skill/                           麦当 IP 心法 markdown
├── PRD.md / ARCHITECTURE.md / WORKFLOW_DESIGN.md / SETUP.md / STACK.md
├── CLAUDE.md / .claude/CLAUDE.md    Claude Code 项目指引
└── .mcp.json                        Supabase MCP 配置
```

---

## 🎨 视觉设计

- 画布手绘风（卡片圆角 + 微阴影）+ 橘色调（麦当大王 IP 色）
- 节点按类别配色：起点 sky / 选题 orange / 内容 violet / 视觉 pink / 控制 amber
- 端口配色：text → sky / image → pink / video → purple / audio → green / json → orange

---

## 🛠️ 开发约定

- 节点类型 / definition / Canvas / Drawer / execute 五件套缺一不可（控制类节点可省 execute）
- IO schema 集中在 `packages/types/src/index.ts`，前后端共享，避免类型漂移
- 服务端模块顶部加 `import 'server-only'`，强制只能 server 用
- 提交前必跑 `pnpm --filter @maidan/web typecheck`

更详细的开发指引见 [`CLAUDE.md`](./CLAUDE.md) 和 [`.claude/CLAUDE.md`](./.claude/CLAUDE.md)。

---

## 📚 参考与致谢

- 节点引擎：[xyflow/xyflow](https://github.com/xyflow/xyflow)（React Flow）
- Omi 4 个 prompt 来自：[CzzzzzzJ/omi](https://github.com/CzzzzzzJ/omi)
- 百炼 CLI 文档：https://bailian.aliyun.com/cli

---

## 📅 路线图

- [x] **v0.1** — 16 节点 + 真实 LLM 调用 + 两条内置模板
- [x] **v0.1** — Skill 模板库 + Omi 流水线 + 拖图入画布 + PreviewModal
- [x] **v0.1** — Supabase 登录 + 模板持久化
- [ ] **v0.2** — 节点市场（左侧栏拖拽创建）+ 历史运行回看
- [ ] **v0.2** — 图片产物落 Supabase Storage + 跨设备同步
- [ ] **v0.2** — Vercel 部署（bl CLI → DashScope HTTP API 切换）
- [ ] **v0.3** — 模板市场（公开分享 / fork）+ 协作画布
- [ ] **v0.4** — 橘猫 IP 化（loading / empty state / 吉祥物）

---

## 📜 License

本项目仅作为**阿里云百炼 CLI 6.11 线下分享会演示**，不作生产用途。

作者：**麦当mdldm**（[GitHub @CzzzzzzJ](https://github.com/CzzzzzzJ)）
