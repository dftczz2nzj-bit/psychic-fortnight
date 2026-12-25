"""Fond figé complet (niveau 0) + placements des calques + liste des dessins (js : zoom proche). Usage : python3 tools/v2/bake_full.py  (serveur port 8767)"""
import base64, io, json
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    url = pg.evaluate("window.__jeu.renderer.bake(5120)")
    Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).save('assets/v2/decor_baked.webp', 'WEBP', quality=80, method=5)
    json.dump(pg.evaluate('window.__jpItems'), open('tools/v2/jp_items.json', 'w'), separators=(',', ':'))
    print(len(json.load(open('tools/v2/jp_items.json'))), 'éléments de calque')
    it = json.load(open('tools/v2/jp_items.json'))
    json.dump(it, open('assets/v2/calque_items.json', 'w'), separators=(',', ':'))
    b = pg.evaluate('window.__baseOps'); json.dump(b, open('assets/v2/base_ops.json', 'w'), separators=(',', ':'))
    print(len(b['sea']), 'dessins mer,', len(b['land']), 'terre,', len(b['f']), 'sprites')
