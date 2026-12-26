#!/bin/sh
# Images d'origine et copies de sauvegarde : elles vivent dans la branche « sources », pas dans main.
#   sh tools/sources.sh prendre   -> les recopie dans assets/v2/ (ignorées par git sur main)
#   sh tools/sources.sh ranger    -> envoie dans la branche les fichiers ajoutés ou modifiés ici (n'efface jamais rien)
set -e
D="assets/v2/decor_src assets/v2/buildings_src assets/v2/units_src assets/v2/portraits_src assets/v2/resources_src assets/v2/retouche assets/v2/_orig_bords assets/v2/_orig_avant_fond assets/v2/_supprimes"
cd "$(git rev-parse --show-toplevel)"
if [ "$1" = prendre ]; then git fetch -q origin sources; git archive FETCH_HEAD assets | tar x; echo "sources en place"; exit; fi
if [ "$1" != ranger ]; then echo "usage : sources.sh prendre|ranger"; exit 1; fi
GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/index-sources"; export GIT_INDEX_FILE; rm -f "$GIT_INDEX_FILE"; P=""
if git fetch -q origin sources 2>/dev/null; then P="$(git rev-parse FETCH_HEAD)"; git read-tree "$P"; else git read-tree --empty; fi
for d in $D; do [ -d "$d" ] && git ls-files -z -o -c --exclude='.DS_Store' -- "$d" >/dev/null && git add -f --ignore-removal "$d"; done
T="$(git write-tree)"; rm -f "$GIT_INDEX_FILE"
if [ -n "$P" ] && [ "$T" = "$(git rev-parse "$P^{tree}")" ]; then echo "rien de nouveau"; exit; fi
C="$(git commit-tree "$T" ${P:+-p "$P"} -m "Images d’origine et copies de sauvegarde")"; git push -q origin "$C:refs/heads/sources"; echo "rangé : $C"
