# JingZhun

镜准，面向电商视觉运营场景的 AI Copilot。

它不是单次生成工具，而是一个围绕“上传素材 -> 视觉质检 -> 自动改稿 -> 批量复盘”搭建的工作流应用，帮助运营团队更快发现低转化素材的问题，并基于真实画面证据给出可执行的改稿方案。

## 项目定位

- 单素材诊断：上传主图或短视频，三步完成诊断与改稿建议。
- 批量运营复盘：沉淀任务记录，支持继续生成与统一复盘。
- 真看图质检：先通过视觉模型观察素材，再生成开放式诊断报告。
- 平台化改稿：根据淘宝、天猫、京东、抖音、小红书、拼多多等平台语境给出改稿方向。

## 当前能力

### 1. 双入口结构

- `/`：Landing Page，作为镜准的产品入口。
- `/single`：单素材三步工作流。
- `/batch`：批量运营看板。

### 2. 单素材三步工作流

1. 上传素材：支持图片或视频，自动解析商品草稿信息。
2. 视觉质检：基于 `bl vision describe` 先做视觉观察，再生成带证据链的质检报告。
3. 自动改稿：输出标题方向、首屏结构、字幕计划、分镜草案，并可对图片执行改稿生成。

### 3. 视觉质检报告结构

报告核心字段已抽象为共享类型，重点包括：

- `visualObservation`：真实视觉观察，不允许空泛套话。
- `topFindings`：问题项列表，每条都要附带画面证据、影响说明和行动建议。
- `remakeStrategy`：改稿策略，面向平台化执行。

### 4. 兼容性与稳定性

- 前端对旧版 `sessionStorage` 报告结构做了归一化兼容。
- 步骤 2 的分析请求做了前端 in-flight 去重，避免 React 开发模式下重复触发后端写入竞争。
- 本地未安装 `bl` 或模型调用失败时，服务端提供 fallback 兜底结果，方便继续调试流程。

## 技术栈

- Next.js 15
- React 19
- TypeScript
- pnpm workspace
- Supabase
- Bailian CLI (`bl`)

## 仓库结构

```text
.
├── apps/
│   ├── visual-qc/          镜准主应用
│   └── web/                原有工作区，当前仓库中保留
├── packages/
│   └── types/              共享类型定义，含 Visual QC schema
├── supabase/               数据库相关脚本与配置
└── README.md
```

镜准相关的核心代码主要位于：

- `apps/visual-qc`
- `packages/types/src/index.ts`

## 快速开始

### 前置要求

- Node.js >= 22.12
- pnpm >= 9
- 已安装并完成登录的 Bailian CLI

```bash
npm install -g bailian-cli
bl auth login
```

### 安装依赖

```bash
git clone https://github.com/XiaoyangBi/JingZhun.git
cd JingZhun
pnpm install
```

### 环境变量

在仓库根目录创建 `.env.local`：

```env
# Bailian / DashScope
DASHSCOPE_API_KEY=sk-your-key

# Optional: Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

说明：

- 若不接 Supabase，部分登录或持久化能力不可用，但本地流程仍可继续开发。
- 若要跑通视觉分析与自动改稿，需要本机可执行 `bl` 命令。

### 启动镜准

```bash
pnpm --filter @maidan/visual-qc dev
```

默认访问：

- `http://localhost:3001`

### 常用命令

```bash
# 仅检查镜准应用
pnpm --filter @maidan/visual-qc typecheck

# 构建镜准应用
pnpm --filter @maidan/visual-qc build

# 根目录工作区类型检查
pnpm typecheck
```

## 设计原则

- 证据优先：结论必须建立在具体画面观察上。
- 结构克制：页面更像“系统设置”而非高密度工作台。
- 多步骤分离：上传、诊断、改稿拆开处理，降低认知负担。
- 可扩展：共享类型和服务端适配层独立，便于后续替换模型或执行后端。

## 后续方向

- 视频改稿的完整成片生成链路
- 批量任务排序、筛选与复盘能力增强
- 更稳定的任务存储与云端同步
- 从本地 CLI 向远程 API 部署模式迁移

## License

当前仓库主要用于产品研发与原型验证。
