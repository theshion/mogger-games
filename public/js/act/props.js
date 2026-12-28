// Act Natural: everything somebody can turn into. One file for the server, the phones and the art tools.
// key | name | b box, c round | width height depth in metres (its front looks to +z) | colours | how it stands: f floor, s small (also on tables), w on a wall | where it belongs
const LIST = `
case|Flight case|b|1.2 .76 .6|black navy red|f|crew
case2|Tall flight case|b|.6 1.15 .6|black navy sage|f|crew
lamp|Studio lamp|c|.8 2.16 .8|black|f|crew
softbox|Softbox|c|.96 2.04 .96|black|f|crew
dirchair|Director's chair|b|.62 1 .55|black red navy sand|f|crew
fchair|Folding chair|b|.46 .85 .5|black teal red sage|f|crew
apple|Wooden box|b|.5 .3 .32|wood|f|crew
cabled|Cable drum|b|.5 .72 .72|orange black|f|crew
sandbag|Sandbag|b|.52 .2 .36|sage black|s|crew
ladder|Step ladder|b|.62 1.92 1.04|yellow steel|f|crew
cone|Traffic cone|c|.4 .72 .4|orange|f|crew
moncart|Monitor cart|b|.86 1.42 .64|black|f|crew
camera|Film camera|c|.9 1.7 .9|black|f|crew
cooler|Water cooler|b|.36 1.32 .36|white|f|crew
bin|Steel bin|c|.52 .78 .52|steel|f|crew
wheelie|Wheelie bin|b|.6 1.08 .72|green navy black|f|crew
box1|Cardboard box|b|.6 .45 .45|card|f|crew
box2|Big cardboard box|b|.82 .82 .82|card|f|crew
crate|Wooden crate|b|.9 .9 .9|wood|f|crew
barrel|Barrel|c|.66 .92 .66|wood|f|west ship props
oil|Steel drum|c|.6 .9 .6|navy red yellow green|f|crew
pallet|Stack of pallets|b|1.26 .58 1|wood|f|crew
exting|Fire extinguisher|c|.22 .62 .22|red|s|crew
mop|Mop and bucket|b|.4 1.2 .52|yellow|f|crew
plant|Potted plant|c|.74 1.18 .74|white terracotta black|f|crew
palm|Potted palm|c|.7 1.58 .7|terracotta black|f|crew
rail|Costume rail|b|1.44 1.64 .58|red navy sand|f|crew canteen
dummy|Dressed dummy|c|.5 1.68 .5|red teal cream violet|f|canteen props
trunk|Travel trunk|b|1.1 .64 .62|brown green navy|f|crew manor props
ftable|Folding table|b|1.5 .74 .7|white black|f|crew
tv|Old television|b|.62 .5 .46|wood orange white|s|props manor
radio|Old radio|b|.5 .34 .26|wood|s|props manor
lampf|Floor lamp|c|.46 1.62 .46|cream teal red|f|props manor
armchair|Armchair|b|.96 .9 .88|teal red mustard brown|f|props manor
sofa|Sofa|b|1.95 .85 .92|teal red mustard brown|f|props manor
suitcase|Suitcase|b|.64 .46 .22|brown red teal black|s|props street2
globe|Globe|c|.56 1.05 .56|wood|f|props manor
bust|Marble bust|c|.48 1.7 .48|white|f|props manor
vase|Vase|c|.38 .72 .38|teal white navy red|s|props manor
clockg|Grandfather clock|b|.56 2.15 .36|wood dark|f|props manor
typew|Typewriter|b|.46 .36 .38|black green|s|props
phone|Old telephone|b|.26 .17 .24|black red green|s|props
gramo|Gramophone|b|.6 1 .6|brass red|s|props manor
fan|Standing fan|c|.46 1.28 .46|steel teal|f|props
cage|Birdcage|c|.44 1.74 .44|brass black|f|props manor
sewing|Sewing machine|b|.95 1.05 .5|wood|f|props canteen
candel|Tall candelabra|c|.38 1.58 .38|brass black|f|props manor
mirror|Standing mirror|b|.66 1.75 .5|wood white brass|f|props canteen manor
wardrobe|Wardrobe|b|1.25 2.1 .6|wood white teal|f|props manor canteen
hay|Hay bale|b|1.08 .58 .8|straw|f|west
wheel|Wagon wheel|b|1.2 1.2 .3|wood|f|west props
cactus|Cactus|c|.74 1.94 .74|cactus|f|west
trough|Water trough|b|1.7 .55 .62|wood|f|west
rocker|Rocking chair|b|.58 1.04 .84|wood white|f|west
staple|Round table|c|1.05 .76 1.05|wood|f|west ship
schair|Saloon chair|b|.46 .92 .48|wood dark|f|west ship
bottle|Bottle|c|.1 .32 .1|green brown clear|s|west ship
lantern|Oil lamp|c|.2 .36 .2|black red|s|west ship temple
sack|Sack of grain|b|.56 .72 .42|sack|f|west shop ship
anvil|Anvil|c|.62 .92 .62|black|f|west work
bucket|Wooden bucket|c|.36 .36 .36|wood|s|west ship
milk|Milk churn|c|.38 .76 .38|steel|f|west shop
piano|Piano|b|1.5 1.22 .66|wood black|f|west manor props
saddle|Saddle|b|.6 1.14 1|brown|f|west props
wanted|Wanted poster|b|.5 .68 .04|paper|w|west
dice|Giant die|b|.82 .82 .82|white red black|f|giant
pawn|Giant pawn|c|.74 1.4 .74|cream black|f|giant
knight|Giant knight|c|.8 1.9 .8|cream black|f|giant
rook|Giant rook|c|.8 1.6 .8|cream black|f|giant
spool|Giant spool|c|.9 1.1 .9|red teal mustard violet|f|giant
book|Giant book|b|1.5 .4 1.05|red teal navy sage|f|giant
matchbox|Giant matchbox|b|1.5 .44 .85|red navy|f|giant
coins|Giant coins|c|.92 .68 .92|brass steel|f|giant
pencil|Giant pencil stub|b|2.1 .34 .34|yellow red teal|f|giant
eraser|Giant eraser|b|.95 .42 .48|pink navy|f|giant
thimble|Giant thimble|c|.74 .8 .74|steel brass|f|giant
battery|Giant battery|c|.56 1.5 .56|black red|f|giant
domino|Giant domino|b|.8 1.55 .26|black cream|f|giant
ink|Giant ink bottle|b|.9 .95 .9|navy violet|f|giant
tower1|Little skyscraper|b|.9 2.2 .9|white|f|tiny
tower2|Little office block|b|1.3 1.5 .9|white|f|tiny
flats|Little block of flats|b|1.1 1.25 .7|white sand rose|f|tiny
house|Little house|b|.8 .76 .72|cream rose sage|f|tiny
lbus|Little bus|b|.92 .42 .32|red green yellow|s|tiny
lwater|Little water tower|c|.7 1.45 .7|steel red|f|tiny
mast|Little radio tower|b|.56 2.3 .56|red|f|tiny
station|Little petrol station|b|1.35 .6 .95|red teal|f|tiny
train|Little train|b|1.4 .44 .34|steel teal|f|tiny
crane|Little crane|b|1.3 2.25 .5|yellow|f|tiny
rock|Moon rock|b|1.14 .8 .94|moon|f|moon
rock2|Moon boulder|b|1.54 1.24 1.38|moon|f|moon
tank|Oxygen tank|c|.44 1.3 .44|white orange teal|f|moon
dish|Satellite dish|c|1 1.4 1|white|f|moon camp
scicase|Supply case|b|1.08 .68 .74|white orange sage|f|moon
console|Control desk|b|1.2 1.16 .68|white|f|moon
suit|Space suit|b|.8 1.85 .55|white orange|f|moon
pod|Sleeping pod|b|1 2.14 .9|white|f|moon
mflag|Flag|b|.56 1.92 .3|orange teal|f|moon
solar|Solar panel|b|1.34 1.28 .76|white|f|moon
rover|Little rover|b|1.12 1.1 1.38|white|f|moon
idol|Stone idol|b|.8 1.54 .68|stone|f|temple
pot|Clay pot|c|.62 .82 .62|terracotta sand|f|temple west
fern|Fern|c|.8 .42 .8|leaf|f|temple
bigleaf|Banana plant|c|.9 1.5 .9|leaf|f|temple
chest|Treasure chest|b|1 .72 .62|wood|f|temple ship
stoneb|Stone block|b|.9 .9 .9|stone|f|temple
column|Broken column|c|.74 1.25 .74|stone|f|temple
torch|Standing torch|c|.36 1.65 .36|wood|f|temple
gold|Golden cat|b|.52 1.15 .62|gold|f|temple props
drumj|Drum|c|.56 .86 .56|red wood|f|temple props
stool|Bar stool|c|.42 .78 .42|red teal white|f|street1 show
dtable|Diner table|b|.92 .84 .72|white red|f|street1
juke|Jukebox|b|.86 1.5 .62|red|f|street1
arcA|Night Run machine|b|.7 1.82 .86|black|f|street1
arcB|Starfall machine|b|.7 1.82 .86|black|f|street1
pinball|Pinball machine|b|.72 1.74 1.34|orange|f|street1
gumball|Gumball machine|c|.42 1.28 .42|red teal|f|street1 street2
washer|Washing machine|b|.62 .9 .64|white|f|street2
basket|Laundry basket|b|.6 .42 .42|wicker white|s|street2
recbin|Record crates|b|.95 .95 .7|wood|f|street1
speaker|Speaker|b|.56 1.15 .5|black wood|f|street1 show
guitar|Guitar|b|.42 1.12 .4|red wood black|f|street1
news|Newspaper box|b|.5 1.1 .46|red navy yellow|f|street1 street2 gate
mail|Post box|b|.56 1.32 .5|navy red|f|street1 street2 gate
hydrant|Fire hydrant|c|.38 .8 .38|red yellow|f|street1 street2 gate
meter|Parking meter|c|.22 1.4 .22|steel|f|street1 street2
bench|Bench|b|1.65 .86 .62|green wood black|f|street1 street2 gate
phoneb|Phone box|b|.95 2.35 .95|red green|f|street1 street2
vend|Vending machine|b|.96 1.9 .82|navy|f|street1 street2 canteen gate
scooter|Scooter|b|.68 1.18 1.64|sage red cream|f|street1 street2
popcorn|Popcorn machine|b|.76 1.78 .64|red|f|street2
cseat|Cinema seat|b|.62 .98 .68|red violet|f|street2
rope|Rope post|c|.32 1 .32|brass|f|street2 show
luggage|Luggage cart|b|1.1 1.85 .64|brass|f|street2
tyre|Stack of tyres|c|.68 .72 .68|black|f|work camp street1
aboard|Pavement sign|b|.62 .96 .56|black red|f|street1 street2 canteen
strolley|Shopping trolley|b|.58 1.04 .98|red green navy|f|shop
cer|Cereal box|b|.3 .42 .11|red|s|shop
cer2|Box of oats|b|.3 .42 .11|green|s|shop
tins|Tower of tins|c|.66 1 .66|red|f|shop
melon|Melon|c|.34 .28 .34|green|s|shop
freezer|Chest freezer|b|1.65 .92 .8|white navy|f|shop
water|Pack of water|b|.42 .34 .28|navy|s|shop
fruit|Crate of oranges|b|.62 .36 .42|wood|s|shop
disp|Cardboard display|b|.62 1.55 .42|yellow|f|shop
bigbot|Giant bottle|c|.62 1.95 .62|navy red|f|shop
baskets|Stack of baskets|b|.5 .62 .36|red navy|f|shop
cannon|Cannon|b|.74 .9 1.5|black|f|ship
balls|Cannonballs|b|.76 .5 .76|black|f|ship
anchor|Anchor|b|1.1 1.55 .4|black|f|ship
ropec|Coil of rope|c|.78 .34 .78|rope|f|ship
shipw|Ship's wheel|b|1.06 1.5 .38|wood|f|ship props
fishc|Crate of fish|b|.8 .3 .5|sage navy|s|ship shop
lifer|Life ring|b|.72 .72 .12|red orange|w|ship
scam|Studio camera|b|.68 1.62 1.1|black|f|show
qdesk|Quiz desk|b|.85 1.12 .62|violet teal|f|show
trophy|Trophy|c|.36 .62 .36|gold|s|show props
prize|Gift box|b|.72 .74 .72|red teal violet|f|show
letter|Big letter N|b|.95 1.25 .3|red white|f|show props
fridge|Fridge|b|.76 1.76 .72|mint cream red|f|show canteen
stove|Cooker|b|.66 .93 .64|white mint|f|show canteen
mixer|Food mixer|b|.26 .38 .38|red mint cream|s|show
cake|Cake|c|.42 .4 .42|pink cream|s|show
cpot|Cooking pot|c|.42 .28 .42|red steel navy|s|show canteen
armour|Suit of armour|b|.78 1.94 .5|steel|f|manor props
paintA|Painting of fruit|b|1.05 .8 .06|brass|w|manor props
paintB|Landscape|b|1.05 .8 .06|brass|w|manor props
paintC|Portrait|b|1.05 .8 .06|brass|w|manor props
wclock|Wall clock|b|.5 .5 .08|black|w|manor canteen shop
books|Stack of books|b|.36 .38 .28|red|s|manor props
sidet|Side table|c|.52 .66 .52|wood dark|f|manor
umbr|Umbrella stand|c|.32 .9 .32|brass|f|manor
dchair|Dining chair|b|.5 1.12 .52|dark red teal|f|manor
cello|Cello|b|.48 1.26 .36|wood|f|manor props
paint|Paint bucket|c|.32 .36 .32|teal red yellow white|s|work
toolb|Toolbox|b|.56 .34 .28|red navy|s|work
wbench|Workbench|b|1.66 .94 .82|wood|f|work
sawh|Sawhorse|b|1.05 .8 .52|wood|f|work
barrow|Wheelbarrow|b|.7 .66 1.5|green red|f|work
gasb|Gas bottle|c|.34 1.35 .34|green red sage|f|work camp
gen|Generator|b|1.08 .82 .64|yellow red|f|work camp
timber|Stack of timber|b|2.3 .5 .62|wood|f|work
golf|Golf cart|b|1.22 1.84 2.22|white sage|f|gate camp
planter|Hedge in a box|b|1.3 1 .52|white wood|f|gate camp
bbq|Barbecue|c|.62 1.02 .62|black red|f|camp
picnic|Picnic table|b|1.7 .78 1.45|wood|f|camp gate
icebox|Cool box|b|.66 .44 .42|navy red|s|camp
parasol|Parasol|c|1.1 2.3 1.1|red teal cream|f|camp gate
barrier|Crash barrier|b|1.55 1.02 .5|red|f|gate work
mchair|Make-up chair|b|.62 1.18 .66|black red|f|canteen
iron|Ironing board|b|1.26 1.04 .36|teal|f|canteen
hatbox|Hat box|c|.42 .26 .42|violet teal cream|s|canteen
coffee|Coffee machine|b|.46 .52 .42|steel|s|canteen
`;
// The colours: red, green, blue as somebody sees them, 0 to 1
export const TINTS = { black: [0.17, 0.175, 0.19], white: [0.93, 0.93, 0.91], red: [0.76, 0.19, 0.17], navy: [0.17, 0.27, 0.47], sage: [0.45, 0.53, 0.41], sand: [0.80, 0.68, 0.50], teal: [0.13, 0.47, 0.49], orange: [0.93, 0.46, 0.14], yellow: [0.95, 0.74, 0.20], steel: [0.66, 0.68, 0.70], green: [0.18, 0.44, 0.28], card: [1, 1, 1], wood: [0.66, 0.47, 0.30], dark: [0.38, 0.25, 0.18], cream: [0.92, 0.85, 0.70], violet: [0.43, 0.29, 0.58], terracotta: [0.78, 0.45, 0.31], brown: [0.47, 0.30, 0.20], mustard: [0.82, 0.60, 0.20], straw: [0.95, 0.82, 0.52], cactus: [0.36, 0.52, 0.28], clear: [0.78, 0.86, 0.84], sack: [0.78, 0.66, 0.47], paper: [1, 1, 1], pink: [0.94, 0.60, 0.62], rose: [0.86, 0.62, 0.55], moon: [0.72, 0.72, 0.74], stone: [0.72, 0.69, 0.60], leaf: [1, 1, 1], gold: [0.96, 0.72, 0.28], brass: [0.82, 0.62, 0.30], wicker: [0.86, 0.68, 0.45], rope: [0.82, 0.70, 0.50], mint: [0.62, 0.84, 0.76] };
export const KINDS = LIST.trim().split('\n').map((l, i) => { const [k, name, s, size, c, how, where] = l.split('|'), [w, h, d] = size.split(' ').map(Number); return { i, k, name, round: s === 'c', w, h, d, r: s === 'c' ? w / 2 : 0, tints: c.split(' '), small: how === 's', wall: how === 'w', where: where.split(' ') }; });
export const BY = Object.fromEntries(KINDS.map((k) => [k.k, k]));
