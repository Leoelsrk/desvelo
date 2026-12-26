// Prepara y revisa una publicación con los datos de .env.publicacion. Se puede repetir sin duplicar nada.
//   npm run publicar            imprime las variables para cada sitio, crea el primer local y programa las tareas
//   npm run publicar:revisar    no cambia nada: comprueba lo que ya está en internet
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
const e = process.env, revisar = process.argv.includes('--revisar'), ensayoLocal = process.argv.includes('--local');
const salir = (t) => { console.error('✗ ' + t); process.exit(1); };
for (const k of ['APP_URL', 'PORTAL_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'CRON_SECRET']) if (!e[k] || e[k] === 'https://') salir(`Falta ${k} en .env.publicacion`);
for (const k of ['APP_URL', 'PORTAL_URL', 'SUPABASE_URL']) {
  let u; try { u = new URL(e[k]); } catch { salir(`${k} no es una dirección válida`); }
  if (u.origin !== e[k]) salir(`${k} debe ser solo la dirección, sin barra ni ruta: ${u.origin}`);
  if (!ensayoLocal && u.protocol !== 'https:') salir(`${k} debe usar https: sin eso no funcionan la cámara ni las sesiones`);
}
if (e.APP_URL === e.PORTAL_URL) salir('La app y el portal deben tener direcciones distintas');
if (!['si', 'no'].includes(e.PAGO_SIMULADO)) salir('PAGO_SIMULADO debe ser si o no');
if (e.CRON_SECRET.length < 24) salir('CRON_SECRET debe tener al menos 24 caracteres');
const secreta = (k) => k.startsWith('sb_secret_') || (() => { try { return JSON.parse(Buffer.from(k.split('.')[1], 'base64url')).role === 'service_role'; } catch { return false; } })();
if (secreta(e.SUPABASE_PUBLISHABLE_KEY)) salir('SUPABASE_PUBLISHABLE_KEY tiene la clave secreta. Quedaría a la vista de todos.');
if (!secreta(e.SUPABASE_SECRET_KEY)) salir('SUPABASE_SECRET_KEY no parece ser la clave secreta');
const opc = { auth: { persistSession: false, autoRefreshToken: false } };
const root = createClient(e.SUPABASE_URL, e.SUPABASE_SECRET_KEY, opc), anon = createClient(e.SUPABASE_URL, e.SUPABASE_PUBLISHABLE_KEY, opc);
const ok = async (p) => { const { data, error } = await p; if (error) throw new Error(error.message); return data; };

async function preparar() {
  const bloque = (t, o) => console.log(`\n${t}\n` + Object.entries(o).map(([k, v]) => `  ${k}=${v}`).join('\n'));
  bloque('Variables del sitio de la APP (carpeta apps/movil):', { EXPO_PUBLIC_SUPABASE_URL: e.SUPABASE_URL, EXPO_PUBLIC_SUPABASE_KEY: e.SUPABASE_PUBLISHABLE_KEY, EXPO_PUBLIC_PAGO_SIMULADO: e.PAGO_SIMULADO });
  bloque('Variables del sitio del PORTAL (carpeta apps/portal):', { NEXT_PUBLIC_SUPABASE_URL: e.SUPABASE_URL, NEXT_PUBLIC_SUPABASE_KEY: e.SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_APP_URL: e.APP_URL, SUPABASE_SECRET_KEY: '(la de .env.publicacion)', CRON_SECRET: '(el de .env.publicacion)', ANTHROPIC_API_KEY: '(opcional, para el asistente: ver docs/PUBLICAR.md)' });
  await ok(root.rpc('configurar_publicacion', { p_portal: e.PORTAL_URL, p_secreto: e.CRON_SECRET, p_pagos_simulados: e.PAGO_SIMULADO === 'si' }))
    .catch((x) => salir(`La base no respondió como se esperaba (${x.message}). ¿Ya corriste "npx supabase db push --remote"?`));
  console.log('\n✓ Tareas automáticas programadas cada 10 minutos');
  const hay = await ok(root.from('locales').select('nombre, codigo'));
  if (hay.length) return console.log(`✓ Ya existe ${hay.map((l) => `${l.nombre} (${e.APP_URL}/l/${l.codigo})`).join(', ')}`);
  for (const k of ['LOCAL_NOMBRE', 'LOCAL_CONTACTO', 'ADMIN_NOMBRE', 'ADMIN_CORREO']) if (!e[k]) salir(`Falta ${k} para crear el primer local`);
  const clave = randomBytes(12).toString('base64url');
  const { user } = await ok(root.auth.admin.createUser({ email: e.ADMIN_CORREO, password: clave, email_confirm: true }));
  let local;
  try {
    local = await ok(root.from('locales').insert({ nombre: e.LOCAL_NOMBRE, direccion: e.LOCAL_DIRECCION || null, contacto: e.LOCAL_CONTACTO }).select('id, codigo').single());
    await ok(root.from('reglas_likes').insert({ local_id: local.id }));
    await ok(root.from('estaciones').insert({ local_id: local.id, nombre: 'Barra 1' }));
    await ok(root.from('zonas').insert(['Entrada', 'Barra', 'Pista'].map((nombre) => ({ local_id: local.id, nombre }))));
    await ok(root.from('equipo').insert({ local_id: local.id, user_id: user.id, nombre: e.ADMIN_NOMBRE, rol: 'admin' }));
  } catch (x) { if (local) await root.from('locales').delete().eq('id', local.id); await root.auth.admin.deleteUser(user.id); throw x; } // nada a medias
  console.log(`✓ ${e.LOCAL_NOMBRE} creado: ${e.APP_URL}/l/${local.codigo}\n\nIngreso al portal, se muestra solo esta vez. Guárdalo ahora:\n  ${e.ADMIN_CORREO}\n  ${clave}`);
}

async function comprobar() {
  let mal = 0;
  const p = async (t, f) => { try { const r = await f(); console.log(r ? `! ${t}: ${r}` : `✓ ${t}`); } catch (x) { mal++; console.log(`✗ ${t}: ${x.message}`); } };
  const pide = (c, t) => { if (!c) throw new Error(t); };
  const traer = (u, o) => fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(15000), ...o });
  // Junta los .js que carga una página, para ver con qué variables se compiló.
  const codigo = async (base, extra = []) => {
    const html = await (await traer(base)).text(), rutas = [...html.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)].map((m) => m[1]);
    pide(rutas.length, 'la página no carga código; revisa que el sitio sea público y no pida contraseña');
    return (await Promise.all([...new Set([...rutas, ...extra])].map(async (r) => (await traer(new URL(r, base))).text()))).join('\n');
  };
  const est = await ok(root.rpc('estado_publicacion')).catch((x) => salir(`No se pudo consultar la base: ${x.message}`));
  const [local] = await ok(root.from('locales').select('codigo, nombre').order('creado').limit(1));
  let app = '', portal = '';
  await p('App en línea', async () => { app = await codigo(e.APP_URL); pide(app.includes(e.SUPABASE_URL), 'se compiló con otra dirección de Supabase; corrige las variables y vuelve a desplegar'); });
  await p('El QR abre la app', async () => { pide(local, 'todavía no hay un local; corre npm run publicar'); const r = await traer(`${e.APP_URL}/l/${local.codigo}`); pide(r.ok && /id="root"/.test(await r.text()), `la ruta /l/… responde ${r.status}; falta la regla que la envía a index.html`); });
  await p('Portal en línea y con la dirección de la app', async () => { portal = await codigo(e.PORTAL_URL); pide(portal.includes(e.SUPABASE_URL), 'se compiló con otra dirección de Supabase'); pide(portal.includes(e.APP_URL), 'NEXT_PUBLIC_APP_URL no coincide con APP_URL: el afiche saldría con la dirección equivocada'); });
  await p('La clave secreta no está a la vista', async () => { pide(app && portal, 'no se pudo leer el código de los dos sitios'); pide(![app, portal].some((t) => t.includes(e.SUPABASE_SECRET_KEY) || t.includes(e.CRON_SECRET)), '¡está publicada! Cámbiala ahora en Supabase y quítala de las variables públicas'); });
  await p('Tarea de limpieza protegida y funcionando', async () => {
    const r1 = await traer(`${e.PORTAL_URL}/api/tareas`); pide(r1.status === 401, `sin secreto responde ${r1.status}, debería ser 401`);
    const r2 = await traer(`${e.PORTAL_URL}/api/tareas`, { headers: { authorization: `Bearer ${e.CRON_SECRET}` } }); pide(r2.ok, `con el secreto responde ${r2.status}; revisa CRON_SECRET y SUPABASE_SECRET_KEY en el portal`); });
  await p('La base llama a la tarea', async () => { pide(est.programada && est.portal === e.PORTAL_URL, 'no está programada para este portal; corre npm run publicar'); if (est.respuesta === null) return 'aún no hay respuesta registrada; repite en 10 minutos'; pide(est.respuesta === 200, `el portal le respondió ${est.respuesta}; corre npm run publicar con el portal ya en línea`); });
  await p('Datos cerrados para quien no tiene sesión', async () => { for (const t of ['perfiles', 'pedidos', 'mensajes', 'locales', 'equipo']) { const { data } = await anon.from(t).select('*').limit(1); pide(!data?.length, `la tabla ${t} se puede leer`); } });
  await p('Ingreso por teléfono activo', async () => { const s = await (await traer(`${e.SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: e.SUPABASE_PUBLISHABLE_KEY } })).json(); pide(s.external?.phone && !s.disable_signup, 'activa Phone y los registros nuevos en Supabase → Authentication'); pide(!s.phone_autoconfirm, 'activa la confirmación del teléfono: hoy se aceptan números sin verificar'); pide(!s.external.anonymous_users, 'desactiva los ingresos anónimos'); });
  await p('Sin cuentas de demostración', async () => pide(!est.cuentas_demo, `hay ${est.cuentas_demo}; su clave es pública en el repositorio`));
  await p('Modo de pago', async () => { pide(est.pagos_simulados === (e.PAGO_SIMULADO === 'si'), 'la base y .env.publicacion no coinciden; corre npm run publicar'); return est.pagos_simulados ? 'SIMULADO. Sirve para ensayar; no lo uses con público que deba pagar' : 'apagado. Solo funcionan las entradas liberadas; la barra no puede vender hasta conectar una pasarela'; });
  console.log(mal ? `\n${mal} por corregir.` : '\nTodo en orden. Falta lo que solo se ve con un teléfono: recibir el SMS y probar la cámara.');
  process.exitCode = mal ? 1 : 0;
}
await (revisar ? comprobar() : preparar()).catch((x) => salir(x.message));
