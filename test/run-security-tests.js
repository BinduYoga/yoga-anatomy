/* 資安回歸測試：在 http://localhost:8765/preview.html 執行
   (await import('./test/run-security-tests.js?' + Date.now())).run()
   每個情境在獨立的 iframe（各自的 localStorage）裡跑，不會動到真實資料。 */
export async function run() {
  if (!window.MockSupa) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'test/mock-supabase.js?' + Date.now(); s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const M = window.MockSupa; M.db.sequences.length = 0; M.db.user_settings.length = 0;
  const base = await (await fetch('preview.html?x=' + Date.now())).text();
  const withSupa = base.replace("const SUPABASE_URL = '';", "const SUPABASE_URL = 'https://mock.supabase.co';").replace("const SUPABASE_ANON_KEY = '';", "const SUPABASE_ANON_KEY = 'sb_publishable_mock';");
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const results = []; const ok = (n, c, info) => results.push((c ? '✔ ' : '✘ ') + n + (c ? '' : '  → ' + JSON.stringify(info)));
  document.querySelectorAll('.sec-test-frame').forEach(f => f.remove());
  const mem = seed => { const m = new Map(Object.entries(seed || {})); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] || null, get length() { return m.size; }, _m: m }; };
  async function frame(seed, html, setup) {
    const f = document.createElement('iframe'); f.className = 'sec-test-frame'; f.style.cssText = 'position:fixed;left:-9999px;width:400px;height:300px';
    document.body.appendChild(f);
    const w = f.contentWindow, ls = mem(seed);
    Object.defineProperty(w, 'localStorage', { value: ls, configurable: true });
    Object.defineProperty(w, 'sessionStorage', { value: mem(), configurable: true });
    w.__pwn = 0; w.__errors = [];
    w.addEventListener('error', e => w.__errors.push(String(e.message)));
    if (setup) setup(w);
    w.document.open(); w.document.write(html || base); w.document.close();
    await sleep(450); w.location.hash = '#builder'; await sleep(200);
    return { w, ls, $: s => w.document.querySelector(s), list: k => JSON.parse(ls.getItem(k || 'yoga-anatomy-v1') || '{"list":[]}').list };
  }
  const XSS = '<img src=x onerror="window.__pwn=1">';
  const evilItem = { id: 'balasana', br: XSS, reps: '<b id=pwnb>2</b>', note: XSS, mod: '__proto__', bt: XSS, extra: XSS };
  const pick = (F, name) => { const s = F.$('#seqPick'); const o = [...s.options].find(o => o.textContent.indexOf(name) === 0); if (o) { s.value = o.value; s.dispatchEvent(new F.w.Event('change')); } return !!o; };

  /* 1. 貼上單一序列 JSON */
  let F = await frame();
  F.$('#ioText').value = JSON.stringify({ name: XSS, items: [evilItem], peaks: ['constructor', '__proto__', 'balasana'] });
  F.$('#importBtn').click(); await sleep(300);
  ok('C1 貼上 JSON：沒有執行注入程式', F.w.__pwn === 0 && !F.$('#pwnb'));
  const it1 = F.list().slice(-1)[0];
  ok('C1 貼上 JSON：欄位被轉型與白名單化', it1 && typeof it1.items[0].br === 'number' && !('reps' in it1.items[0]) && !('extra' in it1.items[0]) && !('bt' in it1.items[0]) && it1.items[0].mod !== '__proto__', it1 && it1.items[0]);
  ok('M1 原型名稱的巔峰體式被拒絕', it1 && JSON.stringify(it1.peaks) === '["balasana"]', it1 && it1.peaks);

  /* 2. 備份檔（多份序列）含惡意欄位與原型 id */
  F.$('#ioText').value = JSON.stringify({ app: 'yoga-anatomy', sequences: [
    { id: 'evil"><img src=x onerror="window.__pwn=1">', name: 'BK1', items: [evilItem, { id: 'constructor', br: 5 }, { id: '__proto__' }, { id: 'toString' }] },
    { id: 'constructor', name: 'BK2', items: [{ id: 'malasana', br: 99, reps: 99 }] },
  ] });
  F.$('#importBtn').click(); await sleep(300);
  pick(F, 'BK1'); await sleep(200); pick(F, 'BK2'); await sleep(200);
  ok('C1 備份檔匯入：沒有執行注入程式', F.w.__pwn === 0 && !F.$('#pwnb'));
  const bk1 = F.list().find(q => q.name === 'BK1'), bk2 = F.list().find(q => q.name === 'BK2');
  ok('M1 原型名稱的體式 id 被移除', bk1 && bk1.items.length === 1 && bk1.items[0].id === 'balasana', bk1 && bk1.items.map(i => i.id));
  ok('M2 不合法的序列 id 被換成新 id', bk1 && /^[A-Za-z0-9_-]+$/.test(bk1.id) && bk2 && /^[A-Za-z0-9_-]+$/.test(bk2.id), [bk1 && bk1.id, bk2 && bk2.id]);
  ok('數值範圍被限制（呼吸 ≤60、重複 ≤10）', bk2 && bk2.items[0].br === 60 && bk2.items[0].reps === 10, bk2 && bk2.items[0]);
  ok('畫面沒有錯誤', F.w.__errors.length === 0, F.w.__errors);

  /* 3. 超過 2 MB 的匯入被拒絕 */
  const before = F.list().length;
  F.$('#ioText').value = JSON.stringify({ sequences: [{ name: 'huge', items: [], memo: 'x'.repeat(2.2 * 1024 * 1024) }] });
  F.$('#importBtn').click(); await sleep(200);
  ok('L4 超過 2 MB 的匯入被拒絕', F.list().length === before);

  /* 4. 被竄改的本機資料（同 Origin 其他程式寫入） */
  F = await frame({ 'yoga-anatomy-v1': JSON.stringify({ cur: 'x" onfocus="window.__pwn=1', target: '__proto__', breath: 'abc',
    list: [{ id: 'bad"id', name: XSS, items: [evilItem, { id: 'hasOwnProperty' }], peaks: ['__proto__'], memo: XSS }] }).replace('{', '{"__proto__":{"polluted":1},') });
  ok('C1/M2 讀取被竄改的本機資料：沒有執行', F.w.__pwn === 0 && !F.$('#pwnb'));
  const opt = F.$('#seqPick option');
  ok('M2 選單的 value 已跳脫、id 已重建', opt && /^[A-Za-z0-9_-]+$/.test(opt.value), opt && opt.value);
  ok('L4 沒有原型污染', F.w.eval('({}).polluted') === undefined && Object.getPrototypeOf(F.w.eval('[]')) === F.w.Array.prototype);
  ok('畫面沒有錯誤（竄改資料）', F.w.__errors.length === 0, F.w.__errors);

  /* 5. 舊 Gist 功能已移除：殘留的 token 會被刪除，而且完全不連線 GitHub */
  let ghCalls = 0;
  F = await frame({ 'yoga-anatomy-gh-token': 'github_pat_TEST', 'yoga-anatomy-gh-gist': 'g1' }, null, w => {
    const real = w.fetch.bind(w); w.fetch = async (u, o) => { if (/github/.test(String(u))) ghCalls++; return real(u, o); };
  });
  await sleep(300);
  ok('H3 殘留的 GitHub token 已刪除', !F.ls.getItem('yoga-anatomy-gh-token') && !F.ls.getItem('yoga-anatomy-gh-gist'));
  ok('H3 不會連線 GitHub', ghCalls === 0 && !F.$('#ghLegacy'));

  /* 6. 雲端（Supabase）傳來的資料含惡意欄位 */
  const dev = M.makeDevice('S');
  F = await frame(null, withSupa, w => { w.__supabaseCreateClient = dev.createClient; });
  M.db.sequences.push({ user_id: 'u-sec', seq_id: 'cloudx', name: XSS, data: { items: [evilItem], peaks: ['constructor'], memo: XSS }, deleted: false, version: 1, updated_at: '2026-06-01T00:00:00.000Z' });
  dev.login('u-sec', 'sec@example.invalid'); await sleep(500);
  const mb = F.$('#migrateBox'); if (mb && !mb.hidden) mb.querySelector('[data-mig="0"]').click();
  await sleep(1500); pick(F, '<img'); await sleep(200);
  const cl = F.list('yoga-anatomy-u-u-sec').find(q => q.id === 'cloudx');
  ok('C1 雲端資料：沒有執行注入程式', F.w.__pwn === 0 && !F.$('#pwnb'));
  ok('C1 雲端資料：欄位已清理', cl && typeof cl.items[0].br === 'number' && !('extra' in cl.items[0]) && JSON.stringify(cl.peaks) === '[]', cl);
  ok('L5 不載入 Google 頭像', !F.$('#acctBox img'));
  ok('M4 有「登出所有裝置」', !!F.$('#acctOutAll'));

  document.querySelectorAll('.sec-test-frame').forEach(f => f.remove());
  const failed = results.filter(r => r[0] === '✘').length;
  return (failed ? failed + ' 項失敗' : '全部通過') + '（' + results.length + ' 項）\n' + results.join('\n');
}
