#!/usr/bin/env python3
"""產生「加入主畫面」用的圖示：和梵文測驗（Yoga Chikitsa）同一張插畫、同樣姿勢，
只把背景、太陽圓和星星換成體式解剖圖譜的綠色系，兩站圖示風格一致、又能一眼分辨。

只在圖示需要更新時手動執行一次（本機需要 Pillow、numpy、scipy），結果 src/icon-*.png 直接提交；
一般建置（build.sh）只複製，不重新產生，所以 GitHub Actions 上的建置結果一樣。
用法：python tools/make_icons.py ../yoga-chikitsa/icon-512.png
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'yoga-chikitsa', 'icon-512.png')
img = np.asarray(Image.open(src).convert('RGB')).astype(np.float64)
H, W, _ = img.shape

# 原圖（暖米色系）
BG_EDGE, BG_MID = np.array([238, 223, 201.]), np.array([247, 237, 222.])   # 角落 → 太陽外圈最亮的光暈
SUN = np.array([243, 218, 183.])
GOLD = np.array([194, 138, 58.])
# 新配色（體式解剖圖譜：--bg #e9ece7、--surface #f6f7f3、--accent-soft #d6e4df、--accent #24584f）
NBG_EDGE, NBG_MID = np.array([226, 233, 228.]), np.array([244, 247, 242.])
NSUN = np.array([206, 226, 218.])
NGOLD = np.array([36, 88, 79.])

def near(c, tol):
    return np.linalg.norm(img - c, axis=2) < tol

def project(p, a, b):
    """p 在 a→b 線段上的位置 t（0..1）與離線段的距離"""
    ab = b - a; t = np.clip(((p - a) * ab).sum(-1) / max((ab * ab).sum(), 1e-9), 0, 1)
    d = np.linalg.norm(p - (a + t[..., None] * ab), axis=-1)
    return t, d

# 1. 背景：從四個角落連通、顏色落在米色漸層上的像素
t_bg, d_bg = project(img, BG_EDGE, BG_MID)
lab, _ = ndi.label(d_bg < 6)
corner_ids = {lab[0, 0], lab[0, -1], lab[-1, 0], lab[-1, -1]} - {0}
bg = np.isin(lab, list(corner_ids))
# 被手臂和身體圍起來的小塊背景（顏色同樣在米色漸層上）也一起換色
sz = ndi.sum(np.ones_like(lab), lab, range(1, lab.max() + 1))
bg |= np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 40])
# 2. 太陽圓：和太陽色相近的區塊
lab2, n2 = ndi.label(near(SUN, 7))
sizes = ndi.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))
sun = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s >= 40])   # 太陽圓本體＋被手臂圍住的小塊
# 3. 星星：金色、而且貼著背景的小區塊（耳環在臉旁，不會被換色）
labg, ng = ndi.label(near(GOLD, 40))
touch = ndi.binary_dilation(bg, iterations=3)
gold = np.zeros_like(bg)
for i in range(1, ng + 1):
    m = labg == i
    if (m & touch).any() and m.sum() < 4000: gold |= m

newbg = NBG_EDGE + t_bg[..., None] * (NBG_MID - NBG_EDGE)
oldbg = BG_EDGE + t_bg[..., None] * (BG_MID - BG_EDGE)
out = img.copy()
out[bg] = newbg[bg]
out[sun] = NSUN
out[gold] = NGOLD

# 4. 邊緣反鋸齒：區塊外圍 2px，依「原底色 ↔ 鄰近最深色」的比例換成新底色
def soften(region, old_fill, new_fill):
    ring = ndi.binary_dilation(region, iterations=2) & ~bg & ~sun & ~gold
    ys, xs = np.nonzero(ring)
    for y, x in zip(ys, xs):
        win = img[max(0, y - 2):y + 3, max(0, x - 2):x + 3].reshape(-1, 3)
        o = win[np.argmin(win.sum(-1))]
        t, d = project(img[y, x][None], o, old_fill(y, x))
        if d[0] < 12 and t[0] > 0.02:
            out[y, x] = o + t[0] * (new_fill(y, x) - o)

soften(bg, lambda y, x: oldbg[y, x], lambda y, x: newbg[y, x])
soften(sun, lambda y, x: SUN, lambda y, x: NSUN)
soften(gold, lambda y, x: GOLD, lambda y, x: NGOLD)

big = Image.fromarray(np.clip(out.round(), 0, 255).astype(np.uint8), 'RGB')
for s in (512, 192, 180):
    im = big if s == 512 else big.resize((s, s), Image.LANCZOS)
    p = os.path.join(ROOT, 'src', f'icon-{s}.png')
    im.save(p, 'PNG', optimize=True)          # 不寫入任何文字欄位或 EXIF
    print(p, s, os.path.getsize(p), 'bytes')
print('recolored px: bg', int(bg.sum()), 'sun', int(sun.sum()), 'sparkles', int(gold.sum()))
