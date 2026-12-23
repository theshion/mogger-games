// Draws the Uno cards as stickers with the app's own styles: node tools/art/stickers.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), out = path.join(root, 'server/stickers');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const s = http.createServer((q, r) => {
    const p = q.url === '/' ? path.join(__dirname, 'stickers.html') : path.join(root, 'public', path.normalize(q.url.split('?')[0]));
    if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => s.on('listening', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 560 } });
  await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForFunction('window.list');
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  for (const name of await p.evaluate('list')) {
    await p.evaluate((n) => show(n), name);
    const png = await p.locator('#s').screenshot({ omitBackground: true });
    const webp = await p.evaluate((d) => webp(d), `data:image/png;base64,${png.toString('base64')}`);
    fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(webp.split(',')[1], 'base64'));
  }
  await b.close(); s.close(); console.log(fs.readdirSync(out).length, 'stickers');
})();
