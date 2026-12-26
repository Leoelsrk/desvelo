'use client';
import { advertenciaAlcohol, CATEGORIAS, desdeLocal, fecha, hora } from 'comun';
import { useState } from 'react';
import { Ctx, Error_, leer, paraInput, useAccion } from '@/componentes/ui';
import { Fila, ok, sb, useDatos } from '@/lib/supabase';

const TIPOS: Record<string, string> = { promocion: 'Promoción', especial: 'Especial de la casa', descuento: 'Descuento', campana: 'Campaña de marca' };
const EST: Record<string, [string, string]> = { borrador: ['Borrador', ''], revision: ['Revisión legal', 'ojo'], activa: ['Activa', 'ok'], pausada: ['Pausada', ''] };

export default function Promos({ local, rol }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('promociones').select('*, productos(nombre)').eq('local_id', local).order('creado', { ascending: false })), [local]);
  const prod = useDatos(() => ok(sb.from('productos').select('id,nombre,con_alcohol').eq('local_id', local).eq('activo', true).order('nombre')), [local]);
  const [tipo, setTipo] = useState('promocion'); const [aplica, setAplica] = useState(''); const [alc, setAlc] = useState(false);
  const [sug] = useState(() => ({ desde: paraInput(new Date()), hasta: paraInput(new Date(Date.now() + 6 * 36e5)) }));
  const a = useAccion();
  const conAlcohol = alc || aplica === 'Tragos' || aplica === 'Cervezas' || !!prod.datos?.find((p) => p.id === aplica)?.con_alcohol;
  const cambiar = (p: Fila, c: Fila) => a.correr(async () => { await ok(sb.from('promociones').update(c).eq('id', p.id).select()); recargar(); });

  return <><Error_ t={error} />{a.aviso}
    <div className="caja tabla"><table><thead><tr><th>Promoción</th><th>Vigencia</th><th>Beneficio</th><th>Estado</th><th /></tr></thead><tbody>
      {datos?.map((p) => <tr key={p.id}><td><b>{p.titulo}</b><p className="suave">{TIPOS[p.tipo]}{p.marca && ` de ${p.marca}`}, {p.productos?.nombre ?? p.categoria ?? 'toda la carta'}</p></td><td>{fecha(p.desde)} {hora(p.desde)}<br />a {fecha(p.hasta)} {hora(p.hasta)}</td>
        <td>{[p.descuento_pct && `${p.descuento_pct}% de descuento`, p.likes_bono && `+${p.likes_bono} likes por pedido`].filter(Boolean).join(' y ') || 'Solo difusión'}</td>
        <td><span className={`eti ${+new Date(p.hasta) < Date.now() ? '' : EST[p.estado][1]}`}>{+new Date(p.hasta) < Date.now() ? 'Terminó' : EST[p.estado][0]}</span></td>
        <td><div className="fila">{p.estado === 'activa' ? <button className="b chico" onClick={() => cambiar(p, { estado: 'pausada' })}>Pausar</button>
          : rol !== 'admin' ? <span className="suave">La activa administración</span> : p.tipo === 'campana' && !p.revision_legal ? <button className="b chico" onClick={() => cambiar(p, { revision_legal: true, estado: 'activa' })}>Revisión legal lista, activar</button>
          : <button className="b chico" onClick={() => cambiar(p, { estado: 'activa' })}>Activar</button>}</div></td></tr>)}
    </tbody></table></div>
    <form className="caja form" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => {
      const cat = CATEGORIAS.includes(aplica);
      await ok(sb.from('promociones').insert({ local_id: local, tipo, titulo: f.titulo, descripcion: f.descripcion, marca: tipo === 'campana' ? f.marca : null, desde: desdeLocal(f.desde), hasta: desdeLocal(f.hasta),
        producto_id: aplica && !cat ? aplica : null, categoria: cat ? aplica : null, descuento_pct: Number(f.descuento), likes_bono: conAlcohol ? 0 : Number(f.bono), promueve_alcohol: conAlcohol, estado: tipo === 'campana' ? 'revision' : 'borrador' }).select());
      form.reset(); setAplica(''); setAlc(false); recargar(); return tipo === 'campana' ? 'Campaña creada en revisión legal.' : rol === 'admin' ? 'Promoción creada como borrador. Actívala cuando quieras.' : 'Promoción creada. Administración la revisa y la activa.'; }); }}>
      <h3 style={{ gridColumn: '1/-1' }}>Nueva promoción</h3>
      <label>Tipo<select value={tipo} onChange={(e) => setTipo(e.target.value)}>{Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label>Título<input name="titulo" required maxLength={80} /></label>
      {tipo === 'campana' && <label>Marca<input name="marca" required maxLength={60} /></label>}
      <label>Descripción<input name="descripcion" maxLength={240} /></label>
      <label>Aplica a<select value={aplica} onChange={(e) => setAplica(e.target.value)}><option value="">Toda la carta</option><optgroup label="Categorías">{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</optgroup><optgroup label="Productos">{prod.datos?.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</optgroup></select></label>
      <label>Desde<input name="desde" type="datetime-local" required defaultValue={sug.desde} /></label><label>Hasta<input name="hasta" type="datetime-local" required defaultValue={sug.hasta} /></label>
      <label>Descuento (%)<input name="descuento" type="number" min={0} max={100} defaultValue={0} required /></label>
      <label>Likes extra por pedido<input key={String(conAlcohol)} name="bono" type="number" min={0} max={10} defaultValue={0} disabled={conAlcohol} required /></label>
      <label className="lin"><input type="checkbox" checked={conAlcohol} onChange={(e) => setAlc(e.target.checked)} />Muestra o promueve alcohol</label>
      <button className="b p" disabled={a.ocupado}>Crear</button>
    </form>
    <p className="suave">Lo que promueve alcohol se publica con la advertencia “{advertenciaAlcohol()}” y no puede dar likes extra. El bono siempre queda dentro del tope de la noche.</p></>;
}
