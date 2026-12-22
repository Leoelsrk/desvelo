'use client';
import { clp } from 'comun';
import { useRef, useState } from 'react';
import { Error_, useAccion } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const MEDIOS = [['efectivo', 'Efectivo'], ['tarjeta', 'Tarjeta'], ['transferencia', 'Transferencia']];

/** Para quien no usa la app o se quedó sin batería: anota lo que la barra cobró y entregó. */
export default function VentaManual({ local, alVender }: { local: string; alVender: () => void }) {
  const { datos: d, error, recargar } = useDatos(() => rpc('barra_manual', { p_local: local }), [local], 15000);
  const [carro, setCarro] = useState<Record<string, number>>({}); const [medio, setMedio] = useState('');
  const clave = useRef(crypto.randomUUID()); // si se corta la red y se repite, no cobra dos veces
  const a = useAccion();
  const elegidos: Fila[] = (d?.productos ?? []).filter((p: Fila) => carro[p.id] > 0), total = elegidos.reduce((s, p) => s + p.precio * carro[p.id], 0);
  const poner = (id: string, x: number) => { clave.current = crypto.randomUUID(); setCarro((k) => ({ ...k, [id]: Math.min(10, Math.max(0, (k[id] ?? 0) + x)) })); };
  const vender = () => a.correr(async () => {
    const r = await rpc('venta_manual', { p_local: local, p_items: elegidos.map((p) => ({ producto_id: p.id, cantidad: carro[p.id] })), p_medio: medio, p_clave: clave.current });
    clave.current = crypto.randomUUID(); setCarro({}); setMedio(''); recargar(); alVender(); return `Venta #${r.codigo} anotada: ${clp(r.total)}.`;
  });
  return <section className="caja pila" aria-label="Venta manual"><h3>Venta manual</h3>
    <p className="suave">Para quien no usa la app. Cobra primero como siempre y anótalo aquí: descuenta el inventario y suma a la caja. No da likes.</p><Error_ t={error} />
    <div className="rejilla">{d?.productos.map((p: Fila) => { const q = carro[p.id] ?? 0; return <div key={p.id} className="fila entre" style={{ flexWrap: 'nowrap' }}><span><b>{p.nombre}</b><br /><span className="suave">{clp(p.precio)}</span></span>
      <span className="fila" style={{ flexWrap: 'nowrap' }}>{q > 0 && <><button className="b" aria-label={`Quitar uno de ${p.nombre}`} onClick={() => poner(p.id, -1)}>−</button><b style={{ minWidth: 18, textAlign: 'center' }}>{q}</b></>}<button className="b" aria-label={`Agregar ${p.nombre}`} disabled={a.ocupado || q >= 10} onClick={() => poner(p.id, 1)}>+</button></span></div>; })}</div>
    {total > 0 && <div className="fila"><span className="suave">¿Cómo pagó?</span>{MEDIOS.map(([k, t]) => <button key={k} className={`b ${medio === k ? 'p' : ''}`} aria-pressed={medio === k} onClick={() => setMedio(k)}>{t}</button>)}
      <button className="b p crece" disabled={!medio || a.ocupado} onClick={vender}>Anotar venta · {clp(total)}</button></div>}
    {a.aviso}
    {!!d?.ventas.length && <div className="pila"><p style={{ fontWeight: 600 }}>Últimas ventas manuales</p>{d.ventas.map((v: Fila) => <div key={v.id} className="fila entre"><span>#{v.codigo} · {v.items.map((i: Fila) => `${i.cantidad} ${i.nombre}`).join(', ')} · {clp(v.total)} · {MEDIOS.find((m) => m[0] === v.medio)?.[1]}</span>
      <button className="b chico rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('anular_venta_manual', { p_pedido: v.id }); recargar(); alVender(); return `Venta #${v.codigo} anulada. Devuelve el dinero a la persona.`; })}>Anular</button></div>)}</div>}
  </section>;
}
