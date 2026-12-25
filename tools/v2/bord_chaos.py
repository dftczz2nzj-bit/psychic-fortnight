"""Découpe automatique des bords droits : coupe irrégulière ("chaotique") + fine ligne noire sur le nouveau bord.
Usage : (--isoles=N : supprime les îlots de pixels de moins de N pixels, 0 = non) python3 tools/v2/bord_chaos.py [--apply] [--chaos=0..1 (0 = droit, 1 = très édenté)] [--trait=1.0 (épaisseur px)] [noms...]   (sans --apply : écrit /tmp/bords_test/ + planche avant/après).
Les originaux sont gardés dans assets/v2/_orig_bords/ avant écriture."""
import os, sys, json, shutil
import numpy as np, cv2
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
D = 'assets/v2/decor'; APPLY = '--apply' in sys.argv
opt = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv[1:] if a.startswith('--') and '=' in a}
CHAOS = opt.get('--chaos', 0.5); ISO = opt.get('--isoles', 12); TRAIT = opt.get('--trait', 1.0)
names = [a for a in sys.argv[1:] if not a.startswith('--')]
if not names: names = [x['n'] for x in json.load(open('tools/revue/data.json')) if 'bord' in x['f'] and x['p'].startswith(D)]
def noise1d(n, rng, amp, oct=(1, 2, 4, 9, 20)):
    x = np.zeros(n)
    for k, o in enumerate(oct):
        pts = rng.uniform(-1, 1, o + 2); x += np.interp(np.linspace(0, o, n), np.arange(o + 2), pts) * amp / (1.7 ** k)
    return x
def process(im, seed):
    a = np.asarray(im.convert('RGBA')).copy(); h, w = a.shape[:2]; al = a[..., 3]
    rng = np.random.default_rng(seed); S = min(h, w)
    sides = {'b': (al[-2:] > 40).mean() > 0.12, 't': (al[:2] > 40).mean() > 0.12, 'l': (al[:, :2] > 40).mean() > 0.12, 'r': (al[:, -2:] > 40).mean() > 0.12}
    if not any(sides.values()): return None
    cut = np.ones((h, w), np.float32)           # 1 = garder
    yy, xx = np.mgrid[0:h, 0:w]
    base = 0.03 * S; amp = (0.012 + 0.04 * CHAOS) * S
    def tooth(n):  # dents : encoches franches, plus nombreuses et profondes quand le chaos monte
        hf = noise1d(n, rng, 1.0, (18, 40, 85)); return np.where(hf > 0.35 - 0.5 * CHAOS, 1.0, 0.0) * CHAOS * 0.05 * S * np.abs(rng.uniform(0.4, 1.0, n))
    if sides['b']: line = h - base - np.abs(noise1d(w, rng, amp)) - tooth(w) ; cut *= (yy < line[None, :]).astype(np.float32)
    if sides['t']: line = base + np.abs(noise1d(w, rng, amp)) + tooth(w); cut *= (yy > line[None, :]).astype(np.float32)
    if sides['l']: line = base + np.abs(noise1d(h, rng, amp)) + tooth(h); cut *= (xx > line[:, None]).astype(np.float32)
    if sides['r']: line = w - base - np.abs(noise1d(h, rng, amp)) - tooth(h); cut *= (xx < line[:, None]).astype(np.float32)
    # bord légèrement déchiré
    cut = cv2.GaussianBlur(cut, (0, 0), max(0.8, S * 0.002))
    new = (al.astype(np.float32) * (cut > 0.5)).astype(np.uint8)
    # ligne noire fine seulement là où la découpe a mordu dans le sujet
    bit = (cut > 0.5).astype(np.uint8); edge = cv2.morphologyEx(bit, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0
    k = 1 if TRAIT >= 1.5 else 0; band = cv2.dilate(edge.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0 if k else edge
    line_mask = band & (new > 0) & (al > 40)
    # adoucit puis colore
    lm = np.clip(cv2.GaussianBlur(line_mask.astype(np.float32), (0, 0), 0.6 * min(TRAIT, 1.0) + 0.2) * 1.6, 0, 1)
    col = np.array([28, 22, 16], np.float32)
    if ISO > 0:   # supprime les pixels isolés (petits îlots détachés du sujet)
        nl, lab, st, _ = cv2.connectedComponentsWithStats((new > 40).astype(np.uint8), connectivity=8)
        big = np.zeros(nl, bool); big[1:] = st[1:, cv2.CC_STAT_AREA] >= ISO; keep = big[lab]
        new = np.where(keep, new, 0).astype(np.uint8); line_mask &= keep
    out = a.astype(np.float32); out[..., :3] = out[..., :3] * (1 - lm[..., None]) + col * lm[..., None]
    out[..., 3] = np.maximum(new, (lm * 255 * (new > 0)).astype(np.uint8)); out[..., 3] = np.where((cut > 0.5) & (new > 0), np.maximum(out[..., 3], 0), 0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
if not APPLY: os.makedirs('/tmp/bords_test', exist_ok=True)
else: os.makedirs('assets/v2/_orig_bords', exist_ok=True)
done = 0; sheet = []
for i, n in enumerate(names):
    p = f'{D}/{n}.webp'
    if not os.path.exists(p): continue
    bk0 = f'assets/v2/_orig_bords/{n}.webp'; im = Image.open(bk0 if os.path.exists(bk0) else p); r = process(im, i + 1)   # repart toujours de l'original sauvegardé
    if r is None: continue
    done += 1
    if APPLY:
        bk = f'assets/v2/_orig_bords/{n}.webp'
        if not os.path.exists(bk): shutil.copy(p, bk)
        r.save(p, 'WEBP', quality=88, method=4)
    elif len(sheet) < 8: sheet.append((im, r))
print('traités', done)
if sheet:
    T = 220; c = Image.new('RGB', (T * 4, T * 4), (217, 202, 160))
    for k, (a, b) in enumerate(sheet):
        for j, x in enumerate((a, b)):
            t = x.convert('RGBA'); t.thumbnail((T - 6, T - 6)); c.paste(t, ((k % 2) * 2 * T + j * T + 3, (k // 2) * T + 3), t)
    c.save('/tmp/bords_test.png')
