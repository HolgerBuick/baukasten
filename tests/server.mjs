// Kleiner Webserver für die Tests, wie GitHub Pages mit offenem Zugriff für andere Adressen.
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const ART = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png' }, ORT = normalize(join(import.meta.dirname, '..'));
export const starte = port => new Promise(ja => { const s = http.createServer(async (q, a) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  try { const d = await readFile(join(ORT, normalize(p).replace(/^\/baukasten\//, '/'))); a.writeHead(200, { 'content-type':ART[extname(p)] ?? 'application/octet-stream', 'access-control-allow-origin':'*' }).end(d); } catch { a.writeHead(404).end(); }
}).listen(port, () => ja(s)); });
if (process.argv[1] === import.meta.filename) starte(+process.argv[2] || 8801);
