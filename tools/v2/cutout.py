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
    near = (d < float(os.environ.get('TOL', '26'))).astype(np.uint8)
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
