'use client';
import { clp, hace } from 'comun';
import { useEffect, useState } from 'react';
import { Confirmar, Ctx, Error_, useAccion } from '@/componentes/ui';
import { Fila, rpc, sb, useDatos } from '@/lib/supabase';

export const MEDIOS: [string, string][] = [['efectivo', 'Efectivo'], ['tarjeta', 'Tarjeta'], ['transferencia', 'Transferencia']];

/** Pedidos hechos en la app para pagar en la caja. La persona dice su número y el medio de pago cobra: un toque. */
export default function Cobrar({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('pedidos_por_cobrar', { p_local: local }), [local], 5000);
  const [n, setN] = useState(''), [corrige, setCorrige] = useState(''); const a = useAccion({ fugaz: true });
  useEffect(() => { const c = sb.channel('por-cobrar').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `local_id=eq.${local}` }, recargar).subscribe(); return () => { sb.removeChannel(c); }; }, [local, recargar]);
  const todos: Fila[] = d?.pedidos ?? [], ver = n ? todos.filter((p) => String(p.codigo).includes(n)) : todos;
  const cobrar = (p: Fila, k: string) => a.correr(async () => {
    const r = await rpc('cobrar_pedido', { p_pedido: p.id, p_medio: k }); setN(''); recargar();
    const t = `Pedido #${r.codigo} pagado con ${k}: ${clp(r.total)}. ${r.es_invitacion ? 'La invitación ya salió.' : 'Ya está en la barra.'}`; return r.es_invitacion ? t : [t, () => atras(p)];
  }), atras = async (p: Fila) => { const c = await rpc<number>('deshacer_pedido', { p_pedido: p.id }); setCorrige(''); await recargar(); return `El pedido #${c} volvió a quedar por cobrar.`; };
  return <><Error_ t={error} />{d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento.</p>}
    <div className="fila entre"><p className="suave crece">Pide el número del pedido, cobra como siempre y toca cómo pagó. Recién ahí llega a la barra.</p>
      <label style={{ width: 210 }}>Buscar por número<input inputMode="numeric" value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} placeholder="1024" /></label></div>
    {a.aviso}
    <div className="por-cobrar">{ver.map((p) => <article key={p.id} className="ped" aria-label={`Pedido ${p.codigo}`}>
      <div className="fila entre"><b className="codigo">#{p.codigo}</b><b className="cifra chica">{clp(p.total)}</b></div>
      <ul>{p.items.map((i: Fila) => <li key={i.nombre}><b>{i.cantidad}</b>{i.nombre}</li>)}</ul>
      <p className="suave">{p.cliente ?? 'Sin nombre'}{p.es_invitacion ? ', es una invitación' : ''}, hace {hace(p.creado).replace('recién', 'un momento')}</p>
      <div className="medios" role="group" aria-label={`Cómo pagó el pedido ${p.codigo}`}>{MEDIOS.map(([k, t]) => <button key={k} className="b si grande" disabled={a.ocupado} onClick={() => cobrar(p, k)}>{t}</button>)}</div>
      <button className="b aparte" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('descartar_por_cobrar', { p_pedido: p.id }); await recargar(); return [`Pedido #${p.codigo} descartado, sin cobrar.`, () => atras(p)]; })}>No lo va a pagar</button></article>)}</div>
    {d?.noche && !ver.length && <div className="caja suave">{n ? `No hay un pedido por cobrar con el número ${n}.` : 'Nadie espera pagar. Cuando alguien elija pagar en la caja, su pedido aparece aquí.'}</div>}
    {!!d?.cobrados?.length && <section className="caja pila"><div><h3>Últimos cobros</h3><p className="suave">Si marcaste mal cómo pagó, corrígelo aquí durante 30 minutos.</p></div><ul className="lista-papeles">{(d.cobrados as Fila[]).map((c) => <li key={c.id}><div className="fila entre"><div className="crece"><b>#{c.codigo}, {clp(c.total)}</b><p className="suave">{c.cliente}, {c.medio}, hace {hace(c.creado).replace('recién', 'un momento')}</p></div>{corrige !== c.id && <button className="b" aria-label={`Corregir el cobro del pedido ${c.codigo}`} onClick={() => setCorrige(c.id)}>Corregir</button>}</div>
      {corrige === c.id && <div className="pila"><p><b>¿Cómo pagó en realidad?</b></p><div className="medios">{MEDIOS.filter(([k]) => k !== c.medio).map(([k, t]) => <button key={k} className="b grande" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('corregir_medio', { p_pedido: c.id, p_medio: k }); setCorrige(''); await recargar(); return `El pedido #${c.codigo} quedó pagado con ${k}.`; })}>{t}</button>)}</div>
        <div className="fila">{c.estado === 'pagado' && <Confirmar clase="b rojo" rojo texto="No pagó" pregunta={`El pedido #${c.codigo} sale de la barra y vuelve a quedar por cobrar.`} si="Volver atrás el cobro" ocupado={a.ocupado} onHacer={() => a.correr(() => atras(c))} />}<button className="b" onClick={() => setCorrige('')}>Cerrar</button></div></div>}</li>)}</ul></section>}
    </>;
}
