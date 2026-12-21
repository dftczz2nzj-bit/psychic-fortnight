"""Textures de routes : jpg bruts (dossiers d'import) -> bandes redressées, détourées, palindromiques (assets/v2/roads/<clé>_<n>.webp)
Usage : python3 tools/v2/road_tex.py dossier [dossier ...]   (cherche ro_*.jpg ; hors ro_x_/ro_hx_)"""
import cv2, numpy as np, glob, os, re, sys, json
OUT = 'assets/v2/roads'; W = 96
os.makedirs(OUT, exist_ok=True)
man = json.load(open(f'{OUT}/manifest.json')) if os.path.exists(f'{OUT}/manifest.json') else {}
for d in sys.argv[1:]:
    for f in sorted(glob.glob(f'{d}/ro_*.jpg') + glob.glob(f'{d}/ro_*.png')):
        b = os.path.basename(f)
        if b.startswith(('ro_x_', 'ro_hx_')): continue
        m = re.match(r'(ro_[a-z]+_?[a-z0-9]*)_(\d+)\.\w+$', b)
        key, n = m.group(1), int(m.group(2))
        im = cv2.imread(f); h, w = im.shape[:2]
        cs = np.concatenate([im[:12].reshape(-1, 3), im[-12:].reshape(-1, 3), im[:, :12].reshape(-1, 3), im[:, -12:].reshape(-1, 3)]).astype(np.float32)
        bg = np.median(cs, axis=0)
        dist = np.linalg.norm(im.astype(np.float32) - bg, axis=2)
        mk = (dist > 34).astype(np.uint8)
        mk = cv2.morphologyEx(mk, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8)); mk = cv2.morphologyEx(mk, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        col = mk.mean(axis=0); cc = np.where(col > 0.7)[0]
        x0, x1 = (cc.min(), cc.max()) if len(cc) > 20 else (w // 4, 3 * w // 4)
        c = (x0 + x1) // 2; half = min((x1 - x0) // 2, int(w * 0.3)); x0, x1 = c - half, c + half
        t = im[:, x0:x1]; tm = (mk[:, x0:x1] * 255).astype(np.uint8)
        s = W / (x1 - x0)
        t = cv2.resize(t, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); tm = cv2.resize(tm, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        rgba = np.dstack([t, tm])
        pal = np.concatenate([rgba, rgba[::-1]], axis=0)      # A + miroir(A) : se raccorde à lui-même sans couture
        cv2.imwrite(f'{OUT}/{key}_{n}.webp', pal, [cv2.IMWRITE_WEBP_QUALITY, 85])
        man.setdefault(key, [])
        if n not in man[key]: man[key].append(n)
        man[key].sort()
json.dump(man, open(f'{OUT}/manifest.json', 'w'), separators=(',', ':'))
print({k: len(v) for k, v in man.items()})
