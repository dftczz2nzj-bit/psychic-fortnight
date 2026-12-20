"""Propriétaires de départ de chaque lieu pour les 5 époques de la v2, d'après les frontières historiques
(aourednik/historical-basemaps, fichiers world_YYYY.geojson dans /tmp/hb) + graines manuelles pour les comptoirs européens."""
import json, re, math, sys, unicodedata
from shapely.geometry import shape, Point
from shapely.strtree import STRtree
sys.path.insert(0, 'tools/v2')
HB = '/tmp/hb'
ERAS = {1: 1500, 2: 1600, 3: 1700, 4: 1783, 5: 1880}
s = open('js/data/sites.js').read()
S = json.loads(re.search(r'SITES\s*=\s*(\[.*?\]);\s*\n', s, re.S).group(1))
byid = {x['id']: i for i, x in enumerate(S)}
def norm(t): return re.sub(r'[^a-z0-9]+', '_', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip('_')
byname = {}
for i, x in enumerate(S): byname.setdefault(norm(x['name']), i)

# capitales des puissances (nom de lieu)
P2 = open('js/data/polities2.js').read()
CAP = {m[0]: m[1] for m in re.findall(r"^\s+(\w+): \{ name: .*?capital: \"([^\"]+)\"", P2, re.M)}
CAPXY = {}
for p, nm in CAP.items():
    i = byname.get(norm(nm))
    if i is None:
        i = next((j for k, j in byname.items() if norm(nm) in k), None)
    if i is None: print('capitale introuvable', p, nm); continue
    CAPXY[p] = (S[i]['lon'], S[i]['lat'])
CAPXY.update({'qa': (51.4, 35.7), 'vi': (76.46, 15.33), 'tv': (77.3, 8.25), 'pr': (79.33, 12.9), 'bm': (96.5, 17.3), 'ac': (95.3, 5.55), 'ak': (135.77, 35.0), 'od': (136.1, 35.15), 'ta': (138.6, 35.7), 'ue': (138.25, 37.15), 'mr': (132.7, 34.6), 'sm': (130.55, 31.6),
              'dt': (140.9, 38.25), 'ho': (139.15, 35.25), 'ty': (139.75, 35.7), 'ry': (127.7, 26.2), 'jv': (110.4, -7.9), 'bt': (106.15, -6.05),
              'bg': (119.4, -5.15), 'tn': (127.4, 0.8), 'br': (114.95, 4.9), 'sl': (121.0, 6.0), 'ml': (102.25, 2.2), 'ac': (95.3, 5.55), 'hj': (39.8, 21.4),
              'ye': (44.2, 15.35), 'om': (58.4, 23.6), 'ad': (43.9, 9.3), 'sw': (39.5, -8.95), 'et': (38.5, 12.6), 'ti': (91.1, 29.65), 'dz': (81.3, 43.9),
              'mn': (102.8, 47.2), 'kz': (68.3, 43.3), 'jo': (126.98, 37.57), 'kh': (104.8, 11.9), 'lx': (102.1, 19.9), 'dv': (105.85, 21.0)})

def M(**kw): return kw
# nom de polygone -> polity unique, ou liste de candidats (la plus proche capitale l'emporte)
COMMON = {
 'Ottoman Empire': 'ot', 'Mamluke Sultanate': 'mk', 'Yemen': 'ye', 'Hadramaut': 'ye', 'Mahra': 'ye', 'Muscat': 'om', 'Oman': 'om', 'Trucial Oman': 'om', 'Qatar': 'om',
 'Sultanate of Zanzibar': 'om', 'Zanzibar': 'om', 'Arabs': ['hj', 'ye', 'om', 'mk'], 'Arabia': ['hj', 'ye', 'om'], 'Nejd': ['hj', 'om'],
 'Ethiopia': 'et', 'Adal': 'ad', 'Awsa': 'ad', 'Islamic city-states': 'sw', 'Harer (Egypt)': 'ot', 'Egypt': 'ot',
 'Safavid Empire': 'sa', 'Persia': 'qa', 'Emirate of the White Sheep Turks': 'sa', 'Timurid Emirates': ['uz', 'sa'],
 'Chagatai Khanate': ['uz', 'kz', 'dz', 'mn'], 'White Horde': 'kz', 'Quazaq Khanate': 'kz', 'Oirat Confederation': 'dz', 'central Asian khanates': ['uz', 'kz', 'dz'],
 'Khiva Khanate': 'uz', 'Bokhara Khanate': 'uz', 'Afghanistan': 'af', 'Tibet': 'ti', 'Bhutan': 'ti', 'Nepal': 'ne',
 'Ming Chinese Empire': 'mg', 'Post-Ming Warlords': 'mg', 'Manchu Empire': 'mc', 'Qing Empire': 'mc', 'Taiwan': 'mc', 'Hong Kong': 'mc',
 'Korea': 'jo', 'Tokugawa shogunate': 'ty', 'Imperial Japan': 'ty',
 'Ayutthaya': 'sy', 'Rattanakosin Kingdom': 'sy', 'Burmese kingdoms': 'bm', 'Pegu': 'bm', 'Ava': 'bm', 'Shan states': 'bm', 'Burma': 'bm',
 'Laos': 'lx', 'Laotian states': 'lx', 'Lan Na': 'lx', 'Cambodia': 'kh', 'Champa': 'dv', 'Đại Việt': 'dv', 'Cochin China': 'dv', 'Annam': 'dv', 'French Indochina': 'fr',
 'Aceh': 'ac', 'Malacca': 'ml', 'Malaya': 'ml', 'Brunei': 'br', 'Philippines': 'es',
 'Malaysian Islamic states': ['jv', 'bt', 'bg', 'tn', 'br', 'ac', 'ml', 'sl'], 'Dutch East Indies': ['nl', 'jv', 'bt', 'bg', 'tn', 'ac'], 'Netherlands Indies': ['nl', 'jv', 'bg', 'tn'],
 'Sinhalese kingdoms': 'la', 'Saylan': 'la', 'Kandy': 'la', 'Ceylon': 'la', 'Ceylon (Dutch)': 'nl',
 'Russian Empire': 'ru', 'Rajastan': 'ra', 'Rajputana': 'ra', 'Vijayanagara': 'vi', 'Orissa': 'or', 'Bengal': 'be',
 'Bijapur': 'de', 'Bidar': 'de', 'Ahmadnagar': 'de', 'Golkonda': 'de', 'Golconda': 'ni',
 'Mughal Empire': 'mu', 'Arakan': 'bm', 'Arakan (Indian princely state)': 'bm', 'Dutch Formosa': 'nl', 'Japan': ['ak', 'ho', 'ta', 'ue', 'mr', 'sm', 'dt']}
PER = {
 1: {'Sultanate of Delhi': 'su', 'Islamic states': ['gu', 'ka', 'si', 'de', 'be', 'su'], 'Japan': ['ak', 'ho', 'ta', 'ue', 'mr', 'sm', 'dt'], 'Bengal': 'be'},
 2: {'Islamic and Hindu states': ['ke', 'la', 'go', 'as', 'ne', 'vi', 'ra'], 'Japan (Warring States)': ['od', 'ty', 'mr', 'sm', 'dt', 'ue', 'ho']},
 3: {'Hindu kingdoms': ['ra', 'ma', 'ke', 'go', 'as', 'ne', 'tv'], 'Ceylon': 'la', 'Hong Kong': 'mc'},
 4: {'India': ['mu', 'ni', 'aw', 'gb'], 'Bengal': 'gb', 'Madras': 'gb', 'Carnatic': 'pr', 'Ambur': 'pr', 'Gooty': 'ni', 'Mahratta states': 'ma', 'Maratha Confederacy': 'ma',
     'Mysore': 'my', 'Oudh': 'aw', 'Lahore': 'sk', 'Multan': 'af', 'Sind': 'si', 'Travancore': 'tv', 'Cochin': 'ke', 'Malabar': 'ke', 'Goa': 'pt', 'Assam': 'as',
     'Japan': 'ty', 'Korea': 'jo', 'Nepal': 'ne', 'Yemen': 'ye'},
 5: {'British Raj': 'gb', 'Ceylon': 'gb', 'Malaya': 'gb', 'Hong Kong': 'gb', 'Burma': 'gb', 'Mozambique': None, 'Taiwan': 'mc', 'Qatar': 'om', 'Arabia': ['hj', 'ye', 'om']},
}
# comptoirs et possessions : (époque -> polity -> noms de lieux)
OWN = {
 1: {'pt': 'goa cochin cannanore malacca ormuz kilwa', 'ry': 'shuri', 'br': 'brunei', 'bt': 'banten', 'tn': 'ternate tidore'},
 2: {'pt': 'goa diu daman bassein chaul cochin cannanore colombo galle mannar negombo malacca ormuz mombasa macao', 'es': 'manille cebu',
     'nl': 'pulicat ambon batavia', 'gb': 'surat', 'ry': 'shuri', 'br': 'brunei', 'bt': 'banten', 'tn': 'ternate tidore'},
 3: {'pt': 'goa diu daman macao', 'nl': 'batavia colombo galle jaffna mannar negombo malacca cochin cranganore tuticorin nagapattinam pulicat ambon makassar',
     'gb': 'bombay madras calcutta surat', 'fr': 'pondichery', 'es': 'manille cebu', 'ry': 'shuri', 'br': 'brunei', 'tn': 'ternate tidore', 'om': 'mombasa zanzibar'},
 4: {'pt': 'goa diu daman macao', 'nl': 'batavia colombo galle jaffna mannar negombo malacca cochin cranganore tuticorin nagapattinam ambon makassar',
     'gb': 'bombay madras calcutta surat', 'fr': 'pondichery karaikal mahe chandernagor', 'es': 'manille cebu', 'ry': 'shuri', 'br': 'brunei', 'om': 'mombasa zanzibar'},
 5: {'pt': 'goa diu daman macao', 'nl': 'batavia makassar ambon', 'gb': 'singapour hong_kong penang', 'fr': 'pondichery saigon haiphong hue', 'es': 'manille cebu',
     'ry': 'shuri', 'ru': 'tachkent', 'om': 'mombasa zanzibar mascate'},
}
def table(era):
    t = dict(COMMON); t.update(PER.get(era, {})); return t

def run(era, year):
    d = json.load(open(f'{HB}/w{year}.geojson'))
    feats = [(f['properties'].get('NAME') or '-', shape(f['geometry'])) for f in d['features'] if f['geometry']]
    geoms = [g for _, g in feats]
    tree = STRtree(geoms)
    T = table(era)
    out = {}
    unknown = set()
    for i, x in enumerate(S):
        if x['kind'] in ('pont', 'mer'): continue
        pt = Point(x['lon'], x['lat'])
        hit = [j for j in tree.query(pt) if geoms[j].contains(pt)]
        if not hit:
            # côte : polygone le plus proche à moins de 1°
            near = sorted((geoms[j].distance(pt), j) for j in tree.query(pt.buffer(1.0)))
            hit = [near[0][1]] if near and near[0][0] < 1.0 else []
        name = feats[hit[0]][0] if hit else '-'
        # plusieurs polygones : on prend le plus petit (le plus précis)
        if len(hit) > 1: name = feats[min(hit, key=lambda j: geoms[j].area)][0]
        v = T.get(name)
        if name not in T and name != '-': unknown.add(name)
        if isinstance(v, list):
            v = min(v, key=lambda p: math.hypot((CAPXY[p][0] - x['lon']) * 0.85, CAPXY[p][1] - x['lat']))
        if v: out[x['id']] = v
    for p, names in OWN[era].items():
        for n in names.split():
            i = byid.get(n) if n in byid else byname.get(n)
            if i is None: print('lieu introuvable', era, p, n); continue
            out[S[i]['id']] = p
    return out, unknown

res = {}
for era, year in ERAS.items():
    o, unk = run(era, year)
    res[era] = o
    import collections
    print(era, year, len(o), 'sites attribués |', sorted(collections.Counter(o.values()).items(), key=lambda t: -t[1])[:12], '| polygones non mappés (dans bbox):', sorted(unk)[:14])

# culture de la population : puissance native (époque 1 sans comptoirs européens) ; Europe pour les comptoirs ; sinon plus proche capitale
natives = run(1, 1500)[0]
js = '// Généré par tools/v2/build_owners.py : propriétaires de départ par époque (id de lieu -> puissance) et puissance « native » de chaque lieu.\n'
js += 'export const OWNERS2 = ' + json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n'
nat = {}
for x in S:
    if x['kind'] in ('pont', 'mer'): continue
    p = natives.get(x['id'])
    if not p:
        p = min(CAPXY, key=lambda q: math.hypot((CAPXY[q][0] - x['lon']) * 0.85, CAPXY[q][1] - x['lat']))
    nat[x['id']] = p
js += 'export const NATIVE2 = ' + json.dumps(nat, ensure_ascii=False, separators=(',', ':')) + ';\n'
eur = sorted({S[byid[n] if n in byid else byname[n]]['id'] for e in OWN.values() for p, names in e.items() if p in ('pt', 'nl', 'fr', 'gb', 'es') for n in names.split() if (n in byid or n in byname)})
js += 'export const EUROPEAN_FORTS = new Set(' + json.dumps(eur) + ');\n'
open('js/data/owners2.js', 'w').write(js)
print(len(js) // 1024, 'Ko')
