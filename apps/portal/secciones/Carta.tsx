'use client';
import { CATEGORIAS, clp } from 'comun';
import { useState } from 'react';
import { Ctx, Error_, leer, useAccion } from '@/componentes/ui';
import { Fila, ok, sb, useDatos } from '@/lib/supabase';

export default function Carta({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('productos').select('*, recetas(insumo_id, cantidad, insumos(nombre, unidad))').eq('local_id', local).order('categoria').order('nombre')), [local]);
  const ins = useDatos(() => ok(sb.from('insumos').select('id,nombre,unidad').eq('local_id', local).order('nombre')), [local]);
  const [sel, setSel] = useState<Fila | null>(null); const [cat, setCat] = useState('Tragos');
  const a = useAccion();
  const abrir = (p: Fila | null) => { setSel(p); setCat(p?.categoria ?? 'Tragos'); };
  const p = sel?.id ? datos?.find((x) => x.id === sel.id) ?? sel : sel;
  const puede = cat === 'Tragos' || cat === 'Cervezas';
  return <><Error_ t={error} />{a.aviso}
    <div><button className="b p" onClick={() => abrir({})}>Agregar producto</button></div>
    {p && <div className="caja pila" key={p.id ?? 'nuevo'}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => {
        const d = { nombre: f.nombre, descripcion: f.descripcion, categoria: cat, precio: Number(f.precio), con_alcohol: puede && !!f.con_alcohol, activo: !!f.activo };
        const r = p.id ? await ok(sb.from('productos').update(d).eq('id', p.id).select().single()) : await ok(sb.from('productos').insert({ ...d, local_id: local }).select().single());
        await recargar(); setSel(r); return p.id ? 'Producto guardado.' : 'Producto creado. Agrega su receta para descontar inventario.'; }); }}>
        <label>Nombre<input name="nombre" required maxLength={60} defaultValue={p.nombre} /></label><label>Descripción<input name="descripcion" maxLength={120} defaultValue={p.descripcion} /></label>
        <label>Categoría<select value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Precio ($)<input name="precio" type="number" min={1} required defaultValue={p.precio} /></label>
        {puede && <label className="lin"><input type="checkbox" name="con_alcohol" defaultChecked={p.con_alcohol ?? true} />Contiene alcohol</label>}
        <label className="lin"><input type="checkbox" name="activo" defaultChecked={p.activo ?? true} />En la carta</label>
        <div className="fila"><button className="b p" disabled={a.ocupado}>Guardar</button><button type="button" className="b" onClick={() => abrir(null)}>Cerrar</button></div>
      </form>
      {p.id && <><h3>Receta por unidad</h3>
        {(p.recetas ?? []).map((r: Fila) => <div key={r.insumo_id} className="fila entre" style={{ maxWidth: 420 }}><span>{r.insumos.nombre}: {r.cantidad} {r.insumos.unidad}</span><button className="b chico" onClick={() => a.correr(async () => { await ok(sb.from('recetas').delete().eq('producto_id', p.id).eq('insumo_id', r.insumo_id).select()); recargar(); })}>Quitar</button></div>)}
        <form className="form" style={{ maxWidth: 560 }} onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => { await ok(sb.from('recetas').upsert({ producto_id: p.id, insumo_id: f.insumo, cantidad: Number(f.cantidad) }).select()); form.reset(); recargar(); }); }}>
          <label>Insumo<select name="insumo" required>{ins.datos?.map((i) => <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>)}</select></label><label>Cantidad<input name="cantidad" type="number" step="any" min={0.01} required /></label><button className="b" disabled={a.ocupado}>Agregar a la receta</button></form></>}
    </div>}
    <div className="caja tabla"><table><thead><tr><th>Producto</th><th>Categoría</th><th className="num">Precio</th><th>Receta</th><th>Estado</th><th /></tr></thead><tbody>
      {datos?.map((x) => <tr key={x.id}><td><b>{x.nombre}</b><p className="suave">{x.descripcion}</p></td><td>{x.categoria}</td><td className="num">{clp(x.precio)}</td><td className="suave">{x.recetas.map((r: Fila) => `${r.cantidad} ${r.insumos.unidad} ${r.insumos.nombre}`).join(', ') || 'Sin receta'}</td>
        <td><span className={`eti ${!x.activo ? '' : x.pausado ? 'mal' : 'ok'}`}>{!x.activo ? 'Oculto' : x.pausado ? 'Pausado' : 'A la venta'}</span></td><td><button className="b chico" onClick={() => abrir(x)}>Editar</button></td></tr>)}
    </tbody></table></div></>;
}
