// Recorre las dos demos ya construidas: node demo/probar.mjs [carpeta para capturas]. Necesita Playwright.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const dist = join(import.meta.dirname, 'dist'), fotos = process.argv[2], tipo = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', woff2: 'font/woff2' };
const s = createServer(async (q, r) => { const u = q.url.split('?')[0], f = u.endsWith('/') ? u + 'index.html' : u; try { const b = await readFile(join(dist, f)); r.writeHead(200, { 'content-type': tipo[f.split('.').pop()] ?? 'application/octet-stream', 'content-security-policy': "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src 'self' data:; connect-src 'self'" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const url = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch(); let mal = 0;
const boton = (z, name) => z.getByRole('button', { name });
async function correr(nombre, demo, viewport, pasos) {
  const c = await b.newContext({ viewport }), p = await c.newPage(), err = []; p.setDefaultTimeout(12000);
  p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('pageerror', (e) => err.push(String(e))); let i = 0;
  const paso = async (t) => { console.log(`✓ ${nombre}: ${t}`); if (fotos) { await p.waitForTimeout(450); await p.screenshot({ path: join(fotos, `${nombre}-${String(i++).padStart(2, '0')}.png`) }); } };
  try {
    const t0 = Date.now(); await p.goto(`${url}/${demo}/`); for (let n = 0; !(await p.locator('body[data-listo]').count()); n++) { if (err.length || n > 200) throw new Error('no abrió'); await p.waitForTimeout(200); } await p.waitForTimeout(300); await paso(`abre en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await pasos(p, paso);
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ancho > 0) throw new Error(`se desborda ${ancho}px`);
  } catch (e) { mal++; console.log(`✗ ${nombre}: ${e.message.split('\n').slice(0, 6).join(' | ')}`); if (fotos) await p.screenshot({ path: join(fotos, `${nombre}-error.png`) }).catch(() => {}); }
  if (err.length) { mal++; console.log(`✗ ${nombre} consola:`, [...new Set(err)].slice(0, 6)); }
  await c.close();
}
const app = (rapido) => async (p, paso) => {
  const T = p.locator('#telefono'), G = p.locator('.guia'), guia = (t) => p.getByRole('heading', { name: t, exact: true }).waitFor(), tab = (n) => T.getByRole('tab', { name: n }).click();
  if (rapido) { await boton(G, 'Usar perfil de ejemplo').click(); await paso('perfil de ejemplo'); }
  else {
    await boton(T, 'Continuar con mi teléfono').click(); await paso('teléfono'); await T.getByLabel('Tu teléfono').fill('9 8765 4321'); await boton(T, 'Enviarme un código').click(); await T.getByLabel(/Código enviado/).fill('123456'); await boton(T, 'Entrar').click();
    await guia('Crea tu perfil'); await T.getByLabel('Nombre o apodo').fill('Andrés'); await T.getByLabel(/Fecha de nacimiento/).fill('15031995'); await boton(T, 'Continuar').click();
  }
  await guia('Compra tu entrada'); await boton(T, /Comprar entrada · \$8\.000/).click(); await guia('Estás en la fila'); await T.getByTestId('qr').waitFor(); await paso('boleto con QR');
  await boton(G, 'Que me escaneen').click(); await guia('Ya estás adentro'); await boton(G, 'Tomarme la foto').click(); await guia('Haz un match'); await paso('adentro, con foto del espejo');
  await boton(G, 'Abrir Explorar').click(); const like = boton(T, 'Dar like'); await like.waitFor(); await paso('explorar'); await boton(T, /Ver el perfil de/).click(); await paso('perfil completo'); await boton(T, 'Cerrar perfil').click();
  for (let n = 0; n < 8 && await like.isVisible(); n++) { await like.click(); await p.waitForTimeout(700); }
  await T.getByText('¡Es un match!').waitFor(); await p.waitForTimeout(500); await paso('match'); await boton(T, 'Enviar mensaje').click(); await T.getByRole('textbox').fill('¡Hola! ¿Bailas cumbia?'); await boton(T, 'Enviar').click(); await T.getByText(/Estoy cerca de la pista/).first().waitFor(); await paso('chat con respuesta');
  for (let n = 0; n < 2; n++) await boton(T, 'Volver').click(); await tab('Chats'); await boton(T, /Abrir match con/).first().waitFor(); await paso('chats');
  await tab('Barra'); await boton(T, 'Agregar Mocktail maracuyá').click(); await boton(T, 'Agregar Papas fritas').click(); await paso('carta'); await boton(T, /^Pagar/).click(); await T.getByText('En preparación').waitFor(); await paso('pedido en curso');
  await guia('Tu pedido está listo'); await T.getByTestId('qr-retiro').waitFor(); await paso('listo para retirar'); await boton(G, 'Retirar pedido').click(); await T.getByText(/Retirado, sumaste/).waitFor();
  await tab('Perfil'); await paso('perfil');
  if (rapido) return;
  await boton(T, 'Música e intereses').click(); await boton(T, 'Rock').click(); await T.getByText('Perfil actualizado.').or(boton(T, 'Rock')).first().waitFor();
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), boton(T, 'Agregar foto').click()]); await fc.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: await T.screenshot() }); await T.getByText('En revisión').waitFor();
  await tab('Chats'); await boton(T, /Abrir match con/).first().click(); if (await boton(T, 'Ver match').count()) await boton(T, 'Ver match').click(); await boton(T, 'Invitar algo de la barra').click(); await boton(T, 'Agregar Mocktail maracuyá').click(); await boton(T, /^Invitar a/).last().click(); await T.getByText(/Esperando que/).waitFor(); await T.getByText(/Esperando que/).waitFor({ state: 'detached' }); await paso('invitación aceptada');
};
const sinError = async (L, h) => { if (await L.locator('.aviso.mal').count()) throw new Error(`${h}: ${await L.locator('.aviso.mal').first().innerText()}`); };
const equipo = (grande) => async (p, paso) => {
  const L = p.locator('#local'), M = p.locator('#mando'), ver = async (x) => { await boton(M, x).click(); await p.waitForTimeout(700); };
  await L.getByText('personas adentro').waitFor(); await paso('resumen');
  if (grande) {
    await ver('Tablet'); await paso('resumen en tablet'); await ver('Teléfono'); await paso('resumen en teléfono'); await boton(L, /^Más/).click(); await paso('menú en teléfono'); await boton(L, 'Cerrar').click(); await ver('Computador');
    for (const [h, t] of [['resultados', 'Viernes sin la app (ejemplo)'], ['caja', 'App, pago simulado'], ['noches', 'Viernes de lanzamiento'], ['acceso', 'Club Demo'], ['carta', 'Pisco sour'], ['inventario', 'Ron'], ['likes', 'Guardar'], ['promos', 'Papas para la mesa'], ['seguridad', ''], ['moderacion', ''], ['reembolsos', ''], ['equipo', 'Agregar'], ['local', 'Terraza'], ['venta', 'Pisco sour'], ['barra', ''], ['puerta', '']]) {
      await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(350); if (t) await L.getByText(t).or(L.locator(`input[value="${t}"]`)).first().waitFor(); await sinError(L, h); if (['moderacion', 'resultados', 'carta', 'venta', 'inventario'].includes(h)) await paso(h); }
    await paso('todas las secciones de administración');
  }
  await ver('Puerta'); await L.getByText('Entró sin la app').waitFor(); await paso('puerta'); await boton(L, /Escanear a la siguiente/).click(); await boton(L, /Cédula revisada/).waitFor(); await paso('persona escaneada'); await boton(L, /Cédula revisada/).click(); await L.getByText(/entró con 10 likes/).waitFor(); await boton(L, 'Sumar 1 persona').click(); await L.getByText(/^Sumada/).waitFor();
  if (grande) { await ver('Teléfono'); await paso('puerta en teléfono'); }
  await ver('Barra'); await L.locator('.ped').first().waitFor(); await paso('barra'); await boton(L, 'Empezar a preparar').first().click(); await p.waitForTimeout(400); await boton(L, 'Marcar listo y avisar').first().click(); await boton(L, 'Escanear y entregar').click(); await boton(L, /Escanear al siguiente/).click(); await L.getByText(/^Entrega a/).waitFor(); await paso('pedido entregado');
  await boton(L, 'Venta manual').click(); await boton(L, 'Agregar Mojito').click(); await boton(L, 'Efectivo').click(); await boton(L, /Anotar venta/).click(); await L.getByText(/Anular/).first().waitFor(); await paso('venta manual'); await boton(L, 'Disponibilidad').click(); await boton(L, /Schop/).click(); await L.getByText(/quedó en pausa/).waitFor(); await sinError(L, 'barra');
  if (grande) { await ver('Administración'); await p.evaluate(() => { location.hash = 'noches'; }); await boton(L, 'Cerrar noche').click(); await boton(L, 'Confirmar cierre').click(); await L.getByText('Cerrada').first().waitFor(); await p.waitForTimeout(800); await sinError(L, 'cierre'); await paso('cierre de la noche'); }
};
const cual = process.argv[3], todas = [['app-pc', 'app', { width: 1360, height: 860 }, app(false)], ['app-celular', 'app', { width: 390, height: 780 }, app(true)], ['local-pc', 'local', { width: 1440, height: 900 }, equipo(true)], ['local-tablet', 'local', { width: 1180, height: 820 }, equipo(false)], ['local-celular', 'local', { width: 390, height: 800 }, equipo(false)]].filter((x) => !cual || x[0].startsWith(cual));
await Promise.all(todas.map((x) => correr(...x)));
await b.close(); s.close(); process.exitCode = mal ? 1 : 0;
