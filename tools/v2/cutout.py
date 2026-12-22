"""Détoure les sprites de décor : fond clair connecté aux bords -> transparent."""
import sys, glob, os
import numpy as np, cv2
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for f in sorted(glob.glob(os.path.join(src, "*.jpg"))):
    a = np.array(Image.open(f).convert("RGB"))
    b = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(b, 0)
    d = np.sqrt(((a.astype(float) - bg) ** 2).sum(2))
    # fond chroma (vert ou magenta) : détection automatique
    # liseré clair autour d'un fond chroma (le générateur laisse parfois une marge crème) : on prend la couleur d'un anneau intérieur
    isch = lambda c: (c[1] > c[0] + 40 and c[1] > c[2] + 40) or (c[0] > c[1] + 40 and c[2] > c[1] + 40)
    if not isch(bg):
        H0, W0 = a.shape[:2]; i0 = max(3, int(min(H0, W0) * 0.05))
        ring = np.concatenate([a[i0:i0 + 4, i0:-i0].reshape(-1, 3), a[-i0 - 4:-i0, i0:-i0].reshape(-1, 3), a[i0:-i0, i0:i0 + 4].reshape(-1, 3), a[i0:-i0, -i0 - 4:-i0].reshape(-1, 3)])
        bg2 = np.median(ring, 0)
        if isch(bg2):
            bg1 = bg; bg = bg2
            d = np.minimum(np.sqrt(((a.astype(float) - bg2) ** 2).sum(2)), np.sqrt(((a.astype(float) - bg1) ** 2).sum(2)))
    chroma = 'g' if (bg[1] > bg[0] + 40 and bg[1] > bg[2] + 40) else 'm' if (bg[0] > bg[1] + 40 and bg[2] > bg[1] + 40) else None
    def keyf(x):
        x = x.astype(float)
        return x[..., 1] - np.maximum(x[..., 0], x[..., 2]) if chroma == 'g' else np.minimum(x[..., 0], x[..., 2]) - x[..., 1]
    near = (d < (float(os.environ.get('CTOL', '80')) if chroma else float(os.environ.get('TOL', '26')))).astype(np.uint8)
    near = cv2.morphologyEx(near, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    n, lab = cv2.connectedComponents(near, connectivity=4)
    edge = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    bgm = np.isin(lab, list(edge)).astype(np.uint8)
    if os.environ.get('HOLES'):   # trous intérieurs : uniquement du fond quasi pur (strict), pas les blancs du dessin
        strict = (d < float(os.environ.get('HTOL', '10'))).astype(np.uint8)
        strict = cv2.morphologyEx(strict, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n3, l3, st3, _ = cv2.connectedComponentsWithStats(strict, connectivity=4)
        for i in range(1, n3):
            if st3[i, 4] >= int(os.environ['HOLES']): bgm[l3 == i] = 1
    if chroma:
        os.environ['PEEL'] = '0'
        kbb = float(keyf(bg[None, None])[0, 0])
        inner = ((keyf(a) >= 0.5 * kbb) & (d < 1.15 * float(os.environ.get('CTOL', '80')))).astype(np.uint8)   # fond chroma enfermé (entre les pattes, les branches…)
        inner = cv2.morphologyEx(inner, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
        bgm = bgm | inner
    # 1) petits interstices de fond pur coincés entre traits (cordages...) près de la silhouette
    gap = float(os.environ.get('GAP', '6')); band = float(os.environ.get('GAPBAND', '40'))
    if gap > 0:
        pure = ((d < float(os.environ.get('HTOL', '14'))) & (bgm == 0)).astype(np.uint8)
        dt = cv2.distanceTransform(pure, cv2.DIST_L2, 3)
        dout = cv2.distanceTransform((bgm == 0).astype(np.uint8), cv2.DIST_L2, 3)   # distance au fond extérieur
        n4, l4 = cv2.connectedComponents(pure, connectivity=4)
        mx = np.zeros(n4); np.maximum.at(mx, l4.ravel(), dt.ravel())
        mn = np.full(n4, 1e9); np.minimum.at(mn, l4.ravel(), dout.ravel())
        for i in range(1, n4):
            if mx[i] <= gap and mn[i] <= band: bgm[l4 == i] = 1
    # 2) pelure : on retire, couche par couche, les pixels clairs collés au bord (liseré blanc)
    light = (d < float(os.environ.get('TOL', '26')) * float(os.environ.get('PEELK', '2.2')))
    for _ in range(int(os.environ.get('PEEL', '3'))):
        ring = cv2.dilate(bgm, np.ones((3, 3), np.uint8)) & (1 - bgm)
        bgm = bgm | (ring.astype(bool) & light).astype(np.uint8)
    if chroma:   # clé chromatique douce sur la lisière + retrait de la dominante de couleur (despill)
        kb = float(keyf(bg[None, None])[0, 0]); k0 = 22.0
        band = (cv2.dilate(bgm, np.ones((11, 11), np.uint8)) & (1 - bgm)).astype(bool)
        k = keyf(a)
        alpha = (1 - bgm).astype(np.float32)
        soft = np.clip(1 - (k - k0) / max(1.0, kb - k0), 0, 1).astype(np.float32)
        alpha[band] = soft[band]
        af = a.astype(float)
        if chroma == 'g':
            lim = np.maximum(af[..., 0], af[..., 2]) + 4; af[..., 1] = np.where(band, np.minimum(af[..., 1], lim), af[..., 1])
        else:
            lim = af[..., 1] + 4; af[..., 0] = np.where(band, np.minimum(af[..., 0], lim), af[..., 0]); af[..., 2] = np.where(band, np.minimum(af[..., 2], lim), af[..., 2])
        a = np.clip(af, 0, 255).astype(np.uint8)
        alpha = cv2.GaussianBlur(alpha, (0, 0), 0.6)
    else:
        bgm = cv2.dilate(bgm, np.ones((3, 3), np.uint8))          # mange le liseré clair
        alpha = (1 - bgm).astype(np.float32)
        alpha = cv2.GaussianBlur(alpha, (0, 0), 0.9)
    # ombres portées claires isolées : on retire les petits îlots
    n2, l2, st, _ = cv2.connectedComponentsWithStats((alpha > 0.5).astype(np.uint8), connectivity=8)
    keep = np.zeros(n2, bool)
    big = st[1:, 4].max() if n2 > 1 else 0
    for i in range(1, n2):
        if st[i, 4] >= max(60, big * 0.004): keep[i] = True
    alpha *= keep[l2]
    ys, xs = np.where(alpha > 0.05)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([a, (alpha * 255).astype(np.uint8)])[y0:y1, x0:x1]
    im = Image.fromarray(rgba, "RGBA")
    s = int(os.environ.get("MAXPX", "256")) / max(im.size)
    if s < 1: im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    im.save(os.path.join(dst, os.path.basename(f)[:-4] + ".png"))
print("ok")
