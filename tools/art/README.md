# How the pictures are made

All art is drawn by these files. Only one thing comes from somewhere else: the bare body under the clothes in Hollow, Last Alive, No Respawn and Act Natural is the CC0 base figure of MakeHuman.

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

## Act Natural

The lot is written down once, as shapes, in `public/js/act/map.js`, and the things in `props.js`; the game walks on them, and `lot.py` and `props1.py`/`props2.py` draw the same shapes with all their small parts. The signs, posters and surfaces are painted from numbers as well (`skins.py`, `pictures.py`). `bake.py` works out the light of the lamps and of the sky apart, about an hour on four cores for a clean picture, and `light.py` adds them up. `FONTS` is a folder with the typefaces of the signs, all from [Google Fonts](https://fonts.google.com) under the SIL Open Font License: `archivo.ttf`, `bungee.ttf`, `limelight.ttf`, `monoton.ttf`, `pacifico.ttf`, `rye.ttf`, `special-elite.ttf`, `tilt-neon.ttf`, and `league.ttf` and `mono.ttf` for the cover.

```bash
cd tools/art/act
export OUT=../out/act PY=python MH=../mh FONTS=../fonts FONT=../fonts/archivo.ttf MESHOPT=node_modules/meshoptimizer
./all.sh                                              # lot, things, surfaces, people and light into public/img/act
for k in cover icon tile; do $PY poster.py $k ../out/act/poster 72; done   # the line-up, drawn by Cycles
node views.mjs ../out/act/poster                      # the two backgrounds, taken inside the game
$PY cover.py ../out/act/poster                        # glow, grain and the words, then into public/img
```

`far.mjs` draws the things that are far away: it takes the fine shapes of `near.bin` and leaves out corners with [meshoptimizer](https://github.com/zeux/meshoptimizer) (`npm i --no-save meshoptimizer`). `sheet.py`, `view.py` and `look.py` are only for looking at things, places and surfaces.

## Paint Job

The museum is written down once, as walls, doors and frames, in `public/js/gallery/map.js`; the game walks on them, and `hall.py` and `place.py` draw the same numbers with arches, panels, lamps and furniture. The people are made of soft shapes that melt into each other (`clay.py`, `folk.py`), all ten on the same sixteen bones, and move by poses that are worked out on the phone (`public/js/gallery/poses.js`). The forty paintings and the seven giants are drawn by `works1.mjs` and `works2.mjs` and then painted over with strokes, canvas and varnish (`finish.mjs`). Every one is made up here, many with a wink at a famous one. `hands.mjs` tries how hard each of them is to copy, so that 60 percent means about the same work everywhere.

```bash
cd tools/art/gallery
export OUT=$PWD/../out/gallery PY=python              # python with bpy, embreex, numpy and Pillow
SAMPLES=64 ./all.sh                                   # about half an hour on four cores, into public/img/gallery
mkdir -p $OUT/views; node views.mjs $OUT/views        # cover, tile, icon and backgrounds, taken inside the museum
$PY cover.py $OUT/views                               # colour, glow and the words, then into public/img
```

`sheet.mjs` puts all paintings on one page, to look at them. The letters are Lilita One and Onest, both under the SIL Open Font License.

## Quiet Hours

There is no map to draw: `public/js/quiet/tower.js` puts a new building together for every game, and `rooms.js` says what stands in each kind of room. The art is one set of surfaces (`look.py`, `skins.py`), signs and posters (`signs.py`), 141 kinds of things modelled in Blender (`home.py`, `house.py`, `made.py`, `hand.py`, listed in `what.py`) and fourteen people, four neighbours who are still themselves and ten who are not (`folk.py`), on the figure of [MakeHuman](http://www.makehumancommunity.org) (CC0). Light is not baked in: the phone works it out for each room (`public/js/quiet/light.js`).

```bash
cd tools/art/quiet
export OUT=$PWD/../out/quiet PY=python MH=../mh TO=../../../public/img/quiet   # python with bpy, numpy and Pillow
$PY skins.py && $PY signs.py                          # surfaces, signs, posters
for w in kabir meher arjun zoya zman zwoman watch aunty collector bandsman secretary plumber rider sheet; do $PY folk.py $w bake; done
$PY pack.py people && $PY pack.py things && node squeeze.mjs   # into public/img/quiet
node cover.mjs folder                                 # darkness and words for five pictures taken inside the game
```

`sheet.py`, `folk.py <who> still` and `look.py` are only for looking at things, people and surfaces. The letters are League Gothic and Onest, both under the SIL Open Font License.

## Ranks

The hall with the three plinths, the dice heads in gold, silver and bronze and the six dice of the levels are built and lit in Blender by `ranks/hall.py`. The bot writes names, places and profile pictures into the empty windows (`server/painter.js`).

```bash
cd tools/art/ranks
for k in hall poster card; do python hall.py $k ../out/ranks .5; done      # below .5 they come out smaller
for m in gold silver bronze; do python hall.py trophy ../out/ranks .5 $m; done
for n in 1 2 3 4 5 6; do python hall.py rank ../out/ranks .5 $n; done
python pack.py ../out/ranks                           # into public/img/ranks and server/art
python -I fonts.py ../fonts                           # Noto Sans into server/fonts, needs the unpacked @fontsource/noto-sans* packages
```

If a window in the hall moves, change its numbers in `server/painter.js` as well.

The clock in the Dead Air cover uses `public/fonts/seg.woff2` (DSEG7).

Needs Playwright with Chromium, numpy and Pillow. `out/grain.png` is any grey noise picture of 512 x 512.
