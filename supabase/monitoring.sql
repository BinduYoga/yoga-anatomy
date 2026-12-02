-- ============================================================
-- 用量監控（管理者在 SQL Editor 執行；只讀，不會修改資料）
-- 建議每週看一次，或在 Supabase Dashboard → Reports 設定用量警示。
-- 結果只顯示 user_id，不顯示 email；需要聯絡使用者時再到 Authentication → Users 查。
-- ============================================================

-- 1. 使用者總數、序列總數、資料總量
select
  (select count(*) from auth.users)                                   as users,
  (select count(*) from public.sequences where not deleted)           as live_sequences,
  (select count(*) from public.sequences where deleted)               as tombstones,
  pg_size_pretty(sum(pg_column_size(data))::bigint)                   as data_size
from public.sequences;

-- 2. 容量排行（接近 300 份或 5 MB 上限的使用者）
select user_id,
       count(*)                                              as sequences,
       count(*) filter (where deleted)                       as deleted,
       pg_size_pretty(sum(pg_column_size(data))::bigint)     as size,
       max(updated_at)                                       as last_write
from public.sequences
group by user_id
order by sum(pg_column_size(data)) desc
limit 20;

-- 3. 最近一分鐘寫入最頻繁的使用者（上限 120 次／分鐘）
select user_id, n as writes_in_window, window_start
from public.write_counters
where window_start > now() - interval '5 minutes'
order by n desc
limit 20;

-- 4. 最近 24 小時新增的帳號數（異常註冊）
select date_trunc('hour', created_at) as hour, count(*) as new_users
from auth.users
where created_at > now() - interval '24 hours'
group by 1 order by 1;
