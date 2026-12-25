import json,sys
from playwright.sync_api import sync_playwright
items=json.load(open('/tmp/items.json'))
js=open('/tmp/pack.js').read()
with sync_playwright() as p:
    pg=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']).new_page(viewport={'width':390,'height':700});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.goto('http://localhost:8767/index.html?x=1');pg.wait_for_timeout(2500);pg.click('[data-act=pickEra][data-e="3"]');pg.click('[data-act=begin]');pg.wait_for_timeout(3000)
    out=pg.evaluate(js,items)
json.dump(out,open('/tmp/pack_out.json','w'))
print(errs[:2]);print({k:v for k,v in out.items() if k not in('rows','unplaced')});print('non placés',len(out['unplaced']),out['unplaced'][:12])
