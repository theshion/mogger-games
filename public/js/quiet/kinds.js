// Quiet Hours: everything that stands around in the building. One file for the server, the phones and the art tools.
// key | width depth height in metres (its front looks to +z) | colours | what it is:
//   in2, un2, be3, to2: a place to hide for so many (inside, under, behind, under a long cloth) · dr2: so many drawers or shelves to search
//   r round · n nobody bumps into it · g eyes see past it · w1.4 hangs on a wall at that height · c hangs from the ceiling · s soft: people walk through it, eyes do not see past it
const LIST = `
sofa|1.95 .92 .85|teal red mustard brown|
armchair|.96 .88 .9|teal red mustard brown|
almirah|.96 .52 1.96|steel sage blue|in2
wardrobe|1.25 .6 2.1|wood dark|in3
bed|1.62 2.06 .98|wood dark|un2
charpai|.92 1.96 .5|wood dark|un1
bunk|.96 2.04 1.78|steel blue|un1
bedside|.5 .42 .56|wood dark white|dr1
dresser|1.1 .46 1.62|wood white|dr2
drawers|.9 .46 .96|wood white dark|dr2
tvunit|1.5 .46 1.2|wood dark|dr1
ctable|1.05 .6 .42|wood dark|
dining|1.5 .9 .76|wood dark|
dchair|.5 .52 1.12|wood dark|
plastic|.56 .56 .84|white red blue|
fridge|.76 .72 1.76|white red teal|dr1
counter|1.2 .62 .92|sage red cream|dr2
stovec|1.2 .62 1.12|sage red cream|dr1
sink|1.2 .62 1.16|sage red cream|dr1
uppers|1.2 .34 .62|sage red cream|n w1.5
gasb|.34 .34 .66|red|r
washer|.62 .64 .9|white|dr1
aircool|.66 .5 1.06|white teal|
fan|.46 .46 1.28|steel teal|r g
shoes|.9 .34 1|wood white|dr2
curtain|1.7 .3 2.5|red teal mustard violet|be3
frame|.62 .04 .46|wood dark|n w1.5
wclock|.36 .06 .36|white|n w1.95
books|.95 .32 1.9|wood dark|dr1
sewing|.95 .5 1.05|wood|dr1
iron|1.26 .36 1.04|teal red|g
plant|.74 .74 1.18|white terracotta black|r g
palm|.7 .7 1.58|terracotta black|r g
umbr|.34 .34 .86|navy black|r
suitcase|.64 .22 .46|brown red teal black|
trunk|1.1 .62 .64|brown green navy|dr1
tv|.62 .46 .5|wood orange white|
bucket|.36 .36 .36|blue red|r
mop|.4 .52 1.2|yellow|g
drum|.6 .6 .96|blue green|in1 r
tank|1.16 1.16 1.36|black blue|r
letters|1.5 .24 1.5|sage cream|w.55
desk|1.7 .72 1.1|wood dark|dr1
notice|1.3 .05 .9|wood|n w1.15
grill|1.06 .12 2.12|red teal blue sage|n
lift|1.5 .12 2.3|steel|n
bench|1.65 .62 .86|green wood black|
watercan|.36 .36 1.32|white|
car|1.64 3.72 1.48|white red silver navy|g
auto|1.34 2.66 1.76|green|in2 g
scooter|.68 1.64 1.18|sage red cream|g
tyre|.68 .68 .72|black|r
oil|.6 .6 .9|navy red yellow green|r
cone|.4 .4 .72|orange|r n g
barrier|1.4 .5 1|red|g
exting|.22 .22 .62|red|r n
box1|.6 .45 .45|card|
box2|.82 .82 .82|card|dr1
crate|.9 .9 .9|wood|dr1
pallet|1.26 1 .58|wood|
rack|1.5 .5 1.96|steel blue|dr2 g
meters|1.6 .22 1.15|steel|n w.7
gen|1 .62 .78|red yellow|
pump|1.3 .7 .95|blue green|
toolb|.54 .27 .34|red blue|dr1
ladder|.62 1.04 1.92|yellow steel|g
wheelie|.6 .72 1.08|green navy black|
sdesk|1.1 .78 .78|wood|g
board|3 .1 1.3|green|n w.95
tdesk|1.3 .66 .78|wood dark|dr2
locker|.96 .48 1.86|blue sage steel|in1 dr1
globe|.56 .56 1.05|wood|r g
study|1.05 .58 1.3|wood white|dr1
carrom|.82 .82 .74|wood|
mess|2.4 .74 .76|steel|g
bench2|2.3 .3 .45|steel|g
basin|1.9 .46 1.5|white|n w0
cubicle|1 1.5 2|sage blue|in1
rail|1.44 .58 1.64|red navy sand|g
throne|1.9 .86 1.55|red|
rtable|1.44 1.44 .78|white red|to2 r
buffet|2.5 .82 1.16|white red|to3
chairb|.5 .56 .98|white red|
stackc|.52 .9 1.7|white red|
arch|2.6 .5 2.6|red|n
speaker|.56 .5 1.15|black|
degh|.84 .84 .78|steel|r
gifts|1 .66 .8|red|dr1
mchair|.62 .66 1.18|red black teal|
station|1.24 .46 1.96|white black|dr1
hood|.5 .62 1.6|white red|g
wait3|1.66 .62 .8|steel|g
cbed|.92 2.02 .94|white|un1
screen|1.6 .3 1.8|sage white|be2
drip|.44 .44 1.86|steel|n g r
medic|.92 .42 1.86|white|dr2
trolley|.72 .46 .92|steel|dr1 g
valve|.7 .5 1.2|red|
timber|2 .6 .5|wood|
cement|1.2 .8 .86|sack|
bricks|1.2 .7 .8|brick|
wbench|1.66 .82 .94|wood|dr1
sawh|1.1 .5 .7|wood|g
paint|.5 .5 .5|white red|dr1
mixer|1.2 .9 1.4|yellow|
barrow|.7 1.4 .7|green|
scaff|2.4 1.06 2.02|yellow blue|g
sheets|2.8 .36 2.1|flower stripe check plain|s
acunit|.86 .4 .72|white|
dish|1 1 1.2|white|g
odesk|1.5 .76 1.16|wood white|dr2
cseat|.62 .62 1.1|black red|
files|.5 .62 1.36|steel sage|dr2
meet|3 1.16 .76|wood dark|
trophy|.3 .3 .5|gold|n
speakerh|.5 .5 .5|steel|n w2.25
tubel|1.24 .1 .1||n c
bulb|.16 .16 .5||n c
strip|1.24 .3 .1||n c
cfan|1.3 1.3 .42|brown white|n c r
redl|.2 .16 .26||n w2.2
sodium|.4 .24 .3||n c
fairy|3 .1 .4||n c
chand|1.1 1.1 1||n c r
exitl|.5 .06 .2||n w2.35
hook|.3 .06 .4|wood|n w1.35
fusebox|.72 .2 1|steel|n w.95
keypad|.16 .06 .24|steel|n w1.2
lever|.24 .2 .5|red|n w1.05
phonew|.24 .12 .3|red|n w1.3
switchb|.3 .04 .22|white|n w1.25
mat|.8 .5 .03|brown green|n
slipper|.3 .28 .09|blue red|n
pot|.36 .36 .34|steel|n r
steelg|.3 .3 .22|steel|n r
trash|.5 .5 .3|black|n
paperp|.6 .5 .05|white|n
bottleg|.1 .1 .3|green brown|n r
newsp|.4 .3 .12|white|n
pipes|3 .3 .4|red steel|n c
bulbs|.3 .3 .3||n
`;
export const TINTS = {
  black: [0.13, 0.13, 0.15], white: [0.90, 0.89, 0.86], cream: [0.90, 0.82, 0.64], silver: [0.66, 0.68, 0.71], steel: [0.62, 0.65, 0.68], red: [0.66, 0.13, 0.10], orange: [0.92, 0.45, 0.12], mustard: [0.80, 0.56, 0.16], yellow: [0.90, 0.68, 0.14],
  green: [0.16, 0.42, 0.25], sage: [0.45, 0.56, 0.44], teal: [0.12, 0.44, 0.46], blue: [0.17, 0.34, 0.58], navy: [0.14, 0.19, 0.34], violet: [0.42, 0.26, 0.52], brown: [0.40, 0.25, 0.16], wood: [0.74, 0.50, 0.32], dark: [0.40, 0.25, 0.18], gold: [0.90, 0.66, 0.22],
  card: [0.78, 0.60, 0.41], sack: [0.74, 0.70, 0.62], brick: [0.70, 0.36, 0.25], terracotta: [0.76, 0.39, 0.23], sand: [0.82, 0.70, 0.48], flower: [0.86, 0.60, 0.62], stripe: [0.55, 0.68, 0.82], check: [0.80, 0.72, 0.46], plain: [0.88, 0.87, 0.84],
};
export const KIND = {}, KINDS = [];
for (const l of LIST.trim().split('\n')) {
  const [k, s, t, f] = l.split('|'), [w, d, h] = s.split(' ').map(Number), o = { k, i: KINDS.length, w, d, h, tints: t ? t.split(' ') : [] };
  for (const q of f.split(' ')) { const n = Number(q.replace(/^[a-z]+/, '')) || 0, c = q.replace(/[\d.]+$/, ''); if ('in un be to'.split(' ').includes(c)) { o.hide = n; o.way = c; } else if (c === 'dr') o.dr = n; else if (c === 'w') o.wall = n || 0.001; else if (c === 'r') o.round = Math.min(w, d) / 2; else if (c === 'n') o.air = 1; else if (c === 'g') o.glass = 1; else if (c === 'c') { o.ceil = 1; o.air = 1; } else if (c === 's') o.soft = 1; }
  KIND[k] = o; KINDS.push(o);
}
// How people call a place to hide, and what lies in the drawers
export const PLACE = { almirah: 'steel cupboard', wardrobe: 'wardrobe', bed: 'bed', charpai: 'bed', bunk: 'bunk', curtain: 'curtain', drum: 'water drum', auto: 'auto rickshaw', locker: 'locker', cubicle: 'cubicle', rtable: 'table', buffet: 'table', cbed: 'bed', screen: 'screen' };
export const ITEMS = [null,
  { k: 'battery', name: 'Battery', does: 'Fills up your torch' }, { k: 'tea', name: 'Tea flask', does: 'Run without getting tired for a while' },
  { k: 'cracker', name: 'Crackers', does: 'Throw them. Noise makes them look the other way' }, { k: 'aid', name: 'First aid box', does: 'Gives you half of your life back' },
  { k: 'key', name: 'Key', does: 'Opens the numbered door' }, { k: 'fuse', name: 'Fuse', does: 'Belongs in the fuse box' }];
export const IT = Object.fromEntries(ITEMS.map((x, i) => [x?.k, i]).filter(([k]) => k));
