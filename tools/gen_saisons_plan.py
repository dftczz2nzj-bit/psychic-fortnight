"""Régénère js/data/saisons_plan.js depuis tools/saisons_plan.json + sprites_have.json (clés courtes g/m/r/f attendues par le jeu)."""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
plan = json.load(open('tools/saisons_plan.json')); have = json.load(open('tools/sprites_have.json')); out = {}
for k, v in plan.items():
    f = sorted(os.path.basename(p) for n, p in have.items() if re.fullmatch(re.escape(k) + r'(_\d+)?', n) and p.startswith('assets/v2/decor/'))
    if f: out[k] = {'g': v['g'].replace('Saisons · ', ''), 'm': v['mois'], 'r': v['regions'], 'f': f}
open('js/data/saisons_plan.js', 'w').write('// généré par tools/gen_saisons_plan.py\nexport const SAISONS_PLAN = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out))
