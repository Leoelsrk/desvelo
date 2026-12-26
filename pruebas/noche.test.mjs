// Recorre una noche completa contra Supabase local, con sesiones reales y sus permisos.
// Cada corrida crea su propio local: no toca los datos de la demo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

const { SUPABASE_URL: URL_, SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SECRET_KEY: SEC, SUPABASE_DB_URL: DB } = process.env;
assert.match(URL_ ?? '', /127\.0\.0\.1|localhost/, 'Las pruebas solo corren en local');
const nuevo = (k) => createClient(URL_, k, { auth: { persistSession: false, autoRefreshToken: false } });
const root = nuevo(SEC);
const db = new pg.Client(DB);
const q = async (t, v) => (await db.query(t, v)).rows;
const uno = async (t, v) => (await q(t, v))[0];
const rpc = async (c, f, a) => { const { data, error } = await c.rpc(f, a); if (error) throw new Error(error.message, { cause: f }); return data; };
const falla = (p, re) => assert.rejects(p, (e) => { assert.match(e.message, re); return true; });
const jpg = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' });
const run = randomUUID().slice(0, 8);

const S = {}; // sesiones
const id = {};
let numero = Math.floor(Math.random() * 9e6);
async function sesion(clave, conTelefono = true) {
  const email = `${clave}-${run}@prueba.test`, password = 'prueba-segura-1';
  const { data, error } = await root.auth.admin.createUser({ email, password, email_confirm: true, ...(conTelefono && { phone: '5698' + String(numero++).padStart(7, '0'), phone_confirm: true }) });
  if (error) throw error;
  id[clave] = data.user.id; S[clave] = nuevo(PUB);
  const r = await S[clave].auth.signInWithPassword({ email, password });
  if (r.error) throw r.error;
}
async function entrar(p) {
  const r = await rpc(S[p], 'obtener_entrada', { p_noche: id.noche });
  if (r.pago_id) await rpc(S[p], 'pagar_simulado', { p_pago: r.pago_id });
  id[`ent_${p}`] = r.entrada_id;
  const { qr } = await rpc(S[p], 'qr_entrada', { p_entrada: r.entrada_id });
  await rpc(S.recepcion, 'puerta_escanear', { p_qr: qr });
  return rpc(S.recepcion, 'puerta_confirmar', { p_entrada: r.entrada_id });
}
const pedir = async (p, items, match = null) => {
  const r = await rpc(S[p], 'crear_pedido', { p_items: items, p_match: match });
  if (r.monto > 0) await rpc(S[p], 'pagar_simulado', { p_pago: r.pago_id });
  return r;
};
const alistar = async (ped) => { await rpc(S.barra, 'barra_avanzar', { p_pedido: ped }); await rpc(S.barra, 'barra_avanzar', { p_pedido: ped }); };
const espejo = async (p) => {
  const s = await rpc(S.totem, 'espejo_iniciar', { p_qr: (await rpc(S[p], 'qr_entrada', { p_entrada: id[`ent_${p}`] })).qr }), ruta = `${s.carpeta}/foto.jpg`;
  assert.equal((await S.totem.storage.from('fotos').upload(ruta, jpg())).error, null);
  return rpc(S.totem, 'espejo_publicar', { p_sesion: s.sesion, p_ruta: ruta, p_visibilidad: 'todos', p_acepto: true });
};
const likes = async (p) => (await rpc(S[p], 'mi_noche')).likes;

before(async () => {
  await db.connect();
  await q(`update privado.config set valor = 'si' where clave = 'pagos_simulados'`);
  id.local = (await uno(`insert into locales (nombre, aforo) values ($1, 4) returning id`, ['Prueba ' + run])).id;
  id.otro = (await uno(`insert into locales (nombre) values ('Otro local') returning id`)).id;
  await q(`insert into reglas_likes (local_id) values ($1),($2)`, [id.local, id.otro]);
  await q(`insert into estaciones (local_id, nombre) values ($1,'Barra 1')`, [id.local]);
  id.zona = (await uno(`insert into zonas (local_id, nombre) values ($1,'Pista') returning id`, [id.local])).id;
  id.noche = (await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1,'Noche', now()-interval '1 hour', now()+interval '3 hours', 8000) returning id`, [id.local])).id;
  id.pisco = (await uno(`insert into insumos (local_id,nombre,unidad,stock) values ($1,'Pisco','ml',900) returning id`, [id.local])).id;
  id.sour = (await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Pisco sour','Tragos',5500,true) returning id`, [id.local])).id;
  id.agua = (await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Agua','Sin alcohol',1500,false) returning id`, [id.local])).id;
  id.mock = (await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Mocktail','Sin alcohol',4000,false) returning id`, [id.local])).id;
  await q(`insert into recetas values ($1,$2,90)`, [id.sour, id.pisco]);
  const roles = ['admin', 'recepcion', 'barra', 'seguridad', 'totem'], gente = ['ana', 'beto', 'caro', 'dani', 'eva', 'fito'];
  await Promise.all([...roles, 'ajeno', ...gente].map(sesion));
  for (const r of roles) await q(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,$3,$3)`, [id.local, id[r], r]);
  await q(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,'ajeno','admin')`, [id.otro, id.ajeno]);
  for (const p of gente) await rpc(S[p], 'guardar_perfil', { p: { nombre: p, nacimiento: '2000-05-05' } });
});
after(async () => {
  await q(`delete from locales where grupo in (select grupo from locales where id in ($1,$2)) or id in ($1,$2)`, [id.local, id.otro]);
  await q(`delete from locales where nombre = 'Sala Uno' and grupo in (select id from clientes where nombre = 'Productora Nueva')`);
  await q(`delete from auth.users where email like $1`, [`%-${run}@prueba.test`]);
  await q(`delete from clientes c where not exists (select 1 from locales where grupo = c.id) and (nombre ~ '^(Prueba|Mesas|Reservado|Correcciones) [0-9a-f]{8}$' or nombre in ('Otro local', 'Productora Nueva'))`);
  await db.end();
});

test('teléfono y código abren sesión', async () => {
  const c = nuevo(PUB);
  const a = await c.auth.signInWithOtp({ phone: '+56900000099' }); assert.equal(a.error, null);
  const b = await c.auth.verifyOtp({ phone: '+56900000099', token: '123456', type: 'sms' }); assert.equal(b.error, null);
  await falla(rpc(c, 'guardar_perfil', { p: { nombre: 'Menor', nacimiento: `${new Date().getFullYear() - 17}-01-01` } }), /mayores de 18/);
});

test('sin teléfono confirmado no hay perfil de asistente', async () => {
  await sesion('correo', false);
  await falla(rpc(S.correo, 'guardar_perfil', { p: { nombre: 'Correo', nacimiento: '2000-05-05' } }), /confirma tu teléfono/);
});

test('publicación: solo la clave secreta la configura, y la tarea cierra noches vencidas', async () => {
  for (const f of ['configurar_publicacion', 'estado_publicacion']) for (const c of [nuevo(PUB), S.admin]) assert.ok((await c.rpc(f, f === 'estado_publicacion' ? {} : { p_portal: 'https://x.test', p_secreto: 'x'.repeat(30), p_pagos_simulados: true })).error, f);
  assert.equal((await rpc(root, 'estado_publicacion')).programada, true);
  const n = await uno(`insert into noches (local_id,nombre,abre,cierra) values ($1,'Vencida',now()-interval '9 hours',now()-interval '4 hours') returning id`, [id.otro]);
  await q('select privado.tarea_periodica()'); assert.ok((await uno('select cerrada_en from noches where id=$1', [n.id])).cerrada_en);
});

test('sin sesión no hay acceso, y las tablas no se escriben directo', async () => {
  const anon = nuevo(PUB);
  for (const t of ['perfiles', 'pedidos', 'likes', 'matches', 'mensajes', 'pagos', 'equipo']) {
    const { data, error } = await anon.from(t).select('*'); assert.ok(error || data.length === 0, t);
  }
  assert.ok((await anon.rpc('mi_noche')).error);
  assert.ok((await S.ana.from('likes_movimientos').insert({ noche_id: id.noche, user_id: id.ana, tipo: 'pedido', cantidad: 99 })).error);
  assert.ok((await S.ana.rpc('confirmar_pago', { p_pago: randomUUID(), p_proveedor: 'x', p_referencia: 'x' })).error);
  assert.deepEqual((await S.ana.from('perfiles').select('user_id')).data, [{ user_id: id.ana }]);
});

test('QR del local: sin sesión muestra solo sus noches vigentes, y nada más', async () => {
  const anon = nuevo(PUB); const { codigo } = await uno('select codigo from locales where id=$1', [id.local]);
  const r = await rpc(anon, 'local_por_codigo', { p_codigo: codigo.toUpperCase() });
  assert.deepEqual(Object.keys(r).sort(), ['codigo', 'direccion', 'formato', 'instagram', 'noches', 'nombre']);
  assert.deepEqual(r.noches.map((n) => n.id), [id.noche]); assert.deepEqual(Object.keys(r.noches[0]).sort(), ['abre', 'acceso', 'cierra', 'descripcion', 'id', 'imagen', 'nombre', 'precio', 'zona']);
  assert.equal(await rpc(anon, 'local_por_codigo', { p_codigo: 'noexiste' }), null);
  assert.ok((await anon.rpc('noches_disponibles')).error); assert.ok((await anon.rpc('obtener_entrada', { p_noche: id.noche })).error); assert.ok((await anon.from('locales').select('codigo')).error);
  assert.ok((await S.admin.from('locales').update({ codigo: 'otrocodigo' }).eq('id', id.local)).error, 'el código no se cambia: los afiches ya están impresos');
  assert.equal((await rpc(S.ana, 'noches_disponibles')).find((n) => n.id === id.noche).local_codigo, codigo);
});

test('puerta: QR rotativo, roles, un solo uso y likes de ingreso', async () => {
  await falla(rpc(S.ana, 'explorar'), /modo noche/);
  const r = await rpc(S.ana, 'obtener_entrada', { p_noche: id.noche });
  assert.equal(r.monto, 8000);
  await falla(rpc(S.ana, 'qr_entrada', { p_entrada: r.entrada_id }), /No encontramos/);
  await falla(rpc(S.beto, 'pagar_simulado', { p_pago: r.pago_id }), /no encontrado/);
  await rpc(S.ana, 'pagar_simulado', { p_pago: r.pago_id });
  id.ent_ana = r.entrada_id;
  const { qr } = await rpc(S.ana, 'qr_entrada', { p_entrada: r.entrada_id });
  const [a, e, w, f] = qr.split('.');
  await falla(rpc(S.recepcion, 'puerta_escanear', { p_qr: [a, e, +w + 1, f].join('.') }), /no es una entrada/);
  const vieja = `DE1.${e}.${+w - 2}`; const { f: firma } = await uno(`select privado.firmar($1) f`, [vieja]);
  await falla(rpc(S.recepcion, 'puerta_escanear', { p_qr: `${vieja}.${firma}` }), /venció/);
  await falla(rpc(S.barra, 'puerta_escanear', { p_qr: qr }), /rol/);
  await falla(rpc(S.ajeno, 'puerta_escanear', { p_qr: qr }), /rol/);
  await falla(rpc(S.recepcion, 'puerta_confirmar', { p_entrada: r.entrada_id }), /escanear/);
  await falla(rpc(S.totem, 'espejo_iniciar', { p_qr: qr }), /recepción/);
  assert.equal((await rpc(S.recepcion, 'puerta_escanear', { p_qr: qr })).nombre, 'ana');
  assert.equal((await rpc(S.recepcion, 'puerta_confirmar', { p_entrada: r.entrada_id })).likes, 10);
  await falla(rpc(S.recepcion, 'puerta_confirmar', { p_entrada: r.entrada_id }), /ya se usó/);
  assert.equal(await likes('ana'), 10);
  for (const p of ['beto', 'caro', 'dani', 'eva']) await entrar(p);
  // El aforo es 4 y entraron 5: se avisa en pantalla, nunca se impide.
});

test('espejo: consentimiento, primera foto válida y 5 likes una sola vez', async () => {
  const publicar = async (acepto, vis = 'todos') => {
    const { qr } = await rpc(S.ana, 'qr_entrada', { p_entrada: id.ent_ana });
    const s = await rpc(S.totem, 'espejo_iniciar', { p_qr: qr });
    const ruta = `${s.carpeta}/foto.jpg`;
    assert.ok((await S.ana.storage.from('fotos').upload(ruta, jpg())).error, 'el asistente no puede subir como espejo');
    assert.equal((await S.totem.storage.from('fotos').upload(ruta, jpg())).error, null);
    return { ruta, ...(await rpc(S.totem, 'espejo_publicar', { p_sesion: s.sesion, p_ruta: ruta, p_visibilidad: vis, p_acepto: acepto })) };
  };
  await falla(publicar(false), /consentimiento/);
  const p = await publicar(true); assert.equal(p.likes, 5); assert.equal(await likes('ana'), 15);
  assert.equal((await rpc(S.beto, 'explorar')).length, 0, 'sin foto propia no se ve a nadie'); assert.equal((await rpc(S.beto, 'mi_noche')).match_activo, false);
  await espejo('beto'); assert.equal((await rpc(S.beto, 'mi_noche')).match_activo, true);
  const cartas = await rpc(S.beto, 'explorar'); assert.deepEqual(cartas.map((x) => x.user_id), [id.ana], 'solo aparece quien tiene foto de esta noche'); const ana = cartas[0];
  assert.equal(ana.fotos[0].tipo, 'espejo');
  assert.equal((await S.beto.storage.from('fotos').createSignedUrl(p.ruta, 60)).error, null);
  assert.ok((await S.fito.storage.from('fotos').createSignedUrl(p.ruta, 60)).error, 'quien no entró no la ve');
  assert.ok((await S.admin.storage.from('fotos').createSignedUrl(p.ruta, 60)).error, 'administración no la ve sin denuncia');
  await rpc(S.ana, 'visibilidad_espejo', { p_visibilidad: 'matches' });
  assert.ok((await S.beto.storage.from('fotos').createSignedUrl(p.ruta, 60)).error, 'solo matches');
  await rpc(S.ana, 'quitar_foto', { p_foto: (await rpc(S.ana, 'mi_noche')).espejo.id });
  assert.equal(await likes('ana'), 15, 'quitar la foto no descuenta');
  assert.equal((await publicar(true)).likes, 0, 'el bono es una vez por noche');
  assert.equal((await q(`select 1 from consentimientos where user_id=$1 and tipo='espejo' and revocado_en is null`, [id.ana])).length, 1);
});

test('la foto del espejo activa el match, y el local puede apagar esa exigencia', async () => {
  await falla(rpc(S.caro, 'dar_like', { p_user: id.ana }), /espejo mágico/);
  await falla(rpc(S.ana, 'dar_like', { p_user: id.caro }), /ya no está disponible/);
  assert.equal((await S.admin.from('locales').update({ match_con_espejo: false }).eq('id', id.local).select()).data.length, 1);
  assert.equal((await rpc(S.caro, 'mi_noche')).match_activo, true); assert.equal((await rpc(S.caro, 'explorar')).length, 4);
  await S.recepcion.from('locales').update({ match_con_espejo: true }).eq('id', id.local); assert.equal((await rpc(S.caro, 'mi_noche')).match_activo, true, 'solo administración lo cambia');
  await S.admin.from('locales').update({ match_con_espejo: true }).eq('id', id.local); assert.equal((await rpc(S.caro, 'explorar')).length, 0);
  for (const p of ['caro', 'dani', 'eva']) await espejo(p);
  assert.equal((await rpc(S.caro, 'explorar')).length, 4);
});

test('galería: máximo 4 y no se ve hasta que la aprueban', async () => {
  const subir = async (n) => { const ruta = `galeria/${id.beto}/${n}.jpg`; assert.equal((await S.beto.storage.from('fotos').upload(ruta, jpg())).error, null); return rpc(S.beto, 'agregar_foto', { p_ruta: ruta }); };
  assert.ok((await S.beto.storage.from('fotos').upload(`galeria/${id.ana}/x.jpg`, jpg())).error);
  const f = await subir(1);
  const ve = async () => (await rpc(S.ana, 'explorar')).find((c) => c.user_id === id.beto).fotos.length;
  assert.equal(await ve(), 1, 'solo la del espejo');
  await falla(rpc(S.ajeno, 'moderar_foto', { p_foto: f, p_aprobar: true }), /rol/);
  await rpc(S.admin, 'moderar_foto', { p_foto: f, p_aprobar: true });
  assert.equal(await ve(), 2);
  for (const n of [2, 3, 4]) await subir(n);
  await falla(subir(5), /hasta 4/);
});

test('datos sensibles: exigen consentimiento, filtran en ambos sentidos y se borran', async () => {
  await falla(rpc(S.caro, 'guardar_sensibles', { p_situacion: 'Soltero/a', p_genero: 'Mujer', p_mostrar: 'Mujeres', p_acepto: false }), /consentimiento/);
  assert.match(await rpc(S.caro, 'texto_consentimiento', { p_tipo: 'sensibles' }), /datos sensibles/);
  await rpc(S.caro, 'guardar_sensibles', { p_situacion: 'Soltero/a', p_genero: 'Mujer', p_mostrar: 'Mujeres', p_acepto: true });
  assert.equal((await rpc(S.caro, 'explorar')).length, 0);
  assert.ok(!(await rpc(S.ana, 'explorar')).some((c) => c.user_id === id.caro));
  await rpc(S.caro, 'borrar_sensibles');
  assert.ok((await rpc(S.ana, 'explorar')).some((c) => c.user_id === id.caro));
});

test('likes y match, también con likes cruzados al mismo tiempo', async () => {
  assert.equal((await rpc(S.ana, 'dar_like', { p_user: id.beto })).match_id, null);
  await falla(rpc(S.ana, 'dar_like', { p_user: id.beto }), /Ya le diste/);
  id.match = (await rpc(S.beto, 'dar_like', { p_user: id.ana })).match_id; assert.ok(id.match);
  const r = await Promise.all([rpc(S.caro, 'dar_like', { p_user: id.dani }), rpc(S.dani, 'dar_like', { p_user: id.caro })]);
  assert.equal(r.filter((x) => x.match_id).length, 1);
  await q(`insert into likes_movimientos (noche_id,user_id,tipo,cantidad) values ($1,$2,'gasto',-14)`, [id.noche, id.dani]);
  await falla(rpc(S.dani, 'dar_like', { p_user: id.eva }), /sin likes/);
  await rpc(S.ana, 'enviar_mensaje', { p_match: id.match, p_texto: 'Hola' });
  assert.equal((await S.beto.from('mensajes').select('texto')).data[0].texto, 'Hola');
  assert.equal((await S.caro.from('mensajes').select('texto').eq('match_id', id.match)).data.length, 0);
  await falla(rpc(S.caro, 'enviar_mensaje', { p_match: id.match, p_texto: 'x' }), /disponible/);
  await rpc(S.ana, 'elegir_zona', { p_match: id.match, p_zona: id.zona });
  assert.equal((await rpc(S.beto, 'mis_matches'))[0].su_zona, 'Pista');
});

test('pedido: QR de retiro entrega, da likes por pedido y descuenta inventario, una vez', async () => {
  const antes = await likes('ana');
  const { pedido_id: p, monto } = await pedir('ana', [{ producto_id: id.sour, cantidad: 3 }]);
  assert.equal(monto, 16500);
  await falla(rpc(S.ana, 'qr_retiro', { p_pedido: p }), /listo/);
  await alistar(p);
  await falla(rpc(S.beto, 'qr_retiro', { p_pedido: p }), /listo/);
  const qr = await rpc(S.ana, 'qr_retiro', { p_pedido: p });
  await falla(rpc(S.recepcion, 'barra_entregar', { p_qr: qr }), /rol/);
  await falla(rpc(S.barra, 'barra_entregar', { p_qr: qr.slice(0, -1) + (qr.endsWith('0') ? '1' : '0') }), /no es de un pedido/);
  const doble = await Promise.allSettled([rpc(S.barra, 'barra_entregar', { p_qr: qr }), rpc(S.barra, 'barra_entregar', { p_qr: qr })]);
  assert.equal(doble.filter((d) => d.status === 'fulfilled').length, 1);
  assert.equal(await likes('ana'), antes + 3, '3 tragos dan lo mismo que 1 agua');
  assert.equal(Number((await uno(`select stock from insumos where id=$1`, [id.pisco])).stock), 630);
});

test('tope de likes, descuentos y bono de promoción', async () => {
  const promo = { local_id: id.local, tipo: 'promocion', titulo: 'Mocktails', desde: new Date(Date.now() - 6e4), hasta: new Date(Date.now() + 36e5), estado: 'activa' };
  assert.ok((await S.barra.from('promociones').insert({ ...promo, producto_id: id.mock })).error);
  assert.ok((await S.admin.from('promociones').insert({ ...promo, promueve_alcohol: true, likes_bono: 5 })).error, 'no se premia alcohol');
  assert.ok((await S.admin.from('promociones').insert({ ...promo, tipo: 'campana', marca: 'X' })).error, 'campaña sin revisión legal');
  assert.equal((await S.admin.from('promociones').insert({ ...promo, producto_id: id.mock, descuento_pct: 25, likes_bono: 2 })).error, null);
  const entregar = async (items) => { const r = await pedir('ana', items); await alistar(r.pedido_id); return { ...r, ...(await rpc(S.barra, 'barra_entregar', { p_qr: await rpc(S.ana, 'qr_retiro', { p_pedido: r.pedido_id }) })) }; };
  const m = await entregar([{ producto_id: id.mock, cantidad: 1 }]); assert.equal(m.monto, 3000); assert.equal(m.likes, 5);
  assert.equal((await entregar([{ producto_id: id.mock, cantidad: 1 }])).likes, 5);
  assert.equal((await entregar([{ producto_id: id.agua, cantidad: 1 }])).likes, 2, 'llega al tope de 15');
  assert.equal((await entregar([{ producto_id: id.agua, cantidad: 1 }])).likes, 0);
});

test('stock comprometido y cantidades inválidas', async () => {
  await falla(pedir('beto', [{ producto_id: id.sour, cantidad: 8 }]), /suficiente/);
  for (const c of [0, -1, 11]) await falla(pedir('beto', [{ producto_id: id.agua, cantidad: c }]), /entre 1 y 10/);
  await rpc(S.barra, 'pausar_producto', { p_producto: id.mock, p_pausado: true });
  await falla(pedir('beto', [{ producto_id: id.mock, cantidad: 1 }]), /suficiente/);
  await rpc(S.barra, 'pausar_producto', { p_producto: id.mock, p_pausado: false });
});

test('invitar: quien recibe elige y retira con su código', async () => {
  await rpc(S.beto, 'guardar_perfil', { p: { invitar: ['Hoy no, gracias'] } });
  await falla(pedir('ana', [{ producto_id: id.sour, cantidad: 1 }], id.match), /invitaciones/);
  await rpc(S.beto, 'guardar_perfil', { p: { invitar: ['Un trago'] } });
  await falla(pedir('ana', [{ producto_id: id.sour, cantidad: 2 }], id.match), /un solo producto/);
  const { pedido_id: p } = await pedir('ana', [{ producto_id: id.sour, cantidad: 1 }], id.match);
  await falla(rpc(S.barra, 'barra_avanzar', { p_pedido: p }), /no se puede avanzar/);
  await falla(rpc(S.ana, 'responder_invitacion', { p_pedido: p, p_acepta: true }), /disponible/);
  await rpc(S.beto, 'responder_invitacion', { p_pedido: p, p_acepta: true, p_producto: id.agua });
  await alistar(p);
  await falla(rpc(S.ana, 'qr_retiro', { p_pedido: p }), /listo/);
  const r = await rpc(S.barra, 'barra_entregar', { p_qr: await rpc(S.beto, 'qr_retiro', { p_pedido: p }) });
  assert.equal(r.cliente, 'beto'); assert.equal(r.items[0].nombre, 'Agua');
});

test('barra rechaza por ebriedad: reembolso, sin más alcohol, conserva likes', async () => {
  const antes = await likes('eva');
  const { pedido_id: p } = await pedir('eva', [{ producto_id: id.sour, cantidad: 1 }]);
  await rpc(S.barra, 'barra_rechazar', { p_pedido: p, p_motivo: 'Cuidado de la persona', p_bloquear_alcohol: true });
  await falla(pedir('eva', [{ producto_id: id.sour, cantidad: 1 }]), /alcohol/);
  await pedir('eva', [{ producto_id: id.agua, cantidad: 1 }]);
  assert.equal(await likes('eva'), antes);
  assert.equal((await rpc(S.admin, 'reembolsos', { p_local: id.local })).filter((g) => g.estado === 'por_reembolsar').length, 1);
});

test('ayuda, bloqueo, denuncia y suspensión', async () => {
  await rpc(S.caro, 'pedir_ayuda', { p_zona: id.zona });
  await rpc(S.caro, 'pedir_ayuda', { p_motivo: 'Alguien me molesta', p_sobre: id.beto, p_insistir: true });
  const [a, sobra] = await rpc(S.seguridad, 'ayudas_local', { p_local: id.local }); assert.equal(a.zona, 'Pista'); assert.equal(a.avisos, 2); assert.equal(a.sobre.nombre, 'beto'); assert.equal(sobra, undefined, 'un solo aviso por persona');
  await falla(rpc(S.barra, 'ayudas_local', { p_local: id.local }), /rol/);
  await falla(rpc(S.ana, 'ayuda_sena', { p_sena: 'x' }), /ya se cerró/); await rpc(S.caro, 'ayuda_sena', { p_sena: ' Polera verde ' }); assert.deepEqual([(await rpc(S.caro, 'mi_ayuda')).ayuda.sena, (await rpc(S.seguridad, 'ayudas_local', { p_local: id.local }))[0].sena], ['Polera verde', 'Polera verde']); assert.doesNotMatch(JSON.stringify(await rpc(S.barra, 'ayudas_alerta', { p_local: id.local })), /Polera/, 'la seña es para seguridad');
  const al = (await rpc(S.barra, 'ayudas_alerta', { p_local: id.local })).avisos[0]; assert.equal(al.zona, 'Pista'); assert.equal(al.nombre, null, 'la barra ve dónde, no quién');
  await falla(rpc(S.ajeno, 'ayudas_alerta', { p_local: id.local }), /rol/); await falla(rpc(S.ana, 'atender_ayuda', { p_ayuda: a.id, p_paso: 'voy' }), /rol/);
  assert.equal((await rpc(S.caro, 'mi_ayuda')).ayuda.visto, false); await rpc(S.seguridad, 'ayudas_vistas', { p_local: id.local }); assert.equal((await rpc(S.caro, 'mi_ayuda')).ayuda.visto, true);
  await falla(rpc(S.barra, 'atender_ayuda', { p_ayuda: a.id }), /lleva seguridad/);
  await rpc(S.seguridad, 'atender_ayuda', { p_ayuda: a.id, p_paso: 'voy' }); await falla(rpc(S.barra, 'atender_ayuda', { p_ayuda: a.id, p_paso: 'voy' }), /Ya va/);
  assert.equal((await rpc(S.caro, 'mi_ayuda')).ayuda.estado, 'en_camino'); await rpc(S.seguridad, 'atender_ayuda', { p_ayuda: a.id, p_paso: 'llegue' });
  await rpc(S.seguridad, 'atender_ayuda', { p_ayuda: a.id, p_resultado: 'Se conversó y quedó bien' }); assert.equal((await uno('select sena from ayudas where id = $1', [a.id])).sena, null, 'al cerrar se borra'); await falla(rpc(S.seguridad, 'atender_ayuda', { p_ayuda: a.id }), /cerrado/);
  await rpc(S.barra, 'pedir_seguridad', { p_local: id.local, p_zona: id.zona }); await falla(rpc(S.ajeno, 'pedir_seguridad', { p_local: id.local }), /rol/);
  const [b] = await rpc(S.seguridad, 'ayudas_local', { p_local: id.local }); assert.equal(b.puesto, 'Barra'); await rpc(S.seguridad, 'atender_ayuda', { p_ayuda: b.id });
  await rpc(S.beto, 'denunciar', { p_user: id.ana, p_motivo: 'Otro', p_detalle: 'prueba' });
  assert.equal((await rpc(S.ana, 'mis_matches')).length, 0, 'denunciar también bloquea');
  const m = await rpc(S.admin, 'moderacion', { p_local: id.local });
  assert.equal(m.denuncias[0].mensajes[0].texto, 'Hola');
  assert.equal((await S.admin.storage.from('fotos').createSignedUrl(m.denuncias[0].fotos.at(-1), 60)).error, null, 'con denuncia abierta sí puede revisar');
  id.denuncia = m.denuncias[0].id;
  await falla(rpc(S.ajeno, 'resolver_denuncia', { p_denuncia: id.denuncia, p_suspender: true }), /rol/);
});

test('portal: cada rol solo lo suyo, y otro local no ve nada', async () => {
  assert.equal((await S.admin.from('reglas_likes').update({ pedido: 5 }).eq('local_id', id.local).select()).data.length, 1);
  assert.ok((await S.admin.from('reglas_likes').update({ pedido: 11 }).eq('local_id', id.local)).error);
  assert.equal((await S.barra.from('reglas_likes').update({ pedido: 9 }).eq('local_id', id.local).select()).data.length, 0);
  assert.ok((await S.admin.from('insumos').update({ stock: 1 }).eq('id', id.pisco)).error, 'el stock se mueve con registro');
  assert.equal(await rpc(S.admin, 'mover_insumo', { p_insumo: id.pisco, p_motivo: 'compra', p_delta: 750 }), 1380);
  await falla(rpc(S.barra, 'mover_insumo', { p_insumo: id.pisco, p_motivo: 'merma', p_delta: -1 }), /rol/);
  for (const t of ['productos', 'insumos', 'pedidos', 'noches', 'equipo']) assert.equal((await S.ajeno.from(t).select('*').eq('local_id', id.local)).data.length, 0, t);
  await falla(rpc(S.ajeno, 'resumen_noche', { p_noche: id.noche }), /rol/);
  const r = await rpc(S.admin, 'resumen_noche', { p_noche: id.noche });
  assert.equal(r.ingresados, 5); assert.equal(r.matches, 2);
});

test('puerta: las personas sin la app cuentan para el aforo', async () => {
  await falla(rpc(S.barra, 'puerta_sin_app', { p_local: id.local }), /rol/);
  await falla(rpc(S.ajeno, 'puerta_sin_app', { p_local: id.local }), /rol/);
  await falla(rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local, p_corregir: true }), /descontar/);
  const r = await Promise.allSettled([1, 2, 3, 4].map(() => rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local })));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 4, 'sobre el aforo se sigue registrando');
  assert.equal(await rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local, p_corregir: true }), 3);
  const e = await rpc(S.recepcion, 'puerta_estado', { p_local: id.local }); assert.equal(e.ingresados, 8); assert.equal(e.sin_app, 3); assert.equal(e.aforo, 4);
  assert.ok((await S.recepcion.from('conteo_puerta').select('*')).error, 'el conteo no se toca directo');
});

test('noche real: rechazo con memoria, salida y regreso, retiro sin código y entrega deshecha', async () => {
  const est = () => rpc(S.recepcion, 'puerta_estado', { p_local: id.local }), base = (await est()).adentro, antes = await likes('ana');
  // Sale con su entrada y deja de aparecer; al volver entra con el mismo código.
  const { qr } = await rpc(S.ana, 'qr_entrada', { p_entrada: id.ent_ana }), leida = await rpc(S.recepcion, 'puerta_escanear', { p_qr: qr }); assert.equal(leida.usada, true); assert.equal(leida.salio_en, null);
  await falla(rpc(S.barra, 'puerta_paso', { p_vuelve: false, p_entrada: id.ent_ana }), /rol/);
  assert.equal(await rpc(S.recepcion, 'puerta_paso', { p_vuelve: false, p_entrada: id.ent_ana }), base - 1); await falla(rpc(S.recepcion, 'puerta_paso', { p_vuelve: false, p_entrada: id.ent_ana }), /afuera/);
  await falla(rpc(S.ana, 'explorar'), /modo noche/); assert.equal((await rpc(S.ana, 'mi_noche')).adentro, false);
  assert.equal(await rpc(S.recepcion, 'puerta_paso', { p_vuelve: true, p_entrada: id.ent_ana }), base); assert.equal((await rpc(S.ana, 'mi_noche')).adentro, true);
  assert.equal(await rpc(S.recepcion, 'puerta_salidas', { p_local: id.local, p_cantidad: 2 }), base - 2); await falla(rpc(S.recepcion, 'puerta_salidas', { p_local: id.local, p_cantidad: 9 }), /adentro sin la app/);
  assert.equal(await rpc(S.recepcion, 'puerta_salidas', { p_local: id.local, p_cantidad: 2, p_vuelve: true }), base); await falla(rpc(S.recepcion, 'puerta_salidas', { p_local: id.local, p_vuelve: true }), /afuera/);
  // Muchos toques llegan juntos y se suman todos.
  const sin = (await est()).sin_app; assert.equal(await rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local, p_cantidad: 5 }), sin + 5); assert.equal(await rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local, p_cantidad: 5, p_corregir: true }), sin);
  // Rechazada: la pantalla lo muestra y la base no la deja pasar por descuido. Un menor no pasa nunca.
  await q("update entradas set estado = 'vigente', ingreso_en = null where id = $1", [id.ent_ana]);
  const leer = async () => rpc(S.recepcion, 'puerta_escanear', { p_qr: (await rpc(S.ana, 'qr_entrada', { p_entrada: id.ent_ana })).qr });
  await leer(); await rpc(S.recepcion, 'puerta_rechazar', { p_entrada: id.ent_ana, p_motivo: 'Estado de ebriedad' }); assert.equal((await leer()).rechazo.motivo, 'Estado de ebriedad');
  await falla(rpc(S.recepcion, 'puerta_confirmar', { p_entrada: id.ent_ana }), /ya rechazó/);
  const nac = (await uno('select nacimiento::text n from perfiles where user_id = $1', [id.ana])).n; await q("update perfiles set nacimiento = current_date - interval '16 years' where user_id = $1", [id.ana]);
  await falla(rpc(S.recepcion, 'puerta_confirmar', { p_entrada: id.ent_ana, p_pese: true }), /No cumple/); await q('update perfiles set nacimiento = $2 where user_id = $1', [id.ana, nac]);
  await q("delete from likes_movimientos where user_id = $1 and tipo = 'ingreso'", [id.ana]); await rpc(S.recepcion, 'puerta_confirmar', { p_entrada: id.ent_ana, p_pese: true }); assert.equal(await likes('ana'), antes); assert.equal((await est()).adentro, base);
  assert.equal((await rpc(S.admin, 'resumen_noche', { p_noche: id.noche })).rechazos[0].motivo, 'Estado de ebriedad');

  // Barra: el segundo toque no avanza otra vez, la clave sirve si la cámara falla y una entrega equivocada se deshace.
  const stock = async () => Number((await uno('select stock from insumos where id = $1', [id.pisco])).stock), s0 = await stock();
  const p = (await pedir('ana', [{ producto_id: id.sour, cantidad: 1 }])).pedido_id;
  assert.equal(await rpc(S.barra, 'barra_avanzar', { p_pedido: p, p_desde: 'pagado' }), 'preparando'); assert.equal(await rpc(S.barra, 'barra_avanzar', { p_pedido: p, p_desde: 'pagado' }), 'preparando');
  await rpc(S.barra, 'barra_avanzar', { p_pedido: p, p_desde: 'preparando' });
  const { clave } = await rpc(S.ana, 'retiro', { p_pedido: p }); assert.match(clave, /^\d{4}$/); await falla(rpc(S.beto, 'retiro', { p_pedido: p }), /listo/);
  await falla(rpc(S.barra, 'barra_entregar_mano', { p_pedido: p, p_clave: clave === '1111' ? '2222' : '1111' }), /no es del pedido/); await falla(rpc(S.recepcion, 'barra_entregar_mano', { p_pedido: p }), /rol/);
  const l0 = await likes('ana'), en = await rpc(S.barra, 'barra_entregar_mano', { p_pedido: p, p_clave: clave }); assert.equal(await likes('ana'), l0 + en.likes); assert.equal(await stock(), s0 - 90);
  assert.equal((await rpc(S.barra, 'barra_cola', { p_local: id.local })).entregados[0].id, p); await rpc(S.barra, 'barra_deshacer', { p_pedido: p }); assert.equal(await stock(), s0); assert.equal(await likes('ana'), l0); await falla(rpc(S.barra, 'barra_deshacer', { p_pedido: p }), /volver atrás/);
  // Alcohol en pausa: tampoco se entrega lo que ya estaba pagado, y se puede levantar.
  await rpc(S.barra, 'barra_alcohol', { p_entrada: id.ent_ana, p_pausar: true }); assert.equal((await rpc(S.barra, 'barra_cola', { p_local: id.local })).pausados[0].nombre, 'ana'); await falla(rpc(S.barra, 'barra_entregar_mano', { p_pedido: p }), /en pausa/);
  await rpc(S.barra, 'barra_alcohol', { p_entrada: id.ent_ana, p_pausar: false });
  const vieja = await rpc(S.ana, 'qr_retiro', { p_pedido: p }), [a, b, c, w] = vieja.split('.'), t = [a, b, c, w - 2].join('.'); await falla(rpc(S.barra, 'barra_entregar', { p_qr: `${t}.${(await uno('select privado.firmar($1) f', [t])).f}` }), /captura/);
  await rpc(S.barra, 'barra_rechazar', { p_pedido: p, p_motivo: 'Otro' });
});

test('venta manual: cobra una vez, descuenta inventario, no da likes y se puede anular', async () => {
  const stock = async () => Number((await uno(`select stock from insumos where id=$1`, [id.pisco])).stock);
  const antes = await stock(), clave = randomUUID(), v = { p_local: id.local, p_items: [{ producto_id: id.sour, cantidad: 2 }], p_medio: 'efectivo', p_clave: clave };
  await falla(rpc(S.recepcion, 'venta_manual', v), /rol/); await falla(rpc(S.ajeno, 'venta_manual', v), /rol/); await falla(rpc(S.ana, 'venta_manual', v), /rol/);
  await falla(rpc(S.barra, 'venta_manual', { ...v, p_medio: 'cheque' }), /cómo pagó/);
  await falla(rpc(S.barra, 'venta_manual', { ...v, p_items: [{ producto_id: id.sour, cantidad: -1 }] }), /entre 1 y 10/);
  const movs = (await uno(`select count(*)::int n from likes_movimientos where noche_id=$1`, [id.noche])).n;
  const r = await Promise.all([rpc(S.barra, 'venta_manual', v), rpc(S.barra, 'venta_manual', v)]);
  assert.equal(r[0].pedido_id, r[1].pedido_id, 'repetir el envío no cobra dos veces'); assert.equal(r[0].total, 11000);
  assert.equal(await stock(), antes - 180);
  assert.equal((await uno(`select count(*)::int n from likes_movimientos where noche_id=$1`, [id.noche])).n, movs);
  const otra = await rpc(S.barra, 'venta_manual', { ...v, p_items: [{ producto_id: id.agua, cantidad: 1 }], p_medio: 'tarjeta', p_clave: randomUUID() });
  assert.equal((await rpc(S.barra, 'barra_manual', { p_local: id.local })).ventas.length, 2);
  await falla(rpc(S.ajeno, 'anular_venta_manual', { p_pedido: r[0].pedido_id, p_motivo: 'Se equivocó de trago' }), /rol/);
  await q(`update pedidos set creado = now() - interval '11 minutes' where id = $1`, [r[0].pedido_id]);
  await falla(rpc(S.barra, 'anular_venta_manual', { p_pedido: r[0].pedido_id, p_motivo: 'Se equivocó de trago' }), /10 minutos/);
  await rpc(S.admin, 'anular_venta_manual', { p_pedido: r[0].pedido_id, p_motivo: 'Se equivocó de trago' });
  await falla(rpc(S.admin, 'anular_venta_manual', { p_pedido: r[0].pedido_id, p_motivo: 'Se equivocó de trago' }), /ya está anulada/);
  assert.equal(await stock(), antes); assert.ok(otra.codigo > r[0].codigo);
});

test('resultados y caja: cuadran con los pagos y solo los ve administración', async () => {
  await falla(rpc(S.barra, 'caja_noche', { p_noche: id.noche }), /rol/); await falla(rpc(S.ajeno, 'resultados', { p_local: id.local }), /rol/);
  await falla(rpc(S.barra, 'guardar_otra_caja', { p_noche: id.noche, p_monto: 1 }), /rol/);
  await rpc(S.admin, 'guardar_otra_caja', { p_noche: id.noche, p_monto: 50000 });
  const { noches: [n] } = await rpc(S.admin, 'resultados', { p_local: id.local });
  assert.equal(n.con_app, 5); assert.equal(n.ingresados, 8); assert.ok(n.con_match >= 2 && n.con_match <= 5); assert.equal(n.barra_manual, 1500);
  assert.equal(n.barra_total, n.barra_app + 1500 + 50000);
  const c = await rpc(S.admin, 'caja_noche', { p_noche: id.noche }), suma = (k) => c.medios.reduce((s, m) => s + m[k], 0);
  const real = await uno(`select coalesce(sum(g.monto) filter (where g.estado='pagado'),0)::int neto, sum(g.monto)::int cobrado from pagos g where g.local_id=$1 and g.estado<>'pendiente'`, [id.local]);
  assert.equal(suma('neto'), real.neto); assert.equal(suma('cobrado'), real.cobrado); assert.equal(suma('cobrado'), suma('neto') + suma('reembolsado') + suma('por_reembolsar'));
  assert.equal(c.medios.find((m) => m.medio === 'efectivo').neto, 0); assert.equal(c.movimientos.reduce((s, m) => s + m.monto, 0), real.cobrado);
  const base = { local_id: id.local, nombre: 'Sin app', fecha: '2026-12-01', asistentes: 100, ventas_barra: 900000 };
  assert.ok((await S.barra.from('noches_base').insert(base)).error); assert.equal((await S.admin.from('noches_base').insert(base)).error, null);
  assert.equal((await S.ajeno.from('noches_base').select('*')).data.length, 0);
  // Vuelven: ana entra a otra noche del mismo local 7 días después.
  const vieja = (await uno(`insert into noches (local_id,nombre,abre,cierra,cerrada_en) values ($1,'Anterior',now()-interval '8 days',now()-interval '8 days'+interval '5 hours',now()-interval '7 days') returning id`, [id.local])).id;
  await q(`insert into entradas (noche_id,user_id,estado,ingreso_en) values ($1,$2,'usada',now()-interval '8 days')`, [vieja, id.ana]);
  const ant = (await rpc(S.admin, 'resultados', { p_local: id.local })).noches.find((x) => x.id === vieja);
  assert.equal(ant.volvieron, 1); assert.equal(ant.retorno_final, false);
  await q(`delete from noches where id=$1`, [vieja]);
});

test('tablero: los tramos suman lo mismo que el resumen y solo lo ve administración', async () => {
  await falla(rpc(S.barra, 'tablero', { p_local: id.local }), /rol/); await falla(rpc(S.ajeno, 'tablero', { p_local: id.local }), /rol/);
  const t = await rpc(S.admin, 'tablero', { p_local: id.local }), suma = (k) => t.tramos.reduce((s, x) => s + (x[k] ?? 0), 0);
  assert.equal(t.id, id.noche); assert.equal(suma('ingresos'), t.ingresados); assert.equal(suma('barra'), t.ventas_barra);
  assert.ok(t.tramos.every((x) => (new Date(x.desde) > new Date()) === (x.ingresos === null)), 'lo que aún no pasa va sin valor');
  const enCola = (await uno(`select count(*)::int n from pedidos where noche_id=$1 and estado in ('pagado','preparando','listo')`, [id.noche])).n;
  assert.equal(t.cola.nuevos + t.cola.preparando + t.cola.listos, enCola);
});

test('imágenes del local: solo su administración sube, y el resto las ve sin sesión', async () => {
  const ruta = `${id.local}/carta/${run}.jpg`;
  assert.ok((await S.barra.storage.from('publico').upload(ruta, jpg())).error);
  assert.ok((await S.ajeno.storage.from('publico').upload(ruta, jpg())).error);
  assert.ok((await S.ana.storage.from('publico').upload(ruta, jpg())).error);
  assert.equal((await S.admin.storage.from('publico').upload(ruta, jpg())).error, null);
  assert.equal((await fetch(S.admin.storage.from('publico').getPublicUrl(ruta).data.publicUrl)).status, 200);
  const poner = (c, imagen) => c.from('productos').update({ imagen }).eq('id', id.agua).select();
  assert.equal((await poner(S.admin, ruta)).data[0].imagen, ruta);
  assert.ok((await poner(S.admin, `${id.otro}/carta/x.jpg`)).error, 'no puede apuntar a la carpeta de otro local');
  assert.equal((await poner(S.barra, ruta)).data?.length ?? 0, 0);
  assert.equal((await rpc(S.ana, 'carta', { p_local: id.local })).imagenes[id.agua], ruta);
  await S.ajeno.storage.from('publico').remove([ruta]);
  assert.equal((await S.admin.storage.from('publico').list(`${id.local}/carta`)).data.length, 1, 'otro local no la borra');
  assert.equal((await S.admin.storage.from('publico').remove([ruta])).data.length, 1);
  assert.equal((await poner(S.admin, null)).error, null);
});

test('eventos y códigos: borrador oculto, cortesía con cupo, descuento de una entrada y enlace que mide', async () => {
  const codigo = (await uno('select codigo from locales where id = $1', [id.local])).codigo, C = (x) => `${x}${run}`.toUpperCase().slice(0, 20);
  const evento = async (nombre, dias, extra = {}) => { const { data, error } = await S.admin.from('noches').insert({ local_id: id.local, nombre, abre: new Date(Date.now() + dias * 864e5), cierra: new Date(Date.now() + dias * 864e5 + 5 * 36e5), precio_entrada: 10000, ...extra }).select().single(); assert.equal(error, null); return data.id; };
  const n1 = await evento('Uno', 7, { descripcion: 'Con banda en vivo' }), n2 = await evento('Dos', 14), oculta = await evento('Borrador', 21, { publicada: false });
  const publicas = (await rpc(nuevo(PUB), 'local_por_codigo', { p_codigo: codigo })).noches.map((x) => x.nombre);
  assert.ok(publicas.includes('Uno') && !publicas.includes('Borrador'));
  assert.ok(!(await rpc(S.ana, 'noches_disponibles')).some((x) => x.id === oculta));
  await falla(rpc(S.ana, 'obtener_entrada', { p_noche: oculta }), /ya no está disponible/);

  const crear = (c, d) => c.from('codigos').insert({ local_id: id.local, nombre: 'Prueba', cupo: 5, ...d });
  for (const r of ['barra', 'ajeno', 'ana']) assert.ok((await crear(S[r], { codigo: C('NO'), tipo: 'enlace' })).error, r);
  assert.ok((await crear(S.admin, { codigo: C('MAL'), tipo: 'cortesia' })).error, 'una cortesía es siempre de una noche');
  assert.ok((await crear(S.ajeno, { local_id: id.otro, codigo: C('MAL'), tipo: 'enlace', noche_id: n1 })).error, 'la noche es de otro local');
  for (const d of [{ codigo: C('CORT'), tipo: 'cortesia', noche_id: n1, cupo: 1 }, { codigo: C('DESC'), tipo: 'descuento', descuento_pct: 20 }, { codigo: C('LINK'), tipo: 'enlace' }, { codigo: C('BARR'), tipo: 'descuento', descuento_pct: 50, aplica: 'barra_sin_alcohol', noche_id: id.noche }])
    assert.equal((await crear(S.admin, d)).error, null, d.codigo);
  assert.equal((await S.admin.from('codigos').update({ descuento_pct: 90 }).eq('codigo', C('DESC')).select()).data, null, 'el valor repartido no cambia');

  assert.equal((await rpc(nuevo(PUB), 'ver_codigo', { p_codigo: C('CORT').toLowerCase() })).noche.nombre, 'Uno');
  assert.equal(await rpc(nuevo(PUB), 'ver_codigo', { p_codigo: 'NOEXISTE' }), null);
  await assert.rejects(rpc(nuevo(PUB), 'canjear_codigo', { p_codigo: C('CORT') }));
  // Cupo de una persona con dos canjes a la vez: entra una sola.
  const a = await Promise.allSettled(['ana', 'beto'].map((p) => rpc(S[p], 'canjear_codigo', { p_codigo: C('CORT') })));
  assert.equal(a.filter((x) => x.status === 'fulfilled').length, 1);
  const [con, sin] = a[0].status === 'fulfilled' ? ['ana', 'beto'] : ['beto', 'ana'];
  assert.equal((await rpc(S[con], 'noches_disponibles')).find((x) => x.id === n1).cortesia, true);
  const gratis = await rpc(S[con], 'obtener_entrada', { p_noche: n1 }); assert.equal(gratis.pago_id, undefined);
  assert.equal((await uno('select tipo from entradas where id = $1', [gratis.entrada_id])).tipo, 'Cortesía');

  // El descuento corrige un pago ya iniciado y sirve para una sola entrada.
  assert.equal((await rpc(S[sin], 'obtener_entrada', { p_noche: n1 })).monto, 10000);
  await rpc(S[sin], 'canjear_codigo', { p_codigo: C('LINK') }); await rpc(S[sin], 'canjear_codigo', { p_codigo: C('DESC') }); await rpc(S[sin], 'canjear_codigo', { p_codigo: C('DESC') });
  const r = await rpc(S[sin], 'obtener_entrada', { p_noche: n1 }); assert.equal(r.monto, 8000);
  assert.equal((await uno('select count(*)::int n from pagos where entrada_id = $1', [r.entrada_id])).n, 1);
  await rpc(S[sin], 'pagar_simulado', { p_pago: r.pago_id });
  assert.equal((await rpc(S[sin], 'noches_disponibles')).find((x) => x.id === n2).precio, 10000);
  const stats = Object.fromEntries((await rpc(S.admin, 'codigos_local', { p_local: id.local })).map((x) => [x.codigo, x]));
  assert.deepEqual([stats[C('LINK')].entradas, stats[C('LINK')].venta, stats[C('DESC')].usos, stats[C('CORT')].entradas], [1, 8000, 1, 1]);
  await falla(rpc(S.barra, 'codigos_local', { p_local: id.local }), /rol/);

  // En la barra rebaja solo lo que no tiene alcohol, y solo a quien lo canjeó.
  const precio = async (p, x) => (await rpc(S[p], 'carta', { p_local: id.local })).productos.find((y) => y.id === x).precio;
  await rpc(S.ana, 'canjear_codigo', { p_codigo: C('BARR') });
  assert.deepEqual([await precio('ana', id.agua), await precio('ana', id.sour), await precio('beto', id.agua)], [750, 5500, 1500]);
  // Pausado deja de rebajar y de aceptar gente.
  assert.equal((await S.admin.from('codigos').update({ activo: false }).eq('codigo', C('BARR')).select()).error, null);
  assert.equal(await precio('ana', id.agua), 1500); await falla(rpc(S.beto, 'canjear_codigo', { p_codigo: C('BARR') }), /venció/);
  await q('delete from noches where id in ($1,$2,$3)', [n1, n2, oculta]);
});

test('Instagram personal: solo lo ve el match con quien se comparte, y se puede retirar', async () => {
  const [mt] = await rpc(S.caro, 'mis_matches'), otro = mt.persona.user_id, clave = Object.keys(id).find((k) => id[k] === otro && S[k]), ve = async () => (await rpc(S[clave], 'mis_matches')).find((x) => x.id === mt.id);
  await falla(rpc(S.caro, 'compartir_instagram', { p_match: mt.id, p_si: true }), /agrega/); await falla(rpc(S.caro, 'guardar_instagram', { p_usuario: 'no vale!' }), /Revisa/);
  await rpc(S.caro, 'guardar_instagram', { p_usuario: 'https://www.instagram.com/Caro.Prueba/?hl=es' }); assert.equal((await S.caro.from('perfiles').select('instagram').single()).data.instagram, 'caro.prueba');
  assert.equal((await ve()).su_instagram, null, 'guardarlo no lo muestra'); assert.doesNotMatch(JSON.stringify((await ve()).persona), /caro\.prueba/);
  assert.equal((await S[clave].from('perfiles').select('instagram').eq('user_id', id.caro)).data.length, 0); assert.equal((await S.admin.from('perfiles').select('instagram').eq('user_id', id.caro)).data.length, 0, 'el local tampoco');
  await rpc(S.caro, 'compartir_instagram', { p_match: mt.id, p_si: true }); assert.equal((await ve()).su_instagram, 'caro.prueba'); assert.equal((await rpc(S.caro, 'mis_matches')).find((x) => x.id === mt.id).mi_instagram, true);
  await rpc(S.caro, 'guardar_instagram', { p_usuario: '@otra' }); assert.equal((await ve()).su_instagram, null, 'cambiarlo no revela el nuevo');
  await rpc(S.caro, 'compartir_instagram', { p_match: mt.id, p_si: true }); await rpc(S.caro, 'compartir_instagram', { p_match: mt.id, p_si: false }); assert.equal((await ve()).su_instagram, null);
  await falla(rpc(S.admin, 'compartir_instagram', { p_match: mt.id, p_si: true }), /disponible/);
});

test('gustos nuevos y pista sin grabar: cada opción de la app se puede guardar, y solo administración cambia el aviso', async () => {
  const { OPCIONES } = await import('../packages/comun/src/index.ts'), antes = (await S.caro.from('perfiles').select('musica').single()).data.musica;
  await rpc(S.caro, 'guardar_perfil', { p: { musica: OPCIONES.musica } }); assert.deepEqual((await S.caro.from('perfiles').select('musica').single()).data.musica, OPCIONES.musica);
  await assert.rejects(rpc(S.caro, 'guardar_perfil', { p: { musica: ['Inventada'] } })); await rpc(S.caro, 'guardar_perfil', { p: { musica: antes } });
  assert.equal((await rpc(S.caro, 'mi_noche')).sin_grabar, false, 'apagado hasta que el local lo pida');
  for (const s of ['caro', 'barra', 'recepcion']) assert.equal((await S[s].from('locales').update({ pista_sin_grabar: true }).eq('id', id.local).select()).data?.length ?? 0, 0);
  assert.equal((await S.admin.from('locales').update({ pista_sin_grabar: true }).eq('id', id.local).select()).data.length, 1);
  assert.equal((await rpc(S.caro, 'mi_noche')).sin_grabar, true);
  const otra = (await uno(`insert into noches (local_id, nombre, abre, cierra) values ($1,'Aviso', now()+interval '9 days', now()+interval '9 days 4 hours') returning id`, [id.local])).id;
  assert.equal((await rpc(S.caro, 'noches_disponibles')).find((x) => x.id === otra).sin_grabar, true); await q('delete from noches where id = $1', [otra]);
});

test('mesas: una sola persona por mesa, abono, entradas del grupo, llegada y reembolsos que cuadran', async () => {
  const l = (await uno(`insert into locales (nombre, mesas_cancela_h) values ('Mesas ${run}', 24) returning id`)).id; await q('insert into reglas_likes (local_id) values ($1)', [l]);
  for (const r of ['admin', 'recepcion', 'barra']) await q('insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,$3,$3)', [l, id[r], r]);
  const ev = async (n, abre) => (await uno(`insert into noches (local_id,nombre,abre,cierra,precio_entrada) values ($1,$2,now()+$3::interval,now()+$3::interval+interval '5 hours',8000) returning id`, [l, n, abre])).id;
  const hoy = await ev('Hoy', '-1 hour'), prox = await ev('Próxima', '7 days');
  const mesa = async (d) => { const { data, error } = await S.admin.from('mesas').insert({ local_id: l, sector: 'VIP', ...d }).select().single(); if (error) throw error; return data.id; };
  const vip = await mesa({ nombre: 'VIP 1', capacidad: 6, abono: 60000, minimo: 150000, entradas: 3 }), alta = await mesa({ nombre: 'Alta 1', capacidad: 4 }), interna = await mesa({ nombre: 'Dueños', capacidad: 8, en_app: false });
  assert.ok((await S.recepcion.from('mesas').insert({ local_id: l, nombre: 'X', capacidad: 2 })).error); assert.ok((await S.ana.from('reservas').select('*')).error, 'los teléfonos no se leen directo');
  const res = (p, m, n = prox, k = 4) => rpc(S[p], 'reservar_mesa', { p_noche: n, p_mesa: m, p_personas: k, p_motivo: 'Cumpleaños' });
  await falla(res('ana', vip, prox, 7), /6 personas/); await falla(res('ana', interna), /disponible/); assert.equal((await rpc(S.ana, 'mesas_noche', { p_noche: prox })).mesas.length, 2);

  const dos = await Promise.allSettled([res('dani', vip), res('eva', vip)]); assert.equal(dos.filter((x) => x.status === 'fulfilled').length, 1, 'dos a la vez: gana una');
  const g = dos[0].status === 'fulfilled' ? 'dani' : 'eva', otra = g === 'dani' ? 'eva' : 'dani', r1 = dos.find((x) => x.status === 'fulfilled').value; assert.equal(r1.monto, 60000);
  assert.equal((await rpc(S[g], 'mis_mesas')).reservas.length, 0, 'sin pagar no hay reserva'); assert.equal((await rpc(S[otra], 'mesas_noche', { p_noche: prox })).mesas.find((m) => m.id === vip).libre, false);
  // Se venció el plazo para pagar, otra persona la tomó, y el pago que llega tarde queda por devolver.
  await q(`update reservas set vence = now() - interval '1 minute' where id = $1`, [r1.reserva_id]); const r2 = await res(otra, vip);
  await rpc(S[g], 'pagar_simulado', { p_pago: r1.pago_id }); assert.equal((await uno('select estado from pagos where id=$1', [r1.pago_id])).estado, 'por_reembolsar');
  await falla(rpc(S[g], 'pagar_simulado', { p_pago: r2.pago_id }), /no encontrado/); await rpc(S[otra], 'pagar_simulado', { p_pago: r2.pago_id });
  const mia = (await rpc(S[otra], 'mis_mesas')).reservas[0]; assert.equal(mia.estado, 'confirmada'); assert.equal(mia.entradas, 3); assert.equal(mia.usadas, 1, 'quien reserva usa una entrada'); await falla(res(otra, alta), /Ya tienes/);
  assert.equal((await rpc(nuevo(PUB), 'ver_codigo', { p_codigo: mia.codigo })).mesa, 'VIP 1'); assert.ok(!(await rpc(S.admin, 'codigos_local', { p_local: l })).length, 'no se mezclan con las cortesías');
  await rpc(S.fito, 'canjear_codigo', { p_codigo: mia.codigo }); const inv = await rpc(S.fito, 'obtener_entrada', { p_noche: prox }); assert.equal(inv.pago_id, undefined, 'invitada sin pagar');
  // Cancelar a tiempo devuelve el abono y anula las entradas que regalaba la mesa.
  await falla(rpc(S.fito, 'cancelar_mi_reserva', { p_reserva: mia.id }), /cancelar/); assert.equal((await rpc(S[otra], 'cancelar_mi_reserva', { p_reserva: mia.id })).devuelve, true);
  assert.equal((await q('select 1 from entradas where noche_id=$1', [prox])).length, 0); assert.equal((await rpc(S.admin, 'reembolsos', { p_local: l })).filter((x) => x.mesa === 'VIP 1' && x.estado === 'por_reembolsar').length, 2);
  await falla(rpc(S.caro, 'canjear_codigo', { p_codigo: mia.codigo }), /venció/); assert.equal((await rpc(S.caro, 'mesas_noche', { p_noche: prox })).mesas.find((m) => m.id === vip).libre, true);

  // Hoy: una por la app fuera de plazo y otra que anota el equipo por teléfono.
  const r3 = await res('caro', vip, hoy); await rpc(S.caro, 'pagar_simulado', { p_pago: r3.pago_id });
  const nuevaRes = { p_noche: hoy, p_mesa: alta, p_nombre: 'Marta', p_telefono: '+56 9 1234 5678', p_personas: 4, p_motivo: 'Empresa', p_nota: '', p_abono: 20000, p_medio: 'transferencia' };
  await falla(rpc(S.recepcion, 'reservar_en_local', nuevaRes), /rol/); await falla(rpc(S.admin, 'reservar_en_local', { ...nuevaRes, p_medio: null }), /cómo pagó/); const r4 = await rpc(S.admin, 'reservar_en_local', nuevaRes);
  await falla(rpc(S.admin, 'reservar_en_local', nuevaRes), /acaba de tomar/); await falla(rpc(S.admin, 'abonar_reserva', { p_reserva: r4, p_monto: 100, p_medio: 'efectivo' }), /ya tiene/);
  const rec = await rpc(S.recepcion, 'reservas_noche', { p_noche: hoy }); assert.doesNotMatch(JSON.stringify(rec), /56912345678|telefono|pagado/); await falla(rpc(S.barra, 'reservas_noche', { p_noche: hoy }), /rol/); await falla(rpc(S.ajeno, 'reservas_noche', { p_noche: hoy }), /rol/);
  const e = await rpc(S.caro, 'obtener_entrada', { p_noche: hoy }); assert.equal(e.pago_id, undefined); const { qr } = await rpc(S.caro, 'qr_entrada', { p_entrada: e.entrada_id });
  assert.equal((await rpc(S.recepcion, 'puerta_escanear', { p_qr: qr })).mesa.nombre, 'VIP 1'); await rpc(S.recepcion, 'puerta_confirmar', { p_entrada: e.entrada_id });
  assert.equal((await rpc(S.admin, 'reservas_noche', { p_noche: hoy })).mesas.find((m) => m.id === vip).reserva.estado, 'llego'); await falla(rpc(S.caro, 'cancelar_mi_reserva', { p_reserva: r3.reserva_id }), /cancelar/);
  await falla(rpc(S.recepcion, 'marcar_reserva', { p_reserva: r4, p_estado: 'no_llego' }), /rol/); await rpc(S.admin, 'marcar_reserva', { p_reserva: r4, p_estado: 'no_llego' });
  assert.equal((await rpc(S.beto, 'mesas_noche', { p_noche: hoy })).mesas.find((m) => m.id === alta).libre, true, 'si no llegó, la mesa se vuelve a ofrecer');
  const caja = await rpc(S.admin, 'caja_noche', { p_noche: hoy }), venta = await rpc(S.admin, 'exportar_ventas', { p_noche: hoy }), suma = (x, k) => x.reduce((t, y) => t + y[k], 0);
  assert.equal(suma(caja.medios.filter((x) => x.concepto === 'Mesa'), 'neto'), 80000); assert.equal(suma(venta.filter((x) => x.tipo === 'mesa'), 'monto'), 80000); assert.equal((await rpc(S.admin, 'resumen_noche', { p_noche: hoy })).ventas_mesas, 80000);
  await rpc(S.admin, 'cancelar_reserva', { p_reserva: r4, p_devolver: true }); assert.equal((await rpc(S.admin, 'resumen_noche', { p_noche: hoy })).ventas_mesas, 60000);
  await q(`update noches set abre = now() - interval '40 days', cierra = now() - interval '40 days' + interval '5 hours' where id = $1`, [hoy]); await q('select public.tarea_cerrar_vencidas()'); assert.equal((await q('select 1 from reservas where noche_id=$1 and telefono is not null', [hoy])).length, 0, 'los teléfonos no se guardan para siempre');
  await q('delete from locales where id = $1', [l]);
});

test('permisos: cada persona hace solo lo que le marcaron, y nadie se los da a sí mismo', async () => {
  await sesion('oficina', false); const of = S.oficina, { id: fila } = await uno(`insert into equipo (local_id, user_id, nombre, rol) values ($1,$2,'Oficina','oficina') returning id`, [id.local, id.oficina]);
  const dar = async (permisos) => { const { data, error } = await S.admin.from('equipo').update({ permisos }).eq('id', fila).select(); assert.ok(!error && data.length === 1, error?.message); };
  const producto = () => of.from('productos').insert({ local_id: id.local, nombre: 'Prueba', categoria: 'Comida', precio: 1000, con_alcohol: false }).select();
  // Sin permisos ve el local y nada más.
  assert.ok((await producto()).error); await falla(rpc(of, 'barra_cola', { p_local: id.local }), /rol/); await falla(rpc(of, 'puerta_estado', { p_local: id.local }), /rol/); await falla(rpc(of, 'caja_noche', { p_noche: id.noche }), /rol/); await falla(rpc(of, 'codigos_local', { p_local: id.local }), /rol/);
  for (const t of ['productos', 'insumos', 'pedidos', 'codigos', 'invitados', 'promociones', 'ayudas']) assert.equal((await of.from(t).select('*')).data?.length ?? 0, 0, t);
  // La base aplica la regla: ni la propia persona ni recepción pueden cambiarla.
  assert.equal((await of.from('equipo').update({ permisos: ['numeros'] }).eq('id', fila).select()).data?.length ?? 0, 0);
  assert.equal((await of.from('equipo').update({ rol: 'admin' }).eq('id', fila).select()).data?.length ?? 0, 0);
  assert.equal((await S.recepcion.from('equipo').update({ permisos: ['barra'] }).eq('user_id', id.recepcion).select()).data?.length ?? 0, 0);
  assert.ok((await S.admin.from('equipo').update({ permisos: ['admin'] }).eq('id', fila)).error, 'administración solo se da por rol');
  await dar(['carta']); const p = (await producto()).data[0]; assert.ok(p);
  assert.ok((await of.from('noches').insert({ local_id: id.local, nombre: 'X', abre: new Date(Date.now() + 9e8), cierra: new Date(Date.now() + 9e8 + 36e5) })).error);
  assert.ok(!(await of.storage.from('publico').upload(`${id.local}/carta/${randomUUID()}.jpg`, jpg(), { contentType: 'image/jpeg' })).error);
  assert.ok((await of.storage.from('publico').upload(`${id.local}/eventos/${randomUUID()}.jpg`, jpg(), { contentType: 'image/jpeg' })).error);
  await of.from('productos').delete().eq('id', p.id);
  await dar(['instagram']); const cod = (tipo, x) => of.from('codigos').insert({ local_id: id.local, noche_id: id.noche, codigo: randomUUID().slice(0, 8).toUpperCase(), nombre: 'X', tipo, cupo: 5, ...x }).select();
  assert.ok(!(await cod('enlace')).error); assert.ok((await cod('cortesia')).error); assert.ok((await cod('descuento', { descuento_pct: 90 })).error);
  assert.ok((await rpc(of, 'codigos_local', { p_local: id.local })).every((c) => c.tipo === 'enlace'));
  await dar(['numeros', 'recepcion', 'inventario']); await rpc(of, 'caja_noche', { p_noche: id.noche }); await rpc(of, 'puerta_estado', { p_local: id.local }); await rpc(of, 'mover_insumo', { p_insumo: id.pisco, p_motivo: 'ajuste', p_delta: 1, p_nota: 'Conteo' }); await rpc(of, 'mover_insumo', { p_insumo: id.pisco, p_motivo: 'ajuste', p_delta: -1, p_nota: 'Conteo' });
  await falla(rpc(of, 'barra_cola', { p_local: id.local }), /rol/); await falla(rpc(of, 'cerrar_noche', { p_noche: id.noche }), /rol/); await falla(rpc(of, 'moderacion', { p_local: id.local }), /rol/);
  // Al quitar el acceso se corta en el momento, aunque la sesión siga abierta.
  await S.admin.from('equipo').update({ activo: false }).eq('id', fila); await falla(rpc(of, 'caja_noche', { p_noche: id.noche }), /rol/); await falla(rpc(of, 'puerta_estado', { p_local: id.local }), /rol/);
});

test('conexión con el sistema del local: la llave manda, y no salen datos de personas', async () => {
  const k = await rpc(S.admin, 'crear_llave', { p_local: id.local, p_nombre: 'Caja', p_permisos: ['leer', 'carta', 'invitados'] }), hash = (t) => createHash('sha256').update(t).digest('hex');
  const api = (accion, datos = {}, l = k) => rpc(root, 'api_local', { p_hash: hash(l), p_accion: accion, p_datos: datos });
  await falla(rpc(S.barra, 'crear_llave', { p_local: id.local, p_nombre: 'X', p_permisos: ['leer'] }), /rol/); await falla(rpc(S.admin, 'api_local', { p_hash: hash(k), p_accion: 'GET carta' }), /permission|denied/);
  assert.ok((await S.admin.from('llaves_api').select('hash')).error, 'ni administración puede leer el hash'); assert.equal((await S.barra.from('llaves_api').select('id')).data.length, 0);
  await falla(api('GET carta', {}, k + 'x'), /no válida/); await falla(api('DELETE carta'), /no existe/);
  assert.ok((await api('GET eventos')).some((n) => n.id === id.noche));
  const v = await api('GET ventas', { evento: id.noche }); assert.ok(v.length); assert.doesNotMatch(JSON.stringify(v), /user|telefono|comprador|\b569\d{8}\b/); assert.deepEqual(v, await rpc(S.admin, 'exportar_ventas', { p_noche: id.noche }));
  const ajena = (await uno(`insert into noches (local_id, nombre, abre, cierra) values ($1,'Ajena', now()+interval '9 days', now()+interval '9 days 3 hours') returning id`, [id.otro])).id;
  await falla(api('GET ventas', { evento: ajena }), /de este local/); await falla(api('POST invitados', { evento: ajena, personas: [{ nombre: 'A', telefono: '56911112222' }] }), /de este local/); await falla(api('GET ventas', { evento: 'x' }), /de este local/);
  await api('PUT carta', { productos: [{ sku: 'T1', nombre: 'Terremoto', categoria: 'Tragos', precio: 4900 }] }); await api('PUT carta', { productos: [{ sku: 'T1', precio: 5200 }] });
  const t = (await api('GET carta')).filter((p) => p.sku === 'T1'); assert.equal(t.length, 1); assert.equal(t[0].precio, 5200); assert.equal(t[0].nombre, 'Terremoto'); assert.equal(t[0].con_alcohol, true);
  await falla(api('PUT carta', { productos: [{ sku: 'T1', precio: 6000 }, { sku: 'T2', nombre: 'Malo', categoria: 'Otra', precio: 1 }] }), /T2/); assert.equal((await api('GET carta')).find((p) => p.sku === 'T1').precio, 5200, 'un envío con error no deja nada a medias');
  const personas = [{ nombre: 'Compró afuera', telefono: '+56 9 7777 1234' }]; assert.equal((await api('POST invitados', { evento: id.noche, personas })).agregados, 1); assert.equal((await api('POST invitados', { evento: id.noche, personas })).agregados, 0);
  const solo = await rpc(S.admin, 'crear_llave', { p_local: id.local, p_nombre: 'Lectura', p_permisos: ['leer'] }); await falla(api('PUT carta', { productos: [{ sku: 'T1', precio: 1 }] }, solo), /permiso/);
  await S.admin.from('llaves_api').update({ activa: false }).eq('local_id', id.local); await falla(api('GET carta'), /anulada/);
  await q(`delete from productos where local_id = $1 and sku = 'T1'`, [id.local]);
});

test('ventanilla: el boleto entra una vez, pasa a la app sin pagar y no cuenta doble', async () => {
  await Promise.all(['caja', 'gina', 'hugo'].map((p) => sesion(p))); await q(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,'Caja','caja')`, [id.local, id.caja]);
  for (const p of ['gina', 'hugo']) await rpc(S[p], 'guardar_perfil', { p: { nombre: p, nacimiento: '1999-05-05' } });
  const van = async () => (await rpc(S.recepcion, 'puerta_estado', { p_local: id.local })).ingresados, base = await van();
  const venta = { p_local: id.local, p_noche: id.noche, p_cantidad: 2, p_precio: 9000, p_medio: 'tarjeta', p_clave: randomUUID() };
  await falla(rpc(S.barra, 'ventanilla_vender', venta), /rol/); await falla(rpc(S.ajeno, 'ventanilla_vender', venta), /rol/); await falla(rpc(S.caja, 'ventanilla_vender', { ...venta, p_medio: 'cheque' }), /cómo pagó/);
  const v = await rpc(S.caja, 'ventanilla_vender', venta), [uno_, dos] = v.codigos; assert.equal(v.total, 18000); assert.deepEqual((await rpc(S.caja, 'ventanilla_vender', venta)).codigos, v.codigos, 'repetir el envío no vende de nuevo'); assert.equal(await van(), base);
  assert.ok((await S.caja.from('boletos').select('*')).error, 'los códigos no se leen directo'); await falla(rpc(S.caja, 'puerta_boleto', { p_local: id.local, p_codigo: uno_ }), /rol/);
  const b = await rpc(S.recepcion, 'puerta_boleto', { p_local: id.local, p_codigo: uno_ }); assert.equal(await rpc(S.recepcion, 'puerta_boleto_entra', { p_boleto: b.boleto_id }), base + 1);
  assert.equal((await rpc(S.recepcion, 'puerta_boleto', { p_local: id.local, p_codigo: uno_ })).usada, true); await falla(rpc(S.recepcion, 'puerta_boleto_entra', { p_boleto: b.boleto_id }), /ya se usó/);
  // Del papel al teléfono: una sola persona por boleto.
  const pasar = async (p, codigo) => { await rpc(S[p], 'canjear_codigo', { p_codigo: codigo.toLowerCase() }); const n = await rpc(S[p], 'mi_noche'); return rpc(S.recepcion, 'puerta_escanear', { p_qr: (await rpc(S[p], 'qr_entrada', { p_entrada: n.entrada_id })).qr }); };
  const g = await pasar('gina', dos); assert.equal(g.ya_entro, null); await falla(rpc(S.hugo, 'canjear_codigo', { p_codigo: dos }), /Otra persona/);
  assert.equal((await rpc(S.recepcion, 'puerta_confirmar', { p_entrada: g.entrada_id })).ingresados, base + 2); await falla(rpc(S.recepcion, 'puerta_boleto', { p_local: id.local, p_codigo: dos }), /ya se usó/);
  const h = await pasar('hugo', uno_); assert.ok(h.ya_entro, 'la puerta ve que ese boleto ya entró'); assert.equal((await rpc(S.recepcion, 'puerta_confirmar', { p_entrada: h.entrada_id })).ingresados, base + 2, 'activar la app no suma otra persona');
  await falla(rpc(S.caja, 'ventanilla_anular', { p_venta: v.venta_id, p_motivo: 'Se arrepintió' }), /ya entró/);
  const t = await rpc(S.caja, 'ventanilla_vender', { ...venta, p_cantidad: 3, p_medio: 'efectivo', p_clave: randomUUID(), p_entran: true }); assert.equal(await van(), base + 5);
  await rpc(S.caja, 'ventanilla_anular', { p_venta: t.venta_id, p_motivo: 'Se arrepintió' }); assert.equal(await van(), base + 2); await falla(rpc(S.caja, 'ventanilla_anular', { p_venta: t.venta_id, p_motivo: 'Se arrepintió' }), /ya está anulada/);
  assert.equal((await uno(`select estado from pagos where venta_entrada_id = $1`, [t.venta_id])).estado, 'reembolsado');
  // Se arrepiente una sola persona: las otras dos entradas y su plata siguen.
  const w = await rpc(S.caja, 'ventanilla_vender', { ...venta, p_cantidad: 3, p_clave: randomUUID() }), [malo] = await rpc(S.caja, 'ventanilla_anular', { p_venta: w.venta_id, p_motivo: 'Se arrepintió', p_cuantas: 1 });
  assert.equal(Number((await uno(`select sum(monto) m from pagos where venta_entrada_id = $1 and estado = 'pagado'`, [w.venta_id])).m), 18000); assert.equal((await rpc(S.caja, 'ventanilla_estado', { p_local: id.local })).ventas.find((x) => x.id === w.venta_id).cantidad, 2);
  assert.ok(w.codigos.includes(malo)); await falla(rpc(S.recepcion, 'puerta_boleto', { p_local: id.local, p_codigo: malo }), /anul/i); await falla(rpc(S.caja, 'ventanilla_anular', { p_venta: w.venta_id, p_motivo: 'Se arrepintió', p_cuantas: 5 }), /tiene 2/);
  await rpc(S.caja, 'ventanilla_anular', { p_venta: w.venta_id, p_motivo: 'Se arrepintió' }); assert.equal(await van(), base + 2);
  const c = await rpc(S.admin, 'cierre_previo', { p_noche: id.noche }); assert.equal(c.dentro, base + 2); await falla(rpc(S.caja, 'cierre_previo', { p_noche: id.noche }), /rol/);
  assert.ok((await rpc(S.gina, 'mis_entradas')).some((x) => x.noche_id === id.noche)); await falla(rpc(S.gina, 'retirar_invitacion', { p_pedido: randomUUID() }), /ya no está/);
  await falla(rpc(S.admin, 'central_correo_libre', { p_correo: 'a@b.cl' }), /central/i);
});

test('caja: el pedido de la app se paga en el local, y lo vendido sin app llega a la barra', async () => {
  await falla(rpc(S.gina, 'pagar_simulado', { p_pago: randomUUID(), p_medio: 'oro' }), /cómo pagar/);
  const pide = async () => { const r = await rpc(S.gina, 'crear_pedido', { p_items: [{ producto_id: id.agua, cantidad: 2 }] }); return { ...r, codigo: await rpc(S.gina, 'pagar_en_caja', { p_pago: r.pago_id }) }; };
  const p = await pide(), mios = async () => rpc(S.gina, 'mis_pedidos'); assert.equal((await mios())[0].estado, 'pendiente_pago'); assert.equal((await mios())[0].en_caja, true);
  assert.ok(!(await rpc(S.barra, 'barra_cola', { p_local: id.local })).pedidos.some((x) => x.id === p.pedido_id), 'sin pagar no llega a la barra');
  const [c] = (await rpc(S.caja, 'pedidos_por_cobrar', { p_local: id.local })).pedidos; assert.equal(c.codigo, p.codigo); assert.equal(c.cliente, 'gina');
  await falla(rpc(S.recepcion, 'cobrar_pedido', { p_pedido: p.pedido_id, p_medio: 'efectivo' }), /rol/); await falla(rpc(S.hugo, 'cancelar_en_caja', { p_pedido: p.pedido_id }), /no se puede/);
  assert.equal((await rpc(S.caja, 'cobrar_pedido', { p_pedido: p.pedido_id, p_medio: 'efectivo' })).total, 3000); await falla(rpc(S.caja, 'cobrar_pedido', { p_pedido: p.pedido_id, p_medio: 'efectivo' }), /ya no está por cobrar/);
  assert.ok((await rpc(S.barra, 'barra_cola', { p_local: id.local })).pedidos.some((x) => x.id === p.pedido_id)); const g = await uno(`select proveedor, cobrado_por from pagos where id = $1`, [p.pago_id]); assert.equal(g.proveedor, 'efectivo'); assert.equal(g.cobrado_por, id.caja);
  const x = await pide(); await rpc(S.gina, 'cancelar_en_caja', { p_pedido: x.pedido_id }); assert.equal((await mios())[0].estado, 'anulado');
  await pide(); await pide(); await pide(); await falla(pide(), /3 pedidos/); await q(`update pedidos set estado = 'anulado' where estado = 'pendiente_pago' and comprador = $1`, [id.gina]);
  await S.admin.from('locales').update({ medios_pago: ['webpay'] }).eq('id', id.local); await falla(pide(), /no recibe el pago en la caja/); assert.ok((await S.admin.from('locales').update({ medios_pago: [] }).eq('id', id.local)).error);
  await S.admin.from('locales').update({ medios_pago: ['webpay', 'caja'] }).eq('id', id.local); assert.deepEqual(await rpc(S.gina, 'medios_de_pago', { p_local: id.local }), ['webpay', 'caja']);
  // Sin app: paga en la caja, recibe un número y retira en la barra.
  const stock = async () => Number((await uno('select stock from insumos where id=$1', [id.pisco])).stock), antes = await stock();
  const v = await rpc(S.caja, 'venta_manual', { p_local: id.local, p_items: [{ producto_id: id.sour, cantidad: 1 }], p_medio: 'tarjeta', p_clave: randomUUID(), p_a_barra: true });
  assert.equal((await rpc(S.barra, 'barra_cola', { p_local: id.local })).pedidos.find((y) => y.id === v.pedido_id).vale, true); assert.equal(await stock(), antes);
  await falla(rpc(S.barra, 'barra_entregar_vale', { p_pedido: v.pedido_id }), /no está listo/); await alistar(v.pedido_id); await falla(rpc(S.caja, 'barra_entregar_vale', { p_pedido: v.pedido_id }), /rol/);
  assert.equal(await rpc(S.barra, 'barra_entregar_vale', { p_pedido: v.pedido_id }), v.codigo); assert.equal(await stock(), antes - 90);
  await falla(rpc(S.barra, 'barra_entregar_vale', { p_pedido: p.pedido_id }), /rol/, 'un pedido de la app se entrega solo con su código');
});

test('conexión: entradas, cobros y ventas del sistema del local quedan registradas una vez', async () => {
  const k = await rpc(S.admin, 'crear_llave', { p_local: id.local, p_nombre: 'Ticketera', p_permisos: ['leer', 'invitados', 'cobros'] }), solo = await rpc(S.admin, 'crear_llave', { p_local: id.local, p_nombre: 'Solo lee', p_permisos: ['leer'] });
  const api = (accion, datos = {}, l = k) => rpc(root, 'api_local', { p_hash: createHash('sha256').update(l).digest('hex'), p_accion: accion, p_datos: { evento: id.noche, ...datos } });
  const entradas = [{ codigo: 'TK-1', precio: 7000, medio: 'efectivo' }, { codigo: 'TK-2', precio: 7000, tipo: 'VIP' }]; for (const a of ['POST ventas', 'POST pagos', 'GET pedidos', 'POST entradas']) await falla(api(a, {}, solo), /permiso/);
  const r = await api('POST entradas', { entradas }); assert.equal(r.agregadas, 2); assert.deepEqual(await api('POST entradas', { entradas }), { ...r, agregadas: 0 });
  await falla(rpc(S.gina, 'canjear_codigo', { p_codigo: 'TK-1' }), /no existe/, 'el código impreso por otro sistema se puede adivinar: no sirve en la app');
  const b = await rpc(S.recepcion, 'puerta_boleto', { p_local: id.local, p_codigo: 'TK-1' }); assert.equal(b.origen, 'externo'); await rpc(S.recepcion, 'puerta_boleto_entra', { p_boleto: b.boleto_id });
  await falla(api('POST entradas', { entradas: [{ codigo: 'TK-1', estado: 'anulada' }] }), /ya se usó/); assert.equal((await api('POST entradas', { entradas: [{ codigo: 'TK-2', estado: 'anulada' }] })).anuladas, 1); await falla(rpc(S.recepcion, 'puerta_boleto', { p_local: id.local, p_codigo: 'TK-2' }), /anulada/);
  assert.deepEqual((await api('GET entradas')).filter((x) => x.codigo).map((x) => [x.codigo, x.estado]).sort(), [['TK-1', 'usada'], ['TK-2', 'anulada']]);
  const o = await rpc(S.gina, 'crear_pedido', { p_items: [{ producto_id: id.agua, cantidad: 1 }] }), codigo = await rpc(S.gina, 'pagar_en_caja', { p_pago: o.pago_id }), lista = await api('GET pedidos');
  assert.equal(lista[0].pedido, codigo); assert.doesNotMatch(JSON.stringify(lista), /gina|cliente/); assert.equal((await api('POST pagos', { pagos: [{ pedido: codigo, medio: 'tarjeta', boleta: 'B-9' }] })).cobrados, 1); assert.equal((await api('POST pagos', { pagos: [{ pedido: codigo }] })).cobrados, 0);
  assert.equal((await uno(`select estado from pedidos where id = $1`, [o.pedido_id])).estado, 'pagado');
  const ventas = [{ referencia: 'V-1', medio: 'efectivo', productos: [{ nombre: 'Piscola', cantidad: 2, precio: 4500 }] }]; assert.equal((await api('POST ventas', { ventas })).registradas, 1); assert.equal((await api('POST ventas', { ventas })).registradas, 0);
  await falla(api('POST ventas', { ventas: [{ referencia: 'V-2', productos: [{ sku: 'NO', cantidad: 1, precio: 1 }] }] }), /no está en la carta/);
  const caja = await rpc(S.admin, 'caja_noche', { p_noche: id.noche }), real = await uno(`select sum(g.monto)::int t from pagos g left join entradas e on e.id = g.entrada_id left join ventas_entrada ve on ve.id = g.venta_entrada_id left join reservas rv on rv.id = g.reserva_id left join pedidos p on p.id = g.pedido_id where $1 in (e.noche_id, ve.noche_id, rv.noche_id, p.noche_id) and g.estado <> 'pendiente' and g.monto > 0`, [id.noche]);
  assert.equal(caja.movimientos.reduce((s, m) => s + m.monto, 0), real.t); assert.deepEqual([...new Set(caja.movimientos.map((m) => m.canal))].sort(), ['app', 'caja', 'manual', 'otro_sistema', 'ventanilla']);
  const n = await rpc(S.admin, 'resumen_noche', { p_noche: id.noche }); assert.equal(n.ventas_entradas + n.ventas_barra + n.ventas_mesas, caja.medios.reduce((s, m) => s + m.neto, 0)); assert.ok(n.papel.ventanilla === 2 && n.papel.externas === 1);
  const tb = await rpc(S.admin, 'tablero', { p_local: id.local }); assert.equal(tb.tramos.reduce((s, x) => s + (x.ingresos ?? 0), 0), tb.ingresados);
});

test('papeles: privados, con fecha de la foto, y solo de quien tiene el permiso', async () => {
  const L = { local_id: id.local }, { data: [p], error } = await S.admin.from('papeles').insert({ ...L, nombre: 'Resolución sanitaria', estado: 'listo', vence: '2020-01-01' }).select(); assert.ok(!error, error?.message);
  const ruta = `${id.local}/${randomUUID()}.jpg`, sube = (c, r) => c.storage.from('papeles').upload(r, jpg(), { contentType: 'image/jpeg' });
  assert.ok((await sube(S.barra, ruta)).error); assert.ok((await sube(S.ajeno, ruta)).error); assert.ok((await sube(S.admin, `${id.otro}/x.jpg`)).error, 'no sube a la carpeta de otro local'); assert.equal((await sube(S.admin, ruta)).error, null);
  const q1 = (await S.admin.from('papeles').update({ archivo: ruta }).eq('id', p.id).select()).data[0]; assert.ok(q1.archivo_en, 'queda la fecha de la foto');
  assert.ok((await S.admin.from('papeles').update({ archivo_en: '2020-01-01' }).eq('id', p.id)).error, 'nadie cambia esa fecha a mano'); assert.ok((await S.admin.from('papeles').update({ archivo: `${id.otro}/x.jpg` }).eq('id', p.id)).error);
  for (const x of ['barra', 'recepcion', 'ajeno', 'ana']) { assert.equal((await S[x].from('papeles').select('*')).data?.length ?? 0, 0, x); assert.ok((await S[x].storage.from('papeles').createSignedUrl(ruta, 60)).error, x); }
  await falla(rpc(S.barra, 'avisos_plan', { p_local: id.local }), /rol/); assert.equal((await rpc(S.admin, 'avisos_plan', { p_local: id.local })).papeles.length, 1);
  // Un papel vencido avisa y no impide nada: la noche sigue abierta y se puede publicar.
  assert.equal((await S.admin.from('noches').update({ publicada: true }).eq('id', id.noche).select()).data.length, 1);
});

test('planificador: un plan por evento, permisos, plata real que cuadra con la caja y nada de otro local', async () => {
  const plan = { p_noche: id.noche, p_tipo: 'club', p_plata: { personas: 100, gasto: 9000 }, p_tarjetas: [{ zona: 'permisos', titulo: 'Permiso municipal', para: '2020-01-01' }, { zona: 'personal', titulo: 'Guardias', para: '2030-01-01', cantidad: 4, costo: 45000 }], p_horas: [{ hora: '23:00', que: 'Se abre la puerta' }] };
  for (const x of ['barra', 'recepcion', 'ajeno', 'ana']) await falla(rpc(S[x], 'crear_plan', plan), /rol/);
  await rpc(S.admin, 'crear_plan', plan); await falla(rpc(S.admin, 'crear_plan', plan), /ya tiene un plan/);
  const d = await rpc(S.admin, 'plan_noche', { p_noche: id.noche }), [a, b] = d.tarjetas; assert.deepEqual([d.plan.precio, a.titulo, b.cantidad, d.horas.length], [8000, 'Permiso municipal', 4, 1]); assert.equal(d.papeles[0].nombre, 'Resolución sanitaria');
  const caja = (await rpc(S.admin, 'caja_noche', { p_noche: id.noche })).medios, suma = (c) => caja.filter((m) => m.concepto === c).reduce((t, m) => t + m.neto, 0);
  assert.ok(suma('Barra') > 0); assert.deepEqual([d.real.entrada, d.real.barra], [suma('Entrada'), suma('Barra')]); assert.equal(d.real.personas, (await rpc(S.admin, 'resumen_noche', { p_noche: id.noche })).ingresados);
  assert.equal((await rpc(S.admin, 'avisos_plan', { p_local: id.local })).eventos[0].atrasadas, 1);
  // Con el permiso marcado planifica, pero no ve las ventas. Sin él, nada.
  await sesion('plan', false); const { id: fila } = await uno(`insert into equipo (local_id, user_id, nombre, rol, permisos) values ($1,$2,'Plan','oficina','{planificar}') returning id`, [id.local, id.plan]);
  const suyo = await rpc(S.plan, 'plan_noche', { p_noche: id.noche }); assert.equal(suyo.real, null); assert.equal(suyo.gasto_habitual, null);
  assert.equal((await S.plan.from('plan_tarjetas').update({ estado: 2 }).eq('id', a.id).select()).data[0].estado, 2); assert.deepEqual((({ personas, medidas }) => [personas, medidas])((await S.plan.from('planes').update({ personas: 150, medidas: { lugar: 'local' } }).eq('noche_id', id.noche).select()).data[0]), [150, { lugar: 'local' }]);
  await falla(rpc(S.admin, 'quitar_plan', { p_noche: id.noche }), /trabajo hecho/); await falla(rpc(S.ajeno, 'quitar_plan', { p_noche: id.noche }), /rol/);
  const base = { noche_id: id.noche, local_id: id.local, titulo: 'X', para: '2030-01-01' }; assert.equal((await S.plan.from('plan_tarjetas').insert({ ...base, zona: 'publico' }).select()).error, null); assert.ok((await S.plan.from('plan_tarjetas').insert({ ...base, zona: 'otra' })).error);
  assert.ok((await S.ajeno.from('plan_tarjetas').insert({ ...base, local_id: id.otro, zona: 'publico' })).error, 'no cuelga tarjetas del evento de otro local');
  assert.equal((await S.plan.from('papeles').select('*')).data.length, 0); assert.ok((await S.plan.from('planes').insert({ noche_id: id.noche, local_id: id.local, tipo: 'club' })).error);
  await S.admin.from('equipo').update({ permisos: [] }).eq('id', fila); await falla(rpc(S.plan, 'plan_noche', { p_noche: id.noche }), /rol/);
  for (const t of ['planes', 'plan_tarjetas', 'plan_horas']) for (const x of ['plan', 'barra', 'ajeno', 'ana']) assert.equal((await S[x].from(t).select('*')).data?.length ?? 0, 0, `${t} ${x}`);
});

test('accesos: por evento, con término y delegados, sin que nadie dé más de lo que tiene', async () => {
  for (const x of ['prod', 'ayuda', 'mano', 'nuevo1', 'nuevo2', 'nuevo3', 'nuevo4']) await sesion(x, false);
  const jefa = await uno('select id, user_id from equipo where local_id = $1 and user_id = $2', [id.local, id.admin]), ev = async (n, d) => (await uno(`insert into noches (local_id, nombre, abre, cierra, publicada, precio_entrada) values ($1, $2, now() + make_interval(days => $3), now() + make_interval(days => $3, hours => 5), true, 5000) returning id`, [id.local, n, d])).id, mia = await ev('Fiesta de la productora', 60), ajena = await ev('Fiesta ajena', 70);
  const dar = (quien, user, rol, permisos, noches = null, hasta = null, local = id.local) => rpc(root, 'inscribir_persona', { p_quien: id[quien], p_local: local, p_user: id[user], p_nombre: user, p_rol: rol, p_permisos: permisos, p_noches: noches, p_hasta: hasta });
  for (const f of ['inscribir_persona', 'puede_reiniciar', 'equipo_que_maneja']) assert.ok((await S.admin.rpc(f, f === 'inscribir_persona' ? { p_quien: id.admin, p_local: id.local, p_user: id.prod, p_nombre: 'x', p_rol: 'admin', p_permisos: [], p_noches: null, p_hasta: null } : f === 'puede_reiniciar' ? { p_quien: id.admin, p_equipo: jefa.id } : { p_quien: id.admin, p_local: id.local })).error, `${f} es solo del servidor`);
  // A cargo de un solo evento.
  const prod = await dar('admin', 'prod', 'oficina', ['eventos', 'planificar', 'mesas', 'cortesias', 'numeros', 'equipo'], [mia]);
  assert.match((await uno(`select que from registro where local_id = $1 and clase = 'equipo' order by id desc limit 1`, [id.local])).que, /Sumó a prod como oficina .*solo en Fiesta de la productora/);
  assert.deepEqual((await S.prod.from('noches').select('id').eq('local_id', id.local).eq('id', ajena)).data.length + 0, (await S.ana.from('noches').select('id').eq('id', ajena)).data.length, 'lo ajeno lo ve igual que cualquiera, no como equipo');
  assert.equal((await S.prod.from('noches').update({ descripcion: 'Con banda' }).eq('id', mia).select()).data.length, 1); assert.equal((await S.prod.from('noches').update({ descripcion: 'x' }).eq('id', ajena).select()).data?.length ?? 0, 0);
  assert.ok((await S.prod.from('noches').insert({ local_id: id.local, nombre: 'Otra', abre: new Date(Date.now() + 80 * 864e5), cierra: new Date(Date.now() + 80.1 * 864e5) }).select()).error, 'no crea otros eventos');
  const plan = (n) => ({ p_noche: n, p_tipo: 'club', p_plata: { personas: 50 }, p_tarjetas: [], p_horas: [] }); await rpc(S.prod, 'crear_plan', plan(mia)); await falla(rpc(S.prod, 'crear_plan', plan(ajena)), /rol/); assert.equal((await rpc(S.prod, 'plan_noche', { p_noche: mia })).plan.personas, 50); assert.equal((await S.prod.from('planes').select('noche_id')).data.length, 1);
  await rpc(S.prod, 'caja_noche', { p_noche: mia }); for (const f of ['caja_noche', 'reservas_noche', 'exportar_ventas', 'plan_noche']) await falla(rpc(S.prod, f, { p_noche: ajena }), /rol/); for (const f of ['resultados', 'informe_datos', 'vigilancia', 'personal', 'ia_abrir', 'avisos_plan']) await falla(rpc(S.prod, f, { p_local: id.local, ...(f === 'informe_datos' && { p_desde: '2026-01-01', p_hasta: '2026-01-02' }) }), /rol|function/);
  assert.deepEqual(Object.keys(await rpc(S.prod, 'preventa', { p_local: id.local })), [mia]);
  assert.equal((await S.prod.from('codigos').insert({ local_id: id.local, codigo: 'PRODU1', tipo: 'cortesia', nombre: 'Prensa', noche_id: mia, cupo: 2 }).select()).error, null); for (const n of [ajena, null]) assert.ok((await S.prod.from('codigos').insert({ local_id: id.local, codigo: 'PRODU2', tipo: 'cortesia', nombre: 'Prensa', noche_id: n, cupo: 2 }).select()).error); assert.ok((await rpc(S.prod, 'codigos_local', { p_local: id.local })).every((c) => c.noche_id === mia));
  for (const t of ['personas', 'papeles', 'proveedores', 'insumos', 'egresos', 'informes']) assert.equal((await S.prod.from(t).select('*')).data?.length ?? 0, 0, t); assert.ok((await S.prod.from('productos').insert({ local_id: id.local, nombre: 'X', categoria: 'Tragos', precio: 1 })).error);
  // Suma a su gente, solo en su evento y solo con lo que tiene.
  const ayuda = await dar('prod', 'ayuda', 'oficina', ['cortesias'], [mia]); for (const [r, p, n] of [['oficina', ['cortesias'], null], ['oficina', ['cortesias'], [mia, ajena]], ['oficina', ['carta'], null], ['oficina', ['equipo'], [mia]], ['recepcion', [], [mia]], ['admin', [], null], ['totem', [], null]]) await falla(dar('prod', 'nuevo1', r, p, n), /permisos|evento|administración|Tu rol/);
  await falla(dar('ayuda', 'nuevo1', 'oficina', ['cortesias'], [mia]), /rol/); await falla(dar('ajeno', 'nuevo1', 'oficina', ['cortesias']), /rol/); await falla(dar('prod', 'nuevo1', 'oficina', ['cortesias'], [mia], null, id.otro), /rol/);
  assert.deepEqual((await S.prod.from('equipo').select('id')).data.map((x) => x.id).sort(), [ayuda, prod].sort(), 've solo a la gente de su evento'); assert.equal((await S.ayuda.from('equipo').select('id')).data.length, 1);
  for (const [quien, c] of [[ayuda, { permisos: ['numeros', 'eventos'] }]]) assert.equal((await S.prod.from('equipo').update(c).eq('id', quien).select()).data.length, 1); for (const c of [{ permisos: ['carta'], noches: null }, { rol: 'admin', permisos: [], noches: null }, { noches: [mia, ajena] }, { permisos: ['equipo'] }]) assert.ok((await S.prod.from('equipo').update(c).eq('id', ayuda).select()).error, JSON.stringify(c));
  assert.equal((await S.prod.from('equipo').update({ noches: null }).eq('id', prod).select()).data?.length ?? 0, 0, 'nadie cambia lo suyo'); assert.equal((await S.prod.from('equipo').update({ activo: false }).eq('id', jefa.id).select()).data?.length ?? 0, 0);
  // Delegar en todo el local: reparte lo que tiene, sin tocar a quien administra.
  const mano = await dar('admin', 'mano', 'oficina', ['carta', 'equipo', 'barra']); await dar('mano', 'nuevo2', 'barra', []); await falla(dar('mano', 'nuevo3', 'oficina', ['numeros']), /también tienes/); await falla(dar('mano', 'nuevo3', 'admin', []), /administración/); assert.ok((await S.mano.from('equipo').update({ activo: false }).eq('id', jefa.id).select()).error); assert.ok((await S.mano.from('equipo').update({ activo: false }).eq('id', prod).select()).error, 'no maneja a quien tiene más que ella');
  // Cambiar la clave de alguien es entrar como esa persona: mismas reglas.
  const puede = async (q, e) => (await rpc(root, 'puede_reiniciar', { p_quien: id[q], p_equipo: e })); assert.equal((await puede('admin', prod)).user, id.prod); assert.equal((await puede('prod', ayuda)).user, id.ayuda); for (const [q, e] of [['mano', prod], ['prod', jefa.id], ['mano', jefa.id], ['prod', prod], ['ayuda', prod], ['ajeno', prod]]) assert.ok((await puede(q, e)).error, q);
  await q(`insert into equipo (local_id, user_id, nombre, rol) values ($1, $2, 'ayuda', 'barra')`, [id.otro, id.ayuda]); assert.match((await puede('admin', ayuda)).error, /otro local/);
  // Con fecha de término: deja de servir solo, y no se puede dar uno más largo que el propio.
  await falla(dar('admin', 'nuevo3', 'oficina', ['carta'], null, new Date(Date.now() - 1e3)), /ya pasó/); const fin = new Date(Date.now() + 5 * 864e5); await q('update equipo set hasta = $1 where id = $2', [fin, mano]); await falla(dar('mano', 'nuevo3', 'barra', []), /termina antes/); await dar('mano', 'nuevo3', 'barra', [], null, fin);
  assert.equal((await S.mano.from('locales').select('id').eq('id', id.local)).data.length, 1); assert.equal((await S.mano.from('productos').update({ descripcion: '' }).eq('local_id', id.local).select()).data.length > 0, true); await q(`update equipo set hasta = now() - interval '1 minute' where id = $1`, [mano]); assert.equal((await S.mano.from('productos').update({ descripcion: '' }).eq('local_id', id.local).select()).data?.length ?? 0, 0); await falla(dar('mano', 'nuevo4', 'barra', [], null, fin), /rol/);
  // Un puesto por evento sirve solo cerca de su evento.
  await dar('admin', 'nuevo4', 'recepcion', [], [mia]); await falla(rpc(S.nuevo4, 'puerta_boleto', { p_local: id.local, p_codigo: 'x' }), /rol/); assert.equal((await uno(`select set_config('request.jwt.claims', $1, false), set_config('demo.uid', $2, false), 1 as x`, [JSON.stringify({ sub: id.nuevo4 }), id.nuevo4])).x, 1);
  const r = async () => (await uno(`select privado.tiene_rol($1, 'recepcion') as r`, [id.local])).r; assert.equal(await r(), false); await q(`update noches set abre = now() + interval '3 hours', cierra = now() + interval '8 hours' where id = $1`, [mia]).catch(() => {}); await q(`update equipo set noches = array[$1::uuid] where user_id = $2`, [id.noche, id.nuevo4]); const cerca = (await uno(`select now() between abre - interval '12 hours' and cierra + interval '6 hours' as c from noches where id = $1`, [id.noche])).c; assert.equal(await r(), cerca); await q(`select set_config('request.jwt.claims', '', false), set_config('demo.uid', '', false)`);
  await q('delete from equipo where user_id = any($1)', [[id.prod, id.ayuda, id.mano, id.nuevo1, id.nuevo2, id.nuevo3, id.nuevo4]]); await q('delete from codigos where noche_id = $1', [mia]); await q('delete from noches where id = any($1)', [[mia, ajena]]);
});

test('asistente: administración o quien tenga el permiso, con tope por mes y sin datos de clientes ni contactos', async () => {
  await db.query(`update equipo set permisos = '{planificar,papeles,numeros}' where local_id = $1 and user_id = $2`, [id.local, id.plan]);
  for (const x of ['plan', 'barra', 'recepcion', 'ajeno', 'ana']) await falla(rpc(S[x], 'ia_abrir', { p_local: id.local, p_noche: id.noche }), /rol/);
  const usos = () => uno('select count(*)::int as n from ia_usos where local_id = $1', [id.local]); assert.equal((await usos()).n, 0, 'lo rechazado no gasta');
  const a = await rpc(S.admin, 'ia_abrir', { p_local: id.local, p_noche: id.noche }), t = JSON.stringify(a.datos); assert.deepEqual([a.usadas, a.tope], [1, 300]); assert.ok(a.datos.plan.tarjetas.length && a.datos.insumos.length && a.datos.plan.equipo.some((e) => e.cargo === 'barra')); assert.equal((await rpc(S.admin, 'ia_abrir', { p_local: id.local })).datos.plan, null); await db.query('delete from ia_usos where id <> $1', [a.uso]);
  assert.ok(!/"(telefono|correo|contacto|user_id|equipo_id|archivo|nota)"/.test(t), 'no salen contactos ni archivos'); await falla(rpc(S.admin, 'ia_abrir', { p_local: id.otro }), /rol/);
  // Con el permiso, ve solo lo que ya podía ver.
  await db.query(`update equipo set permisos = '{asistente,proveedores}' where local_id = $1 and user_id = $2`, [id.local, id.plan]); const suyo = await rpc(S.plan, 'ia_abrir', { p_local: id.local, p_noche: id.noche }); assert.deepEqual(['proveedores', 'insumos', 'personas', 'turnos', 'artistas', 'ultimos_30_dias', 'plan'].map((k) => !!suyo.datos[k]), [true, true, false, false, false, false, false]); assert.ok(suyo.datos.documentos.every((x) => x.tipo !== 'liquidacion' && x.tipo !== 'permiso')); await falla(rpc(S.plan, 'ia_estado', { p_local: id.local }), /rol/); await db.query('delete from ia_usos where id = $1', [suyo.uso]);
  // La cuenta propia de la empresa quita el tope, y su llave no se puede leer desde el portal.
  const g = (await uno('select grupo from locales where id = $1', [id.local])).grupo; await db.query(`insert into ia_llaves (grupo, cifrada, pista) values ($1, 'secreta', 'abcd')`, [g]); await db.query('update locales set ia_tope = 0 where id = $1', [id.local]); assert.equal((await rpc(S.admin, 'ia_abrir', { p_local: id.local })).propia, true); const st = await rpc(S.admin, 'ia_estado', { p_local: id.local }); assert.equal(st.pista, 'abcd'); assert.ok(!JSON.stringify(st).includes('secreta')); assert.ok((await S.admin.from('ia_llaves').select('*')).error); await db.query('delete from ia_llaves'); await db.query('delete from ia_usos where id <> $1', [a.uso]);
  for (const x of ['ana', 'beto']) assert.ok(id[x] && !t.includes(id[x]), 'no salen personas de la app'); assert.ok(!/telefono|denuncia|mensaje|match/i.test(Object.keys(a.datos).join()));
  await db.query('update locales set ia_tope = 1 where id = $1', [id.local]); await falla(rpc(S.admin, 'ia_abrir', { p_local: id.local, p_noche: id.noche }), /Ya se usaron las 1 preguntas/);
  await db.query(`update ia_usos set creado = now() - interval '40 days' where local_id = $1`, [id.local]); assert.equal((await rpc(S.admin, 'ia_abrir', { p_local: id.local, p_noche: id.noche })).usadas, 1, 'el mes nuevo parte de cero');
  assert.ok((await S.admin.from('locales').update({ ia_tope: 9999 }).eq('id', id.local).select()).error, 'el tope no se cambia desde el portal'); assert.ok((await S.admin.from('ia_usos').select('*')).error);
  const f = a.datos.plan.tarjetas[0]; await db.query(`update plan_tarjetas set cambiada = now() - interval '9 days' where id = $1`, [f.id]); await S.admin.from('plan_tarjetas').update({ orden: 7 }).eq('id', f.id); const cuando = async () => (await uno(`select now() - cambiada < interval '1 minute' as recien from plan_tarjetas where id = $1`, [f.id])).recien;
  assert.equal(await cuando(), false, 'moverla no es un cambio'); await S.admin.from('plan_tarjetas').update({ detalle: 'Otro' }).eq('id', f.id); assert.equal(await cuando(), true);
});

test('gestión desde el asistente: datos según permiso, borradores que se deshacen y nada de clientes', async () => {
  const L = id.local, q = (t, v) => db.query(t, v), dia = (n) => new Date(Date.now() + n * 864e5).toISOString(); const usos = (await q('select id from ia_usos')).rows.map((x) => x.id); await q('update locales set ia_tope = 300 where id = $1', [L]);
  const d = (await rpc(S.admin, 'ia_abrir', { p_local: L })).datos; assert.deepEqual(Object.values(d.puede_gestionar), Array(8).fill(true)); assert.ok(d.accesos.some((x) => x.yo && x.titular !== undefined) && !JSON.stringify(d.accesos).includes('@')); assert.ok(Array.isArray(d.otros_lugares) && 'ahora' in d); assert.doesNotMatch(JSON.stringify([d.otros_lugares, d.ahora]), /likes|match|denuncia|ayuda/); assert.ok(d.productos.length && Array.isArray(d.mesas) && Array.isArray(d.codigos) && Array.isArray(d.promociones)); assert.ok('precio' in d.eventos[0] && 'entradas' in d.eventos[0]); assert.doesNotMatch(JSON.stringify([d.mesas, d.codigos]), /"(codigo|telefono|a_nombre)"/);
  await q(`update equipo set permisos = '{asistente,carta}' where local_id = $1 and user_id = $2`, [L, id.plan]); const c = (await rpc(S.plan, 'ia_abrir', { p_local: L })).datos; assert.deepEqual([c.accesos, c.ahora, c.otros_lugares], [undefined, undefined, undefined]); assert.deepEqual([!!c.productos, !!c.mesas, !!c.codigos, !!c.promociones, c.puede_gestionar.carta, c.puede_gestionar.eventos], [true, false, false, false, true, false]);
  // Crear con id propio, y deshacer solo si nadie lo alcanzó a usar.
  const e = randomUUID(), nuevo = { id: e, local_id: L, nombre: 'Borrador IA', abre: dia(300), cierra: dia(300.2), precio_entrada: 5000, publicada: false }; assert.ok((await S.plan.from('noches').insert(nuevo).select()).error, 'la carta no crea eventos'); assert.equal((await S.admin.from('noches').insert(nuevo).select()).error, null);
  await falla(rpc(S.plan, 'descartar_noche', { p_noche: e }), /rol/); await q('update noches set publicada = true where id = $1', [e]); await falla(rpc(S.admin, 'descartar_noche', { p_noche: e }), /ya se ve en la app/); await q('update noches set publicada = false where id = $1', [e]);
  const t = await rpc(S.admin, 'pedir_turnos', { p_noche: e, p_cargo: 'Guardia', p_cantidad: 1, p_entra: '22:00', p_sale: '05:00', p_valor: 0, p_personas: [] }); await falla(rpc(S.admin, 'descartar_noche', { p_noche: e }), /ya tiene entradas, turnos/); await q('delete from turnos where id = any($1)', [t]); await rpc(S.admin, 'descartar_noche', { p_noche: e }); assert.equal((await uno('select count(*)::int as n from noches where id = $1', [e])).n, 0); await falla(rpc(S.admin, 'descartar_noche', { p_noche: id.noche }), /./);
  const i = randomUUID(); assert.equal((await S.admin.from('insumos').insert({ id: i, local_id: L, nombre: 'Menta', unidad: 'g', minimo: 0 }).select()).error, null); await rpc(S.admin, 'quitar_insumo', { p_insumo: i }); const usado = await uno('select insumo_id as id from inventario_movimientos m join insumos i on i.id = m.insumo_id where i.local_id = $1 limit 1', [L]); await falla(rpc(S.admin, 'quitar_insumo', { p_insumo: usado.id }), /ya se usó/); await falla(rpc(S.plan, 'quitar_insumo', { p_insumo: usado.id }), /rol/);
  await falla(rpc(S.ana, 'cumplimiento', { p_local: L }), /rol/); await q(`update equipo set permisos = '{}' where local_id = $1 and user_id = $2`, [L, id.plan]); await q('delete from ia_usos where id <> all($1::uuid[])', [usos]); await q('update locales set ia_tope = 1 where id = $1', [L]);
});

test('personal, proveedores y artistas: cada quien ve lo suyo, las cuentas cuadran y nada sale del local', async () => {
  const L = id.local, bien = async (p) => { const { data, error } = await p; assert.ok(!error, error?.message); return data; }, stock = async () => Number((await uno('select stock from insumos where id = $1', [id.pisco])).stock);
  const [pers] = await bien(S.admin.from('personas').insert({ local_id: L, nombre: 'Guardia Uno', cargo: 'Guardia', valor: 40000, equipo_id: (await uno('select id from equipo where local_id = $1 and user_id = $2', [L, id.recepcion])).id }).select()), [otra] = await bien(S.admin.from('personas').insert({ local_id: L, nombre: 'Guardia Dos', cargo: 'Guardia' }).select());
  const ajena = await uno(`insert into personas (local_id, nombre, cargo) values ($1, 'De otra empresa', 'Guardia') returning id`, [id.otro]);
  for (const x of ['barra', 'recepcion', 'ajeno', 'ana']) { for (const t of ['personas', 'turnos', 'proveedores', 'compras', 'compra_items', 'artistas', 'presentaciones', 'egresos']) assert.equal((await S[x].from(t).select('*').eq('local_id', L)).data?.length ?? 0, 0, `${x} no ve ${t}`); for (const [f, a] of [['personal', { p_local: L }], ['compras_local', { p_local: L }], ['artistas_local', { p_local: L }], ['vigilancia', { p_local: L }], ['turnos_noche', { p_noche: id.noche }], ['pedir_turnos', { p_noche: id.noche, p_cargo: 'Guardia', p_cantidad: 1, p_entra: '22:00', p_sale: '05:00', p_valor: 0 }], ['guardar_compra', { p_local: L, p_datos: {} }]]) await falla(rpc(S[x], f, a), /rol/); }
  // Turnos: se piden cinco, dos con nombre. El valor sale de la ficha si no se escribe.
  const ids = await rpc(S.admin, 'pedir_turnos', { p_noche: id.noche, p_cargo: 'Guardia', p_cantidad: 5, p_entra: '22:00', p_sale: '05:00', p_valor: 0, p_personas: [pers.id, otra.id] }); assert.equal(ids.length, 5); await falla(rpc(S.admin, 'pedir_turnos', { p_noche: id.noche, p_cargo: 'G', p_cantidad: 1, p_entra: '22:00', p_sale: '05:00', p_valor: 0, p_personas: [ajena.id] }), /foreign key|llave/i);
  const de = async () => Object.fromEntries((await rpc(S.admin, 'turnos_noche', { p_noche: id.noche })).map((t) => [t.id, t])); let t = await de(); assert.deepEqual([t[ids[0]].estado, t[ids[0]].valor, t[ids[4]].estado], ['avisado', 40000, 'abierto']);
  const mios = await rpc(S.recepcion, 'mis_turnos'); assert.equal(mios.length, 1); assert.deepEqual(await rpc(S.barra, 'mis_turnos'), []); await falla(rpc(S.barra, 'responder_turno', { p_turno: ids[0], p_si: true }), /cambió/); await rpc(S.recepcion, 'responder_turno', { p_turno: ids[0], p_si: true }); assert.equal((await de())[ids[0]].estado, 'confirmado');
  await bien(S.admin.from('turnos').update({ estado: 'llego' }).eq('id', ids[0]).select()); t = await de(); assert.ok(t[ids[0]].llego_en); await falla(rpc(S.recepcion, 'responder_turno', { p_turno: ids[0], p_si: false }), /cambió/);
  // Pagos: se anotan una sola vez aunque se toque dos veces, y solo administración o quien lleva al personal.
  const pago = { p_tipo: 'turno', p_id: ids[0], p_monto: 15000, p_medio: 'efectivo', p_clave: randomUUID() }; await falla(rpc(S.barra, 'anotar_pago', pago), /rol/); const e1 = await rpc(S.admin, 'anotar_pago', pago); assert.equal(await rpc(S.admin, 'anotar_pago', pago), e1); assert.equal((await rpc(S.admin, 'personal', { p_local: L })).personas.find((x) => x.id === pers.id).debe, 25000); await falla(rpc(S.ajeno, 'quitar_pago', { p_pago: e1 }), /rol/); await falla(rpc(S.recepcion, 'pagos_anotados', { p_tipo: 'turno', p_id: ids[0] }), /rol/);
  // Compras: lo que llega suma al inventario, y se puede deshacer mientras no haya pagos.
  const [prov] = await bien(S.admin.from('proveedores').insert({ local_id: L, nombre: 'Licores', dias_pago: 15 }).select()), antes = await stock(), item = (x = {}) => ({ insumo_id: id.pisco, nombre: 'Pisco', cantidad: 12, medida: 'botella', rinde: 750, ...x });
  await falla(rpc(S.admin, 'guardar_compra', { p_local: L, p_datos: { proveedor_id: prov.id, items: [] } }), /al menos un producto/); const insAjeno = (await uno(`insert into insumos (local_id, nombre, unidad) values ($1, 'Ajeno', 'ml') returning id`, [id.otro])).id; await falla(rpc(S.admin, 'guardar_compra', { p_local: L, p_datos: { proveedor_id: prov.id, items: [item({ insumo_id: insAjeno })] } }), /foreign key|llave/i);
  const c = await rpc(S.admin, 'guardar_compra', { p_local: L, p_datos: { proveedor_id: prov.id, total: 90000, items: [item(), { nombre: 'Flete', cantidad: 1 }] } }); await rpc(S.admin, 'marcar_compra', { p_compra: c, p_estado: 'enviada' }); const suyo = (await rpc(S.admin, 'compras_local', { p_local: L })).compras.find((x) => x.id === c).items[0];
  await rpc(S.admin, 'recibir_compra', { p_compra: c, p_items: [{ id: suyo.id, recibido: 10 }] }); assert.equal(await stock(), antes + 7500); await falla(rpc(S.admin, 'recibir_compra', { p_compra: c }), /ya se recibió/); await falla(rpc(S.admin, 'marcar_compra', { p_compra: c, p_estado: 'anulada' }), /ya se recibió/);
  const e2 = await rpc(S.admin, 'anotar_pago', { p_tipo: 'compra', p_id: c, p_monto: 30000, p_medio: 'transferencia', p_clave: randomUUID() }); assert.equal((await rpc(S.admin, 'compras_local', { p_local: L })).proveedores[0].debe, 60000); await falla(rpc(S.admin, 'deshacer_recepcion', { p_compra: c }), /pagos anotados/); await rpc(S.admin, 'quitar_pago', { p_pago: e2 }); await rpc(S.admin, 'deshacer_recepcion', { p_compra: c }); assert.equal(await stock(), antes);
  // Artistas: en la app se ve quién toca, sin montos, y solo si está confirmado y publicado.
  const [art] = await bien(S.admin.from('artistas').insert({ local_id: L, nombre: 'DJ Prueba', genero: 'Trap' }).select()), [s] = await bien(S.admin.from('presentaciones').insert({ local_id: L, noche_id: id.noche, artista_id: art.id, hora: '00:30', termina: '02:00', monto: 300000 }).select()); assert.deepEqual(await rpc(S.ana, 'cartel_noche', { p_noche: id.noche }), []);
  await bien(S.admin.from('presentaciones').update({ estado: 'confirmado' }).eq('id', s.id).select()); assert.deepEqual(await rpc(S.ana, 'cartel_noche', { p_noche: id.noche }), [{ hora: '00:30', genero: 'Trap', nombre: 'DJ Prueba', instagram: null }]);
  // Documentos: quien cuida las patentes no ve contratos ni liquidaciones, ni sus archivos. Quien lleva al personal, al revés.
  const ruta = `${L}/${randomUUID()}.jpg`; assert.equal((await S.admin.storage.from('papeles').upload(ruta, jpg(), { contentType: 'image/jpeg' })).error, null); await bien(S.admin.from('papeles').insert({ local_id: L, nombre: 'Contrato', tipo: 'contrato', estado: 'tramite', persona_id: pers.id, archivo: ruta }).select()); await bien(S.admin.from('papeles').insert({ local_id: L, nombre: 'Boleta', tipo: 'boleta', estado: 'listo', persona_id: pers.id, monto: 100000, retencion: 15000, vence: '2020-01-01' }).select());
  const con = (permisos) => q('update equipo set permisos = $3 where local_id = $1 and user_id = $2', [L, id.barra, permisos]), ve = async () => (await S.barra.from('papeles').select('tipo').eq('local_id', L)).data.map((x) => x.tipo).sort(), abre = async () => !(await S.barra.storage.from('papeles').createSignedUrl(ruta, 60)).error;
  await con(['papeles']); assert.ok(!(await ve()).some((x) => x !== 'permiso')); assert.equal(await abre(), false); assert.ok((await S.barra.from('papeles').insert({ local_id: L, nombre: 'x', tipo: 'liquidacion' }).select()).error); await con(['personal']); assert.deepEqual(await ve(), ['boleta', 'contrato']); assert.equal(await abre(), true);
  // La vigilancia junta todo, y cada persona recibe solo lo de sus permisos.
  const areas = async (x) => new Set((await rpc(S[x], 'vigilancia', { p_local: L })).map((v) => v.area)); assert.deepEqual([...await areas('barra')], ['personal']); const todo = await rpc(S.admin, 'vigilancia', { p_local: L }); for (const r of [/^Faltan 3 personas: Guardia/, /^Contrato sin firmar/, /^Pago atrasado: Boleta/]) assert.ok(todo.some((v) => r.test(v.que)), String(r)); assert.equal((await rpc(S.admin, 'avisos_plan', { p_local: L })).papeles.length, (await q(`select 1 from papeles where local_id = $1 and tipo = 'permiso' and (estado <> 'listo' or vence < now())`, [L])).length);
  await con([]); await falla(rpc(S.barra, 'vigilancia', { p_local: L }), /rol/); await q('delete from turnos where local_id = $1', [L]);
});

test('informes: las cifras las pone la base, según los permisos, y quedan como estaban', async () => {
  const hoy = (await uno(`select (now() at time zone 'America/Santiago')::date::text as d`)).d, rango = { p_local: id.local, p_desde: (await uno(`select ((now() at time zone 'America/Santiago')::date - 20)::text as d`)).d, p_hasta: hoy };
  for (const x of ['barra', 'recepcion', 'ajeno', 'ana']) { await falla(rpc(S[x], 'informe_datos', rango), /rol/); await falla(rpc(S[x], 'guardar_informe', { p_local: id.local, p_datos: { titulo: 'x', desde: hoy, hasta: hoy, bloques: ['noches'] } }), /rol/); }
  const d = await rpc(S.admin, 'informe_datos', rango), caja = await rpc(S.admin, 'caja_noche', { p_noche: id.noche }), n = d.noches.find((x) => x.nombre === caja.nombre), neto = (c) => caja.medios.filter((m) => m.concepto === c).reduce((s, m) => s + m.neto, 0);
  assert.deepEqual([n.entradas, n.mesas, n.barra], [neto('Entrada'), neto('Mesa'), neto('Barra') + (caja.otra_caja ?? 0)], 'cuadra con la caja'); assert.equal(n.total, n.entradas + n.mesas + n.barra); assert.equal(d.medios.reduce((s, m) => s + m.monto, 0), d.noches.reduce((s, x) => s + x.total, 0) - (caja.otra_caja ?? 0));
  const v = await rpc(S.admin, 'guardar_informe', { p_local: id.local, p_datos: { titulo: 'Para socios', para: 'Socios', desde: rango.p_desde, hasta: hoy, bloques: ['cuenta', 'noches'], texto: 'Bien', datos: { noches: [] } } }); const [i] = (await S.admin.from('informes').select('*').eq('id', v)).data; assert.equal(i.datos.noches.length, d.noches.length, 'nadie manda las cifras desde afuera');
  assert.ok((await S.admin.from('informes').update({ datos: {} }).eq('id', v)).error); await q(`update equipo set permisos = '{numeros}' where local_id = $1 and user_id = $2`, [id.local, id.barra]); assert.equal((await S.barra.from('informes').select('*')).data.length, 0, 'cada quien ve los suyos'); const p = await rpc(S.barra, 'informe_datos', rango); assert.deepEqual([!!p.noches, !!p.personal, !!p.proveedores, !!p.permisos], [true, false, false, false]); await q(`update equipo set permisos = '{}' where local_id = $1 and user_id = $2`, [id.local, id.barra]);
  await falla(rpc(S.admin, 'informe_datos', { ...rango, p_desde: '2020-01-01' }), /hasta un año/); assert.equal((await S.admin.from('informes').delete().eq('id', v).select()).data.length, 1);
});

test('varios locales: se crean copiando, corren la misma noche y nada se mezcla', async () => {
  const datos = { tipo: 'evento', nombre: 'Playa', direccion: 'Dichato', aforo: 900 };
  for (const x of ['barra', 'recepcion', 'ajeno', 'ana', 'plan']) await falla(rpc(S[x], 'crear_local', { p_desde: id.local, p_datos: datos, p_copiar: [] }), /rol/);
  const playa = await rpc(S.admin, 'crear_local', { p_desde: id.local, p_datos: datos, p_copiar: ['carta', 'equipo', 'mesas'] }); await falla(rpc(S.admin, 'crear_local', { p_desde: id.local, p_datos: datos, p_copiar: [] }), /ese nombre/);
  const cuenta = (t, l, w = 'true') => uno(`select count(*)::int as n from ${t} x where local_id = $1 and ${w}`, [l]).then((r) => r.n);
  assert.equal(await cuenta('productos', playa), await cuenta('productos', id.local, 'activo')); assert.equal(await cuenta('insumos', playa, 'stock <> 0'), 0); assert.equal(await cuenta('mesas', playa), await cuenta('mesas', id.local, 'activa')); assert.equal(await cuenta('equipo', playa), await cuenta('equipo', id.local, `activo and rol <> 'totem'`));
  const r = async (l) => (await db.query(`select p.nombre, i.nombre as insumo, r.cantidad::float from recetas r join productos p on p.id = r.producto_id join insumos i on i.id = r.insumo_id where p.local_id = $1 and i.local_id = $1 and p.activo order by 1, 2`, [l])).rows; assert.ok((await r(playa)).length); assert.deepEqual(await r(playa), await r(id.local));
  // La misma noche, en otro lugar: cada puerta cuenta lo suyo.
  const { data: [n], error } = await S.admin.from('noches').insert({ local_id: playa, nombre: 'Fiesta', abre: new Date(Date.now() - 36e5), cierra: new Date(Date.now() + 36e5), precio_entrada: 5000 }).select(); assert.equal(error, null);
  const antes = (await rpc(S.recepcion, 'puerta_estado', { p_local: id.local })).adentro; await rpc(S.recepcion, 'puerta_sin_app', { p_local: playa }); assert.equal((await rpc(S.recepcion, 'puerta_estado', { p_local: id.local })).adentro, antes);
  await rpc(S.admin, 'ventanilla_vender', { p_local: playa, p_noche: n.id, p_cantidad: 2, p_precio: 5000, p_medio: 'efectivo', p_clave: crypto.randomUUID(), p_entran: true, p_tipo: 'General' });
  const l = await rpc(S.admin, 'mis_locales'), aqui = l.find((x) => x.id === id.local), alla = l.find((x) => x.id === playa); assert.equal(l.length, 2); assert.deepEqual([alla.ahora.adentro, alla.ahora.entradas, alla.ventas, alla.tipo], [3, 10000, 10000, 'evento']);
  const caja = (await rpc(S.admin, 'caja_noche', { p_noche: id.noche })).medios, neto = (c) => caja.filter((m) => m.concepto === c).reduce((t, m) => t + m.neto, 0); assert.deepEqual([aqui.ahora.entradas, aqui.ahora.mesas], [neto('Entrada'), neto('Mesa')]);
  for (const x of ['barra', 'plan', 'ana']) assert.deepEqual(await rpc(S[x], 'mis_locales'), []); assert.ok(!(await rpc(S.ajeno, 'mis_locales')).some((x) => [id.local, playa].includes(x.id)), 'otra empresa no los ve');
  // Traspaso: baja en uno y sube en el otro.
  const ins = async (l2) => (await uno('select id, stock::float from insumos where local_id = $1 order by nombre limit 1', [l2])), a1 = await ins(id.local); await falla(rpc(S.barra, 'traspasar_insumo', { p_insumo: a1.id, p_local: playa, p_cantidad: 5 }), /rol/); await falla(rpc(S.admin, 'traspasar_insumo', { p_insumo: a1.id, p_local: id.otro, p_cantidad: 5 }), /rol/); await falla(rpc(S.admin, 'traspasar_insumo', { p_insumo: a1.id, p_local: playa, p_cantidad: -5 }), /cuánto/);
  await rpc(S.admin, 'traspasar_insumo', { p_insumo: a1.id, p_local: playa, p_cantidad: 5 }); assert.deepEqual([(await ins(id.local)).stock, (await ins(playa)).stock], [a1.stock - 5, 5]);
  // Sumar a alguien que ya trabaja en otro de mis locales, nunca a gente de otra empresa.
  const e = await uno(`select id from equipo where local_id = $1 and user_id = $2`, [id.local, id.barra]); await db.query('delete from equipo where local_id = $1 and user_id = $2', [playa, id.barra]); await falla(rpc(S.ajeno, 'sumar_al_local', { p_equipo: e.id, p_local: id.otro, p_rol: 'barra', p_permisos: [] }), /rol/); await falla(rpc(S.admin, 'sumar_al_local', { p_equipo: e.id, p_local: id.otro, p_rol: 'barra', p_permisos: [] }), /rol/);
  await rpc(S.admin, 'sumar_al_local', { p_equipo: e.id, p_local: playa, p_rol: 'barra', p_permisos: [] }); await falla(rpc(S.admin, 'sumar_al_local', { p_equipo: e.id, p_local: playa, p_rol: 'barra', p_permisos: [] }), /ya está/);
  // Archivar no borra, y no deja un evento abierto colgando.
  await falla(rpc(S.admin, 'archivar_local', { p_local: playa, p_si: true }), /abierto o por venir/); await rpc(S.admin, 'cerrar_noche', { p_noche: n.id }); await falla(rpc(S.barra, 'archivar_local', { p_local: playa, p_si: true }), /rol/); await rpc(S.admin, 'archivar_local', { p_local: playa, p_si: true }); assert.equal((await rpc(S.admin, 'mis_locales')).find((x) => x.id === playa).ventas, 10000);
  assert.ok((await S.admin.from('locales').update({ grupo: id.otro }).eq('id', id.local).select()).error, 'nadie cambia de empresa un local');
  // Las preguntas del asistente se cuentan para toda la empresa.
  await db.query('insert into ia_usos (local_id) values ($1)', [playa]); await db.query('update locales set ia_tope = 2 where grupo = (select grupo from locales where id = $1)', [id.local]); await falla(rpc(S.admin, 'ia_abrir', { p_local: id.local, p_noche: id.noche }), /las 2 preguntas/);
});

test('países: un lugar toma la moneda, la hora y la edad de su territorio, y no cambia de moneda con ventas hechas', async () => {
  const terr = async (d) => (await uno(`insert into territorios (padre, pais, tipo, nombre, moneda, decimales, idioma, zona, edad_entrada, palabras) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`, d)).id;
  assert.deepEqual(await rpc(S.admin, 'territorios_cargados'), [], 'ningún país viene cargado de antes');
  const de = await terr([null, 'DE', 'País', 'Alemania', 'EUR', 2, 'de-DE', 'Europe/Berlin', 18, { documento: 'Ausweis' }]), ba = await terr([de, 'XX', 'Land', 'Baviera', null, null, null, null, null, { retencion: 'Steuer' }]), mu = await terr([ba, 'DE', 'Municipio', 'Múnich', null, null, null, null, 21, {}]);
  await falla(terr([de, 'DE', 'Land', 'Sin hora', null, null, null, 'Marte/Olimpo', null, {}]), /zona horaria/); await falla(db.query('update territorios set padre = $1, tipo = $2 where id = $3', [mu, 'Land', ba]), /dentro de sí/);
  await falla(rpc(S.barra, 'territorios_cargados'), /administración/); assert.ok((await S.admin.from('territorios').select('id')).error, 'la tabla no se lee directo'); assert.equal((await rpc(S.admin, 'territorios_cargados')).length, 3);
  const nuevo = await rpc(S.admin, 'crear_local', { p_desde: id.local, p_datos: { nombre: 'Gira Múnich', tipo: 'evento', aforo: 500, territorio_id: mu }, p_copiar: ['carta'] });
  const f = (await rpc(S.admin, 'mis_locales')).find((x) => x.id === nuevo).formato; assert.deepEqual([f.moneda, f.dec, f.zona, f.edad, f.palabras], ['EUR', 2, 'Europe/Berlin', 21, { documento: 'Ausweis', retencion: 'Steuer' }]);
  assert.equal((await q('select 1 from productos where local_id = $1 and not pausado', [nuevo])).length, 0, 'los precios copiados en otra moneda esperan revisión');
  const plata = async (l, n) => (await uno('select privado.plata($1, $2) as t', [l, n])).t; assert.deepEqual([await plata(nuevo, 125050), await plata(nuevo, 300), await plata(id.local, 1250000)], ['1.250,50 EUR', '3 EUR', '$1.250.000']);
  await falla(db.query('select privado.ubicar($1, $2)', [id.local, de]), /ya tiene movimientos/); assert.ok((await S.admin.from('locales').update({ moneda: 'USD' }).eq('id', id.local).select()).error, 'la moneda no la cambia el local');
  assert.equal((await S.admin.from('locales').update({ edad_entrada: 25 }).eq('id', nuevo).select('edad_entrada').single()).data.edad_entrada, 25);
  await rpc(S.admin, 'archivar_local', { p_local: nuevo, p_si: true }); await db.query('update locales set territorio_id = null where id = $1', [nuevo]); await db.query('delete from territorios where id = $1', [de]);
});

test('leyes de cada lugar: se cargan al elegirlo, se revisan antes de usarse y calculan plazos por evento, persona, artista y mes', async () => {
  const L = id.local; await q(`insert into central_equipo (user_id, nombre) values ($1, 'Central') on conflict do nothing`, [id.ajeno]); const C = S.ajeno;
  for (const [f, a] of [['central_territorios', {}], ['central_guardar_territorio', { p: { pais: 'CL', nombre: 'Chile', moneda: 'CLP', zona: 'America/Santiago' } }], ['central_clientes', {}], ['central_avisos', {}], ['central_historia', {}]]) { await falla(rpc(S.admin, f, a), /central/); await falla(rpc(S.ana, f, a), /central/); }
  const cl = await rpc(C, 'central_guardar_territorio', { p: { pais: 'CL', tipo: 'País', nombre: 'Chile', moneda: 'CLP', decimales: 0, idioma: 'es-CL', zona: 'America/Santiago' } }), rm = await rpc(C, 'central_guardar_territorio', { p: { padre: cl, tipo: 'Región', nombre: 'Metropolitana' } }), stgo = await rpc(C, 'central_guardar_territorio', { p: { padre: rm, tipo: 'Comuna', nombre: 'Santiago' } });
  await rpc(C, 'central_ubicar', { p_local: L, p_territorio: stgo }); let n = await rpc(S.admin, 'normas', { p_local: L }); assert.equal(n.lugar, 'Chile, Metropolitana, Santiago'); assert.deepEqual([n.reglas, n.exigencias], [[], []]);
  const dia = (d) => new Date(Date.now() + d * 864e5), noche = (await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1, 'Aniversario', $2, $3, 5000) returning id`, [L, dia(20), new Date(+dia(20) + 5 * 36e5)])).id, pers = (await uno(`insert into personas (local_id, nombre, cargo, trato) values ($1, 'Con Contrato', 'Barra', 'contrato') returning id`, [L])).id;
  const art = (await uno(`insert into artistas (local_id, nombre, pais) values ($1, 'De Afuera', 'AR') returning id`, [L])).id, pres = (await uno(`insert into presentaciones (local_id, noche_id, artista_id, hora, termina, monto) values ($1,$2,$3,'01:00', '02:00', 1000) returning id`, [L, noche, art])).id;
  const r = (clave, area, aplica, x = {}) => ({ clave, area, titulo: 'Regla ' + clave, aplica, detalle: 'Detalle', ...x }), paquete = { reglas: [r('patente', 'permisos', 'local'), r('aviso', 'permisos', 'evento', { dias: 10, unidad: 'habiles' }), r('masivo', 'permisos', 'evento', { condiciones: { personas_min: 3001 }, dias: 90 }), r('contrato', 'personal', 'persona', { dias: 15, cuando: 'despues', condiciones: { trato: ['contrato'] } }), r('retener', 'artistas', 'artista', { dias: 0, condiciones: { artista_extranjero: true } }), r('iva', 'impuestos', 'mes', { condiciones: { dia: 12 } })],
    tasas: [{ clave: 'ret', nombre: 'Retención', sobre: 'honorarios', pct: 15.25, enlace: 'https://www.sii.cl/' }], feriados: [], palabras: { tributario: 'RUT' } };
  await falla(rpc(C, 'central_cargar', { p_territorio: cl, p_paquete: { reglas: [r('mala', 'permisos', 'local', { enlace: 'javascript:alert(1)' })] }, p_origen: 'archivo' }), /check/);
  assert.deepEqual(await rpc(C, 'central_cargar', { p_territorio: cl, p_paquete: paquete, p_origen: 'archivo' }), { reglas: 6, tasas: 1, feriados: 0, iguales: 0 }); assert.deepEqual((await rpc(S.admin, 'normas', { p_local: L })).reglas, [], 'un borrador no llega al local');
  assert.equal(await rpc(C, 'central_activar', { p_territorio: cl, p_ids: null }), 7); n = await rpc(S.admin, 'normas', { p_local: L }); const de = (t, ref) => n.exigencias.find((e) => e.titulo === 'Regla ' + t && (!ref || e.ref === ref));
  assert.equal(n.reglas.length, 6); assert.equal(de('masivo'), undefined, 'un evento chico no es masivo'); assert.deepEqual([de('patente').estado, de('patente').limite], ['falta', null]); assert.equal(de('contrato', pers).de, 'Con Contrato'); assert.equal(de('retener', pres).estado, 'falta'); assert.equal(n.tasas[0].pct, 15.25);
  let d = new Date(Date.parse((await uno(`select to_char(abre at time zone 'America/Santiago', 'YYYY-MM-DD') as d from noches where id = $1`, [noche])).d)), k = 10; while (k) { d = new Date(+d - 864e5); if (d.getUTCDay() % 6) k--; } assert.equal(de('aviso', noche).limite, d.toISOString().slice(0, 10), 'diez días hábiles antes');
  // Un feriado del lugar corre el plazo un día hábil.
  await rpc(C, 'central_cargar', { p_territorio: stgo, p_paquete: { feriados: [{ fecha: d.toISOString().slice(0, 10), nombre: 'Feriado local' }] }, p_origen: 'a mano' }); await rpc(C, 'central_activar', { p_territorio: stgo }); do d = new Date(+d - 864e5); while (!(d.getUTCDay() % 6)); n = await rpc(S.admin, 'normas', { p_local: L }); assert.equal(de('aviso', noche).limite, d.toISOString().slice(0, 10));
  // Se anota cómo va, con permisos por área. Lo anotado sigue cuando llega una versión nueva de la regla.
  const c = (x) => ({ p_local: L, p_regla: x.regla, p_ref: x.ref, p_periodo: x.periodo }), patente = de('patente'); await falla(rpc(S.barra, 'cumplir', { ...c(patente), p_estado: 'listo' }), /rol/); await falla(rpc(S.barra, 'normas', { p_local: L }), /rol/); await falla(rpc(S.admin, 'cumplir', { ...c(patente), p_ref: randomUUID(), p_estado: 'listo' }), /ya no se exige/);
  await q(`update equipo set permisos = '{personal}' where local_id = $1 and user_id = $2`, [L, id.barra]); assert.deepEqual([...new Set((await rpc(S.barra, 'normas', { p_local: L })).exigencias.map((e) => e.area))], ['personal']); await rpc(S.barra, 'cumplir', { ...c(de('contrato', pers)), p_estado: 'listo' }); await falla(rpc(S.barra, 'cumplir', { ...c(patente), p_estado: 'listo' }), /rol/); await q(`update equipo set permisos = '{}' where local_id = $1 and user_id = $2`, [L, id.barra]);
  { const v = await rpc(S.admin, 'cumplimiento', { p_local: L }), x = (await rpc(S.admin, 'normas', { p_local: L })).exigencias, pide = x.filter((y) => ['falta', 'tramite', 'renovar'].includes(y.estado)), hoy = new Date().toISOString().slice(0, 10); assert.equal(v.cargado, true); assert.equal(v.sin_fecha, pide.filter((y) => !y.limite).length); assert.equal(v.listas, x.filter((y) => y.estado === 'listo').length); assert.ok(Math.abs(v.atrasadas - pide.filter((y) => y.limite && y.limite < hoy).length) <= 1); const suyas = x.filter((y) => y.aplica === 'evento' && y.ref === noche && !['aviso', 'no_aplica'].includes(y.estado)); assert.equal(v.eventos[noche]?.total ?? 0, suyas.length); }
  await rpc(S.admin, 'cumplir', { ...c(patente), p_estado: 'listo', p_vence: dia(200).toISOString().slice(0, 10) }); n = await rpc(S.admin, 'normas', { p_local: L }); assert.equal(de('patente').estado, 'listo'); await rpc(S.admin, 'cumplir', { ...c(patente), p_estado: 'listo', p_vence: dia(5).toISOString().slice(0, 10) }); n = await rpc(S.admin, 'normas', { p_local: L }); assert.equal(de('patente').estado, 'renovar'); assert.ok((await rpc(S.admin, 'vigilancia', { p_local: L })).some((v) => v.ir === 'normas' && /Hay que renovar: Regla patente/.test(v.que)));
  assert.deepEqual((await rpc(C, 'central_cargar', { p_territorio: cl, p_paquete: { reglas: [{ ...paquete.reglas[0], detalle: 'Cambió' }, paquete.reglas[1]] }, p_origen: 'ia' })), { reglas: 1, tasas: 0, feriados: 0, iguales: 1 }); await rpc(C, 'central_activar', { p_territorio: cl }); n = await rpc(S.admin, 'normas', { p_local: L }); assert.deepEqual([de('patente').detalle, de('patente').estado, n.reglas.length], ['Cambió', 'renovar', 6]);
  await rpc(S.admin, 'cumplir', { ...c(de('patente')), p_estado: 'falta' }); n = await rpc(S.admin, 'normas', { p_local: L }); assert.equal(de('patente').estado, 'falta'); await falla(rpc(C, 'central_borrar_territorio', { p_id: cl }), /Hay locales/); assert.equal((await rpc(C, 'central_reglas', { p_territorio: stgo })).heredadas, 6); for (const t of ['reglas', 'tasas', 'feriados', 'cumplimientos', 'central_equipo', 'central_registro', 'clientes', 'cobros', 'avisos_plataforma']) assert.ok((await S.admin.from(t).select('*')).error, t + ' no se lee directo');
  await q('delete from presentaciones where id = $1', [pres]); await q('delete from artistas where id = $1', [art]); await q('delete from personas where id = $1', [pers]); await q('delete from noches where id = $1', [noche]); await q('update locales set territorio_id = null where id = $1', [L]); await rpc(C, 'central_borrar_territorio', { p_id: cl });
});

test('central: clientes, módulos, mensualidad, suspensión y avisos, sin cortar una noche ni borrar nada', async () => {
  const C = S.ajeno, otro = (await uno('select grupo from locales where id = $1', [id.otro])).grupo, mio = (await uno('select grupo from locales where id = $1', [id.local])).grupo, G = (p) => rpc(C, 'central_guardar_cliente', { p_cliente: mio, p });
  await falla(rpc(S.admin, 'central_guardar_cliente', { p_cliente: mio, p: { mensualidad: 0 } }), /central/); await falla(rpc(S.admin, 'central_estado', { p_cliente: mio, p_estado: 'activo' }), /central/); await falla(G({ estado: 'activo' }), /no se cambia/); await falla(G({ modulos: ['inventado'] }), /check/); await falla(G({ marca: { color: 'red;}' } }), /check/);
  // Módulos: lo apagado se cierra también en la base, y lo que es de otro puesto sigue.
  const todos = (await uno('select modulos from clientes where id = $1', [mio])).modulos; await G({ modulos: todos.filter((m) => !['proveedores', 'mesas', 'varios', 'match'].includes(m)) });
  await falla(rpc(S.admin, 'compras_local', { p_local: id.local }), /rol|plan/); await rpc(S.admin, 'personal', { p_local: id.local }); await falla(rpc(S.admin, 'crear_local', { p_desde: id.local, p_datos: { nombre: 'Uno más' }, p_copiar: [] }), /plan/); assert.equal((await rpc(S.ana, 'mi_noche')).con_match, false); assert.equal((await S.admin.from('proveedores').select('id')).data.length, 0);
  assert.equal((await rpc(S.admin, 'mi_cuenta', { p_local: id.local })).modulos.includes('mesas'), false); await G({ modulos: todos }); assert.equal((await rpc(S.ana, 'mi_noche')).con_match, true);
  // Suspender: con la noche abierta sigue funcionando; un local sin noche abierta se cierra y lo explica.
  await rpc(C, 'central_estado', { p_cliente: mio, p_estado: 'suspendido', p_mensaje: 'Falta un pago' }); await rpc(S.admin, 'resumen_noche', { p_noche: id.noche }).catch((e) => assert.doesNotMatch(e.message, /rol/)); await rpc(S.recepcion, 'mi_cuenta', { p_local: id.local }).then((x) => { assert.equal(x.abierta, true); assert.equal('mensualidad' in x, false, 'el equipo no ve los pagos'); });
  await falla(rpc(S.admin, 'crear_local', { p_desde: id.local, p_datos: { nombre: 'Prueba ' + run }, p_copiar: [] }), /nombre/); const borr = (await uno(`insert into noches (local_id, nombre, abre, cierra, publicada) values ($1, 'Por publicar', now() + interval '9 days', now() + interval '9 days 5 hours', false) returning id`, [id.local])).id; const pub = await S.admin.from('noches').update({ publicada: true }).eq('id', borr).select(); assert.match(pub.error?.message ?? '', /pago pendiente/); await rpc(C, 'central_estado', { p_cliente: mio, p_estado: 'activo' });
  await rpc(C, 'central_estado', { p_cliente: otro, p_estado: 'suspendido', p_mensaje: 'Falta un pago' }); const v = await rpc(S.ajeno, 'mi_cuenta', { p_local: id.otro }); assert.deepEqual([v.estado, v.abierta, v.mensaje], ['suspendido', false, 'Falta un pago']); await falla(rpc(S.ajeno, 'personal', { p_local: id.otro }), /rol/); assert.equal((await S.ajeno.from('locales').select('nombre').eq('id', id.otro)).data.length, 1, 'el nombre se ve igual'); await rpc(C, 'central_estado', { p_cliente: otro, p_estado: 'activo' }); await rpc(S.ajeno, 'personal', { p_local: id.otro });
  // Mensualidad: se crea una vez por mes, la mora limita y luego suspende, y al pagar vuelve sola.
  await rpc(C, 'central_guardar_cliente', { p_cliente: otro, p: { mensualidad: 90000, dia_cobro: 1, gracia_dias: 0, suspende_solo: true } }); await q(`update clientes set creado = now() - interval '3 months' where id = $1`, [otro]); await rpc(C, 'central_revisar_cobros'); await rpc(C, 'central_revisar_cobros'); const ks = await q('select * from cobros where cliente_id = $1', [otro]); assert.equal(ks.length, 1); assert.equal(ks[0].monto, 90000);
  const est = async () => (await uno('select estado from clientes where id = $1', [otro])).estado, vence = (dias) => q('update cobros set vence = current_date - $2::int where id = $1', [ks[0].id, dias]); await vence(3); await rpc(C, 'central_revisar_cobros'); assert.equal(await est(), 'limitado'); await vence(20); await rpc(C, 'central_revisar_cobros'); assert.equal(await est(), 'suspendido'); await rpc(C, 'central_cobro', { p_cobro: ks[0].id, p_estado: 'pagado', p_medio: 'transferencia' }); assert.equal(await est(), 'activo');
  await falla(rpc(C, 'central_cobrar', { p_cliente: otro, p_concepto: 'Mensualidad', p_monto: 1, p_vence: '2030-01-01' }), /se crea sola/); await rpc(C, 'central_cobrar', { p_cliente: otro, p_concepto: 'Capacitación', p_monto: 50000, p_vence: '2030-01-01' }); assert.equal((await rpc(S.ajeno, 'mi_cuenta', { p_local: id.otro })).cobros.length, 2);
  // Avisos: a quien corresponde, una vez.
  const av = await rpc(C, 'central_avisar', { p: { titulo: 'Novedades', texto: 'Hay un módulo nuevo', clientes: [mio] } }), ve = async (x, l) => (await rpc(S[x], 'mi_cuenta', { p_local: l })).avisos.length; assert.deepEqual([await ve('admin', id.local), await ve('barra', id.local), await ve('ajeno', id.otro)], [1, 0, 0]); await rpc(S.admin, 'aviso_visto', { p_aviso: av }); assert.equal(await ve('admin', id.local), 0); assert.equal((await rpc(C, 'central_avisos'))[0].vistos, 1);
  // Un cliente nuevo queda con su primer local. La lista no trae ventas ni datos de asistentes.
  const nv = await rpc(C, 'central_crear_cliente', { p: { nombre: 'Productora Nueva', local: 'Sala Uno', aforo: 200 } }); const todosC = await rpc(C, 'central_clientes'), suyo = todosC.find((x) => x.id === nv.cliente); assert.deepEqual([suyo.locales, suyo.estado], [1, 'prueba']); assert.ok(!/venta|recaud|telefono_asist/.test(Object.keys(suyo).join())); assert.equal((await rpc(C, 'central_cliente', { p_cliente: nv.cliente })).lugares.length, 1); await falla(rpc(S.admin, 'central_cliente', { p_cliente: mio }), /central/); assert.ok((await rpc(C, 'central_historia')).historia.length > 5);
  // Todos los cobros juntos, deshacer un cambio de estado sin perder que fue por pago, y quitar un cliente creado por error.
  const kk = await rpc(C, 'central_cobros'); assert.deepEqual([kk.length, kk[0].cliente !== '', kk.some((x) => x.estado === 'pagado')], [2, true, true]); await falla(rpc(S.admin, 'central_cobros'), /central/);
  await rpc(C, 'central_estado', { p_cliente: otro, p_estado: 'limitado', p_mensaje: 'x', p_por_pago: true }); assert.equal((await uno('select por_pago from clientes where id = $1', [otro])).por_pago, true); await rpc(C, 'central_estado', { p_cliente: otro, p_estado: 'activo' });
  await rpc(C, 'central_descartar_cliente', { p_cliente: nv.cliente }); assert.equal((await rpc(C, 'central_clientes')).some((x) => x.id === nv.cliente), false); await falla(rpc(C, 'central_descartar_cliente', { p_cliente: otro }), /ya se empezó a usar/);
  // Titular: la central elige, solo entre quienes administran.
  const jefa = (await uno('select email from auth.users where id = $1', [id.admin])).email, eraTitular = await q('select id from equipo where local_id = $1 and titular', [id.local]); assert.ok(await rpc(C, 'central_titular', { p_cliente: mio, p_correo: jefa.toUpperCase() }) >= 1); const ficha = await rpc(C, 'central_cliente', { p_cliente: mio }); assert.deepEqual([ficha.jefatura[0].correo, ficha.jefatura[0].titular], [jefa, true]); await falla(rpc(C, 'central_titular', { p_cliente: mio, p_correo: 'nadie@x.cl' }), /no administra/); await falla(rpc(S.admin, 'central_titular', { p_cliente: mio, p_correo: jefa }), /central/);
  if (eraTitular[0]) { await q('update equipo set titular = false where local_id = $1', [id.local]); await q('update equipo set titular = true where id = $1', [eraTitular[0].id]); }
  // El asistente de la central: solo para ella, con cupo, sin contactos ni ventas.
  const ab = await rpc(C, 'central_ia_abrir'); assert.equal(ab.usadas, 1); assert.ok(ab.datos.clientes.length > 1 && ab.datos.locales.length > 1); const leido = JSON.stringify(ab.datos); assert.doesNotMatch(leido, /"(correo|telefono|email|ventas|recaudado)"/); assert.ok(!leido.includes(jefa)); await falla(rpc(S.admin, 'central_ia_abrir'), /central/); assert.equal((await S.ajeno.from('central_usos').select('id')).data?.length ?? 0, 0); await q('delete from central_usos');
  await q('delete from noches where id = $1', [borr]); await q('delete from central_equipo where user_id = $1', [id.ajeno]); await falla(rpc(C, 'central_clientes'), /central/);
});

test('boletas y facturas por correo: solo lo que calza se registra solo, nada se repite y nada se paga', async () => {
  const L = id.local, bien = async (p) => { const { data, error } = await p; assert.ok(!error, error?.message); return data; }, entra = (x) => rpc(root, 'recibir_documento', { p_local: L, p: { verificado: true, lectura: 'ia', tipo: 'factura', moneda: 'CLP', huella: randomUUID(), fecha: new Date().toISOString().slice(0, 10), ...x } }), de = async (r) => uno('select * from recibidos where id = $1', [r.id]);
  await falla(rpc(S.admin, 'recibir_documento', { p_local: L, p: {} }), /permission|permiso/); await falla(rpc(S.admin, 'abrir_buzon', { p_clave: 'x' }), /permission|permiso/); await falla(rpc(S.barra, 'mi_buzon', { p_local: L }), /rol/);
  const b = await rpc(S.admin, 'mi_buzon', { p_local: L }); assert.match(b.clave, /^[0-9a-f]{12}$/); assert.equal(await rpc(root, 'abrir_buzon', { p_clave: b.clave }), L); const b2 = await rpc(S.admin, 'mi_buzon', { p_local: L, p_nuevo: true }); assert.equal(await rpc(root, 'abrir_buzon', { p_clave: b.clave }), null); assert.equal(await rpc(root, 'abrir_buzon', { p_clave: b2.clave }), L);
  const [prov] = await bien(S.admin.from('proveedores').insert({ local_id: L, nombre: 'Bebidas Ñuñoa Ltda.', correo: 'Facturas@bebidas.test', dias_pago: 10 }).select()), c = await rpc(S.admin, 'guardar_compra', { p_local: L, p_datos: { proveedor_id: prov.id, total: 119000, items: [{ nombre: 'Bebidas', cantidad: 10 }] } }); await rpc(S.admin, 'marcar_compra', { p_compra: c, p_estado: 'enviada' });
  // Conocido, comprobado y por el monto del pedido: se registra sola, por pagar.
  const f = { folio: 'F-1', emisor: 'BEBIDAS NUNOA LTDA', de: 'facturas@bebidas.test', monto: 119000, emisor_huella: 'aaa', huella: 'uno-' + run }, r1 = await entra(f), d1 = await de(r1); assert.deepEqual([r1.estado, d1.solo, d1.compra_id, d1.proveedor_id], ['registrado', true, c, prov.id]); const papel = await uno('select * from papeles where id = $1', [d1.papel_id]); assert.deepEqual([papel.pagado, papel.origen, papel.monto, papel.folio], [null, 'correo', 119000, 'F-1']); assert.equal((await q('select 1 from egresos where compra_id = $1', [c])).length, 0, 'no paga');
  const rep = await entra(f); assert.deepEqual([rep.repetido, rep.id], [true, r1.id]); assert.match((await de(await entra({ ...f, huella: randomUUID() }))).motivos.join(), /con ese número/);
  // Lo que no calza espera, con su motivo.
  const motivo = async (x, re) => { const r = await entra(x), d = await de(r); assert.equal(d.estado, 'revisar'); assert.match(d.motivos.join(' '), re); return d; };
  await motivo({ ...f, folio: 'F-2', huella: randomUUID(), monto: 500000 }, /No hay un pedido por ese monto/); await motivo({ ...f, folio: 'F-3', huella: randomUUID(), verificado: false }, /No se pudo comprobar/); await motivo({ ...f, folio: 'F-4', huella: randomUUID(), cambia_banco: true }, /cuenta de banco nueva/); await motivo({ ...f, folio: 'F-5', huella: randomUUID(), ajena: true }, /otra empresa/); await motivo({ ...f, folio: 'F-6', huella: randomUUID(), moneda: 'EUR' }, /EUR/); await motivo({ ...f, folio: 'F-7', huella: randomUUID(), emisor_huella: 'otra' }, /con otro RUT/); await motivo({ ...f, folio: 'F-8', huella: randomUUID(), de: 'x@otra.test', emisor_huella: '' }, /solo por el nombre/); await motivo({ lectura: 'no', asunto: 'Boleta' }, /No se pudo leer/); await motivo({ tipo: 'otro', emisor: 'X' }, /No parece/);
  // Una persona la corrige y la registra. Queda aprendido quién es.
  const n = await motivo({ emisor: 'Gasfíter Soto', de: 'soto@correo.test', monto: 45000, folio: '9', emisor_huella: 'bbb' }, /primera vez/); assert.equal((await S.barra.from('recibidos').select('id').eq('local_id', L)).data?.length ?? 0, 0); await falla(rpc(S.barra, 'registrar_recibido', { p_id: n.id, p: {} }), /rol/); await falla(rpc(S.admin, 'registrar_recibido', { p_id: n.id, p: { tipo: 'boleta', monto: 100, retencion: 200 } }), /retención/); await falla(rpc(S.admin, 'registrar_recibido', { p_id: n.id, p: { monto: 0 } }), /total/);
  const p1 = await rpc(S.admin, 'registrar_recibido', { p_id: n.id, p: { de: 'nuevo', monto: 45000 } }); assert.equal(await rpc(S.admin, 'registrar_recibido', { p_id: n.id, p: {} }), p1, 'doble toque'); const d3 = await de(n); assert.ok(d3.proveedor_id); const otra = await entra({ emisor: 'Soto', de: 'soto@correo.test', monto: 46000, folio: '10', emisor_huella: 'bbb' }); assert.equal(otra.estado, 'registrado', 'la reconoce por su número, llega del correo que ya se aprobó y el monto es parecido al anterior');
  const ajeno = await motivo({ emisor: 'Soto', de: 'nuevo@soto.test', monto: 45500, folio: '11', emisor_huella: 'bbb' }, /no es el correo de siempre/); await rpc(S.admin, 'registrar_recibido', { p_id: ajeno.id, p: { de: 'proveedor_id:' + d3.proveedor_id } }); assert.deepEqual((await de(await entra({ emisor: 'Soto', de: 'nuevo@soto.test', monto: 46500, folio: '12', emisor_huella: 'bbb' }))).motivos, [], 'una persona ya aprobó ese correo'); await falla(rpc(S.admin, 'descartar_recibido', { p_id: n.id }), /registrada/);
  await rpc(S.admin, 'volver_a_revisar', { p_id: n.id }); assert.equal((await q('select 1 from papeles where id = $1', [p1])).length, 0); await rpc(S.admin, 'descartar_recibido', { p_id: n.id }); await q(`update papeles set pagado = current_date where id = $1`, [papel.id]); await falla(rpc(S.admin, 'volver_a_revisar', { p_id: r1.id }), /pagada/);
  assert.ok((await rpc(S.admin, 'vigilancia', { p_local: L })).some((x) => x.ir === 'recibidos')); await q(`update recibidos set resuelto_en = now() - interval '100 days' where id = $1`, [n.id]); await rpc(root, 'tarea_recibidos_por_borrar'); assert.equal(await de(n), undefined);
  // La inteligencia artificial cuenta contra el mismo tope.
  const tope = (await uno('select ia_tope from locales where id = $1', [L])).ia_tope; await q('update locales set ia_tope = 1000 where id = $1', [L]); assert.equal((await rpc(root, 'leer_con_ia', { p_local: L, p_de: 'facturas@bebidas.test' })).puede, true); await q('update locales set ia_tope = 0 where id = $1', [L]); assert.equal((await rpc(root, 'leer_con_ia', { p_local: L, p_de: '' })).puede, false); await q('update locales set ia_tope = $2 where id = $1', [L, tope]);
});

test('eventos privados: quién entra, cuándo se sabe el lugar, entrada para dos y nadie aparece sin elegirlo', async () => {
  const L = (await uno(`insert into locales (nombre, direccion) values ($1, 'Calle Real 100') returning id`, ['Reservado ' + run])).id; await q('insert into reglas_likes (local_id, match_con_espejo) values ($1, true)', [L]).catch(() => q('insert into reglas_likes (local_id) values ($1)', [L]));
  for (const [u, r] of [['admin', 'admin'], ['recepcion', 'recepcion'], ['totem', 'totem']]) await q('insert into equipo (local_id, user_id, nombre, rol) values ($1, $2, $3, $4)', [L, id[u], u, r]);
  const gente = ['galia', 'hilda', 'irma', 'jano']; for (const p of gente) { await sesion(p); await rpc(S[p], 'guardar_perfil', { p: { nombre: p, nacimiento: '1999-03-03', trabajo: 'Banco', ciudad: 'Talca' } }); }
  const evento = async (d) => { const { data, error } = await S.admin.from('noches').insert({ local_id: L, nombre: 'Baile de máscaras', nombre_publico: 'Encuentro', descripcion: 'Con antifaz', abre: new Date(Date.now() - 36e5), cierra: new Date(Date.now() + 36e5), precio_entrada: 20000, precio_dos: 30000, lugar: 'Casona 45', lugar_zona: 'Barrio Italia', lugar_desde: new Date(Date.now() + 9e5), discreta: true, acceso: 'solicitud', ...d }).select().single(); assert.equal(error, null); return data.id; };
  const N = await evento({}), oculta = await evento({ acceso: 'invitacion', abre: new Date(Date.now() + 9e8), cierra: new Date(Date.now() + 9.1e8) }), ver = async (p, n = N) => (await rpc(S[p], 'noches_disponibles')).find((x) => x.id === n);

  // Sin acceso no se sabe ni el nombre, ni el lugar, ni de qué se trata.
  const g = await ver('galia'); assert.deepEqual([g.nombre, g.descripcion, g.direccion, g.lugar.zona, g.puede, g.solicitud], ['Encuentro', '', null, 'Barrio Italia', false, null]); assert.doesNotMatch(JSON.stringify([g, await rpc(nuevo(PUB), 'local_por_codigo', { p_codigo: (await uno('select codigo from locales where id = $1', [L])).codigo })]), /máscaras|antifaz|Casona/);
  assert.equal(await ver('galia', oculta), undefined); await falla(rpc(S.galia, 'obtener_entrada', { p_noche: oculta }), /ya no está/); await falla(rpc(S.galia, 'pedir_acceso', { p_noche: oculta }), /ya no está/); await falla(rpc(S.galia, 'obtener_entrada', { p_noche: N }), /pide acceso/);

  // Solicitud, respuesta y entrada para dos.
  assert.equal(await rpc(S.galia, 'pedir_acceso', { p_noche: N, p_mensaje: 'Voy con Hugo' }), 'pendiente'); await rpc(S.irma, 'pedir_acceso', { p_noche: N });
  await rpc(S.irma, 'retirar_acceso', { p_noche: N }); assert.equal((await ver('irma')).solicitud, null); await falla(rpc(S.irma, 'retirar_acceso', { p_noche: N }), /ya fue respondida/); await rpc(S.irma, 'pedir_acceso', { p_noche: N });
  for (const x of ['recepcion', 'ajeno', 'galia']) await falla(rpc(S[x], 'solicitudes_local', { p_local: L }), /rol/); const lista = await rpc(S.admin, 'solicitudes_local', { p_local: L }), de = (n) => lista.find((x) => x.nombre === n).id; assert.equal(lista.length, 2);
  assert.ok((await rpc(S.admin, 'vigilancia', { p_local: L })).some((x) => /^2 personas esperan/.test(x.que))); await falla(rpc(S.galia, 'responder_acceso', { p_id: de('galia'), p_aprobar: true }), /rol/); await rpc(S.admin, 'responder_acceso', { p_id: de('galia'), p_aprobar: true }); await rpc(S.admin, 'responder_acceso', { p_id: de('irma'), p_aprobar: false });
  assert.deepEqual([(await ver('galia')).nombre, (await ver('galia')).direccion, (await ver('irma')).solicitud], ['Baile de máscaras', null, 'rechazada']); assert.equal(await rpc(S.irma, 'pedir_acceso', { p_noche: N }), 'rechazada', 'insistir no reabre'); await falla(rpc(S.irma, 'retirar_acceso', { p_noche: N }), /ya fue respondida/); await falla(rpc(S.irma, 'obtener_entrada', { p_noche: N }), /pide acceso/);
  const una = await rpc(S.galia, 'obtener_entrada', { p_noche: N }); assert.equal(una.monto, 20000); const dos = await rpc(S.galia, 'obtener_entrada', { p_noche: N, p_dos: true }); assert.equal(dos.monto, 30000); await rpc(S.galia, 'pagar_simulado', { p_pago: dos.pago_id });
  let mia = await rpc(S.galia, 'mi_noche'); assert.ok(mia.dos.codigo); assert.deepEqual([mia.lugar.direccion, mia.lugar.oculto, mia.con_espejo], [null, true, false], 'falta para la hora'); await falla(rpc(S.admin, 'responder_acceso', { p_id: de('galia'), p_aprobar: false }), /ya tiene/);
  assert.equal((await rpc(nuevo(PUB), 'ver_codigo', { p_codigo: mia.dos.codigo })).dos, 'galia'); await rpc(S.hilda, 'canjear_codigo', { p_codigo: mia.dos.codigo }); const h = await rpc(S.hilda, 'obtener_entrada', { p_noche: N }); assert.equal(h.pago_id, undefined); await falla(rpc(S.jano, 'canjear_codigo', { p_codigo: mia.dos.codigo }), /todas las veces/); assert.equal((await rpc(S.galia, 'mi_noche')).dos.nombre, 'hilda');
  await S.admin.from('noches').update({ lugar_desde: new Date(Date.now() - 1000) }).eq('id', N); assert.equal((await rpc(S.hilda, 'mi_noche')).lugar.direccion, 'Casona 45'); assert.equal((await ver('irma')).direccion, null, 'a la hora solo lo sabe quien tiene entrada');

  // Socios: entran directo, con su rebaja, mientras esté vigente.
  const fono = async (p) => (await uno('select phone from auth.users where id = $1', [id[p]])).phone, socio = (d) => S.admin.from('socios').insert({ local_id: L, nombre: 'Joel', ...d }).select(); assert.ok((await S.recepcion.from('socios').select('*')).data.length === 0); assert.ok((await S.ajeno.from('socios').insert({ local_id: L, nombre: 'X', telefono: '56911111111' })).error);
  const { data: [so] } = await socio({ telefono: await fono('jano'), descuento_pct: 50, vence: '2020-01-01' }); assert.equal(await ver('jano', oculta), undefined, 'vencido'); await S.admin.from('socios').update({ vence: null }).eq('id', so.id);
  const j = await ver('jano', oculta); assert.deepEqual([j.puede, j.socio, j.precio, j.precio_dos], [true, true, 10000, 15000]); assert.equal((await rpc(S.jano, 'obtener_entrada', { p_noche: oculta })).monto, 10000);

  // Noche discreta: nadie aparece hasta elegirlo y sin fotos hasta el match.
  for (const [p, e] of [['galia', dos.entrada_id], ['hilda', h.entrada_id]]) { const { qr } = await rpc(S[p], 'qr_entrada', { p_entrada: e }); await rpc(S.recepcion, 'puerta_escanear', { p_qr: qr }); await rpc(S.recepcion, 'puerta_confirmar', { p_entrada: e }); await falla(rpc(S.totem, 'espejo_iniciar', { p_qr: (await rpc(S[p], 'qr_entrada', { p_entrada: e })).qr }), /discreta/); }
  const ruta = `galeria/${id.galia}/${randomUUID()}.jpg`; assert.equal((await S.galia.storage.from('fotos').upload(ruta, jpg())).error, null); await q(`insert into fotos (user_id, ruta, tipo, estado) values ($1, $2, 'galeria', 'aprobada')`, [id.galia, ruta]);
  const foto = async () => !(await S.hilda.storage.from('fotos').createSignedUrl(ruta, 60)).error;
  await rpc(S.hilda, 'aparecer', { p_como: 'fotos' }); assert.deepEqual(await rpc(S.hilda, 'explorar'), []); await falla(rpc(S.hilda, 'dar_like', { p_user: id.galia }), /ya no está/); await rpc(S.galia, 'aparecer', { p_como: 'perfil' });
  const [t] = await rpc(S.hilda, 'explorar'); assert.deepEqual([t.nombre, t.fotos, t.trabajo, t.ciudad], ['galia', [], null, null]); assert.equal(await foto(), false);
  await rpc(S.hilda, 'dar_like', { p_user: id.galia }); await rpc(S.galia, 'dar_like', { p_user: id.hilda }); const m = (await rpc(S.hilda, 'mis_matches'))[0].persona; assert.deepEqual([m.fotos.length, m.trabajo], [1, 'Banco']); assert.equal(await foto(), true);
  await falla(rpc(S.ana, 'aparecer', { p_como: 'fotos' }), /no es discreta/);
  await q(`update clientes set modulos = array_remove(modulos, 'privados') where id = (select grupo from locales where id = $1)`, [L]); await falla(rpc(S.admin, 'solicitudes_local', { p_local: L }), /plan/); assert.ok((await S.admin.from('noches').update({ acceso: 'invitacion' }).eq('id', N)).error);
  await q('delete from locales where id = $1', [L]);
});

test('Instagram del local: una tarjeta por persona, lo grave solo a administración y ventas por publicación', async () => {
  const L = id.local, ig = 'ig' + run, llega = (x) => rpc(root, 'insta_recibir', { p_ig: ig, p: { ref: randomUUID(), tipo: 'mensaje', de_id: 'ana', de: 'ana', texto: 'hola', clase: 'duda', tema: 'horario', ...x } }), ve = async (s = S.admin) => (await rpc(s, 'redes_local', { p_local: L })), fila = async (i) => uno('select * from insta_mensajes where id = $1', [i]);
  await falla(rpc(S.admin, 'insta_recibir', { p_ig: ig, p: {} }), /permission|permiso/); assert.equal(await llega({}), null, 'sin cuenta conectada no se guarda nada');
  await q(`insert into insta_cuentas (local_id, ig_id, usuario, llave, vence) values ($1, $2, 'clubdemo', 'secreto', now() + interval '50 days')`, [L, ig]);
  await falla(rpc(S.puerta ?? S.barra, 'redes_local', { p_local: L }), /rol/); await falla(rpc(S.ajeno, 'redes_local', { p_local: L }), /rol/); assert.ok(!JSON.stringify(await ve()).includes('secreto')); assert.ok((await S.admin.from('insta_cuentas').select('llave')).error);
  // Varios mensajes de la misma persona son una espera. El mismo aviso dos veces no suma, y un comentario va aparte.
  const a = await llega({ ref: 'm1' + run }); assert.equal(await llega({ ref: 'm1' + run }), null); assert.equal(await llega({ ref: 'm2' + run, texto: 'somos 9, ¿hay mesa?', clase: 'compra', tema: 'mesas' }), a); assert.deepEqual([(await fila(a)).texto, (await fila(a)).clase], ['hola\nsomos 9, ¿hay mesa?', 'compra']); const co = await llega({ tipo: 'comentario', clase: 'celebra', tema: 'musica', favor: 1, texto: 'temazo' }); assert.notEqual(co, a);
  // Responder: una sola vez, dentro de las 24 horas, y si no sale vuelve a la lista.
  const t = await rpc(S.admin, 'insta_tomar', { p_id: a, p_texto: 'Sí, quedan dos' }); assert.deepEqual([t.de, t.ref, t.tipo], ['ana', 'm2' + run, 'mensaje']); await falla(rpc(S.admin, 'insta_tomar', { p_id: a, p_texto: 'x' }), /ya respondió/); await rpc(root, 'insta_cerrar', { p_id: a, p_bien: false }); assert.equal((await fila(a)).estado, 'pendiente'); await rpc(S.admin, 'insta_tomar', { p_id: a, p_texto: 'Sí, quedan dos' }); await rpc(root, 'insta_cerrar', { p_id: a, p_bien: true }); assert.equal((await fila(a)).respuesta, 'Sí, quedan dos');
  const v = await llega({ de_id: 'beto', texto: 'precio?' }); await q(`update insta_mensajes set creado = now() - interval '25 hours', ultimo = now() - interval '25 hours' where id = $1`, [v]); await falla(rpc(S.admin, 'insta_tomar', { p_id: v, p_texto: 'x' }), /24 horas/); assert.ok((await rpc(S.admin, 'vigilancia', { p_local: L })).some((x) => x.ir === 'instagram' && x.nivel === 2)); await rpc(root, 'insta_eco', { p_ig: ig, p_de: 'beto', p_texto: 'Cuesta 8 mil' }); assert.equal((await fila(v)).estado, 'respondido');
  // Lo grave no lo toca quien solo contesta, y no lo baja la lectura automática.
  await q(`update equipo set permisos = array_append(permisos, 'instagram') where local_id = $1 and user_id = $2`, [L, id.barra]); const g = await llega({ de_id: 'caro', texto: 'alguien molestó a mi amiga', clase: 'grave', tema: 'trato', favor: -1 }); await falla(rpc(S.barra, 'insta_tomar', { p_id: g, p_texto: 'hola' }), /rol/); await falla(rpc(S.barra, 'insta_cambiar', { p_id: g, p_clase: 'duda' }), /rol/); assert.ok(!(await rpc(S.barra, 'vigilancia', { p_local: L })).some((x) => /grave/.test(x.que))); assert.equal((await rpc(S.admin, 'vigilancia', { p_local: L })).find((x) => /grave/.test(x.que)).nivel, 1);
  const suya = await ve(S.barra); assert.equal(suya.temas, null); await falla(rpc(S.barra, 'insta_tema', { p_local: L, p_tema: 'musica' }), /rol/); assert.equal((await rpc(S.admin, 'insta_tema', { p_local: L, p_tema: 'musica' })).length, 1);
  await rpc(root, 'insta_leidos', { p_local: L, p: [{ id: g, clase: 'duda', tema: 'trato', favor: 0, propuesta: 'no' }, { id: co, clase: 'celebra', tema: 'musica', favor: 1, propuesta: '¡Gracias!' }] }); assert.deepEqual([(await fila(g)).clase, (await fila(g)).propuesta, (await fila(co)).propuesta], ['grave', '', '¡Gracias!']); await rpc(S.admin, 'insta_cambiar', { p_id: co, p_clase: 'dudoso', p_archivar: true }); assert.deepEqual([(await fila(co)).lectura, (await fila(co)).estado], ['persona', 'archivado']); await rpc(S.admin, 'insta_cambiar', { p_id: co, p_archivar: false });
  // Sin que lo pida nadie, el asistente solo lee con la cuenta propia del local.
  assert.equal((await rpc(root, 'insta_por_leer', { p_local: L })).puede, false);
  // Cada publicación con su enlace: quién llegó por ahí y cuánto dejó.
  const no = (await uno('select id from noches where local_id = $1 and cerrada_en is null order by abre limit 1', [L])).id, cod = await rpc(S.admin, 'insta_anotar', { p_local: L, p_tipo: 'historia', p_texto: 'Quedan 40', p_noche: no }); await falla(rpc(S.ajeno, 'insta_anotar', { p_local: L, p_tipo: 'historia', p_texto: 'x', p_noche: no }), /rol/);
  const k = await uno('select * from codigos where codigo = $1', [cod]), en = await uno(`select e.id, e.user_id from entradas e where e.noche_id = $1 and e.estado = 'usada' limit 1`, [no]); if (en) await q('insert into codigo_usos (codigo_id, user_id, entrada_id) values ($1, $2, $3)', [k.id, en.user_id, en.id]);
  const p1 = (await ve()).publicaciones.find((x) => x.codigo === cod); assert.deepEqual([p1.usos, p1.entraron], en ? [1, 1] : [0, 0]); assert.equal((await ve(S.barra)).publicaciones.find((x) => x.codigo === cod).barra, null, 'la barra la ve quien ve los números');
  const real = await uno(`insert into insta_publicaciones (local_id, ref, tipo, alcance) values ($1, 'r1', 'historia', 900) returning id`, [L]); await rpc(S.admin, 'insta_medir', { p_id: real.id, p_codigo: k.id }); const ps = (await ve()).publicaciones; assert.equal(ps.find((x) => x.id === real.id).codigo, cod); assert.equal(ps.find((x) => x.id === p1.id).codigo, null); await falla(rpc(S.admin, 'insta_medir', { p_id: real.id, p_borrar: true }), /Instagram/); await rpc(S.admin, 'insta_medir', { p_id: p1.id, p_borrar: true });
  // Se borra lo viejo, y al desconectar no queda ningún mensaje.
  await q(`update insta_mensajes set resuelto_en = now() - interval '91 days' where id = $1`, [a]); assert.equal((await rpc(root, 'tarea_instagram')).length, 1); assert.equal(await fila(a), undefined); await falla(rpc(S.barra, 'insta_desconectar', { p_local: L }), /rol/); await rpc(S.admin, 'insta_desconectar', { p_local: L }); const fin = await ve(); assert.deepEqual([fin.cuenta, fin.mensajes.length, fin.publicaciones.length], [null, 0, 1]);
  await q('delete from insta_publicaciones where local_id = $1', [L]); await q('delete from codigos where id = $1', [k.id]); await q(`update equipo set permisos = array_remove(permisos, 'instagram') where local_id = $1 and user_id = $2`, [L, id.barra]);
});

test('control: anular pide motivo, la titular no se saca, los permisos dan lo justo y un evento se cancela entero', async () => {
  const L = id.local, reg = async () => (await rpc(S.admin, 'registro_local', { p_local: L }));
  await falla(rpc(S.barra, 'registro_local', { p_local: L }), /rol/); assert.ok((await S.admin.from('registro').select('*')).error, 'nadie lo toca directo');
  const v = await rpc(S.barra, 'venta_manual', { p_local: L, p_items: [{ producto_id: id.agua, cantidad: 1 }], p_medio: 'efectivo', p_clave: randomUUID() });
  await falla(rpc(S.barra, 'anular_venta_manual', { p_pedido: v.pedido_id, p_motivo: ' ' }), /motivo/); await rpc(S.barra, 'anular_venta_manual', { p_pedido: v.pedido_id, p_motivo: 'Me equivoqué' });
  const r = (await reg())[0]; assert.deepEqual([r.clase, r.quien, r.motivo, r.monto], ['anulacion', 'barra', 'Me equivoqué', 1500]); assert.ok((await rpc(S.admin, 'caja_noche', { p_noche: id.noche })).anulaciones.some((x) => x.id === r.id));
  // Titular: otra persona con administración no la puede sacar; solo ella traspasa.
  const t = await uno('select id, titular from equipo where local_id = $1 and user_id = $2', [L, id.admin]), b = await uno('select id from equipo where local_id = $1 and user_id = $2', [L, id.barra]); assert.equal(t.titular, true);
  await q(`update equipo set rol = 'admin' where id = $1`, [b.id]); assert.match((await S.barra.from('equipo').update({ activo: false }).eq('id', t.id)).error.message, /titular/); await falla(rpc(S.barra, 'pasar_titular', { p_equipo: b.id }), /titular/);
  await rpc(S.admin, 'pasar_titular', { p_equipo: b.id }); assert.match((await S.admin.from('equipo').update({ activo: false }).eq('id', b.id)).error.message, /titular/); await rpc(S.barra, 'pasar_titular', { p_equipo: t.id });
  // Permisos sueltos: prepara promociones pero no las activa; cambia un evento solo mientras nadie compró.
  await q(`update equipo set rol = 'barra', permisos = '{promos,eventos,inventario}' where id = $1`, [b.id]);
  const pr = (await S.barra.from('promociones').insert({ local_id: L, tipo: 'descuento', titulo: 'Todo gratis', desde: new Date().toISOString(), hasta: new Date(Date.now() + 36e5).toISOString(), descuento_pct: 100 }).select().single()).data;
  assert.match((await S.barra.from('promociones').update({ estado: 'activa' }).eq('id', pr.id)).error.message, /administración/); assert.ok(!(await S.admin.from('promociones').update({ estado: 'activa' }).eq('id', pr.id)).error); await q('delete from promociones where id = $1', [pr.id]);
  const n = (await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1, 'Por cancelar', now() + interval '5 days', now() + interval '5 days 5 hours', 7000) returning id`, [L])).id, cambia = (c, d) => c.from('noches').update(d).eq('id', n).select();
  assert.ok(!(await cambia(S.barra, { precio_entrada: 8000 })).error); const e = await rpc(S.dani, 'obtener_entrada', { p_noche: n }); await rpc(S.dani, 'pagar_simulado', { p_pago: e.pago_id }); await rpc(S.admin, 'ventanilla_vender', { p_local: L, p_noche: n, p_cantidad: 2, p_precio: 5000, p_medio: 'efectivo', p_clave: randomUUID(), p_entran: false });
  assert.match((await cambia(S.barra, { publicada: false })).error.message, /administración/); assert.ok(!(await cambia(S.barra, { descripcion: 'Con vista' })).error);
  const pv = (await rpc(S.admin, 'preventa', { p_local: L }))[n]; assert.deepEqual([pv.total, pv.app, pv.ventanilla, pv.monto], [3, 1, 2, 18000]); assert.equal((await rpc(S.barra, 'preventa', { p_local: L }))[n].monto, undefined, 'la plata la ve quien ve los números');
  await falla(rpc(S.barra, 'cancelar_noche', { p_noche: n, p_motivo: 'Porque sí' }), /rol/); const x = await rpc(S.admin, 'cancelar_noche', { p_noche: n, p_motivo: 'Falta un permiso' }); assert.deepEqual([x.pagos, x.monto, x.personas], [2, 18000, 1]);
  const mio = (await rpc(S.dani, 'mis_cancelados')).find((y) => y.id === n); assert.deepEqual([mio.monto, mio.devuelto, mio.motivo], [8000, false, 'Falta un permiso']); assert.equal((await rpc(S.ana, 'mis_cancelados')).length, 0); await falla(rpc(S.dani, 'obtener_entrada', { p_noche: n }), /disponible/);
  for (const g of (await rpc(S.admin, 'reembolsos', { p_local: L })).filter((y) => /Por cancelar/.test(y.motivo))) await rpc(S.admin, 'marcar_reembolsado', { p_pago: g.id }); assert.equal((await rpc(S.dani, 'mis_cancelados')).find((y) => y.id === n).devuelto, true); assert.equal((await rpc(S.admin, 'reembolsos', { p_local: L })).find((y) => /Por cancelar/.test(y.motivo)).devuelto_por, 'admin');
  await falla(rpc(S.admin, 'cancelar_noche', { p_noche: id.noche, p_motivo: 'Lluvia' }), /Ya entró gente/); await falla(rpc(S.barra, 'mover_insumo', { p_insumo: id.pisco, p_motivo: 'merma', p_delta: -1 }), /motivo/); assert.ok((await rpc(S.barra, 'inventario', { p_local: L })).length); assert.ok((await S.barra.from('insumos').delete().eq('id', id.pisco)).error);
  await q(`update equipo set rol = 'barra', permisos = '{}' where id = $1`, [b.id]); await q('delete from noches where id = $1', [n]).catch(() => {});
});

test('correcciones: deshacer en puerta y caja, accesos hasta donde dicen y pagos tardíos que se devuelven', async () => {
  const L = (await uno(`insert into locales (nombre, aforo) values ($1, 90) returning id`, ['Correcciones ' + run])).id, bien = async (p) => { const { data, error } = await p; assert.ok(!error, error?.message); return data; };
  try {
    await q(`insert into reglas_likes (local_id) values ($1)`, [L]); await q(`insert into estaciones (local_id, nombre) values ($1,'Barra 1')`, [L]);
    const noche = async (nombre, abre, cierra) => (await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1,$2, now() + $3::interval, now() + $4::interval, 5000) returning id`, [L, nombre, abre, cierra])).id;
    const hoy = await noche('Hoy', '-1 hour', '5 hours'), otra = await noche('Otra', '8 hours', '14 hours'), gente = ['c_admin', 'c_caja', 'c_ev', 'c_uno', 'c_dos', 'c_tres']; await Promise.all(gente.map((g) => sesion(g)));
    await q(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,'Jefa','admin')`, [L, id.c_admin]); await q(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,'Caja','caja')`, [L, id.c_caja]);
    await q(`insert into equipo (local_id,user_id,nombre,rol,permisos,noches) values ($1,$2,'De otro evento','recepcion',array['caja','barra','eventos','seguridad'],$3)`, [L, id.c_ev, [otra]]);
    for (const p of ['c_uno', 'c_dos', 'c_tres']) await rpc(S[p], 'guardar_perfil', { p: { nombre: p, nacimiento: '2000-05-05' } });
    const [agua, justo] = [await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Agua','Sin alcohol',2000,false) returning id`, [L]), await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Único','Sin alcohol',3000,false) returning id`, [L])];
    const ins = await uno(`insert into insumos (local_id,nombre,unidad,stock) values ($1,'Botella','unidad',1) returning id`, [L]); await q('insert into recetas values ($1,$2,1)', [justo.id, ins.id]);

    // Quien tiene a cargo otro evento no atiende el de hoy ni le cambia el horario al suyo.
    for (const f of [() => rpc(S.c_ev, 'ventanilla_vender', { p_local: L, p_noche: hoy, p_cantidad: 1, p_precio: 5000, p_medio: 'efectivo', p_clave: randomUUID() }), () => rpc(S.c_ev, 'puerta_salidas', { p_local: L })]) await falla(f(), /rol/);
    assert.ok((await S.c_ev.from('noches').update({ cierra: new Date(Date.now() + 9e7).toISOString() }).eq('id', otra).select()).error, 'el horario lo cambia administración'); await bien(S.c_admin.from('noches').update({ cierra: new Date(Date.now() + 15 * 36e5).toISOString() }).eq('id', otra).select());

    // Entrar y deshacer: el paso equivocado se corrige y la entrada sirve otra vez.
    const compra = async (p, n = hoy) => rpc(S[p], 'obtener_entrada', { p_noche: n }), a = await compra('c_uno'); await rpc(S.c_uno, 'pagar_simulado', { p_pago: a.pago_id });
    const pasar = async () => { const { qr } = await rpc(S.c_uno, 'qr_entrada', { p_entrada: a.entrada_id }); await rpc(S.c_admin, 'puerta_escanear', { p_qr: qr }); await rpc(S.c_admin, 'puerta_confirmar', { p_entrada: a.entrada_id }); };
    await pasar(); assert.equal(await rpc(S.c_admin, 'puerta_deshacer', { p_entrada: a.entrada_id }), 0); assert.equal((await uno('select estado from entradas where id = $1', [a.entrada_id])).estado, 'vigente'); await pasar();

    // Caja: corregir el medio, deshacer un cobro, y nada de eso pasado el plazo.
    const caja = async () => { const r = await rpc(S.c_uno, 'crear_pedido', { p_items: [{ producto_id: agua.id, cantidad: 1 }], p_match: null }); await rpc(S.c_uno, 'pagar_en_caja', { p_pago: r.pago_id }); await rpc(S.c_caja, 'cobrar_pedido', { p_pedido: r.pedido_id, p_medio: 'efectivo' }); return r.pedido_id; };
    const p1 = await caja(); await rpc(S.c_caja, 'corregir_medio', { p_pedido: p1, p_medio: 'tarjeta' }); assert.equal((await uno('select proveedor from pagos where pedido_id = $1', [p1])).proveedor, 'tarjeta');
    await rpc(S.c_caja, 'deshacer_pedido', { p_pedido: p1 }); assert.equal((await uno('select estado from pedidos where id = $1', [p1])).estado, 'pendiente_pago');

    // Dos personas pagan la última unidad: a la segunda se le devuelve y el inventario no queda en menos.
    const u = await rpc(S.c_uno, 'crear_pedido', { p_items: [{ producto_id: justo.id, cantidad: 1 }], p_match: null }), d = await compra('c_dos'); await rpc(S.c_dos, 'pagar_simulado', { p_pago: d.pago_id }); { const { qr } = await rpc(S.c_dos, 'qr_entrada', { p_entrada: d.entrada_id }); await rpc(S.c_admin, 'puerta_escanear', { p_qr: qr }); await rpc(S.c_admin, 'puerta_confirmar', { p_entrada: d.entrada_id }); }
    const v = await rpc(S.c_dos, 'crear_pedido', { p_items: [{ producto_id: justo.id, cantidad: 1 }], p_match: null }); await rpc(S.c_uno, 'pagar_simulado', { p_pago: u.pago_id }); await rpc(S.c_dos, 'pagar_simulado', { p_pago: v.pago_id });
    assert.deepEqual((await q('select estado from pagos where id = any($1) order by estado', [[u.pago_id, v.pago_id]])).map((x) => x.estado), ['pagado', 'por_reembolsar']);

    // Devolver una entrada sola, y el pago que llega cuando el evento ya se canceló.
    const e = await compra('c_tres', otra), tarde = await compra('c_uno', otra); await rpc(S.c_tres, 'pagar_simulado', { p_pago: e.pago_id });
    await falla(rpc(S.c_caja, 'devolver_entrada', { p_entrada: e.entrada_id, p_motivo: 'Lo pidió la persona' }), /rol/); assert.equal(await rpc(S.c_admin, 'devolver_entrada', { p_entrada: e.entrada_id, p_motivo: 'Lo pidió la persona' }), 5000); assert.equal((await uno('select estado from entradas where id = $1', [e.entrada_id])).estado, 'pendiente_pago');
    await rpc(S.c_admin, 'cancelar_noche', { p_noche: otra, p_motivo: 'Lluvia' }); await rpc(root, 'confirmar_pago', { p_pago: tarde.pago_id, p_proveedor: 'webpay', p_referencia: 'x' });
    assert.deepEqual((await rpc(S.c_admin, 'reembolsos', { p_local: L })).filter((x) => x.motivo.includes('cancelado')).length, 2); assert.equal((await uno('select estado from pagos where id = $1', [tarde.pago_id])).estado, 'por_reembolsar');

    // La deuda se cuenta una vez, sin la retención, y el artista puede ser de cualquier país.
    const [per] = await bien(S.c_admin.from('personas').insert({ local_id: L, nombre: 'Rosa', cargo: 'Barra' }).select()), ayer = await noche('Ayer', '-30 hours', '-24 hours'); await bien(S.c_admin.from('artistas').insert({ local_id: L, nombre: 'DJ de afuera', pais: 'AR' }).select());
    await q(`insert into turnos (local_id, noche_id, persona_id, cargo, valor, estado, entra, sale) values ($1,$2,$3,'Barra',100000,'llego','21:00','05:00')`, [L, ayer, per.id]); await q(`insert into papeles (local_id, nombre, tipo, estado, persona_id, noche_id, monto, retencion) values ($1,'Boleta 1','boleta','listo',$2,$3,100000,15250)`, [L, per.id, ayer]);
    const dia = (x) => new Date(Date.now() + x * 864e5).toISOString().slice(0, 10), i = await rpc(S.c_admin, 'informe_datos', { p_local: L, p_desde: dia(-5), p_hasta: dia(5) }); assert.equal((i.por_pagar ?? []).filter((x) => x.quien === 'Rosa').reduce((s, x) => s + x.monto, 0), 84750); assert.ok(i.por_venir);
    assert.ok((await rpc(S.c_admin, 'registro_local', { p_local: L })).every((x) => x.quien === 'Jefa' || x.quien === 'Automático' || x.quien === 'Caja'));
  } finally { await q('delete from locales where id = $1', [L]); }
});

test('cierre: se apaga todo, se reembolsa lo pendiente y las fotos quedan por borrar', async () => {
  const ruta = (await uno(`select ruta from fotos where user_id=$1 and tipo='espejo' and retirada_en is null`, [id.ana])).ruta;
  await falla(rpc(S.barra, 'cerrar_noche', { p_noche: id.noche }), /rol/);
  const debe = (await q(`select 1 from pagos g join pedidos p on p.id=g.pedido_id where p.noche_id=$1 and p.estado in ('invitacion','pagado','preparando','listo') and g.estado='pagado'`, [id.noche])).length; assert.ok(debe > 0);
  await rpc(S.admin, 'cerrar_noche', { p_noche: id.noche });
  await falla(rpc(S.ana, 'explorar'), /modo noche/);
  assert.equal((await q(`select 1 from pagos g join pedidos p on p.id=g.pedido_id where p.noche_id=$1 and p.estado='anulado' and g.estado='por_reembolsar'`, [id.noche])).length, debe);
  // Un pedido que en verdad se entregó se corrige: no se devuelve y descuenta el inventario.
  const sin = (await rpc(S.admin, 'reembolsos', { p_local: id.local })).filter((g) => g.sin_retirar); assert.ok(sin.length); await falla(rpc(S.barra, 'reembolso_no_va', { p_pago: sin[0].id, p_motivo: 'Lo entregué' }), /rol/); await rpc(S.admin, 'reembolso_no_va', { p_pago: sin[0].id, p_motivo: 'La barra lo confirmó' });
  assert.equal((await uno('select p.estado from pedidos p join pagos g on g.pedido_id = p.id where g.id = $1', [sin[0].id])).estado, 'entregado'); await falla(rpc(S.admin, 'reembolso_no_va', { p_pago: sin[0].id, p_motivo: 'Otra vez' }), /sin retirar/);
  assert.equal((await rpc(S.caro, 'mis_matches')).length, 1, 'el chat sigue hasta el mediodía');
  assert.ok((await S.beto.storage.from('fotos').createSignedUrl(ruta, 60)).error);
  const por = async () => (await rpc(root, 'tarea_fotos_por_borrar')).some((f) => f.ruta === ruta);
  assert.equal(await por(), false, 'con denuncia abierta se guarda');
  await rpc(S.admin, 'resolver_denuncia', { p_denuncia: id.denuncia, p_suspender: true });
  assert.equal(await por(), true);
});

test('personas: el género no se prueba varias veces, los datos se copian y los mensajes vencen', async () => {
  const d = await rpc(S.ana, 'mis_datos'); assert.equal(d.perfil.nombre, 'ana'); assert.ok(d.entradas.length); assert.ok(!JSON.stringify(d).includes(id.beto), 'no trae a otras personas');
  await q("update noches set cierra = now() - interval '31 days', abre = now() - interval '31 days 6 hours' where id = $1", [id.noche]); assert.ok((await q('select 1 from mensajes q join matches m on m.id = q.match_id where m.noche_id = $1', [id.noche])).length);
  await rpc(root, 'tarea_cerrar_vencidas'); assert.equal((await q('select 1 from mensajes q join matches m on m.id = q.match_id where m.noche_id = $1', [id.noche])).length, 0); assert.ok((await q('select 1 from matches where noche_id = $1', [id.noche])).length);
});

test('suspensión: borrar la cuenta y volver con el mismo teléfono no la quita', async () => {
  const { d } = await uno("select id d from denuncias where sobre = $1 and estado = 'suspendida' limit 1", [id.ana]) ?? {}; assert.ok(d); const h = (await uno('select privado.huella($1) h', [id.ana])).h;
  await q('insert into suspensiones_huella (local_id, huella) values ($1, $2)', [id.local, h]); await q('delete from suspensiones where user_id = $1', [id.ana]);
  await q('create temp table guardado as select * from perfiles where user_id = $1', [id.ana]); await q('delete from perfiles where user_id = $1', [id.ana]); await q('insert into perfiles select * from guardado');
  assert.equal((await uno('select privado.suspendido($1, $2) s', [id.local, id.ana])).s, true);
  await rpc(S.admin, 'levantar_suspension', { p_denuncia: d }); assert.equal((await uno('select privado.suspendido($1, $2) s', [id.local, id.ana])).s, false); assert.equal((await q('select 1 from suspensiones_huella')).length, 0);
});

test('eliminar cuenta borra a la persona y deja las ventas anónimas', async () => {
  const n = (await q(`select 1 from pedidos where comprador=$1`, [id.eva])).length; assert.ok(n);
  await rpc(S.eva, 'eliminar_cuenta');
  assert.equal((await q(`select 1 from perfiles where user_id=$1`, [id.eva])).length, 0);
  assert.equal((await q(`select 1 from auth.users where id=$1`, [id.eva])).length, 0);
  assert.ok((await q(`select 1 from pedidos where noche_id=$1 and comprador is null`, [id.noche])).length >= n);
});
