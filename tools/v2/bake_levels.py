"""Fond figé à niveaux : niveau 1 = 2x2 tuiles (8192 px), niveau 2 = 4x4 tuiles (16384 px), avec tout le décor.
Usage : python3 tools/v2/bake_levels.py [niveau ...]   (serveur local port 8767 requis)"""
import base64, io, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image
LV = {1: (8192, 2), 2: (16384, 4)}
levels = [int(a) for a in sys.argv[1:]] or [1, 2]
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    for L in levels:
        W, n = LV[L]
        for j in range(n):
            for i in range(n):
                t = time.time()
                url = pg.evaluate(f"window.__jeu.renderer.bake({W}, {{tile: [{i}, {j}, {n}]}})")
                Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).save(f'assets/v2/lv{L}_{i}{j}.webp', 'WEBP', quality=76, method=4)
                print(L, i, j, round(time.time() - t), 's', flush=True)
