'use client';
import { Cobros } from '@/componentes/Cuenta';
import { cobro } from '@/lib/cobro';
import { Ctx, Error_, Vacio } from '@/componentes/ui';
import { MODULOS } from '@/lib/permisos';
import { corta, iso } from '@/lib/plan';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const ESTADO: Record<string, [string, string]> = { prueba: ['En prueba', 'lila'], activo: ['Al día', 'ok'], limitado: ['Con un pago pendiente', 'mal'], suspendido: ['Suspendida', 'mal'], cerrado: ['Cerrada', ''] };
/** Lo que administración ve de su propio contrato con Desvelo: qué tiene prendido y qué debe. */
export default function Cuenta({ local }: Ctx) {
  const { datos: d, error } = useDatos(() => rpc<Fila>('mi_cuenta', { p_local: local }), [local], 120000); if (!d) return <Error_ t={error} />;
  const debe = d.cobros?.some((x: Fila) => x.estado === 'pendiente' && x.vence < iso(new Date())), [t, c] = d.estado === 'limitado' && !debe ? ['Limitada', 'ojo'] : ESTADO[d.estado], tiene = MODULOS.filter(([k]) => d.modulos.includes(k)), no = MODULOS.filter(([k]) => !d.modulos.includes(k));
  return <><section className="caja pila"><div className="fila entre"><div><h2>{d.cliente}</h2><p className="suave">{d.estado === 'prueba' ? (d.prueba_hasta ? `La prueba dura hasta el ${corta(d.prueba_hasta)}` : 'Todavía sin fecha de término') : d.mensualidad ? `${cobro(d, d.mensualidad)} al mes, se cobra el día ${d.dia_cobro}` : 'Sin mensualidad definida'}</p></div><span className={`eti ${c}`}>{t}</span></div>{d.mensaje && <p className="aviso mal">{d.mensaje}</p>}</section>
    <section className="caja"><h2>Pagos</h2>{d.cobros?.length ? <Cobros l={d.cobros} /> : <p className="suave">Todavía no hay cobros.</p>}</section>
    <section className="caja pila"><h2>Lo que incluye tu plan</h2><ul className="modulos">{tiene.map(([k, n, q]) => <li key={k}><b>{n}</b><span className="suave">{q}</span></li>)}</ul>{!!no.length && <><h3>Puedes sumar</h3><ul className="modulos apagados">{no.map(([k, n, q]) => <li key={k}><b>{n}</b><span className="suave">{q}</span></li>)}</ul><p className="suave">Pídelo a Desvelo y se activa al tiro, sin instalar nada.</p></>}</section>
    {!d.cobros && <Vacio>Solo administración ve esto.</Vacio>}</>;
}
