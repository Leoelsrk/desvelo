// Demo de la central: lo que ve quien vende la plataforma y, al lado, lo que ve uno de sus clientes. Es la misma base, así que un cambio se nota de inmediato.
import './reloj';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import estilos from 'virtual:estilos';
import { cambio, llamar, root } from './base';
import { sesiones } from './cliente';
import { $, arrancar, equipo, fallo, uno } from './comun';
import { alDia, leyes } from './leyes';
import Central from '../../apps/portal/componentes/Central';
import Portal from '../../apps/portal/componentes/Portal';

const CLAVE = 'desvelo-demo-2026';
async function llenar() {
  const { local_id: local } = await uno(`select local_id from noches where nombre = 'Viernes de lanzamiento'`), { comuna, pais } = await leyes(local), jefe = await equipo('admin');
  const { id: yo } = await uno(`insert into auth.users (email, clave, last_sign_in_at) values ('central@desvelo.test', $1, now()) returning id`, [CLAVE]); await root(`insert into central_equipo (user_id, nombre) values ($1, 'Central Desvelo')`, [yo]);
  const c = (f: string, a: Record<string, unknown>) => llamar(yo, f, Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v && typeof v === 'object' ? JSON.stringify(v) : v]))) as Promise<any>;
  await llamar(jefe, 'crear_local', { p_desde: local, p_datos: JSON.stringify({ tipo: 'local', nombre: 'Terraza Demo', direccion: 'Costanera, Concepción', aforo: 220 }), p_copiar: ['carta'] }); await alDia(local);
  const { grupo } = await uno('select grupo from locales where id = $1', [local]); await root(`update clientes set creado = now() - interval '4 months' where id = $1`, [grupo]); await root(`update auth.users set last_sign_in_at = now() - interval '3 hours' where id = $1`, [jefe]);
  await c('central_guardar_cliente', { p_cliente: grupo, p: { nombre: 'Club Demo', razon_social: 'Club Demo SpA', contacto: 'Camila Rojas', correo: 'admin@clubdemo.test', mensualidad: 180000, dia_cobro: 5, gracia_dias: 10 } });
  const cobros = (id: string, monto: number, l: [number, string][]) => Promise.all(l.map(([m, e]) => root(`insert into cobros (cliente_id, periodo, monto, moneda, vence, estado, pagado, medio) select $1, to_char(d, 'YYYY-MM'), $2, 'CLP', (date_trunc('month', d))::date + 14, $4, case when $4 = 'pagado' then least((date_trunc('month', d))::date + 11, now()::date) end, case when $4 = 'pagado' then 'transferencia' else '' end from (select now() - make_interval(months => $3::int) as d) x`, [id, monto, m, e])));
  await cobros(grupo, 180000, [[3, 'pagado'], [2, 'pagado'], [1, 'pagado'], [0, 'pagado']]);
  const crear = (p: Record<string, unknown>) => c('central_crear_cliente', { p }) as Promise<{ cliente: string }>;
  const a = await crear({ nombre: 'Productora Ruta Norte', contacto: 'Bruno Salas', correo: 'bruno@rutanorte.test', estado: 'activo', mensualidad: 240000, local: 'Festival Ruta Norte', tipo: 'evento', aforo: 4500, direccion: 'Parque de ejemplo', territorio_id: pais });
  await root(`update clientes set creado = now() - interval '3 months' where id = $1`, [a.cliente]); await cobros(a.cliente, 240000, [[2, 'pagado'], [1, 'pendiente']]);
  await crear({ nombre: 'Sala Mirador', contacto: 'Elena Cruz', correo: 'elena@mirador.test', estado: 'prueba', prueba_hasta: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), mensualidad: 120000, local: 'Sala Mirador', aforo: 180 });
  const s = await crear({ nombre: 'Bar Subterráneo', contacto: 'Iván Lagos', correo: 'ivan@subterraneo.test', estado: 'activo', mensualidad: 90000, local: 'Bar Subterráneo', aforo: 150, territorio_id: comuna });
  await root(`update clientes set creado = now() - interval '5 months' where id = $1`, [s.cliente]); await cobros(s.cliente, 90000, [[3, 'pagado'], [2, 'pendiente'], [1, 'pendiente']]); await c('central_estado', { p_cliente: s.cliente, p_estado: 'suspendido', p_mensaje: 'Hay dos mensualidades sin pagar.' });
  await c('central_avisar', { p: { tipo: 'novedad', titulo: 'Ya puedes reservar mesas con abono', texto: 'Actívalo en Mesas y reservas. Tus clientes eligen la mesa desde la app.', solo_admin: true } });
  await c('central_revisar_cobros', {}); // la cobranza parte al día: el botón no cambia nada recién abierta la demo
}

const VISTAS: [string, string, string][] = [['central', 'Tu central', 'Solo la ves tú: clientes, cobros, módulos y las reglas de cada país.'], ['cliente', 'Lo que ve Club Demo', 'El portal de un cliente. Apaga un módulo o suspende la cuenta, y mira aquí qué cambia.']];
let mostrar: (p: string) => void = () => {};
const ids: Record<string, string> = {}, abiertos = new Set<string>();
function Pantalla() {
  const [p, setP] = useState('central'); mostrar = setP; useEffect(() => { sesiones.portal.entrar(abiertos.has(p) || p === 'cliente' ? ids[p] : null); abiertos.add(p); }, [p]);
  return p === 'central' ? <Central ejemplo={EJEMPLO} /> : <Portal key={p} />;
}
const EJEMPLO = { titulo: 'Central de Desvelo', correo: 'central@desvelo.test', clave: CLAVE };
function Mando() {
  const [p, setP] = useState('central'), donde = useState<Record<string, string>>({})[0];
  useEffect(() => { const m = $('marco'), f = () => { m.dataset.equipo = 'real'; m.style.cssText = `--ancho:${innerWidth}px;--alto:${innerHeight - $('mando').offsetHeight}px;--escala:1`; }; f(); addEventListener('resize', f); const o = new ResizeObserver(f); o.observe($('mando')); return () => { removeEventListener('resize', f); o.disconnect(); }; }, []);
  return <><div className="puestos" role="group" aria-label="Quién lo usa">{VISTAS.map(([k, t]) => <button key={k} aria-pressed={p === k} onClick={() => { if (k === p) return; donde[p] = location.hash; setP(k); mostrar(k); location.hash = donde[k] ?? ''; }}>{t}</button>)}</div><p className="quees">{VISTAS.find((x) => x[0] === p)![2]}</p></>;
}

arrancar().then(async () => {
  $('avance').textContent = 'Creando clientes de ejemplo'; await llenar(); ids.central = (await uno('select user_id from central_equipo')).user_id; ids.cliente = await equipo('admin');
  const s = $('local').attachShadow({ mode: 'open' }); s.innerHTML = '<style></style><div class="cuerpo"></div>'; s.querySelector('style')!.textContent = estilos + ':host{container-type:inline-size;contain:layout paint}.cuerpo{height:var(--alto);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#7A69A6 #1B1429}';
  createRoot(s.querySelector('.cuerpo')!).render(<Pantalla />); createRoot($('mando')).render(<Mando />); setInterval(cambio, 60000); document.body.dataset.listo = 'si';
}).catch(fallo);
