'use client';
import { fecha, hora } from 'comun';
import { useState } from 'react';
import { Ctx, enCantidad, enNumero, Error_, leer, useAccion } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const n = (v: number, u: string) => `${Number(v).toLocaleString('es-CL', { maximumFractionDigits: 1 })} ${u === 'unidad' ? 'unid.' : u}`;

const MOTIVO: Record<string, string> = { compra: 'Compra', merma: 'Merma', ajuste: 'Ajuste por conteo', anulacion: 'Venta anulada', traspaso: 'Traspaso' };
export default function Inventario({ local, rol, permisos, lugares }: Ctx) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('inventario', { p_local: local }), [local], 15000);
  const [mov, setMov] = useState<Fila | null>(null), [motivo, setMotivo] = useState('compra'), otros = lugares.filter((l) => l.id !== local && (l.rol === 'admin' || l.permisos.includes('inventario')));
  const a = useAccion(); const admin = rol === 'admin' || permisos.includes('inventario'), movs = useDatos(async () => (admin ? rpc<Fila[]>('movimientos_inventario', { p_local: local }) : []), [local, admin], 30000);
  return <><Error_ t={error} />{a.aviso}
    <div className="caja tabla"><table><thead><tr><th>Insumo</th><th className="num">Stock</th><th className="num">Mínimo</th><th className="num">Usado esta noche</th><th>Estado</th>{admin && <th />}</tr></thead><tbody>
      {datos?.map((i) => <tr key={i.id}><td>{i.nombre}</td><td className="num">{n(i.stock, i.unidad)}</td><td className="num">{n(i.minimo, i.unidad)}</td><td className="num">{n(i.usado, i.unidad)}</td>
        <td><span className={`eti ${i.stock < i.minimo ? 'mal' : 'ok'}`}>{i.stock < i.minimo ? 'Bajo mínimo' : 'OK'}</span></td>
        {admin && <td><button className="b chico" onClick={() => { setMov(i); setMotivo('compra'); }}>Registrar movimiento</button></td>}</tr>)}
    </tbody></table></div>
    {mov && <form key={mov.id} className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => {
      const c = Number(f.cantidad); const stock = f.motivo === 'traspaso' ? await rpc<number>('traspasar_insumo', { p_insumo: mov.id, p_local: f.destino, p_cantidad: c }) : await rpc<number>('mover_insumo', { p_insumo: mov.id, p_motivo: f.motivo, p_delta: f.motivo === 'merma' ? -Math.abs(c) : c, p_nota: f.nota });
      await recargar(); movs.recargar(); setMov(null); return `${mov.nombre}: stock ${n(stock, mov.unidad)}.`; }); }}>
      <h3>{mov.nombre}</h3>
      <label>Motivo<select name="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}><option value="compra">Compra (suma)</option><option value="merma">Merma (resta)</option><option value="ajuste">Ajuste por conteo (+ o −)</option>{!!otros.length && <option value="traspaso">Llevar a otro local</option>}</select></label>
      {motivo === 'traspaso' && <label>¿A cuál?<select name="destino">{otros.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}</select></label>}
      <label>Cantidad en {mov.unidad}<input name="cantidad" {...enCantidad()} required autoFocus /></label>
      {motivo !== 'traspaso' && <label>{motivo === 'compra' ? 'Nota (opcional)' : 'Qué pasó'}<input name="nota" maxLength={120} minLength={motivo === 'compra' ? undefined : 3} required={motivo !== 'compra'} placeholder={motivo === 'merma' ? 'Se quebró una botella' : motivo === 'ajuste' ? 'Conteo del lunes' : ''} /></label>}
      <div className="fila"><button className="b p" disabled={a.ocupado}>Guardar</button><button type="button" className="b" onClick={() => setMov(null)}>Cancelar</button></div>
    </form>}
    {admin && <form className="caja form" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => { await ok(sb.from('insumos').insert({ local_id: local, nombre: f.nombre, unidad: f.unidad, minimo: Number(f.minimo) }).select()); form.reset(); await recargar(); return 'Insumo creado. Registra una compra para cargar su stock.'; }); }}>
      <label>Nuevo insumo<input name="nombre" required maxLength={60} /></label><label>Unidad<select name="unidad"><option>ml</option><option>g</option><option>unidad</option></select></label><label>Stock mínimo<input name="minimo" {...enNumero(0)} min={0} required /></label><button className="b" disabled={a.ocupado}>Agregar insumo</button>
    </form>}
    {!!movs.datos?.length && <div className="caja tabla"><h3>Últimos movimientos</h3><table><thead><tr><th>Cuándo</th><th>Insumo</th><th>Motivo</th><th className="num">Cantidad</th><th>Quién</th></tr></thead><tbody>{movs.datos.map((m) => <tr key={m.id}><td>{fecha(m.creado)} {hora(m.creado)}</td><td>{m.nombre}</td><td>{MOTIVO[m.motivo] ?? m.motivo}{m.nota && <p className="suave">{m.nota}</p>}</td><td className="num">{m.delta > 0 ? '+' : ''}{n(m.delta, m.unidad)}</td><td>{m.quien ?? 'Automático'}</td></tr>)}</tbody></table></div>}
    <p className="suave">El stock se descuenta solo al entregar cada pedido, según la receta del producto en Carta.</p></>;
}
