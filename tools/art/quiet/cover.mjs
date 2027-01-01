// Darkness, colour and the words for the five pictures taken inside the game: node cover.mjs folder [name,name]. The folder holds cover.png, tile.png, icon.png, bg.png and wide.png
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright'), [DIR, ONE] = process.argv.slice(2), PUB = path.join(import.meta.dirname, '../../../public'), uri = (f, t) => `data:${t};base64,${fs.readFileSync(f).toString('base64')}`;
// size, file, kind and quality, filter, what lies over it, words
const DARK = 'linear-gradient(#0a0c0b8c,#0a0c0b40 30%,#0a0c0b73 62%,#0a0c0bf2)', ALL = {
  cover: [1280, 720, 'quiet.jpg', 'jpeg', 88, 'contrast(1.10) saturate(1.06)', 'radial-gradient(ellipse 74% 84% at 62% 54%,#0000 42%,#030504c9 104%),linear-gradient(90deg,#030504cc,#03050466 24%,#0000 44%)', '<h1>Quiet<br>Hours</h1><p>Sixty doors. One roof.<br>Nobody sleeps.</p>'],
  tile: [1040, 440, 'tile-quiet.jpg', 'jpeg', 88, 'contrast(1.10) saturate(1.06)', 'radial-gradient(ellipse 70% 90% at 70% 54%,#0000 42%,#030504b8 108%),linear-gradient(90deg,#030504c4,#0305045c 30%,#0000 52%)', ''],
  icon: [320, 320, 'quiet-t.jpg', 'jpeg', 90, 'contrast(1.08) saturate(1.08)', 'radial-gradient(circle at 50% 52%,#0000 46%,#030504b0 112%)', ''],
  bg: [780, 1560, 'bg-quiet.webp', 'webp', 74, 'brightness(.62) contrast(1.06) saturate(.92)', DARK, ''],
  wide: [1600, 900, 'bg-quiet-wide.webp', 'webp', 74, 'brightness(.58) contrast(1.06) saturate(.92)', `radial-gradient(ellipse 70% 80% at 50% 50%,#0000 30%,#0a0c0bb3 110%),${DARK}`, ''] };
const b = await chromium.launch();
for (const [n, [w, h, out, type, quality, filter, over, words]] of Object.entries(ALL)) {
  if ((ONE && !ONE.split(',').includes(n)) || !fs.existsSync(`${DIR}/${n}.png`)) continue; const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>@font-face{font-family:League;src:url(${uri(`${PUB}/fonts/league.woff2`, 'font/woff2')}) format("woff2");font-weight:400 900}@font-face{font-family:Onest;src:url(${uri(`${PUB}/fonts/onest.woff2`, 'font/woff2')}) format("woff2");font-weight:100 900}*{margin:0}body{background:#030504;overflow:hidden}img,i{position:absolute;inset:0;width:100%;height:100%}img{object-fit:cover;filter:${filter}}i{background:${over}}div{position:absolute;left:64px;top:60px;color:#f3eedd}h1{font:800 196px/.80 League;letter-spacing:-.018em;text-shadow:0 3px 4px #0008,0 0 60px #000a}p{margin-top:30px;font:600 25px/1.32 Onest;color:#dfe6d6;text-shadow:0 1px 3px #000c}</style><img src="${uri(`${DIR}/${n}.png`, 'image/png')}"><i></i><div>${words}</div>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); const c = await p.context().newCDPSession(p), r = await c.send('Page.captureScreenshot', { format: type, quality }); fs.writeFileSync(`${process.env.TO || `${PUB}/img`}/${out}`, Buffer.from(r.data, 'base64')); console.log(out, `${w}x${h}`, `${Math.round(r.data.length * 0.75 / 1024)} kB`); await p.close();
}
await b.close();
