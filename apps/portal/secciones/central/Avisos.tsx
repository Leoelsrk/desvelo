'use client';
import { useState } from 'react';
import type { CtxCentral } from '@/componentes/Central';
import { Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { nombrePais } from '@/lib/paises';
import { corta, iso } from '@/lib/plan';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const TIPOS: [string, string][] = [['novedad', 'Novedad o actualización'], ['mantencion', 'Mantención programada'], ['cobro', 'Pagos'], ['importante', 'Importante, en rojo y arriba']];
/** Mensajes que aparecen en el portal de los clientes. Cada persona los cierra una vez. */
export default function Avisos({ clientes }: CtxCentral) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('central_avisos'), []), [para, setPara] = useState('todos'), [elegidos, setElegidos] = useState<string[]>([]); const a = useAccion(), ahora = new Date().toISOString(), paises = [...new Set(clientes.map((c) => c.pais as string))];
  return <><form className="caja pila" onSubmit={(e) => { e.preventDefault(); const t = e.currentTarget, f = leer(t); a.correr(async () => {
      if (para === 'algunos' && !elegidos.length) throw new Error('Elige al menos un cliente.');
      await rpc('central_avisar', { p: { tipo: f.tipo, titulo: f.titulo, texto: f.texto, solo_admin: !f.todos_ven, clientes: para === 'algunos' ? elegidos : [], pais: para === 'pais' ? f.pais : null, hasta: f.hasta ? `${f.hasta}T23:59:59Z` : null } }); t.reset(); setElegidos([]); await recargar(); return 'Aviso enviado. Ya aparece en su portal.'; }); }}>
      <h2>Enviar un aviso</h2><div className="form"><label>Tipo<select name="tipo">{TIPOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label><label>Para quién<select value={para} onChange={(e) => setPara(e.target.value)}><option value="todos">Todos los clientes</option><option value="algunos">Solo algunos</option><option value="pais">Los de un país</option></select></label>{para === 'pais' && <label>País<select name="pais">{paises.map((p) => <option key={p} value={p}>{nombrePais(p)}</option>)}</select></label>}<label>Se quita el<input name="hasta" type="date" min={iso(new Date())} /></label></div>
      {para === 'algunos' && <fieldset className="roles"><legend>Clientes</legend>{clientes.map((c) => <label key={c.id} className="opcion"><input type="checkbox" checked={elegidos.includes(c.id)} onChange={(e) => setElegidos((x) => (e.target.checked ? [...x, c.id] : x.filter((y) => y !== c.id)))} /><span><b>{c.nombre}</b></span></label>)}</fieldset>}
      <label>Título<input name="titulo" required minLength={3} maxLength={100} placeholder="Nueva versión el lunes 4" /></label><label>Texto<textarea name="texto" required minLength={3} maxLength={1000} rows={4} /></label>
      <label className="lin"><input type="checkbox" name="todos_ven" />Que lo vea todo el equipo del local, no solo administración</label><div><button className="b p" disabled={a.ocupado}>Enviar aviso</button></div>{a.aviso}</form>
    <Error_ t={error} />{datos && (datos.length ? <section className="caja"><h2>Enviados</h2><ul className="lista-papeles normas">{datos.map((x) => { const vive = !x.hasta || x.hasta > ahora, quien = x.clientes ? x.clientes.map((i: string) => clientes.find((c) => c.id === i)?.nombre).filter(Boolean).join(', ') : x.pais ? `Clientes de ${nombrePais(x.pais)}` : 'Todos los clientes'; return <li key={x.id}><div className="fila entre"><div className="crece"><h3>{x.titulo}</h3><p className="suave">{quien}. Enviado el {corta(iso(x.desde))}. {x.vistos === 1 ? 'Lo vio 1 persona' : `Lo vieron ${x.vistos} personas`}.</p></div><span className={`eti ${vive ? 'ok' : ''}`}>{vive ? 'A la vista' : 'Terminado'}</span></div><p>{x.texto}</p>{vive && <div><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('central_quitar_aviso', { p_id: x.id }); await recargar(); })}>Quitar</button></div>}</li>; })}</ul></section> : <Vacio>Todavía no envías avisos.</Vacio>)}</>;
}
