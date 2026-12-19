# Indes

Jeu de stratégie au tour par tour sur la colonisation de l'Inde, des premiers comptoirs portugais (1498) au Grand Jeu face à la Russie (début du XXe siècle). Jouable dans le navigateur, y compris sur iPhone (« Ajouter à l'écran d'accueil » dans Safari pour l'avoir en plein écran).

## État actuel : la carte

- **388 lieux** (villes, exploitations agricoles, plantations, mines, salines, pêcheries de perles, forêts), de l'Asie centrale à Ceylan et aux Maldives.
- **Routes terrestres** : réseau dense près des côtes, clairsemé dans l'intérieur ; **routes maritimes** entre ports.
- Le **territoire découle du contrôle des lieux** : chaque case de terre revient au lieu le plus proche par rapport à son rayon d'influence.
- Chaque lieu se construit :
  - **civil** : village → ville → grande ville (revenu élevé, peu d'influence) ;
  - **militaire** : fort → forteresse (grande influence et défense, mais entretien) ;
  - **commerce** : comptoir → port (bonus selon la spécialité locale) ;
  - **rural** : exploitation → grand domaine (selon le type : plantation, mine, saline…).
- Un lieu libre se **revendique** s'il est relié par une route à l'un de tes lieux.
- Scénario de départ : vers 1536 (18 puissances). La puissance jouée se change en haut de l'écran.
- Commandes : un doigt pour déplacer, deux doigts pour zoomer (molette sur ordinateur), toucher un lieu pour le sélectionner. Les lieux apparaissent selon le zoom.

## Structure

```
index.html, css/        interface
js/main.js              démarrage et gestes
js/game.js              règles : revenus, construction, revendication, tour
js/territory.js         calcul des territoires
js/renderer.js          dessin de la carte (côtes, relief, rivières, routes, lieux)
js/data/                données : contours, lieux et routes générés, puissances, bâtiments, relief
tools/cities.txt        liste des lieux (à modifier à la main)
tools/build_sites.py    génère js/data/sites.js (routes comprises) à partir de cities.txt
tools/build_land.mjs    génère js/data/land.js depuis Natural Earth
```

Pour ajouter ou déplacer un lieu : modifier `tools/cities.txt`, puis `python3 tools/build_sites.py`.

## Lancer en local

```sh
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Pistes pour la suite

- Armées, déplacements sur les routes (les distances sont déjà dans le graphe) et combats, sièges.
- IA des autres puissances.
- Autres périodes : compagnies des Indes, Marathes, Mysore, Sikhs, Raj, Grand Jeu (Russie).
- Lieux propres à chaque époque (fondation de Bombay, Madras, Calcutta…).
- Sauvegarde de la partie ; emballage en app pour l'App Store (Capacitor).

Contours de côtes : [Natural Earth](https://www.naturalearthdata.com/), domaine public.
