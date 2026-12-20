"""Détoure les portraits (sources assets/v2/portraits_src) et pose un fond uni par civilisation.
python3 tools/v2/frame_portraits.py [--test]  -> assets/v2/portraits/<key>.webp"""
import os, sys, json, glob, re
import numpy as np, cv2
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); os.chdir(ROOT)
COL = {'eu': (28, 52, 98), 'ar': (22, 96, 70), 'pe': (24, 130, 150), 'hi': (206, 120, 36), 'sk': (46, 70, 140),
       'zh': (150, 30, 32), 'ja': (58, 66, 120), 'ko': (44, 128, 104), 'no': (150, 112, 60), 'bu': (110, 28, 52),
       'ma': (26, 120, 120), 'af': (148, 76, 44)}
HC = json.load(open('tools/v2/portrait_cult.json'))
def cult(stem):
    m = re.match(r'^p_([a-z]{2})_[gafm]{2}\d+_\d+$', stem)
    if m: return m.group(1)
    return HC.get(re.sub(r'_\d+$', '', stem), 'hi')
def process(f, out):
    stem = os.path.basename(f)[:-4]
    a = np.array(Image.open(f).convert('RGB')); h, w = a.shape[:2]
    ring = np.concatenate([a[:8].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(ring, 0)
    d = np.sqrt(((a.astype(float) - bg) ** 2).sum(2))
    near = (d < 34).astype(np.uint8)
    near = cv2.morphologyEx(near, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    n, lab = cv2.connectedComponents(near, connectivity=4)
    seeds = set(lab[0]) | set(lab[:, 0]) | set(lab[:, -1]); seeds.discard(0)   # pas le bord bas (vêtements)
    bgm = np.isin(lab, list(seeds)).astype(np.uint8)
    bgm = cv2.dilate(bgm, np.ones((3, 3), np.uint8))
    alpha = cv2.GaussianBlur((1 - bgm).astype(np.float32), (0, 0), 1.0)
    c = np.array(COL[cult(stem)], np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w * .75)) ** 2 + ((yy - h * .4) / (h * .75)) ** 2)
    bgimg = c[None, None] * (1.12 - 0.35 * np.clip(r, 0, 1))[..., None]
    res = a * alpha[..., None] + np.clip(bgimg, 0, 255) * (1 - alpha[..., None])
    Image.fromarray(res.astype(np.uint8)).save(out, 'WEBP', quality=88, method=4)
if __name__ == '__main__':
    files = sorted(glob.glob('assets/v2/portraits_src/*.jpg'))
    if '--test' in sys.argv:
        os.makedirs('/tmp/pt', exist_ok=True)
        pick = [f for f in files if any(s in f for s in ('akbar', 'p_gv_albuquerque', 'p_eu_gm01', 'p_zh_af03', 'p_ja_gf05', 'p_hi_am07', 'p_bu_gm02', 'p_ar_am03'))]
        for f in pick: process(f, '/tmp/pt/' + os.path.basename(f)[:-4] + '.png')
        print(len(pick))
    else:
        for f in files: process(f, 'assets/v2/portraits/' + os.path.basename(f)[:-4] + '.webp')
        print(len(files))
