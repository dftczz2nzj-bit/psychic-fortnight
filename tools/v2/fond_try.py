"""Essai de suppression automatique des fonds (rembg) -> assets/v2/fond_test/ + tools/revue/fond.json"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
from rembg import new_session, remove
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
names = open('/tmp/fond_names.txt').read().split()
D = {x['n']: x for x in json.load(open('tools/revue/data.json'))}
os.makedirs('assets/v2/fond_test', exist_ok=True)
S = new_session('isnet-general-use'); out = []
for n in names:
    it = D.get(n)
    if not it: print('absent', n); continue
    im = Image.open(it['p']).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    m = remove(bg.convert('RGB'), session=S, only_mask=True)
    a = np.array(m).astype(np.uint8)
    a = (a > 128).astype(np.uint8)
    nlab, lab, st, _ = cv2.connectedComponentsWithStats(a, connectivity=8)
    if nlab > 1:
        keep = np.zeros_like(a)
        big = st[1:, 4].max()
        for i in range(1, nlab):
            if st[i, 4] >= 0.08 * big: keep[lab == i] = 1
        a = keep
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    a = cv2.erode(a, np.ones((3, 3), np.uint8))
    soft = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.2)
    arr = np.array(im); arr[..., 3] = (np.minimum(arr[..., 3] / 255.0, soft) * 255).astype(np.uint8)
    p = f'assets/v2/fond_test/{n}.webp'
    Image.fromarray(arr).save(p, 'WEBP', quality=90, method=4)
    keepfrac = (arr[..., 3] > 128).mean() / max(1e-6, (np.array(im)[..., 3] > 128).mean())
    out.append(dict(n=n, p=p, o=it['p'], l=it['l'], g='★ Essai : fonds retirés', t=it['t'], f=[], i=dict(keep=round(float(keepfrac), 2))))
json.dump(out, open('tools/revue/fond.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out))
