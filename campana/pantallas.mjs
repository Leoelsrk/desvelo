// Saca de las demos ya construidas las pantallas reales que usan las animaciones: node campana/pantallas.mjs [app|local|fran]
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const dist = join(import.meta.dirname, '../demo/dist'), sale = join(import.meta.dirname, 'dist/pantallas'), tipo = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', woff2: 'font/woff2' }; mkdirSync(sale, { recursive: true });
const s = createServer(async (q, r) => { const u = q.url.split('?')[0], f = u.endsWith('/') ? u + 'index.html' : u; try { const b = await readFile(join(dist, f)); r.writeHead(200, { 'content-type': tipo[f.split('.').pop()] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const b = await chromium.launch(), abrir = async (cual, css) => { const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2.5, locale: 'es-CL', timezoneId: 'America/Santiago' }), p = await c.newPage(); p.setDefaultTimeout(15000); await p.goto(`http://127.0.0.1:${s.address().port}/${cual}/`); await p.locator('body[data-listo]').waitFor({ timeout: 40000 }); await p.addStyleTag({ content: css }); await p.evaluate(() => dispatchEvent(new Event('resize'))); return p; };
const foto = (p, n) => p.screenshot({ path: join(sale, `${n}.jpg`), type: 'jpeg', quality: 92 }).then(() => console.log('✓', n));
const app = async () => {
  const p = await abrir('app', '.texto{height:0!important;overflow:hidden}'), T = p.locator('#telefono'), bt = (n) => T.getByRole('button', { name: n }), g = (n) => p.locator('.guia button', { hasText: n }).evaluate((x) => x.click()), tab = (n) => T.getByRole('tab', { name: n }).click();
  await g('Usar perfil'); await bt(/Comprar entrada/).first().click(); await T.getByTestId('qr').waitFor(); await g('Que me escaneen'); await T.getByText(/Estás adentro/).waitFor(); await g('Tomarme la foto'); await T.getByText('Tu match está activo').waitFor(); await p.waitForTimeout(7000); await foto(p, 'foto');
  await bt('Publicar en mi Instagram').click(); await T.getByLabel('Vista previa de tu historia').waitFor(); await p.waitForTimeout(600); await foto(p, 'historia'); await bt('Volver a mi foto').click(); await bt('Ver quién está esta noche').click(); await bt('Dar like').waitFor(); while (!(await T.getByText(/^(Cami|Fran|Isi), \d\d$/).first().isVisible())) { await T.getByRole('button', { name: 'Pasar', exact: true }).click(); await p.waitForTimeout(700); }
  await p.waitForTimeout(6000); await foto(p, 'explorar'); await bt('Dar like').click(); await T.getByText('¡Es un match!').waitFor(); await p.waitForTimeout(7000); await foto(p, 'match');
  await bt('Volver').click(); await tab('Noche'); await bt('Reservar mesa').last().click(); await bt(/^VIP 1, VIP, libre/).click(); for (let i = 0; i < 4; i++) await bt('Una persona más').click(); await bt('Cumpleaños').click(); await bt(/^Pagar abono/).click(); await T.getByText('Reserva confirmada').waitFor(); await p.waitForTimeout(1000); await foto(p, 'mesa');
};
// La miniserie de Fran: la misma demo, abierta con su cuenta. Javi le da like antes, desde la suya, para que el match sea de verdad.
const fran = async () => {
  const p = await abrir('app', '.texto{height:0!important;overflow:hidden}'), T = p.locator('#telefono'), bt = (n, exact) => T.getByRole('button', { name: n, exact }), tab = (n) => T.getByRole('tab', { name: n }).click(), pasar = async () => { await bt('Pasar', true).click(); await p.waitForTimeout(800); };
  // Los dos salieron en grupo, pero vienen a bailar: así la app les propone un baile y no juntar los grupos.
  const quiereBailar = async (...n) => { await tab('Perfil'); await bt(/^Qué buscas esta noche/).click(); for (const x of [...n, 'Bailar y pasarlo bien']) await bt(x, true).click(); await p.waitForTimeout(900); };
  const entrar = async (tel) => { await bt('Continuar con mi teléfono').click().catch(() => {}); await T.getByLabel('Tu teléfono').fill(tel); await bt('Enviarme un código').click(); await T.getByLabel(/Código enviado/).fill('123456'); await bt('Entrar', true).click(); await T.getByRole('tab', { name: 'Perfil' }).waitFor(); }, ve = (n) => T.getByText(new RegExp(`^${n}, \\d\\d$`)).first().isVisible();
  await bt('Continuar con mi teléfono').waitFor(); await p.waitForTimeout(800); await foto(p, 'llegada');
  await entrar('9 0000 0005'); await tab('Explorar'); await bt('Dar like').waitFor(); while (!(await ve('Fran'))) await pasar(); await bt('Dar like').click(); await p.waitForTimeout(1200);
  await quiereBailar(); await bt(/^Sobre ti/).click(); await T.getByLabel(/^Tu frase/).fill('Salí con mis amigos, pero busco con quién bailar.'); await bt(/^Guardar/).first().click(); await p.waitForTimeout(900);
  await bt(/^Privacidad y cuenta/).click(); await bt('Cerrar sesión').click(); await p.waitForTimeout(600); await entrar('9 0000 0004');
  await quiereBailar('En grupo');
  await tab('Noche'); await bt(/Ver o compartir mi foto/).click(); await T.getByText('Tu match está activo').waitFor(); await p.waitForTimeout(7000); await foto(p, 'fran-foto'); await bt('Ver quién está esta noche').click();
  await bt('Dar like').waitFor(); const falta = new Set(['Diego', 'Javi']); for (let i = 0; i < 12 && falta.size; i++) { for (const n of falta) if (await ve(n)) { await p.waitForTimeout(500); await foto(p, `fran-${n.toLowerCase()}`); falta.delete(n); } if (falta.size) await pasar(); }
  if (!(await ve('Javi'))) { while (!(await bt('Volver a ver a quienes pasé').isVisible())) await pasar(); await bt('Volver a ver a quienes pasé').click(); await bt('Dar like').waitFor(); while (!(await ve('Javi'))) await pasar(); }
  await bt('Dar like').click(); await T.getByText('¡Es un match!').waitFor(); await p.waitForTimeout(7000); await foto(p, 'fran-match');
};
const local = async () => {
  const p = await abrir('local', '#mando{position:absolute;opacity:0;pointer-events:none;height:0;padding:0!important;overflow:hidden}'), L = p.locator('#local'), ver = async (n) => { await p.locator('#mando button', { hasText: n }).first().evaluate((x) => x.click()); await p.waitForTimeout(600); }, huella = async () => { await L.getByRole('button', { name: 'Entrar con huella o rostro' }).click(); await p.getByText(/pediría tu huella/).waitFor(); await p.getByText(/pediría tu huella/).waitFor({ state: 'detached' }); await p.waitForTimeout(900); };
  await huella(); await L.getByText('personas adentro').waitFor(); await foto(p, 'resumen'); await ver('Barra'); await huella(); await L.locator('.ped').first().waitFor(); await L.locator('.ped').first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await foto(p, 'barra');
};
const quien = { app, local, fran }[process.argv[2]]; await (quien ? quien() : Promise.all([app(), local(), fran()])).catch((e) => { console.log('✗', e.message.slice(0, 500)); process.exitCode = 1; }); await b.close(); s.close();
