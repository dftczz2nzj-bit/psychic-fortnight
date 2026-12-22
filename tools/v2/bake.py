"""Régénère assets/v2/decor_baked.webp (fond illustré figé). Usage : python3 tools/v2/bake.py  (serveur local requis sur le port 8767 : python3 -m http.server 8767)"""
import base64, io, json
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    url = pg.evaluate("window.__jeu.renderer.bake(5120)")
    Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).save('assets/v2/decor_baked.webp', 'WEBP', quality=80, method=5)
    json.dump(pg.evaluate('window.__bakeStats'), open('tools/map_counts.json', 'w'), indent=0, sort_keys=True)
    url2 = pg.evaluate("window.__jeu.renderer.bake(5120, {noRelief: true})")
    Image.open(io.BytesIO(base64.b64decode(url2.split(',')[1]))).save('assets/v2/decor_baked_fauna.webp', 'WEBP', quality=80, method=5)
    pl = pg.evaluate('window.__placements')
    json.dump([q for q in pl if q[0] in ('amazones', 'sirene')], open('assets/v2/dev_place.json', 'w'), separators=(',', ':'))
