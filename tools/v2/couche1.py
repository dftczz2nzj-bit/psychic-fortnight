"""Couche 1 de la carte : reliefs et forêts seuls (ils se chevauchent), sans réserve ni animaux. Écrit /tmp/ov/couche1.json. Serveur local port 8767."""
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    pg = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']).new_page(viewport={'width': 390, 'height': 700}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(2500); pg.click('[data-act=pickEra][data-e="3"]'); pg.wait_for_timeout(500); pg.click('[data-act=begin]'); pg.wait_for_timeout(4000)
    d = pg.evaluate("async()=>{const r=window.__jeu.renderer;await r.bake(1024,{noReserve:true,noAnim:true});return {cal:window.__jpItems,base:window.__baseOps,dev:window.__devList}}")
    json.dump(d, open('/tmp/ov/couche1.json', 'w')); print(errs, len(d['cal']), len(d['base']['land']), len(d['base']['sea']), len(d['dev'] or []))
