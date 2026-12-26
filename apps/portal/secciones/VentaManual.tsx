'use client';
import { clp } from 'comun';
import { useRef, useState } from 'react';
import { ConMotivo, Ctx, Error_, useAccion } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';
import { MEDIOS } from './Cobrar';


/** Para quien no usa la app o se quedó sin batería: anota lo que la barra cobró y entregó. */
export default function VentaManual({ local, rol }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('barra_manual', { p_local: local }), [local], 15000);
  const [otro, setOtro] = useState(''); const [carro, setCarro] = useState<Record<string, number>>({}); const [aBarra, setABarra] = useState(rol === 'caja');
  const clave = useRef(crypto.randomUUID()); // si se corta la red y se repite, no cobra dos veces
  const a = useAccion();
  const elegidos: Fila[] = (d?.productos ?? []).filter((p: Fila) => carro[p.id] > 0), total = elegidos.reduce((s, p) => s + p.precio * carro[p.id], 0);
  const poner = (id: string, x: number) => { a.setAviso(null); clave.current = crypto.randomUUID(); setCarro((k) => ({ ...k, [id]: Math.min(10, Math.max(0, (k[id] ?? 0) + x)) })); };
  const vender = (medio: string) => a.correr(async () => {
    const r = await rpc('venta_manual', { p_local: local, p_items: elegidos.map((p) => ({ producto_id: p.id, cantidad: carro[p.id] })), p_medio: medio, p_clave: clave.current, p_a_barra: aBarra });
    clave.current = crypto.randomUUID(); setCarro({}); recargar(); return aBarra ? `Es el pedido #${r.codigo}, ${clp(r.total)}. Dale ese número: con él retira en la barra.` : `Venta #${r.codigo} anotada: ${clp(r.total)}.`;
  });
  return <><Error_ t={error} /><p className="suave">Para quien no usa la app. Cobra como siempre y toca cómo pagó: queda en la caja y descuenta el inventario. No da likes.</p>
    <div className="venta"><div className="productos">{d?.productos.map((p: Fila) => { const q = carro[p.id] ?? 0; return <button key={p.id} className={`producto ${q ? 'elegido' : ''}`} aria-label={`Agregar ${p.nombre}`} disabled={a.ocupado || q >= 10} onClick={() => poner(p.id, 1)}><span><b>{p.nombre}</b><span className="suave">{clp(p.precio)}</span></span>{q > 0 && <b className="cuantos">{q}</b>}</button>; })}</div>
      <section className="caja pila ticket" aria-label="Venta manual"><h2>Cuenta</h2>
        {!elegidos.length && <p className="suave">Toca los productos para agregarlos.</p>}
        {elegidos.map((p) => <div key={p.id} className="fila entre"><span><b>{carro[p.id]}</b> {p.nombre}</span><span className="fila"><span>{clp(p.precio * carro[p.id])}</span><button className="b chico" aria-label={`Quitar uno de ${p.nombre}`} onClick={() => poner(p.id, -1)}>−</button></span></div>)}
        {elegidos.some((p) => carro[p.id] >= 10) && <p className="suave">Hasta 10 de cada producto por venta. Para más, haz otra.</p>}
        {total > 0 && <><div className="fila entre total"><b>Total</b><b className="cifra chica">{clp(total)}</b></div><div className="opciones" role="group" aria-label="Dónde se entrega"><button aria-pressed={!aBarra} onClick={() => { clave.current = crypto.randomUUID(); setABarra(false); }}>Se lo entrego yo</button><button aria-pressed={aBarra} onClick={() => { clave.current = crypto.randomUUID(); setABarra(true); }}>Retira en la barra</button></div>
          <div className="medios" role="group" aria-label="Cómo pagó">{MEDIOS.map(([k, t]) => <button key={k} className="b p grande" disabled={a.ocupado} onClick={() => vender(k)}>{t}</button>)}</div></>}
        {a.aviso}
        {!!d?.ventas.length && <><h3>Últimas ventas</h3>{d.ventas.map((v: Fila) => <div key={v.id} className="fila entre"><span>#{v.codigo}, {v.items.map((i: Fila) => `${i.cantidad} ${i.nombre}`).join(', ')}<br /><span className="suave">{clp(v.total)}, {MEDIOS.find((m) => m[0] === v.medio)?.[1].toLowerCase()}</span></span>
          {otro === v.id ? <div className="medios" role="group" aria-label="Cómo pagó en realidad">{MEDIOS.filter(([k]) => k !== v.medio).map(([k, t]) => <button key={k} className="b" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('corregir_medio', { p_pedido: v.id, p_medio: k }); setOtro(''); recargar(); return `La venta #${v.codigo} quedó pagada con ${t.toLowerCase()}.`; })}>{t}</button>)}</div> : <button className="b chico" onClick={() => setOtro(v.id)}>Pagó de otra forma</button>}<ConMotivo texto="Anular" motivos={['Me equivoqué al marcar', 'La persona se arrepintió']} ocupado={a.ocupado} onHacer={(m) => a.correr(async () => { await rpc('anular_venta_manual', { p_pedido: v.id, p_motivo: m }); recargar(); return `Venta #${v.codigo} anulada. Devuelve el dinero a la persona.`; })} /></div>)}</>}
      </section></div></>;
}
