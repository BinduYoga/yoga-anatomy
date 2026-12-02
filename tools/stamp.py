#!/usr/bin/env python3
"""建置第一步：把「正式網址的 QR code」和「版本資訊」寫進 src/shell.html。
- 網址只來自 src/config.js 的 SITE_URL（固定的正式品牌網址），不使用目前頁面的網址，
  所以 QR code 不會帶到任何登入資訊、網址參數或使用者資料。
- QR code 在本機計算（tools/qr.py），不使用任何第三方 QR API 或 CDN。
- 版本資訊來自 VERSION 檔（例如「1.1 2026.12.02」），手動更新，建置結果因此可重現。
- 可以重複執行：內容不變時不會改寫檔案。
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import qr

def fail(msg):
    print('BUILD BLOCKED: ' + msg, file=sys.stderr); sys.exit(1)

def site_url():
    cfg = open(os.path.join(ROOT, 'src', 'config.js'), encoding='utf-8').read()
    m = re.search(r"const SITE_URL = '(https://[^']+)';", cfg)
    if not m: fail('src/config.js 找不到 SITE_URL')
    return m.group(1)

def version():
    raw = open(os.path.join(ROOT, 'VERSION'), encoding='utf-8').read().split()
    if len(raw) != 2 or not re.fullmatch(r'\d+(\.\d+){1,2}', raw[0]) or not re.fullmatch(r'\d{4}\.\d{2}\.\d{2}', raw[1]):
        fail('VERSION 格式應為「1.1 2026.12.02」')
    return raw[0], raw[1]

def qr_matrix(url):
    for v in range(1, 7):
        try: return qr.encode(url, v, 'M')[0]
        except AssertionError: continue
    fail('網址太長，QR code 無法產生')

def main():
    url = site_url()
    ver, date = version()
    G = qr_matrix(url)
    box = len(G) + 2
    path = qr.to_svg_path(G)
    p = os.path.join(ROOT, 'src', 'shell.html')
    old = open(p, encoding='utf-8', newline='').read()
    t, n1 = re.subn(r'<svg viewBox="0 0 \d+ \d+" class="qr"([^>]*)><rect width="\d+" height="\d+" fill="#fff"/><path d="[^"]*"',
                    lambda m: f'<svg viewBox="0 0 {box} {box}" class="qr"{m.group(1)}><rect width="{box}" height="{box}" fill="#fff"/><path d="{path}"', old)
    t, n2 = re.subn(r'(id="shareUrl">)[^<]*(<)', lambda m: m.group(1) + url.split('//')[1].rstrip('/') + m.group(2), t)
    t, n3 = re.subn(r'(id="appVersion">)[^<]*(<)', lambda m: m.group(1) + ver + m.group(2), t)
    t, n4 = re.subn(r'(id="appDate">)[^<]*(<)', lambda m: m.group(1) + date + m.group(2), t)
    if (n1, n2, n3, n4) != (1, 1, 1, 1): fail(f'src/shell.html 找不到 QR／網址／版本欄位 {(n1, n2, n3, n4)}')
    if t != old:
        open(p, 'w', encoding='utf-8', newline='').write(t)
    print(f'stamp: {url} | version {ver} {date} | QR {len(G)}x{len(G)}')

if __name__ == '__main__':
    main()
