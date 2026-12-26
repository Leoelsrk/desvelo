'use client';
import { clp, fecha, hora } from 'comun';
import { useState } from 'react';
import { porAtender, varios } from '@/lib/atender';
import { corta } from '@/lib/plan';
import { Fila, rpc, useDatos } from '@/lib/supabase';
import { total } from '@/secciones/Lugares';

/** Algo por resolver. `pide` es lo que se le dice al asistente; sin eso, es cosa de una persona. */
export type Asunto = { clave: string; t: string; d: string; ir: string; lugar: string; urgente?: boolean; pide?: string };
type Mio = { id: string; nombre: string; rol: string };
const vendido = (x: Fila) => x.ahora.entradas + x.ahora.barra + x.ahora.mesas, noFalla = <T,>(p: Promise<T>, d: T) => p.catch(() => d);

/** Cómo está todo ahora, en cada lugar que la persona administra. */
export function useSituacion(lugares: Mio[], local: string, revisa: boolean, activa: boolean) {
  const admin = lugares.filter((l) => l.rol === 'admin'), mira = [...new Set([...admin.map((l) => l.id), local])], k = mira.join();
  const { datos: mios } = useDatos(async () => (activa && admin.length ? (await rpc<Fila[]>('mis_locales')).filter((x) => !x.archivado) : []), [activa, k], 15000);
  const { datos: rev } = useDatos(async () => (activa ? (await Promise.all(mira.map(async (l) => (l !== local || revisa ? (await noFalla(rpc<Fila[]>('vigilancia', { p_local: l }), [])).map((x) => ({ ...x, lugar: l }) as Fila) : [])))).flat() : []), [activa, k, local], 60000);
  const abiertos = (mios ?? []).filter((x) => x.ahora), { datos: vivo } = useDatos(async () => (activa ? (await Promise.all(abiertos.slice(0, 6).map(async (x) => { const d = await noFalla(rpc<Fila | null>('tablero', { p_local: x.id }), null); return d ? porAtender(d).map((y) => ({ ...y, lugar: x.id })) : []; }))).flat() : []), [activa, abiertos.map((x) => x.id).join()], 15000);
  const asuntos: Asunto[] = [
    ...(vivo ?? []).map((x) => ({ clave: `${x.lugar}${x.t}`, t: x.t, d: x.d, ir: x.ir, lugar: x.lugar, urgente: x.urgente })),
    ...(rev ?? []).map((x) => ({ clave: `${x.lugar}${x.que}${x.ref ?? x.detalle}`, t: x.que, d: [x.detalle, x.dia && corta(x.dia)].filter(Boolean).join(', '), ir: x.ir, lugar: x.lugar, urgente: x.nivel === 1, ...(!['instagram', 'recibidos', 'accesos'].includes(x.ir) && { pide: `Ayúdame a resolver esto: ${x.que}${x.detalle ? ` (${x.detalle})` : ''}` }) })),
  ].sort((a, b) => Number(!!b.urgente) - Number(!!a.urgente));
  const urge = asuntos.filter((x) => x.urgente).length, listo = !!mios && !!rev;
  const dice = [...abiertos.map((x) => `${x.nombre}: ${x.ahora.nombre} está abierta hasta las ${hora(x.ahora.cierra, x.formato)}, con ${x.ahora.adentro} adentro y ${clp(vendido(x), x.formato)} vendidos.`), listo && (asuntos.length ? `Hay ${varios(asuntos.length, 'cosa por resolver', 'cosas por resolver')}${urge ? `, ${urge === asuntos.length ? (urge === 1 ? 'y es urgente' : 'todas urgentes') : varios(urge, 'urgente', 'urgentes')}` : ''}.` : 'No hay nada por resolver.')].filter(Boolean).join(' ');
  return { mios: mios ?? [], asuntos, dice, listo };
}

/** Lo que acompaña a la conversación en la portada: qué está pasando y qué hay que resolver, con el camino a mano siempre al lado. */
export default function Situacion({ s, ir, pedir }: { s: ReturnType<typeof useSituacion>; ir: (k: string, l?: string) => void; pedir: (t: string, l: string) => void }) {
  const [todo, setTodo] = useState(false), { mios, asuntos } = s, abiertos = mios.filter((x) => x.ahora), l = todo ? asuntos : asuntos.slice(0, 5), nombre = (id: string) => (mios.length > 1 ? mios.find((x) => x.id === id)?.nombre : '');
  if (!s.listo) return <div className="situacion"><div className="caja hueco" /><div className="caja hueco" /></div>;
  return <div className="situacion">
    {!!mios.length && <section className="caja pila" aria-label="Ahora"><div className="fila entre"><h2>Ahora</h2><button className="enlace" onClick={() => ir('lugares')}>Mis locales</button></div>
      {!!abiertos.length && <div className="cuentas"><div><b>{abiertos.reduce((t, x) => t + x.ahora.adentro, 0).toLocaleString('es-CL')}</b><span>personas adentro</span></div><div><b>{total(abiertos, vendido)}</b><span>vendido esta noche</span></div></div>}
      <ul className="lugares-ahora">{mios.map((x) => <li key={x.id}><button onClick={() => ir(x.ahora ? 'resumen' : 'noches', x.id)}><span><b>{x.nombre}</b><small>{x.ahora ? `${x.ahora.nombre}, ${x.ahora.adentro} de ${x.aforo}` : x.proximo ? `${x.proximo.nombre}, ${fecha(x.proximo.abre, x.formato)}. ${x.proximo.publicada ? varios(x.proximo.vendidas, 'entrada vendida', 'entradas vendidas') : 'En borrador'}` : 'Sin eventos por venir'}</small></span><span className={`eti ${x.ahora ? 'ok' : ''}`}>{x.ahora ? 'Abierto' : x.proximo ? 'Por venir' : 'Sin eventos'}</span></button></li>)}</ul></section>}
    <section className="caja pila" aria-label="Por resolver"><h2>Por resolver{asuntos.length ? `, ${asuntos.length}` : ''}</h2>
      {asuntos.length ? <ul className="asuntos">{l.map((x) => <li key={x.clave} className={x.urgente ? 'urge' : ''}><div><b>{x.t}</b><small>{[nombre(x.lugar), x.d].filter(Boolean).join('. ')}</small></div><div className="fila">{x.pide && <button className="b chico p" onClick={() => pedir(x.pide!, x.lugar)}>Resolver</button>}<button className="b chico" onClick={() => ir(x.ir, x.lugar)}>Abrir</button></div></li>)}</ul> : <p className="suave">Todo al día.</p>}
      {asuntos.length > 5 && <button className="enlace" onClick={() => setTodo(!todo)}>{todo ? 'Ver menos' : `Ver las ${asuntos.length}`}</button>}</section></div>;
}
