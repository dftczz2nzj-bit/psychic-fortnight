"""Ajoute au catalogue de l'atelier les portraits d'ambassadeurs et d'espions (12 civilisations, hommes et femmes), en version normale et en version DEV.
Clés : p_<civ>_<em|ef|sm|sf> et p_<civ>_<…>_dv (la « Ligne DEV » de l'atelier s'ajoute à ces dernières). Idempotent."""
import json
C = json.load(open('tools/sprites.json')); have = {c[0]: c for c in C}
CIV = {'ar': 'Arab or Ottoman', 'zh': 'Chinese', 'ko': 'Korean', 'af': 'East African', 'eu': 'European', 'hi': 'Indian', 'bu': 'Southeast Asian Buddhist', 'ma': 'Malay or Indonesian', 'ja': 'Japanese', 'no': 'Steppe nomad', 'pe': 'Persian or Turkic', 'sk': 'Sikh'}
SPY = {
 'ar': ('hooded dark travelling cloak over a plain caftan|merchant disguise with a loosely wrapped turban', 'dark cloak and a half veil over a plain robe|dancer or musician disguise with a coin headscarf'),
 'zh': ('plain dark robe with a wide straw hat|merchant disguise with a small black cap', 'dark plain robe with a gauze veiled hat|court musician disguise with simple hairpins'),
 'ko': ('dark plain hanbok with a wide reed hat|travelling pedlar disguise', 'dark hanbok with a head covering cloak|court lady disguise in muted colors'),
 'af': ('dark wrapped shawl over a plain tunic|caravan guide disguise with a turban', 'dark wrapped shawl with a head cloth|market trader disguise with beads'),
 'eu': ('hooded black cloak over a plain doublet|dark tricorne hat and a long travelling coat', 'hooded black cloak over a dark gown|masquerade mask held in the hand, dark velvet gown'),
 'hi': ('dark shawl over a plain tunic|wandering ascetic disguise with a cloth headwrap', 'dark veil over a plain sari|court dancer disguise with anklets and a veil'),
 'bu': ('dark cotton wrap and a plain headcloth|river trader disguise with a straw hat', 'dark silk shawl over a plain wrap|court dancer disguise with a small headdress'),
 'ma': ('dark batik headcloth and a plain jacket with a kris|fisherman disguise with a straw hat', 'dark shawl over a plain kebaya|court dancer disguise with flowers in the hair'),
 'ja': ('dark hooded shinobi clothing|travelling monk disguise with a basket hat', 'dark plain kimono with a head scarf|musician disguise in a muted kimono'),
 'no': ('dark sheepskin coat with a hood|caravan guide disguise with a fur hat', 'dark long coat with a hooded scarf|travelling singer disguise with a fur hat'),
 'pe': ('dark hooded cloak over a plain robe|merchant disguise with a felt hat', 'dark veil over a patterned robe|court musician disguise with a headband'),
 'sk': ('dark shawl over a plain robe with a dark turban|horse trader disguise with a turban', 'dark shawl over a plain long tunic|market trader disguise with a head scarf')}
FM = 'adult man in his thirties, trimmed beard|middle aged man with a thick moustache|mature man, grey beard, wise look|adult man, lean face, sharp gaze|middle aged man, round face, calm smile'
FF = 'adult woman in her thirties, serene face|middle aged woman with a proud look|mature woman, determined look|adult woman, sharp intelligent gaze|middle aged woman, warm eyes, slight smile'
TAIL = ', facing slightly sideways, chest and shoulders visible, the bust extends to the bottom edge of the image and is cut off by it, period 1500-1900, plain solid white background, no scenery, no frame, no text'
new = 0
for c, civ in CIV.items():
    grp = have[f'p_{c}_am'][2].split('· ')[1]; ATT = {}
    for s, g in (('m', 'am'), ('f', 'af')):
        p = have[f'p_{c}_{g}'][3]; ATT[s] = p[p.index('wearing {') + 9:p.index('}, dignified')]
    for s in 'mf':
        face = FM if s == 'm' else FF; fem = ' female' if s == 'f' else ''
        amb = f'colorized, ink colors, bust portrait of a {civ}{fem} ambassador, {{{face}}}, wearing {{{ATT[s]}}}, holding a {{sealed letter|rolled treaty|small casket of gifts}}, elegant and diplomatic{TAIL}'
        spy = f'colorized, ink colors, bust portrait of a {civ}{fem} spy, {{{face}}}, wearing {{{SPY[c][0 if s == "m" else 1]}}}, {{watchful sidelong glance|knowing half smile|cautious look over the shoulder}}, secretive{TAIL}'
        for k, name, pr in ((f'e{s}', 'ambassadeurs' if s == 'm' else 'ambassadrices', amb), (f's{s}', 'espions' if s == 'm' else 'espionnes', spy)):
            for dv, n in (('', 5), ('_dv', 5)):   # 20 personnages par civilisation, chacun en deux versions
                key = f'p_{c}_{k}{dv}'; e = [key, f'{grp} : {name}' + (' (DEV)' if dv else ''), ('DEV · ' if dv else '') + 'Ambassadeurs et espions', pr, 'portraits', n]
                if key in have: have[key][:] = e
                else: C.append(e); have[key] = e; new += 1
json.dump(C, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('nouveaux', new, 'total', len(C))
