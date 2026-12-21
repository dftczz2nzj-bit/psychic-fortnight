"""Détourage par lot (rembg, carte NVIDIA) — Windows/Linux.
Installation GPU (une fois) :
   pip uninstall -y onnxruntime onnxruntime-gpu
   pip install "onnxruntime-gpu[cuda,cudnn]==1.22.0" rembg pillow
Si CUDA échoue (erreur cuDNN) : installer DirectML à la place, il marche avec toute carte Windows :
   pip uninstall -y onnxruntime onnxruntime-gpu onnxruntime-directml
   pip install onnxruntime-directml rembg pillow
Usage :                      python detourer.py <dossier_images> <dossier_sortie>
Les images d_*.jpg et p_*.jpg (décors, animaux, portraits) sortent à 768 px max, les autres (bâtiments b_*, ressources r_*) à 512 px.
Sortie : WebP avec fond transparent, rogné au plus près du dessin, mêmes noms que les entrées."""
import sys, os, glob
from PIL import Image
try:
    import onnxruntime
    onnxruntime.preload_dlls()          # charge CUDA/cuDNN installés par pip (onnxruntime-gpu >= 1.21)
except Exception as e:
    print('preload_dlls :', e)
from rembg import remove, new_session

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
def choisir_session():
    """Essaie CUDA, puis DirectML (toute carte Windows, sans CUDA ni cuDNN), puis le processeur ; garde le premier qui fonctionne."""
    import onnxruntime as ort
    dispo = ort.get_available_providers()
    test = Image.new('RGB', (64, 64), 'white')
    for prov in ('CUDAExecutionProvider', 'DmlExecutionProvider'):
        if prov not in dispo:
            continue
        try:
            sess = new_session('isnet-general-use', providers=[prov, 'CPUExecutionProvider'])
            remove(test, session=sess)          # essai à blanc : échoue ici si cuDNN est mal installé
            print('carte graphique utilisée :', prov, flush=True)
            return sess
        except Exception as e:
            print(prov, 'inutilisable :', str(e).splitlines()[0][:120], flush=True)
    print('processeur utilisé (lent)', flush=True)
    return new_session('isnet-general-use', providers=['CPUExecutionProvider'])

s = choisir_session()
fs = sorted(f for f in glob.glob(os.path.join(src, '*')) if f.lower().endswith(('.jpg', '.jpeg', '.png')))
for i, f in enumerate(fs):
    stem = os.path.splitext(os.path.basename(f))[0]
    dst = os.path.join(out, stem + '.webp')
    if os.path.exists(dst):
        continue
    o = remove(Image.open(f).convert('RGB'), session=s)
    a = o.getchannel('A').point(lambda v: 0 if v < 24 else v)   # retire le voile très faible
    o.putalpha(a)
    bb = o.getbbox()
    if bb:
        o = o.crop(bb)
    mx = 768 if stem.startswith(('d_', 'p_')) else 512
    sc = mx / max(o.size)
    if sc < 1:
        o = o.resize((max(1, round(o.width * sc)), max(1, round(o.height * sc))), Image.LANCZOS)
    o.save(dst, 'WEBP', quality=90, method=4)
    if i % 20 == 0:
        print(i + 1, '/', len(fs), flush=True)
import onnxruntime as _o
print('fournisseurs :', _o.get_available_providers())
print('fini :', len(fs), 'images ->', out)
