# JingZhun

镜准，面向电商视觉运营场景的 AI Copilot。

它不只是“生成一张图”或“跑一次模型”的工具，而是一条围绕素材诊断和改稿执行构建的工作流：

`上传素材 -> 视觉质检 -> 自动改稿 -> 批量复盘`

镜准的核心目标，是帮助运营团队更快发现低转化素材的问题，并基于真实画面证据给出可执行的改稿方向。

## 为什么是镜准

- 真看图：先通过视觉模型观察素材，再生成诊断报告，不依赖空泛套话。
- 有证据：每条发现都要求落到具体画面细节、影响和行动建议。
- 可执行：输出改稿策略、首屏结构、字幕计划、分镜草案，而不是只有“建议优化”。
- 面向运营：从单素材诊断延伸到批量任务复盘，而不是只做单次生成。

## 当前能力

### 单素材三步工作流

1. 上传素材：支持图片或视频，自动解析商品草稿信息。
2. 视觉质检：基于 `bl vision describe` 先做视觉观察，再生成带证据链的质检报告。
3. 自动改稿：输出标题方向、首屏结构、字幕计划、分镜草案，并可对图片执行改稿生成。

### 双入口结构

- `/`：产品 Landing Page
- `/single`：单素材三步工作流
- `/batch`：批量运营看板

### 报告结构约束

- `visualObservation`：真实视觉观察，不允许泛化判断。
- `topFindings`：问题项列表，每条都包含画面证据、影响说明和行动建议。
- `remakeStrategy`：平台化改稿策略，直接服务下一步执行。

### 稳定性处理

- 兼容旧版 `sessionStorage` 报告结构，避免缓存导致前端崩溃。
- 对步骤 2 的分析请求做 in-flight 去重，规避 React 开发模式重复触发。
- 当本地 `bl` 或模型调用失败时，服务端提供 fallback 结果，方便继续调试流程。

## 技术栈

- Next.js 15
- React 19
- TypeScript
- pnpm workspace
- Supabase
- Bailian CLI `bl`

## 仓库结构

```text
.
├── apps/
│   └── visual-qc/          镜准主应用
├── packages/
│   └── types/              共享类型定义
├── .env.example
├── DEPLOY.md
├── tsconfig.base.json
└── README.md
```

核心代码集中在：

- `apps/visual-qc`
- `packages/types/src/index.ts`

## 快速开始

### 1. 前置要求

- Node.js >= 22.12
- pnpm >= 9
- 已安装并完成登录的 Bailian CLI

```bash
npm install -g bailian-cli
bl auth login
```

### 2. 安装依赖

```bash
git clone https://github.com/XiaoyangBi/JingZhun.git
cd JingZhun
pnpm install
```

### 3. 配置环境变量

复制 `.env.example` 为 `.env.local`，按需填写：

```bash
cp .env.example .env.local
```

最小可用配置通常只需要保证本机可以执行 `bl` 命令。

若要启用登录态和云端持久化，可继续配置：

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 4. 启动开发环境

```bash
pnpm dev
```

默认访问：

- `http://localhost:3001`

### 5. 常用命令

```bash
# 类型检查
pnpm typecheck

# 仅检查镜准应用
pnpm --filter @jingzhun/visual-qc typecheck

# 生产构建
pnpm build
```

## 部署说明

- 本地运行与环境变量：见 [DEPLOY.md](./DEPLOY.md)
- 未来若迁移到远程 API 模式，可在现有服务端适配层基础上替换 `bl` 调用实现

## 设计原则

- 证据优先：结论必须建立在具体画面观察上。
- 结构克制：页面更像“系统设置”，而不是高密度操作台。
- 多步骤分离：上传、诊断、改稿拆开处理，降低认知负担。
- 可扩展：共享类型和服务端适配层独立，便于后续替换模型或执行后端。

## 路线方向

- 视频改稿的完整成片生成链路
- 批量任务排序、筛选与复盘能力增强
- 更稳定的任务存储与云端同步
- 从本地 CLI 向远程 API 部署模式迁移

## License

当前仓库主要用于产品研发与原型验证。
