# Mogger Games

A museum heist, hide and seek, a team shooter and more big 3D games, Paw Heist, Dead Air, Uno, Ludo, Snakes & Ladders and Mafia as a Telegram Mini App and right in the group chat. Live tables for everyone, with each player's name and profile picture.

![Mogger Games](public/img/home.jpg)

| Game | Players | Modes |
| --- | --- | --- |
| Paw Heist | 2 to 12 | Moon job, Ghost Ping, Quick grab, Gold rush |
| Dead Air | 2 to 12 | Easy (4–12), Full night, Short night, Long night, Haunted, No ghost |
| Uno | 2 to 8 | Classic, Stack, Chaos, Speed, Team 2v2 |
| Ludo | 2 to 12 | Classic, Quick, Hunter, Team 2v2 |
| Snakes & Ladders | 2 to 12 | Classic, Power-ups, Storm, Knockout |
| Mafia | 5 to 16 | Classic, Simple, Chaos, Speed, Secret |
| Hollow | 4 to 12 | Night shift, Short night, No power, Infected |
| Last Alive | 1 to 30 | Full show, Short show, One life, Points |
| No Respawn | 1 to 12 | Team elimination, Short match, Last one standing, Squads, Winner stays |
| Act Natural | 1 to 16 | Full shoot, Short take, Last one hidden, Lights out |
| Paint Job | 1 to 12 | The big job, Quick job, Quiet day |
| Cutline | 1 to 30 | Full show, Short show, One life, Points |
| WordSeek, in the chat | Everybody | 4, 5 or 6 letters, Word of the day |

- Quick match, private tables with a code and an invite link, or games against the computer
- House rules and seconds a turn, chosen by the host
- In groups: `/heist` and `/hide` (`/howto heist` and `/howto hide` explain them in Hinglish), `/respawn`, `/paw`, `/cutline`, `/deadair`, `/uno`, `/ludo`, `/snakes`, `/mafia` post a table that stays up to date, `/top` shows the leaderboard of the group and `/rank` the card of one person
- Coins for finished games and a small store with things to take along to a Mafia table
- A leaderboard that starts from zero every week, for each group, each game and everybody together, with trophies, coins and challenges. See [Ranks](#ranks)
- Lost connection? Your seat waits, and after two missed turns the computer plays for you until you are back
- On a computer everything works with the keyboard (arrows, Enter, Space, and the keys shown on the buttons) and with only a mouse. The big games take the whole screen there, because Telegram opens every app in a window with the shape of a phone; the button with the four corners goes back
- The server rolls the dice and deals the cards, so nobody can cheat from their phone. Games survive a restart

## Paw Heist

![Ghost Ping gameplay from scouting to landing](docs/Paw-Heist-Gameplay.jpg)

Send `/paw` in a group or pick Paw Heist → With friends in the Mini App. Share the table and start with 2–12 players. No microphone or typing is needed.

Pick a vault privately, see anonymous headcounts, then tap again to stay for a bonus or switch planets. Each cat gets the listed gems unless too many land there, in which case everyone there gets zero. Unclaimed vaults build up extra loot. Highest total wins.

In `/paw ghost`, arm Ghost Ping before choosing a vault to add a single fake contact to its scan. Each player can do this once per match. Only real landings count for scoring.

## Ranks

Every game with other people counts. A week ends on Sunday at 22:00 in India, then the winners get trophies and coins and everybody starts from zero again. There is a board for each group, one for each game, and one for everybody.

| What you do | XP |
| --- | --- |
| Finish a game | 5 |
| Each person who finishes behind you | 10 |
| Win | 20 |
| Finish ahead of the best placed person at the table | 20 extra |

A longer game pays more, up to three times as much after 20 minutes. Whoever leaves gets nothing. Games against the computer count only for the level, and so do more than five games a day between the same two people.

| Prizes of a week | 1st | 2nd | 3rd | 4th to 10th |
| --- | --- | --- | --- | --- |
| Everybody | 500 coins | 300 | 200 | 75 |
| Your group | 150 coins | 100 | 50 | |
| The best in a game | 100 coins | | | |

The first three of a board and the best of each game also get a trophy, which stays in their profile. A board needs at least three people. Whoever is in several groups gets the coins of one of them, the best one.

**In the app** the lobby shows who at the table is on the board, and after a game you see yourself climb. Tap anybody for their card: place, trophies, best games, and who finishes ahead when the two of you play. **Challenge** opens a table and calls them.

**In a group** `/top` posts the leaderboard as a picture, also for one game (`/top uno`). `/rank` shows your own card, or somebody else's when you answer one of their messages. Under every finished game stands how the board looks now. Two hours before the week ends the bot says how close it is, and then it posts the winners.

**In private** the bot writes when somebody pushes you out of a place among the first three (once a day at most), when you won something, and when somebody challenges you. One tap switches these messages off. In the profile everybody can also hide from the ranks.

The points, prizes and names of the levels are in `public/js/ranks.js`.

## Put it on a server

You need a VPS with Docker, and ports 80 and 443 free. Create a **new** bot with [@BotFather](https://t.me/BotFather) (`/newbot`), then:

```bash
git clone https://github.com/theshion/mogger-games && cd mogger-games
./games.sh setup
```

It asks for the bot token (hidden while you paste) and an address. No domain? Press Enter and it uses a free one made from your server's IP address, with HTTPS.

Then in @BotFather: `/mybots` > your bot > Bot Settings > Configure Mini App > Enable Mini App, and send the address the script printed. Also turn on Inline Mode there (Bot Settings > Inline Mode): Uno in the group chat needs it. Then send your bot `/start` once, it makes its own pack of card stickers, which takes a minute or two.

### Dead Air

For your first game, open **Dead Air → Practice karo** in the Mini App. Three untimed examples teach you where to tap, with hints and retries. You can do this on your own.

In a Telegram group, send `/howto` for the Hinglish guide or `/deadair` to open **Easy**. Friends tap **Join**. With fewer than four people, the host can use **Add computer** to fill seats. Tap **Start**, then **My role** and **Ready**. Easy works with 4–12 players and has one Ghost. You can play the entire game with text and taps.

**Crew** wins by catching the Ghost or keeping the radio signal above zero for three rounds. **Ghost** wins if the signal runs out. Keep your role secret.

1. **Pick a name.** Pick the friend you think most people will choose. If more than half match, the signal goes up. Nobody gets voted out here.
2. **Answer, then vote.** Read the question privately. The Ghost sees a missing word. In the group, tap **Show the question** and reply to the bot's message with a short answer. In the app, type in the answer box. Compare answers and tap the person you suspect, or **Skip**. A majority wins the vote, for example 3 of 4. Catch the Ghost and the game ends immediately. Picking a Crew member costs 15 signal.
3. **Give a hint if the Ghost is still free.** Crew members give a clue without saying the word, then tap the word. In the group, use **Show my word** and reply to the round message with the clue so app players see it too. The Ghost tries to guess from the four choices. A correct guess drains signal.

![Dead Air Easy on mobile, from the first question to catching the Ghost](docs/Dead-Air-Easy.jpg)

For the original Full night send `/deadair classic`. Short night, Long night, Haunted and No ghost are still available. The longer games include tasks such as coordinating a radio desk and comparing secret numbers. If a player joins from the chat, the table uses only rounds that work with Telegram buttons and replies.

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

A night in an old hotel with 18 rooms, tunnels and long halls, in real time and only in the app: `/hollow` opens a table. Everybody walks around at once and does small jobs, but one guest (two from nine players on) is Hollow, with a ghost inside. It takes the others when nobody is looking, walks through mirrors, puts out the lights, locks doors and freezes the hotel. Whoever finds somebody on the floor reports it, then all talk and vote one person out. In Infected there are no votes, whoever is caught hunts too. After a taking the Hollow leaves black footprints for a few seconds, and whoever is near hears a thud.

The Hollow can **wear a face**: for 20 seconds everybody takes it for the guest it picked, with the name too, and a taking in that time is blamed on the wrong one. Whoever sees the face change, when it is put on or when it ends, knows who it is. The server sends the phones of the guests only the borrowed face, so nothing gives it away. After that it takes 28 seconds until the next one.

Hollow can also be played with the phone **on its side**: it takes Telegram's whole screen then, and the meeting, the map and the small games are laid out for it.

Whoever is taken comes back as an **evil ghost** and now wins with the Hollow. It knows who they are, flies through walls and can talk on in the voice chat as if it were alive, because nobody is told that it is gone until the body is found. It can not take anybody, vote or repair, and it does not count as one of the Hollow. What it can do costs will, which comes back by itself: black footprints behind a guest, a monster that only one guest sees, pointing a guest out to the Hollow, blinking lights, slamming a door or making a piece of work jump about, and a false thud in any room. In a meeting it writes to everybody or only to the Hollow. The work it left undone falls away, but the bar shows that only when everybody knows that it is gone.

The guests can defend themselves: the Medium sees which footprints are false, the lamp bearer's light does not blink, and a salt circle, one of the jobs, keeps ghosts out of that room for 75 seconds. Whoever is voted out stays with the guests, is not told any roles, sees nobody and can only repair lights and valves now and then, so nobody gains from being voted out on purpose.

Computer players fill empty seats. The server knows where everybody stands and sends each phone only what its player can see, so a changed app does not help anybody.

## Last Alive

![Last Alive](public/img/last.jpg)

A survival show in real 3D for up to 30 contestants, only in the app: `/last` opens a table. Ten arenas in one show: run while the searchlight is white and freeze when it turns red, cross a bridge of panels that may break, keep moving on tiles that fall, climb a silo while black water rises, pass on a mark before it goes off, jump over sweeping arms, remember signs, carry a key out of a dark maze with guards, pull a rope over a chasm on the beat, and be the last one on a roof that breaks apart in a storm. After each round some are out. They run on as ghosts, and the best of them come back to life.

One person is enough to start: computer players fill the show up to 12, 20 or 30 contestants. A full show takes about 15 minutes, a short one about 9. The phone moves its own player at once and the server checks every step. The picture gets simpler by itself on slow phones.

## No Respawn

![No Respawn](public/img/respawn.jpg)

A shooter with one life a round, in a meme park or in an old desert city, only in the app: `/respawn` opens a table. Whoever is out stays out until the next round, and the last team standing wins it. The first to five rounds wins the match, about 10 minutes; a short match goes to three. Between the rounds everybody picks a weapon, a tool and one of a few cards that change how they play for the rest of the match. A sand storm closes in on every fight, so nobody can hide for long. And a big sky lantern lowers a supply crate into the city: whoever reaches it first has 50 extra health, a full magazine and the tool back. When everybody fights alone or in squads there are two of them, in Winner stays none.

There are two maps, and the host chooses in the lobby. The meme park is the one to start with: 192 by 192 metres under a neon sky, with nine places in which everything is far too big. A pigeon in sneakers, a glass of chai with biscuits as stairs, a maze of phones, a pressure cooker with a moustache, a lake of golgappa, a hill with two slippers as ramps, a buffalo with headphones, samosa pyramids and a living room for giants. All of them are our own figures. The park is 2.2 MB to download, and its art is made with `MAP=park` in `tools/art/respawn`.

The old city is 352 by 352 metres and has eighteen places to fight in. In the middle lies the old town: a stepwell five storeys deep, a haveli, a bazaar, a walled garden, a dye yard, a cistern under the square and the rooftops. Around it are a fort, a railway station, a cotton mill, an old cinema, a fair with a giant wheel, a truck stop, a palace in a lake, the steps down to its water, an observatory, a caravan yard and the brick kilns. Eight weapons, seven tools and twenty cards are free for everybody from the start. In the two modes for the whole city, everybody alone or teams of three, the light goes from evening to night while the storm closes.

| | Phone | Computer |
| --- | --- | --- |
| Walk, look | Left thumb, right thumb | W A S D or the arrows, mouse |
| Fire | By itself when an opponent is in the cross, or the button | Left button |
| Scope | Button, on the weapon that has one | Right button |
| Jump, slide | Buttons | Space, Shift |
| Tool, reload | Buttons | E, R |
| Map, score, settings | Buttons at the top | M, Tab, O |
| How fast the view turns | In the settings | − and + while you play, or in the settings |

Only a mouse is enough too: the right button runs, the wheel jumps and slides. A click borrows the mouse and Esc gives it back. Where Telegram does not lend it, moving it aims just the same. The view turns only while the mouse moves, never by itself. Somebody whose health is gone lies down first and can be picked up by a teammate within a minute. Computer players leave people on the ground alone, only the two best levels shoot again after 15 seconds. The storm takes 2 health a second at first and up to 6 later, so whoever runs back in when it comes gets out alive.

In the lobby everybody picks a team, and the host can move people, shuffle them or put all of them together. The two teams can be of any size, three friends against six computer players for example, and nobody has to be a computer player at all. Free places go to computer players, and the host says how good they are, all of them or each one: Easy, Normal, Hard or Unbeatable. The best ones react in a tenth of a second, hear steps and shots, aim at the head and run for cover to reload, but they never look through walls. Against a copy of a very good human being, with a fifth of a second to react and hardly a shot astray, they win about nine rounds in ten. `server/sides.js` keeps the teams, `GRADES` in `server/games/respawnbots.js` says what each level can do.

How it runs: every phone moves its own player at once with the same rules as the server (`public/js/respawn/play.js`), and the server checks each step, each shot and each tool: speed, walls, ammunition, and where the target was at the moment of the shot. It takes 20 steps a second. The light of the city was worked out before by Blender and lies in pictures, so the phone only has to draw it. The city comes in seventeen parts: first the ones around the next place, the rest while people already play. What is near is drawn with all its small things and with fine light, what is far away gets simpler. On slow phones the picture gets simpler by itself. Every sound is worked out on the phone as well, and the places have their own: a tune at the fair, engines at the station, looms, water, fires, crickets at night. The first round waits until everybody has the city on the screen, 45 seconds at most.

## Act Natural

![Act Natural](public/img/act.jpg)

Hide and seek on a film lot at night, for up to 16, only in the app: `/hide` opens a table. Hiders wear a green screen suit and turn into any thing they point at, from a bottle to a golf cart. The night crew looks for them with a torch and an air gun. Whatever a shot hits flies away, and if it was somebody, that person is caught and helps to seek from then on. Every second in hiding pays, a big thing pays more than a small one, and it pays best with the crew right beside you. Every 30 seconds, more often with few players, everybody in hiding whistles by itself and the crew hears from where. Places close one after the other, so nobody sits in one corner for ever. After a round everybody sees the three best hiding places, and at the end the winner stands on the stage of the TV studio.

The lot is 220 by 220 metres and has sixteen places: a western street, a giant's desk, a tiny city, a moon base, a jungle temple, a diner, a cinema, a supermarket, a harbour, a prop house, a TV studio, an old manor, a workshop, the main gate, a canteen and a trailer park. There are 193 kinds of things. About 2,800 of them stand around, in every round in a different way, so learning the lot by heart does not help.

| | Phone | Computer |
| --- | --- | --- |
| Walk, look | Left thumb, right thumb | W A S D or the arrows, mouse |
| Become a thing, shoot | Tap it, or the big button | Left button |
| Stand still | Let go, it lines up with the wall by itself | The same |
| Turn as a thing | Buttons | Q and R, or the wheel |
| Trick or tool | Button | E |
| Whistle for extra points | Button | F |
| Back to the green suit | Button | X |
| Jump, crouch | Buttons | Space, Shift |
| Map, score, settings | Buttons at the top | M, Tab, O |

The phone can be held upright or on its side. Only a mouse is enough too: the right button walks. The view turns only while the mouse moves, and − and + change how fast.

Hiders bring one trick along: a copy of themselves, a swap with another thing, darkness, a whistle from somewhere else, a dash or the jacket of the crew. The crew brings a tool: a boom mic, a megaphone, a wind machine, motion lights, a full drum or a head count. Full shoot has three rounds, about 16 minutes. Short take has two short rounds, Last one hidden is one long round, and in Lights out the halls are dark. One in three seeks. The game draws who hides and who seeks at the start of every round, whoever has sought the least comes first, and a strip of film stops at "You are a hider" or "You are a seeker". The host can switch that off in the lobby, and then people pick their sides themselves. Computer players take the free places: Easy, Normal, Hard or Unbeatable, all of them or each one. With twelve players and hiders of the level Normal, an Easy crew leaves a little more than half of them, a Normal one a quarter, a Hard one about one in seven, and an Unbeatable one next to nobody. Computer players only go by what they can see and hear, and they shoot at a lot of real things as well.

How it runs: every phone moves its own player at once with the same rules as the server (`public/js/act/play.js`), and the server checks each step, each disguise and each shot: speed, walls, room to stand, distance and a free line of sight. A seeker's phone gets a hidden player as just another thing, and only from near by, so there is nothing to find in what it receives. The light was worked out before by Blender and lies in pictures. The lot comes in seventeen parts, the places around you first. Far away things are drawn simpler, and on slow phones the picture gets simpler by itself. All sounds are worked out on the phone.

## Paint Job

![Paint Job](public/img/gallery.jpg)

A museum on a busy day, for up to 12, only in the app: `/heist` opens a table. One team are thieves, the other is security, and a hundred visitors who mean no harm walk about between them. A thief looks and moves like any visitor. While nobody is watching, a thief takes a photo of a painting, paints a fake by hand, cuts the real one out of its frame, hangs the fake in its place, rolls the real one up and runs it to the van outside, which security cannot even see. Security has to find them in the crowd, by what they do and not by how they look, and carries them off to the cell. Grab an innocent visitor and the whole hall panics.

| | Phone | Computer |
| --- | --- | --- |
| Walk, look | Left thumb, right thumb | W A S D or the arrows, mouse |
| Do what the sign says | The big button | E or the left button |
| When several things are near | Tap the sign | The wheel, or R for the second one |
| Run, sneak, jump | Buttons | Shift, Z, Space |
| Pockets | Tap a pocket | 1, 2, 3 |
| Paint | The big button with a blank canvas in your hand | Q |
| Drop something, throw the painting | The big button, hold it to throw | F, hold it to throw |
| Give something to a friend | Tap the sign | C |
| Knock security over | Button | T |
| Security: grab, let go | The big button, Let go | F or the left button, X |
| Gestures, show the others a place | Buttons | G, B |
| Microphone on and off | Tap it | V |
| Plan of the museum, settings | Buttons at the top | M, O |

The phone can be held upright or on its side. Only a mouse is enough too: the right button walks. The view turns only while the mouse moves, and − and + change how fast.

**Thieves** need a camera, a paint box, a blank canvas, a craft knife and tape, all of them somewhere in 46 drawers, desks and lockers. The fake is painted with one finger or the mouse, next to the photo, and the number on the screen says how much it looks like the real one. An empty frame rings the alarm after 14 seconds, and then security sees the painting glow through the walls for a while, so the fake goes up first. 60 percent is enough, a closed stall in the restroom is the calmest place for it. An arrow and one line at the top always say what comes next. Visitors who see somebody cut or roll call security, and so do running and jumping close to a guard. **Security** wins by locking up every thief or by holding out until the time is over, and has a few strikes: every innocent visitor costs one, and with the last one they are fired. Guards can take a closer look at a painting. A fake that they find has to be painted again and costs 15 seconds. **In the cell** a sliding picture opens the vent, which leads to seven other places, and a friend with a keycard, taken from a guard's pocket, can open the gate.

The big job takes 8 minutes. Quick job takes 5, and every thief brings two tools along. On a Quiet day only 45 visitors come. The game draws who is what, people of a table can also choose their sides, and the host can set the number of guards, paintings and minutes and how much a fake has to match. Computer players take the free places on both sides: Easy, Normal, Hard or Unbeatable. They only go by what they can see and hear. Whoever is close by can hear you talk, the other side too, but the microphone is off until you turn it on.

How it runs: every phone moves its own player at once with the same rules as the server (`public/js/gallery/play.js`), and the server checks each step, each cut and each brush stroke: speed, walls, distance, time and a free line. A phone of security is never told who in the crowd is a thief, where the van stands or how good a fake is. All it receives is a crowd in which everybody looks alike. The museum has two floors and 23 rooms, drawn and lit before with Blender, 40 paintings that can be stolen, and downloads about 3 MB. On slow phones the picture gets simpler by itself. All sounds are worked out on the phone.

## Quiet Hours

![Quiet Hours](public/img/quiet.jpg)

A zombie night in a housing society, for 1 to 12, only in the app: `/zombie` opens a table. After eleven the neighbours of Shanti Heights are no longer themselves. Everybody starts in the basement parking and climbs through 60 numbered doors to the roof, where a helicopter lands. Five rooms make a floor, every floor ends at a staircase where nothing can happen, and the building is put together anew for every game: 35 kinds of rooms, among them corridors, flats, a banquet hall, classrooms, a flooded basement, a clinic, offices, the roof garden and a scaffold outside.

| | Phone | Computer |
| --- | --- | --- |
| Walk, look | Left thumb, right thumb | W A S D or the arrows, mouse |
| Do what the sign says: search, hide, help, turn a wheel | The big button | E or the left button |
| Run, crouch, jump | Buttons | Shift, C, Space |
| Torch | Button | F |
| Battery, tea, cracker, first aid | Tap it | 1, 2, 3, 4 |
| Quick words, show the others a place | Buttons | T, B |
| Microphone on and off | Tap it | V |
| Settings | Button at the top | O |

The phone can be held upright or on its side. Only a mouse is enough too: the right button walks. The view turns only while the mouse moves, and − and + change how fast.

**Doors** open by themselves when somebody comes close. Some want something first: a key or fuses from the drawers, a code that is painted on the walls, a valve that stops the water, or a lever at one end of the room while the others run through at the other end. One line at the top says what comes next. **The neighbours** can be heard before they can be seen, and each of them has a rule of their own. The watchman goes by what he sees and hears, the delivery rider races through every open door, so hide or stand close to a wall when an order comes in, the aunty hardly sees anything but hears every step, and the sheets from the laundry only move while nobody looks. The group chat of the society tells who is on the way. **Hide** in cupboards, under beds and tables and behind curtains, but not for too long: after 14 seconds comes a cough. Running can be heard through the doors, crouching cannot, and a cracker makes all of them look the other way. **The torch** runs on a battery and fills up at the stairs. Whoever is **down** can be picked up for 45 seconds. Whoever is out watches the others and wakes up at the next staircase. When nobody is left, everybody starts again at the last staircase, twice in a night.

The climb takes about 15 minutes. Short climb has 30 doors. In Last one human one of you turns behind the third door and hunts the others, and everybody who is caught turns too. Endless has no roof, and the group has a record to beat. The host can switch on One life or No help and choose how awake the neighbours are. Computer players take the free places: Easy, Normal, Hard or Unbeatable. Whoever is close by can hear you talk, the neighbours too, but the microphone is off until you turn it on.

How it runs: the building comes out of one number (`public/js/quiet/tower.js`), so the phones and the server build the same one without sending it. Every phone moves its own player at once with the same rules as the server (`public/js/quiet/play.js`), and the server checks each step, each door and each thing that is taken: speed, walls and distance. The light of the lamps is worked out on the phone for every room, by helpers in the background while you walk towards it, and the torches throw real shadows. On slow phones the picture gets simpler by itself. All sounds and the music are worked out on the phone.

### In a group

`/play` opens a table with a code. People tap Join, send `/join`, or use the code in the app or in any other chat. `/invite` calls the people who played there before. Uno can be played with card stickers right in the chat, in the app, or both at the same table. Mafia can be played in the group too: roles and night moves come in private, the talking and the vote happen in the group, so everybody has to start the bot once first. Paw Heist, Ludo, Snakes & Ladders and the 3D games open in the app. If several bots are in the group, pick commands from the `/` list or make this bot an admin, otherwise Telegram may not pass a bare `/play` on to it.

| Command | What it does |
| --- | --- |
| `./games.sh update` | Get the newest version and restart |
| `./games.sh logs` | Show what the bot is doing |
| `./games.sh restart` | Restart |
| `./games.sh stop` | Stop everything, results are kept |

Already have a web server on ports 80 and 443? Put `LOCAL_PORT=8080` and `DOMAIN=your.domain` in `.env` before the setup. Then only the app starts, on `127.0.0.1:8080`, and your web server has to pass your domain, WebSockets included, to it.

## WordSeek

The word game of the group chat is [WordSeek](https://github.com/binamralamsal/WordSeek) by Binamra Lamsal, MIT License (`wordseek/LICENSE`). Its whole program is in the folder `wordseek`, copied at commit `ac14f51`, and plays through this bot: `/new`, `/new4`, `/new6`, `/end`, `/leaderboard`, `/score`, `/daily` in the private chat, `/seekauth` and the topic settings for admins. `/wordseek` shows its help, `/howto word` explains it in Hinglish.

`./games.sh update` builds it and starts it with its own Postgres and Redis, three small containers called `mogger-games-word…` that are not open to the outside. Points stay over updates. Telegram gives the messages of a bot to one program only, so `server/seek.js` stands in between: it hands WordSeek the commands, the one-word messages of four to six letters and the buttons that are for it, and passes its answers on. The bot has to be an admin in the group to read the guesses. If WordSeek does not start, all other games run without it. Its log: `./games.sh logs word`.

Changed in `wordseek`: no links to the channels, donations and contacts of the other bot; `/help` is called `/wordseek`; the word of the day takes its meaning from the list in the repo if there is no `GEMINI_API_KEYS` in `.env`; `Dockerfile` and `.dockerignore` are new.

## The owner

`./games.sh owner YOUR_ID` makes you the owner (send `/id` to the bot for the number). The owner can close any table: `/tables` in the private chat lists them all with buttons, `/close` works in every group, also with a game or a code, like `/close ludo`. Group admins can close and start the tables of their own group.

`./games.sh boost ID` gives an account a head start in No Respawn. The owner has it without that, until you name somebody or turn it off. It rests at first: that account plays like everybody else and only sees where the others are. **Boost in No Respawn** under Profile switches it on, and so does the switch under the small map; the choice is saved with the account, for the phone and the computer. Then fourteen things are on: a stronger weapon that never runs empty, shots that find whoever is close to the crosshair and go off by themselves, everybody visible through walls and on the map, a warning when somebody aims at them, quiet shots, almost no damage, getting up alone, faster legs, no harm from the storm, endless tools, every weapon in the middle of a round and all cards. Only that account sees them, and it can switch each one off under Settings, Boost, all but seeing where everybody is.

The same account has a switch in the round, **Normal**, **Boost** and **Auto** (on a computer Z for the boost and X for Auto). On Auto an Unbeatable computer player plays for them. It knows where everybody is, but it has the weapon, the health and the speed of everybody else, also when the boost was on. Normal and Boost give the controls back at once, and the choice stays from round to round.

Several IDs go one after another with spaces between them, `./games.sh boost off` takes it away again. After every start the script says for whom it is on. The IDs stay in `.env` on your server. The numbers are in `ACE` in `public/js/respawn/play.js`, the player for Auto is `AUTO` in `server/games/respawnbots.js`.

### Selling coins for Telegram Stars

Off unless you turn it on. Send `/id` to your bot, then add `OWNER_ID=your id` and `STARS=on` to `.env` and run `./games.sh restart`. The owner can give a payment back with `/refund`.

## Work on it

Needs Node 22.13 or newer. There is no build step.

```bash
npm install && DEV=1 npm start   # http://localhost:8080/?guest=Ana  (another name = another player)
npm test
```

`server/games/` holds the rules, one file a game. `server/rooms.js` runs the tables, `server/telegram.js` is the bot, `server/chat.js` is Uno in the group chat, `server/town.js` is Mafia there, `server/airchat.js` is Dead Air there, `server/store.js` is the store, `public/` is the app. `server/rank.js` keeps the ranks, `server/podium.js` shows them in Telegram, and `server/painter.js` draws the pictures for that in a process of its own, so no game waits for them. The pictures are drawn by the files in `tools/art/`. `DEV=1` lets anyone in without Telegram: never use it on a server.

Fonts: Onest, Syne, Anybody, Gasoek One, Pirata One, Big Shoulders, Space Mono, Doto, Instrument Serif, Archivo, League Gothic, Covered By Your Grace, Lilita One and DSEG7, all under the SIL Open Font License. The names in the bot's pictures also use Noto Sans in fifteen scripts, under the same license; see `server/fonts/LICENSE.txt`. The pictures are drawn with [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas), under the MIT License. The people in Hollow were made from the base figure of [MakeHuman](https://github.com/makehumancommunity/makehuman), which is in the public domain (CC0), and so were the contestant of Last Alive, the players of No Respawn and Act Natural and the people of Quiet Hours. Its 3D is drawn with [three.js](https://threejs.org), under the MIT License; see `public/js/three.LICENSE.txt`. Uno is a trademark of Mattel; this is a fan project and has nothing to do with them.
