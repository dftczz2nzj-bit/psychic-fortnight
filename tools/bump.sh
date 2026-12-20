#!/bin/sh
# Met à jour js/version.js (numéro = nombre de commits + 1, date) ; à lancer avant chaque commit.
N=$(( $(git rev-list --count HEAD) + 1 ))
echo "export const VERSION = 'v2.$N';" > js/version.js
echo "export const BUILD_DATE = '$(date -u '+%d/%m %H:%M')';" >> js/version.js
