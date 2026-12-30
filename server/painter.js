// Draws the pictures of the ranks for the chat. Runs as a process of its own, see poster.js.
//   board: { kind: 'board', title, sub, right: [big, small], rows: [{ place, name, key, face, xp, was, coins }] }   the first three stand in the hall
//   card:  { kind: 'card', name, key, face, medal, place, where: [text, board], level, line, stats: [[number, text]], duel: { won, lost, by }, trophies: { place: how many }, games: [{ game, text }] }
// face is a file with somebody's picture, or nothing. A line with a name in it comes as [text, name, text]. Nothing is worked out here.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LADDER, METAL, nth, title } from '../public/js/ranks.js';

const at = (p) => fileURLToPath(new URL(p, import.meta.url)), W = 1080, H = 1350;
const INK = '#efece6', DIM = '#a3a19c', LINE = '#ffffff1c', UP = '#4fd88c', DOWN = '#ff7b74', RING = [INK, '#e9b04a', '#c6ced8', '#cd7d47'], HUES = ['#c2281d', '#0c6b52', '#2343c4', '#a86a00', '#5b2a9d', '#2c6470', '#8f1f4f']; // as in the app
const SHINE = [[INK, INK, INK, INK], ['#fff0bd', '#eeb042', '#94591a', '#f8cf72'], ['#ffffff', '#bfc7d1', '#6b747f', '#e8edf3'], ['#ffdcbc', '#d0793f', '#743a18', '#f0a878']];
// The windows in the two pictures: left, top, width, height.
const HALL = [[391.7, 349.5, 296.7, 322.5], [67.7, 413, 270.8, 282.3], [741.6, 453.2, 270.8, 282.3]], SLAB = [111.1, 190.6, 444.7, 444.7];

// ------------------------------------------------------------ names
const cover = JSON.parse(fs.readFileSync(at('./fonts/cover.json'), 'utf8')), known = new Set([32]);
for (const list of Object.values(cover)) for (let i = 0; i < list.length; i += 2) for (let c = 0; c <= list[i + 1]; c++) known.add(list[i] + c);
const boxed = (n) => (n >= 0x1f150 && n < 0x1f16a ? n - 0x1f150 : n >= 0x1f170 && n < 0x1f18a ? n - 0x1f170 : -1); // white letters in black circles and squares
// People decorate their names. The pictures show the letters: no emoji, no frames of signs, and nothing that would only be an empty box.
export function plain(name, none = 'Player') {
  const s = [...String(name).normalize('NFKC')].map((c) => { const n = c.codePointAt(0), b = boxed(n); return b >= 0 ? String.fromCharCode(65 + b) : known.has(n) ? c : /\s/.test(c) ? ' ' : ''; }).join('');
  const out = s.replace(/([\u0300-\u036f]{2})[\u0300-\u036f]+/g, '$1').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}.!?)]+$/gu, '').replace(/\s+/g, ' ').trim();
  return /[\p{L}\p{N}]/u.test(out) ? out : none;
}
const words = (s, none) => (Array.isArray(s) ? [s[0], s[1] && plain(s[1]), s[2]].filter(Boolean).join(' ') : plain(s, none)), GROUP = 'This group';

// ------------------------------------------------------------ tools
let C, seg; const kept = new Map();
async function open() {
  if (C) return;
  const lib = await import('@napi-rs/canvas'), font = (file, name) => { if (!lib.GlobalFonts.registerFromPath(at(file), name)) throw new Error(`no font ${file}`); };
  for (const [file, name] of [['onest', 'Onest'], ['syne', 'Syne'], ['shoulders', 'Shoulders'], ['mono', 'Mono'], ['mono-bold', 'MonoBold']]) font(`../public/fonts/${file}.woff2`, name);
  for (const name in cover) if (name !== 'onest') font(`./fonts/${name}.woff2`, `n-${name}`);
  seg = new Intl.Segmenter(); C = lib;
}
const rest = Object.keys(cover).filter((n) => n !== 'onest').map((n) => `n-${n}`).join(','), ONEST = `Onest,${rest}`, SYNE = `Syne,${ONEST}`, BIG = 'Shoulders', MONO = `Mono,${ONEST}`, BOLD = `MonoBold,${ONEST}`;
const still = async (file) => { if (!kept.has(file)) kept.set(file, await C.loadImage(fs.readFileSync(at(file)))); return kept.get(file); };

// One line. Too long for max: smaller down to min, then it ends with three dots. Returns how wide it is.
function say(x, s, px, py, size, family, { weight = 400, color = INK, align = 'left', max = 0, min = size } = {}) {
  const set = () => { x.font = `${weight} ${size}px ${family}`; x.fontVariantNumeric = 'lining-nums'; }, wide = (t) => x.measureText(t).width; set();
  if (max && wide(s) > max) {
    while (size > min && wide(s) > max) { size -= 1; set(); }
    if (wide(s) > max) { const g = [...seg.segment(s)].map((e) => e.segment); while (g.length > 1 && wide(`${g.join('').trimEnd()}…`) > max) g.pop(); s = `${g.join('').trimEnd()}…`; }
  }
  x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py);
  return wide(s);
}
function box(x, l, t, w, h, r, fill = '#0d0d0fb8', line = LINE) { x.beginPath(); x.roundRect(l, t, w, h, r); x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = 2; x.stroke(); } }
function metal(x, m, l, t, h) { const g = x.createLinearGradient(l, t, l + h * .17, t + h); SHINE[m].forEach((c, i) => g.addColorStop([0, .42, .68, 1][i], c)); return g; }
const shade = (x, on) => { x.shadowColor = on ? '#000000c8' : '#0000'; x.shadowBlur = on ? 22 : 0; x.shadowOffsetY = on ? 5 : 0; };
// Somebody's picture, or the first letter of their name on the colour they have in the app.
async function face(x, p, l, t, w, h = w, round = false) {
  x.save(); x.beginPath(); if (round) x.arc(l + w / 2, t + h / 2, w / 2, 0, 7); else x.rect(l, t, w, h); x.clip();
  let im = null; if (p.face) try { im = await C.loadImage(fs.readFileSync(p.face)); } catch { /* then the letter */ }
  if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, l + (w - im.width * k) / 2, t + (h - im.height * k) / 2, im.width * k, im.height * k); } else {
    let n = 0; for (const c of p.key || '') n = (n * 31 + c.charCodeAt(0)) >>> 0;
    x.fillStyle = HUES[n % HUES.length]; x.fillRect(l, t, w, h);
    say(x, [...plain(p.name)][0].toUpperCase(), l + w / 2, t + h / 2 + w * .165, Math.round(w * .46), ONEST, { weight: 700, color: '#fff', align: 'center' });
  }
  x.restore();
}
function arrow(x, l, t, up, size = 24) { // the same arrow as in the app
  const k = size / 24, y = (v) => t + (up ? v : 24 - v) * k; x.save(); x.strokeStyle = up ? UP : DOWN; x.lineWidth = 3 * k; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.moveTo(l + 12 * k, y(19.5)); x.lineTo(l + 12 * k, y(5)); x.moveTo(l + 6 * k, y(11)); x.lineTo(l + 12 * k, y(5)); x.lineTo(l + 18 * k, y(11)); x.stroke(); x.restore();
}
function window(x, [l, t, w, h], number, size, m) { // the shade at the bottom of a picture and the big number on it
  const g = x.createLinearGradient(0, t + h * .5, 0, t + h); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000000a8'); x.fillStyle = g; x.fillRect(l, t, w, h);
  if (number) { shade(x, true); x.font = `900 ${size}px ${BIG}`; x.textAlign = 'left'; x.fillStyle = metal(x, m, l, t + h - size * .8, size * .8); x.fillText(String(number), l + 12, t + h - 12); shade(x, false); }
}

// ------------------------------------------------------------ a board
async function board(x, d) {
  x.drawImage(await still('./art/poster.jpg'), 0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, 210); g.addColorStop(0, '#000000b0'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, W, 210);
  const right = Math.max(say(x, d.right[0], 1024, 86, 28, BOLD, { align: 'right' }), say(x, d.right[1], 1024, 126, 25, MONO, { align: 'right', color: DIM }));
  say(x, words(d.title, GROUP), 56, 92, 52, SYNE, { weight: 800, max: 968 - right - 40, min: 36 });
  say(x, plain(d.sub, GROUP), 57, 136, 27, MONO, { color: DIM, max: 400, min: 22 });
  for (const i of [1, 2, 0]) {
    const u = d.rows[i], spot = HALL[i], [l, t, w, h] = spot, mid = l + w / 2, under = t + h + (i ? 46 : 50);
    if (!u) { say(x, 'Free', mid, t + h / 2 + 9, 27, MONO, { color: '#7d7b76', align: 'center' }); say(x, `${nth(i + 1)} place`, mid, under, 28, ONEST, { weight: 600, color: DIM, align: 'center' }); continue; }
    await face(x, u, l, t, w, h); window(x, spot, i + 1, i ? 150 : 188, i + 1);
    say(x, plain(u.name), mid, under, i ? 31 : 35, ONEST, { weight: 650, align: 'center', max: w + 6, min: 25 });
    const xp = `${u.xp} XP`; if (!u.coins) { say(x, xp, mid, under + 36, 25, MONO, { color: '#bcb9b2', align: 'center' }); continue; }
    x.font = `400 25px ${MONO}`; const a = x.measureText(xp).width; x.font = `400 25px ${BOLD}`; const b = x.measureText(String(u.coins)).width, from = mid - (a + 24 + 30 + 6 + b) / 2; // XP, coin and number, in the middle together
    say(x, xp, from, under + 36, 25, MONO, { color: '#bcb9b2' }); x.drawImage(await still('../public/img/item-coin.webp'), from + a + 22, under + 12, 30, 32); say(x, String(u.coins), from + a + 60, under + 36, 25, BOLD);
  }
  const more = d.rows.slice(3), step = 64, top = 868; if (!more.length) return;
  box(x, 36, top, W - 72, more.length * step + 14, 26, '#0c0c0ee0');
  for (const [i, u] of more.entries()) {
    const y = top + 7 + i * step, line = y + step / 2 + 10; if (i) { x.fillStyle = '#ffffff14'; x.fillRect(150, y, W - 72 - 142, 2); }
    say(x, String(u.place), 88, line + 1, 30, SYNE, { weight: 800, align: 'center', color: '#c9c6bf' });
    await face(x, u, 132, y + 9, 46, 46, true);
    const wide = say(x, `${u.xp} XP`, 1014, line, 27, MONO, { align: 'right' });
    let edge = 1014 - wide - 24; const by = u.was === undefined ? 0 : u.was - u.place;
    if (u.was === 0) edge -= say(x, 'New', edge, line, 23, MONO, { align: 'right', color: DIM }) + 24;
    else if (by) { const n = say(x, String(Math.abs(by)), edge, line, 25, BOLD, { align: 'right', color: by > 0 ? UP : DOWN }); arrow(x, edge - n - 29, line - 21, by > 0); edge -= n + 53; }
    say(x, plain(u.name), 200, line, 30, ONEST, { weight: 600, max: edge - 200, min: 26 });
  }
}

// ------------------------------------------------------------ a person
async function card(x, d) {
  x.drawImage(await still('./art/card.jpg'), 0, 0, W, H);
  const [l, t, w, h] = SLAB, R = 604, wide = 984 - R; // the column on the right
  await face(x, d, l, t, w, h); if (d.face) window(x, SLAB);
  x.strokeStyle = metal(x, d.medal || 0, l, t, h); x.lineWidth = 7; x.strokeRect(l - 3, t - 3, w + 6, h + 6);
  // the place, as big as it gets
  shade(x, true);
  if (d.place) {
    const word = String(d.place), end = nth(d.place).slice(word.length), m = d.place < 4 ? d.place : 0; let size = 296; const set = () => { x.font = `900 ${size}px ${BIG}`; }; set(); while (x.measureText(word).width > wide - 96) { size -= 6; set(); }
    x.textAlign = 'left'; x.fillStyle = metal(x, m, R, t, size * .8); x.fillText(word, R - 6, t - 3 + size * .803); const a = x.measureText(word).width; x.font = `900 92px ${BIG}`; x.fillText(end, R + a + 2, t + 71);
  } else say(x, 'Not placed yet', R, t + 60, 46, SYNE, { weight: 800, max: wide, min: 30 });
  shade(x, false);
  const under = d.place ? t + 278 : t + 108; say(x, d.where[0], R, under, 25, MONO, { color: DIM }); say(x, plain(d.where[1], GROUP), R, under + 37, 29, ONEST, { weight: 650, max: wide, min: 23 });
  // the dice of their level
  const side = LADDER.filter(([n]) => d.level >= n).length, y = t + h - 118; x.drawImage(await still(`../public/img/ranks/rank${side}.webp`), R - 14, y, 124, 124);
  say(x, title(d.level), R + 122, y + 56, 32, ONEST, { weight: 700, max: wide - 122, min: 24 }); say(x, `Level ${d.level}`, R + 122, y + 94, 26, MONO, { color: DIM });
  say(x, plain(d.name), l - 3, 726, 70, SYNE, { weight: 800, max: 866, min: 44 });
  say(x, words(d.line), l, 774, 29, ONEST, { weight: 500, color: '#c9c6bf', max: 860, min: 23 });
  // three numbers
  const cell = 860 / d.stats.length; box(x, l - 2, 804, 864, 130, 22);
  for (const [i, [n, text]] of d.stats.entries()) { const from = l + 26 + i * cell; if (i) { x.fillStyle = LINE; x.fillRect(l + i * cell, 804, 2, 130); } say(x, String(n), from - 2, 871, 50, SYNE, { weight: 800, max: cell - 44, min: 32 }); say(x, text, from, 909, 24, MONO, { color: DIM, max: cell - 34, min: 19 }); }
  if (d.duel) { // against whoever asked
    const { won, lost, by } = d.duel, k = won / (won + lost), from = l + 104, len = 860 - 208, top = 950; box(x, l - 2, top, 864, 112, 22);
    say(x, String(won), l + 26, top + 56, 42, SYNE, { weight: 800, max: 72, min: 24 }); say(x, String(lost), l + 834, top + 56, 42, SYNE, { weight: 800, align: 'right', max: 72, min: 24 });
    x.fillStyle = INK; x.beginPath(); x.roundRect(from, top + 37, Math.max(0, len * k - 3), 10, 5); x.fill(); x.fillStyle = '#ff4655'; x.beginPath(); x.roundRect(from + len * k + 3, top + 37, Math.max(0, len * (1 - k) - 3), 10, 5); x.fill();
    say(x, plain(d.name), l + 27, top + 92, 24, ONEST, { weight: 500, color: DIM, max: 380 }); say(x, plain(by), l + 833, top + 92, 24, ONEST, { weight: 500, color: DIM, align: 'right', max: 380 });
  } else { say(x, 'Trophies', l, 986, 25, MONO, { color: DIM }); if (d.games.length) say(x, 'Best games', 972, 986, 25, MONO, { color: DIM, align: 'right' }); }
  // trophies on the left, the best games on the right
  const cups = [1, 2, 3].filter((m) => d.trophies[m]), big = d.duel ? 122 : 146, base = 1240; let from = l - 8;
  if (!cups.length) { x.globalAlpha = .16; x.drawImage(await still('../public/img/ranks/silver.webp'), from, base - big * 1.25, big, big * 1.25); x.globalAlpha = 1; say(x, 'None yet', from + big + 12, base - big * .5, 27, ONEST, { weight: 500, color: DIM }); }
  for (const m of cups) { x.drawImage(await still(`../public/img/ranks/${METAL[m]}.webp`), from, base - big * 1.25, big, big * 1.25); if (d.trophies[m] > 1) { const n = `×${d.trophies[m]}`; x.font = `400 25px ${BOLD}`; const a = x.measureText(n).width + 20; box(x, from + big * .62, base - 44, a, 38, 12, '#141416', '#ffffff3a'); say(x, n, from + big * .62 + a / 2, base - 16, 25, BOLD, { align: 'center' }); } from += big - 4; }
  const tile = 112; let right = 972 - tile;
  for (const g of d.games.toReversed()) { const y0 = base - tile - 42; x.save(); x.beginPath(); x.roundRect(right, y0, tile, tile, 20); x.clip(); x.drawImage(await still(`../public/img/${g.game}-t.jpg`), right, y0, tile, tile); x.restore(); say(x, g.text, right + tile / 2, base - 6, 23, MONO, { align: 'center', color: DIM }); right -= tile + 22; }
}

export async function paint(what) {
  await open(); const c = C.createCanvas(W, H), x = c.getContext('2d');
  await (what.kind === 'card' ? card : board)(x, what);
  return c.encode('jpeg', 88);
}
if (process.send && process.argv[1] === fileURLToPath(import.meta.url)) {
  process.on('message', async ({ id, what }) => {
    try { await open(); } catch (e) { return process.send({ id, cannot: e.message }); }
    try { process.send({ id, jpg: await paint(what) }); } catch (e) { process.send({ id, error: e.message }); }
  });
  process.on('disconnect', () => process.exit(0));
}
