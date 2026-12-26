// Recorrido de una noche en el navegador: app del asistente + portal, con los QR leídos desde la pantalla.
// Requiere base recién sembrada, portal en :3000 y app web en :8090. Uso: npm run recorrido
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.CAPTURAS ?? 'test-results'; mkdirSync(OUT, { recursive: true });
const args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
const nav = await chromium.launch({ args }); const errores = [];
const abrir = async (n, url, vp, b = nav) => { const ctx = await b.newContext({ viewport: vp, locale: 'es-CL', timezoneId: 'America/Santiago', permissions: ['camera'] }); const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errores.push(`${n}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && errores.push(`${n}: ${m.text()}`)); await p.goto(url); return p; };
const foto = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
const leer = async (loc) => { await loc.waitFor(); await loc.page().waitForTimeout(300); const g = PNG.sync.read(await loc.screenshot()); const r = jsQR(new Uint8ClampedArray(g.data), g.width, g.height); if (!r) await loc.page().screenshot({ path: `${OUT}/error-qr.png` }); assert.ok(r, 'el QR se lee desde la pantalla'); return { txt: r.data, png: g }; };
const paso = (t) => console.log('✓', t);
const PC = { width: 1360, height: 900 }, CEL = { width: 390, height: 844 };
const TAB = { width: 1112, height: 800 }, staff = async (rol, vp = PC, b = nav) => { const p = await abrir(rol, 'http://127.0.0.1:3000', vp, b); await p.getByLabel('Correo').fill(`${rol}@clubdemo.test`); await p.getByLabel('Clave').fill('desvelo-demo-2026'); await p.getByRole('button', { name: 'Ingresar' }).click(); return p; };
const escribir = async (p, qr) => { const c = p.getByLabel('Lector USB o código pegado'); await c.fill(qr); await c.press('Enter'); };
try {
  const d = await staff('admin'); await d.getByRole('button', { name: 'QR de acceso' }).click(); const qa = await leer(d.getByAltText(/Código QR que abre/)); await foto(d, '00-acceso');
  await d.emulateMedia({ media: 'print' }); await d.pdf({ path: `${OUT}/00-afiche.pdf`, printBackground: true }); await d.emulateMedia({ media: null });
  const llegada = new URL(qa.txt).pathname; assert.match(llegada, /^\/l\/[a-z0-9]+$/);
  const a = await abrir('app', 'http://127.0.0.1:8090' + llegada, CEL);
  await a.getByRole('heading', { name: 'Club Demo' }).waitFor(); await a.getByText('Viernes de lanzamiento').waitFor(); await foto(a, '01-llegada'); await a.getByRole('button', { name: 'Continuar con mi teléfono' }).click();
  await a.getByLabel('Tu teléfono').fill('9 0000 0001'); await foto(a, '01-ingresar'); await a.getByRole('button', { name: 'Enviarme un código' }).click();
  await a.getByLabel(/Código enviado/).fill('123456'); await a.getByRole('button', { name: 'Entrar' }).click();
  const desde = Number(process.env.DESDE ?? 0), r = await staff('recepcion', CEL); if (desde < 1) { // si un recorrido quedó a medias: DESDE=1 retoma en el perfil, 2 en el chat, 3 en la barra, 4 en la ayuda, 5 en la caja, 6 en las secciones del portal
  const nombre = a.getByLabel('Nombre o apodo'); await nombre.or(a.getByRole('button', { name: /Comprar entrada, \$8\.000/ })).first().waitFor(); // si el recorrido quedó a medias, la cuenta ya existe
  if (await nombre.count()) { await nombre.fill('Andrés'); await a.getByLabel(/Fecha de nacimiento/).fill('15031995'); await a.getByRole('button', { name: 'Continuar' }).click(); }
  await a.getByRole('button', { name: /Comprar entrada, \$8\.000/ }).waitFor(); assert.equal(new URL(a.url()).pathname, '/'); await a.goto('http://127.0.0.1:8090' + llegada); await a.waitForURL('http://127.0.0.1:8090/'); // volver a escanear con sesión va directo a la entrada
  await a.getByRole('button', { name: /Comprar entrada, \$8\.000/ }).click(); await a.getByRole('button', { name: 'Pagar $8.000 con Webpay' }).click(); paso('QR del afiche, cuenta y perfil sin descargar nada');
  const x = await abrir('app3', 'http://127.0.0.1:8090/l/noexiste', CEL); await x.getByText('Este código no es de ningún local').waitFor(); await x.close();
  const q1 = await leer(a.getByTestId('qr')); await foto(a, '02-entrada'); paso('entrada con QR');

  await escribir(r, q1.txt); await r.getByText('Andrés').waitFor(); await foto(r, '03-puerta');
  await r.getByRole('button', { name: /Cédula revisada/ }).click(); await r.getByText(/entró con 10 likes/).waitFor();
  await a.getByText(/Ya estás adentro/).waitFor(); await foto(a, '04-adentro'); paso('puerta y aviso en la app');

  await a.getByRole('tab', { name: /Explorar/ }).click(); await a.getByText('Activa el match con tu foto').waitFor(); await a.getByRole('tab', { name: /Noche/ }).click();
  await a.getByText('¿Quieres usar el espejo mágico?').waitFor(); await foto(a, '04-espejo-pregunta'); await a.getByRole('button', { name: 'Sí, quiero mi foto' }).click();
  const t = await staff('espejo', { width: 1080, height: 1920 }); await escribir(t, (await leer(a.getByTestId('qr'))).txt);
  await t.getByText('Hola, Andrés').waitFor(); await foto(t, '05-espejo-consentimiento'); await t.getByRole('button', { name: /Sí, acepto/ }).click();
  await t.getByRole('button', { name: /Repetir \(quedan 2\)/ }).waitFor(); await foto(t, '06-espejo-revisar'); await t.getByRole('button', { name: /Publicar mi foto/ }).click();
  await t.getByText('Sumaste 5 likes.').waitFor(); await a.getByText('Tu match está activo').waitFor({ timeout: 15000 }); paso('espejo: la foto llega a la app');
  await foto(a, '06-foto-lista'); await a.getByRole('button', { name: 'Publicar en mi Instagram' }).click(); await a.getByLabel('Vista previa de tu historia').waitFor(); await a.waitForTimeout(400); await foto(a, '06-historia');
  const [h] = await Promise.all([a.waitForEvent('download'), a.getByRole('button', { name: 'Llevar a Instagram' }).click()]); assert.equal(h.suggestedFilename(), 'mi-historia-desvelo.jpg'); await h.saveAs(`${OUT}/06-historia-archivo.jpg`); await a.getByRole('button', { name: 'Volver a mi foto' }).click();
  const [k] = await Promise.all([a.waitForEvent('download'), a.getByRole('button', { name: 'Compartir directo' }).click()]); assert.equal(k.suggestedFilename(), 'mi-foto-desvelo.jpg'); await a.getByRole('button', { name: 'Ver quién está esta noche' }).click(); await a.getByLabel('15 likes disponibles').filter({ visible: true }).first().waitFor(); paso('foto: match activo, 5 likes, historia y compartir');

  }
  if (desde < 2) {
  await a.getByRole('tab', { name: /Perfil/ }).click();
  for (const o of ['Bailar', 'Música e intereses', 'Fútbol', 'Cumbia', 'Qué buscas esta noche', 'Bailar y pasarlo bien']) { if (/^(Mús|Qué)/.test(o)) { await a.getByRole('button', { name: o, exact: true }).click(); continue; } const b = a.getByRole('button', { name: o, exact: true }); if (await b.getAttribute('aria-pressed') !== 'true') await b.click(); await a.locator('[aria-pressed="true"]', { hasText: new RegExp(`^${o}$`) }).first().waitFor(); }
  await foto(a, '07-perfil'); await a.getByRole('button', { name: 'Situación, género y a quién ver' }).click(); { const h = a.getByRole('button', { name: 'Hombre', exact: true }), acepto = a.getByRole('button', { name: 'Acepto y guardar' }); await h.waitFor(); // si la cuenta ya aceptó en una pasada anterior, tocar de nuevo no borra: avisa y se deja como está
    if (await h.getAttribute('aria-pressed') === 'true') { await h.click(); await a.getByRole('button', { name: 'Dejarlo', exact: true }).click(); } else { await h.click(); await acepto.click(); await acepto.waitFor({ state: 'detached' }); await h.click(); await a.getByText(/no podrás volver a elegirlo/).waitFor(); await a.getByRole('button', { name: 'Dejarlo', exact: true }).click(); } } paso('perfil y consentimiento');

  await a.getByRole('tab', { name: /Explorar/ }).click(); const listo = a.getByRole('button', { name: 'Entendido, ver quién está' }); await listo.or(a.getByRole('button', { name: 'Dar like' })).first().waitFor(); if (await listo.count()) await listo.click(); await a.getByRole('button', { name: 'Dar like' }).waitFor(); await foto(a, '08-explorar');
  for (let i = 0; i < 6; i++) {
    const cami = await a.getByText(/^Cami, 2\d$/).first().isVisible();
    const antes = await a.getByText(/^\p{L}+, \d\d$/u).filter({ visible: true }).first().innerText();
    await a.getByRole('button', { name: cami ? 'Dar like' : 'Pasar', exact: true }).click(); if (cami) break;
    await a.getByText(antes, { exact: true }).filter({ visible: true }).first().waitFor({ state: 'hidden' });
  }
  await a.getByText('¡Es un match!').waitFor(); await a.getByText(/Los dos vienen a bailar/).waitFor(); await a.waitForTimeout(500); await foto(a, '09-match'); paso('match y rompehielos');
  }
  if (desde === 2) { await a.getByRole('tab', { name: /Chats/ }).click(); await a.getByRole('button', { name: 'Abrir match con Cami' }).first().click(); }
  if (desde < 3) {
  const ver = (p, name) => p.getByRole('button', { name }).filter({ visible: true }).first(); await ver(a, 'Terraza').click(); await ver(a, 'Enviar mensaje').click();
  await a.getByLabel('Escribe un mensaje').fill('Voy con polera verde'); await a.getByRole('button', { name: 'Enviar', exact: true }).filter({ visible: true }).click(); await a.getByText('Voy con polera verde').last().waitFor(); await foto(a, '10-chat');

  }
  // Cami, en otro celular: recibe el match y el mensaje
  const b = await abrir('app2', 'http://127.0.0.1:8090', CEL); await b.getByLabel('Tu teléfono').fill('900000002'); await b.getByRole('button', { name: 'Enviarme un código' }).click(); await b.getByLabel(/Código enviado/).fill('123456'); await b.getByRole('button', { name: 'Entrar' }).click();
  if (desde < 3) { await b.getByRole('tab', { name: /Chats/ }).click(); await b.getByRole('button', { name: 'Abrir match con Andrés' }).first().click(); await b.getByText('Voy con polera verde').last().waitFor();
  await b.getByLabel('Escribe un mensaje').fill('Te veo en la terraza'); await b.getByRole('button', { name: 'Enviar', exact: true }).click(); await a.getByText('Te veo en la terraza').last().waitFor(); paso('chat en tiempo real entre dos celulares'); }
  const v = await staff('barra', TAB); if (desde < 4) {
  await b.goto('http://127.0.0.1:8090/pedidos');

  await a.goto('http://127.0.0.1:8090/barra'); await a.getByRole('button', { name: 'Agregar Mocktail maracuyá' }).click(); await a.getByRole('button', { name: 'Agregar Agua mineral 500 ml' }).click(); await foto(a, '11-barra');
  await a.getByRole('button', { name: /^Pagar \$4\.500 con/ }).click(); await a.getByText('Pagado').or(a.getByText(/^Pedido #\d+$/)).first().waitFor(); const cod = (await a.getByText(/^Pedido #\d+$/).filter({ visible: true }).first().innerText()).replace('Pedido ', '');
  const ped = v.locator('.ped', { hasText: cod }); await ped.getByRole('button', { name: 'Empezar a preparar' }).click(); await ped.getByRole('button', { name: 'Marcar listo y avisar' }).waitFor(); await foto(v, '12-cola'); await v.waitForTimeout(800); /* la barra ignora un segundo toque inmediato, a propósito */ await ped.getByRole('button', { name: 'Marcar listo y avisar' }).click();
  await a.getByTestId('qr-retiro').waitFor(); await foto(a, '13-retiro'); const q2 = await leer(a.getByTestId('qr-retiro')); paso('pedido listo con aviso');

  // La barra lee el QR con la cámara de verdad: el video de la cámara es la pantalla del celular.
  const cuadro = `${OUT}/qr-camara.png`; await a.getByTestId('qr-retiro').screenshot({ path: cuadro });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', cuadro, '-vf', 'scale=420:420,pad=1280:720:(ow-iw)/2:(oh-ih)/2:white,format=yuv420p', '-t', '1', '-r', '10', `${OUT}/camara.y4m`]);
  const nav2 = await chromium.launch({ args: [...args, `--use-file-for-fake-video-capture=${OUT}/camara.y4m`] });
  const w = await staff('barra', TAB, nav2); await w.getByRole('button', { name: 'Escanear y entregar' }).click(); await w.getByText(/Entrega a Andrés.*sumó 5 likes/).waitFor(); await foto(w, '14-entrega'); await nav2.close();
  await a.getByText(/sumaste 5 likes/).first().waitFor(); paso('entrega con cámara: likes e inventario');

  await a.goto('http://127.0.0.1:8090/chats'); await a.getByRole('button', { name: 'Abrir match con Cami' }).first().click(); await a.getByRole('button', { name: 'Ver match' }).click(); await a.getByRole('button', { name: 'Invitar algo de la barra' }).click();
  await a.getByRole('button', { name: 'Agregar Mocktail maracuyá' }).filter({ visible: true }).click(); await a.getByRole('button', { name: 'Invitar por $3.000 con Webpay' }).click(); await b.getByText('Andrés te invita: Mocktail maracuyá').waitFor({ timeout: 15000 }); await foto(b, '15-invitacion'); await b.getByRole('button', { name: 'Agua mineral 500 ml' }).click(); await b.getByRole('button', { name: 'Aceptar: Agua mineral 500 ml' }).click(); await v.locator('.ped li', { hasText: '1Agua mineral 500 ml' }).first().waitFor(); paso('invitación aceptada con otro producto');
  }
  if (desde < 5) {

  await b.goto('http://127.0.0.1:8090/ayuda'); await b.getByRole('button', { name: 'Terraza' }).click(); await b.getByRole('button', { name: 'Pedir ayuda al staff ahora' }).click(); await b.getByText('Tu aviso fue enviado').waitFor(); await foto(b, '16-ayuda');
  const s = await staff('seguridad', CEL); await s.getByText('Cami pidió ayuda').waitFor(); await s.getByRole('button', { name: 'Voy yo' }).click(); await s.getByRole('button', { name: 'Llegué' }).click(); await s.getByRole('button', { name: 'Cerrar aviso' }).click(); await s.getByRole('button', { name: 'Se conversó y quedó bien' }).click(); await s.getByRole('button', { name: 'Cerrar aviso' }).click(); await s.getByText('Aviso cerrado.').waitFor(); paso('aviso de ayuda');
  }

  const sin = r.locator('.caja', { hasText: 'Entró sin la app' }).locator('.cifra'), van = async (n) => { for (let i = 0; i < 60; i++) { if (Number(await sin.innerText()) === n) return; await r.waitForTimeout(100); } assert.fail(`el conteo sin app no llegó a ${n}`); }, eran = Number(await sin.innerText()); await r.getByRole('button', { name: 'Sumar 1 persona' }).click(); await van(eran + 1); await r.getByRole('button', { name: 'Sumar 1 persona' }).click(); await van(eran + 2); await r.waitForTimeout(1500); await r.getByRole('button', { name: 'Descontar 1' }).click(); await van(eran + 1); await foto(r, '27-sin-app');
  await v.getByRole('button', { name: 'Venta manual', exact: true }).click(); await v.getByRole('button', { name: 'Agregar Pisco sour' }).click(); await foto(v, '28-manual'); await v.getByRole('button', { name: 'Efectivo' }).click(); await v.getByText(/Venta #\d+ anotada: \$5\.500/).waitFor(); await v.getByRole('button', { name: 'Anular' }).first().waitFor(); paso('puerta sin app y venta manual');
  await d.getByRole('button', { name: 'Caja de la noche' }).click(); await d.getByRole('cell', { name: 'Efectivo' }).waitFor(); await d.getByLabel(/otra caja/).fill('60000'); await d.getByRole('button', { name: 'Guardar' }).click(); await d.getByText('Guardado. Ya cuenta').waitFor(); await foto(d, '29-caja');
  const [baja] = await Promise.all([d.waitForEvent('download'), d.getByRole('button', { name: 'Descargar para Excel' }).click()]); const csv = readFileSync(await baja.path(), 'utf8'); assert.match(csv, /"Venta manual";"#\d+";"1 Pisco sour";"Efectivo";"5500";"Cobrado"/);
  await d.getByRole('button', { name: 'Resultados' }).click(); await d.getByText(`6 de ${6 + eran + 1}`).waitFor(); await d.getByText(/frente a sin app/).first().waitFor(); await foto(d, '30-resultados'); paso('caja, planilla y resultados');
  if (desde < 6) {
  await d.getByRole('button', { name: 'Mesas y reservas', exact: true }).click(); await d.getByRole('button', { name: /^Terraza 1/ }).first().click(); await d.getByLabel('A nombre de').fill('Marta'); await d.getByLabel(/^Teléfono/).fill('9 0000 1234'); await d.getByLabel('Personas').fill('5'); await d.getByLabel(/^Abono recibido/).fill('30000'); await foto(d, '31-anotar-mesa'); await d.getByRole('button', { name: 'Reservar mesa' }).click(); await d.getByText(/quedó a nombre de Marta/).waitFor();
  await a.goto('http://127.0.0.1:8090/'); await a.getByRole('button', { name: 'Reservar mesa' }).first().click(); await a.getByText('Elige tu mesa').waitFor(); await a.getByRole('button', { name: 'Terraza 1, Terraza, reservada' }).waitFor(); await a.getByRole('button', { name: 'VIP 1, VIP, libre' }).click(); await a.getByRole('button', { name: /^Pagar abono de \$80\.000 con/ }).click(); await a.getByText('Invita a tu grupo').waitFor(); await foto(a, '32-mi-mesa');
  const grupo = await a.getByText(/\/c\/[A-Z0-9]{10}$/).last().innerText(), y = await abrir('app4', 'http://' + grupo, CEL); await y.getByText(/mesa VIP 1/).first().waitFor(); await foto(y, '33-invitado'); await y.close();
  await d.getByRole('button', { name: /^VIP 1.*Andrés/ }).waitFor({ timeout: 15000 }); await foto(d, '34-mesas'); paso('mesas: por teléfono, por la app y enlace para el grupo');
  }
  await d.getByRole('button', { name: 'Resumen de la noche' }).click(); await d.getByText('personas adentro').waitFor(); await foto(d, '17-resumen');
  for (const [n, k] of [['Eventos', '18-eventos'], ['Cortesías y códigos', '18-codigos'], ['Instagram', '18-instagram'], ['Conexiones', '18-conexiones'], ['Mis turnos y acceso', '18-mi-acceso'], ['Carta y recetas', '19-carta'], ['Inventario', '20-inventario'], ['Reglas de likes', '21-likes'], ['Promociones y campañas', '22-promos'], ['Moderación', '23-moderacion'], ['Reembolsos', '24-reembolsos'], ['Datos del local', '25-local']]) { await d.getByRole('button', { name: n, exact: true }).click(); await d.getByRole('heading', { level: 1, name: n }).waitFor(); await d.waitForTimeout(350); await foto(d, k); }
  paso('portal de administración');
  await d.getByRole('button', { name: 'Eventos', exact: true }).click(); await d.getByRole('button', { name: 'Cerrar noche' }).click(); await d.getByRole('button', { name: 'Confirmar cierre' }).click(); await d.getByText(/Los perfiles se apagaron y las fotos del espejo se borraron/).waitFor();
  await a.goto('http://127.0.0.1:8090/explorar'); await a.getByText('El modo noche se activa al entrar').waitFor(); paso('cierre: perfiles apagados y fotos borradas');
} catch (e) { let i = 0; for (const c of nav.contexts()) for (const p of c.pages()) await foto(p, `falla-${i++}`).catch(() => {}); console.error('✗', e.message.slice(0, 900)); process.exitCode = 1; }
console.log(errores.length ? 'Errores de consola:\n' + [...new Set(errores)].join('\n') : 'Sin errores de consola'); await nav.close();
