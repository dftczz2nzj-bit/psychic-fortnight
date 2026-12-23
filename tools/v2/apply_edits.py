"""Rejoue les retouches de la revue (baguette contiguë 'c', couleur partout 'g', gomme 'b', restaurer 'r'; 'gr' = rayon de dilatation, 1 par défaut) -> assets/v2/retouche/<nom>.webp
Usage : python3 tools/v2/apply_edits.py etat.json   (même algorithme que l'éditeur JS de tools/revue/index.html)"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
def replay(arr, ops):
    h, w = arr.shape[:2]; rgb = arr[..., :3].astype(np.int32); alive = arr[..., 3] > 128; rm = np.zeros((h, w), np.uint8)
    for op in ops:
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
    soft = cv2.GaussianBlur((1 - rm).astype(np.float32), (0, 0), 1.0)
    out = arr.copy(); out[..., 3] = (np.minimum(arr[..., 3] / 255.0, soft) * 255).astype(np.uint8); return out
if __name__ == '__main__':
    E = json.load(open(sys.argv[1])).get('edits', {}); os.makedirs('assets/v2/retouche', exist_ok=True)
    for n, e in E.items():
        a = np.array(Image.open(e['src']).convert('RGBA')); out = replay(a, e['ops'])
        base = n.split('·')[0]
        if '_src/' in e['src']:  # image brute : même taille et rognage que le détourage automatique
            im = Image.fromarray(out); bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            if bb: im = im.crop(bb)
            mx = int(os.environ.get('MAXPX', '768' if 'portraits' in e['src'] else '512'))
            if max(im.size) > mx: k = mx / max(im.size); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            out = np.array(im)
        Image.fromarray(out).save(f'assets/v2/retouche/{base}.webp', 'WEBP', quality=92, method=4); print('ok', n, len(e['ops']))
