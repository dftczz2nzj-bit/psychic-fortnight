# Conception du jeu — Indes, 1498-1907

Document vivant : ce qui est **décidé** est séparé de ce qui est **proposé**.

## Décidé

### Monde et époques
- **Pas d'événements historiques scriptés** : l'histoire ne vient que des données de départ (royaumes, généraux, ressources) et, en option, des tendances de l'IA.
- Une seule carte pour les 5 époques (1498-1600, 1600-1700, 1700-1763, 1763-1857, 1857-1907).
- Entre les époques, seuls changent : propriétaires des lieux, frontières, niveau de technologie de départ, culture et population.
- Les propriétaires par époque viendront de données historiques.

### Cultures (6, religion fusionnée)
Européenne, musulmane, hindoue, bouddhiste, sikhe, tribale/montagne.
Chaque culture a ses sprites, ses bâtiments religieux et ses troupes.

### Population
- Chaque lieu a une population et une culture propres (pouvant différer de celle du propriétaire).
- Un maître étranger peut améliorer un bâtiment religieux local mais pas en construire un nouveau.
- Agrandir une ville et recruter demandent de la population.
- Réserve mixte : une partie des recrues est consommée, l'autre revient en vétérans après la guerre.
- Une troupe prend la culture du lieu de recrutement (cipayes recrutés en terre hindoue, par exemple).

### Technologie
- Niveau 1 à 50 par lieu (≈ un niveau tous les 10 ans).
- Points produits par les bâtiments religieux, contre or et nourriture.
- Pas d'arbre : des paliers qui débloquent bâtiments et troupes, avec des bonus entre les paliers.
- Diffusion : voisins reliés par route et ports, à l'intérieur d'un même pays. Entre pays : uniquement par accords de coopération.

### Ressources de base
- Or : construire, recruter, entretenir les armées.
- Nourriture : croissance et contentement de la population.
- Ressources uniques : avantage si exploitées ; échangeables par accords commerciaux, avec revenu pour l'exportateur.

## Proposé (à valider)

### Bâtiments : 5 niveaux chacun
Même arbre pour toutes les cultures (seuls le nom et le dessin changent), sauf les **Européens** (arbre commercial et maritime propre) et les **bâtiments religieux** (propres à chaque culture).

**Rural** (nourriture, ou ressource unique du lieu)
1. Exploitation — 2. Domaine — 3. Grand domaine (irrigation) — 4. Domaine royal — 5. Manufacture

**Urbain** (population, or, recrutement ; consomme de la nourriture)
| Niveau | Nom | Population max (indicatif) |
|---|---|---|
| 1 | Hameau | 500 |
| 2 | Village | 1 500 |
| 3 | Bourg | 4 000 |
| 4 | Ville | 10 000 |
| 5 | Grande ville | 25 000 |

**Militaire**
1. Poste fortifié — 2. Fort — 3. Forteresse — 4. Citadelle (bastions) — 5. Place forte majeure

**Enceinte** (piste séparée pour les villes, « ville fortifiée ») : niveaux 0 à 3 — palissade, mur, remparts bastionnés.

**Port** (lieux côtiers) : 1. Embarcadère — 2. Port — 3. Grand port — 4. Arsenal — 5. Port de guerre.

**Européens** (remplace urbain et militaire) : 1. Factorerie — 2. Comptoir fortifié — 3. Port marchand — 4. Arsenal et chantier — 5. Siège de compagnie. Forts à bastions dès le niveau 2.

**Religieux** (technologie, contre or et nourriture)
| Culture | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Européenne | Chapelle | Église | Cathédrale | Collège | Académie des sciences |
| Musulmane | Mosquée de quartier | Mosquée | Madrasa | Grande mosquée-université | Observatoire |
| Hindoue | Sanctuaire | Temple | Grand temple | Math (université) | Ville sainte |
| Bouddhiste | Stupa | Monastère | Grand monastère | Université monastique | Siège patriarcal |
| Sikhe | Gurdwara | Grand gurdwara | Temple d'Or | Collège khalsa | Akal Takht |
| Tribale | Autel sacré | Cercle sacré | Grand sanctuaire | Conseil des anciens | Lieu des ancêtres |

### Ressources uniques : 3 catégories
Bonus multiplié par le niveau du bâtiment rural qui les exploite.

**Catégorie 1 — communes** (petit bonus de nourriture ou d'or, nombreuses occurrences)
- Nourriture : riz, millet, blé, légumineuses
- Or : coton, indigo, sel, bois de teck, canne à sucre

**Catégorie 2 — rares** (bonus plus important, 3 à 5 occurrences)
Poivre, cardamome, soie, opium, salpêtre, chevaux de guerre, éléphants, santal, café et thé (voir ci-dessous).

**Catégorie 3 — exceptionnelles** (gros bonus, 2 occurrences chacune)
| Ressource | Lieux (indicatif) |
|---|---|
| Diamants | Golconde, Panna |
| Perles | Mannar, Tuticorin |
| Cannelle | Galle, Negombo |
| Safran | Pampore, Kishtwar |
| Acier wootz | Konasamudram, Salem |
| Rubis et saphirs | Ratnapura, Mogok |

**Ressources activées par époque (décidé)**
- Café : disponible à partir de l'époque 3 (1700-1763).
- Thé : disponible à partir de l'époque 4 (1763-1857), avec les plantations d'Assam et de Darjeeling.
- Avant, ces lieux produisent la ressource commune de leur région.

### Accords commerciaux
- Le partenaire reçoit une partie du bonus de la ressource ; l'exportateur touche un revenu proportionnel.
- Les accords de coopération technologique sont séparés des accords commerciaux.

## Armées — troupes (proposé)

### Principe
- 4 classes de troupes + 1 classe de navire.
- Les noms changent tous les 10 niveaux de technologie, soit 5 paliers (niveaux 1-10, 11-20, 21-30, 31-40, 41-50).
- La technologie utilisée est celle du lieu de recrutement. La troupe prend la culture de ce lieu.
- Entre deux paliers, la force augmente doucement à chaque niveau.
- Les paliers 1 à 5 correspondent à peu près aux 5 époques (1498, 1600, 1700, 1763, 1857).

### Les 4 classes
| Classe | Rôle |
|---|---|
| Infanterie | Base de l'armée, tient les lieux, assiège |
| Cavalerie | Rapide, bonne pour poursuivre et couper le ravitaillement |
| Artillerie | Casse les murs, forte en siège, lente |
| Spécialité | Une troupe unique par culture |

### Artillerie
- Apparaît au niveau 6 de technologie (≈ 1550) sous forme de bombardes de siège.
- Au palier 3, elle devient aussi artillerie de campagne, utilisable en bataille.
- Elle ne se déplace que sur route.

| Palier | Nom |
|---|---|
| 1 (niveaux 1-5) | Aucune artillerie |
| 1 (niveaux 6-10) | Bombarde |
| 2 | Canon de siège |
| 3 | Canon de campagne |
| 4 | Artillerie rayée |
| 5 | Artillerie à tir rapide |

### Infanterie
| Culture | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Européenne | Piquiers | Mousquetaires | Fusiliers de ligne | Infanterie à baïonnette | Fusiliers modernes |
| Musulmane | Archers et piquiers | Banduqchis (mousquetaires) | Infanterie de ligne | Infanterie régulière | Infanterie moderne |
| Hindoue | Paiks | Mousquetaires | Cipayes | Cipayes disciplinés | Infanterie indigène |
| Bouddhiste | Lanciers | Arquebusiers | Mousquetaires | Fusiliers | Infanterie moderne |
| Sikhe | Fantassins khalsa | Mousquetaires | Infanterie de ligne | Fauj-i-Khas | Infanterie régulière |
| Tribale | Guerriers | Tireurs de jezail | Tireurs de montagne | Fusiliers de montagne | Tirailleurs |

### Cavalerie
| Culture | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Européenne | Cavaliers | Reîtres | Dragons | Hussards | Cavalerie légère |
| Musulmane | Sowars | Cavalerie mogole | Cavalerie lourde | Lanciers | Cavalerie régulière |
| Hindoue | Cavaliers rajputs | Cavaliers marathes | Cavalerie marathe | Cavalerie légère | Lanciers du Bengale |
| Bouddhiste | Cavaliers | Cavaliers | Cavalerie légère | Lanciers | Cavalerie régulière |
| Sikhe | Cavaliers | Cavaliers sikhs | Cavalerie sikhe | Lanciers | Cavalerie régulière |
| Tribale | Cavaliers | Cavaliers | Cavaliers | Cavaliers | Cavaliers |

### Spécialité par culture (niveau 1 à 5)
| Culture | Troupe | Rôle |
|---|---|---|
| Européenne | Marins et fusiliers de marine | Fort au débarquement et en défense de port |
| Musulmane | Cavalerie lourde (cuirassiers) | Charge puissante |
| Hindoue | Éléphants de guerre | Enfonce les lignes, bonus contre cavalerie |
| Bouddhiste | Moines-guerriers | Forte défense, bonus en terrain montagneux |
| Sikhe | Akalis | Très forte attaque, coûteux en vies |
| Tribale | Guerriers de montagne | Embuscade, bonus en montagne et en forêt |

### Navire (un seul type)
- Un seul type, construit dans un port d'au moins le niveau 2.
- Il transporte des troupes et se bat en mer.
- Le nom change avec le palier : Caraque, Galion, Vaisseau de ligne, Frégate, Navire à vapeur.

### Recrutement
- Chaque unité coûte de l'or et un nombre d'hommes pris dans la réserve du lieu.
- Une partie de ces hommes est consommée, et le reste revient en vétérans à la fin de la guerre.
- L'entretien coûte de l'or chaque tour.

## Armées — généraux et déplacements (proposé)

### Généraux
- Une force (un groupe de troupes) est menée par un général. Une force sans général est un simple détachement : 3 unités au plus, lent, sans bonus.
- Chaque général est une figure historique rattachée à un **royaume** (et non à une culture). **Aucune limite d'époque** : il est disponible dès le début de la partie, quelle que soit l'année, et ne vieillit pas. Il ne disparaît que s'il est tué au combat ou en captivité.
- Le royaume d'un général le recrute au tarif normal.
- **Mercenaires :** un autre royaume peut l'engager tant qu'il est libre, à **2 fois le coût** (recrutement et solde). Une fois engagé par un royaume étranger, son royaume d'origine ne peut plus le recruter.
- Un mercenaire quitte son employeur si sa solde n'est pas payée pendant 2 tours.
- Quand un royaume n'a plus de figure disponible (morts ou engagés ailleurs), des généraux fictifs de sa culture prennent le relais.
- Les généraux peuvent aussi mener une flotte (amiraux).

### Attributs (4, niveau de 1 à 10)
| Attribut | Effet |
|---|---|
| Tactique | Bonus en bataille |
| Siège | Rapidité à prendre une place, résistance aux sorties |
| Marche | Vitesse, moins de pertes en campagne |
| Charisme | Taille de la force (4 + niveau), moral, loyauté |

### Progression
- L'expérience vient des batailles (davantage contre plus fort que soi), des sièges et des longues marches.
- À chaque niveau, un point à répartir. Tous les 3 niveaux, un trait au choix (par exemple Sapeur, Maître de cavalerie, Défenseur, Marcheur infatigable).
- Les figures historiques commencent à un niveau qui reflète leur prestige et ont un trait propre.
- Après une défaite, un général peut être blessé, capturé ou tué.

### Figures historiques par royaume (indicatif, à compléter)
Les dates sont données à titre d'information et n'ont aucun effet sur le jeu.

| Royaume | Généraux |
|---|---|
| Portugal | Francisco de Almeida (1450-1510), Afonso de Albuquerque (1453-1515) |
| Provinces-Unies (VOC) | Rijcklof van Goens (1619-1682) |
| France | La Bourdonnais (1699-1753), Dupleix (1697-1763), Bussy (1718-1785), Lally (1702-1766) |
| Grande-Bretagne (Compagnie des Indes) | Robert Clive (1725-1774), Eyre Coote (1726-1783), Cornwallis (1738-1805), Gerard Lake (1744-1808), Arthur Wellesley (1769-1852), Charles Napier (1782-1853), Colin Campbell (1792-1863), Hugh Rose (1801-1885), Frederick Roberts (1832-1914) |
| Empire moghol | Babur (1483-1530), Bairam Khan (1501-1561), Akbar (1542-1605), Man Singh I (1550-1614), Aurangzeb (1618-1707) |
| Afghans (Sher Khan, puis Durrani) | Sher Shah Suri (v.1486-1545), Ahmad Shah Durrani (v.1722-1772), Wazir Akbar Khan (1816-1847) |
| Perse | Nadir Shah (1688-1747) |
| Mysore | Hyder Ali (v.1720-1782), Tipu Sultan (1750-1799) |
| Vijayanagara | Krishnadevaraya (1471-1529) |
| Rajputs (Mewar) | Rana Pratap (1540-1597) |
| Marathes | Shivaji (1630-1680), Kanhoji Angre (1669-1729, amiral), Baji Rao I (1700-1740), Mahadji Scindia (1730-1794), Tantia Tope (1814-1859), Rani Lakshmibai (1828-1858) |
| Sikhs | Banda Singh Bahadur (1670-1716), Jassa Singh Ahluwalia (1718-1783), Ranjit Singh (1780-1839), Hari Singh Nalwa (1791-1837), Sham Singh Attariwala (1785-1846) |
| Royaumes gonds | Rani Durgavati (1524-1564) |
| Assam | Lachit Borphukan (1622-1672) |
| Royaume de Kandy (Ceylan) | Rajasinha II (1608-1687) |
| Bhoutan | Ngawang Namgyel, le Zhabdrung (1594-1651) |
| Birmanie | Alaungpaya (1714-1760), Maha Bandula (1782-1825) |
| Pachtounes (Khattak) | Khushal Khan Khattak (1613-1689) |

### Déplacements
- Chaque route a une longueur réelle en kilomètres (1 unité de carte ≈ 111 km). Sur notre carte : médiane 78 km, 90 % des routes sous 152 km.
- Un tour correspond à un mois (12 tours par an) : décidé.
- Capacité de marche par tour (indicatif, à ajuster en jouant) : infanterie 120 km, cavalerie 180 km, artillerie 70 km (routes seulement). Elle est modifiée par l'attribut Marche du général.
- Quand la route est plus longue que la marche restante, la force s'arrête au milieu de la route, où elle peut être interceptée. Les longues routes sont donc risquées.
- Routes de montagne : longueur ×1,5. Mousson (tours de juin à septembre) : marche ×0,6.
- Un fleuve ne se franchit que par un pont. Tenir le pont d'une région bloque le passage ; le prendre exige un combat sur le pont.
- Mer : les routes maritimes se parcourent avec les navires. La mousson favorise le sens du vent (à détailler).

### Ravitaillement (à détailler)
- Une force consomme de la nourriture des lieux qu'elle traverse.
- Hors de son territoire sans réserve, elle subit des pertes chaque tour.

### Durée d'une partie (proposé)
- Une partie ne couvre jamais 500 ans : on joue **une époque** à la fois, avec sa date de départ, ses royaumes et ses objectifs historiques.
- Durée indicative : 20 à 30 ans, soit 240 à 360 tours.
- Les revenus, la croissance et l'entretien sont calculés par tour (1/12 de la valeur annuelle).
- En 25 ans, la technologie ne progresse que de quelques niveaux, au rythme historique ; les bâtiments religieux l'accélèrent.
- Chaque époque démarre avec des niveaux de technologie par lieu tirés de l'histoire.

## Batailles et sièges (proposé)

### Quand a lieu une bataille
- Deux forces ennemies se trouvent sur le même lieu à la fin d'un tour, ou se croisent sur la même route (la bataille a alors lieu sur la route, au point de rencontre).
- Une force peut refuser le combat et se replier si elle est plus rapide (attribut Marche, cavalerie), sinon la bataille est obligatoire.
- La bataille se résout automatiquement, mais le joueur fait un seul choix avant : l'ordre donné (voir ci-dessous).

### Force d'une unité
Force = effectif × niveau de technologie du lieu de recrutement × moral.
Avantages entre classes (triangle) :
- L'infanterie bat la cavalerie.
- La cavalerie bat l'artillerie et les tireurs isolés.
- L'artillerie bat l'infanterie qui avance, surtout en siège ou en défense.
La spécialité culturelle (éléphants, Akalis, etc.) a son propre bonus (voir les troupes).

### Les 3 ordres (un choix par bataille)
| Ordre | Effet | Faible contre |
|---|---|---|
| Attaque | Gros bonus à la mêlée, pertes plus fortes | Défense |
| Défense | Bonus de terrain et d'artillerie, pas de poursuite | Manœuvre |
| Manœuvre | Bonus de cavalerie, flanc et poursuite | Attaque |
Le général fait pencher le résultat : plus sa Tactique est haute, plus il devine l'ordre de l'adversaire. L'IA choisit selon son général et la situation.

### Terrain et circonstances
| Situation | Effet |
|---|---|
| Lieu fortifié | Bonus au défenseur selon le niveau du bâtiment militaire et de l'enceinte |
| Montagne ou forêt | Bonus au défenseur, malus de cavalerie et d'artillerie |
| Pont | Seule une partie de l'attaquant peut passer ; fort bonus au défenseur |
| Fleuve franchi | L'attaquant combat à moitié force le premier tour |
| Mousson | Malus d'artillerie et de tir (poudre humide) |
| Hors territoire sans ravitaillement | Malus de moral |

### Pertes et conséquences
- Les pertes dépendent du rapport de forces. Le vaincu perd plus que le vainqueur.
- Le moral du vaincu tombe : il fuit vers son lieu ami le plus proche, par la route.
- Le vainqueur poursuit avec sa cavalerie, ce qui augmente les pertes du vaincu.
- Les pertes se répartissent entre morts (consommés dans la réserve de population) et blessés. Les blessés reviennent comme vétérans dans les lieux d'origine après quelques tours.
- Le vaincu peut perdre son artillerie. Son général peut être blessé, capturé ou tué.
- Le vainqueur et son général gagnent de l'expérience.

### Sièges
Un lieu dont le propriétaire est hostile se prend par un siège s'il a une défense (bâtiment militaire ou enceinte). Un lieu sans défense est occupé dès qu'une force y entre.

**Solidité d'une place** = niveau du bâtiment militaire (1 à 5) + niveau d'enceinte (0 à 3).

**Chaque tour de siège :**
- L'assiégeant produit des **points de brèche** : artillerie × technologie × Siège du général.
- Le défenseur résiste grâce à sa garnison et au Siège de son général.
- Le défenseur consomme ses provisions de nourriture. Un blocus complet les épuise et affame la population.

**Les 4 actions de l'assiégeant :**
| Action | Effet | Risque |
|---|---|---|
| Attendre (blocus) | La nourriture s'épuise, pertes minimes | Long, une force de secours peut arriver |
| Bombarder | Les points de brèche s'accumulent | Coûte de la poudre (or) |
| Assaut | Attaque immédiate, plus facile avec brèche | Lourdes pertes si la brèche est faible |
| Négocier | Reddition contre rançon ou garantie | Le défenseur peut refuser |

**Le défenseur** peut faire des sorties (bataille en petit) ou attendre un secours. Une force de secours qui attaque l'assiégeant déclenche une bataille ordinaire, avec bonus pour le défenseur de la place si la sortie est simultanée.

### Prise d'un lieu
- Le lieu change de propriétaire. Sa population garde sa culture.
- Si le vainqueur est de culture différente, la population est mécontente. Elle se calme plus vite si le vainqueur respecte les bâtiments religieux locaux.
- Le vainqueur choisit : **occuper** (revenus conservés, mécontentement) ou **piller** (or et nourriture immédiats, population réduite, fort mécontentement, relation dégradée).
- Un assaut endommage les bâtiments, dont un niveau perdu en cas de prise par la force.
- Les ponts changent de main comme les autres lieux.

### Combats navals
- Un seul type de navire. Force = nombre de navires × technologie × Tactique de l'amiral.
- Une flotte peut bloquer un port : le port ne produit plus de revenus et les troupes n'y débarquent plus.
- Une flotte peut transporter des troupes d'un port à un autre. Un débarquement sur un lieu côtier sans port ennemi est possible, avec un malus.
- Au palier 2 ou plus, une flotte peut bombarder un lieu côtier, avec de faibles dégâts.

### À détailler plus tard
- Chiffres exacts d'effectifs, de forces et de pertes.

## Ravitaillement et moral (proposé)

### Ravitaillement
Chaque force a une jauge de **provisions**, de 0 à 3 mois, affichée à côté de sa taille.

**Consommation :** chaque unité consomme de la nourriture par tour (les chiffres seront fixés avec l'équilibrage). La cavalerie consomme 2 fois plus (fourrage), l'artillerie aussi (bêtes de trait).

**Trois situations :**
| Situation | Ravitaillement | Conséquence |
|---|---|---|
| En territoire ami, reliée par route à un lieu ami | Automatique, pris dans la nourriture du lieu ami le plus proche | Aucune perte |
| En territoire ami, route coupée par l'ennemi | Plus de livraison, on vit sur ses provisions | La jauge baisse |
| En territoire ennemi ou neutre | On **fourrage** : on prend la nourriture du lieu où l'on se trouve | Le lieu s'appauvrit et la population est mécontente |

**Fourrage :**
- Une force peut vivre sur un lieu tant que sa taille ne dépasse pas ce que ce lieu peut fournir (production des bâtiments ruraux du lieu et alentours).
- Une grande armée dans un désert, une montagne ou un lieu sans exploitation agricole épuise vite sa jauge.
- Le fourrage est meilleur de octobre à décembre et de mars à avril (récoltes) et pire pendant la mousson et l'hiver en montagne.
- L'attribut Marche du général augmente le fourrage disponible.
- Piller la campagne donne plus de nourriture, mais le mécontentement est plus fort.

**Provisions épuisées :**
- Pertes chaque tour (une part des hommes déserte ou meurt), baisse de moral.
- Le défaut de ravitaillement est la principale façon de battre une grande armée sans combattre.

**Dépôts :** un fort ou une forteresse stocke de la nourriture (stock du lieu). Une armée qui part d'un gros dépôt remplit sa jauge au départ. Une place assiégée vit sur ce stock (voir sièges).

**Mer :** un navire emporte des provisions pour 3 mois. Il se ravitaille dans un port ami. Un blocus coupe le port.

**Maladie (proposé) :** pendant la mousson, une force hors de son climat d'origine (Européens au Bengale ou au Kerala par exemple) perd des hommes. La technologie de médecine réduit ces pertes, et le repos dans une grande ville les soigne.

### Moral
Chaque force a une jauge de **moral** de 0 à 100.

**Ce qui l'augmente :**
- Victoire en bataille ou prise d'un lieu.
- Solde payée à temps.
- Ravitaillement correct.
- Présence d'un général à Charisme élevé.
- Combat en territoire de sa propre culture ou défense de son lieu d'origine.
- Vétérans et spécialité culturelle.
- Repos dans un lieu ami (+10 par tour), davantage dans une grande ville ou près d'un bâtiment religieux de la culture des troupes.

**Ce qui la diminue :**
- Défaite, ou pertes de plus d'un quart de la force dans une bataille.
- Solde non payée (−10 par tour).
- Manque de ravitaillement.
- Maladie.
- Campagne très longue hors de ses terres (au-delà de 6 tours).
- Mort ou capture du général.
- Siège long, surtout pour l'assiégeant sans brèche.

**Effets :**
| Moral | Effet |
|---|---|
| Plus de 70 | Bonus de force en bataille |
| 40 à 70 | Normal |
| Moins de 40 | Malus de force |
| Moins de 20 | Risque de déroute en bataille, désertion hors combat |
| 0 | La force se disperse, les survivants rejoignent la réserve de population |

### Solde et entretien
- L'or d'entretien est prélevé à chaque tour. Si le trésor ne suffit pas, les troupes ne sont pas payées.
- Troupes non payées : moral −10 par tour. Au bout de 3 tours, mutinerie : une partie des unités quitte le service. Un général mercenaire part après 2 tours (règle déjà décidée).

### Loyauté des troupes locales (proposé)
- Les troupes recrutées dans un lieu qui n'est pas de la culture du propriétaire (cipayes sous maître européen, par exemple) ont une loyauté qui dépend du contentement du lieu d'origine.
- Si le mécontentement est élevé, ou si le maître néglige les bâtiments religieux, ces troupes peuvent se mutiner et passer à l'ennemi ou à un camp rebelle.

### Affichage sur iPhone
Chaque force affiche deux jauges : provisions et moral, avec une couleur d'alerte quand elles passent sous un seuil.

## Économie (proposé)

Tous les chiffres sont indicatifs et seront calibrés à l'équilibrage. Les valeurs sont **par tour** (un mois).

### Principes
- Deux ressources : l'**or**, un trésor commun au royaume ; la **nourriture**, un stock **par lieu**.
- La nourriture en surplus d'un lieu peut être envoyée aux lieux voisins du même royaume reliés par route. Un lieu en pénurie puise d'abord dans son stock, puis chez ses voisins.
- L'or paye la construction, le recrutement, l'entretien des armées et des bâtiments, les mercenaires.
- La nourriture nourrit la population, les armées (voir ravitaillement) et les sièges.

### Population
- Chaque lieu a une population, qui consomme **1 nourriture pour 100 habitants** par tour.
- La population maximale dépend du bâtiment urbain (500, 1 500, 4 000, 10 000, 25 000) ; un lieu rural a une petite population de travailleurs.
- Elle croît si le lieu a un surplus de nourriture et un contentement suffisant. Elle diminue en cas de famine, de pillage ou de guerre.
- Elle fournit les recrues (voir réserve mixte) et les travailleurs des bâtiments ruraux.

### Production par type de bâtiment
| Type | Produit | Consomme |
|---|---|---|
| Ressource (niveaux 1 à 5) | Production de la ressource du lieu : niveau × 1, 3 ou 8 selon la catégorie, en nourriture (ressources vivrières) ou en or (les autres) | Des travailleurs |
| Urbain (niveaux 1 à 5) | Or : 1 par tranche de 100 habitants, modifié par le contentement, les ressources et le commerce | Nourriture (la population) |
| Militaire (niveaux 1 à 5) | Rien, mais stocke des provisions et abrite la garnison | Or d'entretien |
| Enceinte (niveaux 1 à 3) | Rien | Or d'entretien |
| Port (niveaux 1 à 5) | Or de commerce selon le nombre de routes maritimes et de partenaires | Or d'entretien |
| Religieux (niveaux 1 à 5) | Points de technologie | Or et nourriture |

Ordre de grandeur : une ville de 25 000 habitants consomme 250 nourriture par tour, soit l'équivalent d'environ 8 exploitations rurales de niveau 5. Une grande ville doit donc être entourée de campagne productive.

### Technologie
- Chaque lieu a un niveau de 1 à 50.
- Passer au niveau suivant coûte des points de technologie, avec un coût croissant (par exemple 60 + 4 × niveau).
- Un bâtiment religieux produit des points selon son niveau et la population du lieu. Il consomme de l'or et de la nourriture chaque tour.
- Les points arrivent aussi par diffusion depuis les voisins plus avancés du même royaume, reliés par route, et depuis les ports (décidé).
- Entre royaumes, un accord de coopération débloque la diffusion.
- À calibrer : un lieu avec un bâtiment religieux de niveau 2 ou 3 doit gagner environ un niveau tous les 10 ans (120 tours), plus vite avec un fort investissement.

### Contentement
Chaque lieu a un contentement de 0 à 100.

| Ce qui l'augmente | Ce qui le diminue |
|---|---|
| Surplus de nourriture | Famine |
| Bâtiment religieux de la culture locale respecté | Culture locale différente de celle du propriétaire |
| Impôts bas | Impôts élevés |
| Garnison présente (ordre) | Lieu conquis récemment, pillage |

Effets :
- Plus de 70 : la population croît plus vite, bonus d'or.
- Moins de 40 : production réduite.
- Moins de 20 : risque de révolte (rébellion locale), à contenir avec une garnison.

**Impôts** : un réglage global à 3 positions (bas, normal, élevé). Élevé : plus d'or, moins de contentement. Bas : l'inverse.

### Garnisons (décidé)
Une unité peut être affectée en **garnison** à un lieu. Elle y reste, ne peut pas se déplacer tant qu'on ne la réaffecte pas (cela prend 1 tour).

**Entretien réduit :** une unité en garnison coûte **moitié moins d'or** qu'une unité en campagne (indicatif), et se nourrit sur le stock du lieu.

**Maintien de l'ordre :**
- Chaque unité en garnison apporte des **points d'ordre**, d'autant plus utiles que le lieu est peuplé : une garnison de quelques unités suffit dans un village, une grande ville en demande davantage.
- L'ordre compense le malus de contentement dû à une **culture différente** de celle du propriétaire, ainsi que celui d'une conquête récente.
- Il réduit le risque de révolte quand le contentement est bas. Si les rebelles sont plus forts que la garnison, le lieu bascule.
- Le contentement réel ne change pas, mais la révolte devient impossible tant que l'ordre tient.

**Capacité :** sans bâtiment de défense, un lieu accepte 2 unités de garnison. Avec un bâtiment de défense, 2 unités par niveau.

**Troupes locales ou étrangères (proposé) :**
| Garnison | Ordre | Remarque |
|---|---|---|
| Troupes de la culture du lieu (recrutées sur place) | Efficacité moyenne, pas de malus de culture | Loyauté liée au contentement du lieu |
| Troupes d'une autre culture que le lieu (par exemple des Européens dans une ville hindoue) | Plus d'ordre, mais le mécontentement monte lentement | Loyauté sûre, mais plus chères |

**Autres effets :**
- Une garnison défend le lieu en bataille et en siège.
- Elle ne subit pas la fatigue de campagne, et ses blessés guérissent.
- Un général peut commander une garnison, sans bonus de campagne.

### Ressources (précisé)
- **Chaque lieu possède une ressource** (catégorie 1, 2 ou 3). Les ponts n'en ont pas.
- Elle n'est disponible que si le joueur construit le **bâtiment spécifique** de cette ressource, avec 5 niveaux : rizière, plantation de poivre, haras, élevage d'éléphants, mine de diamants, banc de perles, saline, etc. Sans ce bâtiment, la ressource n'existe pas pour le royaume.
- **Avantage local** = la production du bâtiment : nourriture ou or par tour, égale au niveau du bâtiment × 1 (catégorie 1), × 3 (catégorie 2) ou × 8 (catégorie 3). Il reste au lieu et ne se partage pas.
- **Avantage national** = un effet **différent**, accordé au royaume tant qu'au moins un bâtiment de cette ressource est exploité. Il ne se cumule pas si plusieurs lieux exploitent la même ressource. **C'est cet avantage que le commerce partage.**
- Agriculture de base (proposé) : sans bâtiment, un lieu couvre environ la moitié des besoins de sa population. Le reste vient des lieux à ressource vivrière (riz, millet, blé, légumineuses) et des transferts.

**Avantage national par ressource (indicatif)**
| Catégorie | Ressource | Avantage national |
|---|---|---|
| 1 | Riz, millet, blé, légumineuses | Croissance de la population +5 % |
| 1 | Coton | Coût de construction −5 % |
| 1 | Indigo | Revenu du commerce +5 % |
| 1 | Sel | Consommation de provisions des armées −10 % |
| 1 | Teck | Navires 10 % moins chers |
| 1 | Canne à sucre | Contentement +3 dans tous les lieux |
| 2 | Poivre | Revenu du commerce +10 % |
| 2 | Cardamome | Impôts : or des villes +5 % |
| 2 | Soie | Or des villes +10 % |
| 2 | Opium | Or des villes +8 %, contentement −2 |
| 2 | Salpêtre | Artillerie 20 % moins chère |
| 2 | Chevaux de guerre | Cavalerie 20 % moins chère |
| 2 | Éléphants | Éléphants de guerre disponibles dans tout le royaume |
| 2 | Santal | Points de technologie religieux +10 % |
| 2 | Café (dès l'époque 3) | Points de technologie +5 %, contentement +2 |
| 2 | Thé (dès l'époque 4) | Entretien des armées −5 % |
| 3 | Diamants | Coût de construction −25 % |
| 3 | Perles | Revenu du commerce +25 % |
| 3 | Cannelle | Revenu des ports +25 % |
| 3 | Safran | Contentement +10 dans tous les lieux |
| 3 | Acier wootz | Infanterie +10 % de force |
| 3 | Rubis et saphirs | Mercenaires à ×1,5 au lieu de ×2 |

### Emplacements par lieu (décidé)
Le nombre d'emplacements dépend de l'**importance historique** du lieu, de 1 à 4.

| Importance | Emplacements | Exemples | Lieux actuels |
|---|---|---|---|
| 1 | 4 | Delhi, Agra, Goa, Calcutta | 16 |
| 2 | 3 | Patna, Surat, Lucknow | 47 |
| 3 | 2 | Chefs-lieux régionaux, places fortes | 95 |
| 4 | 1 | Villages, lieux isolés de l'Himalaya | 230 |
| Pont | 1 (défense seulement) | Ponts stratégiques | 52 |

- Chaque emplacement accueille **une catégorie au choix** : ressource, urbain, défense (militaire et enceinte) ou religieux. Un lieu isolé n'a donc qu'un choix à faire.
- Le **port** occupe un emplacement (proposé) : il faut choisir entre commerce maritime et autre usage.
- Une même catégorie ne peut pas être construite deux fois dans un lieu.
- Un lieu de forte importance peut cumuler ville, forteresse, temple et exploitation de sa ressource.
- Le niveau d'importance sera affiné avec l'histoire : certains lieux marqués par un événement (Panipat, Plassey, Buxar) peuvent monter d'un niveau.

### Commerce
- Un **accord commercial** relie deux royaumes par une route (terrestre ou maritime). L'exportateur doit exploiter la ressource. Le partenaire reçoit l'**avantage national** de cette ressource, mais pas l'avantage local, qui reste au lieu.
- L'exportateur touche un revenu par tour : 5 (catégorie 1), 10 (catégorie 2) ou 20 (catégorie 3) or.
- L'accord est rompu par la guerre entre les deux royaumes, si la route est coupée (blocus, force ennemie sur la route) ou si l'exportateur cesse d'exploiter la ressource. Le partenaire perd alors l'avantage.
- Les ports de niveau élevé et le Siège de compagnie européen augmentent les revenus du commerce.
- Les accords de coopération technologique sont séparés des accords commerciaux.

### Dépenses
| Poste | Indicatif |
|---|---|
| Construction | Niveaux 1 à 5 : 60, 120, 250, 500, 1 000 or, et quelques tours de travaux |
| Recrutement | Or et hommes pris dans la réserve |
| Entretien d'une unité | Quelques or par tour (une armée de 8 unités coûte environ la production d'une ville de 4 000 habitants) ; moitié moins en garnison |
| Garnisons, enceintes, ports | Or d'entretien selon le niveau |
| Général | Solde par tour, ×2 pour un mercenaire |
| Munitions de siège | Un peu d'or par action de bombardement |

### Famine
- Si le stock de nourriture d'un lieu tombe à 0, la population diminue et le contentement chute.
- Un siège ou un blocus accélère la famine (voir sièges).

### Affichage sur iPhone
- En haut : l'or avec le solde par tour (par exemple « +42 »), et la nourriture totale avec son solde.
- Un lieu en pénurie, en révolte ou en train de bâtir est marqué sur la carte.

## Diplomatie (proposé)

### Relations entre royaumes
- Chaque paire de royaumes a une **relation** de −100 à +100 et un **statut**.
- La relation monte avec les accords, le commerce, un ennemi commun, les cultures proches et les mariages dynastiques.
- Elle baisse avec les frontières contestées, les guerres, les traités rompus et la supériorité écrasante d'un voisin (la crainte).

### Statuts
| Statut | Effet |
|---|---|
| Guerre | Combats autorisés |
| Paix | État normal |
| Trêve | Paix imposée pour quelques années après une guerre, impossible de la rompre sans pénalité |
| Accord commercial | Partage des avantages nationaux (voir économie) |
| Accord de coopération | Diffusion de la technologie entre les deux royaumes (voir technologie) |
| Droit de passage | Les armées peuvent traverser le territoire de l'autre |
| Alliance | Guerre commune, partage du ravitaillement en territoire allié |
| Protectorat | Le protégé paie un tribut et accepte une garnison ou des conseillers du protecteur (« alliance subsidiaire ») |

### Actions
Sur iPhone, un royaume se touche pour ouvrir un menu court :
- Proposer : commerce, coopération, passage, alliance, protectorat, mariage dynastique, paix ou trêve.
- Exiger : tribut, cession d'un lieu, fin d'un accord.
- Déclarer la guerre.
L'adversaire accepte si ses intérêts, la relation et la force relative le permettent.

### Réputation
- Chaque royaume a une **réputation** de 0 à 100.
- Rompre un traité, déclarer la guerre sans motif, tuer des prisonniers la fait baisser. Respecter ses accords la fait monter lentement.
- Une mauvaise réputation réduit la chance de voir les autres accepter un accord, et augmente le coût d'un mercenaire.

### Motifs de guerre
- Revendication historique, frontière contestée, défense d'un allié ou d'un protégé, commerce coupé, tribut non payé, guerre sainte, libération d'un lieu perdu.
- Sans motif : la guerre reste possible, avec une perte de réputation et du contentement (la population désapprouve).

### Fin de guerre
- Chaque camp a un **score de guerre** : batailles gagnées, lieux occupés, ports bloqués.
- Conditions de paix possibles : cession de lieux, tribut en or, ouverture commerciale, protectorat, rançon des généraux capturés.
- Un royaume a une **lassitude de guerre** : elle monte avec les pertes, l'occupation, les impayés et la famine. À un niveau élevé, il demande la paix ou ses lieux se révoltent.

### Particularités européennes
- **Droit de comptoir :** un royaume européen peut obtenir de bâtir un comptoir dans un port d'un royaume local, contre une redevance. Cela ouvre un emplacement dans ce port.

### Rebelles
- Un lieu à contentement très bas peut se révolter. La révolte crée une force rebelle indépendante, sans royaume, qui occupe le lieu.
- Un royaume voisin peut aider les rebelles pour affaiblir un rival (action secrète, proposé).

## Intelligence artificielle (proposé)

### Principe
- Chaque royaume contrôlé par l'IA a un **profil**, tiré de l'histoire et réglé par époque.
- Les décisions se prennent par scores : on évalue chaque option (construire, recruter, attaquer, négocier) et on retient la meilleure, avec un peu de hasard.
- L'IA joue avec les mêmes règles que le joueur (mêmes coûts, même ravitaillement, mêmes pertes). Pas de triche au niveau Normal.

### Profils
| Profil | Comportement | Exemples |
|---|---|---|
| Expansionniste | Attaque dès qu'il est plus fort, aime les conquêtes | Marathes, Moghols avant 1707, Compagnie britannique après 1757 |
| Marchand | Priorité aux ports, accords commerciaux et à la défense | Provinces-Unies, Portugal (en mer) |
| Défensif | Fortifie, évite la guerre, cherche des alliés | Royaumes rajputs, Népal |
| Opportuniste | Attend l'affaiblissement d'un voisin | Sultanats du Deccan, Perse |
| Religieux | Investit dans les bâtiments religieux et la technologie | Royaume de Kandy, Bhoutan |
Chaque profil règle des poids : ambition, prudence, commerce, honneur.

### Un tour d'IA (par royaume, chaque mois)
1. **Évaluer** : économie, menaces voisines, forces, ravitaillement, opportunités.
2. **Diplomatie** : répondre aux propositions, proposer des accords, paix ou guerre.
3. **Économie** : construire selon les besoins.
4. **Recrutement** : lever des troupes selon la menace et l'or disponible, engager un général libre.
5. **Armées** : donner une mission à chaque force.
6. **Combat** : choisir les ordres de bataille et les actions de siège.

### Économie de l'IA
Ordre de priorité des constructions :
1. Nourriture si un lieu est en pénurie.
2. Défense aux frontières menacées.
3. Bâtiments urbains et ressources de forte valeur.
4. Bâtiments religieux pour la technologie.
L'IA garde une réserve d'or pour l'entretien des armées et ne passe pas en déficit durable.

### Armées de l'IA
- Chaque force a une mission : conquérir un lieu cible, défendre un point, couper une route de ravitaillement, escorter ou garnir.
- Un lieu cible est choisi selon sa valeur (importance, ressource, population), sa distance par route et la faiblesse de sa défense.
- Elle choisit les routes avec la longueur en kilomètres, le terrain, la saison et le ravitaillement.
- Elle ne laisse jamais ses lieux importants sans garnison, évite les forces plus fortes, et rejoint ses alliés.
- Pour les ordres de bataille, elle choisit au hasard pondéré par la Tactique de son général, sans connaître l'ordre du joueur.

### Guerre et paix
- L'IA déclare la guerre quand le rapport de forces dépasse environ 1,5, qu'elle a un motif, que son ravitaillement le permet et que son profil le favorise.
- Elle demande la paix quand sa lassitude est forte ou que le rapport de forces tombe sous 0,7.
- Elle accepte un accord si la relation est suffisante et si l'accord lui profite.

### Royaumes neutres et rebelles
- Les lieux sans royaume se défendent seulement. Ils peuvent être achetés, mis sous protectorat ou conquis.
- Les rebelles tentent de tenir leur lieu et de piller les voisins.

### Mode historique (optionnel)
- L'IA suit en douceur des tendances historiques : poussée britannique après Plassey, expansion sikhe sous Ranjit Singh, avance russe en Asie centrale à l'époque 5.
- Le mode libre désactive ces tendances.

### Niveaux de difficulté
- Facile : l'IA hésite, joue moins souvent ses meilleures options.
- Normal : mêmes règles que le joueur.
- Difficile : l'IA est mieux informée et garde de meilleures réserves. Elle peut gagner 10 % de revenus en plus (à confirmer).

### Contraintes iPhone
- Les décisions d'IA sont calculées entre les tours en moins de 200 ms par royaume (environ 440 lieux, 540 routes : c'est léger).
- Si le calcul dépasse, il est étalé sur plusieurs images et exécuté dans un Web Worker.

## Brouillard de guerre (décidé : le principe ; règles proposées)

### Trois états pour chaque lieu
| État | Affichage | Ce que l'on voit |
|---|---|---|
| Visible | En couleur | Propriétaire, bâtiments, forces présentes (en direct) |
| Connu mais hors de vue | Couleurs ternes | Dernières informations vues, avec leur âge (par exemple « vu il y a 8 tours ») |
| Inconnu | Parchemin vierge | Rien, seulement les côtes et les grands fleuves esquissés |

### Ce qui donne la vue
| Source | Rayon indicatif |
|---|---|
| Lieu possédé | 80 km, plus 20 km par niveau de défense |
| Force en marche | 60 km (cavalerie 90 km) |
| Navire | 80 km sur la mer |
| Port | 100 km sur la mer |
| Montagne et forêt | Rayon divisé par 2 |
- Les alliés partagent leur vue.
- Un éclaireur (une seule unité de cavalerie) permet d'explorer à faible coût.
- Le général augmente la vue de sa force avec sa Marche.

### Informations imparfaites
- Une force ennemie visible de loin affiche un effectif **approximatif** (± 25 %) et un point d'interrogation sur son général. L'effectif exact et le général se révèlent à courte distance, après une bataille ou grâce à un éclaireur.
- On ne peut intercepter que ce que l'on voit.
- Une force en forêt ou en montagne peut tendre une **embuscade** (bonus de la spécialité tribale).

### Connaissance de départ
La connaissance dépend du royaume et de l'époque :
- Un royaume local connaît son territoire, ses voisins directs et les grandes villes.
- Un royaume européen n'arrive qu'avec les côtes et les ports. L'intérieur se découvre en explorant, ou par accord (échange de cartes avec un partenaire commercial ou un allié).

### IA et brouillard
- L'IA respecte le même brouillard que le joueur.
- En difficulté Difficile, elle peut connaître la carte, mais pas les forces cachées.

### Rendu sur iPhone
Le brouillard est dessiné comme un lavis de parchemin : les zones inconnues restent vierges, comme sur une vieille carte, avec les contours qui apparaissent au fil des explorations.

## Objectif et conditions de victoire (décidé : conquérir l'Inde entière)

### L'Inde
- On appelle « Inde » les lieux du sous-continent. Les lieux d'Asie centrale, de Perse, du Tibet et de Birmanie sont hors de l'objectif mais restent jouables (conquêtes, alliances, ressources).
- Chaque lieu aura un marqueur « Inde » ou « périphérie » dans les données.

### Points de domination
Chaque lieu de l'Inde rapporte des points selon son importance historique : **4** points (importance 1), **3** (importance 2), **2** (importance 3), **1** (importance 4). Les ponts rapportent 1 point.
- Un lieu d'un protectorat compte pour la moitié.
- Le score de domination est la part des points totaux que le joueur contrôle.

### Victoire
- **Maître de l'Inde (victoire totale) :** contrôler tous les lieux d'importance 1 et 2 de l'Inde et au moins 90 % des points.
- Il reste donc quelques lieux isolés à soumettre ou à laisser, sans bloquer la victoire.

### Limite de temps (proposé)
- Une partie dure **40 ans** (480 tours) à partir de l'année choisie dans l'époque. Cela reste dans l'esprit « jamais 500 ans », mais laisse le temps de conquérir une grande partie de l'Inde.
- À la fin, le résultat dépend du score de domination :
| Score | Rang |
|---|---|
| Au moins 90 % (sans les lieux d'importance 1 et 2) | Empereur |
| 50 à 90 % | Grande puissance |
| 25 à 50 % | Puissance régionale |
| Moins de 25 % | Royaume local |

### Défaite
- Perte de tous ses lieux, ou perte de tous les lieux d'importance 1 et 2 sans pouvoir en reprendre un en 12 tours.

### Difficulté selon le royaume
- L'objectif est le même pour tous, mais les royaumes sont de force très différente (Empire moghol, Portugal, Royaume du Népal...).
- Chaque royaume reçoit une note de difficulté (facile, moyenne, difficile) affichée au choix du camp.

## Interface iPhone (propositions)

Objectif : gérer un grand royaume (dizaines de lieux, plusieurs armées) sans ouvrir et fermer des fenêtres de lieu à l'infini.

### 1. Barre du bas (navigation fixe)
Carte · Royaume · Armées · Diplomatie · Fin de tour. Chaque onglet ouvre une **feuille** qui monte du bas sur la moitié de l'écran ; la carte reste visible au-dessus.

### 2. Centre « À traiter »
- Une pastille sur la barre du haut affiche le nombre d'alertes : pénurie de nourriture, révolte proche, construction terminée, force arrivée ou sans ordre, offre diplomatique, général libre.
- Un toucher saute au premier lieu concerné, un balayage passe au suivant : on traite les alertes l'une après l'autre sans fermer ni rouvrir.
- Un bouton « Tout ignorer ce tour » existe.

### 3. Feuille de lieu compacte
- Les emplacements s'affichent en **tuiles** (1 à 4) : un toucher construit ou améliore.
- Les informations clés tiennent en une ligne : population, culture, contentement, nourriture, technologie.
- On **balaie à gauche et à droite** pour passer au lieu suivant de la liste en cours (alertes, région, sélection), sans fermer la feuille.

### 4. Vue Royaume (tableau)
- Onglets : Lieux · Forces · Généraux · Commerce.
- Listes triables et filtrables : en pénurie, en révolte, constructions en cours, sans garnison, sans ordre, par région, par ressource.
- Chaque ligne a ses boutons rapides. On peut cocher plusieurs lignes pour agir en lot.

### 5. Sélection multiple sur la carte
- Un bouton « Sélection » active le mode : on touche plusieurs lieux ou forces, on trace un cercle ou un rectangle, ou on touche le nom d'une région pour tout sélectionner.
- Les sélections prédéfinies : « tous les lieux en pénurie », « toutes les forces sans ordre », « tous les lieux de cette ressource ».
- Une barre d'actions groupées apparaît :
  - Lieux : construire le même bâtiment, améliorer, affecter des garnisons, envoyer de la nourriture, fixer une priorité.
  - Forces : destination commune, fusionner, scinder, passer en garnison.

### 6. « Faire pareil ailleurs »
Après une construction, un bouton propose : « Appliquer à N lieux semblables » (même ressource, même importance), avec le coût total avant validation.

### 7. Gouverneurs (décidé)
Voir la section « Gouverneurs » plus bas. Chaque région a un interrupteur Manuel / Gouverneur et un réglage de budget en pourcentage.

### 8. Ordres de force
- Toucher une force, puis la destination : le chemin par route s'affiche avec la durée en tours.
- On peut enchaîner plusieurs étapes (points de passage).
- Plusieurs forces sélectionnées reçoivent la même destination.
- Une force prend une **mission** : marcher, assiéger, garnison, patrouille, escorte.

### 9. Fin de tour
- Un résumé en cartes empilées : batailles, sièges, constructions, famine, diplomatie, une carte par événement.
- Chaque carte a un bouton « Aller voir ».

### 10. Carte
- Zoom par pincement et déplacement à un doigt (déjà en place).
- Un toucher long sur une région affiche un résumé (propriétaire, points de domination, lieux en alerte).
- Un mini-plan permet de sauter à une région.
- Un filtre de calques : politique, nourriture, contentement, technologie, ressources, brouillard.

### 11. Écran Chantiers (décidé)
Un écran dédié aux constructions et améliorations en nombre.
- Il liste les bâtiments **par type et par niveau**, avec le nombre de lieux concernés. Exemple : « Exploitations niveau 2 : 14 lieux ».
- Chaque ligne affiche : le niveau suivant, le coût total pour tous, la durée, le gain par tour, et le nombre de lieux **bloqués** (or insuffisant, technologie trop basse, emplacement manquant).
- Le bouton « Tout améliorer » passe tous les bâtiments de la ligne au niveau suivant. Un curseur permet de n'améliorer que les N premiers, classés par gain divisé par le coût.
- Un filtre limite la liste à une région, une culture, un type de ressource ou une importance de lieu.
- Si l'or manque, l'écran propose d'améliorer jusqu'à épuisement du budget choisi.
- Une liste « En cours » montre les chantiers lancés, avec annulation possible.
- On peut y construire de la même façon dans les lieux libres : « Rizière dans les 6 lieux libres de la région ».

## Gouverneurs (décidé)

### Principe
- Un **gouverneur** administre une région, sur le modèle des généraux : figure historique rattachée à un royaume, sans limite d'époque, avec des attributs, de l'expérience et un recrutement payant.
- Il construit et améliore les bâtiments de sa région, sans que le joueur ouvre chaque lieu.
- Le joueur lui donne un **budget en pourcentage** du revenu en or de la région (de 0 à 100 %, par paliers de 10 %), et une **priorité**.

### Budget et priorités
- **Revenu de la région** = or produit par ses lieux, moins leur entretien.
- Chaque mois, le gouverneur dépense au plus son pourcentage du revenu. Ce qui n'est pas dépensé se reporte, dans une limite de 6 mois.
- **Priorités au choix :** nourriture, or, défense, technologie, ou « équilibré ».
- Il fait d'abord les travaux les plus rentables selon la priorité (gain divisé par le coût).
- Le joueur peut **verrouiller** des lieux : le gouverneur n'y touche pas (lieux clés, forteresses, villes à réserver).
- Le gouverneur n'engage pas d'armée, ne déclare pas la guerre et ne fait pas de diplomatie.

### Attributs (niveau de 1 à 10)
| Attribut | Effet |
|---|---|
| Administration | Or de la région +2 % par niveau |
| Bâtisseur | Coût de construction −2 % par niveau, travaux plus rapides |
| Ordre | Contentement de la région plus élevé, révoltes plus rares |

### Progression
- L'expérience vient des années passées en poste, des constructions terminées et d'une région en paix.
- Un point d'attribut à chaque niveau, un trait tous les 3 niveaux (par exemple Marchand, Bâtisseur de forts, Père de l'agriculture).
- Les figures historiques commencent à un niveau qui reflète leur renommée. Un gouverneur ne vieillit pas.

### Recrutement
- Un gouverneur d'un royaume est recruté contre de l'or. Un autre royaume peut l'engager comme mercenaire à ×2, comme pour les généraux.
- Un lieu sans gouverneur reste en gestion manuelle.
- Quand un royaume n'a plus de figure historique disponible, des gouverneurs fictifs de sa culture prennent le relais.

### Figures historiques (indicatif, à compléter)
Les dates sont données à titre d'information et n'ont aucun effet sur le jeu.

| Royaume | Gouverneurs |
|---|---|
| Portugal | Afonso de Albuquerque (1453-1515, aussi général), João de Castro (1500-1548) |
| Empire moghol | Raja Todar Mal (v.1500-1589), Abul Fazl (1551-1602), Mir Jumla (v.1591-1663) |
| Marathes | Nana Phadnavis (1742-1800) |
| Mysore | Purnaiya (1746-1812) |
| France | Dupleix (1697-1763, aussi général) |
| Grande-Bretagne (Compagnie des Indes) | Warren Hastings (1732-1818), Cornwallis (1738-1805), Thomas Munro (1761-1827), Mountstuart Elphinstone (1779-1859), Lord Dalhousie (1812-1860) |
| Autres royaumes | Gouverneurs fictifs de la culture du royaume |

## Recrutement (proposé)

### Où et quoi
On recrute dans un lieu, avec ses emplacements et sa population.

| Troupe | Condition dans le lieu |
|---|---|
| Infanterie | Un bâtiment urbain (niveau 1 ou plus) ou de défense |
| Cavalerie | Urbain de niveau 3 ou plus, ou une ressource « chevaux » exploitée dans le lieu |
| Artillerie | Bâtiment de défense de niveau 2 ou plus, et technologie du lieu au niveau 6 ou plus |
| Spécialité culturelle | Le bâtiment qui la rend possible : éléphants (élevage d'éléphants), moines-guerriers (monastère), Akalis (gurdwara), marins (port), guerriers de montagne (lieu tribal) |
| Navire | Port de niveau 2 ou plus |

### Coût et effectif
- Une unité compte environ 500 hommes (indicatif).
- Elle coûte de l'or **et** des hommes pris dans la **réserve** du lieu : environ 40 or pour l'infanterie, 80 pour la cavalerie, 120 pour l'artillerie, 100 pour une spécialité (à équilibrer, modifié par les avantages nationaux).
- La réserve d'un lieu est une part de sa population (environ 10 %). Elle se reconstitue avec la croissance. Un lieu sans réserve ne recrute plus.
- Le lieu fournit les hommes, pas le royaume : un petit lieu ne peut recruter qu'une unité ou deux.

### Délai et cadence
- Une unité arrive après 1 à 3 mois selon sa classe : infanterie 1 mois, cavalerie 2, artillerie et navires 3.
- Un lieu recrute au plus une unité par mois et par niveau du bâtiment concerné, divisé par 2 (indicatif).
- L'unité apparaît en garnison dans son lieu. On la rattache ensuite à une force ou on la laisse en garnison.

### Culture et technologie
- Une unité prend la **culture** et le **niveau de technologie** du lieu où elle est recrutée (décidé). Une armée peut donc mélanger des cultures, avec un effet sur le moral et la loyauté (voir loyauté des troupes locales).
- Une unité garde sa **ville d'origine** : les blessés y retournent comme vétérans (réserve mixte).

### Effet sur le lieu
- Recruter diminue la population et fait baisser le contentement. Dans un lieu de culture différente de celle du propriétaire, la baisse est plus forte.
- **Levée forcée** : une option qui double la réserve utilisable, mais fait chuter le contentement et la loyauté.
- En dessous d'un contentement de 40, le recrutement est limité.

### Renforts
- Une unité qui a perdu des hommes est reconstituée dans un lieu ami relié par route, pour de l'or et des hommes de la réserve (le coût est proportionnel aux hommes manquants).
- Elle regagne ses vétérans les plus vite si elle revient dans sa ville d'origine.

### Troupes d'Europe
- Un royaume européen peut recevoir des renforts d'Europe à un port de niveau 2 ou plus.
- Chaque convoi apporte quelques unités de culture européenne, contre de l'or, avec un délai de plusieurs mois.
- Le nombre disponible croît avec l'époque et le commerce du royaume (indicatif).

### Compagnies mercenaires
- Des **compagnies libres** (Rohillas, Rajputs, Arabes, Abyssins, Suisses, etc.) se louent dans les grandes villes qui servent de marché de mercenaires (lieux d'importance 1).
- Coût **×2** (comme les généraux mercenaires), sans prélever de population. Disponibles en 1 mois.
- Culture et technologie fixes selon la compagnie. Elles partent après 2 tours de solde impayée.

### Licencier
Une unité licenciée rend une partie de ses hommes à la réserve de son lieu d'origine et ne coûte plus d'entretien.

### Interface
- Recruter se fait depuis la feuille d'un lieu, ou en lot depuis l'écran Chantiers (« Infanterie dans les 5 lieux sélectionnés »).
- La feuille de lieu affiche la réserve disponible et le nombre d'unités recrutables.
- Les gouverneurs ne recrutent pas d'armées.

---

## Notes d'implémentation (version jouable)

Écarts et simplifications par rapport à la conception :

- Or des ressources : multiplicateurs ×2 / ×6 / ×16 par niveau (catégories 1 / 2 / 3).
- Époques 2 à 5 : propriétaires de départ calculés par propagation depuis des graines historiques (frontières approximatives). L'époque 1 démarre en 1536. En époque 5 la Russie ne possède que Tachkent.
- Généraux : ceux d'un royaume absent à l'époque choisie ne sont pas disponibles ; des figures fictives complètent.
- Choix de posture en bataille : une fenêtre s'ouvre à la fin du tour pour le joueur (option « Demander »).
- Nourriture : mise en commun entre voisins jusqu'à 3 routes. Les armées en territoire ami sont ravitaillées par les dépôts (inclus dans l'entretien).
- Coût administratif : au-delà de 12 lieux, un coût croissant (0,0125 × n²) limite les très grands empires.
- Marine : les navires se déplacent sur les routes maritimes ; l'embarquement de troupes terrestres n'est pas encore géré.
- Sprites : icônes et bannières provisoires dessinées en code (`js/icons.js`), faciles à remplacer.
- Karaikal, Mahé, Chandernagor, Yanam, Chinsurah, Madras, Calcutta, Bombay, etc. ont été ajoutés à la carte.
