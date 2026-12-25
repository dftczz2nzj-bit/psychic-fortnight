"""Cols : après le retracé sur routes réelles, repère les liaisons qui traversent la montagne HORS route (aucun col réel) et les retire
quand un autre chemin existe. Garde toute liaison qui suit une vraie route (col réel). Usage : python3 tools/v2/cols.py [--apply]"""
import sys, json, math, heapq, collections
src = open('tools/v2/real_roads.py').read(); head = src[:src.index('SKIPK =')]; exec(compile(head, 'rr_head', 'exec'))
def sample(r):
    pts = r[4] if len(r) > 4 else [[SITES[r[0]]['lat'], SITES[r[0]]['lon']], [SITES[r[1]]['lat'], SITES[r[1]]['lon']]]
    out = []
    for p, q in zip(pts, pts[1:]):
        n = max(2, int(math.hypot(q[0] - p[0], q[1] - p[1]) / 0.04))
        for t in np.linspace(0, 1, n, endpoint=False): out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out
def stats(r):
    sm = sample(r); on = 0; mm = 0; ok = 0
    for la, lo in sm:
        rr, cc = cell(la, lo)
        if 0 <= rr < GH and 0 <= cc < GW:
            ok += 1; mm += M[rr, cc]
            r0, r1, c0, c1 = max(0, rr - 1), min(GH, rr + 2), max(0, cc - 1), min(GW, cc + 2)
            if (RD[r0:r1, c0:c1] < 90).any(): on += 1
    return (on / ok, mm / ok) if ok else (1, 0)
adj = collections.defaultdict(dict)
for i_, r in enumerate(ROADS): adj[r[0]][r[1]] = (r[3], i_); adj[r[1]][r[0]] = (r[3], i_)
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
cand = []; allm = 0
for i_, r in enumerate(ROADS):
    if r[2] != 'land' or i_ in hist_idx: continue
    on, mm = stats(r)
    if mm > 0.45:
        allm += 1
        if on < 0.5: cand.append((on, mm, i_))
print('liaisons de montagne (densité > 0.45) :', allm, '| dont hors route réelle (< 50 % sur route) :', len(cand))
cand.sort(key=lambda z: (z[0], -z[1])); removed = []
for on, mm, i_ in cand:
    r = ROADS[i_]; u, v = r[0], r[1]
    if len(adj[u]) <= 2 or len(adj[v]) <= 2: continue
    d = alt(u, v, r[3] * 2.5, i_)
    if d is None: continue
    removed.append(i_); del adj[u][v]; del adj[v][u]
print('retirées (autre chemin ≤ 2,5× et ≥ 3 liaisons aux deux bouts) :', len(removed))
print([SITES[ROADS[i_][0]]['name'] + '–' + SITES[ROADS[i_][1]]['name'] for i_ in removed[:20]])
if '--apply' in sys.argv:
    rm = set(removed); keep = [r for i_, r in enumerate(ROADS) if i_ not in rm]; o2n = {}; n_ = 0
    for i_ in range(len(ROADS)):
        if i_ not in rm: o2n[i_] = n_; n_ += 1
    import re
    open('js/data/sites.js', 'w').write(S[:k] + json.dumps(keep, separators=(',', ':'), ensure_ascii=False) + S[kend:])
    rep = lambda m: '"routes":[' + ','.join(str(o2n[int(x)]) for x in m.group(1).split(',') if x and int(x) in o2n) + ']'
    open('js/data/routes_hist.js', 'w').write(re.sub(r'"routes":\[([\d,]*)\]', rep, HIST)); print('écrit', len(keep))
