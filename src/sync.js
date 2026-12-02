/* ===== GitHub Pages 雲端同步（Supabase）=====
   本機優先：每次修改都先存在這台裝置，雲端同步只是盡力而為。
   雲端暫停、斷線、登入過期都不會擋住編排，也不會讓資料遺失。
   Claude Artifact 版完全不會執行這裡的程式（它用自己的 Claude 帳號同步）。 */

function stableStr(v) {
  if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stableStr(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function shortHash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function seqToRow(q) {
  const data = { items: q.items || [], peaks: q.peaks || [] };
  if (q.memo) data.memo = q.memo;
  if (q.example) data.example = true;
  return { seq_id: q.id, name: q.name || '', data };
}
function rowToSeq(r) {
  const d = r.data || {};
  const q = { id: r.seq_id, name: r.name || '', items: Array.isArray(d.items) ? d.items : [], peaks: Array.isArray(d.peaks) ? d.peaks : [] };
  if (d.memo) q.memo = String(d.memo);
  if (d.example) q.example = true;
  return q;
}
const seqHash = q => { const r = seqToRow(q); return stableStr({ n: r.name, d: r.data }); };
const syncable = q => q && !q._tmp && /^[A-Za-z0-9_-]{1,64}$/.test(q.id);

/* 錯誤分類：offline 網路離線／service 雲端服務異常（含免費專案暫停）／auth 登入過期 */
function classifySyncError(e) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  const st = e && (e.status || e.statusCode);
  const code = e && e.code;
  const msg = String((e && (e.message || e.error_description || e.msg)) || e || '');
  if (code === 'P0429' || /rate limit|too many/i.test(msg)) return 'rate';
  if (code === 'P0413' || /quota|額度|storage limit/i.test(msg)) return 'quota';
  if (st === 401 || st === 403 && /jwt|token/i.test(msg) || code === 'PGRST301' || code === 'PGRST303' || /jwt|expired|invalid refresh|refresh token|not authenticated|session/i.test(msg)) return 'auth';
  return 'service';
}

/* o: { url, key, getList(), setList(list, reason), getSettings(), setSettings(s), status(kind, text),
        toast(msg), onUser(user|null, prevUser), askMigrate(n) -> Promise<boolean>, guestList(), templates() } */
function createCloudSync(o) {
  /* gen：每次登入、登出、切換帳號都 +1。網路請求回來時若 gen 已改變（帳號換了），結果一律丟棄，
     避免上一個帳號的資料寫進下一個帳號的本機快取或雲端。 */
  const STALE = new Error('stale-account');
  const S = { gen: 0, client: null, user: null, meta: null, timer: 0, busy: false, again: false, chan: null, retry: 0, poll: 0, starting: null, conflicts: 0, lastErr: '' };
  const TEXT = {
    guest: '未登入：序列存在這台裝置。登入 Google 後，手機、平板、電腦會自動同步。',
    ok: '☁ 已同步到你的帳號',
    busy: '☁ 同步中…',
    offline: '目前離線：修改已存在這台裝置，連線後會自動同步。',
    service: '雲端服務暫時無法連線（可能暫停或維護中）：修改已存在這台裝置，稍後自動重試。',
    auth: '登入已過期：修改已存在這台裝置，重新登入後會自動上傳。',
    loadfail: '無法載入雲端同步元件：序列先存在這台裝置。',
    rate: '同步太頻繁，稍後自動重試：修改已存在這台裝置。',
    quota: '雲端儲存已達上限（最多 300 份序列、5 MB）：新的修改先存在這台裝置，請刪除不需要的序列。',
    conflict: '同步衝突：有序列在其他裝置也被修改，雲端版本放在原位，這台的版本另存為「衝突副本」，請比對後刪除不需要的那份。',
  };
  const metaKey = uid => 'yoga-anatomy-sync-' + uid;
  async function live(promise) { const g = S.gen; const r = await promise; if (S.gen !== g || !S.user) throw STALE; return r; }
  function loadMeta(uid) {
    try { const m = JSON.parse(localStorage.getItem(metaKey(uid))); if (m && m.base) return Object.assign({ cursor: null, asked: false, set: null }, m); } catch (e) { /* */ }
    return { base: {}, cursor: null, asked: false, set: null };
  }
  function saveMeta() { if (!S.user) return; try { localStorage.setItem(metaKey(S.user.id), JSON.stringify(S.meta)); } catch (e) { /* */ } }
  const online = () => navigator.onLine !== false;

  function isDirty(id) {
    const q = o.getList().find(x => x.id === id), b = S.meta.base[id];
    if (q && !syncable(q)) return false;
    if (q) return !b || !!b.del || b.h !== seqHash(q);
    return !!b && !b.del;                          // 本機刪了、雲端還沒刪
  }
  function dirtyIds() {
    const ids = new Set();
    for (const q of o.getList()) if (syncable(q) && isDirty(q.id)) ids.add(q.id);
    for (const id in S.meta.base) if (isDirty(id)) ids.add(id);
    return [...ids];
  }
  const settingsDirty = () => !S.meta.set || S.meta.set.h !== stableStr(o.getSettings());
  function pendingCount() { return S.user && S.meta ? dirtyIds().length + (settingsDirty() ? 1 : 0) : 0; }

  function showState(kind) {
    if (!S.user) { o.status('guest', TEXT.guest); return; }
    const n = pendingCount();
    if (kind === 'ok' && n) kind = 'busy';
    let t = TEXT[kind] || TEXT.ok;
    if (kind === 'conflict') t = TEXT.conflict.replace('有序列', '有 ' + S.conflicts + ' 份序列');
    if (kind !== 'ok' && kind !== 'busy' && n) t += '（' + n + ' 項待同步）';
    o.status(kind, t);
  }
  function fail(e) {
    if (e === STALE) return;
    const k = classifySyncError(e);
    S.lastErr = k;
    showState(k);
    if (k !== 'auth') { S.fails = (S.fails || 0) + 1; clearTimeout(S.retry); S.retry = setTimeout(() => sync(), Math.min(15 * 60000, (k === 'offline' ? 60000 : 30000) * Math.pow(2, S.fails - 1))); }
  }

  /* ---------- 上傳 ---------- */
  const tbl = () => S.client.from('sequences');
  function stamp() { const d = new Date(); const p = n => String(n).padStart(2, '0'); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  async function fetchRow(id) {
    const { data, error } = await live(tbl().select('*').eq('user_id', S.user.id).eq('seq_id', id).maybeSingle());
    if (error) throw error;
    return data;
  }
  /* 更新零筆或新增重複時才進來：重新取得雲端版本，判斷是不是真的衝突。
     衝突副本的 id 由「原 id＋本機內容雜湊」決定，重試幾次都只會有一份副本。 */
  async function resolve(id, localQ) {
    const row = await live(fetchRow(id));
    let list = o.getList().slice();
    if (!row) { delete S.meta.base[id]; return 'retry'; }
    if (row.deleted) {
      if (!localQ) { S.meta.base[id] = { v: row.version, del: true }; return 'done'; }
      const { data, error } = await live(tbl().update({ name: localQ.name, data: seqToRow(localQ).data, deleted: false })
        .eq('user_id', S.user.id).eq('seq_id', id).eq('version', row.version).select('version'));
      if (error) throw error;
      if (data && data.length === 1) { S.meta.base[id] = { v: data[0].version, h: seqHash(localQ) }; return 'done'; }
      return 'retry';
    }
    const server = rowToSeq(row), sh = seqHash(server);
    if (localQ && seqHash(localQ) === sh) { S.meta.base[id] = { v: row.version, h: sh }; return 'done'; }   // 先前的重試其實已成功
    if (!localQ) {                                                                                     // 這台刪了、別台改了：留下別台的版本
      list.push(server); S.meta.base[id] = { v: row.version, h: sh };
      o.setList(list, 'conflict'); S.conflicts++;
      o.toast('「' + server.name + '」在其他裝置有新的修改，已保留下來，沒有刪除');
      return 'done';
    }
    const copyId = (id.slice(0, 48) + '-c' + shortHash(seqHash(localQ))).slice(0, 64);
    const i = list.findIndex(x => x.id === id);
    if (!list.some(x => x.id === copyId)) {
      const copy = JSON.parse(JSON.stringify(localQ)); copy.id = copyId; copy.name = localQ.name + '（衝突副本・' + stamp() + '）';
      list.splice(i < 0 ? list.length : i + 1, 0, copy);
    }
    if (i >= 0) list[i] = server; else list.push(server);
    S.meta.base[id] = { v: row.version, h: sh };
    o.setList(list, 'conflict'); S.conflicts++;
    o.toast('「' + server.name + '」在其他裝置也被修改了：雲端版本放在原位，這台的版本另存為衝突副本');
    return 'done';
  }
  async function pushOne(id) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const q = o.getList().find(x => x.id === id), b = S.meta.base[id];
      if (q && !syncable(q)) return;
      if (!q) {
        if (!b || b.del) return;
        const { data, error } = await live(tbl().update({ deleted: true }).eq('user_id', S.user.id).eq('seq_id', id).eq('version', b.v).select('version'));
        if (error) throw error;
        if (data && data.length === 1) { S.meta.base[id] = { v: data[0].version, del: true }; return; }
        if ((await resolve(id, null)) === 'done') return; continue;
      }
      const row = seqToRow(q), h = seqHash(q);
      if (b) {
        const { data, error } = await live(tbl().update({ name: row.name, data: row.data, deleted: false }).eq('user_id', S.user.id).eq('seq_id', id).eq('version', b.v).select('version'));
        if (error) throw error;
        if (data && data.length === 1) { S.meta.base[id] = { v: data[0].version, h }; return; }   // 確認實際更新了 1 筆
        if ((await resolve(id, q)) === 'done') return; continue;
      }
      const { data, error } = await live(tbl().insert(row).select('version'));
      if (error) { if (error.code === '23505') { if ((await resolve(id, q)) === 'done') return; continue; } throw error; }
      if (data && data.length === 1) S.meta.base[id] = { v: data[0].version, h };
      return;
    }
  }
  async function pushSettings() {
    if (!settingsDirty()) return;
    const local = o.getSettings(), st = S.client.from('user_settings');
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!S.meta.set) {
        const { data, error } = await live(st.insert({ data: local }).select('version,data'));
        if (!error && data && data.length) { S.meta.set = { v: data[0].version, h: stableStr(local) }; return; }
        if (error && error.code !== '23505') throw error;
        await pullSettings(); continue;
      }
      const { data, error } = await live(st.update({ data: local }).eq('user_id', S.user.id).eq('version', S.meta.set.v).select('version'));
      if (error) throw error;
      if (data && data.length === 1) { S.meta.set = { v: data[0].version, h: stableStr(local) }; return; }
      await pullSettings();                       // 別台改過：合併後再試
    }
  }
  async function pullSettings() {
    const { data, error } = await live(S.client.from('user_settings').select('data,version').eq('user_id', S.user.id).maybeSingle());
    if (error) throw error;
    if (!data) { S.meta.set = null; return; }
    if (S.meta.set && S.meta.set.v >= data.version) return;
    const local = o.getSettings(), wasDirty = settingsDirty();
    const merged = Object.assign({}, data.data || {});
    merged.seeded = [...new Set([].concat(merged.seeded || [], local.seeded || []))];   // 已加入過的範本：聯集，永不倒退
    if (wasDirty && local.breath && local.breath !== merged.breath) merged.breath = local.breath;
    S.meta.set = { v: data.version, h: stableStr(data.data || {}) };
    o.setSettings(merged);
  }

  /* ---------- 下載：Realtime 只是加速，重新連線、切回分頁、定時都會再比對一次 ---------- */
  function applyRows(rows) {
    if (!rows || !rows.length) return;
    let list = o.getList().slice(), changed = false;
    for (const r of rows) {
      if (!r || !r.seq_id) continue;
      if (!S.meta.cursor || r.updated_at > S.meta.cursor) S.meta.cursor = r.updated_at;
      const b = S.meta.base[r.seq_id];
      if (b && b.v >= r.version) continue;                 // 已經有了（包含自己剛上傳的回音）
      if (isDirty(r.seq_id)) continue;                     // 本機有待同步的修改：不覆蓋，交給上傳時判斷衝突
      const i = list.findIndex(x => x.id === r.seq_id);
      if (r.deleted) {
        if (i >= 0) { list.splice(i, 1); changed = true; }
        S.meta.base[r.seq_id] = { v: r.version, del: true };
        continue;
      }
      const server = rowToSeq(r);
      if (i >= 0) list[i] = server; else list.push(server);
      S.meta.base[r.seq_id] = { v: r.version, h: seqHash(server) };
      changed = true;
    }
    saveMeta();
    if (changed) o.setList(list, 'remote');
  }
  async function pull(full) {
    let q = tbl().select('*').eq('user_id', S.user.id).order('updated_at', { ascending: true });
    if (!full && S.meta.cursor) q = q.gt('updated_at', S.meta.cursor);
    const { data, error } = await live(q);
    if (error) throw error;
    if (full) {
      /* 完整比對 version：雲端有、但本機記錄的版本較舊的都要重新套用 */
      const onServer = new Set((data || []).map(r => r.seq_id));
      for (const id of Object.keys(S.meta.base)) if (!onServer.has(id) && !isDirty(id)) delete S.meta.base[id];
    }
    applyRows(data || []);
  }

  /* ---------- 同步主流程（一次只跑一個） ---------- */
  async function sync(full) {
    if (!S.user || !S.client) return;
    if (!online()) { showState('offline'); return; }
    if (S.busy) { S.again = true; return; }
    S.busy = true; clearTimeout(S.retry);
    const c0 = S.conflicts;
    showState('busy');
    try {
      await pull(!!full || !S.meta.cursor);
      await pullSettings();
      for (const id of dirtyIds()) await pushOne(id);
      await pushSettings();
      saveMeta();
      S.lastErr = ''; S.fails = 0;
      if (S.conflicts > c0) S.conflictUntil = Date.now() + 120000;
      showState(S.conflictUntil > Date.now() ? 'conflict' : 'ok');
    } catch (e) { if (e !== STALE) saveMeta(); fail(e); }
    S.busy = false;
    if (S.again) { S.again = false; sync(); }
  }
  function changed() {
    if (!S.user) return;
    clearTimeout(S.timer);
    if (!online()) { showState('offline'); return; }
    if (S.lastErr === 'auth') { showState('auth'); return; }
    S.timer = setTimeout(() => sync(), 900);
  }

  /* ---------- 帳號 ---------- */
  function migrate(guest) {
    let list = o.getList().slice(), n = 0;
    for (const g of guest) {
      const ex = list.find(x => x.id === g.id);
      if (ex && seqHash(ex) === seqHash(g)) continue;
      const c = JSON.parse(JSON.stringify(g)); delete c._tmp;
      if (ex || !syncable(c)) { c.id = ('m' + shortHash(g.id + seqHash(g)) + Date.now().toString(36)).slice(0, 64); c.name = g.name + '（本機副本）'; }
      if (list.some(x => x.id === c.id)) continue;
      list.push(c); n++;
    }
    if (n) { o.setList(list, 'migrate'); o.toast('已把 ' + n + ' 份序列搬到你的帳號'); }
    return n;
  }
  function seedTemplates() {
    const set = o.getSettings(), seeded = new Set(set.seeded || []);
    let list = o.getList().slice(), add = 0;
    for (const t of o.templates()) {
      if (seeded.has(t.id)) continue;                                   // 已加入過：就算被刪也不再自動復原
      seeded.add(t.id);
      if (S.meta.base[t.id] || list.some(x => x.id === t.id)) continue; // 雲端已有（含已刪除的墓碑）
      list.push(JSON.parse(JSON.stringify(t))); add++;
    }
    o.setSettings(Object.assign({}, set, { seeded: [...seeded] }));
    if (add) o.setList(list, 'seed');
  }
  async function startUser(user) {
    if (S.user && S.user.id === user.id) return;
    if (S.starting === user.id) return;
    S.starting = user.id;
    const prev = S.user;
    const stopping = prev ? stopUser(true) : null;      // 同步清掉上一個帳號的狀態（不等網路）
    S.gen++;
    S.user = user; S.meta = loadMeta(user.id); S.conflicts = 0; S.lastErr = '';
    o.onUser(user, prev);                                // 立刻換成這個帳號自己的本機快取，不會短暫顯示上一個帳號的序列
    const gen = S.gen;
    if (stopping) await stopping;
    showState('busy');
    try {
      if (online()) { await pull(true); await pullSettings(); }
      const guest = o.guestList();
      if (!S.meta.asked && guest.length) {
        S.meta.asked = true; saveMeta();
        if (await o.askMigrate(guest.length) && S.gen === gen) migrate(guest);
      }
      if (online()) seedTemplates();
    } catch (e) { fail(e); }
    S.starting = null;
    subscribe();
    await sync();
  }
  async function stopUser(keepSession) {
    S.gen++;                                             // 進行中的請求回來後一律丟棄
    clearTimeout(S.timer); clearTimeout(S.retry);
    saveMeta();
    const prev = S.user, chan = S.chan;
    S.user = null; S.meta = null; S.chan = null;
    if (!keepSession) { o.onUser(null, prev); showState('guest'); }
    if (chan) { try { await S.client.removeChannel(chan); } catch (e) { /* */ } }
  }
  function subscribe() {
    if (!S.user || !S.client.channel) return;
    const uid = S.user.id;
    S.chan = S.client.channel('yoga-' + uid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sequences', filter: 'user_id=eq.' + uid }, p => { if (S.user && S.user.id === uid && p.new) applyRows([p.new]); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_settings', filter: 'user_id=eq.' + uid }, () => { if (S.user && S.user.id === uid) sync(); })
      .subscribe(status => { if (status === 'SUBSCRIBED' && S.user && S.user.id === uid) sync(true); });   // (重新)連上就完整比對一次
  }

  async function init() {
    showState('guest');
    let createClient;
    createClient = window.__supabaseCreateClient || (window.supabase && window.supabase.createClient);   /* 本地 vendor/supabase-*.js（有 SRI），不從 CDN 動態載入 */
    if (typeof createClient !== 'function') { o.status('service', TEXT.loadfail); return false; }
    try {
      S.client = createClient(o.url, o.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'yoga-anatomy-auth' } });
    } catch (e) { o.status('service', TEXT.loadfail); return false; }
    S.client.auth.onAuthStateChange((event, session) => {
      const u = session && session.user;
      setTimeout(() => {                                             // 避免在 auth 回呼裡直接呼叫 supabase
        if (u && S.user && S.user.id === u.id && S.lastErr === 'auth') { S.lastErr = ''; sync(true); }   // 重新登入同一個帳號：補傳期間的修改
        else if (u && (!S.user || S.user.id !== u.id)) startUser(u);
        else if (!u && S.user && event === 'SIGNED_OUT') { if (S.lastErr === 'auth' || S.manualOut) { S.manualOut = false; stopUser(false); } else { S.lastErr = 'auth'; showState('auth'); } }
      }, 0);
    });
    try {
      const { data } = await S.client.auth.getSession();
      if (data && data.session && data.session.user) await startUser(data.session.user);
      else o.onUser(null, null);
    } catch (e) { o.onUser(null, null); fail(e); }
    if (/[?&](code|error)=/.test(location.search)) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* */ } }
    window.addEventListener('online', () => sync(true));
    window.addEventListener('offline', () => { if (S.user) showState('offline'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(true); });
    clearInterval(S.poll); S.poll = setInterval(() => { if (!document.hidden) sync(); }, 60000);
    return true;
  }
  async function signIn() {
    if (!S.client) return;
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const redirectTo = local || typeof SITE_URL !== 'string' || !SITE_URL ? location.origin + location.pathname : SITE_URL;
    const { error } = await S.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, scopes: 'openid email profile' } });
    if (error) o.toast('無法開啟 Google 登入：' + (error.message || '請稍後再試'));
  }
  /* 登出前先盡量把待同步的資料送上去；送不上去的留在這台裝置這個帳號的快取，下次登入自動補傳 */
  async function signOut(everywhere) {
    if (!S.client || !S.user) return 0;
    if (online() && S.lastErr !== 'auth') { try { await Promise.race([sync(), new Promise(r => setTimeout(r, 6000))]); } catch (e) { /* */ } }
    const left = pendingCount();
    S.manualOut = true;
    try { await S.client.auth.signOut({ scope: everywhere ? 'global' : 'local' }); } catch (e) { /* */ }
    if (S.user) await stopUser(false);
    return left;
  }
  async function deleteAccount() {
    if (!S.client || !S.user) throw new Error('not signed in');
    const uid = S.user.id;
    const { error } = await S.client.rpc('delete_my_account');
    if (error) throw error;
    try { localStorage.removeItem(metaKey(uid)); } catch (e) { /* */ }
    S.manualOut = true;
    try { await S.client.auth.signOut({ scope: 'local' }); } catch (e) { /* */ }
    if (S.user) await stopUser(false);
    return uid;
  }
  return {
    init, changed, signIn, signOut, deleteAccount, pendingCount,
    syncNow: () => sync(true),
    migrateGuest: () => { const g = o.guestList(); return g.length ? migrate(g) : 0; },
    get user() { return S.user; },
    get lastError() { return S.lastErr; },
  };
}
