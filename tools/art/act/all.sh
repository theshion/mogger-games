#!/bin/bash
# The whole lot from its numbers to the files for the phones: OUT=folder PY=python-with-blender MH=folder FONTS=folder FONT=archivo.ttf MESHOPT=folder SAMPLES=128 ./all.sh
cd "$(dirname "$0")" || exit 1; set -e; mkdir -p "$OUT"; run() { "$PY" -W ignore "$@" | grep -v '^Fra' || true; }
node data.mjs "$OUT"; node eyes.mjs > "$OUT/eyes.json"
"$PY" skins.py; run lot.py; run people.py suit bake; run people.py crew bake          # surfaces, shapes, people
run pack.py lot things skins people; node far.mjs                                      # for the phones, and how things look from far away
run bake.py lamps; run bake.py base; run bake.py lamps air; run bake.py base air        # the light: lamps and sky apart, light.py adds them up
run light.py; run pack.py air seen                                                     # what can be seen from where reads the packed shapes, so it comes last
node squeeze.mjs
