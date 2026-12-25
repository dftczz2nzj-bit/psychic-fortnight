"""Rejoue les retouches de la revue (baguette contiguë 'c', couleur partout 'g', gomme 'b', restaurer 'r'; 'gr' = rayon de dilatation, 1 par défaut) -> assets/v2/retouche/<nom>.webp
Usage : python3 tools/v2/apply_edits.py etat.json   (même algorithme que l'éditeur JS de tools/revue/index.html)"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

M32 = 0xFFFFFFFF
def mulberry(seed):
    st = [seed & M32]
    def f():
        st[0] = (st[0] + 0x6D2B79F5) & M32; t = st[0]
        t = ((t ^ (t >> 15)) * (1 | t)) & M32
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & M32)) ^ t) & M32
        return ((t ^ (t >> 14)) & M32) / 4294967296.0
    return f
def noise1d(n, rng, amp, octs):
    out = np.zeros(n)
    for k, o in enumerate(octs):
        pts = np.array([rng() * 2 - 1 for _ in range(o + 2)]); out += np.interp(np.linspace(0, o, n), np.arange(o + 2), pts) * amp / (1.7 ** k)
    return out
def edge_op(arr, op):
    """Bords droits -> bords chaotiques + fine ligne noire + suppression des pixels isolés (même algorithme que l'éditeur JS : op t='e')."""
    a = arr.copy(); h, w = a.shape[:2]; S = min(h, w); chaos = float(op.get('chaos', 0.5)); trait = float(op.get('trait', 1.0)); iso = int(op.get('iso', 0)); rng = mulberry(int(op.get('seed', 1)))
    al = a[..., 3] > 40; removed = np.zeros((h, w), bool)
    base = 0.03 * S; amp = (0.012 + 0.04 * chaos) * S
    def tooth(n):
        hf = noise1d(n, rng, 1.0, (18, 40, 85)); o = np.zeros(n)
        for i in range(n):
            r = rng()
            if hf[i] > 0.35 - 0.5 * chaos: o[i] = chaos * 0.05 * S * (0.4 + 0.6 * r)
        return o
    yy, xx = np.mgrid[0:h, 0:w]
    sides = {'b': al[-2:].mean() > 0.12, 't': al[:2].mean() > 0.12, 'l': al[:, :2].mean() > 0.12, 'r': al[:, -2:].mean() > 0.12}
    if 'sides' in op: sides = {k: (k in op['sides']) for k in 'btlr'}
    for k in 'btlr':
        if not sides[k]: continue
        n = w if k in 'bt' else h; d = base + np.abs(noise1d(n, rng, amp, (1, 2, 4, 9, 20))) + tooth(n)
        if k == 'b': removed |= yy >= (h - d)[None, :]
        if k == 't': removed |= yy < d[None, :]
        if k == 'l': removed |= xx < d[:, None]
        if k == 'r': removed |= xx >= (w - d)[:, None]
    if removed.any():
        edge = np.zeros((h, w), bool); r4 = removed.copy()
        edge[1:] |= r4[:-1]; edge[:-1] |= r4[1:]; edge[:, 1:] |= r4[:, :-1]; edge[:, :-1] |= r4[:, 1:]
        line = edge & ~removed & al
        if trait >= 1.5:
            l2 = np.zeros_like(line); l2[1:] |= line[:-1]; l2[:-1] |= line[1:]; l2[:, 1:] |= line[:, :-1]; l2[:, :-1] |= line[:, 1:]; line = (line | l2) & ~removed & al
        st = min(1.0, 0.9 * min(trait, 1.0) + 0.1); col = np.array([28, 22, 16], np.float32)
        a[..., :3][line] = (a[..., :3][line] * (1 - st) + col * st).astype(np.uint8)
        a[..., 3][removed] = 0
    if iso > 0:
        nl, lab, stt, _ = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype(np.uint8), connectivity=8)
        big = np.zeros(nl, bool); big[1:] = stt[1:, cv2.CC_STAT_AREA] >= iso; a[..., 3][~big[lab]] = 0
    return a
def flush(arr, rm):
    soft = cv2.GaussianBlur((1 - rm).astype(np.float32), (0, 0), 1.0)
    out = arr.copy(); out[..., 3] = (np.minimum(arr[..., 3] / 255.0, soft) * 255).astype(np.uint8); return out
def replay(arr, ops):
    h, w = arr.shape[:2]; rgb = arr[..., :3].astype(np.int32); alive = arr[..., 3] > 128; rm = np.zeros((h, w), np.uint8)
    for op in ops:
        if op['t'] == 'e':
            arr = edge_op(flush(arr, rm), op); rgb = arr[..., :3].astype(np.int32); alive = arr[..., 3] > 128; rm = np.zeros((h, w), np.uint8); continue
        mask = np.zeros((h, w), np.uint8)
        if op['t'] in ('b', 'r'):
            for px, py in op['pts']: cv2.circle(mask, (int(px), int(py)), int(op['r']), 1, -1)
        else:
            x, y = op['x'], op['y']
            if not alive[y, x]: continue
            d2 = ((rgb - rgb[y, x]) ** 2).sum(-1); ok = alive & (d2 <= op['tol'] ** 2)
            if op['t'] == 'g': mask = ok.astype(np.uint8)
            else:
                n, lab = cv2.connectedComponents(ok.astype(np.uint8), connectivity=4)
                mask = (lab == lab[y, x]).astype(np.uint8)
        if op['t'] == 'r':
            m = mask > 0; rm[m] = 0; alive |= m & (arr[..., 3] > 128); continue
        g = op.get('gr', 1)
        if g > 0: mask = cv2.dilate(mask, np.ones((2 * g + 1, 2 * g + 1), np.uint8))
        rm |= mask; alive &= ~(mask > 0)
    return flush(arr, rm)
if __name__ == '__main__':
    E = json.load(open(sys.argv[1])).get('edits', {}); os.makedirs('assets/v2/retouche', exist_ok=True)
    for n, e in E.items():
        try: a = np.array(Image.open(e['src']).convert('RGBA')); out = replay(a, e['ops'])
        except Exception as ex: print('ECHEC', n, str(ex)[:60]); continue
        base = n.split('·')[0]
        if '_src/' in e['src']:  # image brute : même taille et rognage que le détourage automatique
            im = Image.fromarray(out); bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            if bb: im = im.crop(bb)
            mx = int(os.environ.get('MAXPX', '768' if 'portraits' in e['src'] else '512'))
            if max(im.size) > mx: k = mx / max(im.size); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            out = np.array(im)
        Image.fromarray(out).save(f'assets/v2/retouche/{base}.webp', 'WEBP', quality=92, method=4); print('ok', n, len(e['ops']))
