"""Retire les taches blanches (restes de fond) : composantes quasi blanches, opaques, dans le sprite."""
import json, os, sys
import numpy as np, cv2
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
def clean(path, min_frac=0.0015, white=232, sat=0.11):
    im = Image.open(path).convert('RGBA'); a = np.array(im)
    rgb = a[..., :3].astype(np.float32); al = a[..., 3] > 128
    mx, mn = rgb.max(-1), rgb.min(-1)
    wh = al & (mn >= white) & ((mx - mn) / (mx + 1e-6) < sat)
    wh = cv2.morphologyEx(wh.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(wh, connectivity=8)
    tot = max(1, al.sum()); rm = np.zeros(wh.shape, np.uint8); k = 0
    for i in range(1, n):
        if st[i, 4] >= min_frac * tot: rm[lab == i] = 1; k += 1
    if not k: return None, 0, 0.0
    rm = cv2.dilate(rm, np.ones((5, 5), np.uint8))
    soft = cv2.GaussianBlur((1 - rm).astype(np.float32), (0, 0), 1.0)
    out = a.copy(); out[..., 3] = (np.minimum(a[..., 3] / 255.0, soft) * 255).astype(np.uint8)
    return Image.fromarray(out), k, float(rm.sum()) / tot
if __name__ == '__main__':
    st = json.load(open('/tmp/etat.json'))['st']
    D = {x['n']: x for x in json.load(open('tools/revue/data.json'))}
    names = [n for n, v in st.items() if v == 'fond' and n in D]
    os.makedirs('assets/v2/fond_blanc', exist_ok=True); out = []
    for n in names:
        im, k, frac = clean(D[n]['p'])
        if im is None: continue
        p = f'assets/v2/fond_blanc/{n}.webp'; im.save(p, 'WEBP', quality=90, method=4)
        out.append(dict(n=n, p=p, o=D[n]['p'], l=D[n]['l'], g='★ Taches blanches retirées', t=D[n]['t'], f=[], i=dict(keep=round(1 - frac, 2), blobs=k)))
    json.dump(out, open('tools/revue/fond_blanc.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(names), len(out))
