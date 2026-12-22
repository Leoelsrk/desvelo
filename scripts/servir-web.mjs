// Sirve la versión web exportada de la app (apps/movil/dist) para probarla en el navegador.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
const raiz = 'apps/movil/dist', puerto = 8090;
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const abrir = (r) => readFile(join(raiz, r)).then((b) => { const gz = /gzip/.test(req.headers['accept-encoding'] ?? '') && !/\.(png|ico)$/.test(r); res.writeHead(200, { 'content-type': tipo[extname(r)] ?? 'application/octet-stream', ...(gz && { 'content-encoding': 'gzip' }) }); res.end(gz ? gzipSync(b) : b); });
  await abrir(ruta === '/' ? 'index.html' : ruta).catch(() => abrir('index.html')).catch(() => { res.writeHead(404); res.end(); });
}).listen(puerto, '127.0.0.1', () => console.log(`App web en http://127.0.0.1:${puerto}`));
