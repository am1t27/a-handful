#!/bin/sh
# dev only: draw plates side by side. spike.sh <name> <query> [size] [scale]
cd "$(dirname "$0")/.." && npx tsc --noEmit || exit 1
cd ../.. && node tools/shot.mjs "http://localhost:5183/spike.html?$2" --size "${3:-1440x900}" --scale "${4:-1}" --wait 100 --out "previews/wip/beaufort-$1"
