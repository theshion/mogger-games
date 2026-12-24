// Takes the covers, tiles and role cards of covers.html into out/: node covers.cjs
const { chromium } = require('playwright');
process.chdir(__dirname);
(async () => {
  const s = await require('./serve.cjs')(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  await p.goto(`http://127.0.0.1:${s.address().port}/tools/art/covers.html`); await p.waitForFunction('window.done'); await p.waitForTimeout(500);
  for (const id of await p.$$eval('.c[id]', (e) => e.map((x) => x.id))) await p.locator(`#${id}`).screenshot({ path: `out/P-${id}.png` });
  await b.close(); s.close();
})();
