/* ===== Service Worker：讓網站可以完全離線重新開啟 =====
   - 網頁本身：先連網取得最新版（5 秒內沒回應或離線就用快取），所以網站更新後下次開啟就是新版。
   - 每個 HTML 頁面各自存在自己的快取位置（首頁存在 index.html、隱私權政策存在 privacy.html），
     打開隱私權政策不會蓋掉首頁的離線版本。不認得的路徑不寫入快取；離線時才退回首頁。
   - 只快取「成功、同源、類型符合」的回應（404、錯誤頁、轉址後的頁面都不會被當成正常頁面存起來）。
   - 本地的 supabase-js（vendor/）、app.js、隱私權頁、分享用的 qr.png 也是同一個網站的檔案，一樣先連網；
     安裝時就先快取（supabase-js 除外），第一次開啟後即可完全離線使用，包括 QR code 下載。
     安裝時略過瀏覽器的 HTTP 快取，確保同一版快取裡的 HTML 和 JS 是同一個版本。
   - Supabase、GitHub API、Google 登入：一律不快取。
   - 更新時只刪除本網站自己的舊快取（名稱以 yoga-anatomy- 開頭）。
   - 序列資料存在 localStorage／Supabase，和這裡的快取無關，清除或更新快取都不影響資料。 */
const VERSION = '0e742959f572';
const CACHE = 'yoga-anatomy-' + VERSION;
const SHELL = './index.html';
const PAGES = { '': SHELL, 'index.html': SHELL, 'privacy.html': './privacy.html' };
/* 儲存協定世代：和 src/app.js 的 APP_GEN 相同（建置時檢查）。分頁詢問時回報，讓舊分頁知道有新版本 */
const APP_GEN = 4;
const PRECACHE = [SHELL, './privacy.html', './app.js', './qr.png', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    for (const u of PRECACHE) {
      const res = await fetch(new Request(u, { cache: 'reload' }));
      if (!cacheable(res, u)) throw new Error('precache failed: ' + u);   /* 任何一個檔案不正常就不安裝新版，繼續用舊版 */
      await c.put(u, res);
    }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('yoga-anatomy-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const NEVER = /(^|\.)supabase\.(co|in)$|^accounts\.google\.com$|^oauth2\.googleapis\.com$/;
const scopePath = () => new URL(self.registration.scope).pathname;
/* 回應是否可以放進快取：成功、同源、沒有被轉址，而且內容類型和網址相符 */
function cacheable(res, url) {
  if (!res || !res.ok || res.type !== 'basic' || res.redirected) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const path = new URL(url, self.location.href).pathname;
  if (/\.html$|\/$/.test(path)) return ct.includes('text/html');
  if (/\.js$/.test(path)) return ct.includes('javascript');
  if (/\.png$/.test(path)) return ct.startsWith('image/');
  return !ct.includes('text/html');                            /* 其他檔案：至少不能是錯誤頁 HTML */
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (NEVER.test(url.hostname)) return;
  if (req.mode === 'navigate') {
    if (url.origin !== self.location.origin) return;
    const sp = scopePath();
    const rel = url.pathname.startsWith(sp) ? url.pathname.slice(sp.length) : null;
    const key = rel !== null && Object.prototype.hasOwnProperty.call(PAGES, rel) ? PAGES[rel] : null;
    e.respondWith(key ? networkFirst(req, key) : networkOnlyPage(req));
    return;
  }
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req, null));
  /* 第三方資源一律不經過快取（網站本身已不使用第三方 JS／字型） */
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
async function networkFirst(req, key) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(req), timeout(5000)]);
    if (cacheable(res, key || req.url)) await cache.put(key || req, res.clone());
    return res;
  } catch (err) {
    const hit = key ? await cache.match(key) : await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}
/* 不認得的頁面：只連網、不寫入快取；離線時才顯示首頁 */
async function networkOnlyPage(req) {
  try { return await Promise.race([fetch(req), timeout(5000)]); }
  catch (err) {
    const shell = await caches.match(SHELL, { cacheName: CACHE });
    if (shell) return shell;
    throw err;
  }
}

/* ===== 分頁版本詢問（避免新舊版本同時寫入序列資料） =====
   分頁送 {type:'who'}：SW 對同網站的其他首頁分頁送 ping，1.2 起的分頁會回 pong（含世代），舊版分頁不會回。
   1.2 秒後把結果回給詢問的分頁。只傳版本數字，不傳任何序列資料。 */
const pending = new Map();
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'pong' && pending.has(d.nonce) && e.source) { pending.get(d.nonce).set(e.source.id, +d.gen || 0); return; }
  if (d.type === 'who' && e.source) e.waitUntil(who(e.source, d));
});
async function who(asker, d) {
  const sp = scopePath();
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const tabs = all.filter(c => {
    if (c.id === asker.id) return false;
    const u = new URL(c.url);
    if (u.origin !== self.location.origin || !u.pathname.startsWith(sp)) return false;
    const rel = u.pathname.slice(sp.length);
    return rel === '' || rel === 'index.html';                   /* 只有首頁會讀寫序列；隱私權頁不算 */
  });
  const nonce = Math.random().toString(36).slice(2);
  const got = new Map(); pending.set(nonce, got);
  tabs.forEach(c => { try { c.postMessage({ type: 'ping', nonce, gen: +d.gen || 0 }); } catch (err) { /* */ } });
  await new Promise(r => setTimeout(r, 1200));
  pending.delete(nonce);
  asker.postMessage({ type: 'who-result', id: d.id, swGen: APP_GEN, tabs: tabs.map(c => ({ gen: got.has(c.id) ? got.get(c.id) : 0 })) });
}
