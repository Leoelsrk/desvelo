// Recorre una noche completa contra Supabase local, con sesiones reales y sus permisos.
// Cada corrida crea su propio local: no toca los datos de la demo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

const { SUPABASE_URL: URL_, SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SECRET_KEY: SEC, SUPABASE_DB_URL: DB } = process.env;
assert.match(URL_ ?? '', /127\.0\.0\.1|localhost/, 'Las pruebas solo corren en local');
const nuevo = (k) => createClient(URL_, k, { auth: { persistSession: false, autoRefreshToken: false } });
const root = nuevo(SEC);
const db = new pg.Client(DB);
const q = async (t, v) => (await db.query(t, v)).rows;
const uno = async (t, v) => (await q(t, v))[0];
const rpc = async (c, f, a) => { const { data, error } = await c.rpc(f, a); if (error) throw new Error(error.message); return data; };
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
const likes = async (p) => (await rpc(S[p], 'mi_noche')).likes;

before(async () => {
  await db.connect();
  await q(`update privado.config set valor = 'si' where clave = 'pagos_simulados'`);
  id.local = (await uno(`insert into locales (nombre, aforo) values ($1, 5) returning id`, ['Prueba ' + run])).id;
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
  await q(`delete from locales where id in ($1,$2)`, [id.local, id.otro]);
  await q(`delete from auth.users where email like $1`, [`%-${run}@prueba.test`]);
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
  assert.deepEqual(Object.keys(r).sort(), ['codigo', 'direccion', 'noches', 'nombre']);
  assert.deepEqual(r.noches.map((n) => n.id), [id.noche]); assert.deepEqual(Object.keys(r.noches[0]).sort(), ['abre', 'cierra', 'id', 'nombre', 'precio']);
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
  await falla(entrar('fito'), /aforo/);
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
  const cartas = await rpc(S.beto, 'explorar'); const ana = cartas.find((c) => c.user_id === id.ana);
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

test('galería: máximo 4 y no se ve hasta que la aprueban', async () => {
  const subir = async (n) => { const ruta = `galeria/${id.beto}/${n}.jpg`; assert.equal((await S.beto.storage.from('fotos').upload(ruta, jpg())).error, null); return rpc(S.beto, 'agregar_foto', { p_ruta: ruta }); };
  assert.ok((await S.beto.storage.from('fotos').upload(`galeria/${id.ana}/x.jpg`, jpg())).error);
  const f = await subir(1);
  const ve = async () => (await rpc(S.ana, 'explorar')).find((c) => c.user_id === id.beto).fotos.length;
  assert.equal(await ve(), 0);
  await falla(rpc(S.ajeno, 'moderar_foto', { p_foto: f, p_aprobar: true }), /rol/);
  await rpc(S.admin, 'moderar_foto', { p_foto: f, p_aprobar: true });
  assert.equal(await ve(), 1);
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
  await q(`insert into likes_movimientos (noche_id,user_id,tipo,cantidad) values ($1,$2,'gasto',-9)`, [id.noche, id.dani]);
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
  const [a] = await rpc(S.seguridad, 'ayudas_local', { p_local: id.local }); assert.equal(a.zona, 'Pista');
  await falla(rpc(S.barra, 'ayudas_local', { p_local: id.local }), /rol/);
  await rpc(S.seguridad, 'atender_ayuda', { p_ayuda: a.id });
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
  await falla(rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local }), /aforo/);
  await q(`update locales set aforo = 7 where id = $1`, [id.local]);
  const r = await Promise.allSettled([1, 2, 3, 4].map(() => rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local })));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 2, 'tocar a la vez no pasa el aforo');
  assert.equal(await rpc(S.recepcion, 'puerta_sin_app', { p_local: id.local, p_corregir: true }), 1);
  const e = await rpc(S.recepcion, 'puerta_estado', { p_local: id.local }); assert.equal(e.ingresados, 6); assert.equal(e.sin_app, 1);
  assert.ok((await S.recepcion.from('conteo_puerta').select('*')).error, 'el conteo no se toca directo');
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
  await falla(rpc(S.ajeno, 'anular_venta_manual', { p_pedido: r[0].pedido_id }), /rol/);
  await q(`update pedidos set creado = now() - interval '11 minutes' where id = $1`, [r[0].pedido_id]);
  await falla(rpc(S.barra, 'anular_venta_manual', { p_pedido: r[0].pedido_id }), /10 minutos/);
  await rpc(S.admin, 'anular_venta_manual', { p_pedido: r[0].pedido_id });
  await falla(rpc(S.admin, 'anular_venta_manual', { p_pedido: r[0].pedido_id }), /ya está anulada/);
  assert.equal(await stock(), antes); assert.ok(otra.codigo > r[0].codigo);
});

test('resultados y caja: cuadran con los pagos y solo los ve administración', async () => {
  await falla(rpc(S.barra, 'caja_noche', { p_noche: id.noche }), /rol/); await falla(rpc(S.ajeno, 'resultados', { p_local: id.local }), /rol/);
  await falla(rpc(S.barra, 'guardar_otra_caja', { p_noche: id.noche, p_monto: 1 }), /rol/);
  await rpc(S.admin, 'guardar_otra_caja', { p_noche: id.noche, p_monto: 50000 });
  const { noches: [n] } = await rpc(S.admin, 'resultados', { p_local: id.local });
  assert.equal(n.con_app, 5); assert.equal(n.ingresados, 6); assert.ok(n.con_match >= 2 && n.con_match <= 5); assert.equal(n.barra_manual, 1500);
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

test('cierre: se apaga todo, se reembolsa lo pendiente y las fotos quedan por borrar', async () => {
  const ruta = (await uno(`select ruta from fotos where user_id=$1 and tipo='espejo' and retirada_en is null`, [id.ana])).ruta;
  await falla(rpc(S.barra, 'cerrar_noche', { p_noche: id.noche }), /rol/);
  await rpc(S.admin, 'cerrar_noche', { p_noche: id.noche });
  await falla(rpc(S.ana, 'explorar'), /modo noche/);
  assert.equal((await q(`select 1 from pagos g join pedidos p on p.id=g.pedido_id where p.noche_id=$1 and p.estado='anulado' and g.estado='por_reembolsar'`, [id.noche])).length, 1);
  assert.equal((await rpc(S.caro, 'mis_matches')).length, 1, 'el chat sigue hasta el mediodía');
  assert.ok((await S.beto.storage.from('fotos').createSignedUrl(ruta, 60)).error);
  const por = async () => (await rpc(root, 'tarea_fotos_por_borrar')).some((f) => f.ruta === ruta);
  assert.equal(await por(), false, 'con denuncia abierta se guarda');
  await rpc(S.admin, 'resolver_denuncia', { p_denuncia: id.denuncia, p_suspender: true });
  assert.equal(await por(), true);
});

test('eliminar cuenta borra a la persona y deja las ventas anónimas', async () => {
  const n = (await q(`select 1 from pedidos where comprador=$1`, [id.eva])).length; assert.ok(n);
  await rpc(S.eva, 'eliminar_cuenta');
  assert.equal((await q(`select 1 from perfiles where user_id=$1`, [id.eva])).length, 0);
  assert.equal((await q(`select 1 from auth.users where id=$1`, [id.eva])).length, 0);
  assert.ok((await q(`select 1 from pedidos where noche_id=$1 and comprador is null`, [id.noche])).length >= n);
});
