// Recorre la demo ya construida: node demo/probar.mjs [carpeta para capturas]. Necesita Playwright.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const dist = join(import.meta.dirname, 'dist'), fotos = process.argv[2], tipo = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', woff2: 'font/woff2' };
const s = createServer(async (q, r) => { const f = q.url === '/' ? 'index.html' : q.url.slice(1).split('?')[0]; try { const b = await readFile(join(dist, f)); r.writeHead(200, { 'content-type': tipo[f.split('.').pop()] ?? 'application/octet-stream', 'content-security-policy': "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src 'self' data:; connect-src 'self'" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const url = `http://127.0.0.1:${s.address().port}/`, b = await chromium.launch(); let mal = 0;
async function noche(nombre, viewport, angosto) {
  const c = await b.newContext({ viewport, hasTouch: angosto }), p = await c.newPage(), err = []; p.setDefaultTimeout(9000);
  p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('pageerror', (e) => err.push(String(e)));
  const T = p.locator('#telefono'), L = p.locator('#local'), t0 = Date.now(); let i = 0;
  const paso = async (t) => { console.log(`✓ ${nombre} · ${t}`); if (fotos) await p.screenshot({ path: join(fotos, `${nombre}-${i++}.png`) }); };
  const boton = (z, name) => z.getByRole('button', { name }), guia = (t) => p.getByRole('heading', { name: t, exact: true }).waitFor(), ir = () => p.locator('.ir').click();
  try {
    await p.goto(url); await boton(T, 'Continuar con mi teléfono').waitFor({ timeout: 25000 }); await paso(`abre en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await boton(T, 'Continuar con mi teléfono').click(); await T.getByLabel('Tu teléfono').fill('9 8765 4321'); await boton(T, 'Enviarme un código').click(); await T.getByLabel(/Código enviado/).fill('123456'); await boton(T, 'Entrar').click();
    await guia('Crea tu perfil'); await T.getByLabel('Nombre o apodo').fill('Andrés'); await T.getByLabel(/Fecha de nacimiento/).fill('15031995'); await boton(T, 'Continuar').click();
    await guia('Compra tu entrada'); await boton(T, /Comprar entrada · \$8\.000/).click(); await guia('Pasa por la puerta'); await paso('cuenta, perfil y entrada');
    await ir(); await boton(L, /Cédula revisada/).click(); await L.getByText(/entró con 10 likes/).waitFor(); await guia('Haz un match'); await paso('puerta con QR');
    await ir(); const like = boton(T, 'Dar like'); await like.waitFor(); await paso('explorar'); for (let n = 0; n < 5 && await like.isVisible(); n++) { await like.click(); await p.waitForTimeout(700); }
    await boton(T, 'Enviar mensaje').click(); await T.getByRole('textbox').fill('¡Hola!'); await boton(T, /Enviar/).last().click(); await T.getByText(/Estoy cerca de la pista/).first().waitFor(); await paso('match y chat con respuesta');
    await guia('Pide algo en la barra'); await ir(); await boton(T, 'Agregar Mocktail maracuyá').click(); await boton(T, /^Pagar/).click(); await guia('Prepara el pedido');
    await ir(); for (const n of ['listo', '']) { await L.locator('.ped button').first().click(); await p.waitForTimeout(600); } await guia('Entrega con el QR'); await paso('pedido preparado');
    await ir(); const esc = boton(L, 'Escanear y entregar'); if (await esc.count()) await esc.first().click(); await guia('Recorriste lo principal'); await paso('retiro con QR y likes');
    if (angosto) await boton(p.locator('.cambio'), 'Teléfono').click(); await T.getByRole('tab', { name: 'Entrada' }).click(); await boton(T, 'Mostrar mi código de entrada').click();
    await ir(); await boton(L, /Sí, acepto/).click(); await boton(L, /Publicar mi foto/).click({ timeout: 12000 }); await L.getByText(/Sumaste 5 likes/).waitFor(); await paso('foto del espejo');
    if (!angosto) {
      await T.getByRole('tab', { name: 'Perfil' }).click(); const [fc] = await Promise.all([p.waitForEvent('filechooser'), boton(T, '+ Agregar').click()]); await fc.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: await p.locator('#telefono').screenshot() }); await T.getByText('En revisión').waitFor();
      await T.getByRole('tab', { name: 'Explorar' }).click(); await boton(T, /Abrir match con/).first().click(); if (await boton(T, 'Ver match').count()) await boton(T, 'Ver match').click(); await boton(T, /Invitar/).first().click(); await boton(T, 'Agregar Mocktail maracuyá').click(); await boton(T, /^Invitar a/).click(); await T.getByText(/Esperando que/).waitFor(); await T.getByText(/Esperando que/).waitFor({ state: 'detached' }); await T.getByText('En preparación').waitFor(); await paso('foto de galería e invitación aceptada');
      for (const [h, t] of [['resumen', 'Mocktail maracuyá'], ['resultados', 'Viernes sin la app (ejemplo)'], ['caja', 'App, pago simulado'], ['noches', 'Viernes de lanzamiento'], ['acceso', 'Club Demo'], ['carta', 'Pisco sour'], ['inventario', 'Ron'], ['likes', 'Guardar'], ['promos', 'Papas para la mesa'], ['seguridad', ''], ['moderacion', ''], ['reembolsos', ''], ['equipo', 'Agregar'], ['local', 'Terraza']]) {
        await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(350); if (t) await L.getByText(t).or(L.locator(`input[value="${t}"]`)).first().waitFor(); if (await L.locator('.aviso.mal').count()) throw new Error(`${h}: ${await L.locator('.aviso.mal').first().innerText()}`); }
      await paso('todas las secciones del portal');
      await p.evaluate(() => { location.hash = 'noches'; }); await boton(L, 'Cerrar noche').click(); await boton(L, 'Confirmar cierre').click(); await L.getByText('Cerrada').first().waitFor(); await p.waitForTimeout(800); if (await L.locator('.aviso.mal').count()) throw new Error(await L.locator('.aviso.mal').first().innerText()); await paso('cierre de la noche');
    }
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ancho > 0) throw new Error(`se desborda ${ancho}px`);
  } catch (e) { mal++; console.log(`✗ ${nombre}: ${e.message.split('\n').slice(0, 6).join(' | ')}`); if (fotos) await p.screenshot({ path: join(fotos, `${nombre}-error.png`) }); }
  if (err.length) { mal++; console.log(`✗ ${nombre} consola:`, [...new Set(err)].slice(0, 6)); }
}
await Promise.all([noche('pc', { width: 1360, height: 860 }), noche('celular', { width: 390, height: 780 }, true)]);
await b.close(); s.close(); process.exitCode = mal ? 1 : 0;
