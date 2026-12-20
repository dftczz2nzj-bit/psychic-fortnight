#!/usr/bin/env python3
"""Génère les fleuves et les montagnes de js/data/relief.js (hors libellés, ajoutés par labels.py).
Fleuves : Natural Earth (rang <= 7). Montagnes : altitude déduite d'ETOPO1 + polygones de chaînes Natural Earth."""
import json, re, math, sys
import numpy as np, cv2
from shapely.geometry import shape, box, LineString, MultiLineString
from shapely.ops import linemerge
from PIL import Image
from common import *

random = np.random.default_rng(2026)
clipbox = box(BBOX["lonMin"], BBOX["latMin"], BBOX["lonMax"], BBOX["latMax"])

# ---------------- fleuves ----------------
SKIP = ("Canal", "canal", "Suez", "Ismailiya")
FR = {"Yangtze": "Yangzi Jiang", "Yellow": "Fleuve Jaune", "Huang": "Fleuve Jaune", "Ganges": "Gange", "Indus": "Indus",
      "Brahmaputra": "Brahmapoutre", "Irrawaddy": "Irrawaddy", "Nile": "Nil", "Blue Nile": "Nil Bleu", "White Nile": "Nil Blanc",
      "Euphrates": "Euphrate", "Tigris": "Tigre", "Amu Darya": "Amou-Daria", "Syr Dar": "Syr-Daria", "Mekong": "Mékong",
      "Amur": "Amour", "Salween": "Salouen", "Red": "Fleuve Rouge", "Songhua": "Soungari", "Godavari": "Godavari",
      "Krishna": "Krishna", "Narmada": "Narmada", "Yamuna": "Yamuna", "Sutlej": "Sutlej", "Chenab": "Chenab", "Jhelum": "Jhelum",
      "Helmand": "Helmand", "Kaveri": "Kaveri", "Tapti": "Tapti", "Mahanadi": "Mahanadi", "Chambal": "Chambal",
      "Chao Phraya": "Chao Phraya", "Tarim": "Tarim", "Han": "Han", "Xi": "Xi Jiang", "Volga": "Volga", "Don": "Don"}
rv = json.load(open(GEO / "ne_10m_rivers_lake_centerlines_scale_rank.geojson"))["features"]
groups = {}
for f in rv:
    p = f["properties"]
    nm = p.get("name_en") or p.get("name") or ""
    if p["scalerank"] > 7 or any(t in nm for t in SKIP):
        continue
    g = shape(f["geometry"])
    if not g.intersects(clipbox):
        continue
    groups.setdefault((p["rivernum"], nm), []).append((p["scalerank"], g.intersection(clipbox)))
rivers = []
for (num, nm), lst in groups.items():
    rank = min(r for r, _ in lst)
    lines = []
    for _, g in lst:
        lines += list(g.geoms) if hasattr(g, "geoms") else [g]
    lines = [l for l in lines if l.geom_type == "LineString" and l.length > 0.3]
    if not lines:
        continue
    m = linemerge(lines)
    parts = list(m.geoms) if m.geom_type == "MultiLineString" else [m]
    for part in parts:
        part = part.simplify(0.04)
        if part.length < 0.8:
            continue
        pts = [[round(y, 2), round(x, 2)] for x, y in part.coords]
        rivers.append(dict(name=FR.get(nm, nm), major=rank <= 3, rank=rank, pts=pts))
print("fleuves :", len(rivers), "points :", sum(len(r["pts"]) for r in rivers))

# ---------------- montagnes ----------------
D = "/tmp/bmd/mpl_toolkits/basemap_data/"
RES = 0.1
exec(open("build_biomes.py").read().split("cls = np.full")[0].split("E = crop")[0].replace("from common import *", ""))  # fonctions crop() etc.
E = crop("etopo1")
land = land_mask(RES)
h, w = land.shape


def rgb2hsv(a):
    mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-9
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, d / (mx + 1e-9), mx


eh, es, ev = rgb2hsv(E)
H = np.zeros((h, w), np.float32)
H[(eh >= 85) & (eh <= 150)] = 0.07
H[(eh >= 62) & (eh < 85)] = 0.18
warm = (eh < 62) | (eh > 300)
H[warm] = 0.30 + (1 - ev[warm]) * 1.1
H[warm & (es < 0.22)] = 1.0
H = np.clip(H, 0, 1.2)
lum = E.mean(2)
blur = cv2.GaussianBlur(lum, (0, 0), 1.6)
rug = np.sqrt(np.maximum(cv2.GaussianBlur((lum - blur) ** 2, (0, 0), 2.2), 0))
rug = rug / np.percentile(rug[land], 98)
Hs = cv2.GaussianBlur(H, (0, 0), 1.5)

# polygones de chaînes de montagnes (Natural Earth)
ranges = [f for f in json.load(open(GEO / "ne_10m_geography_regions_polys.geojson"))["features"]
          if f["properties"]["FEATURECLA"] == "Range/mtn"]
inrange = np.zeros((h, w), np.uint8)
for f in ranges:
    g = shape(f["geometry"])
    if not g.intersects(clipbox):
        continue
    for poly in (g.geoms if hasattr(g, "geoms") else [g]):
        pts = np.array([[(x - BBOX["lonMin"]) / RES, (BBOX["latMax"] - y) / RES] for x, y in poly.exterior.coords])
        cv2.fillPoly(inrange, [np.round(pts).astype(np.int32)], 1)
inrange = cv2.GaussianBlur(inrange.astype(np.float32), (0, 0), 2.0)

STEP = 0.34
mounts = []
lat0, lon0 = BBOX["latMax"], BBOX["lonMin"]
for la in np.arange(BBOX["latMin"] + STEP / 2, BBOX["latMax"], STEP):
    for lo in np.arange(BBOX["lonMin"] + STEP / 2, BBOX["lonMax"], STEP / max(0.5, math.cos(math.radians(la))) ** 0):
        la2 = la + (random.random() - 0.5) * STEP * 0.8
        lo2 = lo + (random.random() - 0.5) * STEP * 0.8
        x = int((lo2 - lon0) / RES); y = int((lat0 - la2) / RES)
        if x < 0 or y < 0 or x >= w or y >= h or not land[y, x]:
            continue
        hh = Hs[y, x]; rr = rug[y, x]; ir = inrange[y, x]
        if hh < 0.38 and ir < 0.3:
            continue
        p = max(0.0, (hh - 0.38) / 0.5) * (0.12 + 0.75 * min(rr, 1.2)) + 0.55 * ir
        if hh >= 0.93 and ir < 0.3:
            p *= 0.55  # plateaux élevés peu accidentés
        if random.random() < min(p, 0.95):
            size = 0.5 + 0.5 * min(hh, 1.0) + random.random() * 0.2
            snow = 1 if (hh > 0.9 and random.random() < 0.8) else 0
            mounts.append([round(float(lo2), 2), round(float(la2), 2), round(float(size), 2), snow])
mounts.sort(key=lambda m: -m[1])
print("montagnes :", len(mounts))

out = ROOT / "js/data/relief.js"
rv_js = [dict(name=r["name"], **({"major": True} if r["major"] else {}), pts=r["pts"]) for r in rivers]
out.write_text(
    "// Généré par tools/v2/build_relief.py (Natural Earth + ETOPO1)\n"
    "export const RIVERS = " + json.dumps(rv_js, ensure_ascii=False, separators=(",", ":")) + ";\n"
    "// montagnes : [longitude, latitude, taille, neige], triées du nord au sud\n"
    "export const MOUNTS = " + json.dumps(mounts, separators=(",", ":")) + ";\n", encoding="utf8")
print("taille", round(out.stat().st_size / 1e3), "Ko")
# aperçu
S = 1200 / w
pv = np.zeros((h, w, 3), np.uint8); pv[:] = (170, 200, 215); pv[land] = (235, 225, 190)
pv = cv2.resize(pv, (1200, int(h * S)), interpolation=cv2.INTER_NEAREST)
for m in mounts:
    cv2.circle(pv, (int((m[0] - lon0) / (BBOX["lonMax"] - lon0) * 1200), int((lat0 - m[1]) / (lat0 - BBOX["latMin"]) * pv.shape[0])), 2 if not m[3] else 3, (110, 80, 50) if not m[3] else (250, 250, 250), -1)
for r in rivers:
    pp = np.array([[(lo - lon0) / (BBOX["lonMax"] - lon0) * 1200, (lat0 - la) / (lat0 - BBOX["latMin"]) * pv.shape[0]] for la, lo in r["pts"]], np.int32)
    cv2.polylines(pv, [pp], False, (40, 100, 200), 2 if r["major"] else 1)
Image.fromarray(pv).save("/tmp/geo/relief_preview.png")
