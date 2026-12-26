'use client';
import { Ctx, Error_, Vacio } from '@/componentes/ui';
import { corta } from '@/lib/plan';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const AREAS: [string, string][] = [['papeles', 'Permisos y papeles'], ['personal', 'Personal'], ['proveedores', 'Proveedores y pagos'], ['artistas', 'Artistas'], ['planificar', 'Eventos'], ['inventario', 'Inventario']];
/** Lo que vence, falta o se debe. Se revisa solo, con reglas fijas, cada vez que se abre. */
export default function Pendientes({ local, ir }: Ctx) {
  const { datos: l, error } = useDatos(() => rpc<Fila[]>('vigilancia', { p_local: local }), [local], 60000); if (!l) return <Error_ t={error} />;
  const fila = (x: Fila, i: number) => <li key={i}><button onClick={() => ir(x.ir)}><span><b>{x.que}</b>{(x.detalle || x.dia) && <small>{[x.detalle, x.dia && corta(x.dia)].filter(Boolean).join(', ')}</small>}</span></button></li>, urge = l.filter((x) => x.nivel === 1), resto = l.filter((x) => x.nivel !== 1);
  return <><Error_ t={error} />{!l.length && <Vacio>Todo al día. Aquí aparece lo que esté por vencer, falte o se deba, sin que tengas que buscarlo.</Vacio>}
    {!!urge.length && <section className="caja por-revisar urge"><h2>Primero esto, {urge.length}</h2><ul>{urge.map(fila)}</ul></section>}
    {!!resto.length && <div className="tablero-revisar">{AREAS.map(([k, t]) => [t, resto.filter((x) => x.area === k)] as const).filter((g) => g[1].length).map(([t, g]) => <section key={t} className="caja por-revisar"><h3>{t}</h3><ul>{g.map(fila)}</ul></section>)}</div>}
    <p className="suave">Desvelo revisa documentos, turnos, pedidos, pagos, artistas y tareas. Avisa, no bloquea: tú decides qué hacer. En impuestos, contratos y permisos, confirma con tu contador o con la autoridad.</p></>;
}
