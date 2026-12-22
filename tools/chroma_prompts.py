"""Sprites blancs (neige, givre, glace, nuages…) : fond CHROMA au lieu de blanc. Vert #00FF00, ou magenta #FF00FF si le sujet contient du vert. Relançable."""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
W = re.compile(r'snow|frost|ice\b|icy|iceberg|glacier|white|cloud|swan|foam|mist|fog|smoke|steam|avalanche|aurora|hoar|blizzard|snowflake|geese|goose|crane|egret|heron', re.I)
GREEN = re.compile(r'green|conifer|pine|fir\b|cedar|bamboo|foliage|leaves|grass|moss|rice|tea |jungle|palm|forest|terrace|crop|field|meadow', re.I)
OLD = 'ISOLATED CUT-OUT on a pure plain white background'  # (obsolète : les prompts n'ont plus cette clause)
S = json.load(open('tools/sprites.json')); n = {'g': 0, 'm': 0}
for e in S:
    body = e[3].split(', ISOLATED CUT-OUT')[0]
    if not e[0].startswith('d_s_') or OLD not in e[3] or not W.search(body + ' ' + e[1]): continue
    if GREEN.search(body):
        e[3] = e[3].replace(OLD, 'ISOLATED CUT-OUT on a pure flat solid magenta (#FF00FF) chroma-key background, no magenta or pink anywhere in the subject'); n['m'] += 1
    else:
        e[3] = e[3].replace(OLD, 'ISOLATED CUT-OUT on a pure flat solid bright green (#00FF00) chroma-key background, no green anywhere in the subject'); n['g'] += 1
json.dump(S, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(n)
