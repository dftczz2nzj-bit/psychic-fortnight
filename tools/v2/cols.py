"""Cols : repère les liaisons terrestres qui traversent de la haute montagne et ne garde que les meilleurs passages.
Usage : python3 tools/v2/cols.py [--apply]   (sans --apply : rapport seulement). Modifie js/data/sites.js (ROADS)."""
import json, re, sys, math, collections
import numpy as np
S = open('js/data/sites.js').read()
i = S.index('export const SITES = ') + len('export const SITES = '); j = S.index(';\nexport const ROADS')
SITES = json.loads(S[i:j]); k = S.index('export const ROADS = ') + len('export const ROADS = '); ROADS = json.loads(S[k:S.index(';\n', k)])
R = open('js/data/relief.js').read(); a = R.index('export const MOUNTS = ') + 22
MO = json.loads(R[a:R.index(';\n', a)])
RES = 0.1; LO0, LA0, W, H = 20, -12, 1500, 800   # grille 0.1° (lon 20..170, lat -12..68)
M = np.zeros((H, W), np.float32)
for lon, lat, al, ch in MO:
    cx, cy = int((lon - LO0) / RES), int((LA0 + 80 - lat) / RES) - 0
    cy = int((68 - lat) / RES)
    r = 6
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            x, y = cx + dx, cy + dy
            if 0 <= x < W and 0 <= y < H:
                M[y, x] = max(M[y, x], al * math.exp(-(dx * dx + dy * dy) / 12.0))
def sc(u, v):
    A, B = SITES[u], SITES[v]; n = max(8, int(math.hypot(A['lat'] - B['lat'], A['lon'] - B['lon']) / 0.05))
    vals = []
    for t in np.linspace(0, 1, n):
        lat = A['lat'] + (B['lat'] - A['lat']) * t; lon = A['lon'] + (B['lon'] - A['lon']) * t
        x, y = int((lon - LO0) / RES), int((68 - lat) / RES)
        vals.append(M[y, x] if 0 <= x < W and 0 <= y < H else 0)
    vals = np.array(vals); return float(vals.mean()), float(vals.max()), float((vals > 0.6).mean())
land = [(i, r) for i, r in enumerate(ROADS) if r[2] == 'land']
S2 = {i: sc(r[0], r[1]) for i, r in land}
mean = np.array([v[0] for v in S2.values()]); mx = np.array([v[1] for v in S2.values()]); fr = np.array([v[2] for v in S2.values()])
print('liaisons terrestres', len(land), '| moyennes: p50 %.2f p90 %.2f | fraction>0.6: p90 %.2f' % (np.percentile(mean, 50), np.percentile(mean, 90), np.percentile(fr, 90)))
for th in (0.3, 0.4, 0.5):
    print('fraction haute montagne >', th, ':', int((fr > th).sum()))
APPLY = '--apply' in sys.argv
import heapq
adj = collections.defaultdict(dict)
for i, r in enumerate(ROADS): adj[r[0]][r[1]] = (r[3], i); adj[r[1]][r[0]] = (r[3], i)
def alt(u, v, lim, skip):
    dist = {u: 0}; q = [(0, u)]
    while q:
        d, x = heapq.heappop(q)
        if x == v: return d
        if d > dist[x] or d > lim: continue
        for y, (l, ei) in adj[x].items():
            if ei == skip: continue
            nd = d + l
            if nd < dist.get(y, 1e9) and nd <= lim: dist[y] = nd; heapq.heappush(q, (nd, y))
    return None
cand = sorted([i for i, v in S2.items() if v[2] > 0.5 and ROADS[i][3] > 0.6], key=lambda i: -(S2[i][2] * ROADS[i][3]))
removed = []
for i in cand:
    u, v, _, l = ROADS[i][:4]
    if len(adj[u]) <= 2 or len(adj[v]) <= 2: continue
    d = alt(u, v, l * 2.0, i)
    if d is None: continue
    removed.append(i); del adj[u][v]; del adj[v][u]
print('liaisons de haute montagne retirées (alternative ≤ 2× la longueur, degré ≥ 3 aux deux bouts) :', len(removed), 'sur', len(cand))
byreg = collections.Counter()
for i in removed: byreg[(SITES[ROADS[i][0]]['name'], SITES[ROADS[i][1]]['name'])] += 1
print([f'{a}–{b}' for (a, b) in list(byreg)[:25]])
if APPLY:
    rm = set(removed); new = [r for i, r in enumerate(ROADS) if i not in rm]
    open('js/data/sites.js', 'w').write(S[:k] + json.dumps(new, separators=(',', ':'), ensure_ascii=False) + S[S.index(';\n', k):])
    print('sites.js mis à jour :', len(new), 'routes')
