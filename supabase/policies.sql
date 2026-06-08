-- ============================================================
-- Maidan-Studio Row Level Security Policies
-- 在 schema.sql 之后执行
-- ============================================================

-- 全部表开启 RLS
alter table public.profiles         enable row level security;
alter table public.templates        enable row level security;
alter table public.template_versions enable row level security;
alter table public.runs             enable row level security;
alter table public.node_runs        enable row level security;
alter table public.artifacts        enable row level security;
alter table public.async_tasks      enable row level security;
alter table public.usage_records    enable row level security;

-- ----------------------------------------------------------
-- profiles
-- ----------------------------------------------------------
drop policy if exists "profile_self_read" on public.profiles;
create policy "profile_self_read" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profile_self_update" on public.profiles;
create policy "profile_self_update" on public.profiles
  for update using (auth.uid() = id);

-- ----------------------------------------------------------
-- templates：自己的随便操作；公开模板任何人都能 select
-- ----------------------------------------------------------
drop policy if exists "templates_owner_all" on public.templates;
create policy "templates_owner_all" on public.templates
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "templates_public_read" on public.templates;
create policy "templates_public_read" on public.templates
  for select using (is_public = true);

-- ----------------------------------------------------------
-- template_versions：跟随模板归属
-- ----------------------------------------------------------
drop policy if exists "tpl_versions_owner_all" on public.template_versions;
create policy "tpl_versions_owner_all" on public.template_versions
  for all using (
    exists (select 1 from public.templates t
            where t.id = template_versions.template_id and t.owner_id = auth.uid())
  );

-- ----------------------------------------------------------
-- runs / node_runs / artifacts / async_tasks / usage_records
-- 一律：owner_id = auth.uid()
-- ----------------------------------------------------------
drop policy if exists "runs_owner_all" on public.runs;
create policy "runs_owner_all" on public.runs
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "node_runs_via_run" on public.node_runs;
create policy "node_runs_via_run" on public.node_runs
  for all using (
    exists (select 1 from public.runs r
            where r.id = node_runs.run_id and r.owner_id = auth.uid())
  );

drop policy if exists "artifacts_owner_all" on public.artifacts;
create policy "artifacts_owner_all" on public.artifacts
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "async_tasks_owner_all" on public.async_tasks;
create policy "async_tasks_owner_all" on public.async_tasks
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "usage_owner_read" on public.usage_records;
create policy "usage_owner_read" on public.usage_records
  for select using (auth.uid() = owner_id);

-- ----------------------------------------------------------
-- Storage Bucket 策略（在 Dashboard 创建后再跑）
-- 建议建两个 bucket：
--   - artifacts (private)：图/视/音产物
--   - covers (public)：模板封面
-- ----------------------------------------------------------
-- artifacts: 用户只能读写自己 owner_id 命名空间下的文件
-- 路径约定：artifacts/{owner_id}/{run_id}/{filename}

-- 在 Storage 策略 UI 里配，或用以下 SQL：
-- create policy "artifacts_owner_rw" on storage.objects
--   for all using (
--     bucket_id = 'artifacts'
--     and (storage.foldername(name))[1] = auth.uid()::text
--   );
