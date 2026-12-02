#!/usr/bin/env python3
"""產生「加入主畫面」用的圖示（狗掌 logo，白色在品牌綠底上）。
只在 logo 改變時手動執行一次，結果 src/icon-*.png 直接提交；一般建置（build.sh）不會重新產生，
所以 Windows 與 GitHub Actions 的建置結果一樣。只用 Python 標準函式庫＋numpy（本機）。
用法：python tools/make_icons.py
"""
import os, struct, zlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BG, FG = (0x24, 0x58, 0x4f), (0xf6, 0xf7, 0xf3)

def bez(p0, p1, p2, p3, n=40):
    t = np.linspace(0, 1, n)[:, None]
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3

# 與頁尾 SVG 相同的肉墊路徑（24×24 座標）
P = lambda x, y: np.array([x, y], float)
segs = [(P(12, 12.6), P(9.1, 12.6), P(6.1, 15.6), P(6.1, 18.2)),
        (P(6.1, 18.2), P(6.1, 20.0), P(7.4, 21.0), P(9.0, 21.0)),
        (P(9.0, 21.0), P(10.2, 21.0), P(11.0, 20.3), P(12.0, 20.3)),
        (P(12.0, 20.3), P(13.0, 20.3), P(13.8, 21.0), P(15.0, 21.0)),
        (P(15.0, 21.0), P(16.6, 21.0), P(17.9, 20.0), P(17.9, 18.2)),
        (P(17.9, 18.2), P(17.9, 15.6), P(14.9, 12.6), P(12.0, 12.6))]
PAD = np.vstack([bez(*s) for s in segs])
TOES = [(4.9, 10.4, 1.75, 2.25, -24), (9, 5.6, 1.9, 2.45, -8), (15, 5.6, 1.9, 2.45, 8), (19.1, 10.4, 1.75, 2.25, 24)]

def inside_poly(x, y, poly):
    res = np.zeros(x.shape, bool)
    xs, ys = poly[:, 0], poly[:, 1]
    j = len(poly) - 1
    for i in range(len(poly)):
        cond = ((ys[i] > y) != (ys[j] > y)) & (x < (xs[j] - xs[i]) * (y - ys[i]) / (ys[j] - ys[i] + 1e-12) + xs[i])
        res ^= cond; j = i
    return res

def coverage(size, scale_frac, ss=4):
    # 圖示座標 → 24×24 logo 座標；logo 置中，佔 scale_frac 的寬度（Android maskable 安全區內）
    n = size * ss
    g = (np.arange(n) + 0.5) / ss
    X, Y = np.meshgrid(g, g)
    s = 24 / (size * scale_frac)
    lx = (X - size / 2) * s + 12
    ly = (Y - size / 2) * s + 12.8
    m = inside_poly(lx, ly, PAD)
    for cx, cy, rx, ry, deg in TOES:
        a = np.radians(-deg); dx, dy = lx - cx, ly - cy
        u = dx * np.cos(a) - dy * np.sin(a); v = dx * np.sin(a) + dy * np.cos(a)
        m |= (u / rx) ** 2 + (v / ry) ** 2 <= 1
    return m.reshape(size, ss, size, ss).mean(axis=(1, 3))

def png(path, size):
    c = coverage(size, 0.56)[..., None]
    img = (np.array(BG) * (1 - c) + np.array(FG) * c).round().astype(np.uint8)
    raw = b''.join(b'\x00' + img[y].tobytes() for y in range(size))
    chunk = lambda tag, data: struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    data = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
    open(path, 'wb').write(data)
    print(path, size, len(data), 'bytes')

for s in (180, 192, 512):
    png(os.path.join(ROOT, 'src', f'icon-{s}.png'), s)
