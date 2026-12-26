'use client';
import { fecha, hace, hora } from 'comun';
import { useEffect, useState } from 'react';
import { Icono } from '@/componentes/iconos';
import { Ctx, Dato, Error_, FotoPrivada, useAccion, Vacio } from '@/componentes/ui';
import { ponerTurno, prepararSonido, sonar, useAlarma, usePantallaEncendida, useTurno } from '@/lib/alarma';
import { Fila, rpc, sb, useDatos } from '@/lib/supabase';

const RESULTADOS = ['Se conversó y quedó bien', 'Se acompañó a la persona', 'Se retiró a alguien del local', 'Atención de salud', 'Se llamó a Carabineros', 'Falsa alarma'];
const activa = (x: Fila) => ['abierta', 'en_camino', 'llego'].includes(x.estado);
const lapso = (iso: string) => hace(iso).replace('recién', 'un momento');
const dura = (s: number | null | undefined) => (s === null || s === undefined ? '—' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
const titulo = (x: Fila) => (x.puesto ? `${x.puesto} pide seguridad` : `${x.nombre ?? 'Una persona'} pidió ayuda`);

/** Encender el sonido y anotarse de turno. Hace falta un toque: sin él, el navegador no deja sonar. */
function Turno({ local, zonas, jefe }: { local: string; zonas: Fila[]; jefe: boolean }) {
  const t = useTurno(), mio = t?.local === local ? t : null, [zona, setZona] = useState(mio?.zona ?? ''), [cambia, setCambia] = useState(false), a = useAccion();
  const [abre, setAbre] = useState(!jefe);
  usePantallaEncendida(!!mio);
  useEffect(() => {
    if (!mio) return; addEventListener('pointerdown', prepararSonido);
    const f = () => rpc('turno_seguridad', { p_local: local, p_activo: true, p_zona: mio.zona || null }).catch(() => {}); f(); const i = setInterval(f, 25000);
    return () => { clearInterval(i); removeEventListener('pointerdown', prepararSonido); };
  }, [mio, local]);
  const empezar = () => { prepararSonido(); ponerTurno({ local, zona }); setCambia(false); sonar(1); };
  const donde = <div className="opciones" role="group" aria-label="Dónde vas a estar">{zonas.map((z) => <button key={z.id} aria-pressed={zona === z.nombre} onClick={() => setZona(zona === z.nombre ? '' : z.nombre)}>{z.nombre}</button>)}</div>;
  if (mio && !cambia) return <section className="caja fila entre de-turno"><span className="fila"><i className="vivo" /><b>De turno{mio.zona ? ` en ${mio.zona}` : ''}</b></span><span className="fila"><button className="b chico" onClick={() => { prepararSonido(); sonar(); }}>Probar sonido</button><button className="b chico" onClick={() => setCambia(true)}>Cambiar zona</button><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { ponerTurno(null); await rpc('turno_seguridad', { p_local: local, p_activo: false }); })}>Terminar turno</button></span></section>;
  if (!abre) return <section className="caja fila entre"><p className="suave">¿También quieres recibir los avisos en este equipo, con sonido?</p><button className="b chico" onClick={() => setAbre(true)}>Ponerme de turno</button></section>;
  return <section className="caja pila empezar"><h2>{mio ? '¿Dónde estás ahora?' : 'Empieza tu turno'}</h2>{!mio && <p>Cuando alguien pida ayuda, este equipo suena y vibra hasta que alguien vaya.</p>}<p className="suave">Tu zona, para que administración sepa dónde estás. No es obligatorio.</p>{donde}
    <button className="b si grande" onClick={empezar}>{mio ? 'Guardar zona' : 'Empezar turno'}</button><p className="suave">Deja esta pantalla abierta y el volumen alto. Si bloqueas el teléfono o abres otra aplicación, no suena.</p></section>;
}

function Aviso({ x, jefe, hacer, ocupado }: { x: Fila; jefe: boolean; hacer: (x: Fila, p: Fila, t?: string) => void; ocupado: boolean }) {
  const [cierra, setCierra] = useState(false), [res, setRes] = useState(''), [nota, setNota] = useState(''), [susp, setSusp] = useState(false);
  const voy = x.voy_yo, libre = x.estado === 'abierta';
  return <article className={`caja aviso-ayuda ${x.estado}`}>
    <div className="quien-pide">{x.foto && <FotoPrivada ruta={x.foto} alt={`Foto de ${x.nombre}`} />}
      <div className="pila"><div><h2>{titulo(x)}</h2><p className="zona">{x.zona ?? 'No indicó zona'}</p><p>Hace {lapso(x.creado)}{x.avisos > 1 ? `, avisó ${x.avisos} veces` : ''}{x.pedida_por ? `, avisó ${x.pedida_por}` : ''}</p></div>
        {x.motivo && <p className="motivo">{x.motivo}</p>}{x.sena && <p>Se reconoce por: <b>{x.sena}</b></p>}
        {x.sobre && <div className="fila sobre">{x.sobre.foto && <FotoPrivada ruta={x.sobre.foto} alt={`Foto de ${x.sobre.nombre}`} />}<p><span>Dice que le molesta</span><b>{x.sobre.nombre ?? 'una cuenta eliminada'}</b></p></div>}</div></div>
    {!libre && <p className="estado-va"><Icono n="escudo" />{voy ? (x.estado === 'llego' ? 'Estás con la persona' : 'Vas en camino. La persona ya lo sabe.') : x.estado === 'llego' ? `${x.va} está con la persona` : `Va ${x.va}`}</p>}
    {cierra ? <div className="pila"><p><b>¿Cómo terminó?</b></p><div className="opciones resultados" role="group" aria-label="Cómo terminó">{RESULTADOS.map((r) => <button key={r} aria-pressed={res === r} onClick={() => setRes(r)}>{r}</button>)}</div>
        <label>Nota para administración, opcional<textarea rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} /></label>
        {x.sobre && !x.sobre.suspendido && <label className="lin"><input type="checkbox" checked={susp} onChange={(e) => setSusp(e.target.checked)} />Suspender a {x.sobre.nombre} de la app. Administración puede levantarlo en Moderación.</label>}
        <div className="fila"><button className="b" onClick={() => setCierra(false)}>Volver</button><button className="b p grande crece" disabled={ocupado || !res} onClick={() => hacer(x, { p_paso: 'cerrar', p_resultado: res, p_nota: nota, p_suspender: susp }, 'Aviso cerrado.')}>Cerrar aviso</button></div></div>
      : <div className="fila acciones">{libre && <button className="b si grande crece" disabled={ocupado} onClick={() => hacer(x, { p_paso: 'voy' })}>Voy yo</button>}
        {voy && x.estado === 'en_camino' && <><button className="b si grande crece" disabled={ocupado} onClick={() => hacer(x, { p_paso: 'llegue' })}>Llegué</button><button className="b grande" disabled={ocupado} onClick={() => hacer(x, { p_paso: 'soltar' }, 'Quedó libre para que vaya otra persona.')}>Ya no puedo ir</button></>}
        {(x.estado === 'llego' || (!voy && !libre) || (libre && jefe)) && <button className={`b grande ${x.estado === 'llego' ? 'p crece' : ''}`} onClick={() => setCierra(true)}>Cerrar aviso</button>}</div>}
  </article>;
}

export default function Seguridad({ local, rol }: Ctx) {
  const jefe = rol === 'admin', { datos, error, recargar } = useDatos(() => rpc<Fila[]>('ayudas_local', { p_local: local }), [local], 5000);
  const { datos: r, recargar: otra } = useDatos(() => rpc<Fila>('seguridad_resumen', { p_local: local }), [local], 15000), zonas = useDatos(() => rpc<Fila>('ayudas_alerta', { p_local: local }).then((x) => x.zonas as Fila[]), [local]).datos ?? [];
  const a = useAccion(), t = useTurno(), abiertas = datos?.filter(activa) ?? [], cerradas = datos?.filter((x) => !activa(x)) ?? [];
  useAlarma(t?.local === local ? abiertas.filter((x) => x.estado === 'abierta').map((x) => x.id + x.avisado_en).join() : '');
  useEffect(() => {
    const c = sb.channel('ayudas').on('postgres_changes', { event: '*', schema: 'public', table: 'ayudas', filter: `local_id=eq.${local}` }, () => { recargar(); }).subscribe();
    return () => { sb.removeChannel(c); };
  }, [local, recargar]);
  const sinVer = abiertas.some((x) => !x.visto);
  useEffect(() => { if (sinVer && !document.hidden) rpc('ayudas_vistas', { p_local: local }).catch(() => {}); }, [sinVer, local]);
  const hacer = (x: Fila, p: Fila, bien?: string) => a.correr(async () => { try { await rpc('atender_ayuda', { p_ayuda: x.id, ...p }); } finally { recargar(); otra(); } return bien; });
  return <><Error_ t={error} />
    {!abiertas.length && <Turno local={local} zonas={zonas} jefe={jefe} />}{a.aviso}
    {abiertas.map((x) => <Aviso key={x.id} x={x} jefe={jefe} hacer={hacer} ocupado={a.ocupado} />)}
    {!!abiertas.length && <Turno local={local} zonas={zonas} jefe={jefe} />}
    {datos && !abiertas.length && <Vacio>Nadie está pidiendo ayuda. Cuando pase, aparece aquí con la zona y la foto de la persona.</Vacio>}
    {jefe && r && <>
      {r.urgentes > 0 && <a className="pendiente urgente" href="#moderacion"><Icono n="ojo" /><span><b>{r.urgentes === 1 ? 'Una denuncia urgente por revisar' : `${r.urgentes} denuncias urgentes por revisar`}</b><span>Alguien se sintió inseguro o cree que hay un menor de edad</span></span></a>}
      <div className="datos"><Dato t="Avisos de esta noche" v={r.noche.total} n={r.noche.falsas ? `y ${r.noche.falsas} sin querer` : undefined} /><Dato t="Demora en ir" v={dura(r.noche.seg_camino)} n="promedio de esta noche" /><Dato t="Demora en llegar" v={dura(r.noche.seg_llegada)} n="promedio de esta noche" /></div>
      <div className="dos-cajas"><section className="caja pila"><h3>De turno ahora</h3>{r.turno.length ? <ul className="pila lista">{r.turno.map((x: Fila, i: number) => <li key={i} className="fila entre"><span><b>{x.nombre}</b><span className="suave">{x.zona ?? 'Sin zona fija'}, desde las {hora(x.desde)}</span></span><span className={`eti ${x.ocupado ? 'ojo' : 'ok'}`}>{x.ocupado ? 'Atendiendo' : 'Disponible'}</span></li>)}</ul>
          : <p className="aviso ojo">No hay nadie de turno. Los avisos llegan igual a Puerta, Barra y aquí, pero nadie de seguridad tiene la pantalla abierta.</p>}
          <p className="suave">Cada guardia entra desde su teléfono en la dirección de tu portal terminada en /seguridad. Se inscribe en <a href="#equipo">Equipo y permisos</a>.</p></section>
        <section className="caja pila"><h3>Dónde piden ayuda</h3>{r.zonas.length ? <ul className="ranking">{r.zonas.map((z: Fila) => <li key={z.zona}><div className="fila entre"><span>{z.zona}</span><b>{z.n}</b></div><div className="riel"><div style={{ width: `${(100 * z.n) / r.zonas[0].n}%` }} /></div></li>)}</ul> : <p className="suave">Aparece con el primer aviso.</p>}</section></div></>}
    {!!cerradas.length && <section className="caja pila"><h3>Avisos cerrados</h3><div className="tabla"><table><thead><tr><th>Hora</th><th>Quién y dónde</th><th>Cómo terminó</th>{jefe && <th className="num">Llegaron en</th>}</tr></thead><tbody>{cerradas.map((x) => <tr key={x.id}><td>{hora(x.creado)}</td><td><b>{x.puesto ?? x.nombre ?? 'Cuenta eliminada'}</b><br /><span className="suave">{x.zona ?? 'Sin zona'}{x.motivo ? `, ${x.motivo.toLowerCase()}` : ''}</span></td>
      <td>{x.estado === 'anulada' ? 'La persona avisó que está bien' : x.resultado ?? 'Cerrado'}{x.cerro && <><br /><span className="suave">Lo cerró {x.cerro}</span></>}{x.nota && <p className="suave">{x.nota}</p>}</td>{jefe && <td className="num">{dura(x.llego_en ? Math.round((+new Date(x.llego_en) - +new Date(x.creado)) / 1000) : null)}</td>}</tr>)}</tbody></table></div></section>}
    {jefe && r && r.historial.length > 1 && <section className="caja pila"><h3>Eventos anteriores</h3><div className="tabla"><table><thead><tr><th>Noche</th><th className="num">Avisos</th><th className="num">Llegaron en</th><th className="num">Personas retiradas</th></tr></thead><tbody>{r.historial.map((h: Fila) => <tr key={h.abre}><td>{h.noche}, {fecha(h.abre)}</td><td className="num">{h.total}</td><td className="num">{dura(h.seg_llegada)}</td><td className="num">{h.retirados}</td></tr>)}</tbody></table></div></section>}
  </>;
}
