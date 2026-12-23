"""Ajoute des versions par peuple (provinces sans version) aux scènes génériques. Idempotent."""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src = open('tools/dev_scenes_cat.py').read(); ns = {}
exec("ETH = " + src.split("ETH = ", 1)[1].split("\n}\n", 1)[0] + "\n}\n", ns); ETH = ns['ETH']
P = {  # slug: (libellé, région ETH, expression anglaise du peuple)
 'birman': ('birman', 'Birmanie', 'Burmese'), 'khmer': ('khmer', 'Cambodge', 'Khmer'),
 'tibetain': ('tibétain', 'Tibet', 'Tibetan'), 'afghan': ('afghan', 'Afghanistan', 'Afghan Pashtun'),
 'philippin': ('philippin', 'Philippines', 'Filipino'), 'cachemiri': ('cachemiri', 'Cachemire', 'Kashmiri'),
 'baloutche': ('baloutche', 'Baloutchistan', 'Baloch'), 'caucasien': ('caucasien', 'Caucase', 'Caucasian highlander'),
 'cinghalais': ('cinghalais', 'Ceylan', 'Sinhalese'), 'nepalais': ('népalais', 'Népal', 'Nepali'),
 'nubien': ('nubien', 'Nubie', 'Nubian'), 'somali': ('somali', 'Somalie', 'Somali'), 'soudanais': ('soudanais', 'Soudan', 'Sudanese'),
 'papou': ('papou', 'Nouvelle-Guinée', 'Papuan'), 'dayak': ('dayak', 'Bornéo', 'Dayak'), 'bugis': ('bugis', 'Célèbes', 'Bugis'),
 'formosan': ('formosan', 'Formose', 'Formosan aboriginal'), 'siberien': ('sibérien', 'Sibérie', 'Siberian'),
}
M = {
 'd_h_potiers': 'birman khmer tibetain afghan philippin caucasien cinghalais nepalais nubien somali soudanais',
 'd_h_tisserandes': 'birman khmer tibetain afghan philippin cachemiri caucasien nepalais nubien somali papou',
 'd_h_chasse_cheval_arc': 'afghan caucasien siberien baloutche',
 'd_h_caravane_chameaux': 'afghan baloutche somali soudanais nubien',
 'd_salines_ouvrier': 'birman khmer philippin cinghalais somali',
 'd_sechage_poisson': 'birman khmer philippin cinghalais formosan bugis somali dayak',
 'd_cerf_volant': 'afghan nepalais birman khmer philippin cachemiri',
 'd_joueurs_echecs': 'afghan cachemiri caucasien tibetain birman cinghalais',
 'd_conteur': 'afghan birman khmer tibetain philippin caucasien somali soudanais nubien nepalais',
 'd_h_cueilleuses_the': 'birman nepalais cinghalais formosan',
 'd_h_priere_cour': 'afghan cachemiri baloutche caucasien soudanais somali nubien',
 'd_s_ble_labour': 'afghan cachemiri baloutche caucasien tibetain nepalais nubien',
 'd_s_semailles_ble': 'afghan cachemiri baloutche caucasien tibetain nepalais nubien',
 'd_s_lac_peche_glace': 'tibetain siberien caucasien cachemiri',
 'd_s_crue_village': 'birman khmer cinghalais nubien soudanais papou philippin',
 'd_s_eid_priere': 'afghan cachemiri baloutche caucasien somali soudanais nubien',
 'd_s_cueillette_the': 'birman nepalais cinghalais formosan',
}
S = json.load(open('tools/sprites.json')); keys = {e[0] for e in S}
plan = json.load(open('tools/origine_plan.json')); add = 0; out = []
for e in S:
    out.append(e)
    if e[0] in M:
        base = e
        lab = e[1].split(' · ')[0]; rest = e[3].split(';', 1)[1]
        n = 2 if (e[5] if len(e) > 5 else 4) > 1 else 1
        for sl in M[e[0]].split():
            k = f'{e[0]}_{sl}'
            if k in keys: continue
            fr, reg, en = P[sl]
            out.append([k, f'{lab} · {fr}', e[2], f'{ETH[reg]};{rest}', e[4], n])
            plan[k] = {'base': e[0], 'origine': en, 'region': reg}; add += 1
json.dump(out, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(plan, open('tools/origine_plan.json', 'w'), ensure_ascii=False, indent=0)
print(add, 'entrées ajoutées')
