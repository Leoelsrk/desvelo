// Demo de administración: lo que usa el equipo del local, cada puesto en su equipo. La noche avanza sola: llega gente y entran pedidos.
import { clasificar } from '../../apps/portal/lib/redes';
import './reloj';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import estilos from 'virtual:estilos';
import { alCambiar, archivos, cambio, llamar, root } from './base';
import { huellas, sesiones } from './cliente';
import { $, arrancar, equipo, fallo, guardarFoto, uno, privado } from './comun';
import { foto, LOOKS } from './dibujo';
import { alDia, leyes } from './leyes';
import Portal from '../../apps/portal/componentes/Portal';
import { iso, mas, MODELOS } from '../../apps/portal/lib/plan';

const NOMBRES = 'Martina,Benjamín,Sofía,Vicente,Florencia,Matías,Josefa,Joaquín,Catalina,Tomás,Antonia,Lucas,Emilia,Agustín,Trinidad,Cristóbal,Amanda,Felipe,Constanza,Ignacio,Javiera,Sebastián,Valentina,Rodrigo,Daniela,Camilo,Paula,Gonzalo,Millaray,Andrés,Fernanda,Bastián,Isidora,Maximiliano,Renata,Diego,Laura,Esteban,Carla,Pablo'.split(',');
const nueva = (n: number, estado: 'usada' | 'vigente', noche: string) => root(`with u as (insert into auth.users (phone, phone_confirmed_at) select '569' || (10000000 + floor(random() * 89999999))::int, now() from generate_series(1, $1::int) i returning id), f as (select id, row_number() over () as i, random() as r from u),
  p as (insert into perfiles (user_id, nombre, nacimiento) select id, ($4::text[])[1 + floor(random() * ${NOMBRES.length})::int], (now() - interval '18 years 2 months' - random() * interval '14 years')::date from f returning user_id)
  insert into entradas (noche_id, user_id, estado, ingreso_en, creado) select $2, id, $3, case when $3 = 'usada' then now() - (0.03 + 0.97 * (0.5 * r + 0.5 * (random() + random()) / 2 + 0.12 * random()) / 1.12) * interval '132 minutes' end, now() - interval '1 day' * random() from f`, [n, noche, estado, NOMBRES]);

/** Una noche ya andando, para que los tableros tengan de qué hablar. */
async function llenar(noche: string) {
  nocheDeHoy = noche;
  await nueva(176, 'usada', noche); await nueva(34, 'vigente', noche);
  const { local } = await uno('select local_id as local from noches where id = $1', [noche]);
  await root(`insert into pagos (local_id, user_id, entrada_id, monto, proveedor, referencia, estado) select $1, user_id, id, 8000, 'simulado', 'demo', 'pagado' from entradas where noche_id = $2`, [local, noche]);
  await root(`insert into conteo_puerta (noche_id, delta, creado) select $1, 1, now() - random() * interval '125 minutes' from generate_series(1, 46)`, [noche]);
  await root(`do $$ declare e record; pd record; p uuid; t timestamptz; c int := 1000; k int; est uuid[];
    begin select array_agg(id) into est from estaciones where local_id = '${local}';
      for e in select x.user_id, x.ingreso_en, x.noche_id, n.local_id from entradas x join noches n on n.id = x.noche_id, generate_series(1, 3) g where x.estado = 'usada' and random() < 0.75 order by random() loop
        t := e.ingreso_en + interval '4 minutes' + random() * interval '80 minutes'; if t > now() - interval '9 minutes' or t < e.ingreso_en then continue; end if;
        select * into pd from productos where activo order by random() * (case when nombre like 'Schop%' then 0.4 when nombre like 'Mojito%' then 0.55 when nombre like 'Pisco%' then 0.6 else 1 end) limit 1;
        c := c + 1; k := 1 + (random() < 0.4)::int;
        insert into pedidos (codigo, local_id, noche_id, estacion_id, comprador, retira, estado, total, likes_dados, creado, pagado_en, listo_en, entregado_en) values (c, e.local_id, e.noche_id, est[1 + c % 2], e.user_id, e.user_id, 'entregado', pd.precio * k, 2, t, t, t + interval '100 seconds' + random() * interval '3 minutes', t + interval '5 minutes' + random() * interval '3 minutes') returning id into p;
        insert into pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio) values (p, pd.id, pd.nombre, pd.con_alcohol, k, pd.precio, pd.precio);
        insert into pagos (local_id, user_id, pedido_id, monto, proveedor, referencia, estado, creado) values (e.local_id, e.user_id, p, pd.precio * k, 'simulado', 'demo', 'pagado', t);
      end loop; update noches set ultimo_codigo = c where nombre = 'Viernes de lanzamiento'; end $$`);
  for (const [k, n] of [['INSTAVIERNES', 58], ['CATARRPP', 24], ['CUMPLEFRAN', 9]] as const) await root(`insert into codigo_usos (codigo_id, user_id, entrada_id, creado) select c.id, e.user_id, e.id, e.creado from codigos c, lateral (select * from entradas x where x.noche_id = $1 and not exists (select 1 from codigo_usos s where s.entrada_id = x.id) order by random() limit $3) e where c.codigo = $2`, [noche, k, n]);
  await root(`update entradas e set tipo = 'Cortesía' from codigo_usos s join codigos c on c.id = s.codigo_id where s.entrada_id = e.id and c.tipo = 'cortesia'`); await root(`delete from pagos p using entradas e where p.entrada_id = e.id and e.tipo = 'Cortesía'`);
  await root(`insert into codigo_usos (codigo_id, user_id) select c.id, x.user_id from codigos c, lateral (select user_id from entradas where noche_id = $1 order by random() limit 31) x where c.codigo in ('INSTAVIERNES', 'AGUA50') on conflict do nothing`, [noche]);
  const [ig] = await root(`insert into auth.users (email, clave) values ('ignacia@clubdemo.test', 'desvelo-demo-2026') returning id`); await root(`insert into equipo (local_id, user_id, nombre, rol, permisos, noches) select local_id, $1, 'Ignacia Soto', 'oficina', '{eventos,planificar,mesas,cortesias,numeros,equipo,recepcion}', array[id] from noches where nombre = 'Noche de cumbia' limit 1`, [ig.id]);
  const jefe = await equipo('admin'), prox = await uno(`select id from noches where nombre = 'Noche de cumbia'`), mesa = async (n: string) => (await uno('select id from mesas where nombre = $1', [n])).id;
  for (const [cual, m, p_nombre, p_personas, p_motivo, p_abono, p_medio, llego, p_nota] of [[noche, 'VIP 1', 'Carolina Soto', 10, 'Cumpleaños', 80000, 'transferencia', 1, 'Traen torta'], [noche, 'VIP 2', 'Ignacio Fuentes', 8, 'Empresa', 80000, 'tarjeta', 1, ''], [noche, 'Terraza 1', 'Daniela Pérez', 5, 'Salida con amistades', 30000, 'transferencia', 1, ''], [noche, 'Terraza 2', 'Matías Araya', 6, 'Cumpleaños', 0, null, 0, 'Llegan a las 00:30'], [noche, 'Alta 2', 'Valentina Rojas', 4, 'Salida con amistades', 0, null, 0, ''], [prox.id, 'VIP 1', 'Javiera Muñoz', 9, 'Celebración', 80000, 'transferencia', 0, ''], [prox.id, 'Terraza 3', 'Pablo Reyes', 6, 'Salida con amistades', 30000, 'transferencia', 0, '']] as any[]) {
    const r = await llamar(jefe, 'reservar_en_local', { p_noche: cual, p_mesa: await mesa(m), p_nombre, p_telefono: `5690000${1000 + Math.floor(Math.random() * 8999)}`, p_personas, p_motivo, p_nota, p_abono, p_medio }); if (llego) await llamar(jefe, 'marcar_reserva', { p_reserva: r, p_estado: 'llego' });
  }
  // Una reservada desde la app, por alguien que todavía no llega.
  const quien = await uno(`select user_id from entradas where noche_id = $1 and estado = 'vigente' order by creado desc limit 1`, [noche]), porApp = await llamar(quien.user_id, 'reservar_mesa', { p_noche: noche, p_mesa: await mesa('VIP 3'), p_personas: 7, p_motivo: 'Cumpleaños' }); await llamar(quien.user_id, 'pagar_simulado', { p_pago: porApp.pago_id });
  await root(`insert into likes_movimientos (noche_id, user_id, tipo, cantidad) select noche_id, user_id, 'espejo', 5 from entradas where estado = 'usada' and random() < 0.42 on conflict do nothing`);
  await root(`insert into likes (noche_id, de, a) select $1, x.user_id, y.user_id from entradas x, entradas y where x.user_id <> y.user_id and x.estado = 'usada' and y.estado = 'usada' and random() < 0.018 on conflict do nothing`, [noche]);
  await root(`insert into matches (noche_id, a, b, creado) select $1, x.user_id, y.user_id, now() - random() * interval '70 minutes' from entradas x, entradas y where x.user_id < y.user_id and x.estado = 'usada' and y.estado = 'usada' and random() < 0.0042 on conflict do nothing`, [noche]);
  await root(`insert into denuncias (local_id, noche_id, de, sobre, motivo, detalle, creado) select $1, $2, (select user_id from perfiles where nombre = 'Cami'), (select user_id from perfiles where nombre = 'Javi' limit 1), 'Mensajes insistentes o agresivos', 'Me escribió muchas veces seguidas.', now() - interval '11 minutes'`, [local, noche]);
  const guardia = await equipo('seguridad'); await root(`update equipo set nombre = 'Marcos Leiva' where user_id = $1`, [guardia]);
  await root(`insert into ayudas (local_id, noche_id, user_id, zona, motivo, estado, creado, visto_en, va, en_camino_en, llego_en, cerrada_en, atendida_por, resultado, nota) select $1, $2, (select user_id from entradas where noche_id = $2 and estado = 'usada' order by random() limit 1), z, m, 'atendida', now() - h * interval '1 minute', now() - h * interval '1 minute' + interval '6 seconds', $3, now() - h * interval '1 minute' + c * interval '1 second', now() - h * interval '1 minute' + l * interval '1 second', now() - h * interval '1 minute' + interval '9 minutes', $3, r, n
    from (values ('Pista central', 'No me siento bien', 74, 18, 85, 'Atención de salud', 'Mareo por calor. Agua y aire en la terraza.'), ('Barra 1', 'Alguien me molesta', 41, 24, 70, 'Se conversó y quedó bien', null)) v(z, m, h, c, l, r, n)`, [local, noche, guardia]);
  await root(`insert into ayudas (local_id, noche_id, user_id, zona, motivo, sobre, creado) select $1, $2, (select user_id from perfiles where nombre = 'Anto' limit 1), 'Terraza', 'Alguien me molesta', (select user_id from perfiles where nombre = 'Nico' limit 1), now() - interval '2 minutes'`, [local, noche]);
  const cam = await root(`select user_id, nombre from perfiles where nombre in ('Nico', 'Isi')`);
  for (const p of cam) { const ruta = `galeria/pendiente/${p.nombre}.jpg`; await guardarFoto(ruta, await foto(LOOKS[p.nombre], 2)); await root(`insert into fotos (user_id, tipo, ruta) values ($1, 'galeria', $2)`, [p.user_id, ruta]); }
  for (let i = 0; i < 6; i++) await pedido();
  await root(`update pedidos set pagado_en = now() - (12 - (codigo - (select min(codigo) from pedidos where estado = 'pagado'))) * interval '25 seconds' where estado = 'pagado'`);
  // Lo que se vendió en el local: ventanilla, otra ticketera, pedidos por pagar en la caja y uno sin app que retira en la barra.
  await root(`update pagos set proveedor = (array['webpay','webpay','google_pay','google_pay','apple_pay','onepay'])[1 + floor(random() * 6)::int] where proveedor = 'simulado'`);
  const cajera = await equipo('caja'); await root(`update equipo set nombre = 'Paula Vera' where user_id = $1`, [cajera]);
  for (const [k, m, entran] of [[2, 'efectivo', true], [4, 'tarjeta', true], [3, 'efectivo', false], [1, 'tarjeta', true], [2, 'transferencia', false]] as const) await llamar(cajera, 'ventanilla_vender', { p_local: local, p_noche: noche, p_cantidad: k, p_precio: 8000, p_medio: m, p_clave: crypto.randomUUID(), p_entran: entran });
  await root(`with v as (insert into ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio) values ($1, $2, 'externo', 'General', 12, 8000) returning id) insert into boletos (venta_id, noche_id, codigo, externo) select v.id, $2, 'EXT' || (1000000 + i), 'TK-' || (48210 + i) from v, generate_series(1, 12) i`, [local, noche]);
  for (let i = 0; i < 3; i++) await pedido(true);
  const agua = await uno(`select id from productos where nombre = 'Mojito'`); await llamar(cajera, 'venta_manual', { p_local: local, p_items: JSON.stringify([{ producto_id: agua.id, cantidad: 2 }]), p_medio: 'efectivo', p_clave: crypto.randomUUID(), p_a_barra: true });
  const barra = await equipo('barra'), cola = await root(`select id from pedidos where estado = 'pagado' order by codigo`); for (const i of [0, 0, 1, 1, 2]) await llamar(barra, 'barra_avanzar', { p_pedido: cola[i].id });
  // Lo que ya se vendió del próximo evento, dos anulaciones con su motivo y lo que cobra cada medio de pago.
  for (const [k, m] of [[4, 'tarjeta'], [6, 'transferencia'], [2, 'efectivo']] as const) await llamar(cajera, 'ventanilla_vender', { p_local: local, p_noche: prox.id, p_cantidad: k, p_precio: 7000, p_medio: m, p_clave: crypto.randomUUID(), p_entran: false });
  await root(`with v as (insert into ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio, creado) select $1, $2, 'externo', 'General', 1, 7000, now() - i * interval '3 hours' from generate_series(1, 64) i returning id, creado), g as (insert into pagos (local_id, venta_entrada_id, monto, proveedor, estado, creado) select $1, id, 7000, 'otro_sistema', 'pagado', creado from v) insert into boletos (venta_id, noche_id, codigo, externo) select id, $2, 'PRE' || row_number() over (), 'TK-' || (52000 + row_number() over ()) from v`, [local, prox.id]);
  const mala = await llamar(cajera, 'venta_manual', { p_local: local, p_items: JSON.stringify([{ producto_id: agua.id, cantidad: 1 }]), p_medio: 'tarjeta', p_clave: crypto.randomUUID(), p_a_barra: false }) as { pedido_id: string }; await llamar(cajera, 'anular_venta_manual', { p_pedido: mala.pedido_id, p_motivo: 'Pagó de otra forma' });
  await root(`update locales set cobros = '{"webpay":{"pct":2.4,"dias":2,"quien":"La empresa de pagos"},"tarjeta":{"pct":1.9,"dias":1,"quien":"La empresa de pagos"},"google_pay":{"pct":2.4,"dias":2},"apple_pay":{"pct":2.4,"dias":2},"onepay":{"pct":2,"dias":2}}' where id = $1`, [local]);
  await leyes(local); await planear(local, noche, prox.id); await operar(local, noche, prox.id); await alDia(local, 5); await correos(local, noche); await reservados(local); await instagram(local); await otros(local);
}
/** Mensajes, comentarios y publicaciones de un Instagram inventado. Las ventas de cada enlace salen de compras de la demo. */
async function instagram(local: string) {
  await root(`insert into insta_cuentas (local_id, ig_id, usuario, llave, vence, medido) values ($1, 'demo', 'clubdemo', '-', now() + interval '50 days', now() - interval '18 minutes')`, [local]);
  const jefe = await equipo('admin'), [hoy] = await root(`select id from noches where nombre = 'Viernes de lanzamiento' limit 1`), adentro = await root(`select e.id, e.user_id from entradas e where e.noche_id = $1 and e.estado = 'usada' and not exists (select 1 from codigo_usos u where u.entrada_id = e.id) order by e.creado`, [hoy.id]); let i = 0;
  for (const [ref, tipo, texto, horas, alcance, comp, guard, mide, trae] of [['p1', 'historia', 'Quedan 40 entradas para el viernes', 20, 2100, 18, 0, true, 9], ['p2', 'video', 'Así suena la pachanga en vivo', 74, 18400, 640, 212, true, 3], ['p3', 'publicacion', 'Viernes de lanzamiento. Trap, reguetón y pachanga hasta las 5', 146, 6300, 210, 96, true, 5], ['p4', 'publicacion', 'Las fotos del sábado', 290, 4100, 35, 12, false, 0]] as const) {
    const cod = mide ? await llamar(jefe, 'insta_anotar', { p_local: local, p_tipo: tipo, p_texto: texto.slice(0, 40), p_noche: hoy.id }) : null; await root(`delete from insta_publicaciones where codigo_id = (select id from codigos where codigo = $1)`, [cod]);
    await root(`insert into insta_publicaciones (local_id, ref, tipo, texto, creada, codigo_id, alcance, vistas, likes, comentarios, compartidas, guardadas, medida) values ($1, $2, $3, $4, now() - make_interval(hours => $5), (select id from codigos where codigo = $6), $7, $7::int * 2, $7::int / 14, $7::int / 160, $8, $9, now())`, [local, ref, tipo, texto, horas, cod, alcance, comp, guard]);
    for (let k = 0; k < trae && i < adentro.length; k++, i++) await root(`insert into codigo_usos (codigo_id, user_id, entrada_id) select id, $2, $3 from codigos where codigo = $1 on conflict do nothing`, [cod, adentro[i].user_id, adentro[i].id]);
  }
  const M: [string, string, 'mensaje' | 'comentario', number, string?, string?][] = [['fer.mdz', 'Un tipo no dejó tranquila a mi amiga en la pista el sábado y nadie nos ayudó', 'mensaje', 0.2], ['cumple.de.vale', 'Hola! somos 9 para un cumple el viernes, tienen mesa?', 'mensaje', 2.4], ['nacho_bm', 'hasta que hora puedo entrar?', 'mensaje', 19.5], ['dani.rios', 'cuánto cuesta la entrada?', 'comentario', 3, 'p3'], ['cata.pv', 'Una hora de fila para entrar el sábado, pésimo', 'comentario', 26, 'p4'], ['tomi.dj', 'la cagó la fiesta', 'comentario', 9, 'p4'], ['isi.fuentes', 'La mejor pachanga de Concepción 🔥', 'comentario', 50, 'p2'],
    ['m1', 'Muy larga la fila, 40 minutos', 'comentario', 170, 'p4', 'Tienes razón. Este viernes abrimos otra fila.'], ['m2', 'nunca mas espero dos horas de fila', 'comentario', 240, 'p4', 'Lamentamos la espera. Ya hay una segunda fila.'], ['m3', 'pésimo el trato del guardia de la entrada', 'mensaje', 200, '', 'Gracias por contarnos. Lo hablamos con el equipo de la puerta.'], ['m4', 'temazo el del final 🔥', 'comentario', 90, 'p2', '¡Gracias! Suena de nuevo este viernes.'], ['m5', 'increible la musica, vuelvo', 'comentario', 95, 'p2', '¡Te esperamos!'], ['m6', 'el mejor ambiente 💜', 'comentario', 300, 'p4', '¡Gracias!'], ['m7', 'muy caro el trago, me cobraron 9 lucas', 'mensaje', 260, '', 'Te leemos. Los precios están en la app antes de pedir.'], ['m8', 'excelente la barra y los precios de la preventa', 'comentario', 130, 'p3', '¡Gracias!'], ['m9', 'buenisima la dj', 'comentario', 118, 'p3', '¡Se lo contamos!'], ['m10', 'la fila avanzo rapido, gracias', 'comentario', 75, 'p3', '¡Qué bueno leer eso!']];
  for (const [de, texto, tipo, horas, pub, resp] of M) {
    const c = clasificar(texto), [m] = await root(`insert into insta_mensajes (local_id, refs, tipo, de_id, de, texto, publicacion_id, creado, ultimo, clase, tema, favor) values ($1, array[$2], $3, $2, $4, $5, (select id from insta_publicaciones where ref = $6 and local_id = $1), now() - make_interval(secs => $7), now() - make_interval(secs => $7), $8, $9, $10) returning id`, [local, de, tipo, resp ? '' : de, texto, pub || '', horas * 3600, c.clase, c.tema, c.favor]);
    if (resp) await root(`update insta_mensajes set estado = 'respondido', respuesta = $2, por = $3, resuelto_en = creado + interval '100 minutes', de = 'persona.' || substr(de_id, 2) where id = $1`, [m.id, resp, jefe]);
  }
}
/** Quienes piden acceso al evento privado y los miembros del local. Todos inventados. */
async function reservados(local: string) {
  const n = await privado(local), jefe = await equipo('admin'), gente = await root('select distinct on (p.nombre) p.user_id, p.nombre from perfiles p order by p.nombre'), dice = ['Voy con mi pareja. Nos contó Cata, que fue al anterior.', 'Es mi cumpleaños y quiero ir con antifaz.', '', 'Soy DJ, toco en la zona. Me encantaría ir.', 'Nos vimos el viernes en la barra.'];
  for (let i = 0; i < Math.min(5, gente.length); i++) { await llamar(gente[i].user_id, 'pedir_acceso', { p_noche: n, p_mensaje: dice[i] }); await root(`update solicitudes set creado = now() - make_interval(mins => $2) where user_id = $1`, [gente[i].user_id, 340 - i * 65]); }
  const s = await root('select id from solicitudes order by creado', []); await llamar(jefe, 'responder_acceso', { p_id: s[0].id, p_aprobar: true }); await llamar(jefe, 'responder_acceso', { p_id: s[1].id, p_aprobar: false });
  for (const [nombre, telefono, pct, vence, nota] of [['Antonia Vergara', '56900010001', 100, null, 'Cuota anual al día'], ['Bruno Salas', '56900010002', 50, 200, ''], ['Carla Mena', '56900010003', 50, 120, 'Trae siempre a su grupo'], ['Diego Fuentes', '56900010004', 0, null, ''], ['Elisa Pardo', '56900010005', 20, -12, 'Avisarle que venció']] as const) await root(`insert into socios (local_id, nombre, telefono, descuento_pct, vence, nota) values ($1, $2, $3, $4, current_date + $5::int, $6)`, [local, nombre, telefono, pct, vence, nota]);
}
/** Otro local de la misma dueña, abierto a la misma hora, y un evento especial por venir en otro lugar. */
async function otros(local: string) {
  const jefe = await equipo('admin'), crear = (tipo: string, nombre: string, direccion: string, aforo: number) => llamar(jefe, 'crear_local', { p_desde: local, p_datos: JSON.stringify({ tipo, nombre, direccion, aforo }), p_copiar: ['carta'] }) as Promise<string>;
  const t = await crear('local', 'Terraza Demo', 'Costanera, Concepción', 220), f = await crear('evento', 'Fiesta en la playa', 'Playa de Dichato', 900);
  const noches = async (l: string, nombre: string, dias: number, precio: number, k: number, cerrada: boolean) => { const { id } = await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada, cerrada_en) values ($1, $2, now() - interval '100 minutes' + $3 * interval '1 day', now() + interval '200 minutes' + $3 * interval '1 day', $4, case when $5 then now() + $3 * interval '1 day' end) returning id`, [l, nombre, dias, precio, cerrada]);
    if (k) await root(`with v as (insert into ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio, creado) select $1, $2, 'ventanilla', 'General', 2, $4, now() + least($5, 0) * interval '1 day' from generate_series(1, $3 / 2) returning id) insert into pagos (local_id, venta_entrada_id, monto, proveedor, estado, creado) select $1, id, 2 * $4::int, 'tarjeta', 'pagado', now() + least($5, 0) * interval '1 day' from v`, [l, id, k, precio, dias]); return id as string; };
  const hoy = await noches(t, 'Sunset electrónico', 0, 6000, 74, false); await root(`insert into conteo_puerta (noche_id, delta, creado) select $1, 1, now() - random() * interval '90 minutes' from generate_series(1, 87)`, [hoy]);
  for (const [d, k] of [[-7, 190], [-14, 164], [-21, 205], [-35, 148], [-42, 171], [-49, 122]]) await noches(t, 'Sunset', d, 6000, k, true);
  const carta = await root('select id from productos where local_id = $1 order by nombre', [t]); for (let i = 0; i < 26; i++) await llamar(jefe, 'venta_manual', { p_local: t, p_items: JSON.stringify([{ producto_id: carta[i * 5 % carta.length].id, cantidad: 2 + i % 4 }]), p_medio: i % 3 ? 'tarjeta' : 'efectivo', p_clave: crypto.randomUUID(), p_a_barra: false });
  await noches(f, 'Fiesta en la playa', 18, 15000, 0, false); await llamar(jefe, 'sumar_al_local', { p_equipo: (await uno('select id from equipo where local_id = $1 and user_id = $2', [local, await equipo('caja')])).id, p_local: t, p_rol: 'caja', p_permisos: [] }); await root('update insumos set stock = minimo * 3 where local_id = $1', [t]);
}
/** Un papel dibujado, que dice a la vista que es de ejemplo. */
function hoja(titulo: string, lineas: string[]) {
  const c = document.createElement('canvas'); c.width = 900; c.height = 1160; const x = c.getContext('2d')!; x.fillStyle = '#FBFAF6'; x.fillRect(0, 0, 900, 1160); x.fillStyle = '#2B2540'; x.font = '700 54px Inter, sans-serif'; x.fillText(titulo, 80, 170, 740); x.font = '400 32px Inter, sans-serif'; lineas.forEach((l, i) => x.fillText(l, 80, 270 + i * 58, 740));
  x.fillStyle = '#E4E0EC'; for (let i = 0; i < 9; i++) x.fillRect(80, 560 + i * 46, i % 3 === 2 ? 480 : 740, 14); x.save(); x.translate(450, 760); x.rotate(-0.42); x.fillStyle = 'rgba(217,74,56,.55)'; x.font = '800 132px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('EJEMPLO', 0, 0); x.restore();
  return new Promise<Blob>((si) => c.toBlob((b) => si(b!), 'image/jpeg', 0.85));
}
/** La gente que trabaja, los proveedores y los documentos con que se ordenan. Todos los nombres son inventados. */
async function operar(local: string, noche: string, prox: string) {
  const hoy = iso(new Date()), jefe = await equipo('admin'), t = (f: string, a: Record<string, unknown>) => llamar(jefe, f, Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v]))) as Promise<any>;
  const gente: Record<string, string> = {}, prov: Record<string, string> = {};
  for (const [nombre, cargo, trato, valor, rol] of [['Marcos Leiva', 'Guardia', 'contrato', 45000, 'seguridad'], ['Hernán Bravo', 'Guardia', 'honorarios', 45000], ['Rodrigo Salas', 'Guardia', 'empresa', 48000], ['Ignacia Torres', 'Bartender', 'contrato', 42000, 'barra'], ['Kevin Muñoz', 'Bartender', 'honorarios', 40000], ['Dafne Riquelme', 'Bartender', 'honorarios', 40000], ['Paula Vera', 'Caja', 'contrato', 38000, 'caja'], ['Tomás Aguayo', 'Limpieza', 'honorarios', 32000]] as [string, string, string, number, string?][])
    gente[nombre] = (await uno(`insert into personas (local_id, nombre, cargo, trato, valor, telefono, correo, equipo_id) values ($1, $2, $3, $4, $5, $6, $7, (select id from equipo where local_id = $1 and rol = $8 limit 1)) returning id`, [local, nombre, cargo, trato, valor, `5690000${1200 + Object.keys(gente).length}`, `${nombre.split(' ')[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}@ejemplo.test`, rol ?? ''])).id;
  const turnos = async (n: string, cargo: string, k: number, quienes: string[], valor: number, estados: string[]) => { const ids: string[] = await t('pedir_turnos', { p_noche: n, p_cargo: cargo, p_cantidad: k, p_entra: '21:30', p_sale: '05:00', p_valor: valor, p_personas: quienes.map((q) => gente[q]) }); for (const [i, e] of estados.entries()) await root('update turnos set estado = $2 where id = $1', [ids[i], e]); return ids; };
  const g = await turnos(noche, 'Guardia', 3, ['Marcos Leiva', 'Hernán Bravo', 'Rodrigo Salas'], 45000, ['llego', 'llego', 'llego']), b = await turnos(noche, 'Bartender', 2, ['Ignacia Torres', 'Kevin Muñoz'], 40000, ['llego', 'falto']); await turnos(noche, 'Caja', 1, ['Paula Vera'], 38000, ['llego']);
  for (const id of [g[0], b[0]]) await t('anotar_pago', { p_tipo: 'turno', p_id: id, p_monto: 20000, p_medio: 'efectivo', p_clave: crypto.randomUUID(), p_nota: 'Adelanto' });
  await turnos(prox, 'Guardia', 4, ['Marcos Leiva', 'Hernán Bravo'], 45000, ['confirmado', 'avisado']); await turnos(prox, 'Bartender', 3, ['Ignacia Torres', 'Dafne Riquelme'], 40000, ['confirmado', 'no_puede']);
  for (const [nombre, rubro, contacto, dias] of [['Distribuidora del Sur', 'Licores y cervezas', 'Claudia Mella', 30], ['Hielos Bío Bío', 'Hielo y agua', 'Raúl Cid', 0], ['Frutas La Vega', 'Fruta y pulpas', 'Nelson Peña', 7]] as [string, string, string, number][])
    prov[nombre] = (await uno(`insert into proveedores (local_id, nombre, rubro, contacto, dias_pago, correo, telefono) values ($1, $2, $3, $4, $5, $6, $7) returning id`, [local, nombre, rubro, contacto, dias, `pedidos@${rubro.split(' ')[0].toLowerCase()}.test`, `5690000${2200 + dias}`])).id;
  const ins = Object.fromEntries((await root('select id, nombre from insumos where local_id = $1', [local])).map((x) => [x.nombre, x.id])), pedido = (p: string, para: string | null, total: number, items: [string, number, string, number][], n: string | null = null) => t('guardar_compra', { p_local: local, p_datos: { proveedor_id: prov[p], para, total, noche_id: n, items: items.map(([nombre, cantidad, medida, rinde]) => ({ insumo_id: ins[nombre] ?? null, nombre, cantidad, medida, rinde })) } }) as Promise<string>;
  const c1 = await pedido('Distribuidora del Sur', mas(hoy, -9), 486000, [['Pisco 35°', 18, 'botella de 750 ml', 750], ['Ron', 10, 'botella de 750 ml', 750]]); await t('recibir_compra', { p_compra: c1 }); await root(`update compras set recibida_en = now() - interval '9 days', enviada_en = now() - interval '12 days', vence = $2 where id = $1`, [c1, mas(hoy, 4)]);
  const c2 = await pedido('Frutas La Vega', mas(hoy, -1), 64000, [['Limón', 8, 'kilo', 1000]]); await t('marcar_compra', { p_compra: c2, p_estado: 'enviada' }); await pedido('Hielos Bío Bío', mas(hoy, 7), 96000, [['Hielo en bolsa', 40, 'bolsa', 1]], prox);
  const doc = (nombre: string, tipo: string, estado: string, vence: string | null, x: Record<string, unknown> = {}) => root(`insert into papeles (local_id, nombre, tipo, estado, vence, monto, retencion, folio, persona_id, proveedor_id, artista_id, noche_id, pagado, avisar_dias) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 15)`, [local, nombre, tipo, estado, vence, x.monto ?? 0, x.retencion ?? 0, x.folio ?? '', x.persona ?? null, x.proveedor ?? null, x.artista ?? null, x.noche ?? null, x.pagado ?? null]);
  const art = Object.fromEntries((await root('select id, nombre from artistas where local_id = $1', [local])).map((x) => [x.nombre, x.id]));
  await doc('Contrato de Marcos Leiva', 'contrato', 'listo', mas(hoy, 140), { persona: gente['Marcos Leiva'] }); await doc('Contrato de Ignacia Torres', 'contrato', 'listo', mas(hoy, 11), { persona: gente['Ignacia Torres'] }); await doc('Contrato de Paula Vera', 'contrato', 'tramite', null, { persona: gente['Paula Vera'] });
  await doc('Liquidación de noviembre', 'liquidacion', 'listo', mas(hoy, -20), { persona: gente['Marcos Leiva'], monto: 540000, pagado: mas(hoy, -21) }); await doc('Boleta de noviembre', 'boleta', 'listo', mas(hoy, -2), { persona: gente['Kevin Muñoz'], monto: 160000, retencion: 24400, folio: '41' }); await doc('Contrato de DJ Marea', 'contrato', 'listo', null, { artista: art['DJ Marea'], noche });
}
/** Lo que llegó al correo del local: dos calzan y se registran solas, y el resto espera con su motivo. */
async function correos(local: string, noche: string) {
  const hoy = iso(new Date()), dj = await uno(`select a.nombre, a.correo, s.monto from presentaciones s join artistas a on a.id = s.artista_id where s.noche_id = $1 and s.estado = 'confirmado' and coalesce(a.pais, 'CL') = 'CL' order by s.monto desc limit 1`, [noche]);
  if (dj) await root(`update artistas set correo = 'hola@djdelanoche.test' where local_id = $1 and nombre = $2`, [local, dj.nombre]);
  const pct = Number((await uno(`select privado.tasas_de($1) as t`, [local])).t.find((x: { sobre: string }) => x.sobre === 'honorarios')?.pct ?? 0), llega = async (min: number, x: Record<string, unknown>, renglones: string[]) => {
    const ruta = `${local}/${crypto.randomUUID()}.jpg`; archivos.set(ruta, URL.createObjectURL(await hoja(`${x.tipo === 'boleta' ? 'Boleta de honorarios' : 'Factura'} ${x.folio ?? ''}`, renglones))); await root(`insert into storage.objects (bucket_id, name) values ('papeles', $1)`, [ruta]);
    const r = await uno(`select recibir_documento($1, $2) as r`, [local, { verificado: true, lectura: 'ia', moneda: 'CLP', fecha: mas(hoy, -1), huella: ruta.slice(-40), archivo: ruta, nombre_archivo: 'documento.jpg', ...x }]); await root(`update recibidos set creado = now() - make_interval(mins => $2) where id = $1`, [r.r.id, min]); };
  await llega(190, { tipo: 'factura', folio: '20418', emisor: 'Distribuidora del Sur SpA', de: 'pedidos@licores.test', monto: 486000, vence: mas(hoy, 20), detalle: 'Pisco y ron', lectura: 'xml' }, ['Distribuidora del Sur SpA', '18 pisco, 10 ron', 'Total $486.000']);
  if (dj) await llega(140, { tipo: 'boleta', folio: '87', emisor: dj.nombre, de: 'hola@djdelanoche.test', monto: dj.monto, retencion: Math.round((dj.monto * pct) / 100), detalle: 'Presentación en vivo' }, [dj.nombre, 'Presentación en vivo', `Total $${Number(dj.monto).toLocaleString('es-CL')}`]);
  await llega(95, { tipo: 'factura', folio: '3391', emisor: 'Frutas La Vega', de: 'pedidos@frutas.test', monto: 78000, vence: mas(hoy, 6), detalle: 'Limón de pica, 8 kilos' }, ['Frutas La Vega', '8 kilos de limón', 'Total $78.000']);
  await llega(60, { tipo: 'factura', folio: '20431', emisor: 'Distribuidora del Sur', de: 'cobranza@distribuidora-sur.test', monto: 1250000, vence: hoy, verificado: false, cambia_banco: true, detalle: 'Pago urgente, nuestra cuenta de banco cambió' }, ['Distribuidora del Sur', 'Pago urgente', 'Nueva cuenta de banco', 'Total $1.250.000']);
  await llega(18, { tipo: 'factura', folio: '905', emisor: 'Sonido Austral Ltda', de: 'ventas@sonidoaustral.test', monto: 210000, vence: mas(hoy, 25), detalle: 'Arriendo de dos parlantes' }, ['Sonido Austral Ltda', 'Arriendo de dos parlantes', 'Total $210.000']);
}
/** Papeles del local y el plan de dos eventos: el de hoy, para comparar con lo que pasó, y el próximo, a medio armar. */
async function planear(local: string, noche: string, prox: string) {
  const hoy = iso(new Date()), jefe = await equipo('admin');
  for (const [nombre, estado, vence, a_cargo, detalle, con] of [
    ['Resolución sanitaria', 'listo', mas(hoy, 220), 'Paula Vera', 'El original está en la oficina', 1], ['Patente de alcoholes', 'listo', mas(hoy, 5), 'Paula Vera', 'Se paga cada semestre en el municipio', 1], ['Extintores', 'listo', mas(hoy, 96), 'Marcos Leiva', 'Son 5, foto con la fecha de carga', 1],
    ['Plan de evacuación', 'listo', null, '', 'Con el aforo y las salidas', 1], ['Seguro del local', 'tramite', null, 'Paula Vera', 'Esperando la póliza nueva', 0], ['Certificado eléctrico', 'falta', null, '', '', 0]] as const) {
    const ruta = con ? `${local}/${crypto.randomUUID()}.jpg` : null; if (ruta) { archivos.set(ruta, URL.createObjectURL(await hoja(nombre, ['Club Demo', vence ? `Vence el ${vence.split('-').reverse().join('-')}` : 'Sin vencimiento']))); await root(`insert into storage.objects (bucket_id, name) values ('papeles', $1)`, [ruta]); }
    await root('insert into papeles (local_id, nombre, estado, vence, a_cargo, detalle, archivo) values ($1, $2, $3, $4, $5, $6, $7)', [local, nombre, estado, vence, a_cargo, detalle, ruta]); }
  const costos: Record<string, [number, string]> = { 'Derechos de música': [90000, 'Paula Vera'], 'Confirmar artistas y horarios': [900000, 'Camila Rojas'], Guardias: [45000, 'Marcos Leiva'], Barra: [40000, 'Paula Vera'], 'Caja y puerta': [38000, 'Paula Vera'], 'Alcohol y bebidas': [780000, ''], 'Hielo y vasos': [85000, ''], 'Limpieza después del cierre': [70000, 'Paula Vera'], 'Avisos pagados': [120000, 'Camila Rojas'], 'Afiche e historias': [0, 'Camila Rojas'], 'Revisar los papeles del local': [0, 'Paula Vera'], 'Abrir la venta': [0, 'Camila Rojas'] };
  for (const [id, personas, precio, gasto, mesas, dias] of [[noche, 260, 8000, 9000, 260000, 0], [prox, 320, 6000, 9000, 220000, 7]] as const) { const dia = mas(hoy, dias), m = MODELOS.club;
    await llamar(jefe, 'crear_plan', { p_noche: id, p_tipo: 'club', p_plata: JSON.stringify({ personas, precio, gasto, mesas, auspicio: 150000 }), p_horas: JSON.stringify(m.horas.map(([hora, que], i) => ({ hora, que, a_cargo: ['Camila Rojas', 'Paula Vera', '', 'Marcos Leiva', '', 'Marcos Leiva', 'Paula Vera'][i] }))),
      p_tarjetas: JSON.stringify(m.tarjetas.map(([zona, titulo, detalle, antes, cantidad]) => ({ zona, titulo, detalle, para: mas(dia, -(dias && antes > 7 && zona === 'permisos' ? 8 : antes)), cantidad: zona === 'personal' ? Math.max(2, Math.round((cantidad ?? 1) * 0.7)) : 1, costo: costos[titulo]?.[0] ?? 0, a_cargo: costos[titulo]?.[1] ?? '' }))) });
    if (!dias) { await root('update plan_tarjetas set estado = 2 where noche_id = $1', [id]); await root(`update plan_horas set hecho = true where noche_id = $1 and hora between '20:00' and '23:00'`, [id]); }
    else await root(`update plan_tarjetas set estado = case when titulo in ('Confirmar artistas y horarios','Afiche e historias','Avisos pagados','Abrir la venta') then 2 when titulo in ('Guardias','Barra') then 1 else 0 end where noche_id = $1`, [id]); }
}
let nocheDeHoy = '';
async function pedido(enCaja = false) {
  const e = await uno(`select user_id from entradas where noche_id = $1 and estado = 'usada' and not alcohol_bloqueado order by random() limit 1`, [nocheDeHoy]), pd = await root(`select id from productos where local_id = (select local_id from noches where id = $1) and activo and not pausado order by random() limit 1 + (random() < 0.4)::int`, [nocheDeHoy]);
  const r = await llamar(e.user_id, 'crear_pedido', { p_items: JSON.stringify(pd.map((x) => ({ producto_id: x.id, cantidad: Math.random() < 0.35 ? 2 : 1 }))) }), { id } = await uno(`select id from pagos where pedido_id = $1`, [r.pedido_id ?? r.pedido ?? r.id]);
  if (enCaja) await llamar(e.user_id, 'pagar_en_caja', { p_pago: id }); else await llamar(e.user_id, 'pagar_simulado', { p_pago: id, p_medio: medio() });
}
const medio = () => { const r = Math.random(); return r < 0.34 ? 'webpay' : r < 0.6 ? 'google_pay' : r < 0.82 ? 'apple_pay' : 'onepay'; };

let puesto = 'admin', vuelta = 0;
/** Cada pocos segundos pasa algo, con las mismas funciones que usarían la puerta, la barra y cada teléfono. Nadie toca el puesto que se está mirando. */
async function vida(noche: string) {
  if (document.hidden) return; vuelta++;
  if (puesto !== 'seguridad') await root(`insert into turnos_seguridad (local_id, user_id, zona) select local_id, user_id, 'Pista central' from equipo where user_id = $1 on conflict (local_id, user_id) do update set visto = now()`, [await equipo('seguridad')]);
  const enBarra = puesto === 'barra' || location.hash === '#barra', enPuerta = puesto === 'recepcion' || location.hash === '#puerta';
  const n = await uno(`select count(*) filter (where estado = 'pagado')::int as nuevos, count(*) filter (where estado in ('pagado','preparando','listo'))::int as todos from pedidos where noche_id = $1`, [noche]);
  if (n.nuevos < 4 && n.todos < 9 && vuelta % 2) await pedido();
  const enCaja = puesto === 'caja' || ['#cobrar', '#ventanilla'].includes(location.hash), deben = await root(`select id from pedidos where noche_id = $1 and en_caja and estado = 'pendiente_pago' order by creado`, [noche]);
  if (deben.length < 3 && vuelta % 4 === 1) await pedido(true); if (!enCaja && deben.length > 2 && vuelta % 5 === 0) await llamar(await equipo('caja'), 'cobrar_pedido', { p_pedido: deben[0].id, p_medio: vuelta % 2 ? 'efectivo' : 'tarjeta' });
  if (!enBarra) { const b = await equipo('barra'), p = await uno(`select id, estado, retira, canal from pedidos where estado in ('pagado','preparando','listo') and coalesce(listo_en, pagado_en) < now() - interval '20 seconds' order by pagado_en limit 1`);
    if (p?.estado === 'listo' && !p.retira) await llamar(b, 'barra_entregar_vale', { p_pedido: p.id }); else if (p?.estado === 'listo') await llamar(b, 'barra_entregar', { p_qr: await llamar(p.retira, 'qr_retiro', { p_pedido: p.id }) }); else if (p) await llamar(b, 'barra_avanzar', { p_pedido: p.id }); }
  if (!enPuerta && vuelta % 2 === 0) { const r = await equipo('recepcion'); if (vuelta % 6 === 0) await llamar(r, 'puerta_sin_app', { p_local: (await uno('select local_id from noches where id = $1', [noche])).local_id });
    else { const e = await uno(`select id, user_id from entradas where noche_id = $1 and estado = 'vigente' order by creado limit 1`, [noche]); if (e) { await llamar(r, 'puerta_escanear', { p_qr: (await llamar(e.user_id, 'qr_entrada', { p_entrada: e.id })).qr }); await llamar(r, 'puerta_confirmar', { p_entrada: e.id }); } } }
  if ((await uno(`select count(*)::int as n from entradas where noche_id = $1 and estado = 'vigente'`, [noche])).n < 14) await nueva(12, 'vigente', noche);
}

type Equipo = 'computador' | 'tablet' | 'telefono';
const PUESTOS: [string, string, string, Equipo[]][] = [
  ['admin', 'Administración', 'Jefatura ve toda la noche y configura el local.', ['computador', 'tablet', 'telefono']],
  ['recepcion', 'Puerta', 'Recepción escanea entradas y revisa la cédula.', ['tablet', 'telefono']],
  ['seguridad', 'Seguridad', 'Cada guardia recibe los avisos de ayuda en su teléfono, con sonido, y avisa que va.', ['telefono', 'tablet']],
  ['caja', 'Caja', 'Vende entradas en ventanilla y cobra los pedidos que se pagan en el local.', ['tablet', 'computador', 'telefono']],
  ['barra', 'Barra', 'Recibe pedidos pagados y los entrega con el código.', ['tablet']],
  ['evento', 'Un evento', 'Está a cargo de un solo evento: lo arma, lo vende y suma a su gente. No ve los demás.', ['computador', 'telefono']],
  ['oficina', 'Redes', 'Una persona con permisos a medida: eventos, cortesías e Instagram.', ['computador', 'telefono']],
];
const MEDIDAS: Record<Equipo, [number, number]> = { computador: [1360, 850], tablet: [1112, 800], telefono: [390, 800] }, NOMBRE = { computador: 'Computador', tablet: 'Tablet', telefono: 'Teléfono' };

const CORREOS: Record<string, string> = { admin: 'admin', recepcion: 'recepcion', barra: 'barra', caja: 'caja', seguridad: 'seguridad', oficina: 'redes', evento: 'ignacia' };
let mostrar: (p: string) => void = () => {};
/** Cada puesto pide su propio ingreso la primera vez que se abre. */
function Pantalla({ ids }: { ids: Record<string, string> }) {
  const [p, setP] = useState('admin'); mostrar = setP; const x = PUESTOS.find((y) => y[0] === p)!;
  useEffect(() => { sesiones.portal.entrar(abiertos.has(p) ? ids[p] : null); }, [p, ids]);
  useEffect(() => alCambiar(() => { if (sesiones.portal.uid === ids[p]) abiertos.add(p); else if (!sesiones.portal.uid) abiertos.delete(p); }), [p, ids]);
  return <Portal key={p} puesto={p === 'recepcion' || p === 'barra' || p === 'caja' || p === 'seguridad' ? p : undefined} ejemplo={EJEMPLOS[p] ??= { titulo: x[1], correo: `${CORREOS[p]}@clubdemo.test`, clave: 'desvelo-demo-2026' }} />;
}
const abiertos = new Set<string>(), EJEMPLOS: Record<string, { titulo: string; correo: string; clave: string }> = {};

function Mando() {
  const [p, setP] = useState('admin'), [q, setQ] = useState<Equipo>('computador'), actual = PUESTOS.find((x) => x[0] === p)!;
  useEffect(() => { puesto = p; location.hash = ''; mostrar(p); document.body.dataset.puesto = p; }, [p]);
  useEffect(() => {
    const m = $('marco'), f = () => { // en un teléfono o tablet de verdad no se dibuja otro equipo encima: se usa la pantalla completa
      const real = innerWidth < 1000, alto = innerHeight - $('mando').offsetHeight - (real ? 0 : 58), ancho = innerWidth - 56; m.dataset.equipo = real ? 'real' : q;
      if (real) { m.style.cssText = `--ancho:${innerWidth}px;--alto:${alto}px;--escala:1`; return; }
      let [w, h] = MEDIDAS[q]; if (q === 'computador' && ancho > w) { w = Math.min(ancho, 1680); h = Math.max(h, alto); }
      const e = Math.min(1, ancho / w, alto / h); m.style.cssText = `--ancho:${w}px;--alto:${h}px;--escala:${e}`;
    };
    f(); addEventListener('resize', f); const o = new ResizeObserver(f); o.observe($('mando')); return () => { removeEventListener('resize', f); o.disconnect(); };
  }, [q]);
  return <><div className="puestos" role="group" aria-label="Quién lo usa">{PUESTOS.map(([k, t, , eq]) => <button key={k} aria-pressed={p === k} onClick={() => { setP(k); if (!eq.includes(q)) setQ(eq[0]); }}>{t}</button>)}</div>
    <p className="quees">{actual[2]}</p>
    <div className="equipos" role="group" aria-label="En qué equipo">{actual[3].map((x) => <button key={x} aria-pressed={q === x} onClick={() => setQ(x)}>{NOMBRE[x]}</button>)}</div></>;
}

arrancar().then(async (noche) => {
  $('avance').textContent = 'Llenando la noche de gente'; await llenar(noche);
  const ids = Object.fromEntries(await Promise.all(PUESTOS.map(async ([k]) => [k, k === 'evento' ? (await uno('select user_id from equipo where noches is not null limit 1')).user_id : await equipo(k)])));
  for (const [k, u] of Object.entries(ids)) if (k !== 'oficina') { huellas.set(u, [{ id: crypto.randomUUID(), friendly_name: 'Teléfono de ejemplo', created_at: new Date(Date.now() - 6 * 864e5).toISOString() }]); await root(`update auth.users set last_sign_in_at = now() - interval '40 minutes' where id = $1`, [u]); }
  const s = $('local').attachShadow({ mode: 'open' }); s.innerHTML = '<style></style><div class="cuerpo"></div>'; s.querySelector('style')!.textContent = estilos + ':host{container-type:inline-size;contain:layout paint}.cuerpo{height:var(--alto);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#7A69A6 #1B1429}';
  createRoot(s.querySelector('.cuerpo')!).render(<Pantalla ids={ids} />); createRoot($('mando')).render(<Mando />);
  let ocupado = false; setInterval(async () => { if (ocupado) return; ocupado = true; await vida(noche).catch(() => {}); ocupado = false; }, 4000); setInterval(cambio, 60000);
  document.body.dataset.listo = 'si';
}).catch(fallo);
