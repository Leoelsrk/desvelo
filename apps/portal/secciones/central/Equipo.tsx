'use client';
import { Error_ } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';
import { MODULOS } from '@/lib/permisos';
import { fue } from './comun';

/** La base anota la clave del módulo; aquí se lee su nombre. */
const conNombres = (t: string) => t.replace(/(prendió|apagó) ([a-z_ ]+)/g, (_, v, l) => `${v} ${l.trim().split(' ').map((k: string) => MODULOS.find((m) => m[0] === k)?.[1] ?? k).join(', ')}`);

export const Historia = ({ l }: { l: Fila[] }) => (l.length ? <ul className="renglones">{l.map((x, i) => <li key={i}><span className="crece">{x.cliente && !x.que.includes(x.cliente) && <b>{x.cliente}: </b>}{conNombres(x.que)}</span><span className="suave">{x.quien ?? 'Automático'}, {fue(x.en)}</span></li>)}</ul> : <p className="suave">Todavía no hay cambios.</p>);
/** Quién trabaja en la central y qué se ha hecho. Todo cambio queda anotado. */
export default function Equipo() {
  const { datos: d, error } = useDatos(() => rpc<Fila>('central_historia'), []); if (!d) return <Error_ t={error} />;
  return <><section className="caja"><h2>Personas con acceso a la central</h2><ul className="renglones">{(d.equipo ?? []).map((x: Fila) => <li key={x.correo}><span className="crece"><b>{x.nombre}</b><br /><span className="suave">{x.correo}</span></span><span className="suave">{x.ultimo ? `Entró ${fue(x.ultimo)}` : 'Todavía no entra'}</span></li>)}</ul></section>
    <section className="caja"><h2>Últimos cambios</h2><Historia l={d.historia} /></section></>;
}
