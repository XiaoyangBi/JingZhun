-- ============================================================
-- Maidan-Studio Supabase Schema v0.1
-- Last updated: 2026-06-05
-- Project ref: aufwxmcxlsdzbegsvhjd
-- ============================================================

-- ----------------------------------------------------------
-- Extensions
-- ----------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------
-- 1. profiles  — 用户扩展信息（auth.users 的镜像 + 业务字段）
-- ----------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique,
  display_name text,
  avatar_url  text,
  brand_persona jsonb default '{}'::jsonb,   -- 麦当 IP 风格 / 品牌调性
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ----------------------------------------------------------
-- 2. templates — 工作流模板（一个 DAG 的可复用版本）
-- ----------------------------------------------------------
create table if not exists public.templates (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  description text,
  cover_url   text,
  tags        text[] default '{}',
  is_public   boolean default false,
  forked_from uuid references public.templates(id) on delete set null,
  -- 画布数据：与 bl pipeline yaml 兼容
  graph       jsonb not null,            -- { nodes:[], edges:[], viewport:{} }
  version     integer not null default 1,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists idx_templates_owner on public.templates(owner_id);
create index if not exists idx_templates_public on public.templates(is_public) where is_public = true;
create index if not exists idx_templates_tags on public.templates using gin(tags);

-- ----------------------------------------------------------
-- 3. template_versions — 模板历史版本（回滚用）
-- ----------------------------------------------------------
create table if not exists public.template_versions (
  id          uuid primary key default uuid_generate_v4(),
  template_id uuid not null references public.templates(id) on delete cascade,
  version     integer not null,
  graph       jsonb not null,
  message     text,
  created_at  timestamptz default now(),
  unique(template_id, version)
);

-- ----------------------------------------------------------
-- 4. runs — 一次工作流执行记录
-- ----------------------------------------------------------
create table if not exists public.runs (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  template_id uuid references public.templates(id) on delete set null,
  template_version integer,
  name        text,
  status      text not null default 'pending'
              check (status in ('pending','running','awaiting_review','done','error','cancelled')),
  graph_snapshot jsonb not null,         -- 执行时的画布快照
  inputs      jsonb default '{}'::jsonb, -- 起点输入参数
  current_node_id text,                  -- 卡在哪个节点（审核暂停时用）
  error       jsonb,
  started_at  timestamptz default now(),
  finished_at timestamptz,
  created_at  timestamptz default now()
);
create index if not exists idx_runs_owner on public.runs(owner_id);
create index if not exists idx_runs_status on public.runs(status);
create index if not exists idx_runs_template on public.runs(template_id);

-- ----------------------------------------------------------
-- 5. node_runs — 单节点执行记录（一个 run 包含多个 node_runs）
-- ----------------------------------------------------------
create table if not exists public.node_runs (
  id          uuid primary key default uuid_generate_v4(),
  run_id      uuid not null references public.runs(id) on delete cascade,
  node_id     text not null,                  -- 画布上的节点 id
  node_type   text not null,                  -- TopicSearch / ScriptGen 等
  status      text not null default 'pending'
              check (status in ('pending','running','awaiting_review','done','error','skipped','locked')),
  config      jsonb default '{}'::jsonb,      -- 节点配置快照
  input       jsonb default '{}'::jsonb,
  output      jsonb default '{}'::jsonb,
  human_edited boolean default false,         -- 用户改过产物
  locked      boolean default false,          -- 重跑时跳过
  cost        jsonb default '{}'::jsonb,      -- token / 费用
  error       jsonb,
  logs        text,
  started_at  timestamptz,
  finished_at timestamptz,
  created_at  timestamptz default now()
);
create index if not exists idx_node_runs_run on public.node_runs(run_id);
create index if not exists idx_node_runs_status on public.node_runs(status);
create unique index if not exists uq_node_runs_run_node on public.node_runs(run_id, node_id);

-- ----------------------------------------------------------
-- 6. artifacts — 大文件产物指针（图/视/音）
-- ----------------------------------------------------------
create table if not exists public.artifacts (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  run_id      uuid references public.runs(id) on delete cascade,
  node_run_id uuid references public.node_runs(id) on delete cascade,
  kind        text not null check (kind in ('image','video','audio','file','text')),
  storage_path text not null,            -- supabase storage 中的路径
  mime_type   text,
  size_bytes  bigint,
  width       integer,
  height      integer,
  duration_ms integer,
  meta        jsonb default '{}'::jsonb,
  created_at  timestamptz default now()
);
create index if not exists idx_artifacts_owner on public.artifacts(owner_id);
create index if not exists idx_artifacts_run on public.artifacts(run_id);

-- ----------------------------------------------------------
-- 7. async_tasks — 长任务队列（视频生成等）
-- ----------------------------------------------------------
create table if not exists public.async_tasks (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  node_run_id uuid references public.node_runs(id) on delete cascade,
  provider    text not null default 'dashscope',
  task_id     text not null,                  -- DashScope task_id
  task_kind   text not null,                  -- video_generate / video_edit ...
  status      text not null default 'pending'
              check (status in ('pending','running','succeeded','failed')),
  payload     jsonb default '{}'::jsonb,
  result      jsonb default '{}'::jsonb,
  poll_count  integer default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists idx_async_tasks_status on public.async_tasks(status) where status in ('pending','running');

-- ----------------------------------------------------------
-- 8. usage_records — 用量与费用统计
-- ----------------------------------------------------------
create table if not exists public.usage_records (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  node_run_id uuid references public.node_runs(id) on delete cascade,
  model       text not null,
  input_tokens  integer default 0,
  output_tokens integer default 0,
  cost_cny    numeric(10,4) default 0,
  meta        jsonb default '{}'::jsonb,
  created_at  timestamptz default now()
);
create index if not exists idx_usage_owner_time on public.usage_records(owner_id, created_at desc);

-- ----------------------------------------------------------
-- updated_at 自动维护
-- ----------------------------------------------------------
create or replace function public.tg_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute function public.tg_set_updated_at();

drop trigger if exists set_updated_at on public.templates;
create trigger set_updated_at before update on public.templates
  for each row execute function public.tg_set_updated_at();

drop trigger if exists set_updated_at on public.async_tasks;
create trigger set_updated_at before update on public.async_tasks
  for each row execute function public.tg_set_updated_at();

-- ----------------------------------------------------------
-- 注册新用户时自动创建 profile
-- ----------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, split_part(new.email,'@',1), coalesce(new.raw_user_meta_data->>'name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
