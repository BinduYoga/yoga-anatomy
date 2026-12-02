/* 同步情境測試：在 http://localhost:8765/preview.html 的 console（或自動化工具）執行
   await (await import('./test/run-sync-tests.js?' + Date.now())).run()
   每個「裝置」是一個 iframe，有自己的 localStorage、網路開關與登入狀態。 */
export async function run() {
  if (!window.MockSupa) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'test/mock-supabase.js?' + Date.now(); s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const M = window.MockSupa; M.db.sequences.length = 0; M.db.user_settings.length = 0;
  const html = (await (await fetch('preview.html?x=' + Date.now())).text())
    .replace("const SUPABASE_URL = '';", "const SUPABASE_URL = 'https://mock.supabase.co';")
    .replace("const SUPABASE_ANON_KEY = '';", "const SUPABASE_ANON_KEY = 'sb_publishable_mock';");
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const results = []; const ok = (name, cond, info) => results.push((cond ? '✔ ' : '✘ ') + name + (cond ? '' : '  → ' + JSON.stringify(info)));
  document.querySelectorAll('.sync-test-frame').forEach(f => f.remove());
  function memStorage(seed) { const m = new Map(Object.entries(seed || {})); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] || null, get length() { return m.size; }, _m: m }; }
  async function device(name, seed) {
    const dev = M.makeDevice(name);
    const f = document.createElement('iframe'); f.className = 'sync-test-frame'; f.style.cssText = 'position:fixed;width:400px;height:300px;left:-9999px;top:0';
    document.body.appendChild(f);
    const w = f.contentWindow, ls = memStorage(seed), ss = memStorage();
    Object.defineProperty(w, 'localStorage', { value: ls, configurable: true });
    Object.defineProperty(w, 'sessionStorage', { value: ss, configurable: true });
    w.__supabaseCreateClient = dev.createClient;
    w.document.open(); w.document.write(html); w.document.close();
    await sleep(400);
    w.location.hash = '#builder'; await sleep(150);
    const api = {
      dev, w, ls,
      $: s => w.document.querySelector(s),
      list: () => JSON.parse(ls.getItem(api.key()) || '{"list":[]}').list,
      key: () => [...ls._m.keys()].find(k => k.startsWith('yoga-anatomy-u-') && api.uid && k.endsWith(api.uid)) || 'yoga-anatomy-v1',
      status: () => (api.$('#syncStatus') || {}).textContent || '',
      names: () => [...w.document.querySelectorAll('#seqPick option')].map(o => o.textContent.replace(/（\d+）$/, '')),
      async login(uid, email, migrate) { api.uid = uid; dev.login(uid, email); await sleep(300); const mb = api.$('#migrateBox'); if (mb && !mb.hidden) { mb.querySelector('[data-mig="' + (migrate ? 1 : 0) + '"]').click(); } await sleep(1600); },
      pick(id) { const s = api.$('#seqPick'); s.value = id; s.dispatchEvent(new w.Event('change')); },
      async addPose(poseId) { api.$('[data-target="hip"]').click(); w.document.querySelector('#libList [data-add="' + poseId + '"]').click(); await sleep(50); },
      rename(n) { const i = api.$('#seqName'); i.value = n; i.dispatchEvent(new w.Event('input')); },
      async settle(ms) { await sleep(ms || 1500); },
      serverRows: uid => M.db.sequences.filter(r => r.user_id === uid),
    };
    return api;
  }
  const U = 'aaaaaaaa-0000-4000-8000-000000000001', V = 'bbbbbbbb-0000-4000-8000-000000000002';

  /* 0. 範例與我的序列分開：新使用者是空白；舊資料（含自己的序列）完全保留，不會重新加入範例 */
  const E = await device('E');
  const e0 = E.list();
  ok('新使用者只有一份空白序列', e0.length === 1 && e0[0].items.length === 0 && !e0[0].example, e0.map(q => [q.id, q.name, q.items.length]));
  ok('新使用者沒有自動加入任何範例', !e0.some(q => /^ex\d/.test(q.id)));
  ok('網站只內建公開範例', Object.keys(E.w.eval('TEMPLATES')).join(',') === 'ex2');
  ok('空白提示顯示', !E.$('#emptyHint').hidden);
  ok('範例清單有 2 份公開範例', E.$('#exList').querySelectorAll('[data-ex]').length === 2);
  E.$('#exPanel [data-ex="ex1"]').click(); await E.settle(100);
  E.$('#exPanel [data-ex="ex1"]').click(); await E.settle(100);
  const e1 = E.list();
  ok('載入範例：只加入一份、標示為範例', e1.filter(q => q.id === 'ex1').length === 1 && e1.find(q => q.id === 'ex1').example === true, e1.map(q => q.id));
  ok('載入後空白序列被收掉', !e1.some(q => q._tmp && !q.items.length), e1.map(q => q.id));
  ok('選單分成「我的序列／公開範例」', [...E.w.document.querySelectorAll('#seqPick optgroup')].map(g => g.label).join('|') === '我的序列|公開範例（已載入）', [...E.w.document.querySelectorAll('#seqPick optgroup')].map(g => g.label));
  const legacy = { cur: 'mine60', breath: 8, flowAdded: true, mixedAdded: true, list: [
    { id: 'ex1', name: '範例：晨間 20 分鐘', example: true, items: [{ id: 'balasana', br: 5, mod: 'hip' }], peaks: [] },
    { id: 'ex2', name: '範例：中等流動瑜伽', example: true, items: [{ id: 'balasana', br: 5, mod: 'hip' }], peaks: [] },
    { id: 'mine60', name: '我的私人課程', items: [{ id: 'vrksasana', br: 5, mod: 'stand' }], peaks: [], memo: '私人教學備註' }] };
  const L = await device('L', { 'yoga-anatomy-v1': JSON.stringify(legacy) });
  const l0 = L.list();
  ok('既有使用者：三份序列全部保留', l0.map(q => q.id).join(',') === 'ex1,ex2,mine60', l0.map(q => q.id));
  ok('既有使用者：自己的序列內容不變', l0[2].name === '我的私人課程' && l0[2].memo === '私人教學備註' && l0[2].items.length === 1 && !l0[2].example);
  ok('既有使用者：自己的序列在「我的序列」', [...L.w.document.querySelectorAll('#seqPick optgroup')][0].querySelector('option[value="mine60"]') !== null);
  const L2 = await device('L2', { 'yoga-anatomy-v1': L.ls.getItem('yoga-anatomy-v1') });
  ok('重新開啟網站不會再加入範例', L2.list().length === 3, L2.list().map(q => q.id));

  /* 1. 訪客可以使用，登入後搬移本機序列 */
  const A = await device('A');
  ok('訪客狀態提示', /未登入/.test(A.status()), A.status());
  A.$('#newSeq').click(); await A.settle(100); A.rename('A 的私人序列'); await A.addPose('baddha-konasana'); await A.settle(200);
  const guestCount = A.list().length;
  await A.login(U, 'u@example.com', true);
  ok('登入後搬移到帳號', A.serverRows(U).some(r => r.name === 'A 的私人序列'), A.serverRows(U).map(r => r.name));
  ok('新帳號不會自動加入範例', !A.serverRows(U).some(r => /^ex\d/.test(r.seq_id)), A.serverRows(U).map(r => r.seq_id));
  ok('訪客資料仍保留在本機', JSON.parse(A.ls.getItem('yoga-anatomy-v1')).list.length === guestCount);
  ok('同步完成狀態', /已同步/.test(A.status()), A.status());
  ok('設定列有版本', M.db.user_settings.some(r => r.user_id === U && r.version >= 1), M.db.user_settings);

  /* 2. 第二台裝置登入：拿到同一份資料，不會被問搬移（本機只有未修改的範本） */
  const B = await device('B');
  await B.login(U, 'u@example.com', false);
  ok('B 取得全部序列', B.list().filter(q => !q._tmp).length === A.serverRows(U).filter(r => !r.deleted).length, [B.list().map(q => q.name), A.serverRows(U).map(r => r.name)]);
  ok('B 也沒有自動加入範例', !A.serverRows(U).some(r => /^ex\d/.test(r.seq_id)));

  /* 3. A 修改 → B 即時收到；B 的上一步不受影響 */
  const mine = A.list().find(q => q.name === 'A 的私人序列');
  A.pick(mine.id); await A.addPose('ananda-balasana'); await A.settle();
  const bUndo0 = B.$('#undoBtn').disabled;
  ok('B 即時收到 A 的修改', (B.list().find(q => q.id === mine.id) || {}).items.length === 2, B.list().find(q => q.id === mine.id));
  ok('雲端更新不進入 B 的上一步', B.$('#undoBtn').disabled === bUndo0);

  /* 4. 雲端服務異常（免費專案暫停）：照樣可以編排，恢復後補傳 */
  A.dev.down = true;
  await A.addPose('malasana'); await A.settle(1200);
  ok('服務異常時本機已儲存', A.list().find(q => q.id === mine.id).items.length === 3);
  ok('服務異常提示', /雲端服務暫時無法連線/.test(A.status()) && /待同步/.test(A.status()), A.status());
  A.dev.down = false; A.w.dispatchEvent(new A.w.Event('online')); await A.settle();
  ok('恢復後補傳成功', A.serverRows(U).find(r => r.seq_id === mine.id).data.items.length === 3, A.serverRows(U).find(r => r.seq_id === mine.id));
  ok('補傳後 B 也更新', B.list().find(q => q.id === mine.id).items.length === 3);

  /* 5. 本機有待同步修改時，Realtime 不覆蓋；之後產生唯一一份衝突副本 */
  B.dev.down = true; B.dev.realtime = true;
  B.pick(mine.id); B.rename('B 改的名字'); await B.settle(1200);
  A.pick(mine.id); A.rename('A 改的名字'); await A.settle();
  ok('Realtime 沒有覆蓋 B 的待同步修改', B.list().find(q => q.id === mine.id).name === 'B 改的名字', B.list().find(q => q.id === mine.id).name);
  B.dev.down = false; B.w.dispatchEvent(new B.w.Event('online')); await B.settle(2000);
  const copies = () => B.list().filter(q => q.name.indexOf('B 改的名字（衝突副本') === 0);
  ok('衝突：原位是雲端版本', B.list().find(q => q.id === mine.id).name === 'A 改的名字', B.list().find(q => q.id === mine.id).name);
  ok('衝突：B 的版本另存成 1 份副本', copies().length === 1, B.list().map(q => q.name));
  B.w.dispatchEvent(new B.w.Event('online')); await B.settle(1500); B.w.dispatchEvent(new B.w.Event('online')); await B.settle(1500);
  ok('重試多次也不會產生重複副本', copies().length === 1 && M.db.sequences.filter(r => r.user_id === U && /衝突副本/.test(r.name)).length === 1, M.db.sequences.filter(r => /衝突副本/.test(r.name)).length);
  await A.settle(500);
  ok('A 也收到衝突副本', A.list().some(q => /衝突副本/.test(q.name)));
  ok('衝突狀態提示', /同步衝突/.test(B.status()), B.status());

  /* 5b. 真正離線（navigator.onLine = false） */
  Object.defineProperty(B.w.navigator, 'onLine', { get: () => false, configurable: true });
  B.w.dispatchEvent(new B.w.Event('offline')); B.pick(mine.id); await B.addPose('balasana'); await B.settle(1200);
  ok('離線提示', /目前離線/.test(B.status()) && /待同步/.test(B.status()), B.status());
  Object.defineProperty(B.w.navigator, 'onLine', { get: () => true, configurable: true });
  B.w.dispatchEvent(new B.w.Event('online')); await B.settle(2000);
  ok('連線後補傳離線修改', A.serverRows(U).find(r => r.seq_id === mine.id).data.items.some(it => it.id === 'balasana'));
  await A.settle(300);

  /* 6. Realtime 漏掉時，切回分頁會重新比對 */
  B.dev.realtime = false;
  A.pick(mine.id); A.rename('Realtime 漏掉的更新'); await A.settle();
  ok('B 沒收到 Realtime', B.list().find(q => q.id === mine.id).name !== 'Realtime 漏掉的更新');
  B.w.document.dispatchEvent(new B.w.Event('visibilitychange')); await B.settle();
  ok('B 切回分頁後補上更新', B.list().find(q => q.id === mine.id).name === 'Realtime 漏掉的更新', B.list().find(q => q.id === mine.id).name);
  B.dev.realtime = true;

  /* 7. 使用者自行載入的範例會同步；刪除會同步，而且不會自動復原 */
  A.$('#exPanel [data-ex="ex2"]').click(); await A.settle();
  ok('自行載入的範例同步到帳號', A.serverRows(U).some(r => r.seq_id === 'ex2' && !r.deleted), A.serverRows(U).map(r => r.seq_id));
  A.pick('ex2'); await A.settle(100);
  A.$('#delSeq').click(); A.$('#delYes').click(); await A.settle();
  ok('刪除寫成墓碑', A.serverRows(U).find(r => r.seq_id === 'ex2').deleted === true);
  ok('B 也刪除', !B.list().some(q => q.id === 'ex2'), B.list().map(q => q.id));
  const C = await device('C');
  await C.login(U, 'u@example.com', false);
  ok('新裝置不會復原已刪除的範例', !C.list().some(q => q.id === 'ex2') && A.serverRows(U).filter(r => r.seq_id === 'ex2').length === 1, C.list().map(q => q.id));

  /* 8. 登入過期：照樣能改，重新登入後補傳 */
  A.dev.expire(); await A.settle(300);
  A.pick(mine.id); await A.addPose('vrksasana'); await A.settle(1200);
  ok('登入過期提示', /登入已過期/.test(A.status()), A.status());
  ok('過期期間本機已儲存', A.list().find(q => q.id === mine.id).items.some(it => it.id === 'vrksasana'));
  A.dev.relogin(); await A.settle(1800);
  ok('重新登入後補傳', A.serverRows(U).find(r => r.seq_id === mine.id).data.items.some(it => it.id === 'vrksasana'), A.serverRows(U).find(r => r.seq_id === mine.id).data.items.map(it => it.id));

  /* 9. 登出時有待同步資料：保留；切換帳號不會看到前一個帳號的序列 */
  A.dev.down = true;
  A.pick(mine.id); A.rename('登出前沒同步的修改'); await A.settle(1200);
  A.$('#acctOut').click(); await A.settle(50); A.$('#acctOutYes').click(); await A.settle(7000);
  ok('登出後回到訪客資料', !A.names().includes('登出前沒同步的修改') && /未登入/.test(A.status()), [A.names(), A.status()]);
  ok('待同步資料保留在帳號快取', JSON.parse(A.ls.getItem('yoga-anatomy-u-' + U)).list.some(q => q.name === '登出前沒同步的修改'));
  A.dev.down = false;
  await A.login(V, 'v@example.com', false);
  ok('換成 V 帳號看不到 U 的序列', !A.names().some(n => /登出前沒同步|Realtime 漏掉|A 的私人序列/.test(n)), A.names());
  ok('V 的雲端沒有 U 的資料', M.db.sequences.filter(r => r.user_id === V).every(r => !/A 的私人序列|登出前/.test(r.name)));
  A.$('#acctOut').click(); await A.settle(50); A.$('#acctOutYes').click(); await A.settle(1500);
  await A.login(U, 'u@example.com', false);
  ok('換回 U 後補傳登出前的修改', A.serverRows(U).find(r => r.seq_id === mine.id).name === '登出前沒同步的修改', A.serverRows(U).find(r => r.seq_id === mine.id).name);

  /* 10. 匯出／匯入備份 */
  const backup = { app: 'yoga-anatomy', format: 1, sequences: [{ id: 'zz1', name: '備份裡的序列', items: [{ id: 'balasana', br: 5, mod: 'hip' }], peaks: [] }] };
  A.$('#ioText').value = JSON.stringify(backup); A.$('#importBtn').click(); await A.settle();
  ok('匯入備份並同步', A.serverRows(U).some(r => r.name === '備份裡的序列'));

  /* 11. 舊 GitHub Gist 功能已移除：殘留 token 被清除，其他資料不受影響 */
  const G = await device('G', { 'yoga-anatomy-gh-token': 'github_pat_TEST', 'yoga-anatomy-gh-gist': 'g123' });
  await G.settle(200);
  ok('殘留的 GitHub token 已清除', !G.ls.getItem('yoga-anatomy-gh-token') && !G.ls.getItem('yoga-anatomy-gh-gist'));
  ok('沒有舊 Gist 提示區塊', !G.$('#ghLegacy'));

  /* 12. 刪除雲端資料與帳號：預設把副本留在本機 */
  await A.settle(500);
  A.w.document.querySelector('.acct-priv').open = true;
  A.$('#acctDel').click(); await A.settle(50);
  A.$('#acctDelYes').click(); await A.settle(800);
  ok('雲端資料已刪除', A.serverRows(U).length === 0, A.serverRows(U).length);
  ok('刪除後回到訪客', /未登入/.test(A.status()), A.status());
  ok('本機保留原帳號副本', A.names().some(n => /原帳號副本|登出前沒同步/.test(n)), A.names());

  /* 13. 同步進行中直接切換帳號：上一個帳號的資料不會出現在下一個帳號 */
  const W = 'cccccccc-0000-4000-8000-000000000003', X = 'dddddddd-0000-4000-8000-000000000004';
  const S2 = await device('S2');
  await S2.login(W, 'w@example.com', false);
  S2.$('#newSeq').click(); await S2.settle(100); S2.rename('W 的私人課程'); await S2.settle(1500);
  ok('W 的序列已上傳', S2.serverRows(W).some(r => r.name === 'W 的私人課程'));
  const seen = [];
  const mo = new S2.w.MutationObserver(() => { if (S2.uid === X) seen.push(...S2.names()); });
  mo.observe(S2.$('#seqPick'), { childList: true, subtree: true, characterData: true });
  S2.dev.lag = 600;
  S2.w.document.dispatchEvent(new S2.w.Event('visibilitychange'));      // W 的同步請求送出中…
  await S2.settle(50);
  S2.uid = X; S2.dev.login(X, 'x@example.com');                          // …立刻換成 X
  await S2.settle(2500); S2.dev.lag = 0; await S2.settle(800); mo.disconnect();
  ok('切換後畫面從未出現 W 的序列', !seen.some(n => /W 的私人課程/.test(n)) && !S2.names().some(n => /W 的私人課程/.test(n)), S2.names());
  ok('X 的本機快取沒有 W 的序列', !(S2.ls.getItem('yoga-anatomy-u-' + X) || '').includes('W 的私人課程'));
  ok('X 的雲端沒有 W 的序列', !S2.serverRows(X).some(r => r.name === 'W 的私人課程'), S2.serverRows(X).map(r => r.name));
  ok('W 的資料仍完好', S2.serverRows(W).some(r => r.name === 'W 的私人課程'));

  /* 14. 登出並清除這台裝置：有未同步修改時不清除；同步完成後才清除 */
  S2.uid = W; S2.dev.login(W, 'w@example.com'); await S2.settle(2000);
  S2.dev.down = true;
  S2.pick(S2.list().find(q => q.name === 'W 的私人課程').id); S2.rename('W 未同步的修改'); await S2.settle(800);
  S2.$('#acctOut').click(); await S2.settle(50);
  S2.$('#acctOutClear').checked = true; S2.$('#acctOutYes').click(); await S2.settle(800);
  ok('有未同步修改：拒絕清除並提醒', /還沒同步/.test(S2.$('#acctOutWrap').textContent) && !/未登入/.test(S2.status()), [S2.$('#acctOutWrap').textContent, S2.status()]);
  ok('有未同步修改：帳號資料仍在', (S2.ls.getItem('yoga-anatomy-u-' + W) || '').includes('W 未同步的修改'));
  S2.dev.down = false; await S2.settle(300);
  S2.$('#acctOutNo').click(); await S2.settle(50);
  S2.$('#acctOut').click(); await S2.settle(50);
  S2.$('#acctOutClear').checked = true; S2.$('#acctOutYes').click(); await S2.settle(2500);
  ok('同步後登出：修改已上傳', S2.serverRows(W).some(r => r.name === 'W 未同步的修改'));
  ok('同步後登出：這台裝置的帳號資料已清除', ['yoga-anatomy-u-' + W, 'yoga-anatomy-history-' + W, 'yoga-anatomy-sync-' + W].every(k => S2.ls.getItem(k) === null), [...S2.ls._m.keys()]);
  ok('清除後回到訪客，看不到 W 的序列', /未登入/.test(S2.status()) && !S2.names().some(n => /W 未同步|W 的私人/.test(n)), [S2.status(), S2.names()]);
  ok('X 帳號的本機資料不受影響', S2.ls.getItem('yoga-anatomy-u-' + X) !== null);

  document.querySelectorAll('.sync-test-frame').forEach(f => f.remove());
  const failed = results.filter(r => r[0] === '✘').length;
  return (failed ? failed + ' 項失敗' : '全部通過') + '（' + results.length + ' 項）\n' + results.join('\n');
}
