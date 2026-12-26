"""Fond figé à niveaux, tuiles de 2048 px : niveau 1 = 4x4 (8192 px), niveau 2 = 8x8 (16384 px), depuis assets/v2/base_ops.json (écrit par bake_full.py).
Usage : python3 tools/v2/bake_levels.py [niveau ...]   (serveur local port 8767 requis) ; puis augmenter ?v= dans renderer.drawLevel"""
import base64, io, os, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image
os.makedirs('assets/v2/niv', exist_ok=True)
levels = [int(a) for a in sys.argv[1:]] or [1, 2]
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width': 390, 'height': 760})
    pg.goto('http://localhost:8767/'); pg.wait_for_timeout(2500)
    for L in levels:
        n = {0: 1, 1: 4, 2: 8}[L]
        for j in range(n):
            for i in range(n):
                t = time.time()
                url = pg.evaluate("""async ([i,j,n])=>{const g=await import('/js/geo.js'),T=await import('/js/livetiles.js'),r=window.__jeu.renderer;
                  const PX=n===1?5120:2048,K=PX*n/g.WORLD_W,w=g.WORLD_W/n,h=g.WORLD_H/n,cv=document.createElement('canvas');cv.width=PX;cv.height=Math.round(h*K);
                  const c=cv.getContext('2d');c.imageSmoothingQuality='high';c.setTransform(K,0,0,cv.height/h,-i*PX,-j*cv.height);
                  const sea=new Path2D();sea.rect(-50,-50,g.WORLD_W+100,g.WORLD_H+100);sea.addPath(r.landPath);
                  for(let k=0;k<1200;k++){if(T.renderBase(c,i*w,j*h,w,h,r.landPath,sea))return cv.toDataURL('image/png');await new Promise(q=>setTimeout(q,50))}
                  throw new Error('sprites non chargés')}""", [i, j, n])
                Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).save('assets/v2/decor_baked.webp' if L == 0 else f'assets/v2/niv/{L}_{i}{j}.webp', 'WEBP', quality=78, method=4)
        print('niveau', L, 'ok', flush=True)
