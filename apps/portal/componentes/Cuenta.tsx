'use client';
import { clp, CHILE, formatoDe } from 'comun';
import { useState } from 'react';
import { Marca } from '@/componentes/iconos';
import { corta, entre, iso } from '@/lib/plan';
import { Fila, rpc } from '@/lib/supabase';

/** La plata de la mensualidad va en la moneda en que cobra Desvelo, no en la del local. */
export const cobro = (x: Fila, monto = x.monto) => clp(monto, x.moneda ? { ...formatoDe({ ...x, palabras: {} }), idioma: 'es-CL' } : CHILE);
export const estadoCobro = (x: Fila): [string, string] => (x.estado === 'pagado' ? [`Pagado${x.pagado ? ` el ${corta(x.pagado)}` : ''}`, 'ok'] : x.estado === 'anulado' ? ['Anulado', ''] : x.vence < iso(new Date()) ? [`Venció el ${corta(x.vence)}`, 'mal'] : [`Vence el ${corta(x.vence)}`, 'ojo']);
export const Cobros = ({ l, children }: { l: Fila[]; children?: (x: Fila) => React.ReactNode }) => <ul className="lista-papeles normas">{l.map((x) => { const [t, c] = estadoCobro(x); return <li key={x.id}><div className="fila entre"><div className="crece"><h3>{x.concepto}{x.concepto === 'Mensualidad' ? ` ${x.periodo.split('-').reverse().join('-')}` : ''}</h3><p className="suave">{cobro(x)}{x.medio && `, ${x.medio}`}</p></div><span className={`eti ${c}`}>{t}</span></div>{children?.(x)}</li>; })}</ul>;

/** Avisos de la plataforma: novedades, mantención y cobros. Cada persona los cierra una vez. */
export function AvisosCuenta({ cuenta, recargar }: { cuenta: Fila; recargar: () => void }) {
  const [ido, setIdo] = useState<string[]>([]), l = (cuenta.avisos as Fila[]).filter((x) => !ido.includes(x.id)).slice(0, 2), vencidos = (cuenta.cobros as Fila[] | undefined)?.filter((x) => x.estado === 'pendiente' && x.vence < iso(new Date())).length ?? 0;
  const faltan = cuenta.estado === 'prueba' && cuenta.prueba_hasta ? entre(iso(new Date()), cuenta.prueba_hasta) : null;
  return <>{cuenta.estado === 'suspendido' ? <p className="aviso mal">La cuenta está suspendida. Este evento sigue funcionando completo hasta que cierre. {cuenta.mensaje}</p> : cuenta.estado === 'limitado' && cuenta.cobros ? <p className="aviso mal">{cuenta.mensaje || 'Hay un pago pendiente.'} Todo sigue funcionando, pero no podrás publicar eventos nuevos hasta ponerse al día. <a href="#cuenta">Ver mi cuenta</a></p> : vencidos > 0 ? <p className="aviso info">Tienes {vencidos === 1 ? 'un pago vencido' : `${vencidos} pagos vencidos`} con Desvelo. <a href="#cuenta">Ver mi cuenta</a></p> : null}
    {faltan !== null && faltan <= 7 && cuenta.cobros && <p className="aviso info">{faltan < 0 ? 'Tu período de prueba terminó.' : faltan === 0 ? 'Tu período de prueba termina hoy.' : `Tu período de prueba termina en ${faltan} ${faltan === 1 ? 'día' : 'días'}.`}</p>}
    {l.map((x) => <div key={x.id} className={`aviso ${x.tipo === 'importante' ? 'mal' : 'info'} de-central`}><div><b>{x.titulo}</b><p>{x.texto}</p></div><button className="b chico" onClick={async () => { setIdo((y) => [...y, x.id]); await rpc('aviso_visto', { p_aviso: x.id }).catch(() => {}); recargar(); }}>Entendido</button></div>)}</>;
}

/** Cuenta suspendida y sin una noche abierta. Nada se borra: se explica qué pasa y cómo volver. */
export const Suspendida = ({ cuenta, local, otro, salir, recargar }: { cuenta: Fila; local: string; otro: React.ReactNode; salir: () => void; recargar: () => void }) => <div className="puesto ingreso"><div className="caja pila"><Marca />
  <h2>{cuenta.estado === 'cerrado' ? 'Esta cuenta está cerrada' : 'La cuenta está suspendida'}</h2><p>{cuenta.mensaje || (cuenta.cobros ? 'Hay un pago pendiente con Desvelo.' : `Pregunta a la administración de ${local}.`)}</p><p className="suave">No se borró nada. Los datos del local, las entradas vendidas y los documentos siguen guardados, y vuelven apenas se reactive.</p>
  {!!cuenta.cobros?.some((x: Fila) => x.estado === 'pendiente') && <Cobros l={cuenta.cobros.filter((x: Fila) => x.estado === 'pendiente')} />}{otro}<div className="fila"><button className="b p" onClick={recargar}>Revisar otra vez</button><button className="b" onClick={salir}>Salir</button></div></div></div>;
