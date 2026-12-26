// Datos de demostración. Solo para desarrollo: se niega a correr contra un proyecto que no sea local.
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
const url = process.env.SUPABASE_URL ?? '';
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) { console.error('La semilla solo corre en local.'); process.exit(1); }
const sb = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const db = new pg.Client(process.env.SUPABASE_DB_URL); await db.connect();
const q = async (t, v) => (await db.query(t, v)).rows;

if ((await q('select 1 from locales limit 1')).length) { console.log('Ya hay datos. Usa `npm run db:reiniciar` para partir de cero.'); process.exit(0); }
await q(`update privado.config set valor = 'si' where clave = 'pagos_simulados'`);

const [{ id: local }] = await q(`insert into locales (nombre, direccion, contacto) values ('Club Demo', 'Concepción', 'seguridad@clubdemo.test') returning id`);
await q(`insert into reglas_likes (local_id) values ($1)`, [local]);
await q(`insert into estaciones (local_id, nombre) values ($1,'Barra 1'),($1,'Barra 2')`, [local]);
await q(`insert into zonas (local_id, nombre) select $1, unnest(array['Barra 1','Pista central','Terraza','Entrada'])`, [local]);
// La noche de demo ya está abierta y dura 12 horas; hay otra para la semana siguiente.
const [{ id: noche }] = await q(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1,'Viernes de lanzamiento', now() - interval '1 hour', now() + interval '12 hours', 8000) returning id`, [local]);
await q(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1,'Noche de cumbia', now() + interval '7 days', now() + interval '7 days 5 hours', 6000)`, [local]);

// Dos noches inventadas sin la app, para que Resultados tenga con qué comparar.
await q(`insert into noches_base (local_id, nombre, fecha, asistentes, ventas_barra) values ($1,'Viernes sin la app (ejemplo)', current_date - 14, 310, 2480000), ($1,'Viernes sin la app 2 (ejemplo)', current_date - 21, 280, 2184000)`, [local]);

// Códigos de ejemplo, uno de cada tipo.
await q(`update locales set instagram = 'clubdemo', pista_sin_grabar = true where id = $1`, [local]);
await q(`update noches set descripcion = 'Trap y reggaetón en la pista central, electrónica en la terraza y pachanga para cerrar. Entrada con cédula, mayores de 18.' where id = $1`, [noche]);
// Artistas inventados: quién toca se ve en la app cuando está confirmado.
for (const [nombre, genero, valor, pide, toca] of [['DJ Marea', 'Trap y reguetón', 350000, 'Controlador, dos monitores y agua', [['Viernes de lanzamiento', '23:30', '01:30', true]]], ['Luz Norte', 'Electrónica', 420000, 'Mezclador y luces bajas', [['Viernes de lanzamiento', '01:30', '03:30', true]]], ['Los del Muelle', 'Pachanga y cumbia', 900000, 'Prueba de sonido, seis micrófonos y camarín', [['Noche de cumbia', '00:00', '01:30', true]]], ['DJ Coral', 'Corridos y pachanga', 280000, '', [['Noche de cumbia', '01:30', '04:00', false]]]]) {
  const [{ id: artista }] = await q(`insert into artistas (local_id, nombre, genero, valor, pide, contacto, correo) values ($1,$2,$3,$4,$5,'Representante de ejemplo','contacto@artista.test') returning id`, [local, nombre, genero, valor, pide]);
  for (const [evento, hora, termina, si] of toca) await q(`insert into presentaciones (local_id, noche_id, artista_id, llega, hora, termina, monto, estado) select $1, id, $2, '21:00', $3, $4, $5, $6 from noches where local_id = $1 and nombre = $7`, [local, artista, hora, termina, valor, si ? 'confirmado' : 'conversando', evento]);
}
await q(`update noches set descripcion = 'Banda en vivo desde la medianoche y pista de cumbia toda la noche.' where local_id = $1 and nombre = 'Noche de cumbia'`, [local]);
await q(`insert into codigos (local_id, noche_id, codigo, nombre, tipo, aplica, descuento_pct, cupo) values
  ($1,$2,'CUMPLEFRAN','Cumpleaños de Fran','cortesia','entrada',0,15), ($1,null,'AMIGOS20','Amigos del local','descuento','entrada',20,200),
  ($1,$2,'CATARRPP','Cata, relaciones públicas','enlace','entrada',0,5000), ($1,$2,'INSTAVIERNES','Instagram','enlace','entrada',0,5000),
  ($1,$2,'AGUA50','Hidrátate','descuento','barra_sin_alcohol',50,100)`, [local, noche]);

for (const [nombre, sector, cap, abono, minimo, entradas, desc] of [['VIP 1', 'VIP', 10, 80000, 200000, 5, 'Junto a la cabina, con atención en la mesa.'], ['VIP 2', 'VIP', 10, 80000, 200000, 5, 'Frente a la pista, con atención en la mesa.'], ['VIP 3', 'VIP', 8, 60000, 150000, 4, ''], ['Terraza 1', 'Terraza', 6, 30000, 80000, 2, 'Al aire libre, techada.'], ['Terraza 2', 'Terraza', 6, 30000, 80000, 2, ''], ['Terraza 3', 'Terraza', 6, 30000, 80000, 2, ''], ['Alta 1', 'Pista', 4, 0, 0, 0, 'Mesa alta, sin sillas.'], ['Alta 2', 'Pista', 4, 0, 0, 0, ''], ['Alta 3', 'Pista', 4, 0, 0, 0, '']])
  await q(`insert into mesas (local_id, nombre, sector, capacidad, abono, minimo, entradas, descripcion) values ($1,$2,$3,$4,$5,$6,$7,$8)`, [local, nombre, sector, cap, abono, minimo, entradas, desc]);

const crear = async (datos) => { const { data, error } = await sb.auth.admin.createUser(datos); if (error) throw error; return data.user.id; };
const CLAVE = 'desvelo-demo-2026';
for (const [correo, nombre, rol, permisos = []] of [['admin', 'Administración', 'admin'], ['recepcion', 'Recepción', 'recepcion'], ['barra', 'Barra', 'barra'], ['caja', 'Caja y ventanilla', 'caja'], ['seguridad', 'Seguridad', 'seguridad'], ['espejo', 'Tótem espejo', 'totem'], ['redes', 'Redes y eventos', 'oficina', ['eventos', 'cortesias', 'instagram']]]) {
  const id = await crear({ email: `${correo}@clubdemo.test`, password: CLAVE, email_confirm: true });
  await q(`insert into equipo (local_id, user_id, nombre, rol, permisos) values ($1,$2,$3,$4,$5)`, [local, id, nombre, rol, permisos]);
}

const ins = {}, prod = {};
for (const [n, u, stock, min] of [['Pisco 35°', 'ml', 10500, 7500], ['Ron', 'ml', 6000, 3000], ['Limón', 'g', 2500, 4000], ['Cerveza barril', 'ml', 150000, 50000], ['Pulpa de maracuyá', 'g', 5000, 1500], ['Agua mineral 500 ml', 'unidad', 96, 48], ['Papas fritas', 'g', 9000, 3000], ['Cerveza 0,0 lata', 'unidad', 72, 24], ['Bebida lata', 'unidad', 120, 48]])
  ins[n] = (await q(`insert into insumos (local_id, nombre, unidad, stock, minimo) values ($1,$2,$3,$4,$5) returning id`, [local, n, u, stock, min]))[0].id;
for (const [n, d, c, p, alc, rec] of [
  ['Pisco sour', 'Pisco, limón, clara', 'Tragos', 5500, true, { 'Pisco 35°': 90, 'Limón': 30 }],
  ['Mojito', 'Ron, menta, limón', 'Tragos', 6000, true, { Ron: 60, 'Limón': 30 }],
  ['Schop 500 ml', 'Cerveza de barril', 'Cervezas', 4000, true, { 'Cerveza barril': 500 }],
  ['Mocktail maracuyá', 'Maracuyá, limón, soda', 'Sin alcohol', 4000, false, { 'Pulpa de maracuyá': 80, 'Limón': 20 }],
  ['Agua mineral 500 ml', 'Con o sin gas', 'Sin alcohol', 1500, false, { 'Agua mineral 500 ml': 1 }],
  ['Limonada menta jengibre', 'Limón, menta, jengibre', 'Sin alcohol', 3500, false, { 'Limón': 60 }],
  ['Cerveza 0,0', 'Lata, sin alcohol', 'Sin alcohol', 3000, false, { 'Cerveza 0,0 lata': 1 }],
  ['Bebida en lata', 'Cola, limón o naranja', 'Sin alcohol', 2000, false, { 'Bebida lata': 1 }],
  ['Papas fritas', 'Para compartir', 'Comida', 5000, false, { 'Papas fritas': 300 }]]) {
  prod[n] = (await q(`insert into productos (local_id, nombre, descripcion, categoria, precio, con_alcohol) values ($1,$2,$3,$4,$5,$6) returning id`, [local, n, d, c, p, alc]))[0].id;
  for (const [i, cant] of Object.entries(rec)) await q(`insert into recetas values ($1,$2,$3)`, [prod[n], ins[i], cant]);
}
await q(`insert into promociones (local_id, tipo, titulo, descripcion, marca, desde, hasta, producto_id, descuento_pct, likes_bono, promueve_alcohol, estado) values
  ($1,'promocion','Mocktail con 25% y 2 likes extra','Toda la noche, en el mocktail de maracuyá.',null, now(), now() + interval '12 hours', $2, 25, 2, false, 'activa'),
  ($1,'especial','Papas para la mesa','Pide y retira sin fila en la barra.',null, now(), now() + interval '12 hours', $3, 0, 0, false, 'activa'),
  ($1,'campana','Campaña de marca de ejemplo','Queda en revisión legal hasta que administración la apruebe.','Marca de ejemplo', now(), now() + interval '7 days', null, 0, 0, true, 'revision')`, [local, prod['Mocktail maracuyá'], prod['Papas fritas']]);

// Personas adentro. Cami y Fran ya le dieron like a quien ingrese con el teléfono 9 0000 0001.
const anio = new Date().getFullYear(); const P = {};
for (const [tel, nombre, edad, g, busco, disp, invitar, vengo, intereses, musica, frase] of [
  ['56900000002', 'Cami', 24, 'Mujer', 'Bailar y pasarlo bien', 'Bailando', ['Bailar', 'Algo sin alcohol'], 'Con una amistad', ['Viajes', 'Moda'], ['Pachanga', 'Cumbia', 'Reggaetón'], 'Si suena cumbia, me encuentras en la pista.'],
  ['56900000003', 'Diego', 27, 'Hombre', 'Amistad', 'En la barra', ['Conversar', 'Un trago'], 'En grupo', ['Fútbol', 'Videojuegos'], ['Corridos', 'Trap'], 'Vengo con amigos del trabajo, pero me sumo a cualquier conversa.'],
  ['56900000004', 'Fran', 25, 'Mujer', 'Conocer a alguien', 'Disponible', ['Bailar', 'Conversar', 'Un trago'], 'Solo/a', ['Música en vivo', 'Viajes'], ['Electrónica', 'Reggaetón'], 'Pregúntame por el mejor tema para cerrar la noche.'],
  ['56900000005', 'Javi', 29, 'Hombre', 'Amistad', 'Con mis amigos', ['Su grupo'], 'En grupo', ['Comida', 'Naturaleza'], ['Pachanga', 'Pop'], 'Somos cuatro y buscamos sumar gente a la mesa.'],
  ['56900000006', 'Vale', 26, 'Otro', 'Ver qué pasa', 'No disponible por ahora', ['Hoy no, gracias'], 'Con una amistad', ['Arte'], ['Trap', 'Techno'], 'Vine por el set de las dos.']]) {
  const id = P[nombre] = await crear({ phone: tel, phone_confirm: true });
  await q(`insert into perfiles (user_id, nombre, nacimiento, busco, disponibilidad, invitar, vengo, intereses, musica, frase, genero, mostrar) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Todos')`,
    [id, nombre, `${anio - edad}-01-15`, busco, disp, invitar, vengo, intereses, musica, frase, g]);
  await q(`insert into consentimientos (user_id, tipo, texto) values ($1,'sensibles',privado.texto_consentimiento('sensibles'))`, [id]);
  await q(`insert into entradas (noche_id, user_id, estado, ingreso_en) values ($1,$2,'usada', now() - random() * interval '50 minutes')`, [noche, id]);
  await q(`insert into likes_movimientos (noche_id, user_id, tipo, cantidad) values ($1,$2,'ingreso',10)`, [noche, id]);
}
const yo = await crear({ phone: '56900000001', phone_confirm: true });
for (const n of ['Cami', 'Fran']) {
  await q(`insert into likes (noche_id, de, a) values ($1,$2,$3)`, [noche, P[n], yo]);
  await q(`insert into likes_movimientos (noche_id, user_id, tipo, cantidad) values ($1,$2,'gasto',-1)`, [noche, P[n]]);
}
await db.end();
console.log(`Listo.
Portal: admin@clubdemo.test, recepcion@…, barra@…, caja@…, seguridad@…, espejo@…, redes@…  clave: ${CLAVE}
App:    teléfono 9 0000 0001 (cuenta nueva con likes esperando), código 123456`);
