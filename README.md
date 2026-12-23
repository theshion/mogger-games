# Mogger Games

Uno, Ludo and Snakes & Ladders as a Telegram Mini App. Live tables for everyone, with each player's name and profile picture.

![Mogger Games](public/img/home.jpg)

| Game | Players | Modes |
| --- | --- | --- |
| Uno | 2 to 8 | Classic, Stack, Chaos, Speed, Team 2v2 |
| Ludo | 2 to 4 | Classic, Quick, Hunter, Team 2v2 |
| Snakes & Ladders | 2 to 6 | Classic, Power-ups, Storm, Knockout |

- Quick match, private tables with a code and an invite link, or games against the computer
- House rules and seconds a turn, chosen by the host
- In groups: `/uno`, `/ludo`, `/snakes` post a table that stays up to date, `/top` shows the best players of the group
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

### In a group

`/play` opens a table with a code. People tap Join, send `/join`, or use the code in the app or in any other chat. `/invite` calls the people who played there before. Uno can be played with card stickers right in the chat, in the app, or both at the same table. Ludo and Snakes & Ladders open in the app. If several bots are in the group, pick commands from the `/` list or make this bot an admin, otherwise Telegram may not pass a bare `/play` on to it.

| Command | What it does |
| --- | --- |
| `./games.sh update` | Get the newest version and restart |
| `./games.sh logs` | Show what the bot is doing |
| `./games.sh restart` | Restart |
| `./games.sh stop` | Stop everything, results are kept |

Already have a web server on ports 80 and 443? Put `LOCAL_PORT=8080` and `DOMAIN=your.domain` in `.env` before the setup. Then only the app starts, on `127.0.0.1:8080`, and your web server has to pass your domain, WebSockets included, to it.

## Work on it

Needs Node 22.13 or newer. There is no build step.

```bash
npm install && DEV=1 npm start   # http://localhost:8080/?guest=Ana  (another name = another player)
npm test
```

`server/games/` holds the rules, one file a game. `server/rooms.js` runs the tables, `server/telegram.js` is the bot, `server/chat.js` is Uno in the group chat, `public/` is the app. The pictures are drawn by the pages in `tools/art/`. `DEV=1` lets anyone in without Telegram: never use it on a server.

Fonts: Onest, Unbounded, Bowlby One, Lilita One and Chango, all under the SIL Open Font License. Uno is a trademark of Mattel; this is a fan project and has nothing to do with them.
