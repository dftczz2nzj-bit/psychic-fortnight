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

# vue d'ensemble fine (44 px/unité) en 3x2 tuiles par mois : w2IJ_M_n.webp, même cadre que « * »
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    pg.evaluate("(async()=>{const r=window.__jeu.renderer;if(!r.dimg){const d=await import('/js/decorsprites.js');r.dimg=await d.loadDecorSprites();}await r.dimg.__ready;})()")
    for m in range(12):
        if all(os.path.exists(f'assets/v2/calques/w2{i}{j}_{m}_n.webp') for i in range(3) for j in range(2)): continue
        if time.time() - t0 > 500: json.dump(meta, open(MP, 'w')); print('pause, relancer', flush=True); sys.exit(0)
        us = pg.evaluate("""async([its,m])=>{const r=window.__jeu.renderer,c=await import('/js/calques.js');const o=await c.bakeCalque(r.dimg,its,m,{shift:0,dT:0},44);const W=o.canvas.width,H=o.canvas.height,R=[];
          for(let j=0;j<2;j++)for(let i=0;i<3;i++){const x0=W*i/3,y0=H*j/2,cv=document.createElement('canvas');cv.width=Math.round(W/3);cv.height=Math.round(H/2);cv.getContext('2d').drawImage(o.canvas,-x0,-y0);R.push([i,j,cv.toDataURL('image/png')])}return R}""", [items, m])
        for i, j, u in us: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).save(f'assets/v2/calques/w2{i}{j}_{m}_n.webp', 'WEBP', quality=72, method=4)
json.dump(meta, open(MP, 'w')); print('terminé', len(meta) - 1, 'régions')
