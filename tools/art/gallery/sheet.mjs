// All paintings on one page: node sheet.mjs out.png [first] [last]
import { createCanvas } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs'; import { draw, ALL, LIE } from './works.mjs';
const [out, a = 0, b = ALL.length - 1] = process.argv.slice(2), n = +b - +a + 1, C = Math.min(6, n), W = 300, H = 320, cv = createCanvas(C * W, Math.ceil(n / C) * H), c = cv.getContext('2d'); c.fillStyle = '#30282c'; c.fillRect(0, 0, cv.width, cv.height); c.font = '15px sans-serif'; c.textAlign = 'center';
for (let i = +a; i <= +b; i++) { const k = i - +a, x = (k % C) * W, y = Math.floor(k / C) * H, p = draw(i), s = Math.min(280 / p.w, 280 / p.h); c.drawImage(p.cv, x + (W - p.w * s) / 2, y + 8 + (280 - p.h * s) / 2, p.w * s, p.h * s); c.fillStyle = '#fff'; c.fillText(`${i} ${ALL[i]?.t || ''}`, x + W / 2, y + H - 12); }
writeFileSync(out, cv.toBuffer('image/png'));
