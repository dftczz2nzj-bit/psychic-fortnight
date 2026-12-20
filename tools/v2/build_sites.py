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

# ---- régions enclavées : reliées de l'intérieur, avec seulement quelques accès vers l'extérieur
ENCLAVES = [
    ("Tibet", [(36.5, 79.5), (36.5, 96), (31, 99), (28.2, 97), (28.0, 92), (28.4, 86), (30, 80.5)], [(27.6, 88.8), (30.8, 98.2), (36, 96.3)]),
    ("Cachemire", [(36.2, 73.3), (36.2, 79), (32.6, 79), (32.6, 75.5), (33.5, 73.3)], [(34.3, 73.4), (33.2, 75.3)]),
    ("Népal", [(30.2, 80), (30.2, 88.3), (27.0, 88.3), (27.0, 80)], [(26.9, 83.8), (26.9, 86.6)]),
    ("Bhoutan", [(28.6, 88.5), (28.6, 92.8), (26.6, 92.8), (26.6, 88.5)], [(26.7, 90.2), (28.1, 89.6)]),
    ("Pamir", [(39.8, 70), (39.8, 75.6), (36.4, 75.6), (36.4, 70)], [(36.8, 69.9), (38.9, 75.4)]),
    ("Guizhou", [(28.8, 104.6), (28.8, 109.2), (25.2, 109.2), (25.2, 104.6)], [(27.6, 109.3), (28.7, 106.0)]),
    ("Sichuan", [(32.8, 102.2), (32.8, 108.6), (28.2, 108.6), (28.2, 102.2)], [(33.0, 106.8), (30.8, 109.0), (27.8, 103.2)]),
    ("Yunnan", [(27.6, 98.2), (27.6, 103.6), (21.8, 103.6), (21.8, 98.2)], [(27.2, 102.0), (24.0, 104.5), (22.3, 103.3)]),
    ("Haut plateau éthiopien", [(14.5, 36.2), (14.5, 40.8), (7.8, 40.8), (7.8, 36.2)], [(14.6, 39.0), (9.2, 41.2)]),
]


def in_poly(lat, lon, poly):
    c = False
    for i in range(len(poly)):
        (y1, x1), (y2, x2) = poly[i], poly[(i + 1) % len(poly)]
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1: c = not c
    return c


enclave_of = [set() for _ in range(n)]
for ei, (nm, poly, _) in enumerate(ENCLAVES):
    for i, s in enumerate(sites):
        if in_poly(s["lat"], s["lon"], poly): enclave_of[i].add(ei)
forbidden = set()
for ei, (nm, poly, passes) in enumerate(ENCLAVES):
    cross = [e for e in cand if (ei in enclave_of[e[0]]) != (ei in enclave_of[e[1]])]
    keep_e = set()
    for la, lo in passes:
        pp = np.array(project(la, lo))
        best = min((e for e in cross if e not in keep_e), key=lambda e: np.hypot(*((P[e[0]] + P[e[1]]) / 2 - pp)), default=None)
        if best: keep_e.add(best)
    for e in cross:
        if e not in keep_e: forbidden.add(e)
    print(f"{nm}: {sum(1 for i in range(n) if ei in enclave_of[i])} lieux, {len(keep_e)} accès sur {len(cross)} liaisons possibles")
for e in forbidden: cand.pop(e, None)


def is_forbidden(u, v):
    a = enclave_of[u] ^ enclave_of[v]
    if not a: return False
    return (min(u, v), max(u, v)) not in cand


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

# ---- réseau maritime : une ligne de cabotage qui suit la côte (tous les ports) + quelques nœuds de grandes traversées
import cv2
from skimage.graph import route_through_array
WRES = 0.1
WL = land_mask(WRES)
WATER = ~WL
GH, GW = WL.shape
NLAB, LAB = cv2.connectedComponents(WATER.astype(np.uint8), connectivity=4)


def cell(lat, lon):
    return int((BBOX["latMax"] - lat) / WRES), int((lon - BBOX["lonMin"]) / WRES)


def water_cell(lat, lon, maxr=25):
    r0, c0 = cell(lat, lon)
    best = None
    for rad in range(0, maxr):
        for dr in range(-rad, rad + 1):
            for dc in range(-rad, rad + 1):
                if max(abs(dr), abs(dc)) != rad: continue
                r, c = r0 + dr, c0 + dc
                if 0 <= r < GH and 0 <= c < GW and WATER[r, c]:
                    d = dr * dr + dc * dc
                    if best is None or d < best[0]: best = (d, r, c)
        if best: return best[1], best[2]
    return None


# anneaux de côte avec abscisse curviligne
RING_P = [[project(la, lo) for lo, la in r] for r in rings]
RING_CUM = []
for pr in RING_P:
    cum = [0.0]
    for i in range(len(pr)):
        a_, b_ = pr[i], pr[(i + 1) % len(pr)]
        cum.append(cum[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
    RING_CUM.append(cum)
SEGR = []
for ri, r in enumerate(rings):
    for i in range(len(r)):
        a_, b_ = r[i], r[(i + 1) % len(r)]
        edge = (a_[0] == b_[0] and a_[0] in (BBOX["lonMin"], BBOX["lonMax"])) or (a_[1] == b_[1] and a_[1] in (BBOX["latMin"], BBOX["latMax"]))
        if not edge: SEGR.append((ri, i))
SEGA = np.array([[RING_P[ri][i], RING_P[ri][(i + 1) % len(RING_P[ri])]] for ri, i in SEGR], float)


def ring_pos(x, y):
    a_, b_ = SEGA[:, 0], SEGA[:, 1]
    ab = b_ - a_; ap = np.array([x, y]) - a_
    t = np.clip((ap * ab).sum(1) / np.maximum((ab * ab).sum(1), 1e-12), 0, 1)
    q = a_ + ab * t[:, None]
    d = np.hypot(q[:, 0] - x, q[:, 1] - y)
    k = int(d.argmin())
    ri, i = SEGR[k]
    return ri, RING_CUM[ri][i] + t[k] * (RING_CUM[ri][i + 1] - RING_CUM[ri][i])


HUBS = ["Constantinople", "Trébizonde", "Alexandrie", "Djeddah", "Aden", "Mogadiscio", "Mombasa", "Kilwa", "Bassorah", "Ormuz", "Mascate",
        "Surat", "Goa", "Calicut", "Colombo", "Pulicat", "Satgaon", "Pegu", "Aceh", "Malacca", "Ayutthaya", "Saïgon", "Hué", "Banten", "Surabaya",
        "Makassar", "Ternate", "Brunei", "Manille", "Canton", "Quanzhou", "Ningbo", "Pusan", "Hakata", "Nagasaki", "Ōsaka", "Edo"]
NODES = """Mer Rouge|20.5|38.5
Bab el-Mandeb|12.6|43.4
Socotra|12.3|55.0
Côte des Somalis|1.5|46.5
Côte swahilie|-4.5|41.8
Golfe Persique|27.3|51.5
Mer d'Oman|23.5|60.5
Mer d'Arabie|15.0|64.5
Côte du Gujarat|20.5|69.0
Maldives|5.0|74.0
Sud de Ceylan|5.5|80.5
Golfe du Bengale|14.0|87.5
Bengale nord|20.0|89.5
Mer d'Andaman|11.5|95.0
Détroit de Malacca|4.5|99.5
Golfe de Siam|9.5|101.5
Mer de Natuna|4.0|108.5
Détroit de la Sonde|-6.0|105.8
Mer de Java|-6.0|113.5
Détroit de Makassar|-2.0|117.5
Mer de Banda|-4.5|127.0
Mer de Célèbes|3.0|122.5
Mer de Chine méridionale|14.5|114.0
Golfe du Tonkin|19.5|107.5
Détroit de Taïwan|24.5|119.5
Mer de Chine orientale|29.0|124.5
Détroit de Corée|34.2|129.2
Mer du Japon|39.0|134.0
Pacifique japonais|33.5|137.5""".splitlines()
hubs = []
for h in NODES:
    nm, la, lo = h.split("|"); la, lo = float(la), float(lo)
    if is_land([[lo, la]])[0]:
        done = False
        for d in np.arange(0.1, 2.5, 0.1):
            for ang in range(0, 360, 30):
                la2 = la + d * math.sin(math.radians(ang)); lo2 = lo + d * math.cos(math.radians(ang))
                if not is_land([[lo2, la2]])[0]: la, lo, done = la2, lo2, True; break
            if done: break
    hubs.append((nm, round(la, 3), round(lo, 3)))
H = len(hubs)
NA = np.vstack([P, np.array([project(la, lo) for _, la, lo in hubs])])
LL = [(s["lat"], s["lon"]) for s in sites] + [(la, lo) for _, la, lo in hubs]
N = n + H
DA = np.hypot(NA[:, None, 0] - NA[None, :, 0], NA[:, None, 1] - NA[None, :, 1])
hid = list(range(n, N))
idx = {s["name"]: i for i, s in enumerate(sites) if s["kind"] == "ville"}
hub_idx = [idx[h] for h in HUBS if h in idx]
hubset = set(hub_idx)
for h in hub_idx: sites[h]["hub"] = True


def lab_of(i):
    wc = water_cell(*LL[i])
    return int(LAB[wc]) if wc else -1


def clear(i, j, thr=0.03, a=0.06):
    d = DA[i, j]
    k = int(max(16, d * 5))
    ts = np.linspace(a, 1 - a, k)
    ll = np.array([[LL[i][1] + t * (LL[j][1] - LL[i][1]), LL[i][0] + t * (LL[j][0] - LL[i][0])] for t in ts])
    return float(is_land(ll).mean()) <= thr


sea = set(); seakind = {}
def add_sea(i, j, kind="sea"):
    e = (min(i, j), max(i, j)); sea.add(e)
    if seakind.get(e) != "ocean": seakind[e] = kind


NLABEL = {i: lab_of(i) for i in hid}
node_labels = set(NLABEL.values())

# 1. réseau des nœuds : voisinage relatif, puis deux liaisons au moins par nœud, puis connexité
cl = {}
for i in hid:
    for j in hid:
        if i < j and NLABEL[i] == NLABEL[j] and DA[i, j] <= 20 and clear(i, j, 0.02): cl[(i, j)] = DA[i, j]
for (i, j), d in cl.items():
    if not any(k not in (i, j) and max(DA[i, k], DA[j, k]) < d * 0.999 and (min(i, k), max(i, k)) in cl and (min(j, k), max(j, k)) in cl for k in hid):
        add_sea(i, j, "ocean")


def ndeg(i): return sum(1 for e in sea if i in e)
for i in hid:
    for d, j in sorted((DA[i, j], j) for j in hid if j != i and NLABEL[j] == NLABEL[i] and (min(i, j), max(i, j)) not in sea):
        if ndeg(i) >= 2: break
        if d <= 25: add_sea(i, j, "ocean")
while True:
    f = components(sea, N)
    comp = collections.defaultdict(list)
    for i in hid: comp[f(i)].append(i)
    cs = [c for c in comp.values()]
    if len(cs) <= 1: break
    best = min(((DA[i, j], i, j) for c1 in cs for c2 in cs if c1 is not c2 for i in c1 for j in c2 if NLABEL[i] == NLABEL[j]), default=None)
    if best is None: break
    add_sea(best[1], best[2], "ocean")
print("nœuds de navigation :", H, "| liaisons entre nœuds :", len(sea))

# 2. cabotage : on trie les ports le long de chaque anneau de côte et on relie les voisins
def wdist(i):  # distance (°) jusqu'à l'eau libre la plus proche
    wc = water_cell(*LL[i], maxr=40)
    if not wc: return 99
    r0, c0 = cell(*LL[i])
    return math.hypot(wc[0] - r0, wc[1] - c0) * WRES


coastal = []
for i, s_ in enumerate(sites):
    if s_["coastal"] and s_["kind"] == "ville":
        if wdist(i) <= (1.2 if i in hubset else 0.65): coastal.append(i)
        else:
            s_["coastal"] = False; s_["port"] = False
            print("pas de port (trop dans les terres) :", s_["name"], round(wdist(i), 2), "hub" if i in hubset else "")
for i in coastal: sites[i]["port"] = True
info = {}
for i in coastal:
    wc = water_cell(*LL[i])
    if not wc: continue
    ri, pos = ring_pos(*P[i])
    info[i] = (ri, pos, int(LAB[wc]))
byring = collections.defaultdict(list)
for i, (ri, pos, lab) in info.items(): byring[ri].append((pos, i))
GMAX = 9.0
chains = []
for ri, lst in byring.items():
    lst.sort()
    total = RING_CUM[ri][-1]
    if len(lst) == 1:
        i = lst[0][1]
        chains.append(([i], True))
        continue
    cur = [lst[0][1]]
    for (p0, i0), (p1, i1) in zip(lst, lst[1:]):
        if p1 - p0 <= GMAX and info[i0][2] == info[i1][2]:
            add_sea(i0, i1); cur.append(i1)
        else:
            chains.append((cur, False)); cur = [i1]
    first, last = lst[0], lst[-1]
    if len(lst) >= 3 and total - (last[0] - first[0]) <= GMAX and info[first[1]][2] == info[last[1]][2]:
        add_sea(first[1], last[1])
        # chaîne fermée : la dernière rejoint la première
        if chains and chains[-1][0] and chains[-1][0][0] == first[1]: pass
    chains.append((cur, False))
    # fermeture : si le début et la fin sont reliés, on fusionne pour le rattachement aux nœuds
isle = set()
nlink = 0
for ch, single in chains:
    lab = info[ch[0]][2]
    if lab not in node_labels: continue
    cands = [i for i in ch if i in hubset]
    if not cands: cands = [min(ch, key=lambda i: min(DA[i, j] for j in hid if NLABEL[j] == lab))]
    for i in cands:
        j = min((j for j in hid if NLABEL[j] == lab), key=lambda j: DA[i, j])
        add_sea(i, j, "ocean"); nlink += 1
    if single: isle.add(ch[0])
for i in isle: sites[i]["isle"] = True
print("cabotage :", len(sea), "liaisons au total |", nlink, "rattachements aux nœuds |", len(isle), "îles à un seul port")
ports = coastal

# D. connexité de l'ensemble
cand_land = dict(cand)
while True:
    find = components(set(kept) | sea, N)
    if len({find(i) for i in range(N)}) == 1: break
    best = None
    for i in range(N):
        for j in range(i + 1, N):
            if find(i) != find(j) and (best is None or DA[i, j] < best[0]) and ((i >= n and j >= n) or (i >= n and sites[j]["coastal"]) or (j >= n and sites[i]["coastal"]) or (i < n and j < n and sites[i]["coastal"] and sites[j]["coastal"] and sites[i].get("port") and sites[j].get("port"))) and clear(i, j, 0.5):
                best = (DA[i, j], i, j)
    if best is None:
        # relâche : plus proche paire quelconque
        best = min((DA[i, j], i, j) for i in range(N) for j in range(i + 1, N) if find(i) != find(j) and ((i < n and j < n) or (max(i, j) >= n and sites[min(i, j)].get("port") and min(i, j) < n) or (i >= n and j >= n)))
        add = (best[1], best[2])
        (sea if (best[1] >= n or best[2] >= n) else kept).add((min(add), max(add)))
    else:
        add_sea(best[1], best[2])

# E. plus de culs-de-sac : tout lieu doit avoir au moins deux liaisons
def degree():
    dg = collections.Counter()
    for u, v in set(kept) | sea: dg[u] += 1; dg[v] += 1
    return dg
for rnd in range(4):
    dg = degree(); fixed = 0
    for u in range(N):
        if dg[u] >= 2 or (u < n and sites[u].get("isle")): continue
        links = {v for a, b in set(kept) | sea for v in ((b,) if a == u else (a,) if b == u else ())}
        pick = None
        if u < n:
            opts = sorted((d, e) for e, d in cand.items() if u in e and e not in kept)
            opts = [(d, e) for d, e in opts if (e[0] if e[1] == u else e[1]) not in links and d <= 7]
            if opts: pick = ("land", opts[0][1])
            if pick is None and sites[u]["coastal"]:
                o2 = sorted((DA[u, j], j) for j in range(N) if j != u and j not in links and (j >= n or sites[j].get("port")) and DA[u, j] <= 14 and clear(u, j, 0.1, 0.12))
                if o2: pick = ("sea", (min(u, o2[0][1]), max(u, o2[0][1])))
            if pick is None:
                o3 = sorted((DA[u, j], j) for j in range(n) if j != u and j not in links and DA[u, j] <= 7 and not is_forbidden(u, j) and land_fraction(u, j) >= 0.6)
                if o3: pick = ("land", (min(u, o3[0][1]), max(u, o3[0][1])))
        else:
            o2 = sorted((DA[u, j], j) for j in hid + hub_idx if j != u and j not in links and DA[u, j] <= 22 and clear(u, j, 0.1))
            if not o2: o2 = sorted((DA[u, j], j) for j in hid + hub_idx if j != u and j not in links)
            if o2: pick = ("sea", (min(u, o2[0][1]), max(u, o2[0][1])))
            if pick: seakind[pick[1]] = "ocean"
        if pick:
            (kept if pick[0] == "land" else sea).add(pick[1]); fixed += 1
    print("passe", rnd, ": culs-de-sac corrigés", fixed)
    if not fixed: break
dg = degree()
dead = [(sites[u]["name"] if u < n else hubs[u - n][0]) for u in range(N) if dg[u] < 2]
print("culs-de-sac restants :", len(dead), dead[:30])
land_roads = sorted(kept)
find = components(set(kept) | sea, N)
orph = [u for u in range(N) if find(u) != find(0)]
if orph: print("ATTENTION non reliés :", len(orph))


def start_building(s):
    if s["fort"] == "FF": return "fortress"
    if s["fort"] == "F": return "fort"
    if s["post"]: return "tradingPost"
    if s["kind"] != "ville": return "none"
    return {1: "city", 2: "town", 3: "village", 4: "none"}[s["tier"]]


out_sites = [dict(id=s["id"], name=s["name"], lat=round(s["lat"], 3), lon=round(s["lon"], 3), kind=s["kind"], coastal=bool(s["coastal"]),
                  port=bool(s["port"] or s["post"]), spec=s["spec"], polity=None, building=start_building(s), tier=s["tier"], **({"hub": True} if s.get("hub") else {})) for s in sites]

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
def add_land(u, v):
    chain = [u] + [bridge_at(ri, pt) for ri, t, pt in river_hits(tuple(P[u]), tuple(P[v]))] + [v]
    clean = [chain[0]]
    for x in chain[1:]:
        if x != clean[-1]: clean.append(x)
    for a, b in zip(clean, clean[1:]): roads.append([a, b, "land", rlen(a, b)])
for u, v in land_roads: add_land(u, v)
# deux voisins distincts au minimum pour chaque lieu (les ponts partagés comptaient pour un seul)
for rnd in range(3):
    nb = collections.defaultdict(set)
    for a, b, t, l in roads: nb[a].add(b); nb[b].add(a)
    for u, v in sea: nb[u].add(v); nb[v].add(u)
    fixed = 0
    for u in range(n):
        if len(nb[u]) >= 2 or sites[u].get("isle"): continue
        pool = sorted((DA[u, j], j) for j in range(n) if j != u and j not in nb[u] and DA[u, j] < 12 and sites[j]["kind"] != "mer" and not is_forbidden(u, j))
        pool = [(d, j) for d, j in pool if land_fraction(u, j) > 0.7]
        pick = None
        for d, j in pool:
            hits = river_hits(tuple(P[u]), tuple(P[j]))
            if hits:
                ri, t, pt = hits[0]
                hop = next((bi for rj, bx, by, bi in bridges if rj == ri and math.hypot(bx - pt[0], by - pt[1]) < 0.7), None)
            else:
                hop = j
            if hop is None or hop not in nb[u]:
                pick = j; break
        if pick is None:
            # dernier recours : liaison directe sans pont (fleuve longeant le lieu) vers le plus proche voisin différent
            far = sorted((DA[u, j], j) for j in range(n) if j != u and j not in nb[u] and DA[u, j] < 15 and sites[j]["kind"] != "mer" and land_fraction(u, j) > 0.3)
            if not far: print("pas de solution pour", sites[u]["name"]); continue
            j = far[0][1]; roads.append([u, j, "land", rlen(u, j)]); fixed += 1; continue
        add_land(u, pick); fixed += 1
    if not fixed: break
hub_base = len(out_sites)
for nm, la, lo in hubs:
    out_sites.append(dict(id="mer_" + slug(nm), name=nm, lat=la, lon=lo, kind="mer", coastal=False, port=False, spec=None, polity=None, building="none", tier=4))
def remap(i): return i if i < n else hub_base + (i - n)
def skind(e): return seakind.get(e) or ("ocean" if DA[e[0], e[1]] > 6 else "sea")
roads += [[remap(u), remap(v), skind((u, v)), round(rlen(remap(u), remap(v)) * (2.0 if skind((u, v)) == "ocean" else 1.0), 3)] for u, v in sorted(sea)]
print(len(bridges), "ponts")

# ---- tracés des routes maritimes : plus court chemin DANS L'EAU, qui longe la côte
import cv2
from skimage.graph import route_through_array
WRES = 0.1
WL = land_mask(WRES)
WATER = ~WL
# distance (en cases) à la terre la plus proche
DIST = cv2.distanceTransform(WATER.astype(np.uint8), cv2.DIST_L2, 5)
GH, GW = WL.shape


def cell(lat, lon):
    return int((BBOX["latMax"] - lat) / WRES), int((lon - BBOX["lonMin"]) / WRES)


def center(r, c): return (BBOX["latMax"] - (r + 0.5) * WRES, BBOX["lonMin"] + (c + 0.5) * WRES)


def water_cell(lat, lon, maxr=25):
    r0, c0 = cell(lat, lon)
    best = None
    for rad in range(0, maxr):
        for dr in range(-rad, rad + 1):
            for dc in range(-rad, rad + 1):
                if max(abs(dr), abs(dc)) != rad: continue
                r, c = r0 + dr, c0 + dc
                if 0 <= r < GH and 0 <= c < GW and WATER[r, c]:
                    d = dr * dr + dc * dc
                    if best is None or d < best[0]: best = (d, r, c)
        if best: return best[1], best[2]
    return None


def make_cost(hug):
    cost = np.where(WATER, 1.0, 1e6)
    if hug:  # cabotage : on reste dans une bande à ~0,25° de la côte (sans reproduire ses aspérités)
        cost = cost * (1 + 1.6 * np.abs(np.minimum(DIST, 12) - 2.5)) + np.where(DIST < 1.5, 1.0, 0)
    else:    # traversée : chemin direct en eau libre
        cost = cost + np.where(DIST < 1.5, 0.4, 0)
    return cost


COST = {True: make_cost(True), False: make_cost(False)}


def rdp(pts, tol):
    keep = [0, len(pts) - 1]
    stack = [(0, len(pts) - 1)]
    flags = {0, len(pts) - 1}
    while stack:
        a, b = stack.pop()
        (y1, x1), (y2, x2) = pts[a], pts[b]
        L = math.hypot(y2 - y1, x2 - x1) or 1e-9
        md, mi = 0, None
        for i in range(a + 1, b):
            d = abs((pts[i][1] - x1) * (y2 - y1) - (pts[i][0] - y1) * (x2 - x1)) / L
            if d > md: md, mi = d, i
        if mi is not None and md > tol: flags.add(mi); stack += [(a, mi), (mi, b)]
    return [pts[i] for i in sorted(flags)]


def sea_path(A, B, ocean):
    a = water_cell(A["lat"], A["lon"]); b = water_cell(B["lat"], B["lon"])
    if not a or not b: return None
    try:
        idx, _ = route_through_array(COST[not ocean], a, b, fully_connected=True, geometric=True)
    except Exception:
        return None
    pts = [center(r, c) for r, c in idx]
    pts = rdp(pts, 0.12)
    return [(A["lat"], A["lon"])] + pts[1:-1] + [(B["lat"], B["lon"])]


failed = 0
for r in roads:
    if r[2] not in ("sea", "ocean"): continue
    A, B = out_sites[r[0]], out_sites[r[1]]
    pth = sea_path(A, B, r[2] == "ocean")
    if pth is None: failed += 1; continue
    L = sum(km(pth[i][0], pth[i][1], pth[i + 1][0], pth[i + 1][1]) for i in range(len(pth) - 1)) / 111
    r[3] = round(L * (2.0 if r[2] == "ocean" else 1.0), 3)
    r.append([[round(la, 2), round(lo, 2)] for la, lo in pth])
print("tracés maritimes :", sum(1 for r in roads if len(r) > 4), "| sans tracé :", failed)

js = ("// Généré par tools/v2/build_sites.py à partir de tools/v2/cities.txt — ne pas modifier à la main.\n"
      f"export const SITES = {json.dumps(out_sites, ensure_ascii=False, separators=(',', ':'))};\n"
      f"export const ROADS = {json.dumps(roads, separators=(',', ':'))};\n")
(ROOT / "js/data/sites.js").write_text(js, encoding="utf8")
deg = np.zeros(n, int)
for u, v in land_roads: deg[u] += 1; deg[v] += 1
print(f"{n} lieux ({sum(1 for s in sites if s['kind']=='ville')} villes), {len(land_roads)} routes terrestres, {len(sea)} maritimes, ports {len(ports)}, degré moyen {deg.mean():.2f}")
print(collections.Counter(s["kind"] for s in out_sites))
