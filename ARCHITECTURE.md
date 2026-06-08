# Maidan-Studio 系统架构

> 最后更新：2026-06-05
> v0.1 本地开发架构 → v0.2 Vercel + Supabase 上线架构

---

## 一、整体分层

```
┌─────────────────────────────────────────────────────────┐
│                     用户浏览器                            │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Next.js 前端 (React Flow 主画布 + Excalidraw 副)    ││
│  └─────────────────────────────────────────────────────┘│
└────────────┬─────────────────┬──────────────────────────┘
             │                 │
   HTTP/SSE  │                 │  Supabase JS Client
             │                 │  (Auth/DB/Storage/Realtime)
             ▼                 ▼
┌──────────────────────┐  ┌──────────────────────────────┐
│  Hono API 服务       │  │  Supabase Cloud              │
│  ┌────────────────┐  │  │  ┌────────────────────────┐  │
│  │ Pipeline 调度  │  │  │  │ Postgres (业务数据)    │  │
│  │ DAG 拓扑排序   │  │  │  ├────────────────────────┤  │
│  │ 节点执行       │  │  │  │ Auth (登录会话)        │  │
│  │ 状态推送 SSE   │  │  │  ├────────────────────────┤  │
│  └────────┬───────┘  │  │  │ Storage (图/视/音)     │  │
│           │          │  │  ├────────────────────────┤  │
│  ┌────────▼───────┐  │  │  │ Realtime (订阅)        │  │
│  │ AI 适配层       │  │  │  ├────────────────────────┤  │
│  │ ─ bl-cli (v0.1)│  │  │  │ Edge Functions (v0.2)  │  │
│  │ ─ dashscope    │  │  │  └────────────────────────┘  │
│  │   (v0.2)        │  │  └──────────────────────────────┘
│  └────────┬───────┘  │
└───────────┼──────────┘
            │
            ▼
   ┌────────────────┐
   │ DashScope API  │
   │ (百炼云端)      │
   └────────────────┘
```

---

## 二、v0.1 本地开发架构

```
[浏览器]                  [本机]
   │                         │
   │  GET /                  │
   ├────────────────────────►│ Next.js dev server :3000
   │  (画布前端)              │
   │                         │
   │  POST /api/run-node     │
   ├────────────────────────►│ Hono :3001
   │                         │   │
   │                         │   ├─► execa('bl', ['text','chat',...])
   │                         │   │   ↓ stdout JSON
   │                         │   │
   │  SSE /api/stream        │   ├─► 推送状态变化
   │◄────────────────────────┤   │
   │  (节点状态/产物推送)     │   │
   │                         │   ├─► Supabase JS:
   │                         │   │   - 写入 runs 表
   │                         │   │   - 上传产物到 Storage
```

**特点**：
- 全部在本机跑，可断网调试 Supabase 部分
- bl 走子进程，能力完整覆盖
- Supabase 走云端，本地不需要装 Postgres

---

## 三、v0.2 Vercel 上线架构

```
[浏览器]                                    [Vercel]
   │                                           │
   │  GET / (静态资源)                         │
   ├──────────────────────────────────────────►│ Vercel Edge / CDN
   │                                           │
   │  POST /api/run-node                       │
   ├──────────────────────────────────────────►│ Vercel Function (Hono)
   │                                           │   │
   │                                           │   └─► fetch DashScope API
   │                                           │
   │  GET /api/stream (SSE)                    │
   ├──────────────────────────────────────────►│ Vercel Function (流式)
   │                                           │
   │  Supabase JS（直连）                      │
   ├─────────────────────────────────────────────┐
   │                                              ▼
   │                                    ┌────────────────────┐
   │                                    │ Supabase Cloud     │
   │                                    │  (DB/Auth/Storage) │
   │                                    └────────────────────┘
```

**关键变化 vs v0.1**：
| 项 | v0.1 本地 | v0.2 Vercel |
|---|---|---|
| AI 调用 | spawn `bl` | fetch DashScope HTTP |
| 部署 | localhost | Vercel Functions |
| 长任务 | 进程内轮询 | task_id 入库 + 客户端轮询 / Edge Function |

---

## 四、核心数据流：一次工作流执行

```
1. 用户在画布点 ▶️ 运行
        │
        ▼
2. 前端把画布序列化为 DAG (nodes[] + edges[])
        │
        ▼
3. POST /api/runs 创建 run 记录 → 拿 run_id
        │
        ▼
4. 后端拓扑排序节点
        │
        ▼
5. 按依赖顺序执行节点：
   ┌─────────────────────────────────┐
   │ for node in topo_order:          │
   │   - 收集上游输出作为输入          │
   │   - 调 AI 适配层（bl 或 HTTP）    │
   │   - 大文件传 Supabase Storage    │
   │   - 小数据写 node_runs.output    │
   │   - SSE 推送状态变化              │
   │   - 遇 Review 节点 → 暂停        │
   └─────────────────────────────────┘
        │
        ▼
6. Review 节点暂停时：
   - 状态写 'awaiting_review'
   - 前端弹出审核抽屉
   - 用户编辑产物后 POST /api/runs/:id/resume
   - 后端继续执行下游
        │
        ▼
7. 全部完成 → run.status = 'done'
   - 前端提示完成
   - 一键归档到飞书 / FlowUs
```

---

## 五、节点执行模型

```typescript
// 节点契约（前后端共享）
interface NodeRun {
  id: string;
  node_id: string;
  type: NodeType;
  status: 'pending' | 'running' | 'awaiting_review' | 'done' | 'error' | 'skipped';
  config: Record<string, any>;     // prompt/model/temperature 等
  input: Record<string, any>;      // 上游汇聚的数据
  output: Record<string, any>;     // 产物
  artifacts: Artifact[];           // 大文件指针（Supabase Storage URL）
  error?: { code: string; message: string };
  human_edited?: boolean;          // 用户改过产物
  locked?: boolean;                // 重跑时跳过
  started_at: timestamp;
  finished_at?: timestamp;
}

// AI 适配层接口（统一前后端调用）
interface AIAdapter {
  textChat(opts: TextChatOpts): Promise<TextResult>;
  imageGenerate(opts: ImageOpts): Promise<ImageResult>;
  videoGenerate(opts: VideoOpts): Promise<VideoTask>;
  searchWeb(query: string): Promise<SearchResult>;
  // ...
}

// v0.1 实现：spawn bl
// v0.2 实现：fetch DashScope
```

---

## 六、状态推送：SSE vs Supabase Realtime

| 方案 | 优势 | 劣势 |
|---|---|---|
| **后端 SSE** (v0.1) | 简单直接 | 需要后端常驻 |
| **Supabase Realtime** (v0.2) | 客户端订阅表变化，无需后端中转 | 需要写库才能触发 |
| **混合** (推荐) | 后端写表 → Realtime 订阅 → 自动推送 | 需要 RLS 策略 |

**v0.1 用 SSE**（简单）；**v0.2 切 Realtime**（更适合 Vercel Functions 无状态特性）。

---

## 七、关键设计决策

### 1. 为什么不直接在前端调 DashScope？
- API Key 暴露给浏览器有泄露风险
- 后端可统一计费/限流/缓存
- 但简单的 text chat 调用未来可考虑前端直调（user 的 key 由其自己保管）

### 2. 大文件怎么处理？
- bl 命令输出本地文件（v0.1） → 后端读取 → 上传 Supabase Storage → 入库存 URL
- DashScope 直接给 URL（v0.2） → 后端下载 → 转存 Supabase Storage（百炼 URL 7 天过期）

### 3. 长任务（视频生成 5 分钟+）怎么办？
- v0.1：后端进程内轮询 `bl video task get`
- v0.2：创建任务后立即返回 task_id，前端订阅 Supabase Realtime；后端用 Edge Function Cron 定时拉

### 4. 模板版本怎么管？
- 每次保存生成新 version
- 旧 version 保留，可回滚
- 模板 YAML 与 `bl pipeline run` 兼容（高级用户可纯 CLI 跑）

---

## 八、安全与权限

| 层 | 措施 |
|---|---|
| 浏览器 → API | Supabase Auth JWT |
| API → DashScope | 服务端持有 DASHSCOPE_API_KEY，前端永不接触 |
| 数据库 | Row Level Security：用户只能读写自己的数据 |
| Storage | 私有 bucket + signed URL |
| 模板分享 | 公开模板复制为新模板，不允许直接修改原作者的 |

---

## 九、可观测性（v0.2）

- 节点执行日志：写 `node_runs.logs`
- 错误上报：Sentry（可选）
- 用量统计：每次调用记 token/费用到 `usage_records`
- 用户行为：Vercel Analytics
