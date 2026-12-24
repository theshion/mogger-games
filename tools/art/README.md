# How the pictures are made

All art is drawn by these files, nothing is taken from anywhere else.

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

The clock in the Dead Air cover uses `public/fonts/seg.woff2` (DSEG7).

Needs Playwright with Chromium, numpy and Pillow. `out/grain.png` is any grey noise picture of 512 x 512.
