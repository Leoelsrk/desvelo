// Demo de la app: solo lo que ve cada persona en su teléfono. El local (puerta, barra y espejo) responde solo o con un botón de ayuda.
import './reloj';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { alCambiar, cambio, llamar, root } from './base';
import { sesiones } from './cliente';
import { $, arrancar, equipo, fallo, guardarFoto, uno, privado } from './comun';
import { foto, LOOKS } from './dibujo';
import { registrar, router } from './sustitutos/rutas';
import Movil from '../../apps/movil/src/app/_layout';
import Pestanas from '../../apps/movil/src/app/(tabs)/_layout';
import Entrada from '../../apps/movil/src/app/(tabs)/index';
import Explorar from '../../apps/movil/src/app/(tabs)/explorar';
import Chats from '../../apps/movil/src/app/(tabs)/chats';
import Barra from '../../apps/movil/src/app/(tabs)/barra';
import Pedidos from '../../apps/movil/src/app/(tabs)/pedidos';
import Perfil from '../../apps/movil/src/app/(tabs)/perfil';
import Ingresar from '../../apps/movil/src/app/ingresar';
import CrearPerfil from '../../apps/movil/src/app/crear-perfil';
import Privacidad from '../../apps/movil/src/app/privacidad';
import Ayuda from '../../apps/movil/src/app/ayuda';
import EspejoApp from '../../apps/movil/src/app/espejo';
import Match from '../../apps/movil/src/app/match/[id]';
import Chat from '../../apps/movil/src/app/chat/[id]';
import Llegada from '../../apps/movil/src/app/l/[codigo]';
import LlegadaCodigo from '../../apps/movil/src/app/c/[codigo]';
import ReservarMesa from '../../apps/movil/src/app/mesa/[id]';

registrar({ '(tabs)': Pestanas, index: Entrada, explorar: Explorar, chats: Chats, barra: Barra, pedidos: Pedidos, perfil: Perfil, ingresar: Ingresar, 'crear-perfil': CrearPerfil, privacidad: Privacidad, ayuda: Ayuda, espejo: EspejoApp, 'match/[id]': Match, 'chat/[id]': Chat, 'l/[codigo]': Llegada, 'c/[codigo]': LlegadaCodigo, 'mesa/[id]': ReservarMesa });
const yo = () => sesiones.movil.uid;

async function ejemplo() {
  const { id } = await uno(`insert into auth.users (phone, phone_confirmed_at) values ('569' || (10000000 + floor(random() * 80000000))::int, now()) returning id`);
  await root(`insert into perfiles (user_id, nombre, nacimiento, busco, disponibilidad, invitar, vengo, intereses, musica, frase, trabajo, ciudad, instagram) values ($1,'Benja','1998-04-12','Conocer a alguien','Disponible',array['Bailar','Un trago','Conversar'],'En grupo',array['Viajes','Música en vivo','Fútbol'],array['Electrónica','Pachanga','Trap'],'Bailo mal, pero con ganas.','Arquitectura','Concepción','benja.demo')`, [id]);
  await root(`with g as (insert into likes (noche_id, de, a) select n.id, p.user_id, $1 from noches n, perfiles p where n.nombre = 'Viernes de lanzamiento' and p.nombre in ('Cami','Fran','Isi') returning noche_id, de) insert into likes_movimientos (noche_id, user_id, tipo, cantidad) select noche_id, de, 'gasto', -1 from g`, [id]);
  sesiones.movil.entrar(id); router.replace('/');
}
const qrEntrada = async () => { const e = await uno(`select id from entradas where user_id = $1 and estado <> 'pendiente_pago' and noche_id in (select id from noches where abre <= now()) order by creado limit 1`, [yo()]); return (await llamar(yo(), 'qr_entrada', { p_entrada: e.id })).qr as string; };
async function entrarAlLocal() { const r = await equipo('recepcion'), e = await llamar(r, 'puerta_escanear', { p_qr: await qrEntrada() }); await llamar(r, 'puerta_confirmar', { p_entrada: e.entrada_id }); router.navigate('/'); }
async function espejo() {
  router.navigate('/espejo'); await new Promise((si) => setTimeout(si, 900));
  const t = await equipo('totem'), s = await llamar(t, 'espejo_iniciar', { p_qr: await qrEntrada() }), ruta = `${s.carpeta}/foto.jpg`;
  await guardarFoto(ruta, await foto(LOOKS.yo)); await llamar(t, 'espejo_publicar', { p_sesion: s.sesion, p_ruta: ruta, p_visibilidad: 'todos', p_acepto: true });
}
async function retirar(id: string) { const qr = await llamar(yo(), 'qr_retiro', { p_pedido: id }); await llamar(await equipo('barra'), 'barra_entregar', { p_qr: qr }); }

const discreta = async () => { await root(`update noches set discreta = true where abre <= now() and cerrada_en is null`); await root(`update entradas e set muestra = case when p.nombre in ('Cami','Nico','Anto') then 'fotos' else 'perfil' end from perfiles p where p.user_id = e.user_id and e.estado = 'usada' and p.user_id <> $1`, [yo()]); router.navigate('/'); }; Object.assign(window, { discreta });

type Paso = { t: string; d: string; b?: string; f?: () => Promise<unknown> | void };
async function ahora(): Promise<Paso> {
  const u = yo(); if (!u) return { t: 'Empieza por aquí', d: 'Regístrate con cualquier número de 9 cifras y el código 123456, o usa un perfil listo.', b: 'Usar perfil de ejemplo', f: ejemplo };
  const r = await uno(`select exists (select 1 from perfiles where user_id = $1) as perfil, (select max(estado) filter (where estado <> 'pendiente_pago') from entradas where user_id = $1 and noche_id in (select id from noches where abre <= now())) as entrada, (select count(*)::int from matches where $1 in (a, b)) as m,
    exists (select 1 from fotos where user_id = $1 and tipo = 'espejo' and retirada_en is null) as espejo, (select id from pedidos where retira = $1 and estado = 'listo' order by creado limit 1) as listo, (select id from pedidos where comprador = $1 and en_caja and estado = 'pendiente_pago' order by creado limit 1) as debe,
    exists (select 1 from pedidos where retira = $1 and estado in ('pagado','preparando')) as curso, exists (select 1 from pedidos where retira = $1 and estado = 'entregado') as retiro`, [u]);
  if (!r.perfil) return { t: 'Crea tu perfil', d: 'Un nombre y una fecha de nacimiento, por ejemplo 15 03 1995.' };
  if (!r.entrada) return { t: 'Compra tu entrada', d: 'El pago es de mentira, no pide tarjeta. Prueba “Tengo un código” con AMIGOS20, o con PAPEL2026X si compraste en la ventanilla.' };
  if (r.entrada !== 'usada') return { t: 'Estás en la fila', d: 'En el local, recepción escanea este código y revisa tu cédula.', b: 'Que me escaneen', f: entrarAlLocal };
  if (r.listo) return { t: 'Tu pedido está listo', d: 'En la barra leen tu código y te lo entregan.', b: 'Retirar pedido', f: () => { router.navigate('/pedidos'); return retirar(r.listo); } };
  if (r.debe) return { t: 'Paga en la caja', d: 'En el local dices tu número y pagas como siempre. Recién ahí tu pedido entra a la barra.', b: 'Pagar en la caja', f: async () => llamar(await equipo('caja'), 'cobrar_pedido', { p_pedido: r.debe, p_medio: 'efectivo' }) };
  if (r.curso) return { t: 'La barra prepara tu pedido', d: 'Toma unos segundos en la demo. Te avisa cuando está listo.' };
  const oculta = !!(await uno(`select discreta from noches where abre <= now() order by abre desc limit 1`)).discreta;
  if (!r.espejo && !oculta) return { t: 'Ya estás adentro', d: 'El espejo mágico te saca la foto de esta noche. Con ella se activa el match y, si quieres, la compartes.', b: 'Tomarme la foto', f: espejo };
  if (oculta && !r.m) return { t: 'Esta noche es discreta', d: 'Sin espejo, y nadie aparece hasta que lo elige. Elige cómo quieres aparecer y mira quién más está.', b: 'Abrir Explorar', f: () => router.navigate('/explorar') };
  if (!r.m) return { t: 'Haz un match', d: 'Dale like a Cami, Fran o Isi: ya les gustaste.', b: 'Abrir Explorar', f: () => router.navigate('/explorar') };
  if (!r.retiro) return { t: 'Pide algo en la barra', d: 'O abre un match e invítale algo.', b: 'Abrir la barra', f: () => router.navigate('/barra') };
  if (!oculta) return { t: 'Recorriste lo principal', d: 'Sigue por tu cuenta, o mira cómo cambia todo en una noche discreta.', b: 'Ver una noche discreta', f: discreta };
  return { t: 'Esta noche ahora es discreta', d: 'Sin espejo, y nadie aparece hasta que lo elige. Prueba las tres opciones y mira Explorar.' };
}

// Las otras personas y la barra no existen: responden solas para que nada quede esperando.
const RESPUESTAS = ['¡Hola! Estoy cerca de la pista. ¿Bailas?', 'Jaja, dale. ¿Vienes seguido?', 'Me encanta este tema. Te espero en la barra.', '¡Ya, nos vemos ahí!'];
const vistos = new Set<string>(), luego = (k: string, ms: number, f: () => Promise<unknown>) => { if (vistos.has(k)) return; vistos.add(k); setTimeout(() => f().catch(() => vistos.delete(k)), ms); };
async function respuestas() {
  const u = yo(); if (!u) return;
  for (const m of await root(`select distinct on (m.id) m.id, x.id as msj, x.de, x.tipo, m.terminado_por, case when m.a = $1 then m.b else m.a end as otra, (select count(*) from mensajes y where y.match_id = m.id and y.de <> $1)::int as van from matches m join mensajes x on x.match_id = m.id where $1 in (m.a, m.b) order by m.id, x.id desc`, [u]))
    if (m.terminado_por) continue; else if (m.tipo === 'baile') { if (m.de === u) luego(`b${m.msj}`, 3200, () => llamar(m.otra, 'bailar', { p_match: m.id, p_respuesta: true })); } else if (m.de === u && m.van < RESPUESTAS.length) luego(`m${m.msj}`, 2400, () => llamar(m.otra, 'enviar_mensaje', { p_match: m.id, p_texto: RESPUESTAS[m.van] }));
  // El local aprueba la solicitud al evento privado.
  for (const s of await root(`select id from solicitudes where user_id = $1 and estado = 'pendiente'`, [u])) luego(`sol${s.id}`, 6000, async () => llamar(await equipo('admin'), 'responder_acceso', { p_id: s.id, p_aprobar: true }));
  // Seguridad ve el aviso, va y llega, cada paso a su tiempo.
  for (const a of await root(`select id, estado, visto_en from ayudas where user_id = $1 and estado in ('abierta', 'en_camino')`, [u])) { const g = await equipo('seguridad'), l = (await uno('select id from locales limit 1')).id;
    if (!a.visto_en) luego(`av${a.id}`, 2500, () => llamar(g, 'ayudas_vistas', { p_local: l })); if (a.estado === 'abierta') luego(`ag${a.id}`, 7000, () => llamar(g, 'atender_ayuda', { p_ayuda: a.id, p_paso: 'voy' })); else luego(`al${a.id}`, 14000, () => llamar(g, 'atender_ayuda', { p_ayuda: a.id, p_paso: 'llegue' })); }
  for (const s of await root(`select s.match_id, case when m.a = $1 then m.b else m.a end as otra from instagram_compartido s join matches m on m.id = s.match_id where s.user_id = $1`, [u])) luego(`g${s.match_id}`, 2500, () => llamar(s.otra, 'compartir_instagram', { p_match: s.match_id, p_si: true }));
  for (const p of await root(`select id, retira, estado from pedidos where $1 in (comprador, retira) and estado in ('invitacion','pagado','preparando','listo')`, [u])) {
    if (p.estado === 'invitacion' && p.retira !== u) luego(`i${p.id}`, 3000, () => llamar(p.retira, 'responder_invitacion', { p_pedido: p.id, p_acepta: true }));
    if (p.estado === 'pagado' || p.estado === 'preparando') luego(p.estado + p.id, p.estado === 'pagado' ? 3500 : 5000, async () => llamar(await equipo('barra'), 'barra_avanzar', { p_pedido: p.id, p_desde: p.estado }));
    if (p.estado === 'listo' && p.retira !== u) luego(`r${p.id}`, 5000, async () => { const qr = await llamar(p.retira, 'qr_retiro', { p_pedido: p.id }); await llamar(await equipo('barra'), 'barra_entregar', { p_qr: qr }); });
  }
}

function Guia() {
  const [p, setP] = useState<Paso | null>(null), [error, setError] = useState(''), ocupado = useRef(false);
  useEffect(() => { let n = 0; const f = () => { const k = ++n; ahora().then((x) => { if (k === n) setP(x); }).catch(() => {}); /* solo vale la respuesta más nueva */ respuestas().catch(() => {}); }; f(); return alCambiar(f); }, []);
  if (!p) return null;
  return <section className="guia" aria-live="polite"><div><h2>{p.t}</h2><p>{error || p.d}</p></div>{p.b && <button onClick={async () => { if (ocupado.current) return; ocupado.current = true; setError(''); try { await p.f!(); } catch (e) { setError((e as Error).message); } ocupado.current = false; }}>{p.b}</button>}</section>;
}

arrancar().then(async () => {
  router.replace(`/l/${(await uno('select codigo from locales limit 1')).codigo}`);
  await root(`update perfiles set instagram = lower(translate(nombre, 'áéíóúñ', 'aeioun')) || '.demo'`);
  await root(`update equipo set nombre = 'Marcos Leiva' where rol = 'seguridad'`); await privado((await uno('select id from locales limit 1')).id);
  await root(`with n as (select id, local_id from noches where nombre = 'Viernes de lanzamiento'), v as (insert into ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio) select local_id, id, 'ventanilla', 'General', 1, 8000 from n returning id, noche_id) insert into boletos (venta_id, noche_id, codigo) select id, noche_id, 'PAPEL2026X' from v`);
  createRoot($('telefono')).render(<Movil />); createRoot($('guia')).render(<Guia />); setInterval(cambio, 60000);
  document.body.dataset.listo = 'si';
}).catch(fallo);
