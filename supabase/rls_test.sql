-- ============================================================
-- RLS 安全測試：模擬 authenticated 角色與 JWT 使用者 id，不靠管理員權限判斷。
-- 在 SQL Editor 貼上全部內容後按 Run。
-- 全部包在一個交易裡，最後 rollback，不會留下任何測試資料。
-- 成功時最後會看到 NOTICE：ALL RLS TESTS PASSED；任何一項失敗會直接報錯並停止。
-- ============================================================
begin;

-- 測試用的兩個假帳號（只存在於這個交易中）
insert into auth.users (id, aud, role, email)
values ('11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'rls-test-a@example.invalid'),
       ('22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'rls-test-b@example.invalid'),
       ('33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'rls-test-c@example.invalid');

-- ---------- 以使用者 A 的身分 ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

insert into public.sequences (seq_id, name, data) values ('rls-a1', 'A 的序列', '{"items":[]}');
insert into public.user_settings (data) values ('{"breath":8}');

do $$
declare n int;
begin
  if (select count(*) from public.sequences) <> 1 then raise exception 'A 應該只看到自己的 1 份序列'; end if;
  if (select user_id from public.sequences where seq_id = 'rls-a1') <> '11111111-1111-4111-8111-111111111111'
    then raise exception 'user_id 沒有自動設成 A'; end if;
  -- 樂觀鎖：用正確版本更新 1 筆，用舊版本更新 0 筆
  update public.sequences set name = 'A v2' where seq_id = 'rls-a1' and version = 1;
  get diagnostics n = row_count; if n <> 1 then raise exception '正確版本應更新 1 筆，實際 %', n; end if;
  update public.sequences set name = 'A stale' where seq_id = 'rls-a1' and version = 1;
  get diagnostics n = row_count; if n <> 0 then raise exception '舊版本不應更新，實際 %', n; end if;
  if (select version from public.sequences where seq_id = 'rls-a1') <> 2 then raise exception 'version 應為 2'; end if;
  -- 前端送來的 version 會被伺服器忽略
  update public.sequences set version = 999 where seq_id = 'rls-a1';
  if (select version from public.sequences where seq_id = 'rls-a1') <> 3 then raise exception 'version 不應被前端竄改'; end if;
  update public.user_settings set data = '{"breath":6}';
  if (select version from public.user_settings) <> 2 then raise exception 'user_settings 版本應為 2'; end if;
end $$;

-- ---------- 以使用者 B 的身分 ----------
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

do $$
declare n int;
begin
  if (select count(*) from public.sequences) <> 0 then raise exception 'B 讀得到 A 的序列'; end if;
  if (select count(*) from public.user_settings) <> 0 then raise exception 'B 讀得到 A 的設定'; end if;
  update public.sequences set name = 'hacked' where seq_id = 'rls-a1';
  get diagnostics n = row_count; if n <> 0 then raise exception 'B 改到了 A 的序列'; end if;
  update public.user_settings set data = '{}';
  get diagnostics n = row_count; if n <> 0 then raise exception 'B 改到了 A 的設定'; end if;
  delete from public.sequences where seq_id = 'rls-a1';
  get diagnostics n = row_count; if n <> 0 then raise exception 'B 刪到了 A 的序列'; end if;
  begin
    insert into public.sequences (user_id, seq_id, name) values ('11111111-1111-4111-8111-111111111111', 'evil', 'x');
    raise exception 'B 冒充 A 新增成功（不應該）';
  exception when insufficient_privilege then null;
  end;
  -- B 呼叫刪除帳號只會刪到自己
  perform public.delete_my_account();
end $$;

-- ---------- 回到 A：資料應該完好 ----------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
do $$
begin
  if (select name from public.sequences where seq_id = 'rls-a1') <> 'A v2' then raise exception 'A 的資料被動到了'; end if;
end $$;

-- ---------- 使用者 C 建立自己的序列（B 已在上面刪除帳號，改用 C 當「另一個人」） ----------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
insert into public.sequences (seq_id, name, data) values ('rls-c1', 'C 的序列', '{"items":[]}');

-- ---------- A 主動攻擊 C 的資料：讀取、修改、刪除、改 user_id ----------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
do $$
declare n int;
begin
  -- 直接指定 C 的 user_id / seq_id 也讀不到
  if (select count(*) from public.sequences where user_id = '33333333-3333-4333-8333-333333333333') <> 0
    then raise exception 'A 用 user_id 讀到了 C 的序列'; end if;
  if (select count(*) from public.sequences where seq_id = 'rls-c1') <> 0
    then raise exception 'A 用 seq_id 讀到了 C 的序列'; end if;
  -- 修改、刪除 C 的序列：0 筆
  update public.sequences set name = 'hacked by A' where user_id = '33333333-3333-4333-8333-333333333333' and seq_id = 'rls-c1';
  get diagnostics n = row_count; if n <> 0 then raise exception 'A 改到了 C 的序列'; end if;
  delete from public.sequences where user_id = '33333333-3333-4333-8333-333333333333';
  get diagnostics n = row_count; if n <> 0 then raise exception 'A 刪到了 C 的序列'; end if;
  -- 把自己的序列 user_id 改成 C：必須被 RLS 擋下（with check）
  begin
    update public.sequences set user_id = '33333333-3333-4333-8333-333333333333' where seq_id = 'rls-a1';
    raise exception 'A 把自己的序列轉給 C 成功（不應該）';
  exception when insufficient_privilege then null;
  end;
  -- 把自己的序列改成 C 的 seq_id：seq_id 由伺服器鎖定，不會變
  update public.sequences set seq_id = 'rls-c1' where seq_id = 'rls-a1';
  if not exists (select 1 from public.sequences where seq_id = 'rls-a1') then raise exception 'seq_id 被前端改掉了'; end if;
  -- 用 upsert 覆蓋 C 的主鍵：被擋下
  begin
    insert into public.sequences (user_id, seq_id, name) values ('33333333-3333-4333-8333-333333333333', 'rls-c1', 'x')
      on conflict (user_id, seq_id) do update set name = 'overwritten';
    raise exception 'A 用 upsert 寫入 C 的序列成功（不應該）';
  exception when insufficient_privilege then null;
  end;
  -- A 的設定也不能改成 C 的
  begin
    update public.user_settings set user_id = '33333333-3333-4333-8333-333333333333';
    raise exception 'A 把設定轉給 C 成功（不應該）';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---------- 回到 C：資料應該完好 ----------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.sequences) <> 1 then raise exception 'C 應該只看到自己的 1 份序列'; end if;
  if (select name from public.sequences where seq_id = 'rls-c1') <> 'C 的序列' then raise exception 'C 的資料被動到了'; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

-- ---------- 資料大小與防濫用限制（以使用者 A 身分） ----------
do $$
begin
  begin
    insert into public.sequences (seq_id, name) values ('too-long', repeat('名', 121));
    raise exception '名稱超過 120 字應該被拒絕';
  exception when check_violation then null;
  end;
  begin
    insert into public.sequences (seq_id, name, data)
      values ('too-many-items', 'x', jsonb_build_object('items', (select jsonb_agg(jsonb_build_object('id','balasana','br',5)) from generate_series(1, 301))));
    raise exception '超過 300 個體式應該被拒絕';
  exception when check_violation then null;
  end;
end $$;

-- 寫入頻率：每分鐘超過 120 次要被擋下（P0429）
do $$
declare i int;
begin
  begin
    for i in 1..130 loop update public.sequences set name = 'rate ' || i where seq_id = 'rls-a1'; end loop;
    raise exception '每分鐘超過 120 次寫入應該被拒絕';
  exception when sqlstate 'P0429' then null;
  end;
end $$;

-- 儲存額度：每人最多 300 份（先由管理者身分補到 299 份，不計入頻率）
reset role;
select set_config('request.jwt.claims', '', true);
update public.write_counters set window_start = now() - interval '2 minutes';
insert into public.sequences (user_id, seq_id, name)
  select '11111111-1111-4111-8111-111111111111', 'fill-' || g, 'fill' from generate_series(1, 298) g;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
do $$
begin
  insert into public.sequences (seq_id, name) values ('number-300', '第 300 份');   -- 剛好 300 份：允許
  begin
    insert into public.sequences (seq_id, name) values ('number-301', '第 301 份');
    raise exception '超過 300 份序列應該被拒絕';
  exception when sqlstate 'P0413' then null;
  end;
end $$;

-- ---------- 未登入的訪客（anon） ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  begin
    perform 1 from public.sequences limit 1;
    raise exception 'anon 讀得到序列表（不應該）';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.delete_my_account();
    raise exception 'anon 可以呼叫刪除帳號（不應該）';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
do $$ begin raise notice 'ALL RLS TESTS PASSED'; end $$;
rollback;
