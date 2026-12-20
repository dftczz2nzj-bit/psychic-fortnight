#!/usr/bin/env python3
"""Génère js/data/land.js : terres émergées de la zone Suez-Japon (Natural Earth 10m), lacs retirés.
Usage : python3 tools/v2/build_land.py"""
import json, sys
from shapely.geometry import shape, box, Polygon, MultiPolygon
from shapely.ops import unary_union
from common import ROOT, GEO, BBOX

TOL = 0.02          # simplification des côtes (degrés)
MIN_AREA = 0.0012    # on supprime les îlots plus petits (deg²)
LAKE_MIN = 0.09      # lacs retirés des terres (deg²)

# Mer d'Aral avant son assèchement (XVIe-XIXe s.), tracé approximatif [lon, lat]
ARAL = [[58.3, 44.6], [58.6, 45.4], [59.2, 45.9], [59.8, 46.5], [60.9, 46.8], [61.7, 46.6], [61.6, 46.0],
        [61.0, 45.7], [61.1, 45.1], [60.5, 44.6], [60.0, 44.0], [59.4, 43.6], [58.8, 43.7], [58.3, 44.6]]

land = unary_union([shape(f["geometry"]).buffer(0) for f in json.load(open(GEO / "ne_10m_land.geojson"))["features"]])
islands = json.load(open(GEO / "ne_10m_minor_islands.geojson"))
land = unary_union([land] + [shape(f["geometry"]).buffer(0) for f in islands["features"]])
clip = box(BBOX["lonMin"], BBOX["latMin"], BBOX["lonMax"], BBOX["latMax"])
land = land.intersection(clip)

lakes = []
for f in json.load(open(GEO / "ne_10m_lakes.geojson"))["features"]:
    g = shape(f["geometry"]).buffer(0)
    if g.area >= LAKE_MIN and g.intersects(clip):
        n = f["properties"].get("name", "")
        if n in ("Aral Sea", "South Aral Sea", "North Aral Sea", "Large Aral Sea"):
            continue
        lakes.append(g.intersection(clip))
lakes.append(Polygon(ARAL))
print("lacs retirés :", len(lakes))
land = land.difference(unary_union(lakes))

polys = list(land.geoms) if isinstance(land, MultiPolygon) else [land]
rings = []
for p in polys:
    if p.area < MIN_AREA:
        continue
    p = p.simplify(TOL, preserve_topology=True)
    if p.is_empty:
        continue
    for q in (p.geoms if isinstance(p, MultiPolygon) else [p]):
        if q.area < MIN_AREA:
            continue
        for r in [q.exterior] + list(q.interiors):
            pts = [[round(x, 2), round(y, 2)] for x, y in list(r.coords)[:-1]]
            if len(pts) >= 4:
                rings.append(pts)
total = sum(len(r) for r in rings)
print("anneaux :", len(rings), "points :", total)
out = ROOT / "js/data/land.js"
out.write_text(
    "// Généré par tools/v2/build_land.py (Natural Earth, domaine public)\n"
    f"export const BBOX = {json.dumps(BBOX)};\n"
    f"export const LAND_RINGS = {json.dumps(rings, separators=(',', ':'))};\n", encoding="utf8")
print("taille", round(out.stat().st_size / 1e6, 2), "Mo")
