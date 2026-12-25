"""Analyse tous les sprites et écrit tools/revue/data.json (drapeaux auto : fond carré, mer dessinée)."""
import json, re, os, colorsys
import numpy as np
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
cat = json.load(open('tools/sprites.json')); have = json.load(open('tools/sprites_have.json'))
K = {e[0]: e for e in cat}
def split(n):
    m = re.match(r'^(.*)_(\d+)$', n)
    return (m.group(1), int(m.group(2))) if m and m.group(1) in K else (n, 1)
items = []
for name, path in sorted(have.items()):
    if not os.path.exists(path): continue
    key, v = split(name)
    e = K.get(key)
    if not e: continue
    tab = e[4]
    im = Image.open(path).convert('RGBA'); w, h = im.size
    sc = 128 / max(w, h); im2 = im.resize((max(1, int(w * sc)), max(1, int(h * sc))))
    a = np.asarray(im2); al = a[..., 3] > 128; rgb = a[..., :3].astype(float) / 255
    H, W = al.shape; tot = al.sum() + 1
    flags = []; info = {}
    ys, xs = np.where(al)
    if len(xs):
        bw, bh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        fill = tot / (bw * bh); cover = (bw * bh) / (W * H)
        b = max(2, int(0.04 * min(W, H))); ring = np.ones_like(al); ring[b:-b, b:-b] = False
        ringop = (al & ring).sum() / max(1, ring.sum())
        info.update(fill=round(float(fill), 2), ring=round(float(ringop), 2), cover=round(float(cover), 2))
        if tab != 'portraits' and ((ringop > 0.55) or (fill > 0.93 and cover > 0.8)): flags.append('carré')
        al2 = np.asarray(im)[..., 3] > 40
        eb = float(max(al2[-1].mean(), al2[-2].mean())); es = float(max(al2[0].mean(), al2[:, 0].mean(), al2[:, -1].mean()))
        info.update(edgeB=round(eb, 2), edgeS=round(es, 2))
        if tab != 'portraits' and max(eb, es) > 0.2: flags.append('bord')
        r, g, bl = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / (mx + 1e-6)
        blue = al & (bl > r + 0.06) & (bl >= g - 0.04) & (sat > 0.12) & (mx > 0.3)
        bf = blue.sum() / tot
        # bleu proche des bords = eau dessinée autour du sujet
        band = np.zeros_like(al); b2 = max(3, int(0.15 * min(W, H))); band[:] = True; band[b2:-b2, b2:-b2] = False
        bb = (blue & band).sum() / max(1, (al & band).sum())
        info.update(blue=round(float(bf), 2), blueEdge=round(float(bb), 2))
        if tab != 'portraits' and bf > 0.25 and fill > 0.66 and (ringop > 0.1 or bb > 0.4): flags.append('mer')
        if 'carré' not in flags and tab != 'portraits' and ringop > 0.3: flags.append('limite')
    items.append(dict(n=name, p=path, k=key, l=e[1], g=e[2], t=tab, f=flags, i=info))
json.dump(items, open('tools/revue/data.json', 'w'), ensure_ascii=False, separators=(',', ':'))
import collections
print(len(items), collections.Counter(f for it in items for f in it['f']))
print(collections.Counter(it['t'] for it in items if it['f']))
