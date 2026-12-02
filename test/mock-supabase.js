/* 模擬 Supabase：用在本機測試同步邏輯（不會打包進網站）。
   - 每列有 version / updated_at，update 只有 version 相符才生效（和 schema.sql 的 trigger 相同）
   - 每個「裝置」有自己的 auth 狀態、網路開關與 Realtime 開關
   - RLS：查詢只看得到自己 user_id 的列 */
window.MockSupa = (function () {
  const db = { sequences: [], user_settings: [] };
  let clock = 0;
  const ts = () => new Date(Date.UTC(2026, 0, 1) + (++clock) * 1000).toISOString();
  const channels = [];
  const clone = x => JSON.parse(JSON.stringify(x));
  function emit(table, row) { for (const c of channels) if (c.dev.realtime && !c.dev.down && c.uid === row.user_id && c.tables[table]) setTimeout(() => c.tables[table]({ new: clone(row) }), 5); }

  function makeDevice(name) {
    const dev = { name, down: false, realtime: true, session: null, listeners: [], calls: 0, lag: 0 };
    const netErr = () => ({ data: null, error: { message: 'TypeError: Failed to fetch' } });
    const authErr = () => ({ data: null, error: { message: 'JWT expired', code: 'PGRST301', status: 401 } });
    function builder(table) {
      const q = { table, op: 'select', filters: [], gt: null, single: false, payload: null, returning: false };
      const api = {
        select() { q.returning = true; return api; },
        insert(p) { q.op = 'insert'; q.payload = p; return api; },
        update(p) { q.op = 'update'; q.payload = p; return api; },
        eq(c, v) { q.filters.push([c, v]); return api; },
        gt(c, v) { q.gt = [c, v]; return api; },
        order() { return api; },
        maybeSingle() { q.single = true; return api; },
        then(res, rej) { const snap = dev.session; return (dev.lag ? new Promise(r => setTimeout(r, dev.lag)) : Promise.resolve()).then(() => run(q, snap)).then(res, rej); },
      };
      return api;
    }
    function run(q, snap) {
      dev.calls++;
      const sess = snap === undefined ? dev.session : snap;   /* 真實伺服器：回應屬於送出請求時的帳號 */
      if (dev.down) return netErr();
      if (!sess) return authErr();
      if (sess.expired) return authErr();
      const uid = sess.user.id, rows = db[q.table];
      const match = r => r.user_id === uid && q.filters.every(([c, v]) => r[c] === v) && (!q.gt || r[q.gt[0]] > q.gt[1]);
      if (q.op === 'select') {
        const out = rows.filter(match).sort((a, b) => a.updated_at < b.updated_at ? -1 : 1).map(clone);
        return { data: q.single ? (out[0] || null) : out, error: null };
      }
      if (q.op === 'insert') {
        const p = clone(q.payload);
        const key = q.table === 'sequences' ? r => r.user_id === uid && r.seq_id === p.seq_id : r => r.user_id === uid;
        if (rows.some(key)) return { data: null, error: { code: '23505', message: 'duplicate key' } };
        const row = Object.assign({ user_id: uid, deleted: false, name: '', data: {} }, p, { user_id: uid, version: 1, updated_at: ts() });
        rows.push(row); emit(q.table, row);
        return { data: [clone(row)], error: null };
      }
      if (q.op === 'update') {
        const hit = rows.filter(match);
        for (const r of hit) { Object.assign(r, clone(q.payload), { user_id: r.user_id, seq_id: r.seq_id, version: r.version + 1, updated_at: ts() }); emit(q.table, r); }
        return { data: hit.map(clone), error: null };
      }
    }
    const client = {
      from: builder,
      rpc(name) { if (dev.down) return Promise.resolve(netErr()); if (name === 'delete_my_account' && dev.session) { const uid = dev.session.user.id; db.sequences = db.sequences.filter(r => r.user_id !== uid); db.user_settings = db.user_settings.filter(r => r.user_id !== uid); return Promise.resolve({ data: null, error: null }); } return Promise.resolve({ data: null, error: { message: 'no fn' } }); },
      channel(nm) {
        const ch = { dev, uid: null, tables: {}, on(_ev, f, fn) { ch.tables[f.table] = fn; ch.uid = f.filter.split('eq.')[1]; return ch; }, subscribe(cb) { channels.push(ch); setTimeout(() => cb && cb('SUBSCRIBED'), 5); return ch; } };
        return ch;
      },
      removeChannel(ch) { const i = channels.indexOf(ch); if (i >= 0) channels.splice(i, 1); return Promise.resolve(); },
      auth: {
        getSession: async () => ({ data: { session: dev.session && !dev.session.expired ? dev.session : null } }),
        onAuthStateChange(fn) { dev.listeners.push(fn); return { data: { subscription: { unsubscribe() {} } } }; },
        signInWithOAuth: async () => ({ error: null }),
        signOut: async () => { dev.session = null; dev.listeners.forEach(f => f('SIGNED_OUT', null)); return { error: null }; },
      },
    };
    dev.createClient = () => client;
    dev.login = (id, email) => { dev.session = { user: { id, email, user_metadata: { full_name: email.split('@')[0] } } }; dev.listeners.forEach(f => f('SIGNED_IN', dev.session)); };
    dev.expire = () => { dev.session.expired = true; dev.listeners.forEach(f => f('SIGNED_OUT', null)); };
    dev.relogin = () => { dev.session.expired = false; dev.listeners.forEach(f => f('SIGNED_IN', dev.session)); };
    return dev;
  }
  return { db, makeDevice };
})();
