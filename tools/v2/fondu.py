"""Fondu des sprites coupés au carré : seulement le long des bords droits du bas, de gauche et de droite. Le haut, et les sprites sans bord droit, ne sont pas touchés. Une seule fois par dessin (tools/v2/fondu.json)."""
import json, os
import cv2, numpy as np
D = 'assets/v2/decor/'; LOG = 'tools/v2/fondu.json'; done = json.load(open(LOG)) if os.path.exists(LOG) else {}
rng = np.random.default_rng(5); n = 0
def straight(e, L, tol):   # part de la longueur du côté où le contour colle au bord
    return float((e <= tol).sum()) / max(1, L)
for f in sorted(os.listdir(D)):
    k = f[:-5]
    if not f.endswith('.webp') or k in done: continue
    im = cv2.imread(D + f, cv2.IMREAD_UNCHANGED)
    if im is None or im.ndim < 3 or im.shape[2] < 4: continue
    h, w = im.shape[:2]; a = im[:, :, 3].astype(np.float32); m = a > 60
    if min(h, w) < 40 or not m.any(): continue
    ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); bw, bh = x1 - x0 + 1, y1 - y0 + 1
    if m.sum() < 0.5 * bw * bh: continue                                              # pas un carré plein
    rows = m[y0:y1 + 1, x0:x1 + 1]; r = rows.any(1); c = rows.any(0)
    left = np.where(r, rows.argmax(1), 9999); right = np.where(r, rows[:, ::-1].argmax(1), 9999); bot = np.where(c, rows[::-1].argmax(0), 9999)
    S = [s for s, e, L, t in (('g', left, bh, 0.035 * bw), ('d', right, bh, 0.035 * bw), ('b', bot, bw, 0.035 * bh)) if straight(e, L, t) > (0.5 if s != 'b' else 0.55)]
    if not S: continue
    R = 0.10 * min(bw, bh); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); g = np.ones((h, w), np.float32)
    noise = cv2.resize(rng.random((max(4, h // 9), max(4, w // 9))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    for s in S:
        d = X - x0 if s == 'g' else x1 - X if s == 'd' else y1 - Y
        t = np.clip((d - noise * R * 0.7) / R, 0, 1); g *= t * t * (3 - 2 * t)
    im[:, :, 3] = np.clip(a * g, 0, 255).astype(np.uint8); cv2.imwrite(D + f, im, [cv2.IMWRITE_WEBP_QUALITY, 92]); done[k] = ''.join(S); n += 1
json.dump(done, open(LOG, 'w'), indent=0); print(n, 'dessins carrés fondus')
