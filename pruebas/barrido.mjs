// Abre todas las secciones del portal en un computador y un celular, y avisa de errores, textos rotos o pantallas que se desbordan.
// Requiere la base local sembrada y el portal. Uso: npm run barrido (PORTAL, CORREO y RUTA cambian el sitio, la cuenta y la página)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const K = process.env, URL_ = K.PORTAL ?? 'http://localhost:3000', RUTA = K.RUTA ?? '/', OUT = K.CAPTURAS ?? 'test-results'; mkdirSync(OUT, { recursive: true });
const nav = await chromium.launch(), fallas = [];
const recorrer = async (n, viewport) => {
  const ctx = await nav.newContext({ viewport, locale: 'es-CL', timezoneId: 'America/Santiago' }), p = await ctx.newPage(); p.setDefaultTimeout(10000); let donde = 'ingreso', vistas = 0;
  p.on('pageerror', (e) => fallas.push(`${n}, ${donde}: ${e.message.slice(0, 200)}`)); p.on('response', async (r) => { if (r.status() >= 400) fallas.push(`${n}, ${donde}: ${r.status()} ${new URL(r.url()).pathname} ${(await r.text().catch(() => '')).slice(0, 200)}`); });
  await p.goto(URL_ + RUTA); await p.getByLabel('Correo').fill(K.CORREO ?? 'admin@clubdemo.test'); await p.getByLabel('Clave', { exact: true }).fill('desvelo-demo-2026'); await p.getByRole('button', { name: 'Ingresar' }).click(); await p.getByRole('heading', { level: 1 }).first().waitFor(); await p.waitForTimeout(1200);
  const menu = p.locator('nav').first().locator('button'), total = await menu.count();
  const abre = p.locator('nav.inferior button[aria-expanded]');
  for (let i = 0; i < total; i++) {
    const b = menu.nth(i); donde = ((await b.textContent()) ?? '').trim(); if (!donde || /^(Salir|Abrir espejo)$/.test(donde)) continue;
    if (!(await b.isVisible())) { if (await abre.count()) { await abre.click(); await p.waitForTimeout(250); } if (!(await b.isVisible())) { const corto = p.locator('nav.inferior button').nth(i); if (await abre.count() || !(await corto.count())) continue; await corto.click(); await p.waitForTimeout(450); } }
    if (await b.isVisible()) await b.click(); await p.waitForTimeout(450); vistas++;
    const malo = await p.evaluate(() => { const t = document.querySelector('main')?.innerText ?? document.body.innerText; return [...document.querySelectorAll('.aviso.mal, .aviso.error')].filter((x) => x.offsetParent && !/^No hay una noche abierta/.test(x.innerText)).map((x) => `aviso "${x.innerText.slice(0, 120)}"`).concat(/\b(undefined|NaN|null|\[object)\b/.test(t) ? ['texto roto'] : [], document.documentElement.scrollWidth > innerWidth + 1 ? [`se desborda ${document.documentElement.scrollWidth - innerWidth} px`] : [], t.trim().length < 20 ? ['vacía'] : []); });
    for (const m of malo) fallas.push(`${n}, ${donde}: ${m}`); if (K.FOTOS) await p.screenshot({ path: `${OUT}/${n}-${String(vistas).padStart(2, '0')}.png` });
  }
  console.log(`✓ ${n}: ${vistas} secciones`); await ctx.close();
};
await Promise.all([recorrer('computador', { width: 1360, height: 900 }), recorrer('celular', { width: 390, height: 844 })]).catch((e) => fallas.push(e.message.slice(0, 400)));
await nav.close(); for (const f of new Set(fallas)) console.error('✗', f); if (fallas.length) process.exitCode = 1;
