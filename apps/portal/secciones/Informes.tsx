'use client';
import { fecha } from 'comun';
import { useEffect, useState } from 'react';
import { Enviar } from '@/componentes/Operacion';
import { Ctx, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { bajar, planilla } from '@/lib/bajar';
import { BLOQUES, cifrasAjenas, enSimple, enTexto, PARA, PERIODOS, rango, tablas } from '@/lib/informes';
import { iso } from '@/lib/plan';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

/** El informe como lo lee la otra persona: primero en palabras y después las tablas. */
function Hoja({ i, local }: { i: Fila; local: string }) {
  const ajenas = i.texto ? cifrasAjenas(i.texto, i.datos) : [];
  return <article className="caja informe" aria-label={i.titulo}><header><h2>{i.titulo}</h2><p>{local}, {rango(i as any)}{i.para ? `. Para ${i.para.toLowerCase()}` : ''}</p></header>
    <ul className="frases">{enSimple(i.datos, i.bloques).map((x) => <li key={x}>{x}</li>)}</ul>
    {i.texto && <p className="comentario">{i.texto}</p>}{!!ajenas.length && <p className="aviso info no-imprime">Revisa {ajenas.length === 1 ? 'esta cifra' : 'estas cifras'} del comentario antes de compartirlo: {ajenas.join(', ')}. No {ajenas.length === 1 ? 'sale' : 'salen'} tal cual en los datos de estas fechas.</p>}
    {tablas(i.datos, i.bloques).map((t) => <section key={t.titulo}><h3>{t.titulo}</h3>{!t.filas.length ? <p className="suave">{t.vacio}</p> : <div className="tabla"><table><thead><tr>{t.cabezas.map((c, k) => <th key={k} className={k ? 'num' : ''}>{c}</th>)}</tr></thead><tbody>{t.filas.map((f, k) => <tr key={k}>{f.map((v, j) => <td key={j} className={j ? 'num' : ''}>{v}</td>)}</tr>)}</tbody>{t.total && <tfoot><tr>{t.total.map((v, j) => <td key={j} className={j ? 'num' : ''}>{v}</td>)}</tr></tfoot>}</table></div>}{t.nota && !!t.filas.length && <p className="suave">{t.nota}</p>}</section>)}
    <p className="suave">Hecho con los datos de Desvelo el {fecha(i.creado ?? new Date())}.</p></article>;
}

export default function Informes({ local, lugares, rol, permisos, ir }: Ctx) {
  const lista = useDatos(() => ok(sb.from('informes').select('*').eq('local_id', local).order('creado', { ascending: false }).limit(60)), [local]), nombre = lugares.find((l) => l.id === local)?.nombre ?? '', puede = (p: string) => rol === 'admin' || permisos.includes(p);
  const [cual, setCual] = useState(''), [nuevo, setNuevo] = useState<string | null>(null), [per, setPer] = useState(PERIODOS()[0]), [partes, setPartes] = useState<string[]>([]), [mandar, setMandar] = useState(false), [quitar, setQuitar] = useState(false); const a = useAccion();
  useEffect(() => { const f = () => setCual(location.hash.split('/')[1] ?? ''); f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); useEffect(() => { setMandar(false); setQuitar(false); }, [cual]);
  const VER: Record<string, boolean> = { gastos: puede('personal') || puede('proveedores') || puede('artistas'), personal: puede('personal'), inventario: puede('inventario'), permisos: puede('papeles') }, hay = BLOQUES.filter(([k]) => VER[k] ?? true);
  const i = (lista.datos as Fila[] | undefined)?.find((x) => x.id === cual), previa = useDatos(async () => (nuevo !== null ? rpc<Fila>('informe_datos', { p_local: local, p_desde: per[1], p_hasta: per[2] }) : null), [local, nuevo !== null, per[1], per[2]]);
  const partir = (p: string) => { setNuevo(p); setPartes((PARA.find((x) => x[0] === p)?.[1] ?? []).filter((k) => hay.some((h) => h[0] === k))); a.setAviso(null); };
  if (!lista.datos) return <Error_ t={lista.error} />;
  if (i) return <><div className="fila no-imprime"><button className="b" onClick={() => ir('informes')}>Volver</button><button className="b p" onClick={() => print()}>Imprimir o guardar en PDF</button><button className="b" onClick={() => setMandar(!mandar)}>Enviar</button><button className="b" onClick={() => bajar(new Blob([planilla(tablas(i.datos, i.bloques).flatMap((t) => [[t.titulo], t.cabezas, ...t.filas, ...(t.total ? [t.total] : []), []]))], { type: 'text/csv;charset=utf-8' }), `informe-${i.desde}.csv`)}>Bajar para Excel</button>
      {quitar ? <button className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('informes').delete().eq('id', i.id).select()); lista.recargar(); ir('informes'); return 'Informe eliminado.'; })}>Confirmar</button> : <button className="b rojo" onClick={() => setQuitar(true)}>Eliminar</button>}</div>{a.aviso}
    {mandar && <Enviar m={{ asunto: `${i.titulo}, ${nombre}`, texto: enTexto(i, nombre) }} cerrar={() => setMandar(false)} />}<Hoja i={i} local={nombre} /></>;
  return <><Error_ t={lista.error} />{a.aviso}
    {nuevo === null ? <div className="caja pila"><div><h3>Informe nuevo</h3><p className="suave">¿Quién lo va a leer? Con eso se eligen las partes, y después puedes cambiarlas.</p></div><div className="fila">{PARA.map(([p]) => <button key={p} className="b" onClick={() => partir(p)}>{p}</button>)}<button className="b" onClick={() => partir('')}>Otra persona</button></div></div>
      : <form className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { if (!partes.length) throw new Error('Elige al menos una parte.'); const id = await rpc<string>('guardar_informe', { p_local: local, p_datos: { titulo: f.titulo, para: f.para ?? nuevo, desde: per[1], hasta: per[2], bloques: partes, texto: f.texto.trim() } }); await lista.recargar(); setNuevo(null); ir(`informes/${id}`); }); }}>
        <h3 className="ancho">Informe {nuevo ? `para ${nuevo.toLowerCase()}` : 'nuevo'}</h3><label>Título<input name="titulo" required maxLength={120} defaultValue={`Cómo va ${nombre}`} /></label>{!nuevo && <label>Para quién<input name="para" maxLength={60} /></label>}
        <label>Fechas<select value={per[0]} onChange={(e) => setPer(PERIODOS().find((x) => x[0] === e.target.value) ?? ['Otras fechas', per[1], per[2]])}>{PERIODOS().map(([n]) => <option key={n}>{n}</option>)}<option>Otras fechas</option></select></label>{per[0] === 'Otras fechas' && <><label>Desde<input type="date" value={per[1]} max={iso(new Date())} onChange={(e) => e.target.value && setPer([per[0], e.target.value, per[2] < e.target.value ? e.target.value : per[2]])} /></label><label>Hasta<input type="date" value={per[2]} min={per[1]} onChange={(e) => e.target.value && setPer([per[0], per[1], e.target.value])} /></label></>}
        <fieldset className="roles ancho"><legend>Qué lleva</legend>{hay.map(([k, n, x]) => <label key={k} className="opcion"><input type="checkbox" checked={partes.includes(k)} onChange={(e) => setPartes(e.target.checked ? [...partes, k] : partes.filter((y) => y !== k))} /><span><b>{n}</b><small>{x}</small></span></label>)}</fieldset>
        <label className="ancho">Comentario (opcional)<textarea name="texto" rows={4} maxLength={8000} placeholder="Qué pasó y qué viene, en tus palabras. También puedes pedirle al asistente que lo escriba." /></label>
        <div className="fila ancho"><button className="b p" disabled={a.ocupado || !partes.length}>Guardar informe</button><button type="button" className="b" onClick={() => setNuevo(null)}>Cancelar</button></div></form>}
    {nuevo !== null && <><Error_ t={previa.error} />{previa.datos && !previa.error && !!partes.length && <Hoja i={{ titulo: 'Así se ve', para: '', desde: per[1], hasta: per[2], bloques: partes, datos: previa.datos }} local={nombre} />}</>}
    {nuevo === null && (!(lista.datos as Fila[]).length ? <Vacio>Aquí quedan los informes guardados, con las cifras del día en que se hicieron.</Vacio> : <ul className="caja lista-papeles">{(lista.datos as Fila[]).map((x) => <li key={x.id}><div className="fila entre"><div className="crece"><h3>{x.titulo}</h3><p className="suave">{[x.para, rango(x as any), `hecho el ${fecha(x.creado)}`].filter(Boolean).join(', ')}</p></div><button className="b chico" onClick={() => ir(`informes/${x.id}`)}>Abrir</button></div></li>)}</ul>)}
    <p className="suave">Las cifras las calcula Desvelo y quedan guardadas como estaban ese día. Sirven para informar y decidir: no reemplazan la contabilidad.</p></>;
}
