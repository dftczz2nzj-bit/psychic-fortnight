#!/usr/bin/env python3
"""Déduit les biomes (désert, steppe, forêt, plaine cultivée, montagne...) à partir des images ETOPO1 et Blue Marble.
Sortie : assets/v2/biomes.png (grille 0,1°, un indice de biome par pixel) + aperçu /tmp/geo/biomes_preview.png"""
import numpy as np, cv2, colorsys
from PIL import Image
from common import *

RES = 0.1
BIOMES = ["sea", "base", "steppe", "highland", "dry", "desert", "plain", "forest", "jungle", "taiga", "paddy", "alpine", "plateau"]
COLORS = {"sea": (170, 200, 215), "base": (233, 224, 190), "steppe": (220, 218, 166), "highland": (206, 190, 156),
          "dry": (226, 208, 152), "desert": (233, 210, 150), "plain": (196, 214, 140), "forest": (150, 184, 112),
          "jungle": (110, 160, 90), "taiga": (130, 160, 110), "paddy": (170, 205, 120), "alpine": (232, 230, 224), "plateau": (214, 203, 178)}
D = "/tmp/bmd/mpl_toolkits/basemap_data/"


def crop(name):
    im = Image.open(D + name + ".jpg").convert("RGB")
    W, H = im.size
    x0 = (BBOX["lonMin"] + 180) / 360 * W; x1 = (BBOX["lonMax"] + 180) / 360 * W
    y0 = (90 - BBOX["latMax"]) / 180 * H; y1 = (90 - BBOX["latMin"]) / 180 * H
    c = im.crop((int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))))
    w = int(round((BBOX["lonMax"] - BBOX["lonMin"]) / RES)); h = int(round((BBOX["latMax"] - BBOX["latMin"]) / RES))
    return np.asarray(c.resize((w, h), Image.BILINEAR)).astype(np.float32) / 255.0


E = crop("etopo1"); B = crop("bmng")
land = land_mask(RES)
h, w = land.shape
print("grille", w, h, "terres", round(land.mean(), 3))


def rgb2hsv(a):
    mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-9
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, d / (mx + 1e-9), mx


eh, es, ev = rgb2hsv(E)
# indice d'altitude 0..1 déduit de la teinte ETOPO (vert = bas, jaune/ocre = moyen, brun = haut, gris-rose = plateau)
H = np.zeros((h, w), np.float32)
green = (eh >= 85) & (eh <= 150)
H[green] = 0.05 + (1 - np.clip((es[green]), 0, 1)) * 0.06
yg = (eh >= 62) & (eh < 85)
H[yg] = 0.18
warm = (eh < 62) | (eh > 300)
H[warm] = 0.30 + (1 - ev[warm]) * 1.1          # plus c'est sombre, plus c'est haut
pink = warm & (es < 0.22)                       # gris-rose = hauts plateaux / glaciers
H[pink] = 1.0
H = np.clip(H, 0, 1.2)
bh, bs, bv = rgb2hsv(B)
R, G, Bl = B[..., 0], B[..., 1], B[..., 2]
greenness = (G - R) / (R + G + Bl + 1e-9)       # > 0 : végétation dense
bright = (R + G + Bl) / 3
lat = BBOX["latMax"] - (np.arange(h) + 0.5) * RES
LAT = np.repeat(lat[:, None], w, 1)
lon = BBOX["lonMin"] + (np.arange(w) + 0.5) * RES
LON = np.repeat(lon[None, :], h, 0)

cls = np.full((h, w), BIOMES.index("base"), np.uint8)
I = BIOMES.index
# latitude « bruitée » : les limites de zones climatiques ne sont pas des droites
LATW = LAT + 1.6 * np.sin(LON * 0.31 + LAT * 0.17) + 1.0 * np.sin(LON * 0.77 - LAT * 0.43)
temperate = LATW >= 33
# base : steppe au nord, terres sèches au sud
cls[temperate] = I("steppe")
cls[~temperate] = I("dry")
# déserts
desert = (bright >= 0.47) & (greenness < -0.025) & ((R - Bl) >= 0.17) & (H < 0.75)
cls[desert] = I("desert")
# terres sèches des latitudes subtropicales
cls[(bright >= 0.36) & (bright < 0.47) & (greenness < -0.015) & (LATW < 36) & ~desert] = I("dry")
# végétation dense
veg = (greenness >= 0.008) & (bright < 0.31)
tropic = LATW < 23.5
cls[veg] = I("forest")
cls[veg & tropic & (bright < 0.22)] = I("jungle")
cls[veg & (LATW > 45.5)] = I("taiga")
# plaines cultivées : basses, ni désert ni forêt dense
lowland = (H < 0.2)
plain = lowland & ~desert & ~veg & (bright > 0.2) & (bright < 0.62)
cls[plain] = I("plain")
cls[lowland & veg & ~tropic] = I("plain")  # plaines vertes (Chine du Nord, Mandchourie) = cultures
paddy = lowland & (greenness >= 0.02) & (LATW < 33) & (LON > 86) & (bright < 0.28)
cls[paddy] = I("paddy")
# reliefs
cls[(H >= 0.5) & ~desert] = I("highland")
cls[(H >= 0.5) & veg & (bright < 0.3)] = I("forest")        # montagnes boisées (Japon, Himalaya oriental)
cls[(H >= 0.5) & veg & tropic & (bright < 0.2)] = I("jungle")
cls[(H >= 0.93) & ~veg] = I("plateau")
cls[(bright > 0.6) & (bs < 0.2) & (H >= 0.5)] = I("alpine")
cls[~land] = 0
# lissage (mode) pour éviter le grain
for _ in range(2):
    pad = np.pad(cls, 2, mode="edge")
    stack = np.stack([pad[dy:dy + h, dx:dx + w] for dy in range(5) for dx in range(5)])
    mode = np.zeros((h, w), np.uint8); best = np.zeros((h, w), np.int32)
    for k in range(len(BIOMES)):
        cnt = (stack == k).sum(0)
        upd = cnt > best
        mode[upd] = k; best[upd] = cnt[upd]
    cls = np.where(land, np.where(mode == 0, cls, mode), 0).astype(np.uint8)
out = ROOT / "assets/v2"; out.mkdir(parents=True, exist_ok=True)
Image.fromarray(cls, "L").save(out / "biomes.png", optimize=True)
prev = np.zeros((h, w, 3), np.uint8)
for k, n in enumerate(BIOMES): prev[cls == k] = COLORS[n]
Image.fromarray(prev).resize((1200, int(1200 * h / w))).save("/tmp/geo/biomes_preview.png")
Image.fromarray((B * 255).astype(np.uint8)).resize((1200, int(1200 * h / w))).save("/tmp/geo/bmng_crop.png")
print({n: int((cls == k).sum()) for k, n in enumerate(BIOMES)})
