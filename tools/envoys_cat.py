"""Ajoute au catalogue de l'atelier les portraits d'ambassadeurs (12 civilisations, hommes et femmes), en version normale et en version DEV.
Clés : p_<civ>_<em|ef> et p_<civ>_<…>_dv (la « Ligne DEV » de l'atelier s'ajoute à ces dernières). Idempotent."""
import json
import re
C = [c for c in json.load(open('tools/sprites.json')) if not re.match(r'^p_[a-z]{2}_s[mf](_dv)?$', c[0])]; have = {c[0]: c for c in C}
CIV = {'ar': 'Arab or Ottoman', 'zh': 'Chinese', 'ko': 'Korean', 'af': 'East African', 'eu': 'European', 'hi': 'Indian', 'bu': 'Southeast Asian Buddhist', 'ma': 'Malay or Indonesian', 'ja': 'Japanese', 'no': 'Steppe nomad', 'pe': 'Persian or Turkic', 'sk': 'Sikh'}
FM = 'adult man in his thirties, trimmed beard|middle aged man with a thick moustache|mature man, grey beard, wise look|adult man, lean face, sharp gaze|middle aged man, round face, calm smile|adult man, clean shaven, knowing half smile|elderly man, long white beard|middle aged man, scar on the cheek|adult man, pointed beard, watchful look|mature man, heavy build, amused look'
FF = 'adult woman in her thirties, serene face|middle aged woman with a proud look|mature woman, determined look|adult woman, sharp intelligent gaze|middle aged woman, warm eyes, slight smile|adult woman, high cheekbones, knowing half smile|elderly woman, wise look|adult woman, round face, calm look|mature woman, grey streaks, stern look|adult woman, long hair, watchful sidelong glance'
TAIL = ', facing slightly sideways, chest and shoulders visible, the bust extends to the bottom edge of the image and is cut off by it, period 1500-1900, plain solid white background, no scenery, no frame, no text'
new = 0
for c, civ in CIV.items():
    grp = have[f'p_{c}_am'][2].split('· ')[1]; ATT = {}
    for s, g in (('m', 'am'), ('f', 'af')):
        p = have[f'p_{c}_{g}'][3]; ATT[s] = p[p.index('wearing {') + 9:p.index('}, dignified')]
    for s in 'mf':
        face = FM if s == 'm' else FF; fem = ' female' if s == 'f' else ''
        amb = f'colorized, ink colors, bust portrait of a {civ}{fem} ambassador, {{{face}}}, wearing {{{ATT[s]}}}, holding a {{sealed letter|rolled treaty|small casket of gifts}}, elegant and diplomatic{TAIL}'
        for k, name, pr in ((f'e{s}', 'ambassadeurs' if s == 'm' else 'ambassadrices', amb),):
            for dv, n in (('', 10), ('_dv', 10)):   # 20 personnages par civilisation, chacun en deux versions
                key = f'p_{c}_{k}{dv}'; e = [key, f'{grp} : {name}' + (' (DEV)' if dv else ''), ('DEV · ' if dv else '') + 'Ambassadeurs', pr, 'portraits', n]
                if key in have: have[key][:] = e
                else: C.append(e); have[key] = e; new += 1
json.dump(C, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('nouveaux', new, 'total', len(C))
