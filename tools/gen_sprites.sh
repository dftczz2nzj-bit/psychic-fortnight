#!/usr/bin/env bash
# Génère des planches de sprites via l'API gratuite Pollinations (sans clé), puis les range dans assets/gen/.
set -u
OUT=assets/gen; mkdir -p "$OUT"
STYLE="vintage engraved map illustration, sepia ink linework, subtle watercolor wash, 17th century cartography, plain white background, no text, evenly spaced grid, sprite sheet"
declare -A SHEETS=(
  [villages]="12 small villages with tiled roofs and church steeples"
  [villes]="9 large walled cities with towers, domes and minarets"
  [nature]="24 trees (broadleaf, palm, pine) and 12 hatched hills and mountains"
)
for name in "${!SHEETS[@]}"; do
  for seed in 1 2; do
    prompt="${SHEETS[$name]}, $STYLE"
    enc=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$prompt")
    f="$OUT/${name}_${seed}.jpg"
    for try in 1 2 3; do
      code=$(curl -sS -L --max-time 150 -o "$f" -w '%{http_code}' "https://image.pollinations.ai/prompt/${enc}?width=1024&height=1024&seed=${seed}&nologo=true" || echo 000)
      echo "$name seed=$seed try=$try http=$code size=$(stat -c%s "$f" 2>/dev/null || echo 0)"
      if [ "$code" = 200 ] && [ "$(stat -c%s "$f")" -gt 20000 ]; then break; fi
      rm -f "$f"; sleep 15
    done
  done
done
ls -la "$OUT"
