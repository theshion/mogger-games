#!/bin/bash
# The whole museum from its numbers to the files for the phones: OUT=folder PY=python-with-blender SAMPLES=64 ./all.sh
cd "$(dirname "$0")" || exit 1; set -e; export OUT="${OUT:-$PWD/../out/gallery}" PY="${PY:-python3}"; mkdir -p "$OUT"; run() { "$PY" -W ignore "$@" | grep -v '^Fra' || true; }
node data.mjs; node prints.mjs; node atlas.mjs                                         # the paintings, and what the rules need of them
node signs.mjs; "$PY" skins.py; "$PY" hall.py; run things.py; run place.py             # signs, surfaces, the building, what stands in it
run bake.py things air 1 0; run light.py                                               # the light, most of the time goes here
run folk.py; run pack.py people hall see air things; node squeeze.mjs                  # the people, and everything for the phones
