# Supabase 配置指南

> 项目 ref: `aufwxmcxlsdzbegsvhjd`
> Dashboard: https://supabase.com/dashboard/project/aufwxmcxlsdzbegsvhjd

---

## 一、连接信息

获取以下三项填入 `.env.local`：

| 变量 | 在哪里找 |
|---|---|
| `SUPABASE_URL` | Dashboard → Settings → API → Project URL |
| `SUPABASE_ANON_KEY` | Dashboard → Settings → API → anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | Dashboard → Settings → API → service_role（⚠️ 仅后端用） |

---

## 二、初始化数据库

### 步骤 1：执行 schema.sql

Dashboard → SQL Editor → New query → 粘贴 `supabase/schema.sql` 全部内容 → Run。

会创建 8 张表：
- `profiles` 用户扩展
- `templates` + `template_versions` 工作流模板
- `runs` + `node_runs` 执行记录
- `artifacts` 大文件指针
- `async_tasks` 长任务队列
- `usage_records` 用量统计

### 步骤 2：执行 policies.sql

同一个 SQL Editor，粘贴 `supabase/policies.sql` → Run。

会为所有表开启 RLS，并创建"用户只能读写自己数据 + 公开模板任何人可读"的策略。

### 步骤 3：Storage Bucket

✅ 已创建：`save`（private）— 统一存储入口
- 路径约定：`{owner_id}/{run_id}/{filename}`
- RLS 策略已通过 migration `storage_save_policies` 配好（用户只能读写自己 owner_id 路径下的对象）
- 模板封面等公开内容可加 `public/` 前缀，并在策略里放行（按需扩展）

### 步骤 4：开启 Realtime（可选 v0.2）

Dashboard → Database → Replication → 启用：
- `runs` 表
- `node_runs` 表

前端就能订阅状态变化实时刷新画布。

---

## 三、Supabase MCP 接入 Claude Code

### 在项目根目录注册 MCP

```bash
cd /Users/caozijian/Desktop/bailian-cli
claude mcp add --scope project \
  --transport http \
  supabase \
  "https://mcp.supabase.com/mcp?project_ref=aufwxmcxlsdzbegsvhjd"
```

⚠️ 注意：当前会话中 MCP 还未生效。**重启 Claude Code** 后才能直接调用 Supabase 工具（建表 / 查询 / 改策略）。

注册成功后，Claude 可以：
- 直接执行 SQL（无需手动复制到 Dashboard）
- 查表结构、记录
- 操作 Storage
- 创建 Edge Functions

---

## 四、本地开发流程

```bash
# 1. 把环境变量填到 .env.local
cp .env.example .env.local

# 2. 测试 Supabase 连通
node -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
sb.from('profiles').select('count').then(r => console.log(r));
"

# 3. 之后用 supabase-js 即可
```

---

## 五、生产部署到 Vercel

### Vercel 项目变量

Project → Settings → Environment Variables 添加：

| 变量 | 值 | 暴露给 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 同 SUPABASE_URL | Browser |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 同 SUPABASE_ANON_KEY | Browser |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role | Server only |
| `DASHSCOPE_API_KEY` | sk-091854... | Server only |

### Auth 回调 URL

Supabase Dashboard → Authentication → URL Configuration：
- Site URL: `https://your-domain.vercel.app`
- Redirect URLs: 加 `https://your-domain.vercel.app/auth/callback`

---

## 六、常用 SQL 速查

```sql
-- 我的所有运行记录
select * from runs where owner_id = auth.uid() order by started_at desc;

-- 当前正在运行的节点
select node_id, status, started_at
from node_runs nr
join runs r on r.id = nr.run_id
where r.owner_id = auth.uid() and nr.status = 'running';

-- 我本月的总花费
select sum(cost_cny)
from usage_records
where owner_id = auth.uid()
  and created_at > date_trunc('month', now());

-- 公开模板排行榜
select t.name, count(*) as fork_count
from templates t
left join templates f on f.forked_from = t.id
where t.is_public = true
group by t.id
order by fork_count desc
limit 20;
```

---

## 七、故障排查

| 错误 | 原因 | 处理 |
|---|---|---|
| `permission denied for schema public` | RLS 策略缺失 | 重跑 policies.sql |
| `JWT expired` | Auth token 过期 | 前端调 `supabase.auth.refreshSession()` |
| Storage 上传 403 | bucket 策略未配 | 在 Bucket → Policies 加路径前缀策略 |
| Realtime 订阅没收到 | 表未启用 Replication | Database → Replication 勾选对应表 |
