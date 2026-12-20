#!/usr/bin/env python3
"""Compose tools/v2/cities.txt (nom|lat|lon|niveau|-|options) pour la carte Suez-Japon :
v1 (Inde) + lieux historiques + villes Natural Earth filtrées + sites ruraux procéduraux."""
import json, math, random, re
import numpy as np
from PIL import Image
from common import *
import curation as C

random.seed(7)
V1 = (58, 98, 4, 42)
def in_v1(lo, la): return V1[0] <= lo <= V1[1] and V1[2] <= la <= V1[3]

mask = land_mask(0.1)  # [row=lat desc][col=lon]
def on_land(lat, lon):
    r = int((BBOX["latMax"] - lat) / 0.1); c = int((lon - BBOX["lonMin"]) / 0.1)
    return 0 <= r < mask.shape[0] and 0 <= c < mask.shape[1] and bool(mask[r, c])
bio = np.array(Image.open(ROOT / "assets/v2/biomes.png"))
BIO = ["sea","base","steppe","highland","dry","desert","plain","forest","jungle","taiga","paddy","alpine","plateau"]
def biome(lat, lon):
    r = min(max(int((BBOX["latMax"] - lat) / 0.1), 0), bio.shape[0]-1)
    c = min(max(int((lon - BBOX["lonMin"]) / 0.1), 0), bio.shape[1]-1)
    return BIO[bio[r, c]]

rows = []   # dict(name,lat,lon,tier,opts)
def near(lat, lon, thr=0.3):
    return any(abs(r["lat"]-lat) < thr and abs(r["lon"]-lon)*KX < thr for r in rows)

# 1. v1 (Inde), sans propriétaires
for line in (ROOT / "tools/cities.txt").read_text(encoding="utf8").splitlines():
    if not line.strip() or line.startswith("#"): continue
    p = [x.strip() for x in line.split("|")]
    rows.append(dict(name=p[0], lat=float(p[1]), lon=float(p[2]), tier=int(p[3]), opts=p[5].split() if len(p) > 5 else [], src="v1"))
n_v1 = len(rows)
names = {r["name"] for r in rows}

# 2. lieux historiques ajoutés
for line in C.ADD.splitlines():
    nm, la, lo, t, o = line.split("|")
    la, lo = float(la), float(lo)
    if (la == 0 and lo == 0) or nm in names or (in_v1(lo, la) and near(la, lo, 0.45)): continue
    opts = o.split()
    if nm in C.FORTS and not any(x in opts for x in ("F", "FF")): opts.append("F")
    rows.append(dict(name=nm, lat=la, lon=lo, tier=int(t), opts=opts, src="add")); names.add(nm)
for line in C.RURAL.splitlines():
    nm, la, lo, k, o = line.split("|")
    la, lo = float(la), float(lo)
    if (la == 0 and lo == 0) or in_v1(lo, la): continue
    rows.append(dict(name=nm, lat=la, lon=lo, tier=4, opts=[k] + o.split(), src="rural")); names.add(nm)
n_add = len(rows) - n_v1

# 3. Natural Earth
pp = json.load(open(GEO / "ne_10m_populated_places.geojson"))["features"]
cand = []
for f in pp:
    p = f["properties"]; lo, la = f["geometry"]["coordinates"]
    if not (BBOX["lonMin"] <= lo <= BBOX["lonMax"] and BBOX["latMin"] <= la <= BBOX["latMax"]) or in_v1(lo, la): continue
    nm = p["NAME_FR"] if p.get("NAME_FR") else p["NAME"]
    pop = p["POP_MAX"] or 0
    if pop < 230e3 and not (p["ADM0CAP"] and pop >= 80e3): continue
    if nm in C.EXCLUDE or p["NAME"] in C.EXCLUDE: continue
    nm = C.RENAME.get(nm, C.RENAME.get(p["NAME"], nm))
    cand.append((pop, nm, la, lo, p["ADM0NAME"]))
cand.sort(reverse=True)
for pop, nm, la, lo, ad in cand:
    if nm in names or near(la, lo, 0.35): continue
    if ad in ("Ukraine", "Russia", "Kazakhstan") and lo < 60 and pop < 400e3: continue
    t1 = [k for k, v in C.TIER.items() if nm in v]
    tier = t1[0] if t1 else (3 if pop >= 1.5e6 else 4 if pop < 700e3 else 3)
    if not t1 and pop >= 4e6: tier = 3
    rows.append(dict(name=nm, lat=la, lon=lo, tier=tier, opts=[], src="ne")); names.add(nm)
n_ne = len(rows) - n_v1 - n_add

# 4. recaler sur la terre (hors v1) et spécialités / ports
def snap(r):
    if on_land(r["lat"], r["lon"]): return True
    best = None
    for d in np.arange(0.1, 0.9, 0.1):
        for a in range(0, 360, 20):
            la = r["lat"] + d*math.sin(math.radians(a)); lo = r["lon"] + d*math.cos(math.radians(a))/KX
            if on_land(la, lo): best = (la, lo); break
        if best: break
    if best: r["lat"], r["lon"] = round(best[0], 3), round(best[1], 3); return True
    return False
rows = [r for r in rows if r["src"] == "v1" or snap(r)]
for r in rows:
    if r["src"] == "v1": continue
    b = biome(r["lat"], r["lon"])
    if r["name"] in C.SPEC and not any(o in r["opts"] for o in C.SPEC[r["name"]].split()): r["opts"].append(C.SPEC[r["name"]])
    elif r["src"] in ("ne", "add") and not any(len(o) == 2 and o.islower() for o in r["opts"]) and r["tier"] <= 3:
        s = {"paddy": "ri", "plain": "co", "steppe": "ho", "highland": "me", "jungle": "sp", "forest": "te", "plateau": "ho", "taiga": "fu"}.get(b)
        if s and random.random() < 0.7: r["opts"].append(s)
    # port : ville côtière
    if r["src"] == "ne" and "B" not in r["opts"]:
        for d in (0.2, 0.35):
            if any(not on_land(r["lat"]+dy, r["lon"]+dx/KX) for dy, dx in ((d,0),(-d,0),(0,d),(0,-d))):
                r["opts"].append("B"); break
    if r["src"] == "ne" and r["name"] in C.FORTS and "F" not in r["opts"]: r["opts"].append("F")

# 5. sites ruraux procéduraux
def min_dist(lat, lon):
    return min(math.hypot((r["lat"]-lat)*1.0, (r["lon"]-lon)*KX) for r in rows)
TARGET = 330
PROFILE = {  # biome -> (poids, genre, spécialités)
    "paddy": (4, "FA", ["ri"]), "plain": (3, "FA", ["co", "ri", "in"]), "steppe": (1.5, "FA", ["ho"]),
    "highland": (1.2, "MI", ["me", "ge"]), "plateau": (0.4, "MI", ["me"]), "alpine": (0.2, "MI", ["me"]),
    "jungle": (2.2, "PL", ["sp", "te"]), "forest": (2, "FO", ["te", "fu"]), "taiga": (1.5, "FO", ["fu"]),
    "dry": (0.7, "FA", ["co"]), "desert": (0.25, "SE", ["sl"]), "base": (0.5, "FA", ["ri"]),
}
FUR = {"fu": "fu"}
tries = 0; added = 0
while added < TARGET and tries < 200000:
    tries += 1
    lat = random.uniform(BBOX["latMin"], BBOX["latMax"]); lon = random.uniform(BBOX["lonMin"], BBOX["lonMax"])
    if lon > 143 and lat < 30: continue
    if (in_v1(lon, lat) and not (lat > 27.5 or lon > 93)) or not on_land(lat, lon): continue
    b = biome(lat, lon)
    if b not in PROFILE: continue
    w, kind, specs = PROFILE[b]
    if random.random() > w / 4: continue
    if min_dist(lat, lon) < 1.15: continue
    if kind == "SE" and not any(not on_land(lat+dy, lon+dx/KX) for dy, dx in ((1,0),(-1,0),(0,1),(0,-1))): kind, specs = "FA", ["sl"]
    nm = {"FA": "Ferme", "PL": "Plantation", "MI": "Mine", "FO": "Forêt", "SE": "Saline"}[kind]
    rows.append(dict(name=f"{nm} #{added+1}", lat=round(lat, 3), lon=round(lon, 3), tier=4, opts=[kind, random.choice(specs)], src="proc"))
    added += 1

# 5b. noms : chaque site rural porte le nom d'une localité existante proche
import unicodedata
allp = []
for f in pp:
    p = f["properties"]; lo, la = f["geometry"]["coordinates"]
    nm = p["NAME_FR"] or p["NAME"]
    if not nm or any(ord(ch) > 0x24F for ch in nm): nm = p["NAMEASCII"]
    allp.append((la, lo, nm))
PLA = np.array([[a, b] for a, b, _ in allp])
used = {r["name"] for r in rows if r["src"] != "proc"}
def de(nm):
    return "d’" if unicodedata.normalize("NFKD", nm[:1]).lower() in "aeiouyh" else "de "
LABEL = {"FA": "Ferme", "PL": "Plantation", "MI": "Mine", "FO": "Forêt", "SE": "Saline"}
for r in rows:
    if r["src"] != "proc": continue
    d = np.hypot((PLA[:, 0] - r["lat"]), (PLA[:, 1] - r["lon"]) * KX)
    for k in np.argsort(d)[:60]:
        nm = allp[k][2]
        full = f"{LABEL[r['opts'][0]]} {de(nm)}{nm}"
        if nm in used or full in used: continue
        used.add(full); r["name"] = full; break
    else:
        r["name"] = f"{LABEL[r['opts'][0]]} {de(r['name'])}{r['name']}"

# 6. noms uniques et écriture
seen = set()
for r in rows:
    base = r["name"]; k = 2
    while r["name"] in seen:
        r["name"] = f"{base} {k}"; k += 1
    seen.add(r["name"])
out = ["# Généré par tools/v2/build_cities.py — nom|lat|lon|niveau|-|options"]
for r in rows:
    out.append(f"{r['name']}|{r['lat']:.3f}|{r['lon']:.3f}|{r['tier']}|-|{' '.join(r['opts'])}")
(ROOT / "tools/v2/cities.txt").write_text("\n".join(out) + "\n", encoding="utf8")
import collections
print("v1", n_v1, "ajouts", n_add, "NE", n_ne, "rural proc", added, "total", len(rows))
print(collections.Counter(r["tier"] for r in rows if r["src"] != "proc"))
