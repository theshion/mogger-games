#!/bin/bash
# The whole city from its numbers to the files for the phones: OUT=folder/ PY=python-with-blender FONT=archivo.ttf MH=folder SAMPLES=192 ./all.sh [quick]
cd "$(dirname "$0")" || exit 1; set -e
node map.mjs > "$OUT/map.json"; node eyes.mjs > "$OUT/eyes.json"
python3 skins.py & python3 sky.py & "$PY" -W ignore city.py & wait
if [ "$1" = quick ]; then SAMPLES=8 "$PY" -W ignore bake.py golden | grep -v '^Fra'; else for t in golden dusk night; do "$PY" -W ignore bake.py $t | grep -v '^Fra'; done; fi
export TO="${TO:-../../../public/img/respawn/}"; "$PY" -W ignore light.py golden $([ "$1" = quick ] || echo dusk night)
"$PY" -W ignore runner.py bake; "$PY" -W ignore guns.py pack; "$PY" -W ignore guns.py still # the people (MH=folder of the figure) and the weapons
"$PY" -W ignore pack.py city skins sky people
"$PY" -W ignore pack.py seen # what can be seen from where: reads the packed shapes, so it comes after them
node squeeze.mjs "$OUT" "$TO"
