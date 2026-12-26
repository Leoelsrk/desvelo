'use client';
import { mas as sumar } from '@/lib/plan';
import { clp, desdeLocal, enLocal, fecha, hora, simbolo } from 'comun';
import { useState } from 'react';
import { CampoFoto, Mini } from '@/componentes/CampoFoto';
import { Ctx, enPlata, Error_, leer, paraInput, useAccion, Vacio } from '@/componentes/ui';
import { borrarImagen, subirImagen } from '@/lib/imagenes';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const cerrada = (n: Fila) => !!n.cerrada_en || +new Date(n.cierra) <= Date.now();
const estado = (n: Fila) => (cerrada(n) ? ['Cerrado', ''] : !n.publicada ? ['Borrador', 'ojo'] : +new Date(n.abre) <= Date.now() ? ['Abierto', 'ok'] : ['Publicado', 'lila']);
const mas = (f: string) => { const [dia, h] = enLocal(f).split('T'); let n = 7, d = f; do d = desdeLocal(`${sumar(dia, n)}T${h}`).toISOString(); while ((n += 7) && +new Date(d) < Date.now()); return d; }; // por calendario: respeta el cambio de hora

export default function Noches({ local, rol }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('noches').select('*').eq('local_id', local).order('abre', { ascending: false }).limit(60)), [local], 20000);
  const [sel, setSel] = useState<Fila | null>(null); const [foto, setFoto] = useState<File | null>(null); const [sinFoto, setSinFoto] = useState(false);
  const [cierre, setCierre] = useState<string | null>(null);
  const a = useAccion();
  const [sug] = useState(() => { const d = desdeLocal(`${enLocal(new Date()).slice(0, 10)}T23:00`); return { abre: d.toISOString(), cierra: new Date(+d + 5 * 36e5).toISOString() }; });
  const abrir = (n: Fila | null) => { setSel(n); setFoto(null); setSinFoto(false); a.setAviso(null); };

  const guardar = (f: Record<string, string>) => a.correr(async () => {
    const abre = desdeLocal(f.abre), cierra = desdeLocal(f.cierra);
    if (cierra <= abre || +cierra - +abre > 14 * 36e5) throw new Error('Revisa el horario: el cierre va después de la apertura y el evento dura hasta 14 horas.');
    const nueva = foto ? await subirImagen(local, 'eventos', foto, 1440) : null, imagen = nueva ?? (sinFoto ? null : sel!.imagen ?? null);
    const d = { nombre: f.nombre, descripcion: f.descripcion.trim(), abre, cierra, precio_entrada: Number(f.precio), publicada: !!f.publicada, imagen };
    try { await ok(sel!.id ? sb.from('noches').update(d).eq('id', sel!.id).select() : sb.from('noches').insert({ ...d, local_id: local }).select()); }
    catch { borrarImagen(nueva); throw new Error('No se pudo guardar. Revisa que no se cruce con otro evento.'); }
    // Un evento repetido comparte la imagen con el original: se borra solo si nadie más la usa.
    const vieja = sel!.imagen; if (vieja && vieja !== imagen && !datos?.some((x) => x.id !== sel!.id && x.imagen === vieja)) borrarImagen(vieja);
    const creado = !sel!.id; setSel(null); setFoto(null); recargar(); return d.publicada ? (creado ? 'Evento creado. Ya aparece en la app.' : 'Evento guardado. El cambio ya se ve en la app.') : 'Guardado como borrador. No se ve en la app hasta que lo publiques.';
  });
  const cerrar = (n: Fila) => a.correr(async () => {
    await rpc('cerrar_noche', { p_noche: n.id }); setCierre(null); recargar();
    const { data } = await sb.auth.getSession();
    const r = await fetch('/api/tareas', { method: 'POST', headers: { authorization: `Bearer ${data.session?.access_token}` } }).catch(() => null);
    return r?.ok ? 'Noche cerrada. Los perfiles se apagaron y las fotos del espejo se borraron.' : 'Noche cerrada y perfiles apagados. Las fotos ya no son visibles y se borran en la próxima tarea automática.';
  });
  const tarjeta = (n: Fila) => { const [t, c] = estado(n); return <article key={n.id} className="evento"><Mini ruta={n.imagen} alt={`Afiche de ${n.nombre}`} />
    <div className="pila crece"><div className="fila entre"><h3>{n.nombre}</h3><span className={`eti ${c}`}>{t}</span></div>
      <p>{fecha(n.abre)}, de {hora(n.abre)} a {hora(n.cierra)}. {n.precio_entrada ? `Entrada ${clp(n.precio_entrada)}` : 'Entrada liberada'}</p>{n.descripcion && <p className="suave">{n.descripcion}</p>}
      <div className="fila">{!cerrada(n) && <button className="b chico" onClick={() => { abrir(n); scrollTo({ top: 0 }); }}>Editar</button>}<button className="b chico" onClick={() => { abrir({ ...n, id: undefined, abre: mas(n.abre), cierra: new Date(+new Date(mas(n.abre)) + (+new Date(n.cierra) - +new Date(n.abre))).toISOString(), publicada: true }); scrollTo({ top: 0 }); }}>Repetir otra semana</button>
        {t === 'Abierto' && rol === 'admin' && (cierre === n.id ? <><button className="b chico rojo" disabled={a.ocupado} onClick={() => cerrar(n)}>Confirmar cierre</button><button className="b chico" onClick={() => setCierre(null)}>Volver</button></> : <button className="b chico rojo" onClick={() => setCierre(n.id)}>Cerrar noche</button>)}</div>
      {cierre === n.id && <p className="aviso mal">Al cerrar se apagan los perfiles, vencen los likes, se borran las fotos del espejo y los pedidos sin retirar pasan a reembolso. No se puede deshacer.</p>}</div></article>; };
  const proximos = datos?.filter((n) => !cerrada(n)).reverse(), pasados = datos?.filter(cerrada);

  return <><Error_ t={error} />{!sel && <div><button className="b p" onClick={() => abrir({ ...sug, publicada: true })}>Crear evento</button></div>}{a.aviso}
    {sel && <div className="caja pila" key={sel.id ?? sel.abre}><h3>{sel.id ? `Editar ${sel.nombre}` : 'Evento nuevo'}</h3>
      <CampoFoto forma="alta" titulo="Afiche o foto del evento" ayuda="El mismo que usas en Instagram sirve. Sin imagen, la app dibuja uno." actual={sinFoto ? null : sel.imagen} archivo={foto} onArchivo={setFoto} onQuitar={() => setSinFoto(true)} />
      <form className="form" onSubmit={(e) => { e.preventDefault(); guardar(leer(e.currentTarget)); }}>
        <label>Nombre del evento<input name="nombre" required maxLength={80} defaultValue={sel.nombre} /></label>
        <label>Abre<input name="abre" type="datetime-local" required defaultValue={paraInput(sel.abre)} /></label><label>Cierra<input name="cierra" type="datetime-local" required defaultValue={paraInput(sel.cierra)} /></label>
        <label>Entrada ({simbolo()}, 0 es liberada)<input name="precio" {...enPlata(sel.precio_entrada ?? 0)} min={0} required /></label>
        <label className="ancho">Descripción: quién toca, código de vestir, beneficios<textarea name="descripcion" rows={3} maxLength={600} defaultValue={sel.descripcion} /></label>
        <label className="lin"><input type="checkbox" name="publicada" defaultChecked={sel.publicada} />Publicar en la app</label>
        <div className="fila"><button className="b p" disabled={a.ocupado}>{sel.id ? 'Guardar cambios' : 'Crear'}</button><button type="button" className="b" onClick={() => abrir(null)}>Cancelar</button></div>
      </form></div>}
    <h2>Próximos</h2>{proximos?.length === 0 && <Vacio>No hay eventos por venir. Crea uno y aparece en la app al momento.</Vacio>}<div className="eventos">{proximos?.map(tarjeta)}</div>
    {!!pasados?.length && <><h2>Anteriores</h2><div className="eventos">{pasados.map(tarjeta)}</div></>}</>;
}
