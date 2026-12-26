'use client';
import { CATEGORIAS, clp, simbolo } from 'comun';
import { useState } from 'react';
import { CampoFoto, Mini } from '@/componentes/CampoFoto';
import { Ctx, enCantidad, enPlata, Error_, leer, useAccion } from '@/componentes/ui';
import { borrarImagen, subirImagen } from '@/lib/imagenes';
import { leerCarta } from '@/lib/lista';
import { Fila, ok, sb, useDatos } from '@/lib/supabase';

export default function Carta({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('productos').select('*, recetas(insumo_id, cantidad, insumos(nombre, unidad))').eq('local_id', local).order('categoria').order('nombre')), [local]);
  const ins = useDatos(() => ok(sb.from('insumos').select('id,nombre,unidad').eq('local_id', local).order('nombre')), [local]);
  const [sel, setSel] = useState<Fila | null>(null); const [cat, setCat] = useState('Tragos'); const [foto, setFoto] = useState<File | null>(null); const [sinFoto, setSinFoto] = useState(false);
  const [ver, setVer] = useState('Todo'); const [pegar, setPegar] = useState<string | null>(null);
  const a = useAccion();
  const abrir = (p: Fila | null) => { setSel(p); setCat(p?.categoria ?? 'Tragos'); setFoto(null); setSinFoto(false); setPegar(null); a.setAviso(null); };
  const p = sel?.id ? datos?.find((x) => x.id === sel.id) ?? sel : sel;
  const puede = cat === 'Tragos' || cat === 'Cervezas';
  const lineas = leerCarta(pegar ?? ''), buenas = lineas.filter((l) => l.dato), malas = lineas.filter((l) => l.error);
  const guardar = (f: Record<string, string>) => a.correr(async () => {
    const nueva = foto ? await subirImagen(local, 'carta', foto, 900) : null, imagen = nueva ?? (sinFoto ? null : p!.imagen ?? null);
    const d = { nombre: f.nombre, descripcion: f.descripcion, categoria: cat, precio: Number(f.precio), con_alcohol: puede && !!f.con_alcohol, activo: !!f.activo, imagen, sku: f.sku.trim() || null };
    let r: Fila;
    try { r = p!.id ? await ok(sb.from('productos').update(d).eq('id', p!.id).select().single()) : await ok(sb.from('productos').insert({ ...d, local_id: local }).select().single()); }
    catch (e) { borrarImagen(nueva); throw e; }
    if (p!.imagen && p!.imagen !== imagen) borrarImagen(p!.imagen);
    setFoto(null); setSinFoto(false); await recargar(); setSel(r); return p!.id ? 'Producto guardado. El cambio ya se ve en la app.' : 'Producto creado. Agrega su receta para descontar inventario.';
  });
  const cargar = () => a.correr(async () => {
    const hay = new Set(datos?.map((x) => x.nombre.toLowerCase())), nuevos = buenas.map((l) => l.dato!).filter((d) => !hay.has(d.nombre.toLowerCase()) && hay.add(d.nombre.toLowerCase()));
    for (const d of nuevos) await ok(sb.from('productos').insert({ ...d, local_id: local }).select());
    setPegar(null); recargar(); const rep = buenas.length - nuevos.length;
    return `${nuevos.length === 1 ? '1 producto cargado' : `${nuevos.length} productos cargados`}.${rep ? ` ${rep} ya ${rep === 1 ? 'estaba' : 'estaban'} en la carta.` : ''}`;
  });
  return <><Error_ t={error} />
    <div className="fila"><button className="b p" onClick={() => abrir({})}>Agregar producto</button><button className="b" onClick={() => { abrir(null); setPegar(pegar === null ? '' : null); }}>Cargar varios desde Excel</button></div>{a.aviso}
    {pegar !== null && <div className="caja pila"><h3>Copia tu carta desde Excel y pégala aquí</h3><p className="suave">Una línea por producto, con las columnas en este orden: nombre, categoría, precio y descripción. Las categorías son {CATEGORIAS.join(', ')}. Las fotos se agregan después, una por una.</p>
      <label>Productos<textarea rows={7} value={pegar} onChange={(e) => setPegar(e.target.value)} placeholder={'Piscola; Tragos; 4500; Pisco y bebida cola\nBebida en lata; Sin alcohol; 2000'} /></label>
      {malas.slice(0, 5).map((l, i) => <p key={i} className="aviso ojo">“{l.texto}”: {l.error}</p>)}
      <div className="fila"><button className="b p" disabled={!buenas.length || a.ocupado} onClick={cargar}>{buenas.length ? `Cargar ${buenas.length} ${buenas.length === 1 ? 'producto' : 'productos'}` : 'Cargar productos'}</button><button className="b" onClick={() => setPegar(null)}>Cancelar</button></div></div>}
    {p && <div className="caja pila" key={p.id ?? 'nuevo'}><h3>{p.id ? p.nombre : 'Producto nuevo'}</h3>
      <CampoFoto titulo="Foto del producto" ayuda="Es opcional. Sin foto, la app muestra un dibujo." actual={sinFoto ? null : p.imagen} archivo={foto} onArchivo={setFoto} onQuitar={() => setSinFoto(true)} />
      <form className="form" onSubmit={(e) => { e.preventDefault(); guardar(leer(e.currentTarget)); }}>
        <label>Nombre<input name="nombre" required maxLength={60} defaultValue={p.nombre} /></label><label>Descripción<input name="descripcion" maxLength={120} defaultValue={p.descripcion} /></label>
        <label>Categoría<select value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Precio ({simbolo()})<input name="precio" {...enPlata(p.precio)} min={enPlata(1).defaultValue} required /></label>
        <label>Código en tu otro sistema (opcional)<input name="sku" maxLength={40} defaultValue={p.sku ?? ''} /></label>
        {puede && <label className="lin"><input type="checkbox" name="con_alcohol" defaultChecked={p.con_alcohol ?? true} />Contiene alcohol</label>}
        <label className="lin"><input type="checkbox" name="activo" defaultChecked={p.activo ?? true} />En la carta</label>
        <div className="fila"><button className="b p" disabled={a.ocupado}>Guardar</button><button type="button" className="b" onClick={() => abrir(null)}>Cerrar</button></div>
      </form>
      {p.id && <><h3>Receta por unidad</h3>
        {(p.recetas ?? []).map((r: Fila) => <div key={r.insumo_id} className="fila entre" style={{ maxWidth: 420 }}><span>{r.insumos.nombre}: {r.cantidad} {r.insumos.unidad}</span><button className="b chico" onClick={() => a.correr(async () => { await ok(sb.from('recetas').delete().eq('producto_id', p.id).eq('insumo_id', r.insumo_id).select()); recargar(); })}>Quitar</button></div>)}
        <form className="form" style={{ maxWidth: 560 }} onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => { await ok(sb.from('recetas').upsert({ producto_id: p.id, insumo_id: f.insumo, cantidad: Number(f.cantidad) }).select()); form.reset(); recargar(); }); }}>
          <label>Insumo<select name="insumo" required>{ins.datos?.map((i) => <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>)}</select></label><label>Cantidad<input name="cantidad" {...enCantidad()} min="0,01" required /></label><button className="b" disabled={a.ocupado}>Agregar a la receta</button></form></>}
    </div>}
    <div className="opciones" role="group" aria-label="Categoría">{['Todo', ...CATEGORIAS].map((c) => <button key={c} aria-pressed={ver === c} onClick={() => setVer(c)}>{c}</button>)}</div>
    <div className="caja tabla"><table><thead><tr><th>Producto</th><th>Categoría</th><th className="num">Precio</th><th>Receta</th><th>Estado</th><th /></tr></thead><tbody>
      {datos?.filter((x) => ver === 'Todo' || x.categoria === ver).map((x) => <tr key={x.id}><td><div className="con-mini"><Mini ruta={x.imagen} /><div><b>{x.nombre}</b><p className="suave">{x.descripcion}</p></div></div></td><td>{x.categoria}</td><td className="num">{clp(x.precio)}</td><td className="suave">{x.recetas.map((r: Fila) => `${r.cantidad} ${r.insumos.unidad} ${r.insumos.nombre}`).join(', ') || 'Sin receta'}</td>
        <td><span className={`eti ${!x.activo ? '' : x.pausado ? 'mal' : 'ok'}`}>{!x.activo ? 'Oculto' : x.pausado ? 'Pausado' : 'A la venta'}</span></td><td><button className="b chico" onClick={() => { abrir(x); scrollTo({ top: 0 }); }}>Editar</button></td></tr>)}
    </tbody></table></div></>;
}
