// Inscribir a una persona, su clave, su huella y lo que puede ver, con un lector biométrico virtual.
// Requiere base recién sembrada y portal en http://localhost:3000 (la biometría local no funciona en 127.0.0.1). Uso: npm run accesos
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.CAPTURAS ?? 'test-results'; mkdirSync(OUT, { recursive: true });
const nav = await chromium.launch(), URL_ = 'http://localhost:3000', paso = (t) => console.log('✓', t);
const abrir = async (ruta, viewport, lector) => {
  const ctx = await nav.newContext({ viewport, locale: 'es-CL', timezoneId: 'America/Santiago' }), p = await ctx.newPage(); p.setDefaultTimeout(12000);
  if (lector) { const c = await ctx.newCDPSession(p); await c.send('WebAuthn.enable'); await c.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } }); }
  await p.goto(URL_ + ruta); return p;
};
const boton = (p, name) => p.getByRole('button', { name }), PC = { width: 1360, height: 900 }, CEL = { width: 390, height: 844 }, foto = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
const clave = async (p, c, k) => { await p.getByLabel('Correo').fill(c); await p.getByLabel('Clave', { exact: true }).fill(k); await boton(p, 'Ingresar').click(); };
const salir = async (p) => { await boton(p, 'Más').click(); await boton(p, 'Salir').click(); };
const enlace = async (d) => d.evaluate(() => navigator.clipboard.readText());
try {
  const d = await abrir('/#equipo', PC); await d.context().grantPermissions(['clipboard-read', 'clipboard-write']); await clave(d, 'admin@clubdemo.test', 'desvelo-demo-2026');
  const correo = `marcela${Date.now()}@clubdemo.test`; await boton(d, 'Inscribir a una persona').click(); await d.getByLabel('Nombre').fill('Marcela Díaz'); await d.getByLabel('Correo, para ingresar').fill(correo);
  await d.getByLabel(/^Recepción/).check(); await d.getByLabel(/^Cortesías y códigos/).check(); await boton(d, 'Inscribir y mostrar código').click(); await d.getByAltText(/Marcela Díaz active/).waitFor(); await foto(d, 'a1-codigo'); await boton(d, 'Copiar enlace').click();
  const link = await enlace(d); assert.ok(link.startsWith(`${URL_}/inscripcion#`), link); const ruta = link.slice(URL_.length); paso('administración inscribe y muestra el código');

  const m = await abrir(ruta, CEL, true); await m.getByLabel('Clave', { exact: true }).fill('clave-de-marcela'); await m.getByLabel('Repite la clave').fill('otra-de-marcela'); await boton(m, 'Guardar mi clave').click(); await m.getByText('no son iguales').waitFor();
  assert.ok(!m.url().includes('#'), 'la llave no queda en la dirección'); await m.getByLabel('Repite la clave').fill('clave-de-marcela'); await foto(m, 'a2-clave'); await boton(m, 'Guardar mi clave').click(); await boton(m, 'Activar').click(); await m.getByText('Ya puedes entrar').waitFor(); await foto(m, 'a3-listo'); await boton(m, 'Entrar al portal').click();
  await boton(m, 'Cortesías').first().waitFor(); assert.equal(await boton(m, /^(Caja|Equipo|Carta|Pedidos)/).count(), 0); await foto(m, 'a4-puerta'); paso('la persona crea su clave, activa su huella y ve solo lo suyo');
  const usado = await abrir(ruta, CEL); await usado.getByLabel('Clave', { exact: true }).fill('clave-de-intruso'); await usado.getByLabel('Repite la clave').fill('clave-de-intruso'); await boton(usado, 'Guardar mi clave').click(); await usado.getByText('Este código ya no sirve').waitFor(); paso('el código sirve una sola vez');

  await salir(m); await boton(m, 'Entrar con huella o rostro').click(); await boton(m, 'Cortesías').first().waitFor(); paso('vuelve a entrar con la huella, sin clave');
  const barra = await abrir('/barra', { width: 1112, height: 800 }); await clave(barra, 'recepcion@clubdemo.test', 'desvelo-demo-2026'); await barra.getByText(/aquí no puedes ver nada/).first().waitFor(); await foto(barra, 'a5-otro-puesto'); paso('la puerta no abre la pantalla de barra');

  await d.reload(); const fila = d.locator('tr', { hasText: 'Marcela Díaz' }).first(); await fila.getByText('Con huella o rostro').waitFor(); await foto(d, 'a6-equipo'); await fila.getByRole('button', { name: 'Editar' }).click(); await boton(d, 'Dar un acceso nuevo').click(); await d.locator('button.rojo').first().click(); await d.getByAltText(/Marcela Díaz active/).waitFor();
  const v = await abrir('/', CEL); await clave(v, correo, 'clave-de-marcela'); await v.getByText('Correo o clave incorrectos.').waitFor(); paso('un acceso nuevo anula la clave anterior');
  const renueva = await m.evaluate(async (u) => { const k = Object.keys(localStorage).find((x) => x.endsWith('-auth-token')), t = JSON.parse(localStorage[k]); return (await fetch(`${u.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: u.llave, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: t.refresh_token }) })).status; }, { url: process.env.NEXT_PUBLIC_SUPABASE_URL, llave: process.env.NEXT_PUBLIC_SUPABASE_KEY });
  assert.ok(renueva >= 400 && renueva < 500, `la sesión anterior no se renueva: ${renueva}`); await salir(m); await boton(m, 'Entrar con huella o rostro').click(); await m.locator('.aviso.error, [role=alert]').first().waitFor(); assert.equal(await boton(m, 'Cortesías').count(), 0); await foto(m, 'a7-anulada'); paso('y también la huella anterior');
} catch (e) { let i = 0; for (const c of nav.contexts()) for (const p of c.pages()) await foto(p, `a-falla-${i++}`).catch(() => {}); console.error('✗', e.message.slice(0, 900)); process.exitCode = 1; }
await nav.close();
