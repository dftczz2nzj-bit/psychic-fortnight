# Indes

Jeu de stratégie au tour par tour sur la colonisation de l'Inde, des premiers comptoirs portugais (1498) au Grand Jeu face à la Russie (début du XXe siècle). Application iOS native (SwiftUI).

## État actuel : la carte

- Des **villes et sites stratégiques** reliés par des **routes** (terrestres) et des **routes maritimes**.
- Le **territoire découle du contrôle des villes** : chaque case appartient à la ville dont elle est la plus proche, par rapport à son rayon d'influence. Une grande ville ou une forteresse « pèse » plus qu'un village.
- Chaque emplacement peut recevoir une construction :
  - **civil** : village → ville → grande ville (revenu élevé, peu d'influence) ;
  - **militaire** : fort → forteresse (grande influence et défense, mais entretien) ;
  - **commerce** : comptoir → port (bonus selon la spécialité locale : épices, coton, soie, chevaux, gemmes, salpêtre).
- Un site libre se **revendique** s'il est relié par une route à l'un de tes sites.
- Scénario de départ : vers 1536 (Portugal, Moghols, Gujarat, Bengale, Deccan, Vijayanagara). Le camp joué se change depuis le menu en haut.

## Lancer le projet

Il faut un Mac avec Xcode 15 ou plus.

```sh
brew install xcodegen
xcodegen generate
open Indes.xcodeproj
```

Puis choisir un simulateur iPhone et lancer (⌘R). Les tests se lancent avec ⌘U.

Pour publier sur l'App Store, il faudra un compte Apple Developer, un vrai identifiant d'app (à la place de `com.example.indes` dans `project.yml`) et une équipe de signature.

## Pistes pour la suite

- Armées, déplacements sur les routes et combats, sièges des forts.
- IA des autres puissances.
- Autres périodes : compagnies des Indes, Marathes, Mysore, Sikhs, Raj, Grand Jeu (Russie).
- Sites propres à chaque époque (fondation de villes comme Bombay, Madras, Calcutta).
- Autres constructions : missions, caravansérails, arsenaux, chantiers navals, entrepôts, marchés.
- Carte plus précise (vrais contours, fleuves, reliefs) et routes maritimes courbes.
