"""Intègre des zips de l'atelier Perchance : python3 tools/v2/integrate.py zip1 zip2 ...
 - détoure (bâtiments, ressources, décors), convertit en WebP, met à jour tools/sprites_have.json et les manifestes ;
 - zip « Notes » : _supprimer.txt (suppression de sprites), _ajouts.json (nouveaux sprites au catalogue), _prompts.json."""
import sys, os, json, zipfile, tempfile, subprocess, glob, re
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
os.chdir(ROOT)
CAT = json.load(open('tools/sprites.json'))
TAB = {e[0]: e[4] for e in CAT}
HAVE = json.load(open('tools/sprites_have.json'))
ANIMAL = {e[0] for e in CAT if e[4] in ('beasts', 'sea')}
DEST = {'fonds': 'assets/v2/fonds', 'galantes': 'assets/v2/galantes', 'evenements': 'assets/v2/evenements', 'buildings': 'assets/v2/buildings', 'resources': 'assets/v2/resources', 'portraits': 'assets/v2/portraits',
        'terrain': 'assets/v2/decor', 'beasts': 'assets/v2/decor', 'sea': 'assets/v2/decor', 'instr': 'assets/v2/decor', 'ships': 'assets/v2/decor'}
SRC = {'buildings': 'assets/v2/buildings_src', 'resources': 'assets/v2/resources_src', 'portraits': 'assets/v2/portraits_src', 'decor': 'assets/v2/decor_src'}

def split(stem):
    m = re.match(r'^(.*)_(\d+)$', stem)
    return (m.group(1), int(m.group(2))) if m and m.group(1) in TAB else (stem, 1)

def outname(tab, key, v):
    if tab in ('buildings', 'resources', 'portraits', 'fonds', 'galantes', 'evenements'): return f'{key}_{v}'
    return key if v == 1 else f'{key}_{v}'   # décors : v1 sans suffixe

def remove(stem):
    key, v = split(stem)
    tab = TAB.get(key)
    if not tab: return
    n = outname(tab, key, v)
    for pat in (f'{DEST[tab]}/{n}.webp', f'{SRC.get(tab if tab in SRC else "decor", "")}/{stem}.jpg', f'{SRC.get(tab if tab in SRC else "decor", "")}/{n}.jpg'):
        if os.path.exists(pat): os.remove(pat)
    for k in (n, stem, key if v == 1 else None):
        if k and k in HAVE: del HAVE[k]
    print('supprimé', stem)

todo = {}   # tab -> [(src_file, key, v)]
for zp in sys.argv[1:]:
    tmp = tempfile.mkdtemp(prefix='integ_')
    zipfile.ZipFile(zp).extractall(tmp)
    for f in sorted(glob.glob(tmp + '/*') + glob.glob(tmp + '/*/*')):
        b = os.path.basename(f)
        if b == '_supprimer.txt':
            for line in open(f).read().split():
                remove(line.strip())
        elif b == '_ajouts.json':
            for it in json.load(open(f)):
                if it['k'] not in TAB:
                    CAT.append([it['k'], it['k'], it['g'], it['p'], it['f'], it.get('n', 1)]); TAB[it['k']] = it['f']; print('ajouté au catalogue', it['k'])
        elif b == '_prompts.json':
            P = json.load(open(f))
            for e in CAT:
                if e[0] in P: e[3] = P[e[0]]
            print('prompts mis à jour:', len(P))
        elif b.lower().endswith('.webp'):   # déjà détouré (detourer.py) : copie directe
            key, v = split(os.path.splitext(b)[0]); tab = TAB.get(key)
            if not tab: print('clé inconnue', b); continue
            n = outname(tab, key, v); os.makedirs(DEST[tab], exist_ok=True)
            Image.open(f).save(f'{DEST[tab]}/{n}.webp', 'WEBP', quality=90, method=4); HAVE[n] = f'{DEST[tab]}/{n}.webp'
        elif b.lower().endswith(('.jpg', '.png')):
            key, v = split(os.path.splitext(b)[0])
            tab = TAB.get(key)
            if not tab: print('clé inconnue', b); continue
            todo.setdefault(tab, []).append((f, key, v))
for tab in ('fonds', 'galantes', 'evenements'):   # images avec leur décor : jamais détourées
    for f, key, v in todo.pop(tab, []):
        n = f'{key}_{v}'; os.makedirs(DEST[tab], exist_ok=True); Image.open(f).convert('RGB').save(f'{DEST[tab]}/{n}.webp', 'WEBP', quality=86, method=4); HAVE[n] = f'{DEST[tab]}/{n}.webp'
for tab, lst in todo.items():
    sd = SRC['decor' if tab not in SRC else tab]; os.makedirs(sd, exist_ok=True); os.makedirs(DEST[tab], exist_ok=True)
    stage = tempfile.mkdtemp(prefix='stage_')
    for f, key, v in lst:
        n = outname(tab, key, v)
        Image.open(f).convert('RGB').save(f'{sd}/{n}.jpg', quality=93)
        Image.open(f).convert('RGB').save(f'{stage}/{n}.jpg', quality=93)
    env = dict(os.environ, MAXPX='768' if tab in ('terrain', 'portraits') else '512')
    if tab in ('beasts', 'sea'): env.update(TOL='32', HOLES='700')
    if tab in ('beasts', 'sea', 'ships', 'instr', 'terrain'): env.update(GAP='10', GAPBAND='70', PEEL='4')   # cordages, interstices, liseré blanc
    elif tab == 'portraits': env.update(GAP='0', PEEL='2')
    out = tempfile.mkdtemp(prefix='cut_')
    subprocess.run([sys.executable, '-I', 'tools/v2/cutout.py', stage, out], check=True, env=env)
    for png in sorted(glob.glob(out + '/*.png')):
        n = os.path.basename(png)[:-4]
        Image.open(png).save(f'{DEST[tab]}/{n}.webp', 'WEBP', quality=90, method=4)
        HAVE[n] = f'{DEST[tab]}/{n}.webp'
    print(tab, len(lst), 'images')
json.dump(HAVE, open('tools/sprites_have.json', 'w'), ensure_ascii=False, indent=0)
json.dump(CAT, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for tab, pre in (('buildings', 'b_'), ('resources', 'r_'), ('portraits', 'p_'), ('fonds', 'f_'), ('galantes', 'i_'), ('evenements', 'e_')):
    ks = sorted(k for k, p in HAVE.items() if p.startswith(DEST[tab] + '/'))
    if os.path.isdir(DEST[tab]): json.dump(ks, open(f'{DEST[tab]}/manifest.json', 'w'))
print('ok', len(HAVE), 'sprites')
