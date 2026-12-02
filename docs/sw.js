/* ===== Service Worker：讓網站可以完全離線重新開啟 =====
   - 網頁本身：先連網取得最新版（5 秒內沒回應或離線就用快取），所以網站更新後下次開啟就是新版。
   - 本地的 supabase-js（vendor/）、app.js、隱私權頁、分享用的 qr.png 也是同一個網站的檔案，一樣先連網；
     安裝時就先快取（supabase-js 除外），第一次開啟後即可完全離線使用，包括 QR code 下載。
   - Supabase、GitHub API、Google 登入：一律不快取。
   - 序列資料存在 localStorage／Supabase，和這裡的快取無關，清除或更新快取都不影響資料。 */
const VERSION = 'cfdc80228587';
const CACHE = 'yoga-anatomy-' + VERSION;
const SHELL = './index.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', SHELL, './app.js', './privacy.html', './qr.png', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('yoga-anatomy-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const NEVER = /(^|\.)supabase\.(co|in)$|^accounts\.google\.com$|^oauth2\.googleapis\.com$/;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (NEVER.test(url.hostname)) return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, SHELL)); return; }
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req, null));
  /* 第三方資源一律不經過快取（網站本身已不使用第三方 JS／字型） */
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
async function networkFirst(req, fallbackKey) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(req), timeout(5000)]);
    if (res && res.ok && res.type === 'basic') cache.put(fallbackKey || req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(fallbackKey || req, { ignoreSearch: true }) || (fallbackKey ? null : await cache.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    if (fallbackKey) { const shell = await cache.match(SHELL); if (shell) return shell; }
    throw err;
  }
}
