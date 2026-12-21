"""Catalogue des portraits (v2.18) : style général + « colorized, ink colors », buste jusqu'au bas de l'image, fond blanc uni (détourés ensuite).
Une entrée par catégorie et par civilisation : p_<culture>_<gm|gf|am|af> avec n versions (n = nombre de personnages
fictifs vus en partie, mesuré en simulation). Une entrée par personnage historique : p_<id> (généraux), p_<id> des gouverneurs 'gv_*'.
Fichiers : p_<culture>_<cat>_<1..n>.webp. Idempotent."""
import json, re, os
CAT = os.path.join(os.path.dirname(__file__), '..', 'sprites.json')
CULT = {
 'eu': ('Européenne', 'European',
   ['plate armor and a morion helmet over a ruff collar', 'baroque steel cuirass, lace collar and a plumed hat',
    '18th century red coat with gold epaulettes and a powdered wig', '19th century dark blue uniform with high collar and medals'],
   ['noblewoman in a polished steel breastplate over a velvet gown', 'woman in a riding habit and feathered hat with a commander sash',
    '18th century gown with an officer gorget, hair powdered', 'Victorian woman in a dark military style jacket with medals'],
   ['dark merchant robes and a flat velvet cap', 'black governor robes with a white ruff', 'embroidered frock coat, powdered wig and a ribbon of office',
    'Victorian frock coat, cravat and tall hat'],
   ['Renaissance gown with a lace collar and a hood', 'baroque gown with a pearl necklace and lace cap', '18th century gown with a high powdered hairstyle',
    'Victorian dark dress with a cameo brooch and lace cap']),
 'ar': ('Arabo-ottomane', 'Arab or Ottoman',
   ['turban with an egret plume, chain mail and a scimitar', 'tall janissary style hat and a mail shirt', 'Mamluk style helmet and lamellar armor',
    '19th century fez and a braided dark military tunic with medals'],
   ['noblewoman in an embroidered tunic lined with mail and a veil, holding a dagger', 'woman in a mail coif and a long coat with a jeweled belt',
    'Bedouin chieftain woman in a headcloth and indigo robes with a dagger', 'woman in an embroidered military jacket and a veil with gold coins'],
   ['large white turban and a fur-lined caftan', 'scholar in a green turban and a long robe', 'vizier with a tall hat and a brocade caftan',
    '19th century tarboosh and a frock coat with decorations'],
   ['long embroidered caftan, headscarf with gold coins', 'noblewoman in a veiled headdress with pearls', 'woman in a silk robe and a jeweled cap',
    'woman in a 19th century dress with a lace veil and a brooch'])
 ,'pe': ('Perso-turque', 'Persian or Turkic',
   ['tall red Safavid turban with a baton, armor and a curved sword', 'conical helmet with chain mail and a lamellar coat',
    'Qajar lambskin hat and a braided tunic with cartridge belts', 'Afghan turban, long coat and a jezail rifle strap'],
   ['woman in a mail coif, a tunic and a sword', 'noblewoman in an armored coat and a pointed helmet', 'woman in a tall hat, a brocade coat and a dagger',
    'woman in a headcloth, a quilted coat and a belt with weapons'],
   ['wide turban and a long brocade robe', 'scholar in a white turban with a pen case', 'vizier in a tall hat and a fur collared robe',
    'Qajar official in a lambskin hat and a decorated frock coat'],
   ['woman in a long patterned robe with a jeweled headband', 'noblewoman in a veiled hat with pearls', 'woman in an embroidered coat and a scarf',
    'woman in a Qajar dress and a lace scarf'])
 ,'hi': ('Hindoue', 'Indian',
   ['Rajput turban with a feather, armor and a curved sword', 'Maratha turban, a mail shirt and a shield', 'Vijayanagara cap with a jeweled sash and a dagger',
    '19th century sepoy style coat with a turban and medals'],
   ['Rajput queen in a headcloth with jewelry, an armored tunic and a sword', 'woman warrior in a turban and a quilted jacket, holding a sword',
    'noblewoman in a silk sari with a mail vest and a dagger', 'woman in a turban and a red tunic with a jeweled belt'],
   ['white turban with gold thread and a long coat', 'brahmin minister with a sacred thread and a shawl', 'Mughal style court robe with a jeweled turban',
    'Dewan in a pagri and a coat with a chain of office'],
   ['woman in a silk sari with gold border and jewelry', 'queen in a veil with a jeweled nose ring and necklaces', 'woman in a long skirt and a shawl with bangles',
    'woman in a plain sari with a pearl necklace'])
 ,'sk': ('Sikhe', 'Sikh',
   ['blue turban with a steel quoit, chain mail and a kirpan', 'tall conical dastar with quoits and a long coat', 'yellow turban, armor plates and a shield',
    'turban, a long beard and a coat with a sword belt'],
   ['woman in a blue turban with a steel quoit and a mail vest', 'woman in a saffron dastar and a long tunic with a sword',
    'woman in a turban and armor plates, holding a spear', 'woman in a white turban and a quilted coat with a kirpan'],
   ['white turban and a long silk coat with a shawl', 'turban with a jeweled aigrette and a brocade coat', 'dastar and a plain robe with a pen',
    'turban, a gold embroidered coat and a pearl necklace'],
   ['woman in a head scarf, a long tunic and a shawl', 'woman in a silk salwar suit with a jeweled headband', 'woman in a saffron scarf and a plain robe',
    'woman in a rich embroidered tunic and a veil'])
 ,'zh': ('Chinoise', 'Chinese',
   ['lamellar armor with a plumed helmet', 'Ming general in a red cloak and a winged helmet', 'Qing banner armor with a conical helmet and a queue',
    '19th century Qing military jacket with a rank badge'],
   ['woman in lamellar armor with a phoenix headdress', 'woman general in a red cloak with a sword and a plumed helmet',
    'noble woman in an armored robe with a hairpin', 'woman in a Manchu military jacket with a pearl necklace'],
   ['Ming robe with a winged black hat', 'mandarin robe with a rank badge and a black hat', 'Qing official in a pearl-trimmed hat with a queue',
    'Qing court robe with a coral bead necklace'],
   ['woman in a Ming robe with an ornate hairpin crown', 'noblewoman in a silk robe with a phoenix headdress', 'Manchu woman in a tall headpiece and a long robe',
    'woman in a qipao style jacket with embroidered flowers'])
 ,'ja': ('Japonaise', 'Japanese',
   ['lacquered armor with a horned helmet', 'samurai in armor, a cape and a stern face', 'daimyo in a crescent helmet and a war fan',
    'late Edo samurai in kimono and hakama with two swords'],
   ['onna-bugeisha in armor with a naginata and a headband', 'woman samurai in a kimono, a sash and a short sword', 'noble woman in a hooded armor with a headband',
    'woman in a plain kimono with a tied sleeve cord and a dagger'],
   ['formal kamishimo robes and a tall eboshi hat', 'kimono with a family crest and a calm face', 'court robes of a regent', 'Meiji era western suit with a topknot gone and medals'],
   ['woman in a layered kimono with long hair', 'noble woman in a formal kimono with hairpins', 'woman in an Edo hairstyle with ornate combs',
    'woman in a Meiji era dress with a high collar'])
 ,'ko': ('Coréenne', 'Korean',
   ['Joseon general in armor and a helmet with a long beard', 'official in a red military robe and a tall hat', 'armor with a feathered helmet and a bow case',
    'late Joseon general in a blue robe with a horsehair hat'],
   ['woman in armor with a headband and a bow', 'woman warrior in a long red coat and a hat with a sword', 'noble woman in a hanbok with a dagger',
    'woman in a quilted coat and a headscarf with a spear'],
   ['scholar official in a black gat hat and a blue robe', 'king style red robe and a winged hat', 'official in a crimson robe with a rank badge',
    'yangban in a white coat and a horsehair hat'],
   ['woman in a hanbok with a braided hair crown', 'noble woman in a bright hanbok with a hairpin', 'woman in a green jeogori and a long skirt',
    'queen style hanbok with a great wig ornament'])
 ,'no': ('Nomade des steppes', 'Steppe nomad',
   ['fur hat, a lamellar coat and a recurve bow', 'Mongol helmet with ear flaps and a quilted armor', 'Dzungar pointed hat and a mail shirt',
    'Cossack style fur cap and a long coat with a saber'],
   ['woman in a fur hat and a quilted coat with a bow', 'woman in a tall headdress and a belted coat with a sword', 'woman in a pointed hat and a leather armor',
    'woman in a mail coif and a fur lined coat'],
   ['fur trimmed silk robe and a pointed hat', 'khan in a brocade coat and a fur hat', 'lama in a yellow hat and maroon robes', 'headman in a turban and a sheepskin coat'],
   ['woman in a tall boghta headdress and a silk robe', 'woman in a fur hat with silver ornaments and a coat', 'woman in a long coat and a coin headdress',
    'woman in a colorful robe and a pointed hat with feathers'])
 ,'bu': ('Indochinoise bouddhiste', 'Southeast Asian Buddhist',
   ['golden crown style helmet and a lacquered armor with a sword', 'tall pointed hat and a brocade jacket with a sword', 'silk jacket, a headcloth and a long sword',
    'turban with a feather and a short jacket with a dagger'],
   ['woman in a gold headband and a silk jacket with a sword', 'woman in a pointed hat and a brocade wrap with a dagger',
    'woman in a headcloth and a quilted jacket with a spear', 'woman in a gold diadem and a silk tunic with a sword'],
   ['pointed gold crown and brocade', 'tall hat and a silk robe with a long necklace', 'monk-minister in saffron robes', 'court dress with a gold belt and a winged hat'],
   ['woman in a gold tiered crown and a brocade shawl', 'woman in a silk sarong and a jeweled headdress', 'woman in a long silk jacket with a flower in her hair',
    'woman in a gold necklace and a wrapped skirt with a hairpin'])
 ,'ma': ('Insulindienne', 'Malay or Indonesian',
   ['tengkolok headdress with a kris and a quilted jacket', 'turban with a kris, a shield and a bare chest sash', 'batik headcloth, a mail vest and a kris',
    'Bugis style headcloth and a long jacket with a spear'],
   ['woman in a headcloth and a batik wrap with a kris', 'woman in a quilted jacket with a spear and a headband',
    'woman in a gold headdress and a silk jacket holding a kris', 'woman in a turban and a short mail vest'],
   ['songket robe and a tengkolok headdress', 'sultan style turban and a silk jacket', 'batik cloth with a headcloth and a kris', 'Dutch era formal jacket with a batik headcloth'],
   ['woman in a songket wrap with gold jewelry', 'woman in a kebaya with a batik sarong and flowers in her hair', 'woman in a headcloth and a silk jacket',
    'woman in a sarong with a gold belt and a necklace'])
 ,'af': ('Est-africaine', 'East African',
   ['lion mane headdress and a round shield with a spear', 'white cotton shamma with a gold crown and a sword', 'turban, a mail shirt and a curved sword',
    'Swahili cap and a long white robe with a dagger'],
   ['woman in a headdress with feathers and a shield and a spear', 'woman in a white shawl with a gold crown and a sword',
    'woman in a turban and a mail shirt with a dagger', 'woman in a patterned wrap and a beaded collar with a spear'],
   ['white shamma and a gold cross', 'kanzu robe and an embroidered cap', 'turban and a silk robe with a ring', 'black cape and a round hat with a staff'],
   ['woman in a white shamma with a gold cross', 'woman in a long wrap and a head scarf with gold earrings', 'woman in a kanga with beaded jewelry',
    'woman in a silk robe and a turban with a pendant'])
}

MF = ['young man, clean shaven', 'middle aged with a thick moustache', 'elderly with a long white beard', 'stern scarred face, short beard',
      'trimmed pointed beard, calm gaze', 'shaved head and a sharp gaze', 'sideburns and a calm face', 'mature, grey beard, wise look',
      'broad face, braided moustache', 'lean face, thin beard', 'heavy build, round face, short beard', 'tired eyes, grey stubble',
      'high cheekbones, goatee', 'weathered tanned face', 'young, determined, light moustache', 'scar over the eyebrow, trimmed beard']
FF = ['young woman, serene face', 'middle aged woman with a proud look', 'elderly woman with a wise face', 'severe expression, hair tied back',
      'gentle smile, braided hair', 'sharp intelligent gaze', 'long hair and a calm face', 'mature woman, determined look',
      'round face, warm eyes', 'high cheekbones, hair in a bun', 'weathered face, grey streaks', 'young, bold look',
      'strong jaw, hair pulled back', 'oval face, thoughtful look', 'freckled, soft smile', 'dark eyes, stern mouth']
STYLE = 'colorized, ink colors'
BG = 'plain solid white background, no scenery, no frame, no text'
# nombre de versions par civilisation : mesure en simulation (2 parties de 50 ans : max vu) x ~1,3
N = {  # gm, gf, am, af = plafonds du jeu (Game.spawnPool) : 28 + 12 généraux, 15 + 10 gouverneurs par civilisation ; plus pour les civilisations nombreuses
 'eu': (36, 12, 15, 10), 'pe': (30, 12, 15, 10), 'hi': (32, 12, 15, 10), 'bu': (28, 12, 15, 10), 'no': (28, 12, 15, 10), 'ma': (28, 12, 15, 10),
 'ja': (28, 12, 15, 10), 'zh': (28, 12, 15, 10), 'ar': (28, 12, 15, 10), 'ko': (28, 12, 15, 10), 'af': (28, 12, 15, 10), 'sk': (28, 12, 15, 10)}
FEMALE = ('Malahayati', 'Lakshmibai', 'Durgavati', 'Chand Bibi', 'Tarabai', 'Ahilyabai', 'Taytu', 'Cut Nyak')
cat = json.load(open(CAT))
cat = [e for e in cat if e[4] != 'portraits']
new = []
for c, (nm, adj, gm, gf, am, af) in CULT.items():
    if c not in N: continue
    grp = f'Portraits : {nm}'
    for i, (pre, lst, feats, role, lab) in enumerate((
            ('gm', gm, MF, f'{adj} military commander', 'généraux'), ('gf', gf, FF, f'{adj} female military commander', 'générales'),
            ('am', am, MF, f'{adj} governor or administrator', 'gouverneurs'), ('af', af, FF, f'{adj} female governor or administrator', 'gouverneures'))):
        fl = '{' + '|'.join(feats) + '}'; ol = '{' + '|'.join(lst) + '}'
        pr = f'{STYLE}, bust portrait of a {role}, {fl}, wearing {ol}, dignified, facing slightly sideways, chest and shoulders visible, the bust extends to the bottom edge of the image and is cut off by it, period 1500-1900, {BG}'
        new.append([f'p_{c}_{pre}', f'{nm} : {lab}', grp, pr, 'portraits', N[c][i]])
# personnages historiques
people = json.load(open(os.path.join(os.path.dirname(__file__), 'people.json')))
gnames = {p['name']: p['id'] for p in people if p['kind'] == 'g'}
alias = {}
for p in people:
    if p['kind'] == 'v' and p['name'] in gnames: alias[p['id']] = gnames[p['name']]
def mid(d):
    import re as _r
    y = [int(x) for x in _r.findall(r'\d{3,4}', d or '')]
    return (y[0] + 35) if y else 1700
for p in people:
    if p['kind'] == 'v' and p['id'] in alias: continue
    c = p['cult']
    if c not in CULT: continue
    nm, adj, gm, gf, am, af = CULT[c]
    fem = any(f in p['name'] for f in FEMALE)
    lst = (gf if fem else gm) if p['kind'] == 'g' else (af if fem else am)
    y = mid(p['dates']); b = 0 if y < 1550 else 1 if y < 1700 else 2 if y < 1800 else 3
    costume = lst[min(b, len(lst) - 1)]
    role = ('military commander' if p['kind'] == 'g' else 'statesman and governor')
    who = 'woman' if fem else 'man'
    pr = (f'{STYLE}, bust portrait of {p["name"]}, {'an' if adj[0] in 'AEIOU' else 'a'} {adj} {role}, {who}, dressed as {costume}, '
          f'dignified, facing slightly sideways, chest and shoulders visible, the bust extends to the bottom edge of the image and is cut off by it, period {p["dates"]}, {BG}')
    key = f'p_{p["id"]}'
    new.append([key, p['name'], 'Généraux' if p['kind'] == 'g' else 'Gouverneurs', pr, 'portraits', 1])
cat += new
json.dump(cat, open(CAT, 'w'), ensure_ascii=False, separators=(',', ':'))
os.makedirs(os.path.dirname(os.path.abspath(__file__)), exist_ok=True)
open(os.path.join(os.path.dirname(__file__), '..', '..', 'js', 'data', 'portrait_alias.js'), 'w').write('// portrait d\u2019un gouverneur = celui du g\u00e9n\u00e9ral du m\u00eame nom (g\u00e9n\u00e9r\u00e9 par tools/v2/build_portraits.py)\nexport const ALIAS = ' + json.dumps(alias, ensure_ascii=False) + ';\n')
print(len(new), 'entrées portraits ; total', len(cat), '; alias', len(alias))
