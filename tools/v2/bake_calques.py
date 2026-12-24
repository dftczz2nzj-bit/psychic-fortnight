"""Cuit les calques saisonniers (un par mois, + variantes précoce/tardive pour les mois de transition) d'une région.
Usage : python3 tools/v2/bake_calques.py   (serveur local port 8767 ; lit les placements laissés par bake_full.py dans tools/v2/jp_items.json)"""
import base64, io, json, os, sys
from playwright.sync_api import sync_playwright
from PIL import Image
REG = {'Japon': 'jp'}
items = json.load(open('tools/v2/jp_items.json'))
os.makedirs('assets/v2/calques', exist_ok=True)
meta = {'v': 1}
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    pg.evaluate("window.__jeu.renderer.dimg || (async()=>{})()")
    for reg, slug in REG.items():
        its = [q for q in items if q['reg'] == reg]
        for m in range(12):
            for v, yc in (('n', (0, 0)), ('e', (-0.8, -2)), ('l', (0.8, 2))):
                if v != 'n' and m not in (2, 3, 9, 10): continue
                r = pg.evaluate("""async([its,m,sh,dT])=>{const r=window.__jeu.renderer;if(!r.dimg){const d=await import('/js/decorsprites.js');r.dimg=await d.loadDecorSprites();}await r.dimg.__ready;
                  const c=await import('/js/calques.js');const o=await c.bakeCalque(r.dimg,its,m,{shift:sh,dT:dT});return {u:o.canvas.toDataURL('image/png'),x0:o.x0,y0:o.y0,w:o.w,h:o.h}}""", [its, m, yc[0], yc[1]])
            
                im = Image.open(io.BytesIO(base64.b64decode(r['u'].split(',')[1])))
                im.save(f'assets/v2/calques/{slug}_{m}_{v}.webp', 'WEBP', quality=80, method=4)
                meta[reg] = {'slug': slug, 'x0': r['x0'], 'y0': r['y0'], 'w': r['w'], 'h': r['h']}
                print(reg, m, v, im.size, os.path.getsize(f'assets/v2/calques/{slug}_{m}_{v}.webp') // 1024, 'Ko', flush=True)
json.dump(meta, open('assets/v2/calques/meta.json', 'w'))
