#!/usr/bin/env python3
"""Génère js/data/labels.js : noms de mers et de régions (Suez -> Japon). Format [texte, lat, lon, 'sea'|'land']."""
import json
from common import ROOT
L = """sea|Mer Noire|43.3|34.5
sea|Mer Caspienne|41.5|50.8
sea|Mer Méditerranée|34.3|32.0
sea|Mer Rouge|20.5|38.4
sea|Golfe Persique|27.3|51.5
sea|Golfe d’Oman|24.6|58.8
sea|Mer d’Arabie|15.5|62.0
sea|Golfe d’Aden|12.6|48.0
sea|Océan Indien|-1.5|68.0
sea|Golfe du Bengale|14.5|88.0
sea|Mer d’Andaman|11.0|96.0
sea|Détroit de Malacca|3.8|99.8
sea|Golfe de Siam|9.6|101.8
sea|Mer de Chine méridionale|14.0|114.0
sea|Mer de Java|-5.4|110.8
sea|Mer de Banda|-5.6|126.5
sea|Mer de Célèbes|3.2|122.5
sea|Mer de Sulu|8.4|119.2
sea|Mer des Philippines|18.0|130.0
sea|Mer de Chine orientale|29.0|125.0
sea|Mer Jaune|36.0|123.0
sea|Mer du Japon|40.0|134.0
sea|Océan Pacifique|27.0|141.0
sea|Mer d’Okhotsk|47.5|143.5
sea|Mer de Timor|-11.0|126.0
sea|Mer d’Aral|45.0|59.5
sea|Mer des Moluques|1.0|127.0
sea|Golfe de Tonkin|20.0|107.8
land|Égypte|27.0|30.6
land|Nubie|21.0|32.0
land|Soudan|14.0|30.0
land|Abyssinie|9.5|39.5
land|Somalie|5.0|46.0
land|Côte swahilie|-5.5|38.5
land|Hedjaz|24.0|38.5
land|Arabie|23.0|45.0
land|Yémen|15.5|46.5
land|Oman|20.5|56.5
land|Syrie|35.0|38.3
land|Mésopotamie|33.5|43.8
land|Anatolie|39.0|34.0
land|Caucase|42.0|44.5
land|Perse|32.5|54.0
land|Khorassan|35.6|59.5
land|Transoxiane|40.5|66.0
land|Steppe kirghize|48.0|65.0
land|Turkestan oriental|40.0|83.0
land|Tibet|32.0|88.0
land|Gobi|43.5|105.0
land|Mongolie|47.5|100.0
land|Mandchourie|46.0|126.0
land|Corée|37.5|127.8
land|Japon|36.5|138.5
land|Chine du Nord|36.0|113.0
land|Chine du Sud|27.0|112.0
land|Sichuan|30.5|103.5
land|Yunnan|25.2|101.5
land|Annam|16.0|107.6
land|Tonkin|21.5|105.8
land|Cambodge|12.8|104.8
land|Siam|15.5|100.7
land|Birmanie|21.0|96.0
land|Malaisie|4.5|102.0
land|Sumatra|-0.2|101.8
land|Java|-7.5|110.5
land|Bornéo|1.0|114.0
land|Célèbes|-2.0|120.4
land|Philippines|14.5|121.5
land|Formose|23.7|121.0
land|Nouvelle-Guinée|-5.5|140.0
land|Sibérie|50.0|88.0
land|Plateau iranien|31.0|58.0
"""
v1 = open(ROOT / "v1/js/data/relief.js", encoding="utf8").read()
import re
m = re.search(r"export const REGION_LABELS = (\[.*?\]);", v1, re.S)
v1l = [(a, float(b), float(c), d) for a, b, c, d in re.findall(r"\['([^']+)',\s*([\d.]+),\s*([\d.]+),\s*'(\w+)'\]", m.group(1))] if m else []
rows = []
seen_sea = set()
for line in L.strip().splitlines():
    t, n, la, lo = line.split("|")
    rows.append([n, float(la), float(lo), t])
# les noms de l'Inde viennent de la v1 (hors mers déjà redéfinies)
names = {r[0] for r in rows}
for n, la, lo, t in v1l:
    if t == "land" and 4 <= la <= 38 and 62 <= lo <= 96 and n not in names:
        rows.append([n, la, lo, t])
out = "// Généré par tools/v2/labels.py\nexport const REGION_LABELS = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n"
(ROOT / "js/data/labels.js").write_text(out, encoding="utf8")
print(len(rows), "noms")
