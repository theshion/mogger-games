// The hotel of Hollow: node hollow.cjs map | guests | big   (into out/)
const { chromium } = require('playwright'), fs = require('fs');
process.chdir(__dirname);
(async () => {
  const s = await require('./serve.cjs')(), what = process.argv[2] || 'map', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.log(e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await p.goto(`http://127.0.0.1:${s.address().port}/tools/art/hollow.html`); await p.waitForFunction('window.done');
  fs.mkdirSync('out', { recursive: true });
  const save = (n, u) => fs.writeFileSync(`out/${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
  if (what === 'map') { // in tiles, so that each one has the lamps around it
    const px = +process.argv[3] || 64, want = process.argv[4]?.split(',').map(Number), cw = 9.5, ch = 9;
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { if (want && (want[0] !== i || want[1] !== j)) continue; const [u, n] = await p.evaluate((a) => part(...a), [px, i * cw, j * ch, cw, ch]); save(`map-${i}-${j}`, u); if (n > 12) console.log('lamps', i, j, n); }
  } else for (const [n, u] of Object.entries(await p.evaluate((w) => window[w](), what))) save(n, u);
  await b.close(); s.close();
})();
