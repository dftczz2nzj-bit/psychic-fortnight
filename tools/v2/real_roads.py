"""Refait le tracé des liaisons terrestres sur de vraies routes (Natural Earth ne_10m_roads, réseau actuel qui suit les cols et vallées).
Coût : route = bon marché ; hors route = cher, très cher en montagne ; mer interdite. Les liaisons déjà tracées à la main (routes historiques) sont gardées.
Si le tracé passe tout près d'un autre lieu, la liaison est coupée en étapes (u -> lieu -> v) ; les doublons disparaissent.
Usage : python3 tools/v2/real_roads.py [--apply]   (sans --apply : rapport + /tmp/real_roads_report.json)"""
import json, re, sys, math, collections, os
import numpy as np, cv2
sys.path.insert(0, 'tools/v2')
from common import BBOX, land_mask
from skimage.graph import route_through_array
APPLY = '--apply' in sys.argv; RES = 0.05
S = open('js/data/sites.js').read()
i = S.index('export const SITES = ') + 21; j = S.index(';\nexport const ROADS'); SITES = json.loads(S[i:j]); k = S.index('export const ROADS = ') + 21; kend = S.index(';\n', k); ROADS = json.loads(S[k:kend])
HIST = open('js/data/routes_hist.js').read()
hist_idx = set(int(x) for m in re.finditer(r'"routes":\[([\d,]*)\]', HIST) for x in m.group(1).split(',') if x)
LON0, LAT1 = BBOX['lonMin'], BBOX['latMax']; GW = int(round((BBOX['lonMax'] - LON0) / RES)); GH = int(round((LAT1 - BBOX['latMin']) / RES))
cell = lambda la, lo: (int((LAT1 - la) / RES), int((lo - LON0) / RES))
ctr = lambda r, c: (LAT1 - (r + 0.5) * RES, LON0 + (c + 0.5) * RES)
inside = lambda la, lo: BBOX['latMin'] < la < BBOX['latMax'] and BBOX['lonMin'] < lo < BBOX['lonMax']
land = land_mask(RES).astype(bool)
# montagne (densité des sprites de relief)
R = open('js/data/relief.js').read(); a = R.index('export const MOUNTS = ') + 22; MO = json.loads(R[a:R.index(';\n', a)])
cnt = np.zeros((GH, GW), np.float32)
for lon, lat, al, ch in MO:
    if inside(lat, lon): r, c = cell(lat, lon); cnt[r, c] += al
M = cv2.GaussianBlur(cnt, (0, 0), 5); M = np.clip(M / (np.percentile(M[land], 97) + 1e-6), 0, 1)
# routes actuelles
g = json.load(open('/tmp/geo/ne_10m_roads.geojson'))['features']; WT = {'Major Highway': 1.0, 'Secondary Highway': 1.25, 'Road': 1.6, 'Beltway': 1.2, 'Bypass': 1.3, 'Unknown': 1.9, 'Track': 2.5}
RD = np.full((GH, GW), 99.0, np.float32)
for f in g:
    t = f['properties'].get('type')
    if t == 'Ferry Route': continue
    w = WT.get(t, 1.9); geoms = f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiLineString' else [f['geometry']['coordinates']]
    for ln in geoms:
        pts = np.array([[(lo - LON0) / RES, (LAT1 - la) / RES] for lo, la in ln if inside(la, lo)], np.float32)
        if len(pts) < 2: continue
        tmp = np.zeros((GH, GW), np.uint8); cv2.polylines(tmp, [pts.astype(np.int32)], False, 1, 1); m = tmp > 0; RD[m] = np.minimum(RD[m], w)
COST = np.where(RD < 90, RD * (1 + 0.5 * M), 6.0 * (1 + 4.0 * M)).astype(np.float32); COST[~land] = 400.0
print('routes tracées sur la grille :', int((RD < 90).sum()), 'cases')
def seg_len(pts): return sum(math.hypot((p[0] - q[0]) * 1.0, (p[1] - q[1]) * math.cos(math.radians((p[0] + q[0]) / 2))) for p, q in zip(pts, pts[1:]))
def route(u, v):
    A, B = SITES[u], SITES[v]
    if not (inside(A['lat'], A['lon']) and inside(B['lat'], B['lon'])): return None
    r0, c0 = cell(A['lat'], A['lon']); r1, c1 = cell(B['lat'], B['lon']); pad = 40
    ra, rb = max(0, min(r0, r1) - pad), min(GH, max(r0, r1) + pad); ca, cb = max(0, min(c0, c1) - pad), min(GW, max(c0, c1) + pad)
    sub = COST[ra:rb, ca:cb]
    try: path, cost = route_through_array(sub, (r0 - ra, c0 - ca), (r1 - ra, c1 - ca), fully_connected=True, geometric=True)
    except Exception: return None
    arr = np.array([[p[1] + ca, p[0] + ra] for p in path], np.float32).reshape(-1, 1, 2)
    ap = cv2.approxPolyDP(arr, 0.9, False).reshape(-1, 2)
    pts = [list(ctr(int(y), int(x))) for x, y in ap]; pts[0] = [A['lat'], A['lon']]; pts[-1] = [B['lat'], B['lon']]
    pts = [[round(p[0], 3), round(p[1], 3)] for p in pts]
    straight = seg_len([[A['lat'], A['lon']], [B['lat'], B['lon']]]); L = seg_len(pts)
    if L > straight * 2.3 + 0.3: return None
    return pts
SKIPK = {'mer'}
def km_deg(la, lo, la2, lo2): return math.hypot(la - la2, (lo - lo2) * math.cos(math.radians((la + la2) / 2)))
idx = [(ii, r) for ii, r in enumerate(ROADS) if r[2] == 'land' and len(r) == 4 and ii not in hist_idx and SITES[r[0]]['kind'] != 'pont' and SITES[r[1]]['kind'] != 'pont']
print('liaisons à retracer :', len(idx), 'sur', sum(1 for r in ROADS if r[2] == 'land'), '(les autres : tracé historique, ponts)')
# index spatial des lieux
SL = [(s['lat'], s['lon'], n) for n, s in enumerate(SITES) if s['kind'] not in SKIPK and s['kind'] != 'pont']
def near_sites(pts, u, v, rad=0.085):
    out = []
    for n_, (la, lo, n) in enumerate(SL):
        if n in (u, v): continue
        best = (9, 0); acc = 0.0
        for p, q in zip(pts, pts[1:]):
            dx, dy = q[1] - p[1], q[0] - p[0]; L2 = dx * dx + dy * dy
            t = 0 if L2 == 0 else max(0, min(1, ((lo - p[1]) * dx + (la - p[0]) * dy) / L2))
            d = km_deg(la, lo, p[0] + dy * t, p[1] + dx * t)
            if d < best[0]: best = (d, acc + t * math.sqrt(L2))
            acc += math.sqrt(L2)
        if best[0] < rad: out.append((best[1], n))
    return [n for _, n in sorted(out)]
newR = {}; failed = 0; split = 0; dropped = 0; edges = {}
for ii, r in enumerate(ROADS): edges[(min(r[0], r[1]), max(r[0], r[1]), r[2])] = ii
results = {}
for ii, r in idx:
    pts = route(r[0], r[1])
    if pts is None: failed += 1; continue
    results[ii] = pts
print('retracées :', len(results), '| gardées droites (échec/détour) :', failed)
# découpe en étapes si on passe près d'un autre lieu
out = []; used = set(); added = {}
def sub_path(pts, a, b):
    A, B = SITES[a], SITES[b]
    def pos(s):
        best = (9, 0)
        for t, p in enumerate(pts):
            d = km_deg(s['lat'], s['lon'], p[0], p[1])
            if d < best[0]: best = (d, t)
        return best[1]
    ia, ib = pos(A), pos(B)
    if ia > ib: ia, ib = ib, ia; seg = pts[ia:ib + 1][::-1]
    else: seg = pts[ia:ib + 1]
    seg = [list(p) for p in seg] or [[A['lat'], A['lon']], [B['lat'], B['lon']]]
    seg[0] = [A['lat'], A['lon']]; seg[-1] = [B['lat'], B['lon']]
    if len(seg) < 2: seg = [[A['lat'], A['lon']], [B['lat'], B['lon']]]
    return seg
keep_map = {}
final = []
exist = {(min(r[0], r[1]), max(r[0], r[1])) for r in ROADS if r[2] == 'land'}
for ii, r in enumerate(ROADS):
    if ii not in results: final.append((ii, r)); continue
    pts = results[ii]; u, v = r[0], r[1]
    mids = near_sites(pts, u, v)
    chain = [u] + mids[:4] + [v]
    if len(chain) > 2: split += 1
    for x, y in zip(chain, chain[1:]):
        key = (min(x, y), max(x, y))
        sp = pts if len(chain) == 2 else sub_path(pts, x, y)
        if key in exist and key != (min(u, v), max(u, v)):
            if key in added or any(rr[0] == x and rr[1] == y or rr[0] == y and rr[1] == x for _, rr in final): continue   # liaison existante : on garde la sienne
        if key in added: continue
        added[key] = 1; ln = round(seg_len(sp), 3)
        final.append((ii if len(chain) == 2 else None, [x, y, 'land', ln, sp]))
        exist.add(key)
# dédoublonnage : une seule liaison par couple
seen = {}; res = []
for ii, r in final:
    key = (min(r[0], r[1]), max(r[0], r[1]), r[2])
    if key in seen:
        if len(r) > 4 and len(res[seen[key]][1]) == 4: res[seen[key]] = (res[seen[key]][0], r)
        continue
    seen[key] = len(res); res.append((ii, r))
dropped = len(ROADS) - len(res)
print('coupées en étapes (lieu proche) :', split, '| liaisons au total :', len(ROADS), '->', len(res), '(supprimées/fusionnées :', dropped, ')')
json.dump({'retracees': len(results), 'etapes': split, 'avant': len(ROADS), 'apres': len(res)}, open('/tmp/real_roads_report.json', 'w'))
if APPLY:
    old2new = {}; new = []
    for n_, (ii, r) in enumerate(res):
        new.append(r)
        if ii is not None: old2new[ii] = n_
    open('js/data/sites.js', 'w').write(S[:k] + json.dumps(new, separators=(',', ':'), ensure_ascii=False) + S[kend:])
    def rep(m): return '"routes":[' + ','.join(str(old2new[int(x)]) for x in m.group(1).split(',') if x and int(x) in old2new) + ']'
    open('js/data/routes_hist.js', 'w').write(re.sub(r'"routes":\[([\d,]*)\]', rep, HIST))
    print('écrit : sites.js', len(new), 'routes ; routes_hist.js remappé')
