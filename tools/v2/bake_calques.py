"""Cuit les calques saisonniers : un par région et par mois (+ variantes précoce/tardive au Japon pour les mois de transition) et une vue d'ensemble du monde.
Usage : python3 tools/v2/bake_calques.py   (serveur port 8767 ; lit tools/v2/jp_items.json laissé par bake_full.py ; reprend là où il s'est arrêté)"""
import base64, io, json, os, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image
items = json.load(open('tools/v2/jp_items.json'))
os.makedirs('assets/v2/calques', exist_ok=True)
MP = 'assets/v2/calques/meta.json'
meta = json.load(open(MP)) if os.path.exists(MP) else {'v': 2}
regs = sorted({q['reg'] for q in items})
slug = lambda r: 'jp' if r == 'Japon' else 'r' + str(regs.index(r))
t0 = time.time()
JOBS = [('*', 'w', 22, items)] + [(r, slug(r), 80, [q for q in items if q['reg'] == r]) for r in regs]
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    pg.evaluate("(async()=>{const r=window.__jeu.renderer;if(!r.dimg){const d=await import('/js/decorsprites.js');r.dimg=await d.loadDecorSprites();}await r.dimg.__ready;})()")
    for reg, sl, K, its in JOBS:
        vs = ['n'] + (['e', 'l'] if reg == 'Japon' else [])
        for m in range(12):
            for v in vs:
                if v != 'n' and m not in (2, 3, 9, 10): continue
                fn = f'assets/v2/calques/{sl}_{m}_{v}.webp'
                if os.path.exists(fn) and reg in meta: continue
                if time.time() - t0 > 500: json.dump(meta, open(MP, 'w')); print('pause, relancer', flush=True); sys.exit(0)
                sh, dT = {'n': (0, 0), 'e': (-0.8, -2), 'l': (0.8, 2)}[v]
                r = pg.evaluate("""async([its,m,sh,dT,K])=>{const r=window.__jeu.renderer;const c=await import('/js/calques.js');const o=await c.bakeCalque(r.dimg,its,m,{shift:sh,dT:dT},K);return {u:o.canvas.toDataURL('image/png'),x0:o.x0,y0:o.y0,w:o.w,h:o.h}}""", [its, m, sh, dT, K])
                im = Image.open(io.BytesIO(base64.b64decode(r['u'].split(',')[1])))
                im.save(fn, 'WEBP', quality=72, method=4)
                meta[reg] = {'slug': sl, 'x0': r['x0'], 'y0': r['y0'], 'w': r['w'], 'h': r['h'], 'var': vs}
json.dump(meta, open(MP, 'w')); print('terminé', len(meta) - 1, 'régions')
