// Renders the 3D models of list.json into out/: node render.cjs [name name ...]
const { chromium } = require('playwright'), fs = require('fs');
process.chdir(__dirname);
(async () => {
  const s = await require('./serve.cjs')(), want = process.argv.slice(2), list = Object.entries(JSON.parse(fs.readFileSync('list.json'))).filter(([n]) => !want.length || want.includes(n));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.log(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/tools/art/render.html`); await p.waitForFunction('window.done');
  fs.mkdirSync('out', { recursive: true });
  for (const [n, [w, h, o, as]] of list) { const u = await p.evaluate((a) => shot(...a), [as || n, w, h, o]); fs.writeFileSync(`out/${n}.png`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); s.close();
})();
