#!/usr/bin/env python3
"""Génère js/data/sites.js à partir de tools/cities.txt et js/data/land.js.

- recale sur la terre les lieux qui tombent dans l'eau ;
- repère les lieux côtiers ;
- construit les routes terrestres : réseau dense près des côtes, clairsemé dans l'intérieur ;
- construit les routes maritimes entre ports.

Usage : python3 tools/build_sites.py
"""
import json, math, re, sys
from pathlib import Path
import numpy as np
from matplotlib.path import Path as MPath
from scipy.spatial import Delaunay

ROOT = Path(__file__).resolve().parent.parent
BBOX = dict(lonMin=58, lonMax=98, latMin=4, latMax=42)
KX = math.cos(math.radians(24))  # facteur de projection est-ouest

# ---------- terres ----------
land_src = (ROOT / "js/data/land.js").read_text(encoding="utf8")
rings = json.loads(re.search(r"LAND_RINGS = (\[.*\]);", land_src, re.S).group(1))
paths = [MPath(np.array(r)) for r in rings]


def is_land(points):
    """points : tableau (n,2) en (lon, lat). Règle pair-impair sur tous les anneaux."""
    pts = np.asarray(points, dtype=float)
    count = np.zeros(len(pts), dtype=int)
    for p in paths:
        count += p.contains_points(pts).astype(int)
    return count % 2 == 1


# segments de côte (hors bords artificiels de la zone)
segments = []
for r in rings:
    for i in range(len(r)):
        a, b = r[i], r[(i + 1) % len(r)]
        on_edge = (
            (a[0] == b[0] and a[0] in (BBOX["lonMin"], BBOX["lonMax"]))
            or (a[1] == b[1] and a[1] in (BBOX["latMin"], BBOX["latMax"]))
        )
        if not on_edge:
            segments.append((a, b))
SEG = np.array(segments, dtype=float)  # (m,2,2)


def nearest_on_coast(lon, lat):
    a, b = SEG[:, 0, :], SEG[:, 1, :]
    ab = b - a
    ap = np.array([lon, lat]) - a
    # distances en espace corrigé
    abk = ab * np.array([KX, 1])
    apk = ap * np.array([KX, 1])
    t = np.clip((apk * abk).sum(1) / np.maximum((abk * abk).sum(1), 1e-12), 0, 1)
    q = a + ab * t[:, None]
    d = np.hypot((q[:, 0] - lon) * KX, q[:, 1] - lat)
    i = int(d.argmin())
    return float(d[i]), q[i]


# ---------- lecture des lieux ----------
KINDS = {"FA": "ferme", "PL": "plantation", "MI": "mine", "SE": "saline", "PE": "perles", "FO": "foret"}
SPECS = {"sp", "co", "si", "ho", "ge", "sa", "ri", "cs", "in", "sl", "pe", "cn", "te", "el", "me", "op", "sf"}


def slug(name):
    import unicodedata
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")


sites = []
seen = set()
for line in (ROOT / "tools/cities.txt").read_text(encoding="utf8").splitlines():
    if not line.strip() or line.startswith("#"):
        continue
    parts = [p.strip() for p in line.split("|")]
    name, lat, lon, tier, polity = parts[0], float(parts[1]), float(parts[2]), int(parts[3]), parts[4]
    opts = parts[5].split() if len(parts) > 5 else []
    sid = slug(name)
    assert sid not in seen, f"identifiant en double : {sid}"
    seen.add(sid)
    kind = next((KINDS[o] for o in opts if o in KINDS), "ville")
    spec = next((o for o in opts if o in SPECS), None)
    sites.append(dict(
        id=sid, name=name, lat=lat, lon=lon, tier=tier, polity=polity,
        kind=kind, spec=spec,
        fort="FF" if "FF" in opts else ("F" if "F" in opts else None),
        post="T" in opts, port="B" in opts,
    ))

# ---------- recalage sur la terre ----------
pts = np.array([[s["lon"], s["lat"]] for s in sites])
land = is_land(pts)
moved = []
for i, s in enumerate(sites):
    if land[i]:
        continue
    d, q = nearest_on_coast(s["lon"], s["lat"])
    # on rentre un peu dans les terres : on teste 8 directions
    placed = None
    for step in (0.03, 0.06, 0.1):
        for k in range(16):
            ang = k * math.pi / 8
            c = (q[0] + step * math.cos(ang) / KX, q[1] + step * math.sin(ang))
            if is_land([c])[0]:
                placed = c
                break
        if placed:
            break
    if placed is None:
        placed = (q[0], q[1])
    moved.append((s["name"], round(d, 2)))
    s["lon"], s["lat"] = round(float(placed[0]), 3), round(float(placed[1]), 3)
if moved:
    print("recalés sur la terre :", ", ".join(f"{n} ({d}°)" for n, d in moved))

# ---------- côtes ----------
for s in sites:
    d, _ = nearest_on_coast(s["lon"], s["lat"])
    s["coast_d"] = d
    s["coastal"] = d < 0.35 or (s["port"] and d < 1.8)  # les ports fluviaux comptent (Satgaon...)

# ---------- routes terrestres ----------
P = np.array([[s["lon"] * KX, s["lat"]] for s in sites])
n = len(sites)
tri = Delaunay(P)
edges = set()
for simplex in tri.simplices:
    for a in range(3):
        u, v = sorted((int(simplex[a]), int(simplex[(a + 1) % 3])))
        edges.add((u, v))


def dist(u, v):
    return float(np.hypot(*(P[u] - P[v])))


def land_fraction(u, v, samples=14):
    ts = np.linspace(0.08, 0.92, samples)
    line = np.array([[sites[u]["lon"] + t * (sites[v]["lon"] - sites[u]["lon"]),
                      sites[u]["lat"] + t * (sites[v]["lat"] - sites[u]["lat"])] for t in ts])
    return float(is_land(line).mean())


# on ne garde que les arêtes (presque) entièrement sur la terre
cand = {}
for (u, v) in edges:
    d = dist(u, v)
    if d > 5.5:
        continue
    lf = land_fraction(u, v)
    if lf >= 0.88:
        cand[(u, v)] = d


def blocked(u, v, rng):
    """Y a-t-il un autre lieu qui rend l'arête (u,v) inutile ?
    rng=True : critère du graphe de voisinage relatif (très clairsemé)
    rng=False : critère de Gabriel (un peu plus dense)."""
    d = dist(u, v)
    mid = (P[u] + P[v]) / 2
    for w in range(n):
        if w in (u, v):
            continue
        if rng:
            if max(dist(u, w), dist(v, w)) < d * 0.999:
                return True
        else:
            if np.hypot(*(P[w] - mid)) < d / 2 * 0.999:
                return True
    return False


kept = set()
for (u, v), d in cand.items():
    coastal_zone = sites[u]["coast_d"] < 2.2 and sites[v]["coast_d"] < 2.2
    if d > (3.2 if coastal_zone else 2.7):
        continue
    if not blocked(u, v, rng=not coastal_zone):
        kept.add((u, v))


def components(edge_set, count):
    parent = list(range(count))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for u, v in edge_set:
        parent[find(u)] = find(v)
    return find


# on relie les morceaux isolés avec les arêtes candidates les plus courtes (arbre couvrant)
find = components(kept, n)
for (u, v), d in sorted(cand.items(), key=lambda kv: kv[1]):
    if find(u) != find(v):
        kept.add((u, v))
        find = components(kept, n)

land_roads = sorted(kept)

# ---------- routes maritimes ----------
ports = [i for i, s in enumerate(sites)
         if s["coastal"] and s["kind"] == "ville" and (s["port"] or s["post"] or s["tier"] <= 2)]
sea = set()
for i in ports:
    options = []
    for j in ports:
        if i == j:
            continue
        d = dist(i, j)
        if d < 0.9 or d > 6.0:
            continue
        if (min(i, j), max(i, j)) in kept:
            continue
        if land_fraction(i, j, 20) > 0.18:
            continue
        options.append((d, j))
    options.sort()
    taken = 0
    for d, j in options:
        # on évite les liaisons redondantes : pas de port plus proche des deux
        redundant = any(
            k not in (i, j) and max(dist(i, k), dist(j, k)) < d * 0.95
            and land_fraction(i, k, 20) <= 0.18 and land_fraction(j, k, 20) <= 0.18
            for k in ports
        )
        if redundant:
            continue
        sea.add((min(i, j), max(i, j)))
        taken += 1
        if taken >= 2:
            break

# reste-t-il des morceaux isolés (Ceylan, Maldives...) ? On les rattache par mer.
all_edges = set(kept) | sea
find = components(all_edges, n)
main = find(sites.index(next(s for s in sites if s["id"] == "delhi")))
changed = True
while changed:
    changed = False
    roots = {find(i) for i in range(n)}
    if len(roots) == 1:
        break
    best = None
    for i in ports:
        for j in ports:
            if find(i) == find(j):
                continue
            d = dist(i, j)
            if land_fraction(i, j, 20) > 0.45:
                continue
            if best is None or d < best[0]:
                best = (d, i, j)
    if best is None:
        break
    _, i, j = best
    sea.add((min(i, j), max(i, j)))
    find = components(set(kept) | sea, n)
    changed = True

# dernier recours : un lieu encore isolé est rattaché à son plus proche voisin
final_find = components(set(kept) | sea, n)
for i in range(n):
    if final_find(i) != final_find(0):
        j = min((k for k in range(n) if final_find(k) == final_find(0)), key=lambda k: dist(i, k))
        if land_fraction(i, j, 20) > 0.5 and sites[i]["coastal"] and sites[j]["coastal"]:
            sea.add((min(i, j), max(i, j)))
        else:
            kept.add((min(i, j), max(i, j)))
        final_find = components(set(kept) | sea, n)
land_roads = sorted(kept)
orphans = [sites[i]["name"] for i in range(n) if final_find(i) != final_find(0)]
if orphans:
    print("ATTENTION, lieux non reliés :", orphans)

# ---------- niveaux et bâtiments de départ ----------
def start_building(s):
    if s["fort"] == "FF":
        return "fortress"
    if s["fort"] == "F":
        return "fort"
    if s["post"]:
        return "tradingPost"
    if s["kind"] != "ville":
        return "none"
    return {1: "city", 2: "town", 3: "village", 4: "none"}[s["tier"]]


out_sites = []
for s in sites:
    out_sites.append(dict(
        id=s["id"], name=s["name"], lat=round(s["lat"], 3), lon=round(s["lon"], 3),
        kind=s["kind"], coastal=bool(s["coastal"]), port=bool(s["port"] or s["post"]),
        spec=s["spec"], polity=None if s["polity"] == "-" else s["polity"],
        building=start_building(s), tier=s["tier"],
    ))
index = {s["id"]: i for i, s in enumerate(out_sites)}
out_roads = [[u, v, "land", round(dist(u, v), 3)] for u, v in land_roads]
out_roads += [[u, v, "sea", round(dist(u, v), 3)] for u, v in sorted(sea)]

js = (
    "// Généré par tools/build_sites.py à partir de tools/cities.txt — ne pas modifier à la main.\n"
    f"export const SITES = {json.dumps(out_sites, ensure_ascii=False, separators=(',', ':'))};\n"
    f"export const ROADS = {json.dumps(out_roads, separators=(',', ':'))};\n"
)
(ROOT / "js/data/sites.js").write_text(js, encoding="utf8")

deg = np.zeros(n, int)
for u, v in land_roads:
    deg[u] += 1; deg[v] += 1
inland = [i for i in range(n) if sites[i]["coast_d"] > 2.2]
coast = [i for i in range(n) if sites[i]["coast_d"] <= 2.2]
print(f"{n} lieux ({sum(1 for s in sites if s['kind']=='ville')} villes), "
      f"{len(land_roads)} routes terrestres, {len(sea)} routes maritimes")
print(f"routes par lieu : intérieur {deg[inland].mean():.2f}, côte {deg[coast].mean():.2f}")
print("ports :", len(ports), "| côtiers :", sum(1 for s in sites if s['coastal']))
