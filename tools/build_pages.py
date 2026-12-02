#!/usr/bin/env python3
"""GitHub Pages 版建置（docs/）：
- 程式抽成外部 app.js，CSP 只允許 'self'
- supabase-js 用本地檔案＋SRI（只有設定了 Supabase 才載入）
- 不使用 Google Fonts，改用系統字型
- 加入 Content-Security-Policy、Referrer-Policy
- 建置前掃描機密：只要出現 Secret Key、service_role、私鑰、GitHub token 就停止
"""
import base64, hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DOCS = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'docs')
JS_ORDER = ['figure', 'data', 'seq', 'breath', 'modules', 'config', 'sync', 'app']
VENDOR = 'supabase-2.118.0.js'

def read(p): return open(p, encoding='utf-8').read()

def fail(msg):
    print('BUILD BLOCKED: ' + msg, file=sys.stderr); sys.exit(1)

# ---------- 1. 機密掃描 ----------
SECRET_PATTERNS = [
    (r'sb_secret_[A-Za-z0-9_-]{8,}', 'Supabase Secret Key'),
    (r'-----BEGIN [A-Z ]*PRIVATE KEY-----', '私鑰'),
    (r'gh[pousr]_[A-Za-z0-9]{30,}', 'GitHub token'),
    (r'github_pat_[A-Za-z0-9_]{30,}', 'GitHub fine-grained token'),
    (r'AKIA[0-9A-Z]{16}', 'AWS access key'),
]
for name in os.listdir(SRC):
    if name.endswith('.png'): continue          # 圖示是二進位檔（由 tools/make_icons.py 產生，不含文字欄位）
    text = read(os.path.join(SRC, name))
    for pat, label in SECRET_PATTERNS:
        if re.search(pat, text): fail(f'src/{name} 含有疑似 {label}')

config = read(os.path.join(SRC, 'config.js'))
def const(name):
    m = re.search(r"const %s = '([^']*)';" % name, config)
    return m.group(1) if m else ''
url, key, site = const('SUPABASE_URL'), const('SUPABASE_ANON_KEY'), const('SITE_URL')
if key:
    if key.startswith('sb_publishable_'): pass
    elif key.startswith('eyJ'):
        try:
            payload = json.loads(base64.urlsafe_b64decode(key.split('.')[1] + '=='))
        except Exception: fail('SUPABASE_ANON_KEY 不是有效的 JWT')
        if payload.get('role') != 'anon': fail('SUPABASE_ANON_KEY 不是 anon 角色（疑似 service_role），禁止放進前端')
    else: fail('SUPABASE_ANON_KEY 必須是 Publishable Key（sb_publishable_…）或 anon key')
if url and not re.fullmatch(r'https://[a-z0-9]{20}\.supabase\.co', url): fail('SUPABASE_URL 格式不正確')

# ---------- 2. 產生 docs/ ----------
os.makedirs(os.path.join(DOCS, 'vendor'), exist_ok=True)
app_js = '\n'.join(read(os.path.join(SRC, n + '.js')) for n in JS_ORDER)
def write_lf(path, text):
    """一律寫成 LF，Windows 與 GitHub Actions（Linux）建置結果逐位元相同"""
    with open(path, 'w', encoding='utf-8', newline='\n') as f: f.write(text)

write_lf(os.path.join(DOCS, 'app.js'), app_js)

shell = read(os.path.join(SRC, 'shell.html'))
shell = re.sub(r'<link rel="(preconnect|stylesheet)" href="https://fonts\.(googleapis|gstatic)\.com[^>]*>\n?', '', shell)
shell = shell.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
assert 'fonts.googleapis' not in shell

scripts = ''
connect = ["'self'"]
if url and key:
    vend = open(os.path.join(ROOT, 'vendor', VENDOR), 'rb').read()
    sri = 'sha384-' + base64.b64encode(hashlib.sha384(vend).digest()).decode()
    shutil.copyfile(os.path.join(ROOT, 'vendor', VENDOR), os.path.join(DOCS, 'vendor', VENDOR))
    shutil.copyfile(os.path.join(ROOT, 'vendor', 'supabase-js-LICENSE.txt'), os.path.join(DOCS, 'vendor', 'supabase-js-LICENSE.txt'))
    scripts += f'<script src="vendor/{VENDOR}" integrity="{sri}" crossorigin="anonymous"></script>\n'
    host = url.split('//')[1]
    connect += [f'https://{host}', f'wss://{host}']
scripts += '<script src="app.js"></script>\n'

csp = '; '.join([
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src " + ' '.join(connect),
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
])
head = ('<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        f'<meta http-equiv="Content-Security-Policy" content="{csp}">'
        '<meta name="referrer" content="no-referrer">'
        '<meta name="description" content="Bindu Yoga・一點瑜伽｜瑜伽體式解剖圖譜：免費的體式解剖、序列編排與呼吸法學習工具，序列只存在你的裝置。A little practice, a lifetime of change.">'
        '<meta name="theme-color" content="#e9ece7">'
        '<link rel="manifest" href="manifest.webmanifest">'
        '<link rel="apple-touch-icon" href="icon-180.png">'
        '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>'
        '</head><body>')
html = head + shell + scripts + '</body></html>'
write_lf(os.path.join(DOCS, 'index.html'), html)
shutil.copyfile(os.path.join(SRC, 'privacy.html'), os.path.join(DOCS, 'privacy.html'))
# 加入主畫面用的 manifest 與圖示（圖示由 tools/make_icons.py 產生後提交，建置時只複製）
for n in ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']:
    shutil.copyfile(os.path.join(SRC, n), os.path.join(DOCS, n))

# 分享用 QR code 圖片（下載用 PNG；畫面上的 QR 是 tools/stamp.py 寫進頁面的 SVG）
# 只用 Python 標準函式庫產生，不使用第三方 QR API；網址固定是 SITE_URL
import struct, zlib
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import qr
def qr_png(url, scale=12, quiet=4):
    for v in range(1, 7):
        try: G = qr.encode(url, v, 'M')[0]; break
        except AssertionError: continue
    # 1-bit 調色盤 PNG（0＝白、1＝墨色），資料用「未壓縮」的 deflate 區塊：
    # 不依賴 zlib 的壓縮實作，Windows 和 GitHub Actions（Linux）產生的檔案逐位元相同
    n = (len(G) + 2 * quiet) * scale
    rows = bytearray()
    for y in range(n):
        r, bits = y // scale - quiet, 0
        row = bytearray(b'\x00')                       # filter type 0
        for x in range(n):
            c = x // scale - quiet
            bits = (bits << 1) | (1 if 0 <= r < len(G) and 0 <= c < len(G) and G[r][c] else 0)
            if x % 8 == 7: row.append(bits); bits = 0
        if n % 8: row.append(bits << (8 - n % 8))
        rows += row
    raw = bytes(rows)
    z = bytearray(b'\x78\x01')                         # zlib header（無壓縮）
    for i in range(0, len(raw), 65535):
        block = raw[i:i + 65535]
        z += bytes([1 if i + 65535 >= len(raw) else 0]) + struct.pack('<HH', len(block), 0xffff ^ len(block)) + block
    z += struct.pack('>I', zlib.adler32(raw) & 0xffffffff)
    chunk = lambda tag, data: struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 1, 3, 0, 0, 0))
            + chunk(b'PLTE', bytes([0xff, 0xff, 0xff, 0x1b, 0x24, 0x22]))
            + chunk(b'IDAT', bytes(z)) + chunk(b'IEND', b''))
if not site: fail('src/config.js 缺少 SITE_URL')
with open(os.path.join(DOCS, 'qr.png'), 'wb') as f: f.write(qr_png(site))
open(os.path.join(DOCS, '.nojekyll'), 'w').close()

# ---------- 3. Service Worker（版本＝內容雜湊，網站更新時舊快取會被清掉） ----------
h = hashlib.sha1()
for n in ['index.html', 'app.js', 'privacy.html', 'qr.png', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']: h.update(open(os.path.join(DOCS, n), 'rb').read())
sw = read(os.path.join(SRC, 'sw.js')).replace('__BUILD__', h.hexdigest()[:12])
write_lf(os.path.join(DOCS, 'sw.js'), sw)

# ---------- 4. 部署前最後檢查 ----------
for n in ['index.html', 'app.js', 'privacy.html', 'sw.js']:
    t = read(os.path.join(DOCS, n))
    for pat, label in SECRET_PATTERNS + [(r'service_role', 'service_role 字樣')]:
        if label == 'service_role 字樣' and n == 'app.js': continue   # 程式註解提醒不要放 service_role
        if re.search(pat, t): fail(f'docs/{n} 含有 {label}')
# 品牌網站只能出現 binduyoga.github.io；其他任何 *.github.io（例如個人網址）都擋下
for n in ['index.html', 'app.js', 'privacy.html', 'sw.js']:
    t = read(os.path.join(DOCS, n))
    for m in re.finditer(r'[A-Za-z0-9-]+\.github\.io', t):
        if m.group(0).lower() not in ('binduyoga.github.io', 'binduyoga-chikitsa.github.io'): fail(f'docs/{n} 含有非品牌網址')
# 本機專用的私人內容防護：../_internal/private-markers.txt（不在任何 repo 裡）列出不可公開的字串，
# 在本機建置時檢查 src/、docs/、根目錄的建置結果；GitHub Actions 上沒有這個檔案就略過。
MARKERS = os.path.join(os.path.dirname(ROOT), '_internal', 'private-markers.txt')
if os.path.exists(MARKERS):
    marks = [l.strip() for l in open(MARKERS, encoding='utf-8') if l.strip() and not l.startswith('#')]
    for d in [SRC, DOCS, ROOT]:
        for n in os.listdir(d):
            fp = os.path.join(d, n)
            if not os.path.isfile(fp) or n.endswith(('.png', '.woff2')): continue
            t2 = open(fp, encoding='utf-8', errors='ignore').read()
            if any(m in t2 for m in marks): fail(f'{os.path.relpath(fp, ROOT)} 含有私人內容（private-markers.txt）')
print('docs/ built:', 'supabase on' if url and key else 'local-only', '| CSP connect-src:', ' '.join(connect))
