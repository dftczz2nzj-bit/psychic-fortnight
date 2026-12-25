"""Garantit au moins 2 liaisons par lieu (terre + mer). Ajoute le plus proche voisin non relié (route réelle, ou chenal marin vers le port/la mer voisine).
Usage : python3 tools/v2/min_degree.py [--apply]"""
import re, sys, json, math, collections
src = open('tools/v2/real_roads.py').read(); sys.argv = [a for a in sys.argv if a != '--apply'] + (['--apply'] if '--apply' in sys.argv else [])
head = src[:src.index('SKIPK =')]; exec(compile(head, 'real_roads_head', 'exec'))
def km_deg(la, lo, la2, lo2): return math.hypot(la - la2, (lo - lo2) * math.cos(math.radians((la + la2) / 2)))
def deg_count():
    d = collections.Counter()
    for r in ROADS: d[r[0]] += 1; d[r[1]] += 1
    return d
def water_route(u, v):
    A, B = SITES[u], SITES[v]; r0, c0 = cell(A['lat'], A['lon']); r1, c1 = cell(B['lat'], B['lon'])
    pad = 60; ra, rb = max(0, min(r0, r1) - pad), min(GH, max(r0, r1) + pad); ca, cb = max(0, min(c0, c1) - pad), min(GW, max(c0, c1) + pad)
    sub = np.where(land[ra:rb, ca:cb], 60.0, 1.0).astype(np.float32)
    try: path, _ = route_through_array(sub, (min(max(r0 - ra, 0), rb - ra - 1), c0 - ca), (min(max(r1 - ra, 0), rb - ra - 1), c1 - ca), fully_connected=True, geometric=True)
    except Exception: return None
    arr = np.array([[p[1] + ca, p[0] + ra] for p in path], np.float32).reshape(-1, 1, 2); ap = cv2.approxPolyDP(arr, 1.2, False).reshape(-1, 2)
    pts = [[round(a_, 3), round(b_, 3)] for a_, b_ in (ctr(int(y), int(x)) for x, y in ap)]; pts[0] = [A['lat'], A['lon']]; pts[-1] = [B['lat'], B['lon']]; return pts
new = []; deg = deg_count(); linked = collections.defaultdict(set)
for r in ROADS: linked[r[0]].add(r[1]); linked[r[1]].add(r[0])
for x in range(len(SITES)):
    s = SITES[x]
    if s['kind'] == 'mer' or deg[x] >= 2: continue
    # neighbours possibles : par ordre de distance
    cands = sorted(((km_deg(s['lat'], s['lon'], t['lat'], t['lon']), y) for y, t in enumerate(SITES) if y != x and y not in linked[x]), key=lambda z: z[0])
    done = False
    for d, y in cands[:60]:
        t = SITES[y]
        if d > 7: break
        if t['kind'] == 'mer' and s.get('port') or t['kind'] == 'mer':
            if not s.get('port'): continue
            pts = water_route(x, y)
            if not pts: continue
            kind = next((r[2] for r in ROADS if (r[0] == x or r[1] == x) and r[2] != 'land'), 'sea')
            new.append([x, y, kind, round(seg_len(pts) * (2.0 if kind == 'ocean' else 1.0), 3), pts]); done = True
        else:
            A_, B_ = s, t; fr = sum(1 for q in np.linspace(0, 1, 40) if (lambda r_, c_: 0 <= r_ < GH and 0 <= c_ < GW and land[r_, c_])(*cell(A_['lat'] + (B_['lat'] - A_['lat']) * q, A_['lon'] + (B_['lon'] - A_['lon']) * q))) / 40
            if fr < 0.9:    # traversée de mer : liaison maritime entre deux ports
                if not (s.get('port') and t.get('port')): continue
                pts = water_route(x, y)
                if not pts: continue
                kind = 'ocean' if d > 6 else 'sea'
                new.append([x, y, kind, round(seg_len(pts) * (2.0 if kind == 'ocean' else 1.0), 3), pts]); done = True
                if done: linked[x].add(y); linked[y].add(x); print('+', s['name'], '->', t['name'], kind, round(d, 2)); break
                continue
            pts = route(x, y)
            if not pts: continue
            new.append([x, y, 'land', round(seg_len(pts), 3), pts]); done = True
        if done: linked[x].add(y); linked[y].add(x); print('+', s['name'], '->', t['name'], new[-1][2], round(d, 2)); break
    if not done: print('PAS DE SOLUTION', s['name'])
print(len(new), 'liaisons ajoutées')
if '--apply' in sys.argv:
    out = ROADS + new
    open('js/data/sites.js', 'w').write(S[:k] + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + S[kend:]); print('écrit', len(out))
