"""Détourage par rembg (isnet) depuis assets/v2/<cat>_src -> <outdir>/<cat>/<stem>.webp
python3 tools/v2/recut_rembg.py <cat> <outdir> [maxpx]   (cat: decor|units|buildings|resources)"""
import sys, os, glob
from PIL import Image
from rembg import remove, new_session
cat, out = sys.argv[1], sys.argv[2]
maxpx = int(sys.argv[3]) if len(sys.argv) > 3 else {'decor': 768}.get(cat, 512)
os.makedirs(f'{out}/{cat}', exist_ok=True)
s = new_session('isnet-general-use')
fs = sorted(glob.glob(f'assets/v2/{cat}_src/*.jpg'))
for i, f in enumerate(fs):
    dst = f'{out}/{cat}/' + os.path.basename(f)[:-4] + '.webp'
    if os.path.exists(dst): continue
    im = Image.open(f).convert('RGB')
    o = remove(im, session=s)
    a = o.getchannel('A').point(lambda v: 0 if v < 24 else v)   # supprime le voile très faible
    o.putalpha(a)
    bb = o.getbbox()
    if bb: o = o.crop(bb)
    sc = maxpx / max(o.size)
    if sc < 1: o = o.resize((max(1, round(o.width * sc)), max(1, round(o.height * sc))), Image.LANCZOS)
    o.save(dst, 'WEBP', quality=90, method=4)
    if i % 20 == 0: print(cat, i, len(fs), flush=True)
print('fini', cat, flush=True)
