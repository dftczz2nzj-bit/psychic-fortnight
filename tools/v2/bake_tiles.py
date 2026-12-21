"""Faune figée en haute définition : 8192 px découpés en 2x2 tuiles (assets/v2/fauna_t{i}{j}.webp). Serveur local port 8767 requis."""
import base64, io
from playwright.sync_api import sync_playwright
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    url = pg.evaluate("window.__jeu.renderer.bake(8192, {noRelief: true})")
    import json; json.dump(pg.evaluate('window.__placements'), open('assets/v2/fauna_place.json', 'w'), separators=(',', ':'))
    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1])))
    W, H = im.size; print(W, H)
    for i in range(2):
        for j in range(2):
            im.crop((i * W // 2, j * H // 2, (i + 1) * W // 2, (j + 1) * H // 2)).save(f'assets/v2/fauna_t{i}{j}.webp', 'WEBP', quality=80, method=5)
