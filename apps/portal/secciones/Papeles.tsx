'use client';
import { useState } from 'react';
import { FotoPrivada, Ctx, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { bajar } from '@/lib/bajar';
import { subirPapel } from '@/lib/imagenes';
import { corta, estadoPapel, HABITUALES, iso, recordatorio } from '@/lib/plan';
import { Fila, ok, sb, urlFoto, useDatos } from '@/lib/supabase';

const pdf = (r: string) => r.endsWith('.pdf');
/** El enlace dura un minuto: se pide al tocar y se abre con un segundo toque, porque Safari bloquea lo que se abre solo. */
function AbrirPdf({ ruta }: { ruta: string }) { const [u, setU] = useState(''); return u ? <a className="b chico p" href={u} target="_blank" rel="noreferrer" onClick={() => setTimeout(() => setU(''), 500)}>Abrir ahora</a> : <button className="b chico" onClick={async () => setU(await urlFoto(ruta, 'papeles') ?? '')}>Preparar PDF</button>; }

/** Patentes, resoluciones y fotos de seguridad: qué hay, qué falta y qué vence. */
export default function Papeles({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('papeles').select('*').eq('local_id', local).order('nombre')), [local], 60000);
  const [sel, setSel] = useState<Fila | null>(null), [arch, setArch] = useState<File | null>(null), [ver, setVer] = useState(''), [mostrar, setMostrar] = useState(false), [quitar, setQuitar] = useState(false); const a = useAccion();
  const lista = [...(datos ?? [])].sort((x, y) => estadoPapel(x)[2] - estadoPapel(y)[2] || (x.vence ?? '9').localeCompare(y.vence ?? '9')), faltan = HABITUALES.filter(([n]) => !datos?.some((p: Fila) => p.nombre.toLowerCase() === n.toLowerCase()));
  const abrir = (p: Fila | null) => { setSel(p); setArch(null); setQuitar(false); a.setAviso(null); if (p) scrollTo({ top: 0 }); };
  const borrar = (r?: string | null) => { if (r) sb.storage.from('papeles').remove([r]).catch(() => {}); };
  const guardar = (f: Record<string, string>) => a.correr(async () => {
    const nuevo = arch ? await subirPapel(local, arch) : null, d = { nombre: f.nombre.trim(), detalle: f.detalle.trim(), a_cargo: f.a_cargo.trim(), estado: f.estado, vence: f.vence || null, avisar_dias: Number(f.avisar), archivo: nuevo ?? sel!.archivo ?? null };
    try { await ok(sel!.id ? sb.from('papeles').update(d).eq('id', sel!.id).select() : sb.from('papeles').insert({ ...d, local_id: local }).select()); } catch (e) { borrar(nuevo); throw e; }
    if (nuevo) borrar(sel!.archivo); setSel(null); setArch(null); recargar(); return 'Papel guardado.';
  });
  const sumar = (l: [string, string][]) => a.correr(async () => { for (const [nombre, detalle] of l) await ok(sb.from('papeles').insert({ local_id: local, nombre, detalle }).select()); recargar(); return l.length === 1 ? `${l[0][0]} quedó en la lista como pendiente.` : `Se agregaron ${l.length} papeles como pendientes. Ahora marca los que ya tienes.`; });
  if (!datos) return <Error_ t={error} />;
  if (mostrar) { const con = lista.filter((p) => p.archivo); return <><div className="fila entre no-imprime"><p className="suave">Para mostrar en una fiscalización. Pasa hacia abajo.</p><button className="b" onClick={() => setMostrar(false)}>Volver a la lista</button></div>
    {!con.length && <Vacio>Todavía no hay fotos guardadas. Edita un papel y súbele su foto.</Vacio>}<div className="fotos papeles">{con.map((p) => <figure key={p.id} className="caja pila"><div><h3>{p.nombre}</h3><p className="suave">{p.vence ? `${p.vence < iso(new Date()) ? 'Venció' : 'Vence'} el ${corta(p.vence)}. ` : ''}Archivo del {corta(iso(p.archivo_en))}.</p></div>{pdf(p.archivo) ? <AbrirPdf ruta={p.archivo} /> : <FotoPrivada ruta={p.archivo} alt={p.nombre} cubo="papeles" />}</figure>)}</div></>; }
  const n = (e: string) => lista.filter((p) => estadoPapel(p)[1] === e).length;
  return <><Error_ t={error} />{!sel && <div className="fila"><button className="b p" onClick={() => abrir({})}>Agregar papel</button>{!!lista.length && <button className="b" onClick={() => setMostrar(true)}>Mostrar en una fiscalización</button>}</div>}{a.aviso}
    {sel && <form className="caja form" key={sel.id ?? sel.nombre ?? 'nuevo'} onSubmit={(e) => { e.preventDefault(); guardar(leer(e.currentTarget)); }}><h3 className="ancho">{sel.id ? `Editar ${sel.nombre}` : 'Papel nuevo'}</h3>
      <label>Nombre<input name="nombre" required maxLength={80} defaultValue={sel.nombre} placeholder="Patente de alcoholes" /></label>
      <label>Cómo está<select name="estado" defaultValue={sel.estado ?? 'listo'}><option value="falta">Falta</option><option value="tramite">En trámite</option><option value="listo">Lo tengo</option></select></label>
      <label>Vence el (vacío si no vence)<input name="vence" type="date" defaultValue={sel.vence ?? ''} /></label>
      <label>Avisar antes<select name="avisar" defaultValue={sel.avisar_dias ?? 30}>{[7, 15, 30, 60, 90].map((d) => <option key={d} value={d}>{d} días</option>)}</select></label>
      <label>Persona a cargo<input name="a_cargo" maxLength={40} defaultValue={sel.a_cargo} /></label>
      <label className="ancho">Nota (opcional)<textarea name="detalle" rows={2} maxLength={400} defaultValue={sel.detalle} placeholder="Dónde está el original, número, a quién llamar" /></label>
      <div className="ancho fila"><label className="b chico archivo">{sel.archivo || arch ? 'Cambiar foto o PDF' : 'Subir foto o PDF'}<input type="file" accept="image/*,application/pdf" aria-label="Foto o PDF" onChange={(e) => { const f = e.target.files?.[0]; if (f) setArch(f); }} /></label><span className="suave crece">{arch ? `${arch.name}. Se sube al guardar.` : sel.archivo ? `Guardado el ${corta(iso(sel.archivo_en))}` : 'Solo lo ve quien administra los papeles.'}</span></div>
      <div className="fila ancho"><button className="b p" disabled={a.ocupado}>Guardar</button><button type="button" className="b" onClick={() => abrir(null)}>Cancelar</button>{sel.id && (quitar ? <button type="button" className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('papeles').delete().eq('id', sel.id).select()); borrar(sel.archivo); setSel(null); recargar(); return 'Papel eliminado.'; })}>Eliminar también su archivo</button> : <button type="button" className="b rojo" onClick={() => setQuitar(true)}>Eliminar</button>)}</div></form>}
    {!!lista.length && <div className="caja cuentas"><div><b>{n('ok')}<small> de {lista.length}</small></b><span>al día</span></div><div><b>{n('ojo')}</b><span>por vencer o en trámite</span></div><div><b>{n('mal')}</b><span>vencidos o que faltan</span></div></div>}
    {!lista.length && <Vacio>Anota aquí los papeles del local. Desvelo te avisa antes de que venzan y los tienes a mano si llega una fiscalización.</Vacio>}
    {!!lista.length && <ul className="caja lista-papeles">{lista.map((p) => { const [t, c] = estadoPapel(p); return <li key={p.id}><div className="fila entre"><div className="crece"><h3>{p.nombre}</h3><p className="suave">{[p.vence && c === 'ok' && `Vence el ${corta(p.vence)}`, p.a_cargo && `A cargo de ${p.a_cargo}`, p.detalle].filter(Boolean).join('. ') || 'Sin más datos'}</p></div><span className={`eti ${c}`}>{t}</span></div>
      <div className="fila">{p.archivo && (pdf(p.archivo) ? <AbrirPdf ruta={p.archivo} /> : <button className="b chico" aria-expanded={ver === p.id} onClick={() => setVer(ver === p.id ? '' : p.id)}>{ver === p.id ? 'Ocultar foto' : 'Ver foto'}</button>)}<button className="b chico" onClick={() => abrir(p)}>Editar</button>{p.vence && <button className="b chico" onClick={() => bajar(recordatorio(p), 'recordatorio.ics')}>Llevar a mi calendario</button>}</div>
      {ver === p.id && p.archivo && <div className="papel-foto"><FotoPrivada ruta={p.archivo} alt={p.nombre} cubo="papeles" /></div>}</li>; })}</ul>}
    {!!faltan.length && <section className="caja pila"><div><h3>Papeles que suele tener un local nocturno</h3><p className="suave">Es una ayuda para partir. Tu municipio y tu contador pueden pedir otros, confírmalo con ellos.</p></div><div className="fila">{faltan.map((h) => <button key={h[0]} className="b chico" disabled={a.ocupado} onClick={() => sumar([h])}>+ {h[0]}</button>)}</div>{faltan.length > 2 && <div><button className="b" disabled={a.ocupado} onClick={() => sumar(faltan)}>Agregar todos</button></div>}</section>}
    <p className="suave">Desvelo avisa, no bloquea: un papel vencido no impide abrir ni vender. Los avisos se ven al entrar aquí y en el resumen. Para que tu teléfono te avise solo, llévalos a tu calendario.</p></>;
}
