"""Constantes communes de la carte v2 (Suez -> Japon) et projection Mercator."""
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
GEO = Path("/tmp/geo")  # données Natural Earth téléchargées par tools/v2/fetch.sh

BBOX = dict(lonMin=28, lonMax=148, latMin=-11, latMax=50)
KX = math.cos(math.radians(24))  # même échelle que la v1 à 24° de latitude (1 unité = 1° de latitude là-bas)


def merc(lat):
    """ordonnée de Mercator en degrés"""
    return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


Y_TOP = merc(BBOX["latMax"])
WORLD_W = (BBOX["lonMax"] - BBOX["lonMin"]) * KX
WORLD_H = (Y_TOP - merc(BBOX["latMin"])) * KX


def project(lat, lon):
    return ((lon - BBOX["lonMin"]) * KX, (Y_TOP - merc(lat)) * KX)


def unmerc(y):
    return math.degrees(2 * math.atan(math.exp(math.radians(y))) - math.pi / 2)


def unproject(x, y):
    return (unmerc(Y_TOP - y / KX), BBOX["lonMin"] + x / KX)


def km(lat1, lon1, lat2, lon2):
    """distance orthodromique en km"""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(a))


if __name__ == "__main__":
    print("monde", round(WORLD_W, 2), "x", round(WORLD_H, 2))


# ---------- rasterisation des terres (équirectangulaire) ----------
def land_mask(res=0.1):
    """Masque booléen des terres (règle pair-impair sur tous les anneaux de js/data/land.js).
    Grille : colonnes = longitude (lonMin -> lonMax), lignes = latitude (latMax -> latMin), pas = res degrés."""
    import json, re
    import numpy as np, cv2
    src = (ROOT / "js/data/land.js").read_text(encoding="utf8")
    rings = json.loads(re.search(r"LAND_RINGS = (\[.*\]);", src, re.S).group(1))
    w = int(round((BBOX["lonMax"] - BBOX["lonMin"]) / res))
    h = int(round((BBOX["latMax"] - BBOX["latMin"]) / res))
    mask = np.zeros((h, w), np.uint8)
    for r in rings:
        pts = np.array([[(lo - BBOX["lonMin"]) / res, (BBOX["latMax"] - la) / res] for lo, la in r])
        x0, y0 = np.floor(pts.min(0)).astype(int) - 1
        x1, y1 = np.ceil(pts.max(0)).astype(int) + 2
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w), min(y1, h)
        if x1 <= x0 or y1 <= y0:
            continue
        tmp = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillPoly(tmp, [np.round((pts - [x0, y0]) * 8).astype(np.int32)], 1, shift=3)
        mask[y0:y1, x0:x1] ^= tmp
    return mask.astype(bool)
