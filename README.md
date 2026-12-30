# Mogger Games

Blackout Run, Cutline, Hollow, Dead Air, Uno, Ludo, Snakes & Ladders and Mafia as a Telegram Mini App and right in the group chat. Live tables for everyone, with each player's name and profile picture.

![Mogger Games](public/img/home.jpg)

| Game | Players | Modes |
| --- | --- | --- |
| Dead Air | 2 to 12 | Full night, Short night, Long night, Haunted, No ghost |
| Uno | 2 to 8 | Classic, Stack, Chaos, Speed, Team 2v2 |
| Ludo | 2 to 12 | Classic, Quick, Hunter, Team 2v2 |
| Snakes & Ladders | 2 to 12 | Classic, Power-ups, Storm, Knockout |
| Mafia | 5 to 16 | Classic, Simple, Chaos, Speed, Secret |
| Hollow | 4 to 12 | Night shift, Short night, No power, Infected |
| Cutline | 1 to 30 | Full show, Short show, One life, Points |
| Blackout Run | 1 to 8 | Three nights, One dare, Hot pursuit |

- Quick match, private tables with a code and an invite link, or games against the computer
- House rules and seconds a turn, chosen by the host
- In groups: `/blackout`, `/cutline`, `/deadair`, `/uno`, `/ludo`, `/snakes`, `/mafia` post a table that stays up to date, `/top` shows the best players of the group
- Coins for finished games and a small store with things to take along to a Mafia table
- XP, levels, streaks, weekly and all-time ranks, last games
- Lost connection? Your seat waits, and after two missed turns the computer plays for you until you are back
- The server rolls the dice and deals the cards, so nobody can cheat from their phone. Games survive a restart

## Put it on a server

You need a VPS with Docker, and ports 80 and 443 free. Create a **new** bot with [@BotFather](https://t.me/BotFather) (`/newbot`), then:

```bash
git clone https://github.com/theshion/mogger-games && cd mogger-games
./games.sh setup
```

It asks for the bot token (hidden while you paste) and an address. No domain? Press Enter and it uses a free one made from your server's IP address, with HTTPS.

Then in @BotFather: `/mybots` > your bot > Bot Settings > Configure Mini App > Enable Mini App, and send the address the script printed. Also turn on Inline Mode there (Bot Settings > Inline Mode): Uno in the group chat needs it. Then send your bot `/start` once, it makes its own pack of card stickers, which takes a minute or two.

### Dead Air

A game for people who sit in a voice chat together. You run a secret radio station at night, and every phone shows something different, so you win by talking. Each round is a small game: shout orders to each other, find your twin, line up secret numbers, guess who the others think of, press in the same second. One of you is secretly a ghost who wants the signal to die. Find out who, and vote.

It can be played in the app, or right in the group chat with the buttons under the messages: roles, words and numbers open in a small window that only the person who tapped can see, so nobody has to start the bot first. If somebody at the table plays in the chat, everybody gets the rounds that work there. When a voice chat starts in a group that has played before, the bot suggests a game, at most once in 20 hours, and removes the message after a minute.

## Blackout Run

![Eight runners on the street in Blackout Run](public/img/blackout.jpg)

A live, third-person street chase for one to eight friends. Every night begins in the playground. Tap the bottle to give one member of the group the dare. The bottle rotates among connected human players before repeating. Solo players get the switch every night. Empty seats go to computer runners.

### Start a game

- Send `/blackout` in a Telegram group. Open the table link and share it before the host starts. Late arrivals can watch.
- In the Mini App choose **Blackout Run**, then **Quick match**, **With friends** or **Computer**. Use the table code for private games.
- On a development machine run `npm ci` on Node 22.13 or newer, then `DEV=1 HOST=127.0.0.1 npm start`. Open [one seat](http://127.0.0.1:8080/?guest=Pilot) and [another](http://127.0.0.1:8080/?guest=Orbit) in separate tabs. Keep guest mode on loopback.
- On an existing Docker VPS with the bot already set up, run the following in the repository. Keep the existing environment file and Docker volume.

```bash
git fetch origin
git switch feature/survival-show
git pull --ff-only origin feature/survival-show
sudo ./games.sh restart
```

For a fresh install, clone with `git clone --branch feature/survival-show https://github.com/theshion/mogger-games` and follow the setup instructions above.

| Telegram command | Format | Typical length |
| --- | --- | --- |
| `/blackout quick` | One dare | 45–55 seconds |
| `/blackout` | Three nights | About 2 minutes 20 seconds |
| `/blackout rush` | Hot pursuit, five nights with denser traffic and faster pursuit | About 4 minutes 20 seconds |

### Controls and scoring

Move with the stick or WASD / arrow keys. At the house, the chosen player approaches the marked box and taps **Cut power**. Others can run to a gold spark in the yard. Either successful task earns 8 points. Press E to spin or flip the switch on a keyboard. If the chosen player waits, the lights go out automatically in ten seconds without the switch bonus.

The chase runs forward automatically. Steer around vans and jump over striped barriers with Space. Use Shift to dash, hold Q to look back and move out of the red warning strip before a flash. A gold spark speeds you up and earns 5 points. Each metre counts for 1. Crossing the line earns 30 plus 6 for each runner behind you. A hit costs 4. Being caught costs 25 once per night and gives you a burst of speed to get away. The first finisher starts a five-second closing window. The highest total wins. Ties go to more escapes, then the better final night score, then finish position and seat order.

### Implementation and testing

`server/games/blackout.js` owns the draw, timers, pursuit, flashes, course generation, pickups, collisions and finish order. The browser sends two bounded axes and three action bits. Both sides use `public/js/blackout/street.js` for 60 Hz movement. The server sends approximately 15 snapshots a second. The client predicts its own motion and interpolates remote runners. Shared rooms handle invites, reconnects, computer substitution, XP, coins, ranks and SQLite saves. When everyone disconnects the room clock pauses. A hard crash can roll the game back to the last 15-second checkpoint.

The 3D view uses the local WebGL 2 renderer with instanced objects, baked street lighting, distance culling and adaptive pixel density. A Canvas overhead view keeps the same match interactive when WebGL 2 is unavailable. All assets are served by this app. Run `node --test test/blackout.test.js` for movement, invalid input, fair selection, hazards, scoring, bot matches, spectators, reconnect, process restart and leaving. Use `npm test` for the entire project.

### Credits and reference research

The creative reference was the short video supplied for this project. It shows a bottle in a playground, an outdoor switch, a blackout and a group sprint at night. Its original title and creator could not be verified. The video and its audio, avatars, usernames and captions are excluded from the game.

Related research included MemeBlock’s *Ding Dong Ditch With Friends* animation, [Trari’s description of its doorbell sequence](https://trari.com/en/story/memeblock-j2l-57247/), the *Knock Knock* and *Spin n RUN!* Roblox experience descriptions, and the [Telegram Mini Apps documentation](https://core.telegram.org/bots/webapps). These references helped distinguish the bottle draw, doorbell prank and chase. This game uses a new neighbourhood, rules and scoring.

| Files | Source |
| --- | --- |
| `public/js/blackout/scenery.js`, `world.js` | Original code-drawn playground, sand, bottle, chalk markings, swings, tower, trees, houses, breaker, lights, street, vans, barricades, finish, sky, fog, sparks and pursuit effects. |
| `public/js/blackout/client.js`, `overhead.js`, `public/css/blackout.css` | Original controls, line icons, labels, results board and Canvas fallback. Existing app buttons, haptics and synthesized effects come from `public/js/ui.js`. No recorded soundtrack. |
| `public/img/blackout.jpg`, `blackout-t.jpg`, `tile-blackout.jpg` | Original WebGL renders of the game’s street and runners, composed for the group post, resume card and game menu. |
| `public/js/show/cast.js` | The project’s original Cutline character meshes, clothing, bibs, contact shadows and animation. |
| Shared app resources | The existing grain texture, Onest, Big Shoulders and Space Mono fonts, Three.js 0.169.0 and Telegram bridge listed under Cutline art and software sources below. |

## Cutline

A live 3D survival show for one to 30 people. Empty places go to computer runners at the start. The room keeps the same 30 numbers throughout the show.

### Play

Use Node 22.13 or newer. WebGL 2 must be enabled in the browser or webview. For a local table, run the following from this branch.

```bash
npm ci
DEV=1 HOST=127.0.0.1 npm start
```

Open [the first seat](http://127.0.0.1:8080/?guest=Runner) and choose Cutline. Pick **Computer** to start alone or **With friends** for a private table. Open [another seat](http://127.0.0.1:8080/?guest=Runner2) and enter the code before the host starts. Keep guest access on loopback only.

With the bot running this version, send `/cutline` in a group. Use `/cutline quick`, `/cutline single` or `/cutline points` to pick a different format. Everyone opens the table link in the Mini App.

| Format | Schedule | Winner |
| --- | --- | --- |
| Full show | Six different draws from eight arenas, then Landfall. About 17 minutes. | Top surviving finalist |
| Short show | Two draws and Landfall. About four minutes. | Top surviving finalist |
| One life | Up to seven rounds. A single fault makes a permanent ghost. | Last survivor or top finalist |
| Points | Seven rounds with all 30 runners. | Highest total score |

Drag the left stick to move and drag the scene to look around. Tap Jump to clear a gap or beam. Face a nearby runner and tap Shove to knock them back. On a computer, use WASD or the arrows, mouse drag, Space and E.

Each round opens with a five-second flyover and a three-second countdown. Play lasts 130 seconds, or 65 in the short show. A seven-second board shows all numbers. The orange outline marks your runner. Light numbers on dark tiles are out, and blue marks the returning ghost.

Race for distance on tracks and earn a bonus for finishing a lap. In the other arenas, survival time, amber flares and arena objectives score points. A fault costs up to 12 points and resets you. In the two standard formats, three faults can eliminate you while more runners remain than qualifying places. On Landfall this starts in the last 26 seconds. At the board, survival and round score decide the cut. Once out, follow the pointer to blue flares. The ghost who collects the most, with at least one flare, returns for the next round in the full and short shows.

| Arena | Rule |
| --- | --- |
| Black sun | Freeze before the light turns red or shelter behind a barricade. |
| Thin air | Cross 32 pairs of panes. A lit pane holds. Jump across gaps left by falls. |
| Fault line | Keep moving over three collapsing decks. Panels recover after a delay. |
| High water | Chain jumps up 48 ledges ahead of the rising flood. |
| Heat sink | Pass the mark by contact before the ten-second pulse. |
| Dead centre | Time jumps over two counter-rotating arms as they accelerate. |
| Afterimage | Memorize four signs before the floor goes blank. Stand on the requested one. |
| Cold storage | Search the vault for a key before each lock. There are fewer keys than runners. |
| Landfall | Escape the red strike zones and move inward as the storm takes the roof apart. |

### How it runs

The room runs `server/games/cutline.js` at a fixed 60 simulation steps per second and sends roughly 15 snapshots per second. Both sides use `public/js/show/course.js` for geometry, movement and collision. The phone sends two direction axes and jump/shove bits. It predicts the local runner immediately and interpolates other runners with a short delay. The server controls the clock, movement limits, contact, damage, hazards, keys, scores, cuts and results. Glass answers stay in the room. Only observed pane states enter a snapshot.

`server/games/cutline-bots.js` steers computer runners with timed decisions, hesitation, following, route finding, recall mistakes and shoves. Disconnected seats use the same controller until they return. If everyone disconnects the room clock waits. Rooms use the existing SQLite save every 15 seconds and on graceful shutdown. A sudden process loss can roll back to the last save. The existing results system awards XP, coins and ranks.

Run `npm test` for the full suite or `node --test test/cutline.test.js` for the simulation, physics, arena, input, privacy, restart and reconnect checks. The link test connects 30 distinct guests and a spectator through the server. For device checks, play a short table in two webviews, try a jump while steering, disconnect and rejoin, then check the board, winner and rematch. Measure frame intervals during active play, separately from the server snapshot rate.

### Cutline art and software sources

| Files | Source |
| --- | --- |
| `public/js/show/cast.js` | Original procedural runners, clothing, boots, faces, hair, bib number atlas, contact shadows and articulated animation. |
| `public/js/show/stage.js`, `course.js` | Original arena layouts, structures, signage, stage machinery, skyline, sky shader, metal and glass surfaces, water, rain, dust, beacons, flares, glow, key and the Fork, Orbit, Twin and Peak signs. Geometry and small textures are generated locally. |
| `public/img/tile-cutline.jpg`, `cutline.jpg`, `cutline-t.jpg` | Original WebGL renders of the Cutline cast for the app tile, group post and thumbnail. |
| `public/js/show/client.js`, `public/css/cutline.css` | Original HUD, direction pointer, jump icon, stick, board and winner styling. Existing single-colour app controls and synthesized sound effects come from `public/js/ui.js`. The shared menu uses the existing `public/img/grain.webp` texture. No recorded soundtrack. |
| `public/fonts/onest.woff2`, `shoulders.woff2`, `mono.woff2`, `mono-bold.woff2` | Existing Onest, Big Shoulders and Space Mono fonts, SIL Open Font License. |
| `public/js/vendor/three.module.min.js` | [Three.js 0.169.0](https://www.npmjs.com/package/three/v/0.169.0), unmodified module build, MIT. See `public/js/vendor/three.LICENSE`. |
| `public/js/vendor/telegram-web-app.js` | Local copy of the [Telegram Mini App bridge](https://telegram.org/js/telegram-web-app.js) previously loaded by the shared shell. Scripts now load from this server only. Review this pinned copy when upgrading Telegram support. |

## Hollow

A night in an old hotel with 18 rooms, tunnels and long halls, in real time and only in the app: `/hollow` opens a table. Everybody walks around at once and does small jobs, but one guest (two from nine players on) is Hollow, with a ghost inside. It takes the others when nobody is looking, walks through mirrors, puts out the lights, locks doors and freezes the hotel. Whoever finds somebody on the floor reports it, then all talk and vote one person out. Whoever is taken goes on as a ghost: it flies through walls, finishes its work and knocks to warn the living. In Infected there are no votes, whoever is caught hunts too. After a taking the Hollow leaves black footprints for a few seconds. Computer players fill empty seats. The server knows where everybody stands and sends each phone only what its player can see, so a changed app does not help anybody.

### In a group

`/play` opens a table with a code. People tap Join, send `/join`, or use the code in the app or in any other chat. `/invite` calls the people who played there before. Uno can be played with card stickers right in the chat, in the app, or both at the same table. Mafia can be played in the group too: roles and night moves come in private, the talking and the vote happen in the group, so everybody has to start the bot once first. Ludo and Snakes & Ladders open in the app. If several bots are in the group, pick commands from the `/` list or make this bot an admin, otherwise Telegram may not pass a bare `/play` on to it.

| Command | What it does |
| --- | --- |
| `./games.sh update` | Get the newest version and restart |
| `./games.sh logs` | Show what the bot is doing |
| `./games.sh restart` | Restart |
| `./games.sh stop` | Stop everything, results are kept |

Already have a web server on ports 80 and 443? Put `LOCAL_PORT=8080` and `DOMAIN=your.domain` in `.env` before the setup. Then only the app starts, on `127.0.0.1:8080`, and your web server has to pass your domain, WebSockets included, to it.

## The owner

`./games.sh owner YOUR_ID` makes you the owner (send `/id` to the bot for the number). The owner can close any table: `/tables` in the private chat lists them all with buttons, `/close` works in every group, also with a game or a code, like `/close ludo`. Group admins can close and start the tables of their own group.

### Selling coins for Telegram Stars

Off unless you turn it on. Send `/id` to your bot, then add `OWNER_ID=your id` and `STARS=on` to `.env` and run `./games.sh restart`. The owner can give a payment back with `/refund`.

## Work on it

Needs Node 22.13 or newer. There is no build step.

```bash
npm install && DEV=1 npm start   # http://localhost:8080/?guest=Ana  (another name = another player)
npm test
```

`server/games/` holds the rules, one file a game. `server/rooms.js` runs the tables, `server/telegram.js` is the bot, `server/chat.js` is Uno in the group chat, `server/town.js` is Mafia there, `server/airchat.js` is Dead Air there, `server/store.js` is the store, `public/` is the app. The pictures are drawn by the files in `tools/art/`. `DEV=1` lets anyone in without Telegram: never use it on a server.

Fonts: Onest, Syne, Anybody, Gasoek One, Pirata One, Big Shoulders, Space Mono, Doto, Instrument Serif and DSEG7, all under the SIL Open Font License. The people in Hollow were made from the base figure of [MakeHuman](https://github.com/makehumancommunity/makehuman), which is in the public domain (CC0). Uno is a trademark of Mattel; this is a fan project and has nothing to do with them.
