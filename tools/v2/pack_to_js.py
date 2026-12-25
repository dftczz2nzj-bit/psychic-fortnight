"""Convertit /tmp/pack_out.json (placement) en js/data/placed.js (reprend les placeholders DEV de l'ancien fichier)."""
import json,re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
o=json.load(open('/tmp/pack_out.json'));items={i['id']:i for i in json.load(open('tools/placed_items.json'))}
old=open('js/data/placed.js').read();ph={}
for m in re.finditer(r'\["(d_dv_[^"]+)",[^\]]*\],\d+,"([^"]*)"',old): ph[m.group(1)]=m.group(2)
rows=[]
for r in o['rows']:
    id_,f,x,y,w,cat,mo,nv=r[:8];ar=round(items.get(id_,{}).get('ar',0.8),3)
    rows.append([f,x,y,w,mo,nv,ph.get(f,''),ar] if cat=='DEV' else [f,x,y,w,0,nv,'',ar])
rows.sort(key=lambda q:q[2])
L=old.split('\n')
open('js/data/placed.js','w').write('\n'.join(L[:2])+'\nexport const PLACED = '+json.dumps(rows,separators=(',',':'),ensure_ascii=False)+';\n')
json.dump(o['unplaced'],open('tools/placed_manquants.json','w'));print(len(rows),'placés',len(o['unplaced']),'manquants')
