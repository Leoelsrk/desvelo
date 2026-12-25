'use client';
import { hace } from 'comun';
import { useEffect, useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { Icono } from '@/componentes/iconos';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const COLS = [['pagado', 'Nuevos', 'Empezar a preparar'], ['preparando', 'Preparando', 'Marcar listo y avisar'], ['listo', 'Listos para retirar', '']];
const RECHAZOS = ['Estado de ebriedad', 'Sin stock', 'La persona no llegó', 'Otro'];
const lista = (it: Fila[]) => it.map((i) => `${i.cantidad} ${i.nombre}`).join(', ');

/** Puesto de barra, pensado para una tablet apoyada: los pedidos avanzan de izquierda a derecha. */
export default function Barra({ local }: Ctx) {
  const cola = useDatos(() => rpc('barra_cola', { p_local: local }), [local], 5000);
  const est = useDatos(() => ok(sb.from('estaciones').select('id,nombre').eq('local_id', local).eq('activa', true).order('nombre')), [local]);
  const [estacion, setEstacion] = useState('');
  const [camara, setCamara] = useState(false);
  const [rech, setRech] = useState<Fila | null>(null);
  const a = useAccion();
  const { recargar } = cola;

  useEffect(() => { // el tiempo real avisa al instante; la consulta cada 5 s cubre los cortes de red
    const c = sb.channel('barra').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `local_id=eq.${local}` }, recargar).subscribe();
    return () => { sb.removeChannel(c); };
  }, [local, recargar]);

  const d = cola.datos;
  const peds: Fila[] = (d?.pedidos ?? []).filter((p: Fila) => !estacion || p.estacion_id === estacion);
  const minutos = (p: Fila) => (Date.now() - +new Date(p.desde)) / 60000;
  return <>
    <Error_ t={cola.error} />
    {d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento.</p>}
    <div className="fila entre">
      <div className="opciones" role="group" aria-label="Estación">{[{ id: '', nombre: 'Todas' }, ...(est.datos ?? [])].map((x) => <button key={x.id} aria-pressed={estacion === x.id} onClick={() => setEstacion(x.id)}>{x.nombre}</button>)}</div>
      <button className="b p grande" onClick={() => setCamara(!camara)}><Icono n="qr" />{camara ? 'Cerrar lector' : 'Escanear y entregar'}</button>
    </div>
    {a.aviso}
    {(d?.bajo_minimo ?? []).length > 0 && <p className="aviso ojo">Queda poco: {d!.bajo_minimo.join(', ')}</p>}
    {camara && <div className="caja lector-barra"><div><h2>Entregar pedido</h2><p className="suave">El escaneo confirma a la persona, entrega, suma sus likes y descuenta el inventario.</p></div><Escaner activo texto="Apunta al QR de retiro."
      onCodigo={(qr) => a.correr(async () => { const r = await rpc('barra_entregar', { p_qr: qr }); recargar(); return `Entrega a ${r.cliente ?? 'la persona'}: ${lista(r.items)}. Pedido #${r.codigo}, sumó ${r.likes} likes.`; })} /></div>}
    {rech && <div className="caja pila" role="dialog" aria-label="Rechazar pedido">
      <h2>Rechazar el pedido #{rech.codigo}</h2>
      <p className="suave">Queda para reembolso. {rech.con_alcohol && 'Con estado de ebriedad, la persona tampoco podrá comprar alcohol el resto de la noche, y conserva sus likes.'}</p>
      <div className="fila">{RECHAZOS.map((m) => <button key={m} className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('barra_rechazar', { p_pedido: rech.id, p_motivo: m, p_bloquear_alcohol: m === RECHAZOS[0] }); setRech(null); recargar(); return `Pedido #${rech.codigo} rechazado.`; })}>{m}</button>)}
        <button className="b" onClick={() => setRech(null)}>Volver</button></div>
    </div>}
    <div className="cola">{COLS.map(([k, t, acc]) => { const its = peds.filter((p) => p.estado === k); return (
      <section key={k} className={`col ${k}`} aria-label={t}><h3>{t}<b>{its.length}</b></h3>
        {its.map((p) => { const m = minutos(p); return <article key={p.id} className="ped">
          <div className="fila entre"><b className="codigo">#{p.codigo}</b>{k !== 'listo' ? <span className={`eti ${m >= 6 ? 'mal' : m >= 3 ? 'ojo' : ''}`}>{hace(p.desde)}</span> : <span className="eti ok">{p.vale ? 'Llama el número' : 'Avisado'}</span>}</div>
          <ul>{p.items.map((i: Fila) => <li key={i.nombre}><b>{i.cantidad}</b>{i.nombre}</li>)}</ul>
          <div className="fila entre"><span className="suave">{p.vale ? 'Pagó en la caja, sin app' : p.cliente}</span><button className="enlace" aria-label={`Rechazar el pedido ${p.codigo}`} onClick={() => setRech(p)}>Rechazar</button></div>
          {k === 'listo' && p.vale && <button className="b si grande" disabled={a.ocupado} onClick={() => a.correr(async () => { const c = await rpc('barra_entregar_vale', { p_pedido: p.id }); await recargar(); return `Pedido #${c} entregado.`; })}>Entregar a quien diga el número</button>}
          {acc && <button className={`b grande ${k === 'pagado' ? '' : 'si'}`} disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('barra_avanzar', { p_pedido: p.id }); await recargar(); })}>{acc}</button>}
        </article>; })}
        {!its.length && <p className="suave nada">{k === 'pagado' ? 'Los pedidos pagados aparecen aquí al instante.' : k === 'preparando' ? 'Nada en preparación.' : 'Nadie espera retirar.'}</p>}
      </section>); })}</div>
  </>;
}
