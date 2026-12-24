"""Appareillement des sprites inutilisés (liste de /tmp/cnt.json) -> peuples / provinces. Écrit tools/appareillement.json + .md"""
import json,re,collections,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
G=lambda s:s.split()
AF=G('Égypte Nubie Soudan Abyssinie Somalie Côte_swahilie');AR=G('Hedjaz Arabie Yémen Oman');LV=G('Syrie Mésopotamie Anatolie Caucase');IR=G('Perse Plateau_iranien Khorassan')
AC=G('Transoxiane Steppe_kirghize Turkestan_oriental Tibet Gobi Mongolie Mandchourie Sibérie');EA=G('Corée Japon Chine_du_Nord Chine_du_Sud Sichuan Yunnan Formose')
SE=G('Annam Tonkin Cambodge Siam Birmanie Malaisie Sumatra Java Bornéo Célèbes Philippines Nouvelle-Guinée')
IN=G('Hindoustan Pendjab Rajputana Gujarat Malwa Deccan Carnatic Bengale Assam Orissa Malabar Sindh Cachemire Afghanistan Baloutchistan Népal Ceylan Himalaya')
ALL=AF+AR+LV+IR+AC+EA+SE+IN
fix=lambda l:[x.replace('_',' ') for x in l]
ORI={'Afghan Pashtun':['Afghanistan'],'Caucasian highlander':['Caucase'],'Burmese':['Birmanie'],'Persian':['Perse','Plateau iranien','Khorassan'],'Chinese':['Chine du Nord','Chine du Sud','Sichuan','Yunnan'],
'Nubian':['Nubie'],'Indian':IN[:12],'Somali':['Somalie'],'Nepali':['Népal'],'Kashmiri':['Cachemire'],'Khmer':['Cambodge'],'Tibetan':['Tibet','Himalaya'],'Filipino':['Philippines'],'Sinhalese':['Ceylan'],
'Baloch':['Baloutchistan'],'Sudanese':['Soudan'],'Arab':AR+['Syrie','Mésopotamie'],'Japanese':['Japon'],'Turkish':['Anatolie'],'Vietnamese':['Annam','Tonkin'],'Formosan aboriginal':['Formose'],'Mongol':['Mongolie','Gobi'],
'Manchu':['Mandchourie'],'Javanese':['Java'],'Egyptian':['Égypte'],'Korean':['Corée'],'Siberian':['Sibérie'],'Papuan':['Nouvelle-Guinée'],'Scythian':['Steppe kirghize'],'Turkic':['Transoxiane','Steppe kirghize'],
'Sogdian':['Transoxiane'],'Uyghur':['Turkestan oriental'],'Ethiopian':['Abyssinie'],'Malay':['Malaisie','Sumatra'],'Swahili':['Côte swahilie'],'Indian Malabari':['Malabar'],'Indian Assamese':['Assam'],'Assamese Indian':['Assam'],
'Indian Mughal':['Hindoustan','Pendjab'],'Mughal Indian':['Hindoustan','Pendjab'],'Bengali':['Bengale'],'Thai':['Siam'],'Ottoman Turkish':['Anatolie','Syrie'],'Bugis':['Célèbes'],'Dayak':['Bornéo']}
# mots-clés du nom -> régions (premier jeu qui correspond cumule)
KW=[('ble|battage|chaume|semailles|labour|moisson',IR+LV+IN[:6]+EA[2:4]+['Corée','Japon','Égypte','Abyssinie']),('riz|repiquage|rizi|paysans_riz|buffle|mousson|banian|cocotier|canne',SE+['Bengale','Assam','Orissa','Malabar','Carnatic','Ceylan','Chine du Sud','Japon','Corée']),
('the|thé',['Chine du Sud','Yunnan','Japon','Assam','Ceylan','Birmanie','Formose','Népal']),('yourte|nomade|feutre|steppe|cheval|saiga|argali|bactriane|przewalski|onagre',AC),('yack|yak|tibet|chorten|rhododendron|markhor|leopard_neiges',['Tibet','Himalaya','Népal','Cachemire']),
('renne|evenk|traineau|trappeur|siberie|banquise|morses|polaire|aurore|blizzard|lynx|loup|ours_brun|bisons|streltsy|cosaque',['Sibérie','Mandchourie','Mongolie','Steppe kirghize']),
('caravane|chameau|dromadaire|dune|oasis|datte|saxaoul|acacia|bedouin|puits|qanat|criquet|desert|baobab|autruche|gnou|girafe|zebre|hyene|guepard|lion|rhino|hippo|gorille|babouin|antilope|grue_couronn',AF+AR+['Perse','Baloutchistan','Sindh','Mésopotamie']),
('baobab|massa|swahili|dhow|boutre|baghlah|felouque|abyssin|ethiop|tambours|danseurs_afrique|chasseurs_afrique|masai|somali',AF[3:]+['Yémen','Oman']),
('japon|samourai|kappa|oni|umibozu|ningyo|sakura|cerisier|erable|ryujin|plongeuses|konbu|pin_japonais|theatre_no|_ja$|_ja_|baleiniers',['Japon']),('coree|hanbok|nongak|chuseok|sika',['Corée']),('mandarin|opera_chinois|examens|jonque|baochuan|sampan|mazu|dragon|lanterne|karst|penglai|panda|faisan|cormoran|marche_flottant|bambou|carrelets|chinois|lotus',['Chine du Sud','Chine du Nord','Sichuan','Tonkin','Annam']),
('sikh|langar|ghat|palanquin|diwali|inde|moissonneurs|bengale|tigre|cobra|nagaraja|naga|apsara|zebu|elephant|teck|orang|banian|paon|apsara|yaksha|makara|varuna|gaur|teinturiers_indigo|vanniers|coton|ble_penjab',IN[:12]+['Ceylan']),
('perse|persan|derviche|tulipes|peri|div_|bakou|polo|chahar|elbourz|echecs|chaikhana|feux_bakou|vigne|marid|lamassu',IR+['Caucase','Mésopotamie','Anatolie','Transoxiane']),
('pirogue|kampong|pilotis|pinisi|bugis|kora_kora|komodo|casoar|oiseau_paradis|papou|bajau|orang_outan|tapir|balancier|pecheur_perles|maori',SE[5:]+['Nouvelle-Guinée']),
('comptoir|hollandais|portugais|jesuite|port_manille|galion|caraque|fluyt|corsaire|astrolabe|sextant|boussole|compas|cartouche|globe|navigateur',['Malabar','Gujarat','Côte swahilie','Philippines','Java','Japon','Chine du Sud','Ceylan']),
('eglise|ethiop',['Abyssinie']),('alpage|alpin|paysans_europe|bucherons|charbonniers|cigogne|cigognes',['Anatolie','Caucase','Syrie']),('pelerin|priere|cafe_arabe|marabout|eid|hajj',AR+AF[:3]+LV[:2]+IR[:1]),('marche|marchands|relais|peage|etal|voyageurs|garde_ville|forgerons|mineurs|potiers|potier',ALL),
('moine|monk|bouddh|temple|danse|danseuses|fete|festival|conteur|cortege',ALL)]
MER={'baleine|cachalot|orque|requin|narval|poulpe|kraken|leviathan|hydre|serpent_mer|trombe|maelstrom|cyclone_spirale|orage_mer|icebergs|glacier|triton|sirene|thons|tortue|crabe|peche|pecheurs|barque|radeau|galere|brulot|jonque_pirate':'mers'}
FIX={'d_leopard_neiges':['Himalaya', 'Tibet', 'Cachemire', 'Népal', 'Afghanistan', 'Turkestan oriental'],'d_s_peuplier_dore':['Turkestan oriental', 'Transoxiane', 'Gobi', 'Mongolie', 'Steppe kirghize', 'Afghanistan'],'d_s_renard_blanc':['Sibérie', 'Mandchourie', 'Mongolie', 'Steppe kirghize', 'Tibet'],'d_amazones':['Anatolie','Caucase'],'d_apsara_mer':['Cambodge','Siam','Java'],'d_ph_':[]}
X2=[('himalaya|karakoram|hindoukouch|neves',['Himalaya','Cachemire','Népal','Afghanistan','Tibet']),('altai|tianshan|tsagaan|meleze|tente_noire|traite_juments|tonte|transhumance|paturage|bergers|chevaux_neige|mongol',['Mongolie','Gobi','Turkestan oriental','Steppe kirghize','Sibérie']),
('caucase|zagros|platane|chinar|grenadier|safran|olivier|cypres|pin_parasol|figuier|vendanges|vigne|abricotier|mi_automne',['Caucase','Anatolie','Perse','Syrie','Transoxiane','Khorassan']),('mangrove|jungle|jute|indigo|holi|songkran|loy_krathong|delta|palmier|palmiers',['Bengale','Orissa','Birmanie','Siam','Malaisie','Sumatra','Java','Malabar','Ceylan']),
('sichuan',['Sichuan']),('lac_sale|oued|mirage|vautours|sphinx|palmier_dattier|pelicans|flamant|crocodile|oeuf_roc|roc$|phare_antique|nuee',['Égypte','Mésopotamie','Arabie','Perse','Nubie','Soudan','Plateau iranien']),
('fleuve|embacle|debacle|glace|patinage|renard_blanc|parc_hiver|lac_gonfle|lac_roseaux|flaques|gele',['Mandchourie','Sibérie','Corée','Chine du Nord','Mongolie','Japon','Steppe kirghize']),('mer_|port_|perles|typhon|mouettes|albatros|ancre|brume|cote_neige|detroit|ilot|ile_volcan|phare|cadran|echelle',['mers (toutes)']),
('mais|millet|orge|moutarde|sorgho|champ|crue|inond|foret_inondee|maison_inondee|orage|eclair|rideau|cascade|colline|col_|grues|cerf|aigle|ours|loutres|leopard|chevre|mont_|gorge|chaine|bouleau|foret|roseaux|rose|sources_chaudes|terrasses|singe|ane|anguille|pieges|kangourou|serpent_bicephale|phenix|chimere|huli_jing',['(toutes provinces, selon biome et relief)']),
('batik',['Java']),('halage',['Chine du Nord','Chine du Sud']),('epices',['Malabar','Java','Célèbes','Ceylan']),('fileuses_soie',['Chine du Sud','Sichuan','Transoxiane','Perse']),('hx_romaine|x_croix',['Syrie','Anatolie','Caucase','Égypte'])]
dv=json.load(open('tools/dev_scenes_plan.json'));op=json.load(open('tools/origine_plan.json'))
u=json.load(open('/tmp/cnt.json'))['unused']
fam=lambda f:(re.match(r'^(.*)_(\d+)$',f) or [0,f])[1] if re.match(r'^(.*)_(\d+)$',f) else f
F=collections.defaultdict(list)
for f in u:F[fam(f)].append(f)
out={};stat=collections.Counter()
F.pop('d_sablier',None)
for k,fs in sorted(F.items()):
    base=k;e={'files':fs,'n':len(fs)}
    dk=next((x for x in (k,)+tuple(fs) if x in dv),None)
    if dk:
        d=dv[dk];e.update(cat='DEV',regions=[d['region']],mois=d['mois'],note=d['label'])
    elif k.startswith('d_dvp_'):
        e.update(cat='DEV placeholder',regions=[],note='placeholder visible quand DEV est éteint, même emplacement que la scène réelle')
        t=k.replace('d_dvp_','d_dv_');
        if t in dv:e['regions']=[dv[t]['region']];e['mois']=dv[t]['mois']
    elif any(x in op for x in [k]+fs):
        o=next(op[x] for x in [k]+fs if x in op);e.update(cat='peuple',peuple=o['origine'],base=o['base'],regions=ORI.get(o['origine'],[]))
        if not e['regions']:e['note']='peuple sans province définie'
    else:
        reg=[];name=k.replace('d_h_','').replace('d_s_','').replace('d_','')
        if k in FIX:reg=FIX[k]
        else:
            for pat,rs in KW:
                if re.search(pat,name):reg=list(dict.fromkeys(reg+[r.replace('_',' ') for r in rs]));break
        if not reg and re.search(next(iter(MER)),name):e['cat']='mer';e['regions']=['mers (toutes)']
        else:
            e['cat']='scène' if k.startswith('d_h_') else 'saison' if k.startswith('d_s_') else 'ph' if k.startswith('d_ph') else 'décor';e['regions']=reg
            if not reg:
                for pat,rs in X2:
                    if re.search(pat,name):reg=[r.replace('_',' ') for r in rs];break
                e['regions']=reg
            if not reg:e['note']='à décider (aucune règle)'
    e['regions']=[r.replace('_',' ') for r in e['regions']]
    out[k]=e;stat[e['cat']]+=1
json.dump(out,open('tools/appareillement.json','w'),ensure_ascii=False,indent=1)
byreg=collections.defaultdict(list)
for k,e in out.items():
    for r in e['regions']:byreg[r].append(k)
L=['# Appareillement des sprites inutilisés',f'{len(u)} sprites, {len(out)} familles. Catégories: '+', '.join(f'{c} {n}' for c,n in stat.items()),'']
for r,l in sorted(byreg.items()):L.append(f'## {r} ({len(l)})');L.append(', '.join(x.replace("d_","",1) for x in l));L.append('')
nr=[k for k,e in out.items() if not e['regions']];L.append(f'## Sans province ({len(nr)})');L.append(', '.join(x[2:] for x in nr))
open('tools/appareillement.md','w').write('\n'.join(L))
print(stat,len(byreg),'sans province',len(nr));print(nr[:60])
