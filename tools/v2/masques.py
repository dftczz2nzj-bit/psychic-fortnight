"""Prépare /tmp/ov pour sans_chevauchement.mjs : masque de terre, masques des sprites (pixels visibles), décors de route. Serveur local port 8767 requis."""
import json, os, re, struct, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/ov', exist_ok=True); G = 48
with sync_playwright() as p:
    pg = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']).new_page(viewport={'width': 390, 'height': 700})
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(2500); pg.click('[data-act=pickEra][data-e="3"]'); pg.wait_for_timeout(500); pg.click('[data-act=begin]'); pg.wait_for_timeout(3000)
    out = pg.evaluate("""async()=>{const r=window.__jeu.renderer,c=window.__jeu.camera;c.scale=40;c.focus(50,40);r.requestDraw();for(let i=0;i<200&&!r.roadSide;i++)await new Promise(q=>setTimeout(q,200));
      const g=await import('/js/geo.js'),K=48,cv=document.createElement('canvas');cv.width=Math.ceil(g.WORLD_W*K);cv.height=Math.ceil(g.WORLD_H*K);const x=cv.getContext('2d');x.setTransform(K,0,0,K,0,0);x.fillStyle='#000';x.fillRect(0,0,999,999);x.fillStyle='#fff';x.fill(r.landPath);
      return {W:g.WORLD_W,H:g.WORLD_H,land:cv.toDataURL('image/png').split(',')[1],side:(r.roadSide||[]).map(q=>[q.n,q.x,q.y,q.w])}}""")
import base64
L = cv2.imdecode(np.frombuffer(base64.b64decode(out['land']), np.uint8), 0) > 127
L.astype(np.uint8).tofile('/tmp/ov/land.bin')
names = {f[:-5]: 'assets/v2/decor/' + f for f in os.listdir('assets/v2/decor') if f.endswith('.webp')}
names.update({'route:' + f[:-5]: 'assets/v2/roadside/' + f for f in os.listdir('assets/v2/roadside') if f.endswith('.webp')})
idx, blob = {}, bytearray()
for n, f in names.items():
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    if im is None: print('illisible', f); continue
    h, w = im.shape[:2]; a = im[:, :, 3] if im.ndim == 3 and im.shape[2] == 4 else np.full((h, w), 255, np.uint8)
    s = min(1, 128 / max(w, h)); mw, mh = max(1, round(w * s)), max(1, round(h * s))
    m = (cv2.resize(a, (mw, mh), interpolation=cv2.INTER_AREA) > 48).astype(np.uint8)
    idx[n] = [len(blob), mw, mh, h / w]; blob += m.tobytes()
open('/tmp/ov/masks.bin', 'wb').write(blob)
json.dump({'G': G, 'W': out['W'], 'H': out['H'], 'nx': L.shape[1], 'ny': L.shape[0], 'idx': idx, 'side': out['side']}, open('/tmp/ov/meta.json', 'w'))
print(L.shape, L.mean(), len(idx), len(out['side']))
