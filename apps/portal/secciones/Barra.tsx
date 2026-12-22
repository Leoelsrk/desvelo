'use client';
import { hace } from 'comun';
import { useEffect, useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import VentaManual from '@/componentes/VentaManual';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const COLS = [['pagado', 'Nuevos', 'Empezar a preparar'], ['preparando', 'Preparando', 'Marcar listo y avisar'], ['listo', 'Listos para retirar', '']];
const RECHAZOS = ['Estado de ebriedad', 'Sin stock', 'La persona no llegó', 'Otro'];
const lista = (it: Fila[]) => it.map((i) => `${i.cantidad} ${i.nombre}`).join(' · ');

export default function Barra({ local }: Ctx) {
  const cola = useDatos(() => rpc('barra_cola', { p_local: local }), [local], 5000);
  const est = useDatos(() => ok(sb.from('estaciones').select('id,nombre').eq('local_id', local).eq('activa', true).order('nombre')), [local]);
  const prod = useDatos(() => ok(sb.from('productos').select('id,nombre,pausado').eq('local_id', local).eq('activo', true).order('nombre')), [local], 20000);
  const [estacion, setEstacion] = useState('');
  const [camara, setCamara] = useState(false);
  const [manual, setManual] = useState(false);
  const [rech, setRech] = useState<Fila | null>(null);
  const a = useAccion();
  const { recargar } = cola;

  useEffect(() => { // el tiempo real avisa al instante; la consulta cada 5 s cubre los cortes de red
    const c = sb.channel('barra').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `local_id=eq.${local}` }, recargar).subscribe();
    return () => { sb.removeChannel(c); };
  }, [local, recargar]);

  const d = cola.datos;
  const peds: Fila[] = (d?.pedidos ?? []).filter((p: Fila) => !estacion || p.estacion_id === estacion);
  return <>
    <Error_ t={cola.error} />
    {d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento.</p>}
    <div className="fila entre">
      <div className="fila">
        <label style={{ width: 170 }}>Estación<select value={estacion} onChange={(e) => setEstacion(e.target.value)}><option value="">Todas</option>{(est.datos ?? []).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
        {(d?.bajo_minimo ?? []).map((n: string) => <span key={n} className="eti mal">{n} bajo el mínimo</span>)}
      </div>
      <div className="fila"><button className="b" disabled={!d?.noche && !manual} onClick={() => setManual(!manual)}>{manual ? 'Cerrar venta manual' : 'Venta manual'}</button>
        <button className="b p" onClick={() => setCamara(!camara)}>{camara ? 'Cerrar lector' : 'Escanear y entregar'}</button></div>
    </div>
    {a.aviso}
    {manual && <VentaManual local={local} alVender={recargar} />}
    {camara && <div className="oscuro"><h2>Entregar pedido</h2><Escaner activo texto="Apunta al QR de retiro. El escaneo confirma a la persona, entrega, da los likes y descuenta el inventario."
      onCodigo={(qr) => a.correr(async () => { const r = await rpc('barra_entregar', { p_qr: qr }); recargar(); return `Entrega a ${r.cliente ?? 'la persona'}: ${lista(r.items)}. Pedido #${r.codigo}, sumó ${r.likes} likes.`; })} /></div>}
    {rech && <div className="caja pila" role="dialog" aria-label="Rechazar pedido">
      <h3>Rechazar el pedido #{rech.codigo}</h3>
      <p className="suave">Queda para reembolso. {rech.con_alcohol && 'Con estado de ebriedad, la persona tampoco podrá comprar alcohol el resto de la noche, y conserva sus likes.'}</p>
      <div className="fila">{RECHAZOS.map((m) => <button key={m} className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('barra_rechazar', { p_pedido: rech.id, p_motivo: m, p_bloquear_alcohol: m === RECHAZOS[0] }); setRech(null); recargar(); return `Pedido #${rech.codigo} rechazado.`; })}>{m}</button>)}
        <button className="b" onClick={() => setRech(null)}>Volver</button></div>
    </div>}
    <div className="cola">{COLS.map(([k, t, acc]) => { const its = peds.filter((p) => p.estado === k); return (
      <section key={k} className="col" aria-label={t}><h3>{t} · {its.length}</h3>
        {its.map((p) => <article key={p.id} className="ped">
          <div className="fila entre"><b style={{ fontSize: 18 }}>#{p.codigo}</b><span className="suave">{hace(p.desde)}</span></div>
          <p style={{ fontSize: 15 }}>{lista(p.items)}</p><p className="suave">{p.cliente}</p>
          {acc && <button className="b p" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('barra_avanzar', { p_pedido: p.id }); await recargar(); })}>{acc}</button>}
          <button className="b chico" onClick={() => setRech(p)}>Rechazar</button>
        </article>)}
      </section>); })}</div>
    <div className="caja pila"><h3>Disponibilidad en la carta</h3><div className="fila">{(prod.datos ?? []).map((p) =>
      <button key={p.id} className="b chico" aria-pressed={p.pausado} disabled={a.ocupado} style={p.pausado ? { background: '#FFF1EC', color: '#9A3412' } : undefined}
        onClick={() => a.correr(async () => { await rpc('pausar_producto', { p_producto: p.id, p_pausado: !p.pausado }); prod.recargar(); })}>{p.nombre}: {p.pausado ? 'pausado' : 'a la venta'}</button>)}</div></div>
  </>;
}
