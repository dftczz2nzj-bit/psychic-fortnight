"""Catalogue des sprites SAISONNIERS : ajoute les entrées à tools/sprites.json (clé d_s_*, onglet 'beasts')
et écrit tools/saisons_plan.json (mois + régions où chaque sprite doit apparaître).  Relançable : saute les clés déjà présentes."""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
NOBG = ', ISOLATED CUT-OUT on a pure plain white background, no frame, no border, no vignette, no ground plane, no scenery or sky behind the subject, the subject touches none of the image edges'
REG = {n for n, *_ in json.loads(re.search(r'=\s*(\[\[.*\]\]);', open('js/data/labels.js').read()).group(1))}
def M(a, b):  # mois a..b (1-12), avec passage de l'année
    return list(range(a, b + 1)) if a <= b else list(range(a, 13)) + list(range(1, b + 1))
BOREAL = ['Sibérie', 'Mandchourie']; ASIEC = ['Transoxiane', 'Steppe kirghize', 'Turkestan oriental', 'Gobi', 'Mongolie']
HIMA = ['Himalaya', 'Tibet', 'Népal', 'Cachemire']; INN = ['Hindoustan', 'Pendjab', 'Rajputana', 'Sindh', 'Malwa', 'Gujarat']
INE = ['Bengale', 'Assam', 'Orissa']; INS = ['Deccan', 'Carnatic', 'Malabar', 'Ceylan']; INDE = INN + INE + INS
PERSE = ['Perse', 'Plateau iranien', 'Khorassan', 'Baloutchistan', 'Afghanistan']; PROCHE = ['Syrie', 'Mésopotamie', 'Anatolie', 'Caucase']
ARAB = ['Arabie', 'Hedjaz', 'Yémen', 'Oman']; NIL = ['Égypte', 'Nubie', 'Soudan']; AFRE = ['Abyssinie', 'Somalie', 'Côte swahilie']
CHN = ['Chine du Nord', 'Chine du Sud', 'Sichuan', 'Yunnan']; EST = ['Corée', 'Japon', 'Formose']
IDC = ['Annam', 'Tonkin', 'Cambodge', 'Siam', 'Birmanie']; INSU = ['Malaisie', 'Sumatra', 'Java', 'Bornéo', 'Célèbes', 'Philippines', 'Nouvelle-Guinée']
TEMP = CHN[:2] + EST + ['Anatolie', 'Caucase', 'Perse', 'Khorassan', 'Transoxiane', 'Afghanistan', 'Cachemire', 'Pendjab']
NORD = BOREAL + ASIEC + ['Corée', 'Japon', 'Chine du Nord', 'Caucase', 'Anatolie', 'Plateau iranien', 'Khorassan', 'Afghanistan'] + HIMA
MOUSSON = INDE + IDC + ['Yunnan', 'Chine du Sud', 'Formose']
ALL = None
G = {'ar': 'Saisons · Arbres', 'ch': 'Saisons · Champs et récoltes', 're': 'Saisons · Relief et neige', 'gl': 'Saisons · Glace et eau',
     'fa': 'Saisons · Faune migratrice', 'no': 'Saisons · Nomades et élevage', 'fe': 'Saisons · Fêtes et scènes', 'me': 'Saisons · Mer et vents', 'at': 'Saisons · Atmosphère'}
E = []   # (cat, slug, label, kind, text, colors, n, months, regions)
def add(cat, slug, label, kind, text, colors, n, months, regions): E.append((cat, slug, label, kind, text, colors, n, months, regions))
# ---------- ARBRES (obj) ----------
T = [
 ('feuillus_printemps', 'Feuillus au printemps', 'small group of broadleaf trees with fresh pale green young leaves and buds', 'pale fresh green', M(3, 5), TEMP + CHN),
 ('feuillus_automne', 'Feuillus en automne', 'small group of broadleaf trees in autumn colours, leaves falling', 'orange, ochre, russet', M(10, 11), TEMP + BOREAL),
 ('feuillus_nus', 'Feuillus nus', 'small group of leafless bare broadleaf trees in winter, thin branches', 'grey-brown', M(12, 2), TEMP + BOREAL),
 ('feuillus_neige', 'Feuillus sous la neige', 'small group of bare broadleaf trees with snow on the branches', 'grey-brown, white snow', M(12, 3), TEMP + BOREAL),
 ('erable_rouge', 'Érable rouge d’automne', 'Japanese maple tree with brilliant crimson red leaves', 'crimson, scarlet', M(10, 11), EST + ['Chine du Nord']),
 ('erable_printemps', 'Érable au printemps', 'Japanese maple tree with tender young light-green and reddish leaves', 'light green, pink-red', M(4, 5), EST),
 ('cerisier_bourgeons', 'Cerisier en bourgeons', 'cherry tree in bud, bare branches with swelling pink buds', 'brown, pink buds', M(3, 3), EST),
 ('cerisier_fleurs', 'Cerisier en fleurs', 'cherry tree in full blossom covered in pink-white flowers', 'pink, white', M(3, 4), EST),
 ('cerisier_petales', 'Cerisier, chute des pétales', 'cherry tree shedding petals that drift in the wind, first green leaves', 'pink petals, light green', M(4, 5), EST),
 ('prunier_fleurs', 'Prunier en fleurs', 'plum tree with a few white and pink blossoms on bare gnarled branches, late winter', 'white, pink, dark branches', M(2, 3), CHN + ['Corée', 'Japon']),
 ('abricotier_fleurs', 'Abricotier en fleurs', 'apricot tree in blossom, white-pink flowers, orchard tree', 'white, pale pink', M(3, 4), ['Cachemire', 'Afghanistan', 'Transoxiane', 'Perse', 'Anatolie']),
 ('pecher_fleurs', 'Pêcher en fleurs', 'peach tree in pink blossom', 'pink', M(3, 4), CHN + ['Corée', 'Japon', 'Perse']),
 ('ginkgo_dore', 'Ginkgo doré', 'ginkgo tree with fan-shaped bright golden yellow leaves', 'golden yellow', M(10, 11), CHN[:2] + EST),
 ('bouleau_dore', 'Bouleau d’automne', 'group of birch trees with golden yellow leaves, white trunks', 'golden yellow, white', M(9, 10), BOREAL + ['Mongolie', 'Steppe kirghize', 'Corée']),
 ('bouleau_neige', 'Bouleau sous la neige', 'group of birch trees, white trunks, bare branches heavy with snow', 'white, grey', M(11, 3), BOREAL + ['Mongolie', 'Steppe kirghize']),
 ('peuplier_dore', 'Peupliers dorés', 'row of tall poplar trees with golden autumn leaves', 'golden yellow', M(10, 10), ASIEC + ['Perse', 'Khorassan', 'Afghanistan', 'Cachemire']),
 ('saule_printemps', 'Saule pleureur au printemps', 'weeping willow with long fresh yellow-green branches', 'yellow-green', M(3, 5), CHN[:2] + EST + ['Mésopotamie']),
 ('chene_automne', 'Chêne d’automne', 'old oak tree with brown and orange leaves', 'brown, orange', M(10, 11), ['Anatolie', 'Caucase', 'Corée', 'Japon', 'Chine du Nord']),
 ('platane_chinar', 'Chinar d’automne', 'huge chinar plane tree with red and orange autumn leaves', 'red, orange', M(10, 11), ['Cachemire', 'Afghanistan', 'Perse', 'Anatolie']),
 ('murier_printemps', 'Mûrier de printemps', 'mulberry tree pruned low with fresh broad green leaves for silkworms', 'fresh green', M(4, 6), CHN[:2] + ['Transoxiane', 'Perse', 'Anatolie', 'Japon']),
 ('conifere_neige', 'Conifères sous la neige', 'small group of spruce and fir trees heavily laden with snow', 'dark green, white snow', M(11, 3), BOREAL + HIMA + ['Japon', 'Corée', 'Caucase', 'Mongolie']),
 ('conifere_givre', 'Conifères givrés', 'small group of conifers covered in white hoarfrost, icy', 'blue-white, frosted green', M(12, 2), BOREAL + ['Mongolie', 'Steppe kirghize']),
 ('conifere_degel', 'Conifères au dégel', 'small group of conifers with snow sliding off the branches, dripping, dark green showing', 'dark green, melting snow', M(3, 4), BOREAL + HIMA + ['Japon', 'Corée']),
 ('pin_japonais_neige', 'Pin japonais sous la neige', 'a single Japanese pine tree shaped by pruning, snow resting on its flat branches', 'green, white snow', M(12, 3), ['Japon', 'Corée']),
 ('cedre_neige', 'Cèdres de l’Himalaya sous la neige', 'tall deodar cedar trees snow-covered on a mountainside', 'dark green, white', M(11, 3), HIMA + ['Afghanistan']),
 ('bambou_neige', 'Bambous sous la neige', 'bamboo grove bent under the weight of snow', 'green, white snow', M(12, 2), CHN + ['Japon', 'Corée']),
 ('bambou_vent', 'Bambous dans le vent de mousson', 'bamboo grove bending in strong monsoon wind and rain', 'green, grey rain', M(6, 9), MOUSSON),
 ('palmier_tempete', 'Palmiers dans la tempête', 'coconut palms bent by strong storm wind, fronds streaming', 'green, grey sky tint', M(6, 11), INDE + INSU + IDC),
 ('palmier_dattes', 'Palmier dattier chargé', 'date palm with heavy hanging bunches of ripe red-brown dates', 'green, red-brown', M(8, 10), ARAB + ['Mésopotamie', 'Égypte', 'Perse', 'Sindh']),
 ('teck_sec', 'Teck sans feuilles', 'teak trees leafless in the dry season, bare branches, a few brown leaves', 'grey-brown', M(12, 4), ['Birmanie', 'Siam', 'Malabar', 'Deccan', 'Carnatic']),
 ('teck_vert', 'Teck de mousson', 'teak trees with huge fresh green leaves in monsoon rain', 'lush green', M(6, 10), ['Birmanie', 'Siam', 'Malabar', 'Deccan', 'Carnatic']),
 ('mangrove_haute', 'Mangrove à marée haute', 'mangrove trees with roots submerged in water at high tide', 'green, blue-grey water', M(1, 12), ['Bengale', 'Malaisie', 'Sumatra', 'Bornéo', 'Orissa', 'Malabar', 'Birmanie']),
 ('mangrove_basse', 'Mangrove à marée basse', 'mangrove trees with tangled stilt roots exposed above mud at low tide', 'green, brown mud', M(1, 12), ['Bengale', 'Malaisie', 'Sumatra', 'Bornéo', 'Orissa', 'Malabar', 'Birmanie']),
 ('banian_mousson', 'Banian de mousson', 'large banyan tree with aerial roots, rain-soaked dark green leaves', 'dark green', M(6, 9), INDE + IDC),
 ('olivier_recolte', 'Olivier à la récolte', 'old olive tree with silver leaves and harvest nets spread under it', 'silver green, dark olives', M(11, 12), ['Syrie', 'Anatolie']),
 ('grenadier_fruits', 'Grenadier chargé', 'pomegranate tree with ripe red fruits splitting open', 'red, green', M(9, 11), PERSE + ['Transoxiane', 'Cachemire', 'Anatolie']),
 ('oranger_fruits', 'Oranger chargé', 'orange or mandarin tree full of ripe orange fruits', 'orange, dark green', M(11, 2), CHN[1:] + ['Japon', 'Formose', 'Anatolie']),
 ('kaki_nu', 'Kakis sur arbre nu', 'bare persimmon tree in late autumn with bright orange fruits hanging on the branches', 'orange, black branches', M(11, 12), ['Corée', 'Japon', 'Chine du Nord']),
 ('vigne_vendanges', 'Vigne aux vendanges', 'vine trellis heavy with ripe grape bunches, yellowing leaves', 'purple, yellow green', M(8, 10), ['Transoxiane', 'Perse', 'Afghanistan', 'Cachemire', 'Anatolie', 'Caucase', 'Syrie', 'Khorassan']),
 ('vigne_nue', 'Vigne en hiver', 'pruned bare vine trellis in winter, gnarled stumps', 'brown', M(12, 2), ['Transoxiane', 'Perse', 'Afghanistan', 'Cachemire', 'Anatolie', 'Caucase', 'Syrie', 'Khorassan']),
 ('figuier_fruits', 'Figuier chargé', 'fig tree with ripe figs and broad leaves', 'green, purple', M(8, 9), ['Syrie', 'Anatolie', 'Perse', 'Égypte', 'Mésopotamie']),
]
for s, l, t, c, mo, rg in T: add('ar', s, l, 'o', t, c, 2, mo, rg)
# ---------- CHAMPS (vignettes) ----------
F = [
 ('ble_labour', 'Champ de blé labouré', 'a field of freshly plowed brown furrows with a farmer and two oxen', 'brown earth', M(10, 11), INN + PERSE + ['Chine du Nord', 'Anatolie', 'Transoxiane']),
 ('ble_pousse', 'Jeunes pousses de blé', 'a field of young green wheat shoots in rows', 'tender green', M(11, 2), INN + PERSE + ['Chine du Nord', 'Anatolie', 'Transoxiane']),
 ('ble_vert', 'Blé vert', 'a field of tall green wheat, ears forming', 'green', M(2, 4), INN + PERSE + ['Chine du Nord', 'Anatolie', 'Transoxiane']),
 ('ble_dore', 'Blé doré', 'a field of ripe golden wheat swaying in the wind', 'golden yellow', M(4, 6), INN + PERSE + ['Chine du Nord', 'Anatolie', 'Transoxiane']),
 ('ble_gerbes', 'Gerbes de blé', 'a harvested wheat field with stacked sheaves and reapers with sickles', 'gold, straw', M(4, 7), INN + PERSE + ['Chine du Nord', 'Anatolie', 'Transoxiane']),
 ('chaume', 'Chaume', 'a harvested field of short straw stubble with a few straw stacks', 'straw yellow, brown', M(6, 9), INN + PERSE + ['Chine du Nord', 'Anatolie', 'Transoxiane']),
 ('orge_doree', 'Orge dorée', 'a field of ripe barley with long bearded ears', 'pale gold', M(5, 6), PERSE + PROCHE + ARAB + ['Tibet']),
 ('riz_inonde', 'Rizière inondée vide', 'a flooded empty rice paddy mirroring the sky, with low earth dykes', 'silver blue, brown dykes', M(5, 6), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('riz_repiquage', 'Repiquage du riz', 'a flooded rice paddy with rows of newly planted seedlings and a few workers bent over', 'pale green, silver', M(5, 7), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('riz_tendre', 'Riz tendre', 'a rice paddy with bright light-green young rice plants over shining water', 'bright light green', M(6, 8), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('riz_dense', 'Riz en épis', 'a rice paddy with dense dark green rice at full height', 'dark green', M(7, 9), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('riz_dore', 'Riz doré', 'a rice paddy with ripe golden drooping rice ears', 'golden yellow', M(9, 11), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('riz_gerbes', 'Gerbes de riz', 'rice harvest, bundles of rice sheaves drying on racks in a cut field', 'gold, straw', M(10, 12), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('riz_chaume', 'Chaume de riz', 'a harvested rice paddy with stubble and smoke from burning straw', 'brown, grey smoke', M(11, 1), CHN[1:] + IDC + INE + INS + ['Japon', 'Corée', 'Java', 'Philippines']),
 ('terrasses_inondees', 'Terrasses de riz inondées', 'terraced rice paddies on a hillside flooded, reflecting the sky in stepped mirrors', 'silver blue, brown', M(4, 6), ['Yunnan', 'Chine du Sud', 'Tonkin', 'Philippines', 'Java', 'Japon', 'Népal', 'Sumatra']),
 ('terrasses_vertes', 'Terrasses de riz vertes', 'terraced rice paddies on a hillside in green', 'green', M(6, 9), ['Yunnan', 'Chine du Sud', 'Tonkin', 'Philippines', 'Java', 'Japon', 'Népal', 'Sumatra']),
 ('terrasses_dorees', 'Terrasses de riz dorées', 'terraced rice paddies on a hillside golden at harvest', 'gold', M(9, 11), ['Yunnan', 'Chine du Sud', 'Tonkin', 'Philippines', 'Java', 'Japon', 'Népal', 'Sumatra']),
 ('terrasses_seches', 'Terrasses au repos', 'terraced fields on a hillside bare after harvest, brown steps', 'brown, ochre', M(12, 3), ['Yunnan', 'Chine du Sud', 'Tonkin', 'Philippines', 'Java', 'Japon', 'Népal', 'Sumatra']),
 ('millet_dore', 'Millet doré', 'a field of ripe millet with drooping golden heads', 'golden brown', M(9, 10), ['Chine du Nord', 'Deccan', 'Rajputana', 'Gujarat', 'Mandchourie', 'Corée', 'Malwa']),
 ('sorgho', 'Sorgho', 'a field of tall sorghum with red-brown seed heads', 'red-brown', M(9, 10), ['Chine du Nord', 'Mandchourie', 'Deccan', 'Rajputana', 'Abyssinie', 'Soudan', 'Nubie']),
 ('mais_vert', 'Maïs vert', 'a field of tall green maize with tassels', 'green', M(6, 8), ['Chine du Nord', 'Chine du Sud', 'Sichuan', 'Yunnan', 'Hindoustan']),
 ('canne_verte', 'Canne à sucre', 'a field of tall green sugarcane stalks', 'green', M(1, 12), ['Hindoustan', 'Bengale', 'Pendjab', 'Chine du Sud', 'Java', 'Philippines', 'Égypte']),
 ('canne_coupe', 'Coupe de la canne', 'workers cutting sugarcane, bundles loaded on an ox cart', 'green, brown', M(12, 3), ['Hindoustan', 'Bengale', 'Pendjab', 'Chine du Sud', 'Java', 'Philippines', 'Égypte']),
 ('coton_fleurs', 'Cotonniers en fleurs', 'a field of cotton plants with pale flowers and green bolls', 'green, cream', M(7, 9), ['Gujarat', 'Deccan', 'Pendjab', 'Sindh', 'Égypte', 'Transoxiane', 'Chine du Nord', 'Anatolie']),
 ('coton_recolte', 'Récolte du coton', 'a field of cotton with open white bolls and pickers with baskets', 'white, brown', M(9, 11), ['Gujarat', 'Deccan', 'Pendjab', 'Sindh', 'Égypte', 'Transoxiane', 'Chine du Nord', 'Anatolie']),
 ('the_plants', 'Théiers', 'a hillside of neat rows of green tea bushes', 'deep green', M(4, 10), ['Chine du Sud', 'Yunnan', 'Japon', 'Assam', 'Ceylan', 'Formose']),
 ('the_givre', 'Théiers givrés', 'a hillside of tea bushes dusted with frost and snow', 'green, white', M(12, 2), ['Chine du Sud', 'Yunnan', 'Japon', 'Formose']),
 ('indigo', 'Indigo en fleurs', 'a field of indigo plants with small pink flowers and vats at the edge', 'blue-green, pink', M(7, 9), ['Bengale', 'Hindoustan', 'Gujarat', 'Carnatic', 'Java']),
 ('jute', 'Jute dans l’eau', 'tall jute plants cut and soaking in bundles in a pond', 'green, brown', M(7, 9), ['Bengale', 'Assam']),
 ('moutarde_jaune', 'Moutarde en fleurs', 'a field blazing yellow with flowering mustard', 'bright yellow', M(1, 3), ['Pendjab', 'Hindoustan', 'Rajputana', 'Malwa']),
 ('colza_jaune', 'Colza en fleurs', 'a field blazing yellow with flowering rapeseed among hills', 'bright yellow', M(3, 4), ['Sichuan', 'Yunnan', 'Chine du Sud', 'Corée', 'Japon']),
 ('safran', 'Champ de safran', 'a field of purple saffron crocus flowers with harvesters', 'purple, orange', M(10, 11), ['Cachemire', 'Perse', 'Khorassan', 'Anatolie']),
 ('lotus_fleurs', 'Étang de lotus fleuris', 'a pond of lotus leaves and pink flowers', 'pink, green', M(6, 8), CHN + EST + INDE[:2] + IDC),
 ('lotus_sec', 'Étang de lotus fané', 'a pond with brown dried lotus stalks and seed pods in winter', 'brown, grey', M(11, 2), CHN + EST + IDC),
 ('verger_fleurs', 'Verger en fleurs', 'an orchard of blossoming fruit trees in rows', 'white, pink', M(3, 4), TEMP),
 ('verger_fruits', 'Verger de fruits', 'an orchard with ripe fruit and ladders against trees', 'green, red, yellow', M(7, 10), TEMP),
 ('jardin_ete', 'Potager d’été', 'a walled vegetable garden full of squashes, beans and melons', 'green, yellow', M(6, 9), TEMP + ['Perse', 'Mésopotamie']),
 ('champ_neige', 'Champs sous la neige', 'snow-covered fields with straw stacks and a farm hut', 'white, brown', M(12, 2), BOREAL + TEMP[:6] + ['Corée', 'Japon', 'Mongolie']),
 ('champ_gele', 'Champs gelés', 'frozen hard brown fields with frost and bare furrows', 'grey-brown, white frost', M(12, 2), TEMP + BOREAL),
 ('champ_boue', 'Champs de boue du dégel', 'muddy fields with puddles and melting patches of snow in early spring', 'brown mud, silver puddles', M(3, 4), TEMP + BOREAL + ['Mongolie']),
 ('champ_crue', 'Champs inondés par la crue', 'farmland flooded by a river in spate, brown water with treetops and huts on mounds', 'brown water', M(7, 9), NIL + INN[:2] + ['Sindh', 'Bengale', 'Cambodge', 'Mésopotamie']),
 ('champ_sec', 'Terre craquelée', 'a drought-cracked dry field with a dead tree and a thin cattle skeleton, parched earth', 'ochre, cream', M(3, 6), INDE + ARAB + PERSE + AFRE + ['Mésopotamie']),
 ('paturage_vert', 'Pâturage vert', 'a green flowery meadow with grazing sheep, spring grass', 'bright green, flowers', M(4, 6), ASIEC + HIMA + ['Anatolie', 'Caucase', 'Plateau iranien', 'Mongolie']),
 ('paturage_jaune', 'Pâturage séché', 'a dry yellow grass pasture of the late summer steppe with a few sheep', 'straw yellow', M(7, 9), ASIEC + ['Anatolie', 'Plateau iranien', 'Mandchourie']),
 ('paturage_neige', 'Pâturage sous la neige', 'a snow-covered steppe pasture with hardy sheep scratching the snow', 'white, grey', M(12, 3), ASIEC + BOREAL + ['Anatolie', 'Plateau iranien']),
 ('meules_foin', 'Meules de foin', 'conical haystacks in a mown meadow in late summer', 'gold, green', M(7, 9), BOREAL + ASIEC + ['Caucase', 'Anatolie', 'Corée', 'Japon']),
]
for s, l, t, c, mo, rg in F: add('ch', s, l, 'v', t, c, 3, mo, rg)
# ---------- RELIEF ET NEIGE (obj) ----------
R = [
 ('himalaya_neige', 'Himalaya enneigé', 'high jagged Himalayan peaks completely white with snow and glaciers', 'white, blue shadows', M(11, 4), HIMA, 2),
 ('himalaya_fonte', 'Himalaya, fonte printanière', 'high Himalayan peaks with patchy melting snow showing dark rock and streaks of meltwater', 'white, dark grey rock', M(5, 6), HIMA, 2),
 ('himalaya_rocs', 'Himalaya en été', 'high Himalayan peaks mostly bare rock with only high snow caps', 'brown grey rock, white caps', M(7, 10), HIMA, 2),
 ('karakoram_neige', 'Karakoram enneigé', 'wild Karakoram peaks covered in snow and hanging glaciers', 'white, blue', M(11, 5), ['Cachemire', 'Afghanistan', 'Turkestan oriental'], 2),
 ('hindoukouch_neige', 'Hindou Kouch enneigé', 'dry Hindu Kush ridge covered in thick snow', 'white, grey', M(11, 4), ['Afghanistan', 'Cachemire'], 2),
 ('tianshan_neige', 'Tian Shan enneigé', 'Tian Shan mountain chain with snowy slopes and alpine meadows below', 'white, green', M(11, 4), ['Turkestan oriental', 'Steppe kirghize', 'Transoxiane'], 2),
 ('altai_neige', 'Altaï enneigé', 'rounded Altai mountains under heavy snow with dark conifer forest', 'white, dark green', M(10, 4), ['Sibérie', 'Mongolie', 'Steppe kirghize'], 2),
 ('caucase_neige', 'Caucase enneigé', 'steep Caucasus peaks covered in snow with glaciers', 'white, blue', M(10, 5), ['Caucase'], 2),
 ('zagros_neige', 'Zagros et Taurus enneigés', 'rugged arid mountains dusted with snow on the peaks, Taurus and Zagros', 'white, ochre rock', M(12, 3), ['Anatolie', 'Perse', 'Mésopotamie', 'Plateau iranien'], 2),
 ('elbourz_neige', 'Elbourz enneigé', 'Alborz range with a snow-capped volcano cone above arid slopes', 'white, ochre', M(11, 4), ['Perse', 'Plateau iranien'], 2),
 ('alpes_japonaises', 'Alpes japonaises enneigées', 'steep Japanese Alps ridges deep in snow with dark forests', 'white, dark green', M(11, 4), ['Japon'], 2),
 ('fuji_neige', 'Fuji enneigé', 'a perfect snow-covered volcano cone with a long white skirt', 'white, blue shadows', M(10, 6), ['Japon'], 2),
 ('fuji_nu', 'Fuji d’été', 'a perfect volcano cone mostly bare dark reddish rock with a small white cap and a thin cloud', 'dark red-grey, small white', M(7, 9), ['Japon'], 2),
 ('volcan_fumee', 'Volcan fumant sous la neige', 'a snow-covered volcano with smoke rising from its crater', 'white, grey smoke', M(11, 3), ['Japon', 'Plateau iranien', 'Anatolie', 'Java'], 2),
 ('chaine_himalaya_neige', 'Chaîne himalayenne givrée', 'long chain of high mountains fully snow-covered', 'white', M(11, 4), HIMA, 2),
 ('chaine_aride_neige', 'Chaîne aride poudrée', 'arid rocky mountain chain lightly dusted with snow in streaks', 'ochre, white streaks', M(12, 2), ['Plateau iranien', 'Anatolie', 'Mongolie', 'Gobi', 'Turkestan oriental', 'Tibet'], 2),
 ('chaine_forestiere_neige', 'Chaîne forestière enneigée', 'forested mountain chain with snow on conifers and ridges', 'dark green, white', M(11, 3), BOREAL + EST + ['Caucase'] + CHN[:1], 2),
 ('chaine_steppe_neige', 'Chaîne de steppe enneigée', 'smooth steppe mountain chain blanketed in snow', 'white, pale grey', M(11, 3), ASIEC, 2),
 ('chaine_volcanique_neige', 'Chaîne volcanique enneigée', 'chain of volcanic cones capped with snow', 'white, dark rock', M(11, 3), ['Japon', 'Corée', 'Anatolie', 'Plateau iranien'], 2),
 ('colline_neige_tempere', 'Collines tempérées sous la neige', 'low rolling hills covered in snow with bare trees', 'white, grey-brown', M(12, 2), TEMP, 2),
 ('colline_neige_boreale', 'Collines boréales sous la neige', 'low rolling hills with snowy conifer forest', 'white, dark green', M(11, 3), BOREAL, 2),
 ('colline_neige_steppe', 'Collines de steppe sous la neige', 'smooth steppe hills under thin wind-blown snow, grass tufts showing', 'white, straw', M(12, 3), ASIEC, 2),
 ('colline_verte_printemps', 'Collines vertes de printemps', 'rolling hills fresh bright green with scattered flowers', 'bright green', M(4, 5), ASIEC + ['Anatolie', 'Caucase', 'Plateau iranien', 'Perse', 'Afghanistan'], 2),
 ('col_ferme', 'Col fermé par la neige', 'a mountain pass blocked by deep snowdrift with a stranded signpost and a cairn', 'white, grey', M(11, 4), HIMA + ['Afghanistan', 'Caucase', 'Turkestan oriental'], 2),
 ('col_ouvert', 'Col ouvert', 'a clear dry mountain pass with a track and prayer flags, no snow', 'grey, ochre, flag colours', M(6, 9), HIMA + ['Afghanistan', 'Caucase', 'Turkestan oriental'], 2),
 ('avalanche', 'Avalanche', 'a snow avalanche tumbling down a steep slope with a powder cloud', 'white, grey', M(2, 4), HIMA + ['Caucase', 'Japon', 'Turkestan oriental'], 2),
 ('neves_fonte', 'Névés en fonte', 'snowfields melting into streams between rocks, rivulets of meltwater', 'white, blue, grey', M(5, 7), HIMA + ['Caucase', 'Turkestan oriental', 'Steppe kirghize'], 2),
 ('cascade_gelee', 'Cascade gelée', 'a frozen waterfall of hanging icicles on a cliff', 'blue-white', M(12, 2), BOREAL + ['Japon', 'Corée', 'Caucase'] + HIMA, 2),
 ('cascade_crue', 'Cascade en crue de mousson', 'a thundering waterfall swollen by monsoon rain with spray', 'white, brown water', M(6, 9), MOUSSON, 2),
 ('glacier_fonte', 'Glacier en fonte', 'a glacier snout releasing a turbid meltwater river, ice blocks falling', 'blue-white, grey', M(6, 8), HIMA + ['Turkestan oriental', 'Caucase'], 2),
 ('falaise_glacons', 'Falaise de glaçons', 'a rocky cliff covered in thick hanging icicles', 'blue-white, grey', M(12, 2), BOREAL + ['Japon', 'Corée', 'Caucase'], 2),
 ('dunes_vent_hiver', 'Dunes givrées', 'sand dunes with frost on the crests and a dusting of snow, cold desert', 'ochre, white', M(12, 2), ['Gobi', 'Turkestan oriental', 'Transoxiane', 'Mongolie'], 2),
]
for s, l, t, c, mo, rg, n in R: add('re', s, l, 'o', t, c, n, mo, rg)
# ---------- GLACE ET EAU (vignettes) ----------
GL = [
 ('fleuve_gele_droit', 'Fleuve gelé (tronçon droit)', 'a straight stretch of frozen river covered in ice and thin snow, seen from above, banks on both sides', 'white, pale blue', M(12, 2), BOREAL + ASIEC[:3] + ['Chine du Nord', 'Caucase', 'Mongolie'], 3),
 ('fleuve_gele_courbe', 'Fleuve gelé (méandre)', 'a meander of frozen river with snowy banks and cracks in the ice, seen from above', 'white, pale blue', M(12, 2), BOREAL + ASIEC[:3] + ['Chine du Nord', 'Caucase', 'Mongolie'], 3),
 ('fleuve_pris_glaces', 'Fleuve qui prend en glace', 'a river with thin new ice forming at the banks and drifting slush, open water in the middle', 'grey-blue, white', M(11, 11), BOREAL + ASIEC[:3] + ['Chine du Nord', 'Caucase', 'Mongolie'], 2),
 ('fleuve_debacle', 'Débâcle du fleuve', 'a river breaking up in spring, big ice blocks drifting and crashing, seen from the bank', 'white, grey water', M(3, 4), BOREAL + ASIEC[:3] + ['Chine du Nord', 'Caucase', 'Mongolie'], 3),
 ('fleuve_embacle', 'Embâcle de glace', 'an ice jam piled up against a river bend with flooded bank', 'white, brown water', M(3, 4), BOREAL + ['Chine du Nord', 'Mongolie'], 2),
 ('lac_gele_fissures', 'Lac gelé fissuré', 'a large frozen lake with long cracks and pressure ridges in the ice, snowy shore', 'blue-white', M(12, 3), BOREAL + ['Mongolie', 'Steppe kirghize', 'Japon', 'Tibet'], 3),
 ('lac_peche_glace', 'Pêche sur le lac gelé', 'people fishing through round holes in the ice of a frozen lake with small tents and sledges', 'white, brown, blue', M(12, 3), BOREAL + ['Japon', 'Corée', 'Mongolie'], 2),
 ('route_glace', 'Route de glace', 'a track marked by branches across a frozen river with a sledge convoy', 'white, brown', M(12, 3), BOREAL + ['Mongolie'], 2),
 ('banquise_plaques', 'Banquise en plaques', 'large flat plates of sea ice with dark leads of water between them, seen from above', 'white, blue-grey', M(12, 3), BOREAL + ['Japon'], 3),
 ('banquise_glacons', 'Glaçons dispersés', 'scattered ice floes and small ice blocks drifting on dark water', 'white, grey-blue', M(11, 5), BOREAL + ['Japon'], 3),
 ('banquise_hummocks', 'Banquise en hummocks', 'jumbled hummocks and pressure ridges of sea ice piled up by the wind', 'white, blue', M(1, 3), ['Transoxiane', 'Steppe kirghize', 'Caucase', 'Sibérie', 'Mandchourie'], 2),
 ('banquise_cote', 'Glaces échouées sur la côte', 'drift ice stranded on a rocky shore, pile of ice blocks and seabirds', 'white, grey', M(1, 4), ['Japon', 'Mandchourie', 'Sibérie', 'Corée'], 2),
 ('baie_gelee', 'Baie gelée', 'a small harbour bay frozen over with fishing boats stuck in the ice', 'white, brown', M(1, 3), ['Mandchourie', 'Corée', 'Chine du Nord', 'Japon', 'Sibérie'], 2),
 ('crue_nappe', 'Nappe de crue', 'a wide sheet of brown flood water covering a plain with treetops and huts on mounds', 'brown water, green tops', M(7, 9), NIL + ['Sindh', 'Pendjab', 'Bengale', 'Mésopotamie', 'Cambodge', 'Birmanie', 'Siam'], 3),
 ('crue_village', 'Village sur butte inondé', 'a village on a raised mound surrounded by flood water, people in small canoes', 'brown water, thatch', M(7, 10), NIL + ['Bengale', 'Sindh', 'Cambodge', 'Siam', 'Birmanie'], 2),
 ('foret_inondee', 'Forêt inondée', 'a forest standing in water, tree trunks half submerged, fishermen in a canoe', 'green, brown water', M(6, 11), ['Cambodge', 'Siam', 'Birmanie', 'Sumatra', 'Bornéo', 'Bengale'], 3),
 ('lac_gonfle', 'Lac gonflé de mousson', 'a lake swollen out of its banks, reeds and huts on stilts flooded, wide brown water', 'brown, green reeds', M(6, 11), ['Cambodge', 'Siam', 'Birmanie'], 2),
 ('lac_roseaux_sec', 'Lac asséché', 'a nearly dry lake bed with cracked mud, a puddle and reeds, dry season', 'brown, cream', M(12, 4), ['Cambodge', 'Siam', 'Birmanie'], 2),
 ('village_pilotis', 'Village sur pilotis en crue', 'a village on tall stilts with water flowing beneath and boats tied at the ladders', 'brown, thatch, water', M(6, 11), ['Cambodge', 'Siam', 'Birmanie', 'Annam', 'Tonkin', 'Bornéo', 'Malaisie', 'Sumatra'], 3),
 ('village_pilotis_sec', 'Village sur pilotis en saison sèche', 'a stilt village standing high above dry cracked ground, ladders reaching down, boats beached', 'brown, thatch', M(1, 4), ['Cambodge', 'Siam', 'Birmanie', 'Annam', 'Tonkin', 'Bornéo', 'Malaisie', 'Sumatra'], 2),
 ('delta_inonde', 'Delta inondé', 'river delta channels overflowing with a patchwork of flooded fields, seen from above', 'brown, green, silver', M(6, 10), ['Cambodge', 'Annam', 'Tonkin', 'Bengale', 'Birmanie', 'Égypte', 'Sumatra'], 2),
 ('oued_crue', 'Oued en crue soudaine', 'a desert wadi suddenly filled by a brown flash flood with debris and surprised camels', 'brown water, ochre', M(10, 3), ARAB + PERSE + ['Égypte', 'Nubie', 'Somalie', 'Mésopotamie'], 2),
 ('marais_gel', 'Marais gelé', 'a frozen marsh with reeds sticking out of the ice and a heron', 'pale yellow reeds, white', M(12, 2), BOREAL + ['Chine du Nord', 'Corée', 'Japon', 'Caucase'], 2),
 ('flaques_degel', 'Flaques de dégel', 'puddles and meltwater rivulets across a muddy melting plain with leftover snow patches', 'brown, silver, white', M(3, 4), BOREAL + ASIEC + ['Chine du Nord', 'Anatolie'], 3),
 ('source_chaude_neige', 'Source chaude dans la neige', 'a steaming hot spring pool in snow, wooden hut, bathing macaques', 'white, steam, brown', M(12, 3), ['Japon', 'Corée', 'Anatolie', 'Tibet', 'Plateau iranien'], 2),
 ('lac_sale_sec', 'Lac salé asséché', 'a dried salt lake with white crust and polygon cracks, a camel train crossing', 'white, ochre', M(7, 10), ['Plateau iranien', 'Turkestan oriental', 'Tibet', 'Gobi', 'Mésopotamie'], 2),
 ('lac_sale_plein', 'Lac salé en eau', 'a salt lake full with spring meltwater, pink-silver shallow water, flamingos', 'silver, pink', M(2, 5), ['Plateau iranien', 'Turkestan oriental', 'Tibet', 'Gobi', 'Mésopotamie'], 2),
]
for s, l, t, c, mo, rg, n in GL: add('gl', s, l, 'v', t + ', ' + c, '', n, mo, rg)
# ---------- FAUNE ----------
FA = [
 ('grues_demoiselles_vol', 'Grues demoiselles en vol', 'a V-shaped flock of demoiselle cranes flying over snowy peaks', 'grey, black, white', M(9, 10) + M(3, 4), HIMA + ASIEC + ['Hindoustan', 'Rajputana', 'Afghanistan', 'Pendjab']),
 ('grues_demoiselles_sol', 'Grues demoiselles en hivernage', 'dozens of demoiselle cranes gathering at a village pond where grain is scattered', 'grey, black', M(11, 2), ['Rajputana', 'Gujarat', 'Pendjab', 'Hindoustan', 'Sindh']),
 ('grues_cou_noir', 'Grues à cou noir', 'black-necked cranes in a high-altitude marsh with prayer flags', 'grey, black, red crown', M(10, 3), ['Tibet', 'Himalaya', 'Yunnan', 'Sichuan']),
 ('grues_japon', 'Grues du Japon dansant dans la neige', 'red-crowned cranes dancing in a snowy field', 'white, black, red crown', M(12, 2), ['Japon', 'Mandchourie', 'Corée']),
 ('oies_vol', 'Oies sauvages en vol', 'a wedge of wild geese flying across a pale sky', 'grey-brown', M(9, 11) + M(2, 4), BOREAL + ASIEC + CHN[:1] + EST),
 ('oies_sol', 'Oies sur étang d’hiver', 'wild geese resting on an icy pond with a thin rim of ice', 'grey, white', M(11, 2), CHN + EST + ['Perse', 'Mésopotamie', 'Hindoustan']),
 ('cygnes_hiver', 'Cygnes d’hiver', 'whooper swans on a partly frozen lake', 'white, blue-grey', M(11, 3), ['Japon', 'Corée', 'Mongolie', 'Mandchourie', 'Caucase']),
 ('cigognes_vol', 'Cigognes en migration', 'a long flock of storks flying in a loose line over a river', 'white, black', M(8, 9) + M(3, 4), PROCHE + ['Égypte', 'Perse', 'Abyssinie']),
 ('flamants_lac', 'Flamants roses sur lac', 'a flock of pink flamingos in shallow lake water', 'pink, silver', M(11, 4), ['Gujarat', 'Orissa', 'Arabie', 'Perse', 'Égypte', 'Abyssinie', 'Somalie']),
 ('canards_marais', 'Canards en volée', 'ducks taking off from a marsh in a great flurry', 'green, brown, white', M(10, 2), CHN + EST + INE + ['Mésopotamie', 'Perse']),
 ('herons_riziere', 'Hérons dans la rizière', 'white egrets and herons wading in flooded rice paddies', 'white, green', M(5, 9), CHN[1:] + IDC + INE + INS + EST),
 ('aigle_chasse', 'Chasse à l’aigle en hiver', 'a hunter on horseback with a golden eagle on his arm in snow with a fox', 'white, brown, gold', M(11, 2), ['Mongolie', 'Steppe kirghize', 'Turkestan oriental', 'Gobi']),
 ('baleines_grises', 'Baleines grises', 'a gray whale and calf spouting near a rocky coast', 'grey, blue', M(11, 3), ['Corée', 'Japon', 'Chine du Nord', 'Mandchourie']),
 ('saumons_remontee', 'Remontée des saumons', 'salmon leaping up a rapid river with a brown bear fishing', 'silver, orange, brown', M(8, 10), ['Sibérie', 'Mandchourie', 'Japon']),
 ('harengs_banc', 'Banc de harengs', 'a huge silver shoal of herring seen through the clear water with gulls', 'silver, blue', M(2, 4), ['Corée', 'Japon', 'Sibérie', 'Mandchourie']),
 ('thons_banc', 'Banc de thons', 'a school of tuna leaping near the surface', 'blue, silver', M(5, 9), ['Japon', 'Formose', 'Philippines', 'Malaisie', 'Ceylan', 'Oman']),
 ('phoques_glace', 'Phoques sur la banquise', 'a group of seals resting on an ice floe', 'grey, white', M(1, 4), ['Sibérie', 'Mandchourie', 'Japon']),
 ('criquets_nuee', 'Nuée de criquets', 'a dense dark swarm of locusts descending on a field with farmers beating drums', 'brown, yellow', M(6, 9), ARAB + ['Égypte', 'Soudan', 'Somalie', 'Abyssinie', 'Rajputana', 'Gujarat', 'Sindh', 'Perse', 'Baloutchistan']),
 ('criquets_champ', 'Champ dévasté par les criquets', 'a stripped bare field with remaining locusts and a mourning family', 'brown, grey', M(6, 10), ARAB + ['Égypte', 'Soudan', 'Somalie', 'Abyssinie', 'Rajputana', 'Gujarat', 'Sindh', 'Perse', 'Baloutchistan']),
 ('elephants_mousson', 'Éléphants à la saison des pluies', 'elephants bathing and spraying in a swollen river in the rain', 'grey, green', M(6, 9), INDE + IDC + ['Ceylan', 'Sumatra', 'Bornéo']),
 ('buffles_boue', 'Buffles dans la boue', 'water buffaloes wallowing in a muddy pond in the rain, herd boy on one back', 'grey, brown', M(6, 9), MOUSSON + INSU),
 ('tigre_neige', 'Tigre sur la neige', 'a Siberian tiger walking in deep snow beside a frozen stream', 'orange, white', M(12, 3), ['Mandchourie', 'Corée', 'Sibérie']),
 ('ours_hibernation', 'Ours en hibernation', 'a brown bear sleeping in a snowy den entrance among roots', 'brown, white', M(12, 3), BOREAL + HIMA + ['Japon', 'Caucase']),
 ('loups_meute', 'Meute de loups dans la neige', 'a pack of grey wolves trotting through the snow at dusk', 'grey, white', M(12, 3), BOREAL + ASIEC + ['Anatolie', 'Caucase']),
 ('yacks_neige', 'Yacks dans la neige', 'a herd of long-haired yaks standing in snow, breath steaming', 'black, white', M(11, 3), ['Tibet', 'Himalaya', 'Népal', 'Mongolie']),
 ('saigas_migration', 'Migration des saïgas', 'a herd of saiga antelopes crossing the steppe in a long line', 'tan, white', M(4, 5) + M(10, 11), ['Steppe kirghize', 'Transoxiane', 'Mongolie', 'Gobi']),
 ('chameaux_hiver', 'Chameaux en robe d’hiver', 'bactrian camels with thick shaggy winter fur, a little snow on their humps', 'brown, cream', M(11, 3), ['Gobi', 'Mongolie', 'Turkestan oriental', 'Transoxiane']),
 ('chevaux_neige', 'Chevaux de steppe sous la neige', 'a herd of horses pawing through snow to reach grass', 'brown, white', M(12, 3), ASIEC + ['Mandchourie']),
 ('renard_blanc', 'Renard des neiges', 'a white fox hunting in the snow, ears up', 'white, grey', M(12, 3), BOREAL + HIMA + ['Mongolie']),
 ('cerfs_neige', 'Cerfs dans la neige', 'sika deer with winter coats in the snowy forest edge', 'brown, white', M(12, 3), ['Japon', 'Corée', 'Mandchourie']),
 ('macaques_onsen', 'Macaques aux sources chaudes', 'snow monkeys bathing in a steaming hot spring surrounded by snow', 'red-brown, steam, white', M(12, 2), ['Japon']),
 ('papillons_mousson', 'Nuée de papillons', 'a cloud of colourful butterflies over a flowering forest clearing after rain', 'orange, yellow, blue', M(6, 9), MOUSSON + INSU),
 ('lucioles', 'Lucioles de mousson', 'fireflies glowing in a night clearing among mangrove trees', 'dark blue, yellow glow', M(5, 8), IDC + INSU + ['Japon', 'Bengale']),
 ('bisons_hivernage', 'Chèvres sauvages des cimes en hiver', 'ibex with thick winter coats on a snowy cliff ledge', 'grey, white', M(11, 3), HIMA + ['Caucase', 'Afghanistan', 'Turkestan oriental']),
 ('hirondelles_retour', 'Retour des hirondelles', 'a flock of swallows returning to nests under the eaves of a temple', 'dark blue, white', M(3, 4), CHN + EST + INDE + PROCHE),
 ('vautours_charogne', 'Vautours sur steppe gelée', 'vultures and ravens on a frozen steppe carcass', 'dark brown, white', M(1, 3), ASIEC + ['Tibet', 'Himalaya']),
]
for s, l, t, c, mo, rg in FA: add('fa', s, l, 'v', t + ', ' + c, '', 2, mo, rg)
# ---------- NOMADES ----------
NO = [
 ('yourte_ete', 'Yourte d’été en fleurs', 'a white felt yurt on a flowering green summer pasture with sheep, door open', 'white, green, flowers', M(6, 8), ASIEC + ['Mandchourie']),
 ('yourte_hiver', 'Yourte d’hiver', 'a felt yurt in deep snow with smoke from the chimney, sledge and frozen water trough', 'white, grey, brown', M(12, 2), ASIEC + ['Mandchourie']),
 ('camp_yourtes_ete', 'Campement d’été', 'a camp of several yurts with horses tethered, mares being milked, summer pasture', 'white, green', M(6, 8), ASIEC + ['Mandchourie']),
 ('camp_yourtes_hiver', 'Campement d’hiver', 'a sheltered winter camp of yurts behind a stone windbreak, dung fires, herds in a pen', 'brown, white', M(11, 3), ASIEC + ['Mandchourie']),
 ('tente_noire_ete', 'Tente noire d’été', 'a black goat-hair tent with raised sides in dry summer heat, carpets, camels resting', 'black, ochre', M(5, 9), ARAB + PERSE + ['Syrie', 'Mésopotamie', 'Anatolie']),
 ('tente_noire_hiver', 'Tente noire en hiver pluvieux', 'a black goat-hair tent with closed flaps in winter rain, mud, small fire', 'black, grey', M(11, 2), ARAB + PERSE + ['Syrie', 'Mésopotamie', 'Anatolie']),
 ('tente_yack_ete', 'Tente de yack d’été', 'a Tibetan black yak-hair tent at a high summer pasture with prayer flags and yaks', 'black, green, flags', M(6, 9), ['Tibet', 'Himalaya', 'Népal']),
 ('tente_yack_hiver', 'Tente de yack en hiver', 'a Tibetan yak-hair tent half buried in snow, with yaks huddled and a wind-blown prayer flag', 'black, white', M(11, 3), ['Tibet', 'Himalaya', 'Népal']),
 ('transhumance_montee', 'Montée vers les alpages', 'a flock of sheep and goats led up a mountain path to summer pastures by herders', 'green, white, brown', M(5, 6), HIMA + ['Caucase', 'Anatolie', 'Perse', 'Afghanistan', 'Turkestan oriental']),
 ('transhumance_descente', 'Descente des troupeaux', 'herds being driven down from the mountain pastures in autumn, first snow on peaks', 'brown, gold, white', M(9, 10), HIMA + ['Caucase', 'Anatolie', 'Perse', 'Afghanistan', 'Turkestan oriental']),
 ('tonte_moutons', 'Tonte des moutons', 'shepherds shearing sheep in a pen with piles of wool and a felt maker', 'cream, brown', M(5, 6), ASIEC + PERSE + ['Anatolie', 'Caucase', 'Tibet']),
 ('feutre_automne', 'Feutre et laine d’automne', 'women pounding and rolling wool felt carpets beside a yurt, wool drying', 'cream, red, brown', M(9, 10), ASIEC + ['Anatolie', 'Perse']),
 ('traite_juments', 'Traite des juments', 'women milking mares tied to a rope line, leather bags of fermented milk', 'brown, white', M(6, 9), ASIEC),
 ('bergers_neige', 'Bergers dans la neige', 'shepherds in sheepskin coats leading a flock in snow with a dog', 'white, brown', M(12, 3), ASIEC + ['Anatolie', 'Caucase', 'Perse'] + HIMA),
 ('parc_hiver', 'Parc à bétail d’hiver', 'a straw-roofed winter corral with sheep and hay stacks, snow on the roof', 'brown, white', M(12, 3), ASIEC + BOREAL + ['Anatolie', 'Caucase']),
 ('caravane_neige', 'Caravane dans la neige', 'a camel caravan trudging through deep snow, drivers wrapped in fur', 'white, brown', M(12, 3), ['Gobi', 'Mongolie', 'Turkestan oriental', 'Transoxiane', 'Steppe kirghize', 'Plateau iranien']),
 ('caravane_tempete', 'Caravane dans la tempête de sable', 'a camel caravan huddled in an ochre sandstorm, riders veiled', 'ochre, brown', M(3, 6), ARAB + PERSE + ['Gobi', 'Turkestan oriental', 'Égypte', 'Nubie', 'Mésopotamie']),
 ('caravane_puits', 'Caravane au puits', 'camels crowding around a dry-season well with leather buckets', 'ochre, brown', M(6, 9), ARAB + PERSE + ['Égypte', 'Nubie', 'Soudan', 'Somalie', 'Rajputana', 'Sindh', 'Baloutchistan']),
 ('renne_evenk_hiver', 'Éleveurs de rennes en hiver', 'Evenk herders with reindeer in snow beside a conical hide tent', 'white, brown', M(11, 3), ['Sibérie', 'Mandchourie']),
 ('renne_evenk_ete', 'Rennes à l’estive', 'reindeer herd grazing on a summer tundra patch with smoky fires against insects', 'green, brown', M(6, 8), ['Sibérie', 'Mandchourie']),
 ('hutte_nomade_sec', 'Campement de pasteurs sahéliens', 'a camp of round thatched huts and thorn-fenced cattle, dry season dust', 'ochre, brown', M(11, 5), AFRE + ['Soudan', 'Nubie']),
]
for s, l, t, c, mo, rg in NO: add('no', s, l, 'v', t + ', ' + c, '', 2, mo, rg)
# ---------- FÊTES ET SCÈNES ----------
FE = [
 ('nouvel_an_dragon', 'Danse du dragon du Nouvel An', 'a long paper dragon dance in a street with red lanterns and firecrackers', 'red, gold', M(1, 2), CHN + ['Annam', 'Tonkin', 'Formose', 'Malaisie']),
 ('fete_lanternes', 'Fête des lanternes', 'a crowd under rows of glowing lanterns of many shapes in a temple square at night', 'red, orange, dark blue', M(2, 3), CHN + ['Annam', 'Tonkin', 'Formose', 'Corée']),
 ('tsagaan_sar', 'Tsagaan Sar mongol', 'a family greeting at a yurt with a table of dumplings, milk tea and a sheep rump, white new year', 'white, red, blue', M(2, 2), ['Mongolie', 'Gobi', 'Mandchourie']),
 ('setsubun_haricots', 'Lancer de haricots du Setsubun', 'people throwing beans at a demon in a Japanese temple in winter', 'red, grey, white', M(2, 2), ['Japon']),
 ('nowruz_table', 'Table de Nowruz', 'a spread cloth with seven symbolic items, hyacinth, goldfish bowl, mirror, green sprouts, a family around it', 'green, gold, red', M(3, 3), PERSE + ['Transoxiane', 'Caucase', 'Mésopotamie', 'Anatolie']),
 ('feux_chaharshanbe', 'Feux de Chaharshanbe Suri', 'people jumping over small bonfires in the street at dusk, spring eve', 'orange, dark blue', M(3, 3), PERSE + ['Transoxiane']),
 ('holi_couleurs', 'Holi', 'a crowd throwing coloured powder in a courtyard, bright clouds of pink, yellow and blue', 'pink, yellow, blue, green', M(3, 3), INN + ['Bengale', 'Népal']),
 ('hanami_pique_nique', 'Hanami', 'families picnicking under blossoming cherry trees with lanterns and mats', 'pink, white', M(3, 4), ['Japon', 'Corée']),
 ('songkran_eau', 'Songkran', 'people pouring water and splashing each other in a street festival, water bowls, temple', 'blue, orange', M(4, 4), ['Siam', 'Birmanie', 'Cambodge', 'Annam']),
 ('vesak_lanternes', 'Lanternes du Vesak', 'a Buddhist temple courtyard strung with paper lanterns and lotus-shaped lamps at night', 'yellow, orange, dark blue', M(5, 5), ['Ceylan', 'Birmanie', 'Siam', 'Cambodge', 'Corée', 'Japon', 'Népal']),
 ('tanabata_bambou', 'Bambous du Tanabata', 'tall bamboo branches hung with paper strips and ornaments for wishes, summer night', 'green, pastel colours', M(7, 7), ['Japon', 'Corée']),
 ('obon_lanternes', 'Lanternes d’Obon sur la rivière', 'paper lanterns floating down a river at dusk with a dance circle on the bank', 'orange, dark blue', M(8, 8), ['Japon']),
 ('bateaux_dragons', 'Course de bateaux-dragons', 'a long dragon boat with drummer and paddlers racing, crowd on the bank', 'green, red, gold', M(6, 6), CHN[1:] + ['Annam', 'Tonkin', 'Malaisie', 'Formose']),
 ('mi_automne', 'Fête de la mi-automne', 'a family admiring the full moon on a terrace with a table of moon cakes, lanterns', 'gold, blue night, red', M(9, 10), CHN + ['Annam', 'Tonkin', 'Corée', 'Formose']),
 ('chuseok_famille', 'Chuseok', 'a Korean family in hanbok bowing at an ancestral table with rice cakes, harvest moon', 'white, red, orange', M(9, 10), ['Corée']),
 ('diwali_diyas', 'Diwali', 'rows of clay oil lamps lighting a house front and courtyard with rangoli, fireworks above', 'orange, gold, dark blue', M(10, 11), INDE + ['Népal', 'Ceylan']),
 ('loy_krathong', 'Loy Krathong', 'people launching small floating flower-and-candle offerings on a river at night', 'orange, dark blue', M(11, 11), ['Siam', 'Birmanie', 'Cambodge']),
 ('pongal_riz', 'Pongal', 'a decorated clay pot of rice boiling over in a courtyard, sugarcane stalks and kolam patterns', 'white, yellow, red', M(1, 1), ['Carnatic', 'Ceylan', 'Deccan']),
 ('eid_priere', 'Prière de l’Aïd', 'a vast crowd praying in rows in an open field beside a city wall, festive dawn', 'white, green, gold', M(1, 12), ARAB + PERSE + PROCHE + INN + ['Transoxiane', 'Égypte', 'Afghanistan']),
 ('battage_ble', 'Battage du blé', 'oxen treading wheat on a threshing floor and winnowing in the wind, golden chaff', 'gold, brown', M(5, 7), INN + PERSE + PROCHE + ['Chine du Nord', 'Transoxiane']),
 ('battage_riz', 'Battage du riz', 'rice sheaves being beaten on a wooden tub in a harvested paddy, workers with hats', 'gold, brown', M(10, 12), CHN[1:] + IDC + INE + INS + EST + ['Java', 'Philippines']),
 ('vendanges_scene', 'Vendanges', 'harvesters picking grapes into baskets in a vineyard, grapes laid to dry on mats', 'purple, gold', M(8, 10), ['Transoxiane', 'Perse', 'Afghanistan', 'Cachemire', 'Anatolie', 'Caucase', 'Syrie']),
 ('cueillette_the', 'Cueillette du thé', 'women in wide hats picking fresh tea leaves into baskets on terraced plantations', 'green, brown', M(4, 5), ['Chine du Sud', 'Yunnan', 'Japon', 'Assam', 'Ceylan', 'Formose']),
 ('cueillette_dattes', 'Récolte des dattes', 'men climbing date palms with ropes to cut the bunches', 'green, brown, red', M(8, 10), ARAB + ['Mésopotamie', 'Égypte', 'Perse']),
 ('semailles_ble', 'Semailles', 'a farmer sowing seed by hand behind an ox-drawn plow at dawn', 'brown, grey', M(10, 11), INN + PERSE + PROCHE + ['Chine du Nord', 'Transoxiane']),
 ('labour_buffle', 'Labour de la rizière au buffle', 'a farmer plowing a flooded paddy with a water buffalo, egrets following', 'brown, silver', M(5, 6), CHN[1:] + IDC + INE + INS + ['Java', 'Philippines']),
 ('repiquage_chine', 'Repiquage du riz', 'women in conical hats planting rice seedlings in a flooded field with a buffalo resting', 'green, silver', M(5, 7), CHN[1:] + IDC + INS + ['Java', 'Philippines']),
 ('sechage_poissons', 'Séchage du poisson', 'racks of fish drying in the sun on a beach with fishermen mending nets', 'silver, brown', M(5, 9), ARAB + IDC + INSU + INDE[3:] + EST),
 ('marche_hiver', 'Marché d’hiver sous la neige', 'a snowy market square with stalls, fur-clad traders, braziers and steaming pots', 'white, red, brown', M(12, 2), BOREAL + ASIEC + ['Chine du Nord', 'Corée', 'Caucase', 'Anatolie']),
 ('patinage_glace', 'Patinage sur la glace', 'people skating and playing on a frozen pond near a pavilion, a sledge pulled by a skater', 'white, red, blue', M(12, 2), ['Chine du Nord', 'Mandchourie', 'Corée']),
 ('traineau_poisson', 'Traîneau de pêche', 'a sledge loaded with frozen fish pulled by dogs on a frozen river', 'white, brown', M(12, 3), BOREAL),
 ('ghat_crue', 'Ghat en crue', 'bathing steps of a holy river almost submerged by monsoon flood, shrines half in the water, boats', 'brown water, sandstone', M(7, 9), INN + INE + ['Népal']),
 ('ghat_brume', 'Ghat dans la brume d’hiver', 'bathing steps of a holy river at dawn in thick winter mist, bathers in shawls and lamps', 'grey, orange, sandstone', M(12, 2), INN + INE),
 ('temple_neige', 'Temple sous la neige', 'a Buddhist temple with deep snow on its curved roofs, stone lanterns and a monk sweeping', 'white, red, grey', M(12, 3), ['Japon', 'Corée', 'Tibet', 'Mandchourie', 'Chine du Nord', 'Népal']),
 ('temple_mousson', 'Temple sous la pluie de mousson', 'a southern temple with rain curtains, wet shining stone and umbrellas', 'grey, green', M(6, 9), MOUSSON),
 ('maison_neige', 'Maison de ferme sous la neige', 'a thatched farmhouse deep under snow with icicles on the eaves, smoke, a path', 'white, brown', M(12, 3), ['Japon', 'Corée', 'Chine du Nord', 'Mandchourie', 'Caucase', 'Anatolie']),
 ('maison_inondee_pluie', 'Maison de ferme sous la pluie', 'a thatched farmhouse with water running off the roof into a flooded yard, hens on a ladder', 'brown, grey', M(6, 9), MOUSSON),
 ('moulin_gele', 'Moulin à eau gelé', 'a water mill with its wheel frozen and icicles, snowy banks', 'white, blue, brown', M(12, 2), BOREAL + ['Japon', 'Corée', 'Anatolie', 'Caucase', 'Chine du Nord']),
 ('feux_steppe', 'Brûlis de la steppe', 'a controlled grass fire sweeping across a steppe, riders watching', 'orange, grey smoke', M(3, 4), ASIEC + ['Mandchourie']),
 ('pelerins_hiver', 'Pèlerins dans le froid', 'pilgrims in padded coats walking a snowy path to a mountain shrine with prayer wheels', 'white, red, grey', M(12, 3), ['Tibet', 'Népal', 'Himalaya', 'Japon', 'Corée']),
]
for s, l, t, c, mo, rg in FE: add('fe', s, l, 'v', t + ', ' + c, '', 2, mo, rg)
# ---------- MER ET VENTS ----------
ME = [
 ('typhon_spirale', 'Typhon', 'a huge storm cloud spiral seen from above with an eye, wind arrows', 'grey, blue', M(6, 11), ['Mer de Chine méridionale', 'Mer des Philippines', 'Mer de Chine orientale', 'Mer du Japon', 'Océan Pacifique']),
 ('cyclone_bengale', 'Cyclone du golfe du Bengale', 'a violent storm spiral over a gulf with heavy rain bands, seen from above', 'grey, dark blue', M(4, 5) + M(10, 11), ['Golfe du Bengale', 'Mer d’Arabie', 'Mer d’Andaman']),
 ('mer_grosse', 'Mer grosse de mousson', 'steep dark waves with breaking white crests and spray under a lowering sky', 'dark blue, white', M(6, 9), ['Mer d’Arabie', 'Golfe du Bengale', 'Océan Indien', 'Golfe d’Aden', 'Mer de Chine méridionale']),
 ('mer_calme', 'Mer calme d’hiver', 'a smooth shining sea with gentle swell and a few wind ripples', 'pale blue, silver', M(11, 3), ['Mer d’Arabie', 'Golfe du Bengale', 'Golfe Persique', 'Golfe d’Oman', 'Détroit de Malacca', 'Mer de Java']),
 ('trombe_marine', 'Trombe marine', 'a waterspout rising from a dark cloud above a rough sea', 'grey, dark blue', M(6, 10), ['Mer de Chine méridionale', 'Mer de Java', 'Mer de Sulu', 'Mer d’Arabie']),
 ('brume_cote', 'Banc de brume', 'a bank of thick sea fog rolling toward a coast, hatched grey', 'pale grey, white', M(4, 7), ['Mer d’Okhotsk', 'Mer du Japon', 'Mer Jaune', 'Océan Pacifique']),
 ('orage_mer', 'Orage de mousson sur la mer', 'a tall black thunder cloud over the sea with lightning and slanting rain', 'black, grey, yellow lightning', M(5, 9), ['Mer d’Arabie', 'Golfe du Bengale', 'Mer d’Andaman', 'Mer de Chine méridionale', 'Golfe de Siam']),
 ('mer_gelee_cote', 'Mer prise par les glaces', 'a sea inlet frozen solid at the shore with grinding ice plates further out', 'white, blue', M(1, 3), ['Mer d’Okhotsk', 'Mer Caspienne', 'Mer d’Aral', 'Mer Jaune']),
 ('perles_flottille', 'Plongeurs de perles', 'a small cluster of pearling boats with divers going down on ropes at the pearl banks', 'brown, blue', M(6, 9), ['Golfe Persique', 'Golfe d’Oman', 'Mer Rouge']),
 ('peche_hareng', 'Pêche au hareng', 'fishermen hauling a net full of herring over the gunwale with gulls', 'silver, brown', M(2, 4), ['Mer du Japon', 'Mer d’Okhotsk', 'Mer Jaune']),
 ('barques_tirees', 'Barques tirées au sec', 'a row of fishing boats hauled up on a beach under palm leaf shelters waiting for the monsoon to pass', 'brown, green', M(6, 9), ['Mer d’Arabie', 'Golfe du Bengale', 'Mer d’Andaman']),
 ('port_ferme', 'Port fermé par la mousson', 'an empty harbour with boats moored in the lee, shuttered warehouses, rain', 'grey, brown', M(6, 9), ['Mer d’Arabie', 'Golfe du Bengale', 'Golfe d’Aden']),
 ('port_foire', 'Port bondé de la saison des vents', 'a crowded harbour quay with many small boats and piles of cargo when the favourable wind arrives', 'brown, blue', M(10, 12) + M(3, 4), ['Mer d’Arabie', 'Golfe du Bengale', 'Détroit de Malacca', 'Mer de Chine méridionale']),
 ('mouettes_tempete', 'Mouettes devant la tempête', 'a swirl of seabirds flying inland before a storm, dark horizon', 'white, grey, dark blue', M(6, 11), ['Mer de Chine méridionale', 'Mer du Japon', 'Mer de Chine orientale', 'Océan Pacifique']),
 ('algues_konbu', 'Récolte de l’algue konbu', 'fishermen drying long strips of kelp on a pebble beach', 'brown, green', M(7, 9), ['Mer d’Okhotsk', 'Mer du Japon']),
]
for s, l, t, c, mo, rg in ME: add('me', s, l, 'v', t + ', ' + c, '', 2, mo, rg)
# ---------- ATMOSPHÈRE ----------
AT = [
 ('nuage_mousson', 'Nuages de mousson', 'a heavy dark hatched monsoon cloud mass with a ragged lower edge', 'dark grey, blue', M(6, 9), MOUSSON),
 ('orage_eclair', 'Orage', 'a black thunderhead with a jagged lightning bolt and slanting rain lines', 'black, yellow', M(5, 9), MOUSSON + ['Chine du Nord', 'Perse', 'Anatolie']),
 ('rideau_pluie', 'Rideau de pluie', 'a grey curtain of falling rain under a single cloud, hatched lines', 'grey, blue', M(6, 9), MOUSSON),
 ('arc_en_ciel', 'Arc-en-ciel', 'a rainbow arching over a green valley after rain', 'pastel rainbow', M(6, 9), MOUSSON + ['Japon']),
 ('mur_sable', 'Mur de sable', 'a towering ochre wall of dust and sand advancing across a desert plain', 'ochre, brown', M(3, 7), ARAB + PERSE + ['Égypte', 'Nubie', 'Mésopotamie', 'Gobi', 'Turkestan oriental', 'Sindh', 'Rajputana']),
 ('poussiere_jaune', 'Poussière jaune', 'a thick yellow dust haze blown over farmland and villages', 'yellow, ochre', M(3, 5), ['Chine du Nord', 'Corée', 'Japon', 'Mongolie', 'Gobi']),
 ('tourbillon_sable', 'Tourbillon de poussière', 'a dust devil spinning on a dry plain', 'ochre, brown', M(4, 8), ARAB + PERSE + ['Rajputana', 'Sindh', 'Gobi', 'Égypte', 'Somalie']),
 ('brouillard_vallee', 'Brouillard de vallée', 'a thick fog bank filling a river valley between hills, treetops emerging', 'pale grey, white', M(11, 2), ['Sichuan', 'Hindoustan', 'Bengale', 'Pendjab', 'Corée', 'Japon', 'Caucase', 'Anatolie']),
 ('brume_montagne', 'Brume de montagne', 'wisps of mist wrapped around mountain slopes with a few pines emerging', 'pale grey, green', M(4, 10), ['Chine du Sud', 'Sichuan', 'Yunnan', 'Japon', 'Corée', 'Tonkin', 'Annam']),
 ('blizzard', 'Blizzard', 'a swirling blizzard of wind-driven snow with hatched streaks', 'white, grey', M(12, 3), BOREAL + ASIEC + HIMA + ['Caucase', 'Anatolie']),
 ('neige_tombante', 'Chute de neige', 'a veil of softly falling snow, dotted flakes under a grey cloud', 'white, grey', M(11, 3), NORD),
 ('givre_blanc', 'Gelée blanche', 'a hoarfrost-covered tuft of dry grass and a fence, sparkling frost crystals', 'white, silver', M(10, 3), NORD),
 ('nuage_bas_sichuan', 'Plafond bas de Sichuan', 'a low heavy cloud lid pressing on a basin with rice fields, grey humid air', 'grey, pale green', M(11, 3), ['Sichuan', 'Yunnan']),
 ('eclair_nuit', 'Éclair dans la nuit', 'a single forked lightning bolt splitting a dark sky above a river', 'dark blue, white', M(5, 9), MOUSSON + ['Perse', 'Anatolie']),
 ('mirage', 'Mirage', 'a shimmering mirage of palms and water above a hot desert horizon', 'ochre, pale blue', M(5, 9), ARAB + PERSE + ['Gobi', 'Égypte', 'Nubie', 'Turkestan oriental']),
 ('lune_recolte', 'Lune des moissons', 'a huge pale full moon rising behind field stacks, soft halo', 'gold, blue', M(9, 10), CHN + EST + INN),
]
for s, l, t, c, mo, rg in AT: add('at', s, l, 'v', t + ', ' + c, '', 2, mo, rg)
# ---------- ÉCRITURE ----------
cat = json.load(open('tools/sprites.json')); have = {e[0] for e in cat}; plan = {}
new = 0; total = 0
for c, s, l, kind, text, colors, n, mo, rg in E:
    for r in rg: assert r in REG or r in {m for m in rg if '’' in m or 'Mer' in m or 'Golfe' in m or 'Océan' in m or 'Détroit' in m}, (s, r)
    key = 'd_s_' + s
    if kind == 'o': pr = f'single {text}, engraved illustration, isolated, no ground shadow, centered, colors: {colors}'
    else: pr = f'{text}, small decorative vignette for an old map, engraved illustration, isolated, no background, centered, natural colors'
    pr += NOBG
    if key not in have: cat.append([key, l, G[c], pr, 'beasts', n]); new += 1
    plan[key] = {'g': G[c], 'n': n, 'mois': sorted(set(mo)), 'regions': sorted(set(rg))}
    total += n
json.dump(cat, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(plan, open('tools/saisons_plan.json', 'w'), ensure_ascii=False, indent=0)
print('entrées', len(E), 'nouvelles', new, 'sprites à générer', total)
import collections; cc = collections.Counter(); [cc.update({e[0]: e[6]}) for e in E]; print(dict(cc))
