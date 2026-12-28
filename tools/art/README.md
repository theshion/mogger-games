# How the pictures are made

All art is drawn by these files. Only one thing comes from somewhere else: the bare body under the clothes in Hollow, Last Alive and No Respawn is the CC0 base figure of MakeHuman.

```bash
cd tools/art
npm i --no-save three @fontsource-variable/{anybody,big-shoulders,syne} @fontsource/{gasoek-one,jacquard-24,pirata-one,space-mono}
mkdir -p out img
node render.cjs                  # 3D models to out/
python3 proc.py                  # heat camera, riso ink, oil film, film grain
for b in home uno ludo snakes mafia day misc air airw; do python3 bg.py $b; done
for e in heads tokens items bgs; do python3 export.py $e; done
node covers.cjs && python3 export.py covers
node stickers.cjs                # the Uno cards for group chats
```

`public/img/bot.jpg`, the dice head, is a finished picture and is not drawn again by these commands.

## Hollow

The hotel, the people and everything one can touch in the small games are built and lit in Blender (`pip install bpy`, 5.2 or newer) by the files in `hollow/`. It takes about an hour and a half on four cores.

```bash
cd tools/art/hollow
mkdir -p ../mh ../out && cd ../mh
B=https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data
for f in 3dobjs/base.obj rigs/default.mhskel rigs/default_weights.mhw targets/macrodetails/caucasian-{male,female}-young.target; do curl -sO $B/$f; done
cd ../hollow
node map.mjs                                          # the plan of the hotel, from public/js/hollowmap.js
python hotel.py part 0,1,2,3,4,5,6,7 0,1,2,3,4,5,6,7 8 1 36 # the hotel from above, in 64 parts
for k in 0 1 2 3; do python guest.py sheet $k; done   # four outfits, walking in five directions, with real cloth
python foe.py sheet                                   # the Hollow
python scenes.py cover tile tall busts bodies role_guest role_lamp role_medium role_hollow role_ghost taken
python scenes.py g_candles g_salt g_piano g_radio g_glass g_clock g_gauge g_key g_rack g_box g_window g_garden g_lever g_wheel
python pack.py                                        # into public/img
```

`Q=.14 SIZE=.5` in front of a command makes a quick, rough picture. `Q=.3 NOISE=.05` is good enough for the pictures with haze and takes a third of the time. The map is the same file the game walks on: after a change there, draw the hotel again.

## Last Alive

The arenas are made of the shapes in `public/js/lastmap.js` and get their look in `public/js/lastworld.js`. Only the suit of the contestants and three surfaces are files. The cover pictures are taken inside the game.

```bash
cd tools/art/last
MH=../mh OUT=../out python contestant.py bake         # the suit, made for phones
SUIT=../out python pack.py                            # suit and surfaces into public/img/last
node photo.cjs ../out && python photo.py ../out       # cover, tile and background
npx esbuild three-parts.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile=three.js # the parts of three.js the game uses, needs npm i three
```

## No Respawn

The city is written down once, as shapes, in `public/js/respawn/map.js`; the game walks on them and the pictures are built from them. Blender (`pip install bpy embreex`) turns them into a mesh, leaves out what nobody can ever see, cuts the city into seventeen parts and works out the light for evening, dusk and night, which takes about an hour on four cores. The sky and the lamps are worked out apart and `light.py` adds them up: together the lamps would be hidden behind the noise of the sky. Parts that have not changed since the last time are not done again. `FONT` is the variable Archivo from [Google Fonts](https://fonts.google.com/specimen/Archivo) (`archivo.ttf`), which needs `pip install fonttools skia-pathops`.

```bash
cd tools/art/respawn
export OUT=../out/ PY=python FONT=archivo.ttf MH=../mh
./all.sh                                             # city, surfaces, skies, light, people and weapons into public/img/respawn
python letters.py ../out/letters.json "No Respawn"    # the title as outlines
LETTERS=../out/letters.json node photo.mjs ../out && python photo.py ../out   # cover, tile, icon and background
```

After a change in `map.js` build the city and its light again. `./all.sh quick` is enough for a first look (daylight only, a little grainy), and `python bake.py lamps 7 8` does two parts only.

The clock in the Dead Air cover uses `public/fonts/seg.woff2` (DSEG7).

Needs Playwright with Chromium, numpy and Pillow. `out/grain.png` is any grey noise picture of 512 x 512.
