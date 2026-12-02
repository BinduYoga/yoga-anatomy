(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const regionsOf = p => [...new Set(Object.keys(p.roles).map(k => MUSCLES[k].reg))];

  /* ---------- figure cache ---------- */
  const figCache = {};
  function fig(id, size) {
    const key = id + '|' + size;
    if (!figCache[key]) {
      const p = POSE[id];
      figCache[key] = figureSVG(p.ang, { fib: size === 'big', roles: p.roles, label: p.zh + '解剖圖', aspect: size === 'big' ? 1.3 : size === 'mini' ? 1.15 : 260 / 228 });
    }
    return figCache[key];
  }

  /* ---------- Sun Salutation step strip ---------- */
  const SUN_STEPS = Object.assign(Object.create(null), { 'surya-a': SUN_A_STEPS, 'surya-b': SUN_B_STEPS });
  function sunStrip(id) {
    return '<div class="sun-strip">' + SUN_STEPS[id].map((s, i) => {
      const p = POSE[s.id];
      return '<button class="sun-step" type="button" data-open="' + s.id + '"><span class="sun-fig' + (s.sd === '左' ? ' mir' : '') + '">' + fig(s.id, 'mini') + '</span>' +
        '<span class="sun-n">' + (i + 1) + '・' + esc(s.cnt) + '</span><strong>' + esc(p.zh) + (s.sd ? '（' + s.sd + '）' : '') + '</strong>' +
        '<span class="pill ' + (s.bt === '吸' ? 'in' : 'ex') + '">' + s.bt + (s.br > 1 ? '・停 ' + s.br + ' 息' : '') + '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------- toast ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  /* ---------- storage ---------- */
  const KEY = 'yoga-anatomy-v1';
  const EXAMPLE = {
    id: 'ex1', name: '範例：晨間 20 分鐘', example: true,
    items: [
      { id: 'samasthiti', br: 3 }, { id: 'surya-a', br: 13 }, { id: 'surya-a', br: 13 }, { id: 'surya-b', br: 21 },
      { id: 'utthita-trikonasana', br: 5, note: '右側' }, { id: 'utthita-trikonasana', br: 5, note: '左側' },
      { id: 'virabhadrasana-b', br: 5 }, { id: 'parsvottanasana', br: 5 }, { id: 'dandasana', br: 5 },
      { id: 'paschimottanasana', br: 5 }, { id: 'purvottanasana', br: 5 }, { id: 'marichyasana-c', br: 5 },
      { id: 'urdhva-dhanurasana', br: 10 }, { id: 'paschimottanasana', br: 10 }, { id: 'salamba-sarvangasana', br: 10 },
      { id: 'matsyasana', br: 10 }, { id: 'padmasana', br: 10 }, { id: 'savasana', br: 10 },
    ],
  };
  /* ---------- 輸入驗證：所有外部或儲存的資料都經過白名單重建（不信任任何來源） ---------- */
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const SEQ_ID_RE = /^[A-Za-z0-9_-]{1,64}$/, POSE_ID_RE = /^[a-z0-9-]{1,64}$/;
  const LIMITS = { name: 120, note: 60, memo: 4000, items: 300, seqs: 300, importBytes: 2 * 1024 * 1024 };
  let idSeq = 0;
  const newSeqId = () => 's' + Date.now().toString(36) + (idSeq++).toString(36);
  const clampInt = (v, lo, hi, dflt) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
  function sanitizeItem(it, keepUnknown) {
    if (!it || typeof it !== 'object' || typeof it.id !== 'string') return null;
    const known = own(POSE, it.id);
    if (!known && !(keepUnknown && POSE_ID_RE.test(it.id))) return null;
    const o = { id: it.id, br: clampInt(it.br, 1, 60, known ? POSE[it.id].br : 5) };
    if (own(MOD, it.mod)) o.mod = it.mod;
    if (typeof it.note === 'string' && it.note) o.note = it.note.slice(0, LIMITS.note);
    if (it.bt === '吸' || it.bt === '吐') o.bt = it.bt;
    const r = clampInt(it.reps, 1, 10, 1); if (r > 1) o.reps = r;
    return o;
  }
  function sanitizeSeq(q, keepUnknown) {
    if (!q || typeof q !== 'object') return null;
    const s = {
      id: typeof q.id === 'string' && SEQ_ID_RE.test(q.id) ? q.id : newSeqId(),
      name: (typeof q.name === 'string' ? q.name : '').slice(0, LIMITS.name) || '未命名序列',
      items: (Array.isArray(q.items) ? q.items : []).slice(0, LIMITS.items).map(it => sanitizeItem(it, keepUnknown)).filter(Boolean),
      peaks: [...new Set((Array.isArray(q.peaks) ? q.peaks : []).filter(id => own(POSE, id)))].slice(0, 3),
    };
    inferMods(s.items);
    if (typeof q.memo === 'string' && q.memo) s.memo = q.memo.slice(0, LIMITS.memo);
    if (q.example === true) s.example = true;
    if (q._tmp === true) s._tmp = true;
    return s;
  }
  function sanitizeList(list, keepUnknown) {
    const seen = new Set(), out = [];
    for (const raw of (Array.isArray(list) ? list : []).slice(0, LIMITS.seqs)) {
      const s = sanitizeSeq(raw, keepUnknown); if (!s) continue;
      if (seen.has(s.id)) s.id = newSeqId();
      seen.add(s.id); out.push(s);
    }
    return out;
  }
  function sanitizeStore(s, keepUnknown) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.list)) return null;
    const o = { list: sanitizeList(s.list, keepUnknown), breath: clampInt(s.breath, 3, 20, 8) };
    if (typeof s.cur === 'string' && SEQ_ID_RE.test(s.cur)) o.cur = s.cur;
    if (s.target === 'auto' || own(MOD, s.target)) o.target = s.target;
    if (s.flowAdded === true) o.flowAdded = true;
    if (s.mixedAdded === true) o.mixedAdded = true;
    if (Array.isArray(s.seeded)) o.seeded = s.seeded.filter(id => typeof id === 'string' && SEQ_ID_RE.test(id)).slice(0, 50);
    return o;
  }

  /* 訪客資料存在 KEY；登入後每個帳號各自存在 'yoga-anatomy-u-<id>'，互不相通 */
  var storeKey = KEY, supa = null;
  function loadKey(k, filterUnknown) {
    try { return sanitizeStore(JSON.parse(localStorage.getItem(k)), !filterUnknown); } catch (e) { /* storage unavailable */ }
    return null;
  }
  function load() { const s = loadKey(KEY, true); return s && s.list.length ? s : null; }
  /* 公開範例序列：網站內建、任何人都看得到；和使用者自己的序列分開顯示 */
  const PUBLIC_EXAMPLES = [EXAMPLE, FLOW_TEMPLATE];
  const tmpSeq = () => ({ id: 's' + Date.now().toString(36), name: '我的序列 1', items: [], peaks: [], _tmp: true });
  /* 新使用者：「我的序列」只有一份空白序列。公開範例只在使用者按「載入」時才加入，網站更新也不會自動補回。 */
  const store = load() || (() => { const t = tmpSeq(); return { cur: t.id, breath: 8, list: [t] }; })();
  if (!store.breath) store.breath = 8;
  store.list.forEach(q => { inferMods(q.items); if (!q.peaks) q.peaks = []; });
  if (!store.target || (store.target !== 'auto' && !MOD[store.target])) store.target = 'auto';
  function save() { try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* ignore */ } recordHist(); cloudSave(); if (supa) supa.changed(); }

  /* ---------- undo / redo (whole sequence list, per device) ---------- */
  var HIST_KEY = 'yoga-anatomy-history', HIST_MAX = 30;
  const histKey = () => storeKey === KEY ? HIST_KEY : HIST_KEY + '-' + storeKey.slice(15);
  var hist = null, histBase = null, histMute = false;
  function initHist() {
    hist = { undo: [], redo: [], t: 0 };
    try { const h = JSON.parse(localStorage.getItem(histKey())); if (h && Array.isArray(h.undo) && Array.isArray(h.redo)) { hist.undo = h.undo.slice(-HIST_MAX); hist.redo = h.redo.slice(-HIST_MAX); } } catch (e) { /* */ }
    histBase = JSON.stringify(store.list);
    updHistBtns();
  }
  function persistHist() { try { localStorage.setItem(histKey(), JSON.stringify({ undo: hist.undo, redo: hist.redo })); } catch (e) { /* storage full: keep in memory */ } }
  function recordHist() {
    if (!hist || histMute) return;
    const now = JSON.stringify(store.list);
    if (now === histBase) return;
    const t = Date.now();
    if (t - hist.t > 800 || !hist.undo.length) { hist.undo.push(histBase); if (hist.undo.length > HIST_MAX) hist.undo.shift(); }
    hist.redo = []; hist.t = t; histBase = now;
    persistHist(); updHistBtns();
  }
  function updHistBtns() {
    const u = $('#undoBtn'), r = $('#redoBtn'); if (!u || !hist) return;
    u.disabled = !hist.undo.length; r.disabled = !hist.redo.length;
  }
  function setList(json, msg) {
    const before = new Set(store.list.map(q => q.id));
    store.list = JSON.parse(json);
    const back = store.list.find(q => !before.has(q.id));
    if (back) store.cur = back.id;
    else if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    histMute = true; histBase = json; save(); histMute = false;
    hist.t = 0; persistHist(); updHistBtns();
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') renderBuilder();
    toast(msg);
  }
  function undo() { if (!hist || !hist.undo.length) return; hist.redo.push(JSON.stringify(store.list)); setList(hist.undo.pop(), '已回到上一步'); }
  function redo() { if (!hist || !hist.redo.length) return; hist.undo.push(JSON.stringify(store.list)); setList(hist.redo.pop(), '已重做下一步'); }
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return; /* keep the browser's own text undo */
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
  });

  /* ---------- cloud sync (claude.ai db, private per signed-in person) ---------- */
  var SYNC_KEYS = ['list', 'breath', 'flowAdded', 'mixedAdded']; /* cur / target stay per device */
  var cloud = { ref: null, ready: false, timer: 0, writing: false, again: false, lastJson: '' };
  const cloudBody = () => { const o = {}; SYNC_KEYS.forEach(k => { if (store[k] !== undefined) o[k] = store[k]; }); return o; };
  function setSync(state, text) {
    const el = $('#syncStatus'); if (!el) return;
    el.hidden = false; el.dataset.state = state; el.textContent = text;
  }
  function cloudSave() {
    if (!cloud || !cloud.ready) return;
    clearTimeout(cloud.timer);
    cloud.timer = setTimeout(cloudWrite, 700);
  }
  async function cloudWrite() {
    if (cloud.writing) { cloud.again = true; return; }
    const body = cloudBody(); const json = JSON.stringify(body);
    if (json === cloud.lastJson) return;
    cloud.writing = true; setSync('busy', '☁ 同步中…');
    try {
      await cloud.ref.set(Object.assign({ v: 1, updatedAt: Date.now() }, body));
      cloud.lastJson = json; setSync('ok', '☁ 已同步到你的 Claude 帳號');
    } catch (e) {
      if (e && e.code === 'quota_exceeded') setSync('err', '雲端空間已滿，這次的變更只存在這台裝置');
      else if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked')) { cloud.ready = false; setSync('off', '這個帳號無法使用雲端同步，序列只存在這台裝置'); }
      else setSync('err', '暫時無法同步，稍後修改時會再試一次');
    }
    cloud.writing = false;
    if (cloud.again) { cloud.again = false; cloudWrite(); }
  }
  function applyRemote(d) {
    const list = Array.isArray(d.list) ? d.list : null;
    if (!list || !list.length) return;
    const clean = sanitizeList(list, false); if (!clean.length) return;
    store.list = clean;
    if (d.breath !== undefined) store.breath = clampInt(d.breath, 3, 20, 8);
    ['flowAdded', 'mixedAdded'].forEach(k => { if (d[k] === true) store[k] = true; });
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
    if (hist) histBase = JSON.stringify(store.list);
    cloud.lastJson = JSON.stringify(cloudBody());
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') {
      const typing = document.activeElement && document.activeElement.id === 'seqName';
      if (typing) renderMine(); else renderBuilder();
    }
  }
  /* merge sequences that exist only on this device into the remote copy, once per device */
  function firstMerge(d, mergedKey) {
    let mergedOnce = false; try { mergedOnce = localStorage.getItem(mergedKey) === '1'; } catch (e) { /* */ }
    const localOnly = mergedOnce ? [] : store.list.filter(q => !(d.list || []).some(r => r.id === q.id) && !(q.example && !q.items.length));
    applyRemote(d);
    try { localStorage.setItem(mergedKey, '1'); } catch (e) { /* */ }
    if (localOnly.length) {
      store.list = store.list.concat(localOnly); applyRemote(Object.assign({}, d, { list: store.list }));
      cloud.lastJson = ''; cloudWrite(); toast('已把這台裝置上的 ' + localOnly.length + ' 份序列合併到雲端');
      return true;
    }
    return false;
  }

  const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* */ } };
  async function downloadJSON(name, obj) {
    const text = JSON.stringify(obj, null, 2);
    if (window.claude && typeof window.claude.use === 'function') {           /* Claude 版：透過檢視器的下載功能 */
      try { const dl = await window.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data: text }); return; } } catch (e) { /* 使用者取消或不支援 */ }
      const ta = $('#ioText'); ta.value = text; ta.closest('details').open = true; ta.focus(); ta.select();
      toast('無法直接下載，已把備份內容放進「匯出／匯入」文字框，請複製保存'); return;
    }
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = url; el.download = name; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const today = () => new Date().toISOString().slice(0, 10);
  function backupAll() {
    const list = store.list.filter(q => !(q._tmp && !q.items.length)).map(q => { const c = JSON.parse(JSON.stringify(q)); delete c._tmp; return c; });
    downloadJSON('瑜伽序列備份-' + today() + '.json', { app: 'yoga-anatomy', format: 1, exportedAt: new Date().toISOString(), sequences: list });
    toast('已下載 ' + list.length + ' 份序列的備份檔');
  }
  /* 把外來的序列併入目前的序列（同 id 同內容略過；同 id 不同內容另存一份），回傳加入幾份 */
  function mergeSeqs(incoming, suffix) {
    let n = 0;
    for (const raw of incoming || []) {
      if (!raw || !Array.isArray(raw.items)) continue;
      if (store.list.length >= LIMITS.seqs) { toast('序列數量已達上限 ' + LIMITS.seqs + ' 份，其餘未匯入'); break; }
      const g = sanitizeSeq(raw, false); if (!g) continue;
      delete g.example; delete g._tmp;
      const ex = store.list.find(x => x.id === g.id);
      if (ex && seqHash(ex) === seqHash(g)) continue;
      if (ex) { g.id = newSeqId(); g.name = (g.name + suffix).slice(0, LIMITS.name); }
      if (ex && store.list.some(x => seqHash(x) === seqHash(g))) continue;   /* 同樣內容的副本已經存在：重複匯入不再多存一份 */
      store.list.push(g); n++;
    }
    if (n) { store.list = store.list.filter(q => !(q._tmp && !q.items.length)); if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id; save(); if (lastTab === 'builder') renderBuilder(); $('#tabCount').textContent = cur().items.length; }
    return n;
  }

  /* ---------- 舊版 GitHub Gist 同步：已移除 ----------
     品牌網址從來沒有提供輸入 GitHub token 的地方，這段功能已無用途。
     若這個網址下殘留舊的 token 或 Gist 編號，開啟網站時直接從這台裝置刪除，不再連線 GitHub。 */
  function cleanupLegacyGh() { ['yoga-anatomy-gh-token', 'yoga-anatomy-gh-gist'].forEach(k => lsSet(k, '')); }

  /* ---------- Supabase：Google 登入，跨裝置同步（只在 GitHub Pages 版執行） ---------- */
  function switchStore(key) {
    const target = store.target;
    storeKey = key;
    const s = loadKey(key, key === KEY);
    for (const k of Object.keys(store)) delete store[k];
    Object.assign(store, s || { list: [], breath: 8 });
    store.target = store.target || target || 'auto';
    if (!store.breath) store.breath = 8;
    if (!store.list.length) store.list.push(tmpSeq());
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    try { localStorage.setItem(key, JSON.stringify(store)); } catch (e) { /* */ }
    initHist();
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') renderBuilder();
  }
  let staleWarned = false;
  function applySync(list, reason) {
    /* 雲端資料用到這個版本沒有的體式＝網站有新版：先重新整理，絕不把舊程式看不懂的資料寫回去 */
    if (list.some(q => q && Array.isArray(q.items) && q.items.some(it => it && typeof it.id === 'string' && POSE_ID_RE.test(it.id) && !own(POSE, it.id)))) {
      if (!sessionStorage.getItem('yoga-reloaded')) { try { sessionStorage.setItem('yoga-reloaded', '1'); } catch (e) { /* */ } location.reload(); return; }
      if (!staleWarned) { staleWarned = true; toast('網站有新版本，請重新整理頁面後再同步'); }
      return;
    }
    let out = sanitizeList(list, false);
    if (out.some(q => !q._tmp)) out = out.filter(q => !(q._tmp && !q.items.length));
    if (!out.length) out = [tmpSeq()];
    store.list = out;
    if (!store.list.some(q => q.id === store.cur)) store.cur = store.list[0].id;
    try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* */ }
    if (hist) histBase = JSON.stringify(store.list);           // 雲端來的變更不進入上一步
    if (reason !== 'remote' && supa) supa.changed();           // 衝突副本、搬移、範本都要上傳
    $('#tabCount').textContent = cur().items.length;
    if (lastTab === 'builder') {
      const typing = document.activeElement && document.activeElement.id === 'seqName';
      if (typing) renderMine(); else renderBuilder();
    }
  }
  function guestList() {
    const s = loadKey(KEY, true);
    const same = (q, t) => { const n = sanitizeSeq(t, false); return seqHash(q) === seqHash(n); };   /* 兩邊都經過同樣的清理與排序再比較 */
    return s ? s.list.filter(q => !q.example && !(q._tmp && !q.items.length) && !(TEMPLATES[q.id] && same(q, TEMPLATES[q.id]))) : [];
  }
  let migrateResolve = null;
  function askMigrate(n) {
    return new Promise(res => {
      migrateResolve = res;
      const box = $('#migrateBox'); box.hidden = false;
      box.innerHTML = '<p><b>這台裝置有 ' + n + ' 份未登入時建立的序列。</b>要搬到你的帳號，讓其他裝置也看得到嗎？（本機的原始資料不會被刪除）</p>' +
        '<div class="acct-row"><button class="btn primary sm" type="button" data-mig="1">搬到我的帳號</button><button class="btn ghost sm" type="button" data-mig="0">先不要</button></div>';
      if (lastTab !== 'builder') toast('登入成功。到「我的序列」可以把這台裝置的序列搬到帳號');
    });
  }
  $('#migrateBox').addEventListener('click', e => {
    const b = e.target.closest('[data-mig]'); if (!b) return;
    $('#migrateBox').hidden = true;
    if (migrateResolve) { migrateResolve(b.dataset.mig === '1'); migrateResolve = null; }
  });
  let acctUser = null, acctState = { kind: 'guest', text: '' };
  function renderAcct() {
    const box = $('#acctBox'); if (!box || !supa) return;
    box.hidden = false;
    const u = acctUser, k = acctState.kind;
    const meta = (u && u.user_metadata) || {};
    const name = meta.full_name || meta.name || u && u.email || '';
    const hasGuest = u && guestList().length;
    box.innerHTML = (u
      ? '<div class="acct-me"><span class="acct-pic acct-ph" aria-hidden="true">' + esc((name || '?').slice(0, 1)) + '</span>' +
        '<div class="acct-id"><b>' + esc(name) + '</b><span>' + esc(u.email || '') + '</span></div>' +
        (k === 'auth' ? '<button class="btn primary sm" type="button" id="acctIn">重新登入</button>' : '<button class="btn ghost sm" type="button" id="acctSync">立即同步</button>') +
        '<button class="btn ghost sm" type="button" id="acctOut">登出</button></div>' +
        '<div id="acctOutWrap"><div class="acct-row"><button class="btn ghost sm" type="button" id="acctOutAll">登出所有裝置</button></div></div>'
      : '<div class="acct-me"><span class="acct-guest">未登入</span><button class="btn primary sm acct-g" type="button" id="acctIn"><svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z"/><path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.9 10.7a5.4 5.4 0 0 1 0-3.4V5H.9a9 9 0 0 0 0 8z"/><path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z"/></svg>以 Google 登入</button></div>') +
      '<div class="acct-row">' + (hasGuest ? '<button class="btn ghost sm" type="button" id="acctMigrate">把未登入時的序列搬到帳號</button>' : '') +
      '<button class="btn ghost sm" type="button" id="acctBackup">下載全部序列備份</button></div>' +
      '<details class="acct-priv"><summary>隱私權說明與資料管理</summary>' +
      '<p>未登入時，序列只存在你這台裝置的瀏覽器。用 Google 登入後，本網站透過 Supabase 保存：你的 Google 帳號 email 與顯示名稱（只用來辨識登入身分），以及你建立的序列內容和少量設定。網站不載入你的 Google 頭像。</p>' +
      '<p>資料庫設定成每個人只能讀寫自己的序列，其他使用者看不到。網站管理者可以從資料庫後台看到儲存的內容，但不會用於其他用途、不會提供給第三方。網站不使用廣告或追蹤程式。</p>' +
      '<p>你可以隨時下載全部序列備份；登入後也可以永久刪除自己的雲端資料與帳號。<a href="privacy.html" target="_blank" rel="noopener">完整隱私權政策</a></p>' +
      (u ? '<div id="acctDelWrap"><button class="btn ghost danger sm" type="button" id="acctDel">刪除我的雲端資料與帳號</button></div>' : '') + '</details>';
  }
  $('#acctBox').addEventListener('click', async e => {
    const id = (e.target.closest('button') || {}).id;
    if (id === 'acctIn') supa.signIn();
    else if (id === 'acctSync') supa.syncNow();
    else if (id === 'acctBackup') backupAll();
    else if (id === 'acctMigrate') { const n = supa.migrateGuest(); if (!n) toast('未登入時的序列都已經在帳號裡了'); }
    else if (id === 'acctOut' || id === 'acctOutAll') {
      /* 先問：要不要同時清除這台裝置上這個帳號的資料（共用裝置建議清除） */
      const all = id === 'acctOutAll';
      $('#acctOutWrap').innerHTML = '<p class="acct-warn">' + (all ? '登出所有裝置' : '登出這台裝置') + '。</p>' +
        '<label class="acct-chk"><input type="checkbox" id="acctOutClear"> 同時清除這台裝置上的帳號資料（共用電腦、借用手機時建議勾選；雲端資料不受影響）</label>' +
        '<div class="acct-row"><button class="btn primary sm" type="button" id="acctOutYes" data-all="' + (all ? 1 : 0) + '">登出</button><button class="btn ghost sm" type="button" id="acctOutNo">取消</button></div>';
    } else if (id === 'acctOutNo') renderAcct();
    else if (id === 'acctOutYes') {
      const all = e.target.closest('button').dataset.all === '1', clear = $('#acctOutClear').checked;
      const uid = acctUser && acctUser.id;
      if (clear) {
        /* 還有沒同步的修改就不能清除：先嘗試同步，仍有剩下就停下來請使用者處理 */
        try { await supa.syncNow(); } catch (er) { /* 下面用 pendingCount 判斷 */ }
        const pending = supa.pendingCount();
        if (pending) {
          $('#acctOutWrap').innerHTML = '<p class="acct-warn">還有 <b>' + pending + '</b> 項修改還沒同步到雲端，現在清除會遺失。請連上網路後按「立即同步」再登出，或先下載備份。</p>' +
            '<div class="acct-row"><button class="btn sm" type="button" id="acctSync">立即同步</button><button class="btn sm" type="button" id="acctBackup">下載全部序列備份</button><button class="btn ghost sm" type="button" id="acctOutNo">取消</button></div>';
          return;
        }
      }
      const left = await supa.signOut(all);
      if (clear && uid && !left) {
        clearAccountCache(uid);
        toast((all ? '已登出所有裝置，' : '已登出，') + '並清除這台裝置上的帳號資料');
      } else {
        if (all) toast('已登出所有裝置；其他裝置下次同步時會要求重新登入');
        toast(left ? '已登出。還有 ' + left + ' 項修改沒同步，已保留在這台裝置，下次用同一個帳號登入會自動上傳' : '已登出，序列都已同步到帳號');
      }
    } else if (id === 'acctDel') {
      $('#acctDelWrap').innerHTML = '<p class="acct-warn">這會<b>永久刪除</b>雲端上你所有的序列、設定和帳號，其他裝置也會登出，無法復原。建議先下載備份。</p>' +
        '<label class="acct-chk"><input type="checkbox" id="acctDelLocal"> 同時刪除這台裝置上這個帳號的副本（不勾選：副本會留下來，變成未登入的序列）</label>' +
        '<div class="acct-row"><button class="btn sm" type="button" id="acctBackup2">先下載備份</button><button class="btn danger sm" type="button" id="acctDelYes">永久刪除</button><button class="btn ghost sm" type="button" id="acctDelNo">取消</button></div>';
    } else if (id === 'acctBackup2') backupAll();
    else if (id === 'acctDelNo') renderAcct();
    else if (id === 'acctDelYes') {
      const keepLocal = !$('#acctDelLocal').checked;
      const keep = keepLocal ? store.list.filter(q => !(q._tmp && !q.items.length)).map(q => JSON.parse(JSON.stringify(q))) : [];
      const key = storeKey;
      try {
        await supa.deleteAccount();
        try { localStorage.removeItem(key); localStorage.removeItem(HIST_KEY + '-' + key.slice(15)); } catch (er) { /* */ }
        if (keep.length) mergeSeqs(keep, '（原帳號副本）');
        toast('已永久刪除你的雲端資料與帳號');
      } catch (er) { toast('刪除失敗：' + (classifySyncError(er) === 'offline' ? '目前離線' : '請稍後再試') + '，資料沒有被刪除'); }
    }
  });
  /* 登出後清除這台裝置上某個帳號的本機資料（序列快取、上一步紀錄、同步紀錄）。訪客資料與其他帳號不受影響。 */
  function clearAccountCache(uid) {
    if (!/^[0-9a-f-]{36}$/i.test(uid)) return;
    ['yoga-anatomy-u-' + uid, HIST_KEY + '-' + uid, 'yoga-anatomy-sync-' + uid].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* */ } });
  }
  function initSupabase() {
    supa = createCloudSync({
      url: SUPABASE_URL, key: SUPABASE_ANON_KEY,
      getList: () => store.list,
      setList: applySync,
      getSettings: () => ({ breath: store.breath || 8, seeded: store.seeded || [] }),
      setSettings: s => { if (s.breath) store.breath = s.breath; store.seeded = s.seeded || []; try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch (e) { /* */ } },
      status: (kind, text) => { acctState = { kind, text }; setSync(kind === 'busy' ? 'busy' : kind === 'ok' ? 'ok' : kind === 'guest' ? 'off' : 'err', text); if (acctUser !== undefined && !$('#acctBox').querySelector('#acctOutWrap .acct-warn, #acctDelYes')) renderAcct();   /* 確認對話進行中不重畫，避免使用者的選擇被清掉 */ },
      toast,
      onUser: (user, prev) => { acctUser = user; switchStore(user ? 'yoga-anatomy-u-' + user.id : KEY); renderAcct(); },
      askMigrate, guestList,
      templates: () => [],   /* 不再自動把範例加進帳號；範例由使用者自行載入 */
    });
    renderAcct();
    supa.init();
  }
  /* ---------- 舊網址搬家：只接受舊網址（OLD_ORIGIN）送來的資料 ----------
     目前停用（空字串）：公開網站不放任何舊網址。要開放搬家時，填入舊網站的 Origin 再建置。 */
  const OLD_ORIGIN_PROD = '';
  const LOCAL_TEST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const OLD_ORIGIN = LOCAL_TEST && /^http:\/\/localhost:\d+$/.test(new URLSearchParams(location.search).get('moveFrom') || '')
    ? new URLSearchParams(location.search).get('moveFrom')      /* 只有本機測試可以指定來源 */
    : OLD_ORIGIN_PROD;
  function initMoveReceiver() {
    if (!OLD_ORIGIN || !window.opener || !/[#&]bindu-move\b/.test(location.hash)) return;
    let done = false;
    window.addEventListener('message', e => {
      if (e.origin !== OLD_ORIGIN || e.source !== window.opener || done) return;   /* 來源和視窗都必須正確 */
      const d = e.data;
      if (!d || typeof d !== 'object' || d.type !== 'bindu-move' || d.app !== 'yoga-anatomy') return;
      done = true;
      let n = 0, ok = true;
      try {
        const size = JSON.stringify(d.sequences || []).length;
        if (!Array.isArray(d.sequences) || size > LIMITS.importBytes) throw new Error('bad payload');
        n = mergeSeqs(d.sequences, '（舊網址）');
      } catch (er) { ok = false; }
      try { e.source.postMessage({ type: 'bindu-move-done', app: 'yoga-anatomy', ok, count: n }, OLD_ORIGIN); } catch (er) { /* */ }
      toast(ok ? (n ? '已從舊網址搬來 ' + n + ' 份序列' : '舊網址的序列這裡都已經有了') : '搬家資料格式不正確，沒有匯入');
      try { history.replaceState(null, '', location.pathname + location.search + '#builder'); } catch (er) { /* */ }
      route();
    });
    try { window.opener.postMessage({ type: 'bindu-move-ready', app: 'yoga-anatomy' }, OLD_ORIGIN); } catch (e) { /* */ }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator) || window.claude) return;
    if (!/github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) return;
    let had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('網站已更新到最新版本，你的序列不受影響'); had = true; });
    navigator.serviceWorker.register('sw.js').catch(() => { /* 不影響使用 */ });
  }

  /* ---------- 分享網址（與梵文測驗相同的操作方式） ----------
     一律分享固定的正式網址 SITE_URL，不使用 location.href，
     所以不會帶到登入資訊、網址參數或任何使用者資料。
     QR code 在建置時由 tools/stamp.py 在本機產生（不連任何外部服務）。 */
  function initShare() {
    const sheet = $('#shareSheet'); if (!sheet) return;
    const url = SITE_URL;
    const SHARE = { title: '瑜伽體式解剖圖譜｜Bindu Yoga 一點瑜伽', text: 'Bindu Yoga 一點瑜伽・瑜伽體式解剖圖譜\nA little practice, a lifetime of change.', url };
    /* 單一檔案版（Claude Artifact、本機預覽）旁邊沒有 qr.png，就不顯示下載 */
    if (!document.querySelector('script[src="app.js"]')) { $('#shareDl').hidden = true; $('#shareRow').classList.add('no-dl'); }
    let opener = null;
    const open = btn => { opener = btn; sheet.hidden = false; $('#shareNative').focus(); };
    const close = () => { sheet.hidden = true; if (opener) opener.focus(); };
    const copy = () => {
      const fallback = () => {
        const r = document.createRange(); r.selectNodeContents($('#shareUrl'));
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        toast('已選取網址，請長按或按 Ctrl+C 複製');
      };
      try { navigator.clipboard.writeText(url).then(() => toast('已複製網址，貼到 LINE 就能分享'), fallback); } catch (e) { fallback(); }
    };
    document.addEventListener('click', e => { const b = e.target.closest('[data-share-open]'); if (b) open(b); });
    sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) close(); });
    $('#shareClose').onclick = close;
    $('#shareCopy').onclick = copy;
    $('#shareNative').onclick = () => {
      if (navigator.share) navigator.share(SHARE).catch(er => { if (!er || er.name !== 'AbortError') copy(); });
      else copy();
    };
    $('#shareDl').addEventListener('click', () => toast('已下載 QR code 圖片'));
  }

  async function initCloud() {
    if (!window.claude || typeof window.claude.use !== 'function') {
      /* GitHub Pages 版：Supabase（與 Claude 版完全獨立） */
      registerSW();
      cleanupLegacyGh();
      initMoveReceiver();
      const pl = $('#privacyLink'); if (pl) pl.hidden = false;
      if (typeof SUPABASE_URL === 'string' && SUPABASE_URL && SUPABASE_ANON_KEY && typeof createCloudSync === 'function') initSupabase();
      else setSync('off', '序列存在這台裝置的瀏覽器');
      return;
    }
    let db = null, user = null, uid = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { /* unavailable */ }
    try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
    if (!db || !uid) { setSync('off', '登入 Claude 帳號後可以跨裝置同步；目前存在這台裝置'); return; }
    cloud.mode = 'claude';
    try { cloud.ref = db.doc('data/users/' + uid + '/yoga'); } catch (e) { setSync('off', '序列存在這台裝置的瀏覽器'); return; }
    setSync('busy', '☁ 連線中…');
    let first = true;
    const slow = setTimeout(() => { if (first) setSync('err', '雲端暫時連不上，先存在這台裝置'); }, 10000);
    const mergedKey = 'yoga-anatomy-merged-' + uid;
    cloud.ref.onSnapshot(snap => {
      if (snap.metadata.hasPendingWrites) return;
      if (snap.metadata.fromCache && first) { if (snap.exists) applyRemote(snap.data()); return; }
      const wasFirst = first; first = false; clearTimeout(slow);
      cloud.ready = true;
      if (!snap.exists) { cloudWrite(); return; } /* first device: upload what is here */
      const d = snap.data();
      const json = JSON.stringify((() => { const o = {}; SYNC_KEYS.forEach(k => { if (d[k] !== undefined) o[k] = d[k]; }); return o; })());
      if (json === cloud.lastJson) { setSync('ok', '☁ 已同步到你的 Claude 帳號'); return; }
      if (wasFirst) { if (firstMerge(d, mergedKey)) return; }
      else applyRemote(d);
      setSync('ok', '☁ 已同步到你的 Claude 帳號');
    }, () => { clearTimeout(slow); cloud.ready = false; setSync('off', '雲端同步中斷，序列先存在這台裝置'); });
  }
  function cur() { return store.list.find(q => q.id === store.cur) || store.list[0]; }
  const breathSec = () => store.breath || 8;
  const stepDur = s => (s.bt && s.br === 1) ? breathSec() / 2 : s.br * breathSec();
  const itemDur = it => (stepDur(it) + (it.bt ? 0 : 3)) * (it.reps || 1);
  function fmtMin(sec) { const m = Math.round(sec / 60); return m < 1 ? '不到 1 分鐘' : '約 ' + m + ' 分鐘'; }

  /* ---------- tabs & routing ---------- */
  let lastTab = 'poses';
  const rendered = {};
  function showTab(t) {
    lastTab = t;
    for (const name of ['poses', 'ashtanga', 'builder', 'breath']) $('#v-' + name).hidden = name !== t;
    document.querySelectorAll('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.tab === t ? 'page' : 'false'));
    if (t === 'poses' && !rendered.poses) { renderPoses(); rendered.poses = 1; }
    if (t === 'ashtanga') renderAsh();
    if (t === 'builder') renderBuilder();
    if (t === 'breath' && !rendered.breath) { renderBreath(); rendered.breath = 1; }
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'poses';
    if (h.indexOf('pose-') === 0) {
      const id = h.slice(5);
      if (!POSE[id]) { location.hash = '#poses'; return; }
      showTab(lastTab); openDetail(id); return;
    }
    hideDetail();
    showTab(['poses', 'ashtanga', 'builder', 'breath'].includes(h) ? h : 'poses');
  }
  window.addEventListener('hashchange', route);

  /* ---------- pose grid ---------- */
  const filt = { cat: '', reg: '', q: '' };
  function renderPoses() {
    $('#catChips').innerHTML = '<button class="chip" type="button" data-cat="" aria-pressed="true">全部</button>' +
      Object.keys(CATS).map(k => '<button class="chip" type="button" data-cat="' + k + '" aria-pressed="false">' + CATS[k] + '</button>').join('');
    $('#reg').innerHTML = '<option value="">全部身體部位</option>' + Object.keys(REGIONS).map(k => '<option value="' + k + '">' + REGIONS[k] + '</option>').join('');
    $('#poseGrid').innerHTML = POSES.map(p =>
      '<article class="card" data-id="' + p.id + '" data-cat="' + p.cat + '" data-reg="' + regionsOf(p).join(' ') + '" data-q="' + esc((p.zh + ' ' + p.sk + ' ' + p.en).toLowerCase()) + '">' +
      '<button class="card-open" type="button" data-open="' + p.id + '"><span class="thumb">' + fig(p.id, 'card') + '</span>' +
      '<span class="meta"><span class="cat-tag">' + CATS[p.cat] + '</span><strong>' + esc(p.zh) + '</strong><span class="sk">' + esc(p.sk) + '</span></span></button>' +
      '<button class="add" type="button" data-add="' + p.id + '" aria-label="把' + esc(p.zh) + '加入我的序列" title="加入我的序列">＋</button></article>').join('');
  }
  function applyFilter() {
    let n = 0;
    document.querySelectorAll('#poseGrid .card').forEach(c => {
      const ok = (!filt.cat || c.dataset.cat === filt.cat) && (!filt.reg || c.dataset.reg.split(' ').includes(filt.reg)) && (!filt.q || c.dataset.q.includes(filt.q));
      c.hidden = !ok; if (ok) n++;
    });
    $('#poseEmpty').hidden = n > 0;
  }
  $('#catChips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    filt.cat = b.dataset.cat;
    document.querySelectorAll('#catChips .chip').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    applyFilter();
  });
  $('#reg').addEventListener('change', e => { filt.reg = e.target.value; applyFilter(); });
  $('#q').addEventListener('input', e => { filt.q = e.target.value.trim().toLowerCase(); applyFilter(); });

  /* ---------- detail ---------- */
  const detail = $('#detail');
  let detailReturnFocus = null;
  function openDetail(id) {
    const p = POSE[id];
    const i = POSES.indexOf(p);
    const prev = POSES[(i - 1 + POSES.length) % POSES.length].id, next = POSES[(i + 1) % POSES.length].id;
    const groups = { s: [], c: [], t: [] };
    for (const k in p.roles) groups[p.roles[k]].push(k);
    const mus = ['s', 'c', 't'].filter(r => groups[r].length).map(r =>
      '<div class="mrow"><span><i class="sw ' + r + '"></i>' + ROLE_TXT[r] + '</span><div class="mchips">' +
      groups[r].map(k => '<button class="mchip ' + r + '" type="button" data-m="' + k + '">' + MUSCLES[k].zh + '</button>').join('') + '</div></div>').join('');
    if (!detail.hidden) { /* navigating between poses */ } else detailReturnFocus = document.activeElement;
    detail.innerHTML =
      '<div class="ov-bar"><button class="btn ghost" type="button" data-close>← 返回</button>' +
      '<div style="display:flex;gap:6px"><button class="btn ghost" type="button" data-open="' + prev + '">‹ 上一個</button><button class="btn ghost" type="button" data-open="' + next + '">下一個 ›</button></div></div>' +
      '<div class="detail"><div><div class="plate-big" id="bigPlate">' + fig(id, 'big') +
      '<div class="plate-cap"><span>' + (p.ang.v === 'f' ? '正面視角' : '側面視角') + '・顏色較深的肢體在遠側・虛線為深層肌</span><span>指向肌肉可看名稱</span></div></div>' +
      '<div class="legend" style="margin-top:10px"><span><i class="sw s"></i>伸展</span><span><i class="sw c"></i>收縮・強化</span><span><i class="sw t"></i>穩定</span></div>' +
      (SUN_STEPS[id] ? '<h3>動作分解（' + SUN_STEPS[id].length + ' 個動作・一個動作配合一次呼吸）</h3>' + sunStrip(id) : '') + '</div>' +
      '<div class="d-info"><div class="eyebrow">' + CATS[p.cat] + '</div><h2 id="dTitle">' + esc(p.zh) + '</h2><div class="sk">' + esc(p.sk) + '</div><div class="en">' + esc(p.en) + '</div>' +
      '<div class="tags"><span class="tag">建議停留 ' + p.br + ' 次呼吸</span>' + regionsOf(p).map(r => '<span class="tag">' + REGIONS[r] + '</span>').join('') + '</div>' +
      '<h3>對身體的益處</h3><ul class="ben">' + p.ben.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' +
      '<h3>主要作用肌群</h3>' + (mus ? '<div class="mgroup">' + mus + '</div>' : '<p style="color:var(--muted);margin:0">這個體式以全身放鬆為主，沒有特定的作用肌群。</p>') +
      '<h3>注意事項</h3><div class="caution">' + esc(p.cau) + '</div>' +
      '<div class="d-actions"><button class="btn primary" type="button" data-add="' + id + '">＋ 加入我的序列</button></div></div></div>';
    detail.hidden = false; detail.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
    const c = detail.querySelector('[data-close]'); if (c) c.focus({ preventScroll: true });
  }
  function hideDetail() {
    if (detail.hidden) return;
    detail.hidden = true; detail.innerHTML = ''; hideTip();
    document.documentElement.style.overflow = '';
    if (detailReturnFocus && detailReturnFocus.focus) detailReturnFocus.focus({ preventScroll: true });
  }
  function hl(k, on) { detail.querySelectorAll('#bigPlate .mu[data-m="' + k + '"]').forEach(el => el.classList.toggle('hl', on)); }
  detail.addEventListener('pointerover', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, true); });
  detail.addEventListener('pointerout', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, false); });
  detail.addEventListener('focusin', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, true); });
  detail.addEventListener('focusout', e => { const c = e.target.closest('.mchip'); if (c) hl(c.dataset.m, false); });

  /* tooltip on muscles */
  const tip = $('#tip');
  let tipTimer = 0;
  function showTip(path, x, y) {
    const k = path.dataset.m, m = MUSCLES[k];
    const id = decodeURIComponent(location.hash.slice(6));
    const p = POSE[id];
    const r = p && p.roles[k];
    tip.innerHTML = '<strong>' + m.zh + '</strong><small>' + m.en + '</small><small>' + (r ? '這個體式中：' + ROLE_TXT[r] : '這個體式中不是主要作用肌') + '</small>';
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(Math.max(8, x + 14), innerWidth - w - 8) + 'px';
    tip.style.top = Math.min(Math.max(8, y + 14), innerHeight - h - 8) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  document.addEventListener('pointermove', e => {
    const path = e.target.closest && e.target.closest('.plate-big .mu');
    if (path && e.pointerType === 'mouse') showTip(path, e.clientX, e.clientY);
    else if (e.pointerType === 'mouse') hideTip();
  });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const path = e.target.closest && e.target.closest('.plate-big .mu');
    if (path) { showTip(path, e.clientX, e.clientY); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 2600); }
  });

  /* ---------- global clicks ---------- */
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); location.hash = '#pose-' + open.dataset.open; return; }
    const add = e.target.closest('[data-add]');
    if (add) { addToSeq(add.dataset.add); return; }
    if (e.target.closest('#detail [data-close]')) { location.hash = '#' + lastTab; return; }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !detail.hidden) location.hash = '#' + lastTab;
  });

  /* ---------- chants ---------- */
  const CHANT = Object.create(null); CHANTS.forEach(c => { CHANT[c.id] = c; });
  function chantHTML(c, opts) {
    opts = opts || {};
    return '<details class="chant"' + (opts.open ? ' open' : '') + '><summary><span class="ch-t">' + esc(c.zh) + '</span><span class="ch-sk">' + esc(c.sk) + '</span>' +
      '<span class="pill">' + (c.when === 'open' ? '開課' : c.when === 'close' ? '閉課' : '課前・課後皆可') + '</span></summary>' +
      '<p class="ch-use">' + esc(c.use) + '</p><p class="ch-how">' + esc(c.how) + '</p>' +
      '<div class="ch-lines">' + c.lines.map(l => '<div class="ch-l"><span class="ch-sa">' + esc(l[0]) + '</span><span class="ch-zh">' + esc(l[1]) + '</span></div>').join('') + '</div>' +
      (opts.add === false ? '' : '<div class="ch-act">' + (c.when === 'any'
        ? '<button class="btn" type="button" data-chant="' + c.id + '" data-mod="open">＋ 加到開課</button><button class="btn" type="button" data-chant="' + c.id + '" data-mod="rest">＋ 加到收尾</button>'
        : '<button class="btn" type="button" data-chant="' + c.id + '">＋ 加入我的序列</button>') + '</div>') + '</details>';
  }
  const chantText = c => c.zh + '｜' + c.sk + '\n' + c.lines.map(l => l[0]).join('\n');

  /* ---------- Ashtanga sequences ---------- */
  let ashSel = 'mps';
  function seqStats(steps) {
    const sec = steps.reduce((a, s) => a + stepDur(s) + (s.bt ? 0 : 3), 0);
    return { n: steps.length, uniq: new Set(steps.map(s => s.id)).size, sec };
  }
  function renderAsh() {
    $('#seqSwitch').innerHTML = Object.keys(SEQUENCES).map(k => {
      const q = SEQUENCES[k];
      return '<button class="seq-btn" type="button" data-seq="' + k + '" aria-pressed="' + (k === ashSel) + '"><span class="code">' + q.code + '</span><strong>' + q.name + '</strong><span class="sk">' + q.sk + '</span></button>';
    }).join('');
    const seq = SEQUENCES[ashSel];
    const st = seqStats(flattenSeq(seq));
    let n = 0;
    const secs = seq.sections.map(sec => {
      const rows = sec.items.map(it => {
        n++;
        const p = POSE[it.id];
        const label = esc(p.zh) + (it.v ? ' ' + esc(it.v) : '') + (it.sd ? '（' + it.sd + '）' : '');
        const right = [];
        if (it.cnt) right.push('<span class="mono">' + esc(it.cnt) + '</span>');
        if (it.bt) right.push('<span class="pill ' + (it.bt === '吸' ? 'in' : 'ex') + '">' + it.bt + '</span>' + (it.br > 1 ? ' <span>' + it.br + ' 息</span>' : ''));
        else right.push('<span>' + (it.br != null ? it.br : p.br) + ' 次呼吸' + (it.side ? '・左右' : '') + (it.reps ? ' ×' + it.reps : '') + '</span>');
        if (it.vc) right.push('<span class="pill">Vinyasa ' + it.vc + '</span>');
        const row = '<button class="step" type="button" data-open="' + it.id + '"><span class="n">' + n + '</span><span class="mini' + (it.sd === '左' ? ' mir' : '') + '">' + fig(it.id, 'mini') + '</span>' +
          '<span class="nm"><strong>' + label + '</strong><span class="sk">' + esc(p.sk) + '</span></span><span class="rt">' + right.join('') + '</span></button>';
        return SUN_STEPS[it.id] ? '<div class="sun-block">' + row + sunStrip(it.id) + '</div>' : row;
      }).join('');
      return '<div class="sec-title"><h3>' + sec.title + '</h3>' + (sec.group ? '<span>重複 ' + sec.reps + ' 輪</span>' : '<span>' + sec.items.length + ' 項</span>') + '</div><div class="steps">' + rows + '</div>';
    }).join('');
    $('#seqView').innerHTML =
      '<div class="seq-head"><div><h2 style="font-size:24px">' + seq.name + '</h2><p>' + seq.blurb + '</p>' +
      '<div class="seq-stats"><span>步驟 <b>' + st.n + '</b></span><span>不同體式 <b>' + st.uniq + '</b></span><span>預估時間 <b>' + fmtMin(st.sec) + '</b>（每息 ' + breathSec() + ' 秒）</span></div></div>' +
      '<div class="seq-actions"><button class="btn" type="button" id="ashCopy">複製到我的序列</button></div></div>' +
      '<div class="ash-chant">' + chantHTML(CHANT['ashtanga-open'], { add: false }) + '</div>' +
      secs + '<div class="ash-chant">' + chantHTML(CHANT['ashtanga-close'], { add: false }) + '</div>' +
      (seq.note ? '<p class="note">' + seq.note + '</p>' : '') +
      '<p class="note">每個體式停留 5 次呼吸，結束體式停留 10 次呼吸。點任一列可查看解剖圖。</p>';
  }
  $('#seqSwitch').addEventListener('click', e => { const b = e.target.closest('[data-seq]'); if (b) { ashSel = b.dataset.seq; renderAsh(); } });
  $('#seqView').addEventListener('click', e => {
    const seq = SEQUENCES[ashSel];
    if (e.target.closest('#ashCopy')) {
      const items = flattenSeq(seq).map(s => {
        const note = [s.v, s.sd && s.sd + '側', s.cnt, s.bt && s.bt + '氣'].filter(Boolean).join(' ');
        const o = { id: s.id, br: s.br, mod: modForSection(s.sec || '') }; if (note) o.note = note; if (s.bt) o.bt = s.bt; return o;
      });
      items.unshift({ id: 'sukhasana', br: 4, mod: 'open', note: '阿斯坦加開課頌 Vande Gurūṇāṁ' });
      items.push({ id: 'sukhasana', br: 4, mod: 'rest', note: '阿斯坦加閉課頌 Maṅgala Mantra' });
      createSeq(seq.code + ' ' + seq.name + '（副本）', items);
      cur().memo = chantText(CHANT['ashtanga-open']) + '\n\n' + chantText(CHANT['ashtanga-close']); save();
      location.hash = '#builder';
      toast('已複製成「' + cur().name + '」，可以自由修改');
    }
  });

  /* ---------- breath & chant tab ---------- */
  const brFilt = { tag: '' };
  function renderBreath() {
    $('#chantList').innerHTML = CHANTS.map(c => chantHTML(c)).join('');
    $('#brTags').innerHTML = '<button class="chip" type="button" data-btag="" aria-pressed="true">全部</button>' +
      Object.keys(BREATH_TAGS).map(k => '<button class="chip" type="button" data-btag="' + k + '" aria-pressed="false">' + BREATH_TAGS[k] + '</button>').join('') +
      '<span class="br-div" aria-hidden="true"></span>' +
      ['open', 'close'].map(k => '<button class="chip" type="button" data-btag="w:' + k + '" aria-pressed="false">適合' + BREATH_WHEN[k] + '</button>').join('');
    $('#brList').innerHTML = PRANAYAMA.map(p =>
      '<article class="brc" data-tags="' + p.tags.join(' ') + '" data-when="' + p.when + '">' +
      '<header><div><h3>' + esc(p.zh) + '</h3><div class="sk">' + esc(p.sk) + '</div></div>' +
      '<div class="brc-tags">' + p.tags.map(t => '<span class="pill">' + BREATH_TAGS[t] + '</span>').join('') + '</div></header>' +
      '<div class="brc-rh"><b>節奏</b>' + esc(p.rhythm) + '<span class="brc-when">建議時機：' + BREATH_WHEN[p.when] + '・約 ' + p.min + ' 分鐘</span></div>' +
      '<h4>做法</h4><ol>' + p.how.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
      '<h4>益處</h4><ul class="ben">' + p.ben.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>' +
      '<div class="caution">' + esc(p.cau) + '</div>' +
      '<div class="ch-act"><button class="btn" type="button" data-pran="' + p.id + '">＋ 加入我的序列</button></div></article>').join('');
    applyBrFilter();
  }
  function applyBrFilter() {
    let n = 0;
    document.querySelectorAll('#brList .brc').forEach(c => {
      const f = brFilt.tag;
      const ok = !f || (f.indexOf('w:') === 0 ? (c.dataset.when === f.slice(2) || c.dataset.when === 'any') : c.dataset.tags.split(' ').includes(f));
      c.hidden = !ok; if (ok) n++;
    });
    $('#brEmpty').hidden = n > 0;
  }
  $('#brTags').addEventListener('click', e => {
    const b = e.target.closest('[data-btag]'); if (!b) return;
    brFilt.tag = b.dataset.btag;
    document.querySelectorAll('#brTags .chip').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    applyBrFilter();
  });
  $('#v-breath').addEventListener('click', e => {
    const c = e.target.closest('[data-chant]');
    if (c) { const ch = CHANT[c.dataset.chant]; addToSeq('sukhasana', c.dataset.mod || (ch.when === 'open' ? 'open' : 'rest'), { br: 4, note: ch.zh + '・' + ch.sk }); return; }
    const p = e.target.closest('[data-pran]');
    if (p) { const pr = PRANAYAMA.find(x => x.id === p.dataset.pran); addToSeq('sukhasana', pr.when === 'close' ? 'rest' : 'open', { br: pr.br, note: (pr.zh + '・' + pr.rhythm).slice(0, 60) }); }
  });

  /* ---------- builder ---------- */
  function createSeq(name, items) {
    const id = 's' + Date.now().toString(36);
    store.list.push({ id, name, items: items || [], peaks: [] });
    store.cur = id; save();
  }
  function touched() { const q = cur(); if (q.example) q.example = false; if (q._tmp) delete q._tmp; save(); }
  function insertAt(items, mod) {
    const mi = MOD[mod].i;
    let at = -1;
    items.forEach((it, i) => { if (it.mod === mod) at = i; });
    if (at < 0) items.forEach((it, i) => { if (MOD[it.mod] && MOD[it.mod].i < mi) at = i; });
    if (at < 0) { const j = items.findIndex(it => MOD[it.mod] && MOD[it.mod].i > mi); return j < 0 ? items.length : j; }
    return at + 1;
  }
  function addToSeq(id, mod, extra) {
    const q = cur();
    const m = mod || (store.target !== 'auto' ? store.target : modOf(id));
    const br = MOD[m].br && POSE[id].br < MOD[m].br && POSE[id].cat !== 'sun' ? MOD[m].br : POSE[id].br;
    const at = insertAt(q.items, m);
    q.items.splice(at, 0, Object.assign({ id, br, mod: m }, extra || {}));
    touched();
    $('#tabCount').textContent = q.items.length;
    if (lastTab === 'builder' && detail.hidden) { renderMine(); const r = $('#myList').querySelector('.my[data-i="' + at + '"]'); if (r) { r.classList.add('flash'); } }
    toast('已把「' + (extra && extra.note ? extra.note.split('・')[0] : POSE[id].zh) + '」加入「' + MOD[m].zh + '」');
  }
  let libDone = false;
  function renderLib() {
    if (!libDone) {
      $('#lcat').innerHTML = '<option value="">全部類別</option>' + Object.keys(CATS).map(k => '<option value="' + k + '">' + CATS[k] + '</option>').join('');
      $('#libList').innerHTML = POSES.map(p =>
        '<div class="lib-row" data-cat="' + p.cat + '" data-q="' + esc((p.zh + ' ' + p.sk + ' ' + p.en).toLowerCase()) + '"><span class="mini">' + fig(p.id, 'mini') + '</span>' +
        '<button class="nm" type="button" data-open="' + p.id + '"><strong>' + esc(p.zh) + '</strong><span class="sk">' + esc(p.sk) + '</span></button>' +
        '<button class="add" type="button" data-add="' + p.id + '" aria-label="加入' + esc(p.zh) + '">＋</button></div>').join('');
      libDone = true;
    }
    const q = $('#lq').value.trim().toLowerCase(), c = $('#lcat').value;
    document.querySelectorAll('#libList .lib-row').forEach(r => { r.hidden = !((!c || r.dataset.cat === c) && (!q || r.dataset.q.includes(q))); });
  }
  $('#lq').addEventListener('input', renderLib);
  $('#lcat').addEventListener('change', renderLib);

  function renderBuilder() {
    renderLib();
    const opt = q => '<option value="' + esc(q.id) + '"' + (q.id === store.cur ? ' selected' : '') + '>' + esc(q.name) + '（' + q.items.length + '）</option>';
    const mine = store.list.filter(q => !q.example), ex = store.list.filter(q => q.example);
    $('#seqPick').innerHTML = '<optgroup label="我的序列">' + mine.map(opt).join('') + '</optgroup>' +
      (ex.length ? '<optgroup label="公開範例（已載入）">' + ex.map(opt).join('') + '</optgroup>' : '');
    renderExamples();
    $('#seqName').value = cur().name;
    resetDel();
    renderTpl();
    updHistBtns();
    renderModBar();
    renderMine();
  }
  /* module target chips + suggestions */
  function renderModBar() {
    $('#modBar').innerHTML = '<span class="mb-label">加入到</span>' +
      '<button class="chip" type="button" data-target="auto" aria-pressed="' + (store.target === 'auto') + '">自動分類</button>' +
      MODULES.map(m => '<button class="chip" type="button" data-target="' + m.k + '" aria-pressed="' + (store.target === m.k) + '">' + m.zh + '</button>').join('');
    const m = MOD[store.target];
    $('#modPanel').hidden = !m;
    if (m) $('#modPanel').innerHTML = '<div class="mp-head"><strong>' + m.zh + '</strong><ul>' + m.tips.map(t => '<li>' + esc(t) + '</li>').join('') + (['open', 'rest'].includes(m.k) ? '<li><a href="#breath">到「呼吸・唱誦」分頁挑呼吸法與唱誦 →</a></li>' : '') + '</ul></div>' +
      '<div class="mp-sugg">' + m.sugg.filter(id => POSE[id]).map(id => '<button class="sg" type="button" data-add="' + id + '" title="加入' + esc(POSE[id].zh) + '"><span class="mini">' + fig(id, 'mini') + '</span><span>' + esc(POSE[id].zh) + '</span><i>＋</i></button>').join('') + '</div>';
  }
  $('#modBar').addEventListener('click', e => {
    const b = e.target.closest('[data-target]'); if (!b) return;
    store.target = b.dataset.target; save(); renderModBar();
  });
  const collapsed = new Set();
  function runs(items) {
    const out = [];
    items.forEach((it, i) => { const last = out[out.length - 1]; if (last && last.mod === it.mod) last.idx.push(i); else out.push({ mod: it.mod, idx: [i] }); });
    return out;
  }
  function renderMine() {
    const q = cur();
    $('#exampleFlag').hidden = !q.example;
    $('#memo').hidden = !q.memo;
    if (q.memo) $('#memo').innerHTML = '<summary>課堂筆記・呼吸法與梵唱</summary><div class="memo-text">' + esc(q.memo) + '</div>';
    $('#tabCount').textContent = q.items.length;
    const opt = $('#seqPick').querySelector('option[value="' + CSS.escape(q.id) + '"]');
    if (opt) opt.textContent = q.name + '（' + q.items.length + '）';
    const row = (it, i) => {
      const p = POSE[it.id];
      const isPeak = (q.peaks || []).includes(it.id);
      return '<div class="my' + (isPeak ? ' peak' : '') + '" draggable="true" data-i="' + i + '"><span class="n" title="拖曳排序">' + (i + 1) + '</span>' +
        '<button class="mini" type="button" data-open="' + it.id + '" style="all:unset;cursor:pointer;background:var(--plate);border-radius:6px" aria-label="查看' + esc(p.zh) + '">' + fig(it.id, 'mini') + '</button>' +
        '<div class="nm"><strong>' + (isPeak ? '<span class="pk">巔峰</span>' : '') + esc(p.zh) + '</strong><span>' + esc(it.note ? it.note : p.sk) + '</span></div>' +
        '<div class="ctrl"><span class="brs"><button type="button" data-br="-1" data-i="' + i + '" aria-label="減少呼吸數">−</button><span>' + (Number(it.br) || 0) + ' 息</span><button type="button" data-br="1" data-i="' + i + '" aria-label="增加呼吸數">＋</button></span>' +
        '<span class="brs"><button type="button" data-rp="-1" data-i="' + i + '" aria-label="減少重複次數">−</button><span>×' + (Number(it.reps) || 1) + '</span><button type="button" data-rp="1" data-i="' + i + '" aria-label="增加重複次數">＋</button></span>' +
        '<button class="ib" type="button" data-mv="-1" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="上移">↑</button>' +
        '<button class="ib" type="button" data-mv="1" data-i="' + i + '"' + (i === q.items.length - 1 ? ' disabled' : '') + ' aria-label="下移">↓</button>' +
        '<button class="ib" type="button" data-rm="' + i + '" aria-label="移除">✕</button></div></div>';
    };
    $('#myList').innerHTML = q.items.length ? runs(q.items).map(r => {
      const m = MOD[r.mod] || MOD.stand, key = r.mod + '@' + r.idx[0], closed = collapsed.has(key);
      const sec = r.idx.reduce((s, i) => s + itemDur(q.items[i]), 0);
      return '<div class="mod-sec"><div class="mod-h"><button class="mod-t" type="button" data-collapse="' + key + '" aria-expanded="' + !closed + '"><span class="caret">' + (closed ? '▸' : '▾') + '</span>' + m.zh + '</button>' +
        '<span class="mod-meta">' + r.idx.length + ' 個・' + fmtMin(sec).replace('約 ', '') + '</span><button class="btn ghost sm" type="button" data-target-here="' + r.mod + '">＋ 在這段加入</button></div>' +
        (closed ? '' : '<div class="mod-items">' + r.idx.map(i => row(q.items[i], i)).join('') + '</div>') + '</div>';
    }).join('') : '<p class="empty">還沒有體式。先選上方的模組，再從體式庫或建議體式按「＋」加入；也可以設定巔峰體式，一鍵排出整堂課。</p>';
    renderPeak(q);
    renderAnalysis(q.items, q.peaks || []);
  }
  $('#myList').addEventListener('click', e => {
    const q = cur();
    const c = e.target.closest('[data-collapse]');
    if (c) { const k = c.dataset.collapse; if (collapsed.has(k)) collapsed.delete(k); else collapsed.add(k); renderMine(); return; }
    const th = e.target.closest('[data-target-here]');
    if (th) { store.target = th.dataset.targetHere; save(); renderModBar(); $('#modBar').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); toast('接下來加入的體式會放在「' + MOD[store.target].zh + '」'); return; }
    const b = e.target.closest('[data-br],[data-mv],[data-rm],[data-rp]'); if (!b) return;
    if (b.dataset.rm != null) q.items.splice(+b.dataset.rm, 1);
    else if (b.dataset.br != null) { const it = q.items[+b.dataset.i]; it.br = Math.max(1, Math.min(60, it.br + +b.dataset.br)); delete it.bt; }
    else if (b.dataset.rp != null) { const it = q.items[+b.dataset.i]; it.reps = Math.max(1, Math.min(10, (it.reps || 1) + +b.dataset.rp)); if (it.reps === 1) delete it.reps; }
    else {
      const i = +b.dataset.i, j = i + +b.dataset.mv;
      if (j >= 0 && j < q.items.length) {
        if (q.items[j].mod !== q.items[i].mod) q.items[i].mod = q.items[j].mod; /* cross into the neighbouring section */
        else { const t = q.items[i]; q.items[i] = q.items[j]; q.items[j] = t; }
      }
    }
    touched(); renderMine();
    if (b.dataset.mv != null) { const nb = $('#myList').querySelector('[data-mv="' + b.dataset.mv + '"][data-i="' + (+b.dataset.i + +b.dataset.mv) + '"]') || $('#myList').querySelector('[data-mv="' + b.dataset.mv + '"][data-i="' + b.dataset.i + '"]'); if (nb && !nb.disabled) nb.focus(); }
  });
  /* drag & drop */
  let dragI = -1;
  const ml = $('#myList');
  ml.addEventListener('dragstart', e => { const r = e.target.closest('.my'); if (!r) return; dragI = +r.dataset.i; r.classList.add('dragging'); try { e.dataTransfer.setData('text/plain', String(dragI)); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* */ } });
  ml.addEventListener('dragover', e => { const r = e.target.closest('.my'); if (!r || dragI < 0) return; e.preventDefault(); ml.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over')); r.classList.add('drag-over'); });
  ml.addEventListener('drop', e => {
    const r = e.target.closest('.my'); if (!r || dragI < 0) return; e.preventDefault();
    const q = cur(), to = +r.dataset.i; const tmod = q.items[to].mod; const [it] = q.items.splice(dragI, 1); it.mod = tmod; q.items.splice(to, 0, it);
    dragI = -1; touched(); renderMine();
  });
  ml.addEventListener('dragend', () => { dragI = -1; ml.querySelectorAll('.dragging,.drag-over').forEach(x => x.classList.remove('dragging', 'drag-over')); });

  $('#seqPick').addEventListener('change', e => { store.cur = e.target.value; save(); renderBuilder(); });
  $('#seqName').addEventListener('input', e => { const q = cur(); q.name = e.target.value.trim() || '未命名序列'; touched(); const o = $('#seqPick').querySelector('option[value="' + CSS.escape(q.id) + '"]'); if (o) o.textContent = q.name + '（' + q.items.length + '）'; });
  $('#newSeq').addEventListener('click', () => { createSeq('我的序列 ' + (store.list.length + 1), []); renderBuilder(); $('#seqName').focus(); $('#seqName').select(); });
  $('#clearSeq').addEventListener('click', () => {
    const q = cur(); if (!q.items.length) return;
    const backup = q.items.slice(); q.items = []; touched(); renderMine();
    toastUndo('已清空「' + q.name + '」', () => { q.items = backup; save(); renderMine(); });
  });
  function toastUndo(msg, undo) {
    const t = $('#toast'); t.innerHTML = esc(msg) + ' <button type="button" style="all:unset;cursor:pointer;text-decoration:underline;margin-left:8px">復原</button>'; t.hidden = false;
    t.querySelector('button').onclick = () => { undo(); t.hidden = true; };
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
  }
  function renderExamples() {
    const box = $('#exList'); if (!box) return;
    box.innerHTML = PUBLIC_EXAMPLES.map(x => {
      const has = store.list.some(q => q.id === x.id);
      return '<li><span><strong>' + esc(x.name.replace(/^範例：/, '')) + '</strong>（' + x.items.length + ' 個體式）</span>' +
        '<button class="btn sm" type="button" data-ex="' + esc(x.id) + '">' + (has ? '切換過去' : '載入') + '</button></li>';
    }).join('');
    const q = cur();
    $('#emptyHint').hidden = !(q && !q.example && !q.items.length);
  }
  $('#exPanel').addEventListener('click', e => {
    const b = e.target.closest('[data-ex]'); if (!b) return;
    const x = PUBLIC_EXAMPLES.find(t => t.id === b.dataset.ex); if (!x) return;
    if (!store.list.some(q => q.id === x.id)) {
      store.list = store.list.filter(q => !(q._tmp && !q.items.length));
      const c = JSON.parse(JSON.stringify(x)); c.example = true; inferMods(c.items); if (!c.peaks) c.peaks = [];
      store.list.push(c); toast('已載入範例「' + x.name.replace(/^範例：/, '') + '」，修改後就會變成你自己的序列');
    }
    store.cur = x.id; save(); renderBuilder();
  });
  function renderTpl() {
    const w = $('#tplWrap'); if (!w) return;
    w.innerHTML = TEMPLATES[cur().id] ? '<button class="btn ghost" id="tplRestore" type="button">恢復成原始版本</button>' : '';
  }
  $('#tplWrap').addEventListener('click', e => {
    if (e.target.closest('#tplRestore')) {
      $('#tplWrap').innerHTML = '<span class="confirm">恢復「' + esc(cur().name) + '」？目前的修改會被取代<button class="btn primary" id="tplYes" type="button">恢復</button><button class="btn ghost" id="tplNo" type="button">取消</button></span>';
      $('#tplNo').focus();
    } else if (e.target.closest('#tplNo')) renderTpl();
    else if (e.target.closest('#tplYes')) {
      const q = cur(), T = JSON.parse(JSON.stringify(TEMPLATES[q.id]));
      q.items = T.items; q.peaks = T.peaks || []; if (T.memo) q.memo = T.memo;
      touched(); renderBuilder(); toast('已恢復成原始版本，可以按「上一步」反悔');
    }
  });
  $('#undoBtn').addEventListener('click', undo);
  $('#redoBtn').addEventListener('click', redo);
  function resetDel() { $('#delWrap').innerHTML = '<button class="btn ghost danger" id="delSeq" type="button">刪除</button>'; }
  $('#delWrap').addEventListener('click', e => {
    if (e.target.closest('#delSeq')) {
      $('#delWrap').innerHTML = '<span class="confirm">刪除「' + esc(cur().name) + '」？<button class="btn danger" id="delYes" type="button">刪除</button><button class="btn ghost" id="delNo" type="button">取消</button></span>';
      $('#delNo').focus();
    } else if (e.target.closest('#delNo')) resetDel();
    else if (e.target.closest('#delYes')) {
      const q = cur(); store.list = store.list.filter(x => x !== q);
      if (!store.list.length) createSeq('我的序列 1', []);
      store.cur = store.list[store.list.length - 1].id; save(); renderBuilder(); toast('已刪除「' + q.name + '」');
    }
  });
  $('#exportBtn').addEventListener('click', () => {
    const q = cur(); const txt = JSON.stringify({ name: q.name, memo: q.memo, peaks: q.peaks || [], items: q.items });
    const ta = $('#ioText'); ta.value = txt;
    const fallback = () => { ta.focus(); ta.select(); toast('已產生 JSON，請手動複製'); };
    try { navigator.clipboard.writeText(txt).then(() => toast('已複製序列 JSON'), fallback); } catch (er) { fallback(); }
  });
  $('#backupBtn').addEventListener('click', backupAll);
  $('#importFile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > LIMITS.importBytes) { toast('檔案太大（上限 2 MB），無法匯入'); e.target.value = ''; return; }
    const r = new FileReader();
    r.onload = () => { $('#ioText').value = String(r.result || ''); $('#importBtn').click(); e.target.value = ''; };
    r.readAsText(f);
  });
  $('#importBtn').addEventListener('click', () => {
    try {
      const raw = $('#ioText').value;
      if (raw.length > LIMITS.importBytes) { toast('檔案太大（上限 2 MB），無法匯入'); return; }
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') throw new Error('bad');
      if (Array.isArray(d.sequences)) { const n = mergeSeqs(d.sequences, '（匯入）'); toast(n ? '已匯入 ' + n + ' 份序列' : '這些序列都已經在了'); return; }
      const one = sanitizeSeq(Object.assign(Object.create(null), { name: d.name || '匯入的序列', items: d.items, peaks: d.peaks, memo: d.memo }), false);
      const items = one.items;
      if (!items.length) throw new Error('empty');
      createSeq(one.name, items);
      cur().peaks = one.peaks;
      if (one.memo) cur().memo = one.memo;
      save();
      renderBuilder(); toast('已匯入 ' + items.length + ' 個體式');
    } catch (er) { toast('無法匯入：請貼上從這裡匯出的 JSON'); }
  });

  /* ---------- peak poses ---------- */
  const PEAK_OPTS = POSES.filter(p => !['sun', 'rest'].includes(p.cat) && !PREP_SKIP.has(p.id));
  function renderPeak(q) {
    const peaks = q.peaks || [];
    const need = peakNeeds(peaks);
    const groups = { s: [], c: [], t: [] }; for (const k in need) groups[need[k]].push(k);
    const cands = prepCandidates(peaks);
    const inSeq = new Set(q.items.map(it => it.id));
    const byMod = {};
    cands.filter(c => !inSeq.has(c.id)).slice(0, 14).forEach(c => { (byMod[c.mod] = byMod[c.mod] || []).push(c); });
    $('#peakBox').innerHTML =
      '<div class="pk-head"><h3>巔峰體式</h3><span class="pk-sub">一堂課選 2–3 個希望學生完成的體式，其他動作都用來準備它們</span></div>' +
      '<div class="pk-row">' + peaks.map(id => '<span class="pk-chip"><span class="mini">' + fig(id, 'mini') + '</span><button type="button" class="pk-nm" data-open="' + id + '">' + esc(POSE[id].zh) + '</button><button type="button" class="ib" data-unpeak="' + id + '" aria-label="移除巔峰體式' + esc(POSE[id].zh) + '">✕</button></span>').join('') +
      (peaks.length < 3 ? '<select id="peakPick" class="field" aria-label="選擇巔峰體式"><option value="">＋ 選擇巔峰體式…</option>' +
        Object.keys(CATS).filter(c => !['sun', 'rest'].includes(c)).map(c => '<optgroup label="' + CATS[c] + '">' + PEAK_OPTS.filter(p => p.cat === c && !peaks.includes(p.id)).map(p => '<option value="' + p.id + '">' + esc(p.zh) + '</option>').join('') + '</optgroup>').join('') + '</select>' : '') + '</div>' +
      (peaks.length ? '<div class="pk-need"><div class="pk-lbl">需要準備的肌肉</div>' + ['s', 'c', 't'].filter(r => groups[r].length).map(r =>
        '<div class="mrow"><span><i class="sw ' + r + '"></i>' + ROLE_TXT[r] + '</span><div class="mchips">' + groups[r].map(k => '<span class="mchip ' + r + '">' + MUSCLES[k].zh + '</span>').join('') + '</div></div>').join('') + '</div>' +
        '<div class="pk-prep"><div class="pk-lbl">建議的準備動作（依模組，點「＋」加入對應模組）</div>' +
        (Object.keys(byMod).length ? MODULES.filter(m => byMod[m.k]).map(m => '<div class="pp-mod"><span class="pp-m">' + m.zh + '</span><div class="pp-list">' + byMod[m.k].map(c =>
          '<span class="pp"><button type="button" class="pp-nm" data-open="' + c.id + '" title="練到：' + esc(c.hits.map(k => MUSCLES[k].zh).join('、')) + '">' + esc(POSE[c.id].zh) + '</button><button type="button" class="pp-add" data-addmod="' + c.id + '|' + c.mod + '" aria-label="把' + esc(POSE[c.id].zh) + '加入' + m.zh + '">＋</button></span>').join('') + '</div></div>').join('')
          : '<p class="pk-sub" style="margin:4px 0 0">建議的準備動作都已經在序列裡了。</p>') + '</div>' +
        '<div class="pk-act"><button class="btn primary" type="button" id="draftBtn">依巔峰體式排出新序列</button><span class="pk-sub">會另存成新序列，不會改動目前這份</span></div>'
        : '');
  }
  $('#peakBox').addEventListener('change', e => {
    if (e.target.id !== 'peakPick' || !e.target.value) return;
    const q = cur(); q.peaks = (q.peaks || []).concat(e.target.value).slice(0, 3); touched(); renderMine();
    const p = $('#peakPick'); if (p) p.focus();
  });
  $('#peakBox').addEventListener('click', e => {
    const q = cur();
    const u = e.target.closest('[data-unpeak]');
    if (u) { q.peaks = q.peaks.filter(id => id !== u.dataset.unpeak); touched(); renderMine(); return; }
    const ad = e.target.closest('[data-addmod]');
    if (ad) { const [id, m] = ad.dataset.addmod.split('|'); addToSeq(id, m); return; }
    if (e.target.closest('#draftBtn')) {
      const peaks = q.peaks.slice();
      createSeq('巔峰：' + peaks.map(id => POSE[id].zh.replace(/（.*）/, '')).join('・'), draftForPeaks(peaks));
      cur().peaks = peaks; save(); renderBuilder();
      toast('已排出新序列，可以再自由調整');
    }
  });

  /* analysis */
  const INV_IDS = ['salamba-sarvangasana', 'sirsasana', 'sirsasana-b', 'pincha-mayurasana', 'mukta-hasta-sirsasana', 'baddha-hasta-sirsasana', 'halasana'];
  function renderAnalysis(items, peaks) {
    peaks = peaks || [];
    const w = [];
    const cat = i => POSE[items[i].id].cat;
    if (items.length) {
      if (!['sun', 'stand'].includes(cat(0)) && !['warm', 'open'].includes(items[0].mod)) w.push('建議以拜日式或站立體式開始，先讓身體暖起來。');
      items.forEach((it, i) => {
        if (cat(i) === 'back' && !['urdhva-mukha'].includes(it.id)) {
          const nx = items[i + 1];
          if (!nx) w.push('序列最後是後彎，建議接前彎、扭轉或休息來中和脊椎。');
          else if (!['back', 'fold', 'twist', 'rest', 'hip', 'inv'].includes(POSE[nx.id].cat) && nx.id !== 'vinyasa') w.push('第 ' + (i + 1) + ' 個「' + POSE[it.id].zh + '」是後彎，之後建議接前彎或扭轉來中和。');
        }
        if (cat(i) === 'arm' && !['chaturanga', 'vinyasa', 'nakrasana'].includes(it.id) && i < 3) w.push('「' + POSE[it.id].zh + '」放得很前面，手臂平衡建議在身體暖開之後再做。');
        if (INV_IDS.includes(it.id)) { const nx = items[i + 1]; if (nx && POSE[nx.id].cat === 'stand') w.push('第 ' + (i + 1) + ' 個「' + POSE[it.id].zh + '」之後直接站起來，建議先接嬰兒式或坐姿讓血壓回穩。'); }
      });
      const sv = items.findIndex(it => it.id === 'savasana');
      if (sv >= 0 && items.slice(sv + 1).some(it => !['sukhasana', 'padmasana', 'vajrasana', 'baddha-padmasana'].includes(it.id))) w.push('大休息建議放在序列最後。');
      const total = items.reduce((a, it) => a + it.br * breathSec() * (it.reps || 1), 0);
      if (sv < 0 && total > 600) w.push('超過 10 分鐘的練習，建議以大休息（Savasana）結束。');
      if (items.some(it => it.id === 'sirsasana') && !items.some(it => it.id === 'balasana')) w.push('頭倒立之後傳統上會接嬰兒式休息。');
      const lastBack = items.map(it => it.mod === 'back' || POSE[it.id].cat === 'back').lastIndexOf(true);
      if (lastBack >= 0 && lastBack < items.length - 1 && !items.slice(lastBack + 1).some(it => ['fold', 'twist'].includes(POSE[it.id].cat) || ['core', 'hip'].includes(it.mod))) w.push('後彎之後記得用前彎或扭轉復原。');
      for (const pid of peaks) {
        const at = items.findIndex(it => it.id === pid);
        if (at < 0) { w.push('巔峰體式「' + POSE[pid].zh + '」還沒有放進序列。'); continue; }
        const st = Object.keys(POSE[pid].roles).filter(k => POSE[pid].roles[k] === 's');
        const miss = st.filter(k => !items.slice(0, at).some(it => POSE[it.id].roles[k] === 's'));
        if (miss.length) w.push('「' + POSE[pid].zh + '」需要伸展的' + miss.map(k => MUSCLES[k].zh.replace(/（.*）/, '')).join('、') + '，在它之前還沒練到。');
        else if (at > 0) w.push('「' + POSE[pid].zh + '」需要伸展的肌肉，前面都已經準備到了。');
      }
    }
    const total = items.reduce((a, it) => a + itemDur(it), 0);
    const head = items.length ? '<li class="ok">共 ' + items.length + ' 個體式，' + fmtMin(total) + '（每息 ' + breathSec() + ' 秒）</li>' : '';
    $('#warns').innerHTML = head + ([...new Set(w)].slice(0, 8).map(x => '<li>' + esc(x) + '</li>').join('') || (items.length ? '<li class="ok">序列結構看起來很平衡。</li>' : '<li class="ok">加入體式後，這裡會提示編排上要注意的地方。</li>'));
    const load = {};
    for (const it of items) { const p = POSE[it.id]; for (const k in p.roles) { load[k] = load[k] || { s: 0, c: 0 }; load[k][p.roles[k] === 's' ? 's' : 'c'] += it.br * (it.reps || 1); } }
    const arr = Object.keys(load).map(k => ({ k, s: load[k].s, c: load[k].c, t: load[k].s + load[k].c })).sort((a, b) => b.t - a.t).slice(0, 8);
    const max = arr.length ? arr[0].t : 1;
    $('#bars').innerHTML = arr.length ? arr.map(a =>
      '<div class="bar"><span>' + MUSCLES[a.k].zh + '</span><span class="tr" title="伸展 ' + a.s + ' 息・收縮與穩定 ' + a.c + ' 息"><i class="s" style="width:' + (a.s / max * 100) + '%"></i><i class="c" style="width:' + (a.c / max * 100) + '%"></i></span><span class="v">' + a.t + '</span></div>').join('') +
      '<div class="legend" style="margin-top:4px"><span><i class="sw s"></i>伸展</span><span><i class="sw c"></i>收縮・穩定</span><span>數字＝呼吸數</span></div>'
      : '<p style="color:var(--muted);margin:0;font-size:13px">加入體式後會顯示各肌群的累計負荷。</p>';
  }

  /* ---------- boot ---------- */
  initHist();
  $('#tabCount').textContent = cur().items.length;
  route();
  initShare();
  initCloud();
})();
