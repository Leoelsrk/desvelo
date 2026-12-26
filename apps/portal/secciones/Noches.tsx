'use client';
import { mas as sumar } from '@/lib/plan';
import { clp, desdeLocal, enLocal, fecha, hora, simbolo } from 'comun';
import { useState } from 'react';
import { CampoFoto, Mini } from '@/componentes/CampoFoto';
import { PermisosEvento, useCumplimiento } from '@/componentes/Cumplimiento';
import { ConMotivo, Ctx, enPlata, Error_, leer, paraInput, useAccion, Vacio } from '@/componentes/ui';
import { borrarImagen, subirImagen } from '@/lib/imagenes';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const cerrada = (n: Fila) => !!n.cerrada_en || +new Date(n.cierra) <= Date.now();
const estado = (n: Fila) => (n.cancelada_en ? ['Cancelado', 'mal'] : cerrada(n) ? ['Cerrado', ''] : !n.publicada ? ['Borrador', 'ojo'] : +new Date(n.abre) <= Date.now() ? ['Abierto', 'ok'] : ['Publicado', 'lila']);
const mas = (f: string) => { const [dia, h] = enLocal(f).split('T'); let n = 7, d = f; do d = desdeLocal(`${sumar(dia, n)}T${h}`).toISOString(); while ((n += 7) && +new Date(d) < Date.now()); return d; }; // por calendario: respeta el cambio de hora

const ACCESOS: Record<string, string> = { abierto: 'Abierto: cualquiera compra su entrada', solicitud: 'Con solicitud: se ve en la app y tú apruebas a cada persona', invitacion: 'Solo con invitación: no aparece en la app' };

export default function Noches({ local, rol, permisos, porEvento, modulos, ir }: Ctx) {
  const ley = useCumplimiento(local, rol, permisos), verLey = rol === 'admin' || permisos.some((p) => ['papeles', 'personal', 'proveedores', 'artistas', 'planificar'].includes(p));
  const { datos, error, recargar } = useDatos(() => ok(sb.from('noches').select('*').eq('local_id', local).order('abre', { ascending: false }).limit(60)), [local], 20000);
  const pre = useDatos(() => rpc<Fila>('preventa', { p_local: local }), [local], 20000), jefe = rol === 'admin';
  const [sel, setSel] = useState<Fila | null>(null); const [foto, setFoto] = useState<File | null>(null); const [sinFoto, setSinFoto] = useState(false);
  const [cierre, setCierre] = useState<string | null>(null), previo = useDatos(() => (cierre ? rpc<Fila>('cierre_previo', { p_noche: cierre }) : Promise.resolve(null)), [cierre], 10000).datos, [acceso, setAcceso] = useState('abierto'), especiales = !modulos || modulos.includes('privados');
  const a = useAccion();
  const [sug] = useState(() => { const d = desdeLocal(`${enLocal(new Date()).slice(0, 10)}T23:00`); return { abre: d.toISOString(), cierra: new Date(+d + 5 * 36e5).toISOString() }; });
  const abrir = (n: Fila | null) => { setSel(n); setAcceso(n?.acceso ?? 'abierto'); setFoto(null); setSinFoto(false); a.setAviso(null); };

  const guardar = (f: Record<string, string>) => a.correr(async () => {
    const abre = desdeLocal(f.abre), cierra = desdeLocal(f.cierra);
    if (cierra <= abre || +cierra - +abre > 14 * 36e5) throw new Error('Revisa el horario: el cierre va después de la apertura y el evento dura hasta 14 horas.');
    const nueva = foto ? await subirImagen(local, 'eventos', foto, 1440) : null, imagen = nueva ?? (sinFoto ? null : sel!.imagen ?? null);
    const d = { nombre: f.nombre, descripcion: f.descripcion.trim(), abre, cierra, precio_entrada: Number(f.precio), publicada: !!f.publicada, imagen, ...(especiales && { acceso, nombre_publico: acceso === 'abierto' ? '' : f.nombre_publico.trim(), precio_dos: f.precio_dos === '' ? null : Number(f.precio_dos), lugar: f.lugar.trim(), lugar_zona: f.lugar_zona.trim(), lugar_desde: f.lugar_desde ? desdeLocal(f.lugar_desde) : null, discreta: !!f.discreta }) };
    if (d.precio_dos != null && d.precio_dos < d.precio_entrada) throw new Error('La entrada para dos es el total de las dos personas: no puede costar menos que una.');
    try { await ok(sel!.id ? sb.from('noches').update(d).eq('id', sel!.id).select() : sb.from('noches').insert({ ...d, local_id: local }).select()); }
    catch { borrarImagen(nueva); throw new Error('No se pudo guardar. Revisa que no se cruce con otro evento.'); }
    // Un evento repetido comparte la imagen con el original: se borra solo si nadie más la usa.
    const vieja = sel!.imagen; if (vieja && vieja !== imagen && !datos?.some((x) => x.id !== sel!.id && x.imagen === vieja)) borrarImagen(vieja);
    const creado = !sel!.id; setSel(null); setFoto(null); recargar(); return d.publicada ? (d.acceso === 'invitacion' ? 'Evento guardado. Solo lo ven tus miembros y quienes tengan tu invitación.' : creado ? 'Evento creado. Ya aparece en la app.' : 'Evento guardado. El cambio ya se ve en la app.') : 'Guardado como borrador. No se ve en la app hasta que lo publiques.';
  });
  const cerrar = (n: Fila) => a.correr(async () => {
    await rpc('cerrar_noche', { p_noche: n.id }); setCierre(null); recargar();
    const { data } = await sb.auth.getSession();
    const r = await fetch('/api/tareas', { method: 'POST', headers: { authorization: `Bearer ${data.session?.access_token}` } }).catch(() => null);
    return r?.ok ? 'Noche cerrada. Los perfiles se apagaron y las fotos del espejo se borraron.' : 'Noche cerrada y perfiles apagados. Las fotos ya no son visibles y se borran en la próxima tarea automática.';
  });
  const cancelar = (n: Fila, motivo: string) => a.correr(async () => {
    const r = await rpc<Fila>('cancelar_noche', { p_noche: n.id, p_motivo: motivo }); recargar(); pre.recargar(); scrollTo({ top: 0 });
    return [`${n.nombre} quedó cancelado.`, r.personas > 0 && `${r.personas === 1 ? '1 persona con entrada lo ve' : `${r.personas} personas con entrada lo ven`} en su app, con el motivo.`, r.pagos > 0 && `Hay ${clp(r.monto)} por devolver en Reembolsos.`, r.turnos > 0 && `Avísales a las ${r.turnos} personas con turno.`, r.artistas > 0 && 'Avísales a los artistas y revisa qué dice su contrato.'].filter(Boolean).join(' ');
  });
  /** Cuánto va vendido, con el aforo como referencia. */
  const Preventa = ({ v }: { v: Fila }) => { const p = Math.min(100, Math.round(v.total / Math.max(1, v.aforo) * 100)), partes = [v.app && `${v.app} en la app`, v.ventanilla && `${v.ventanilla} en ventanilla`, v.externas && `${v.externas} en otro sistema`, v.gratis && `${v.gratis} sin costo`, v.mesas && (v.mesas === 1 ? '1 mesa reservada' : `${v.mesas} mesas reservadas`)].filter(Boolean);
    return <div className="pila preventa"><div className="fila entre"><span><b className="cifra chica">{v.total}</b> {v.total === 1 ? 'entrada' : 'entradas'} de {v.aforo}{v.dia > 0 && <span className="suave">, {v.dia} en las últimas 24 horas</span>}</span>{v.monto != null && <span><b>{clp(v.monto)}</b>{v.mesas > 0 && <span className="suave"> con abonos de mesas</span>}</span>}</div><div className="barra-uso" role="img" aria-label={`${p}% del aforo`}><i style={{ width: `${p}%` }} /></div>{!!partes.length && <p className="suave">{partes.join(', ')}</p>}{v.total > v.aforo && <p className="aviso ojo">Hay {v.total - v.aforo} entradas más que el aforo de {v.aforo}. Se puede seguir vendiendo, el local decide.</p>}</div>; };
  const tarjeta = (n: Fila) => { const [t, c] = estado(n); return <article key={n.id} className="evento"><Mini ruta={n.imagen} alt={`Afiche de ${n.nombre}`} />
    <div className="pila crece"><div className="fila entre"><h3>{n.nombre}</h3><span className={`eti ${c}`}>{t}</span></div>
      <p>{fecha(n.abre)}, de {hora(n.abre)} a {hora(n.cierra)}. {n.precio_entrada ? `Entrada ${clp(n.precio_entrada)}` : 'Entrada liberada'}{n.precio_dos != null && `, para dos ${clp(n.precio_dos)}`}</p>{(n.acceso !== 'abierto' || n.discreta || n.lugar_desde) && <p className="fila marcas">{n.acceso !== 'abierto' && <span className="eti lila">{n.acceso === 'solicitud' ? 'Con solicitud' : 'Solo con invitación'}</span>}{n.discreta && <span className="eti lila">Discreto</span>}{n.lugar_desde && <span className="eti">{+new Date(n.lugar_desde) > Date.now() ? `Dirección desde el ${fecha(n.lugar_desde)}, ${hora(n.lugar_desde)}` : 'Dirección ya revelada'}</span>}</p>}{n.descripcion && <p className="suave">{n.descripcion}</p>}{n.cancelada_en && <p className="aviso grave">Se canceló: {n.cancelada_motivo}</p>}{!cerrada(n) && pre.datos?.[n.id] && <Preventa v={pre.datos[n.id]} />}{!cerrada(n) && <PermisosEvento e={ley?.eventos[n.id]} ver={verLey ? () => ir(`normas/${n.id}`) : undefined} />}
      <div className="fila">{!cerrada(n) && <button className="b chico" onClick={() => { abrir(n); scrollTo({ top: 0 }); }}>Editar</button>}{!cerrada(n) && n.acceso !== 'abierto' && especiales && <button className="b chico" onClick={() => ir('accesos')}>Ver solicitudes</button>}{!cerrada(n) && !n.publicada && <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('descartar_noche', { p_noche: n.id }); recargar(); return `Se eliminó el borrador ${n.nombre}.`; })}>Eliminar borrador</button>}{!porEvento && <button className="b chico" onClick={() => { abrir({ ...n, id: undefined, abre: mas(n.abre), cierra: new Date(+new Date(mas(n.abre)) + (+new Date(n.cierra) - +new Date(n.abre))).toISOString(), lugar_desde: n.lugar_desde && new Date(+new Date(n.lugar_desde) + (+new Date(mas(n.abre)) - +new Date(n.abre))).toISOString(), publicada: true }); scrollTo({ top: 0 }); }}>Repetir otra semana</button>}
        {t === 'Abierto' && rol === 'admin' && <button className="b chico rojo" aria-expanded={cierre === n.id} onClick={() => setCierre(cierre === n.id ? null : n.id)}>Cerrar noche</button>}</div>
      {jefe && !cerrada(n) && !n.cancelada_en && !(t === 'Abierto') && <div><ConMotivo texto="Cancelar evento" pregunta={`¿Por qué se cancela? Nadie podrá entrar y lo pagado queda por devolver${pre.datos?.[n.id]?.monto ? `: ${clp(pre.datos[n.id].monto)}` : ''}. La persona ve este motivo en su app. No se puede deshacer.`} motivos={['Problema con el artista', 'Falta un permiso', 'Fuerza mayor']} ocupado={a.ocupado} onHacer={(m) => cancelar(n, m)} /></div>}
      {cierre === n.id && <div className="vera"><b>¿Cerrar {n.nombre} ahora?</b>{previo && (previo.dentro + previo.ayudas + previo.pedidos > 0 ? <ul className="renglones">{previo.dentro > 0 && <li><b className="tarde">{previo.dentro === 1 ? 'Queda 1 persona adentro' : `Quedan ${previo.dentro} personas adentro`}</b></li>}{previo.ayudas > 0 && <li><b className="tarde">{previo.ayudas === 1 ? 'Hay 1 aviso de ayuda sin cerrar' : `Hay ${previo.ayudas} avisos de ayuda sin cerrar`}</b></li>}{previo.pedidos > 0 && <li><span>{previo.pedidos === 1 ? '1 pedido pagado sin entregar' : `${previo.pedidos} pedidos pagados sin entregar`}: {clp(previo.monto)} pasan a reembolso</span></li>}</ul> : <p>No queda nadie adentro ni pedidos por entregar.</p>)}<p className="suave">Puerta, barra y caja dejan de registrar. Se apagan los perfiles, vencen los likes y se borran las fotos del espejo. No se puede deshacer.</p><div className="fila"><button className="b" onClick={() => setCierre(null)}>Seguir abiertos</button><button className="b rojo" disabled={a.ocupado || !previo} onClick={() => cerrar(n)}>Confirmar cierre</button></div></div>}</div></article>; };
  const proximos = datos?.filter((n) => !cerrada(n)).reverse(), pasados = datos?.filter(cerrada);

  return <><Error_ t={error} />{!sel && !porEvento && <div><button className="b p" onClick={() => abrir({ ...sug, publicada: true })}>Crear evento</button></div>}{a.aviso}
    {sel && <div className="caja pila" key={sel.id ?? sel.abre}><h3>{sel.id ? `Editar ${sel.nombre}` : 'Evento nuevo'}</h3>
      <CampoFoto forma="alta" titulo="Afiche o foto del evento" ayuda="El mismo que usas en Instagram sirve. Sin imagen, la app dibuja uno." actual={sinFoto ? null : sel.imagen} archivo={foto} onArchivo={setFoto} onQuitar={() => setSinFoto(true)} />
      <form className="form" onSubmit={(e) => { e.preventDefault(); guardar(leer(e.currentTarget)); }}>
        <label>Nombre del evento<input name="nombre" required maxLength={80} defaultValue={sel.nombre} /></label>
        <label>Abre<input name="abre" type="datetime-local" required defaultValue={paraInput(sel.abre)} /></label><label>Cierra<input name="cierra" type="datetime-local" required defaultValue={paraInput(sel.cierra)} /></label>
        <label>Entrada ({simbolo()}, 0 es liberada)<input name="precio" {...enPlata(sel.precio_entrada ?? 0)} min={0} required /></label>
        <label className="ancho">Descripción: quién toca, código de vestir, beneficios<textarea name="descripcion" rows={3} maxLength={600} defaultValue={sel.descripcion} /></label>
        {especiales && <details className="ancho caja" open={!!(sel.id && (sel.acceso !== 'abierto' || sel.discreta || sel.precio_dos != null || sel.lugar || sel.lugar_zona || sel.lugar_desde))}><summary>Evento privado, entrada para dos o dirección secreta</summary><div className="form">
          <label className="ancho">Quién puede entrar<select value={acceso} onChange={(e) => setAcceso(e.target.value)}>{Object.entries(ACCESOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          {acceso !== 'abierto' && <><label className="ancho">Nombre para quien todavía no tiene acceso (opcional)<input name="nombre_publico" maxLength={80} defaultValue={sel.nombre_publico} placeholder="Encuentro privado" /></label><p className="suave ancho">Si lo escribes, quien no tiene acceso ve solo ese nombre, la fecha y el barrio: ni el afiche ni la descripción. {acceso === 'invitacion' ? 'Tus miembros lo ven directo. A los demás envíales una cortesía, o un enlace para que pidan acceso, desde Cortesías y códigos.' : 'Tus miembros y tus cortesías entran sin pedir aprobación.'}</p></>}
          <label>Entrada para dos, total ({simbolo()}, vacío no se ofrece)<input name="precio_dos" {...enPlata(sel.precio_dos)} min={0} /></label><label>Dirección, si es en otro lugar<input name="lugar" maxLength={160} defaultValue={sel.lugar} /></label>
          <label>Barrio o sector que se muestra antes<input name="lugar_zona" maxLength={80} defaultValue={sel.lugar_zona} /></label><label>Revelar la dirección desde (vacío se ve siempre)<input name="lugar_desde" type="datetime-local" defaultValue={sel.lugar_desde ? paraInput(sel.lugar_desde) : ''} /></label>
          <label className="lin ancho"><input type="checkbox" name="discreta" defaultChecked={sel.discreta} />Noche discreta: nadie aparece en Explorar sin elegirlo, las fotos pueden quedar tapadas hasta el match y no se usa el espejo</label></div></details>}
        <label className="lin"><input type="checkbox" name="publicada" defaultChecked={sel.publicada} />Publicar en la app</label>
        <div className="fila"><button className="b p" disabled={a.ocupado}>{sel.id ? 'Guardar cambios' : 'Crear'}</button><button type="button" className="b" onClick={() => abrir(null)}>Cancelar</button></div>
      </form></div>}
    <h2>Próximos</h2>{proximos?.length === 0 && <Vacio>No hay eventos por venir. Crea uno y aparece en la app al momento.</Vacio>}<div className="eventos">{proximos?.map(tarjeta)}</div>
    {!!pasados?.length && <><h2>Anteriores</h2><div className="eventos">{pasados.map(tarjeta)}</div></>}</>;
}
