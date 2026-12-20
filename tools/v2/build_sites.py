#!/usr/bin/env python3
"""v2 : génère js/data/sites.js depuis tools/v2/cities.txt (Mercator, masque raster des terres).
Usage : python3 tools/v2/build_sites.py"""
import json, math, re, collections, unicodedata
import numpy as np
from scipy.spatial import Delaunay
from common import *

RES = 0.05
MASK = land_mask(RES)
MH, MW = MASK.shape


def is_land(pts):
    """pts (n,2) en (lon,lat)"""
    pts = np.asarray(pts, float)
    c = ((pts[:, 0] - BBOX["lonMin"]) / RES).astype(int)
    r = ((BBOX["latMax"] - pts[:, 1]) / RES).astype(int)
    ok = (c >= 0) & (c < MW) & (r >= 0) & (r < MH)
    out = np.zeros(len(pts), bool)
    out[ok] = MASK[r[ok], c[ok]]
    return out


# ---- côtes en unités projetées
src = (ROOT / "js/data/land.js").read_text(encoding="utf8")
rings = json.loads(re.search(r"LAND_RINGS = (\[.*\]);", src, re.S).group(1))
segs = []
for r in rings:
    pr = [project(la, lo) for lo, la in r]
    for i in range(len(r)):
        a, b = r[i], r[(i + 1) % len(r)]
        edge = (a[0] == b[0] and a[0] in (BBOX["lonMin"], BBOX["lonMax"])) or (a[1] == b[1] and a[1] in (BBOX["latMin"], BBOX["latMax"]))
        if not edge: segs.append((pr[i], pr[(i + 1) % len(r)]))
SEG = np.array(segs, float)


def nearest_on_coast(x, y):
    a, b = SEG[:, 0], SEG[:, 1]
    ab = b - a; ap = np.array([x, y]) - a
    t = np.clip((ap * ab).sum(1) / np.maximum((ab * ab).sum(1), 1e-12), 0, 1)
    q = a + ab * t[:, None]
    d = np.hypot(q[:, 0] - x, q[:, 1] - y)
    i = int(d.argmin())
    return float(d[i]), q[i]


# ---- fleuves (barrières : les grands fleuves seulement)
rs = (ROOT / "js/data/relief.js").read_text(encoding="utf8")
RIVERS = [r for r in json.loads(re.search(r"export const RIVERS = (\[.*?\]);\n", rs, re.S).group(1)) if r.get("major") and len(r["pts"]) >= 8]
RIVER_PTS = [[project(la, lo) for la, lo in r["pts"]] for r in RIVERS]


def seg_hit(a, b, c, d):
    r = (b[0] - a[0], b[1] - a[1]); s_ = (d[0] - c[0], d[1] - c[1])
    den = r[0] * s_[1] - r[1] * s_[0]
    if abs(den) < 1e-12: return None
    t = ((c[0] - a[0]) * s_[1] - (c[1] - a[1]) * s_[0]) / den
    u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den
    return t if 0.02 < t < 0.98 and 0 <= u <= 1 else None


def river_hits(pa, pb):
    hits = []
    for ri, pts in enumerate(RIVER_PTS):
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        if max(xs) < min(pa[0], pb[0]) or min(xs) > max(pa[0], pb[0]) or max(ys) < min(pa[1], pb[1]) or min(ys) > max(pa[1], pb[1]): continue
        for k in range(len(pts) - 1):
            t = seg_hit(pa, pb, pts[k], pts[k + 1])
            if t is not None: hits.append((ri, t, (pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1]))))
    hits.sort(key=lambda h: h[1])
    return hits


KINDS = {"FA": "ferme", "PL": "plantation", "MI": "mine", "SE": "saline", "PE": "perles", "FO": "foret"}
SPECS = {"sp", "co", "si", "ho", "ge", "sa", "ri", "cs", "in", "sl", "pe", "cn", "te", "el", "me", "op", "sf", "th", "po", "ca", "ja", "fu", "en", "nm", "cl", "sw"}


def slug(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")


sites = []; seen = set()
for line in (ROOT / "tools/v2/cities.txt").read_text(encoding="utf8").splitlines():
    if not line.strip() or line.startswith("#"): continue
    p = [x.strip() for x in line.split("|")]
    name, lat, lon, tier = p[0], float(p[1]), float(p[2]), int(p[3])
    opts = p[5].split() if len(p) > 5 else []
    sid = slug(name); k = 2
    while sid in seen: sid = f"{slug(name)}_{k}"; k += 1
    seen.add(sid)
    sites.append(dict(id=sid, name=name, lat=lat, lon=lon, tier=tier, polity="-",
        kind=next((KINDS[o] for o in opts if o in KINDS), "ville"), spec=next((o for o in opts if o in SPECS), None),
        fort="FF" if "FF" in opts else ("F" if "F" in opts else None), post="T" in opts, port="B" in opts))

# ---- recalage sur la terre
pts = np.array([[s["lon"], s["lat"]] for s in sites])
land = is_land(pts)
for i, s in enumerate(sites):
    if land[i]: continue
    x, y = project(s["lat"], s["lon"])
    d, q = nearest_on_coast(x, y)
    placed = None
    for step in (0.03, 0.06, 0.1, 0.2):
        for k in range(16):
            ang = k * math.pi / 8
            la, lo = unproject(q[0] + step * math.cos(ang), q[1] + step * math.sin(ang))
            if is_land([[lo, la]])[0]: placed = (la, lo); break
        if placed: break
    if placed: s["lat"], s["lon"] = round(placed[0], 3), round(placed[1], 3)
    else: print("non recalé", s["name"])

P = np.array([project(s["lat"], s["lon"]) for s in sites])
n = len(sites)
for i, s in enumerate(sites):
    d, _ = nearest_on_coast(*P[i])
    s["coast_d"] = d
    s["coastal"] = d < 0.35 or (s["port"] and d < 1.8)

D = np.hypot(P[:, None, 0] - P[None, :, 0], P[:, None, 1] - P[None, :, 1])


def dist(u, v): return float(D[u, v])


def land_fraction(u, v, samples=14, a=0.08):
    ts = np.linspace(a, 1 - a, samples)
    ll = np.array([[sites[u]["lon"] + t * (sites[v]["lon"] - sites[u]["lon"]), sites[u]["lat"] + t * (sites[v]["lat"] - sites[u]["lat"])] for t in ts])
    return float(is_land(ll).mean())


# ---- routes terrestres
tri = Delaunay(P)
edges = set()
for sm in tri.simplices:
    for a in range(3):
        edges.add(tuple(sorted((int(sm[a]), int(sm[(a + 1) % 3])))))
cand = {}
for (u, v) in edges:
    d = dist(u, v)
    if d > 9: continue
    if land_fraction(u, v) >= 0.88: cand[(u, v)] = d


def blocked(u, v, rng):
    d = D[u, v]
    if rng:
        m = np.maximum(D[u], D[v]) < d * 0.999
    else:
        mid = (P[u] + P[v]) / 2
        m = np.hypot(P[:, 0] - mid[0], P[:, 1] - mid[1]) < d / 2 * 0.999
    m[u] = m[v] = False
    return bool(m.any())


kept = set()
for (u, v), d in cand.items():
    cz = sites[u]["coast_d"] < 2.2 and sites[v]["coast_d"] < 2.2
    if d > (3.2 if cz else 3.0): continue
    if not blocked(u, v, rng=not cz): kept.add((u, v))


def components(edge_set, count):
    parent = list(range(count))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x
    for u, v in edge_set: parent[find(u)] = find(v)
    return find


class UF:
    def __init__(self, k): self.p = list(range(k))
    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]; x = self.p[x]
        return x
    def union(self, a, b): self.p[self.find(a)] = self.find(b)


HITS = {e: river_hits(tuple(P[e[0]]), tuple(P[e[1]])) for e in set(cand)}


def edge_score(e):
    u, v = e
    sc = (5 - sites[u]["tier"]) + (5 - sites[v]["tier"])
    if sites[u]["kind"] == "ville" and sites[v]["kind"] == "ville": sc += 3
    return sc


accepted = {}
chosen = {e for e in kept if not HITS[e]}
for e in sorted((e for e in kept if HITS[e]), key=lambda e: -edge_score(e)):
    ok = all(all(math.hypot(pt[0] - q[0], pt[1] - q[1]) >= 2.6 for q in accepted.get(ri, [])) for ri, _, pt in HITS[e])
    if ok:
        chosen.add(e)
        for ri, _, pt in HITS[e]: accepted.setdefault(ri, []).append(pt)
uf = UF(n)
for u, v in chosen: uf.union(u, v)
for e, d in sorted(cand.items(), key=lambda kv: kv[1]):
    if uf.find(e[0]) != uf.find(e[1]):
        chosen.add(e); uf.union(*e)
kept = chosen
print("liaisons avec fleuve :", sum(1 for e in kept if HITS.get(e)))
land_roads = sorted(kept)

# ---- routes maritimes
ports = [i for i, s in enumerate(sites) if s["coastal"] and s["kind"] == "ville" and (s["port"] or s["post"] or s["tier"] <= 2)]
pset = set(ports)
SEAOK = {}
def seaok(i, j):
    k = (min(i, j), max(i, j))
    if k not in SEAOK: SEAOK[k] = land_fraction(i, j, 20) <= 0.18
    return SEAOK[k]
sea = set()
for i in ports:
    opts = sorted((D[i, j], j) for j in ports if j != i and 0.9 <= D[i, j] <= 8.0 and (min(i, j), max(i, j)) not in kept)
    taken = 0
    for d, j in opts:
        if not seaok(i, j): continue
        red = any(k not in (i, j) and max(D[i, k], D[j, k]) < d * 0.95 and seaok(i, k) and seaok(j, k) for k in ports if D[i, k] < d)
        if red: continue
        sea.add((min(i, j), max(i, j))); taken += 1
        if taken >= 2: break
print("routes maritimes locales :", len(sea))

# rattachement des îles et masses isolées par mer, sans limite de distance
while True:
    find = components(set(kept) | sea, n)
    roots = {find(i) for i in range(n)}
    if len(roots) == 1: break
    pairs = sorted((D[i, j], i, j) for i in ports for j in ports if i < j and find(i) != find(j))
    done = False
    for d, i, j in pairs[:4000]:
        if land_fraction(i, j, 24) <= 0.4:
            sea.add((i, j)); done = True; break
    if not done: break

find = components(set(kept) | sea, n)
root0 = find(0)
for i in range(n):
    if find(i) != root0:
        j = min((k for k in range(n) if find(k) == root0), key=lambda k: D[i, k])
        if land_fraction(i, j, 20) > 0.5 and sites[i]["coastal"] and sites[j]["coastal"]: sea.add((min(i, j), max(i, j)))
        else: kept.add((min(i, j), max(i, j)))
        find = components(set(kept) | sea, n); root0 = find(0)
land_roads = sorted(kept)
orph = [sites[i]["name"] for i in range(n) if find(i) != root0]
if orph: print("ATTENTION lieux non reliés :", orph)


def start_building(s):
    if s["fort"] == "FF": return "fortress"
    if s["fort"] == "F": return "fort"
    if s["post"]: return "tradingPost"
    if s["kind"] != "ville": return "none"
    return {1: "city", 2: "town", 3: "village", 4: "none"}[s["tier"]]


out_sites = [dict(id=s["id"], name=s["name"], lat=round(s["lat"], 3), lon=round(s["lon"], 3), kind=s["kind"], coastal=bool(s["coastal"]),
                  port=bool(s["port"] or s["post"]), spec=s["spec"], polity=None, building=start_building(s), tier=s["tier"]) for s in sites]

bridges = []
used = {s["name"] for s in out_sites}
ville_idx = [i for i, s in enumerate(sites) if s["kind"] == "ville"]
VP = P[ville_idx]


def bridge_at(ri, pt):
    for rj, bx, by, bi in bridges:
        if rj == ri and math.hypot(bx - pt[0], by - pt[1]) < 0.7: return bi
    near = ville_idx[int(np.hypot(VP[:, 0] - pt[0], VP[:, 1] - pt[1]).argmin())]
    base = sites[near]["name"]
    for pat in ("Pont de {}", "Passage de {}", "Gué de {}", "Pont du {} II"):
        name = pat.format(base)
        if name not in used: break
    used.add(name)
    la, lo = unproject(*pt)
    bi = len(out_sites)
    out_sites.append(dict(id=slug(name) + f"_{bi}", name=name, lat=round(la, 3), lon=round(lo, 3), kind="pont", coastal=False, port=False,
                          spec=None, polity=None, building="none", tier=3, river=RIVERS[ri]["name"]))
    bridges.append((ri, pt[0], pt[1], bi))
    return bi


def rlen(a, b):
    A, B = out_sites[a], out_sites[b]
    return round(km(A["lat"], A["lon"], B["lat"], B["lon"]) / 111, 3)


roads = []
for u, v in land_roads:
    chain = [u] + [bridge_at(ri, pt) for ri, t, pt in river_hits(tuple(P[u]), tuple(P[v]))] + [v]
    clean = [chain[0]]
    for x in chain[1:]:
        if x != clean[-1]: clean.append(x)
    for a, b in zip(clean, clean[1:]): roads.append([a, b, "land", rlen(a, b)])
roads += [[u, v, "sea", rlen(u, v)] for u, v in sorted(sea)]
print(len(bridges), "ponts")

js = ("// Généré par tools/v2/build_sites.py à partir de tools/v2/cities.txt — ne pas modifier à la main.\n"
      f"export const SITES = {json.dumps(out_sites, ensure_ascii=False, separators=(',', ':'))};\n"
      f"export const ROADS = {json.dumps(roads, separators=(',', ':'))};\n")
(ROOT / "js/data/sites.js").write_text(js, encoding="utf8")
deg = np.zeros(n, int)
for u, v in land_roads: deg[u] += 1; deg[v] += 1
print(f"{n} lieux ({sum(1 for s in sites if s['kind']=='ville')} villes), {len(land_roads)} routes terrestres, {len(sea)} maritimes, ports {len(ports)}, degré moyen {deg.mean():.2f}")
print(collections.Counter(s["kind"] for s in out_sites))
