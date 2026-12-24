// Convierte las animaciones en video: node campana/grabar.mjs [historia] [--fotos t1,t2,...]. Los capítulos de Fran ya grabados se juntan en uno solo con: node campana/grabar.mjs --serie. Antes: npm install aquí y node campana/pantallas.mjs. Necesita Playwright, ffmpeg y python3 con numpy.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const aqui = import.meta.dirname, sale = join(aqui, 'dist'), rutas = { fuentes: join(aqui, '../demo/dist/local'), pantallas: join(sale, 'pantallas'), lib: join(aqui, 'node_modules') }, tipo = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg', woff2: 'font/woff2' }; mkdirSync(join(sale, 'fotos'), { recursive: true });
const s = createServer(async (q, r) => { const u = normalize(q.url.split('?')[0]).slice(1), [a, ...f] = u.split('/'), ruta = !u ? join(aqui, 'escena.html') : rutas[a] ? join(rutas[a], ...f) : join(aqui, u); try { const b = await readFile(ruta); r.writeHead(200, { 'content-type': tipo[ruta.split('.').pop()] ?? 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0, '127.0.0.1');
const FPS = 24, k = process.argv.indexOf('--fotos'), fotos = k > 0 && process.argv[k + 1].split(',').map(Number), una = process.argv[2]?.startsWith('--') ? null : process.argv[2], TODAS = ['fila', 'control', 'match', 'cumple', 'acceso', 'fran1', 'fran2', 'fran3', 'fran4'], EQUIPO = 4;
const abrir = async (h) => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => { console.log('✗', h, e.message); process.exitCode = 1; }); p.on('console', (m) => m.type() === 'error' && console.log('·', h, m.text())); await p.goto(`http://127.0.0.1:${s.address().port}/?h=${h}`); await p.waitForFunction('window.ready === true', null, { timeout: 180000 }); return [b, p]; };
const foto = async (p, t, q = .93) => Buffer.from((await p.evaluate(async ([t, q]) => { await cuadro(t); return document.getElementById('out').toDataURL('image/jpeg', q); }, [t, q])).split(',')[1], 'base64');
const lista = una ? una.split(',') : TODAS;
if (process.argv.includes('--serie')) {
  // Un solo video: a los tres primeros capítulos se les quita el cierre y la música se compone de nuevo, sin cortes.
  const caps = ['fran1', 'fran2', 'fran3', 'fran4'], [b, p] = await abrir('fran1'), so = []; for (const h of caps) { await p.goto(`http://127.0.0.1:${s.address().port}/?h=${h}`); await p.waitForFunction('window.ready === true', null, { timeout: 180000 }); so.push(await p.evaluate(() => sonido)); } await b.close();
  const dur = so.map((x, i) => (i < 3 ? x.fin - .5 : x.dura)), desde = dur.map((_, i) => dur.slice(0, i).reduce((a, b) => a + b, 0)), junta = (k) => so.flatMap((x, i) => x[k].filter((v) => v < dur[i] - .1).map((v) => v + desde[i])), dura = desde[3] + dur[3], son = join(sale, 'fran.wav'), fin = join(sale, 'desvelo-fran-completo.mp4');
  execFileSync('python3', [join(aqui, 'musica.py'), son, 'fran', JSON.stringify({ dura, golpe: so[0].golpe, pausas: [[desde[2], desde[2] + so[2].golpe]], brochazos: junta('brochazos'), pops: junta('pops') })], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...caps.flatMap((h) => ['-i', join(sale, `desvelo-${h}.mp4`)]), '-i', son, '-filter_complex', `${caps.map((_, i) => `[${i}:v]${i < 3 ? `trim=end=${dur[i]},` : ''}setpts=PTS-STARTPTS[v${i}]`).join(';')};${caps.map((_, i) => `[v${i}]`).join('')}concat=n=4,format=yuv420p[v]`, '-map', '[v]', '-map', '4:a', '-c:v', 'libx264', '-crf', '19', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', fin]); console.log(`✓ ${fin}`);
} else if (fotos) await Promise.all(lista.map(async (h) => { const [b, p] = await abrir(h), t0 = Date.now(); for (const t of fotos) writeFileSync(join(sale, 'fotos', `${h}-${t.toFixed(2).padStart(5, '0')}.jpg`), await foto(p, t, .85)); console.log(h, Math.round((Date.now() - t0) / fotos.length), 'ms por dibujo'); await b.close(); }));
else {
  // Los efectos, la música y la pintura se juntan aquí. Pintar es lento (unos 5 segundos por dibujo): cada video demora unos 6 minutos.
  await Promise.all(lista.map(async (h) => {
    const manos = await Promise.all(Array.from({ length: Math.max(1, Math.floor(EQUIPO / lista.length)) }, () => abrir(h))), p = manos[0][1], sonido = await p.evaluate(() => sonido), son = join(sale, `${h}.wav`), fin = join(sale, `desvelo-${h}.mp4`); execFileSync('python3', [join(aqui, 'musica.py'), son, h, JSON.stringify(sonido)]);
    const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', son, '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', fin], { stdio: ['pipe', 'inherit', 'inherit'] }), listo = new Promise((r, x) => f.on('close', (c) => (c ? x(new Error(`ffmpeg ${c}`)) : r())));
    // Cada navegador pinta un tramo seguido; los dibujos se entregan en orden.
    const N = sonido.dura * FPS, tramo = Math.ceil(N / manos.length), hechos = []; manos.forEach(([, m], k) => { let antes = Promise.resolve(); for (let i = k * tramo; i < Math.min(N, (k + 1) * tramo); i++) hechos[i] = antes = antes.then(() => foto(m, i / FPS)); });
    for (let i = 0; i < N; i++) { const c = await hechos[i]; hechos[i] = null; if (!f.stdin.write(c)) await new Promise((r) => f.stdin.once('drain', r)); if (i % 48 === 0) console.log(h, `${i / FPS} s`); }
    f.stdin.end(); await listo; await Promise.all(manos.map(([b]) => b.close())); console.log(`✓ ${fin}`);
  }));
}
s.close();
