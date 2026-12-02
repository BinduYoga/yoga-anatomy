-- ============================================================
-- 瑜伽體式解剖圖譜：Supabase 資料表、RLS、權限與即時同步設定
-- 在 Supabase 專案的 SQL Editor 貼上全部內容後按 Run。
-- 可以重複執行：已存在的物件會略過或更新。
-- ============================================================

-- 1. 每份序列一列 ------------------------------------------------
create table if not exists public.sequences (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  seq_id     text        not null,                     -- 前端的序列 id，例如 s1abc、ex1
  name       text        not null default '',
  data       jsonb       not null default '{}'::jsonb, -- { items, peaks, memo, example }
  deleted    boolean     not null default false,       -- 刪除時留下「墓碑」，其他裝置才知道要刪
  version    integer     not null default 1,           -- 樂觀鎖：每次更新由伺服器 +1
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, seq_id),
  constraint sequences_seq_id_format check (seq_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  constraint sequences_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint sequences_data_size check (pg_column_size(data) < 512000)
);
create index if not exists sequences_user_updated on public.sequences (user_id, updated_at);

-- 2. 每位使用者一列設定（每息秒數、已加入過的內建範本），也有版本控制 --
create table if not exists public.user_settings (
  user_id    uuid        primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  version    integer     not null default 1,
  updated_at timestamptz not null default now(),
  constraint user_settings_data_is_object check (jsonb_typeof(data) = 'object')
);
alter table public.user_settings add column if not exists version integer not null default 1;

-- 3. 版本與時間由伺服器維護，前端無法竄改 ------------------------
create or replace function public.versioned_before_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
  else
    new.user_id := old.user_id;          -- 不能把資料改成別人的
    new.version := old.version + 1;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;

create or replace function public.sequences_keep_ids() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.created_at := now();
  else new.seq_id := old.seq_id; new.created_at := old.created_at; end if;
  return new;
end $$;

drop trigger if exists sequences_before_write on public.sequences;
create trigger sequences_before_write before insert or update on public.sequences
  for each row execute function public.versioned_before_write();
drop trigger if exists sequences_keep_ids on public.sequences;
create trigger sequences_keep_ids before insert or update on public.sequences
  for each row execute function public.sequences_keep_ids();

drop trigger if exists user_settings_before_write on public.user_settings;
drop trigger if exists user_settings_touch on public.user_settings;
create trigger user_settings_before_write before insert or update on public.user_settings
  for each row execute function public.versioned_before_write();

-- 4. 權限：明確只開放給已登入的 authenticated，訪客 anon 完全不行 --
revoke all on public.sequences, public.user_settings from public, anon;
grant select, insert, update, delete on public.sequences, public.user_settings to authenticated;

-- 5. Row Level Security：每個人只能讀寫自己的資料 ------------------
alter table public.sequences     enable row level security;
alter table public.user_settings enable row level security;
alter table public.sequences     force row level security;
alter table public.user_settings force row level security;

drop policy if exists "sequences: own rows" on public.sequences;
drop policy if exists "sequences: select own" on public.sequences;
drop policy if exists "sequences: insert own" on public.sequences;
drop policy if exists "sequences: update own" on public.sequences;
drop policy if exists "sequences: delete own" on public.sequences;
create policy "sequences: select own" on public.sequences for select to authenticated using ((select auth.uid()) = user_id);
create policy "sequences: insert own" on public.sequences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "sequences: update own" on public.sequences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "sequences: delete own" on public.sequences for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "user_settings: own row" on public.user_settings;
drop policy if exists "user_settings: select own" on public.user_settings;
drop policy if exists "user_settings: insert own" on public.user_settings;
drop policy if exists "user_settings: update own" on public.user_settings;
drop policy if exists "user_settings: delete own" on public.user_settings;
create policy "user_settings: select own" on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_settings: insert own" on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_settings: update own" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_settings: delete own" on public.user_settings for delete to authenticated using ((select auth.uid()) = user_id);

-- 5b. 資料大小、儲存額度與寫入頻率限制（防濫用） ----------------
alter table public.sequences drop constraint if exists sequences_name_len;
alter table public.sequences add constraint sequences_name_len check (char_length(name) <= 120);
alter table public.sequences drop constraint if exists sequences_items_max;
alter table public.sequences add constraint sequences_items_max
  check (jsonb_typeof(data->'items') is distinct from 'array' or jsonb_array_length(data->'items') <= 300);
alter table public.sequences drop constraint if exists sequences_memo_len;
alter table public.sequences add constraint sequences_memo_len check (char_length(coalesce(data->>'memo', '')) <= 4000);
alter table public.user_settings drop constraint if exists user_settings_data_size;
alter table public.user_settings add constraint user_settings_data_size check (pg_column_size(data) < 16384);

-- 每位使用者最多 300 份序列（含已刪除的墓碑）、總容量 5 MB
create or replace function public.enforce_sequence_quota() returns trigger
language plpgsql set search_path = '' as $$
declare n integer; total bigint;
begin
  if tg_op = 'INSERT' then
    select count(*) into n from public.sequences where user_id = new.user_id;
    if n >= 300 then raise exception 'sequence quota exceeded (300)' using errcode = 'P0413'; end if;
  end if;
  select coalesce(sum(pg_column_size(data)), 0) into total
    from public.sequences where user_id = new.user_id and seq_id <> new.seq_id;
  if total + pg_column_size(new.data) > 5 * 1024 * 1024 then
    raise exception 'storage quota exceeded (5 MB)' using errcode = 'P0413';
  end if;
  return new;
end $$;
drop trigger if exists sequences_quota on public.sequences;
create trigger sequences_quota before insert or update on public.sequences
  for each row execute function public.enforce_sequence_quota();

-- 每位使用者每分鐘最多 120 次寫入（序列＋設定合計）
create table if not exists public.write_counters (
  user_id      uuid        primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null default now(),
  n            integer     not null default 0
);
alter table public.write_counters enable row level security;
alter table public.write_counters force row level security;
revoke all on public.write_counters from public, anon, authenticated;   -- 沒有任何 policy：前端完全碰不到

create or replace function public.enforce_write_rate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c integer;
begin
  if uid is null then return coalesce(new, old); end if;           -- 管理者在 SQL Editor 操作時不限制
  if current_setting('app.bulk_delete', true) = 'on' then return coalesce(new, old); end if;   -- 刪除帳號時整批刪除不計入
  insert into public.write_counters as w (user_id, window_start, n) values (uid, now(), 1)
  on conflict (user_id) do update set
    n            = case when w.window_start < now() - interval '1 minute' then 1 else w.n + 1 end,
    window_start = case when w.window_start < now() - interval '1 minute' then now() else w.window_start end
  returning n into c;
  if c > 120 then raise exception 'write rate limit exceeded' using errcode = 'P0429'; end if;
  return coalesce(new, old);
end $$;
revoke all on function public.enforce_write_rate() from public, anon, authenticated;
drop trigger if exists sequences_rate on public.sequences;
create trigger sequences_rate before insert or update or delete on public.sequences
  for each row execute function public.enforce_write_rate();
drop trigger if exists user_settings_rate on public.user_settings;
create trigger user_settings_rate before insert or update or delete on public.user_settings
  for each row execute function public.enforce_write_rate();

-- 6. 刪除自己的雲端資料與帳號（只能刪自己；序列和設定會跟著 cascade 刪除）
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform set_config('app.bulk_delete', 'on', true);               -- 只在這個交易內有效
  delete from public.sequences where user_id = uid;
  delete from public.user_settings where user_id = uid;
  delete from public.write_counters where user_id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 7. 即時同步：讓其他裝置立刻收到變更（Realtime 也會套用 RLS）------
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sequences') then
    alter publication supabase_realtime add table public.sequences;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_settings') then
    alter publication supabase_realtime add table public.user_settings;
  end if;
end $$;
