# Deploy Guide

本文件用于说明镜准的最小本地运行方式，以及后续部署时需要关注的配置项。

## 本地开发

### 前置要求

- Node.js `>= 22.12`
- pnpm `>= 9`
- 已安装 Bailian CLI
- 已执行 `bl auth login`

### 安装

```bash
pnpm install
```

### 环境变量

复制 `.env.example` 到 `.env.local`：

```bash
cp .env.example .env.local
```

最小可用配置：

- 本机可执行 `bl`
- 本机已完成 `bl auth login`

可选配置项：

```env
# 显式指定 bl 路径
BL_BIN=/usr/local/bin/bl

# 模型配置
VISUAL_QC_VISION_MODEL=qwen3-vl-plus
VISUAL_QC_PARSE_MODEL=qwen3.7-max
VISUAL_QC_ANALYZE_MODEL=qwen3.7-max
VISUAL_QC_REMAKE_MODEL=qwen3.7-max
VISUAL_QC_IMAGE_MODEL=qwen-image-2.0

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# 应用地址
NEXT_PUBLIC_APP_URL=http://localhost:3001
NEXT_PUBLIC_VISUAL_QC_URL=http://localhost:3001
NEXT_PUBLIC_STUDIO_URL=
```

### 启动

```bash
pnpm dev
```

默认访问：

- `http://localhost:3001`

### 验证

```bash
pnpm typecheck
pnpm build
```

## 部署建议

### 当前模式

当前仓库默认采用本地 `bl` CLI 调用模型：

- 服务端通过 `execa` 调起 `bl`
- 适合本地开发与原型验证
- 依赖部署环境中可用的 `bl` 和本地凭证

### 部署到远程环境时的注意点

- 若目标平台不能稳定提供 `bl` 命令，建议改为直连模型 API
- 当前代码已经把模型调用收敛在 `apps/visual-qc/lib/server/bl.ts`
- 若后续改为 HTTP 模式，优先替换这一层，尽量不改上层业务逻辑

### 环境约束

- 步骤 2 的分析依赖多模态模型
- 图片改稿依赖图像生成或编辑模型
- 若不接 Supabase，登录和持久化能力会降级，但主流程仍可跑通

## 生产化建议

- 为 `.data` 或任务存储目录切换到更稳定的持久化方案
- 为生成素材和上传素材接入对象存储
- 为分析、改稿接口补充鉴权和限流
- 为模型调用增加重试、超时和观测日志
