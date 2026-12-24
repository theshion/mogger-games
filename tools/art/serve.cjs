// A small file server for the art pages, from the root of the project.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), types = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
module.exports = () => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    const p = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(0, '127.0.0.1', () => ok(s));
});
