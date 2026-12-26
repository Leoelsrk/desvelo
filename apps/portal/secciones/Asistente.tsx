'use client';
import { useEffect, useRef, useState } from 'react';
import { Enviar } from '@/componentes/Operacion';
import { aplicarUna, buscarContacto, Hecho, Paso } from '@/lib/aplicar';
import { Borrador, LARGO, Propuesta, Respuesta, Turno } from '@/lib/ia';
import { nombreSeccion } from '@/lib/ia-local';
import { gruposDe } from '@/lib/permisos';
import { preguntar } from '@/lib/preguntar';
import { Fila, mensaje, rpc, useDatos } from '@/lib/supabase';
import { leerEnVoz, useVoz } from '@/lib/voz';

/** Lo que el planificador presta mientras tiene un evento abierto: sus cambios se guardan y se deshacen ahí mismo. */
export type PlanAbierto = { noche: string; nombre: string; aplicar: (l: Propuesta[]) => Promise<Paso | string>; esElUltimo: (p: Paso) => boolean; deshacer: () => Promise<unknown> };
type Globo = { de: 'yo' | 'ia'; t: string; mal?: boolean; r?: Pick<Respuesta, 'propuestas' | 'mensajes' | 'abrir'> };
type Ayuda = { local: string; nombre: string; plan: React.RefObject<PlanAbierto | null>; ir: (s: string) => void; nota: (t: string) => void };
const DEL_PLAN = ['tarjetas', 'horas', 'plan'];
const IDEAS_PLAN = ['¿Qué está en peligro y qué hago primero?', 'Revisa si falta algo importante y agrégalo', 'Calcula hielo, vasos y personal para la gente que espero', '¿Qué pasa con la plata si llega la mitad?'];

function Copiar({ t }: { t: string }) { const [r, setR] = useState('Copiar texto'); return <button className="enlace" onClick={() => navigator.clipboard.writeText(t).then(() => setR('Copiado'), () => setR('Este navegador no dejó copiar'))}>{r}</button>; }

/** Un mensaje escrito. El correo y el teléfono se buscan aquí: la IA no los ve. */
function Carta({ m }: { m: Borrador & { listo?: Paso } }) {
  const [ver, setVer] = useState(false), [listo, setListo] = useState(false), { datos: f } = useDatos(async () => (ver && m.a ? buscarContacto(m.a).catch(() => ({}) as Fila) : null), [ver]);
  return <div className="propuesta lista"><h3>{listo ? 'Quedó como enviado' : `Mensaje${m.nombre ? ` para ${m.nombre}` : ''}`}</h3>{!ver ? <><p className="suave recorta">{m.texto}</p>{!listo && <div className="fila"><button className="b p chico" onClick={() => setVer(true)}>Revisar y enviar</button></div>}</>
    : (!m.a || f) && <Enviar m={m} correo={f?.correo} telefono={f?.telefono} cerrar={() => setVer(false)} listo={m.listo && (() => { m.listo!().then(() => { setListo(true); setVer(false); }, () => {}); })} />}</div>;
}

function Cambios({ l, local, nombre, plan, ir, nota }: Ayuda & { l: Propuesta[] }) {
  const [si, setSi] = useState(() => l.map(() => true)), [va, setVa] = useState(false), [fin, setFin] = useState(''), [error, setError] = useState(''), [volver, setVolver] = useState<Paso | null>(null), [hechos, setHechos] = useState<Hecho[]>([]), elegidos = l.filter((_, i) => si[i]), n = elegidos.length;
  const aplicar = async () => {
    setVa(true); setError(''); const listos: Hecho[] = [], dePlan = elegidos.filter((p) => DEL_PLAN.includes(p.en)), devolver = async () => { for (const h of [...listos].reverse()) await h.deshacer(); };
    try {
      for (const p of elegidos.filter((x) => !DEL_PLAN.includes(x.en))) listos.push(await aplicarUna(p, local, nombre));
      if (dePlan.length) { const abierto = plan.current; if (!abierto) throw new Error('Abre ese evento en el planificador para aplicar estos cambios.'); const r = await abierto.aplicar(dePlan); if (typeof r === 'string') throw new Error(r);
        listos.push({ ir: 'planificar', deshacer: async () => { const p = plan.current; if (!p) return r(); if (!p.esElUltimo(r)) throw new Error('Hiciste otros cambios en el planificador después. Deshaz primero esos.'); return p.deshacer(); } }); }
      setHechos(listos); setVolver(() => devolver); setFin(n === 1 ? 'Cambio aplicado' : `${n} cambios aplicados`); nota(`(La persona aplicó: ${elegidos.map((x) => x.que).join('; ')}.)`); dispatchEvent(new Event('desvelo-cambio'));
    } catch (e) { await devolver().catch(() => {}); setError(`${mensaje(e)} No se aplicó nada.`); } finally { setVa(false); }
  };
  const deshacer = async () => { setVa(true); setError(''); try { await volver!(); setFin('Cambios deshechos'); setVolver(null); setHechos([]); nota('(La persona deshizo esos cambios.)'); dispatchEvent(new Event('desvelo-cambio')); } catch (e) { setError(mensaje(e)); } finally { setVa(false); } }, lugares = [...new Set(hechos.map((h) => h.ir).filter((x): x is string => !!x && x !== 'planificar'))];
  return <><div className={`propuesta ${fin ? 'lista' : ''}`}><h3>{fin || (l.length === 1 ? 'Propone 1 cambio' : `Propone ${l.length} cambios`)}</h3>
    <ul>{l.map((p, i) => <li key={i}><label><input type="checkbox" checked={si[i]} disabled={!!fin || va} onChange={(e) => setSi(si.map((x, j) => (j === i ? e.target.checked : x)))} /><span><b>{p.que}</b>{p.mas && <small>{p.mas}</small>}{p.ojo && <small className="ojo-ia">{p.ojo}</small>}</span></label></li>)}</ul>
    {error && <p className="aviso mal" role="alert">{error}</p>}
    {!fin ? <div className="fila"><button className="b p chico" disabled={!n || va} onClick={aplicar}>{va ? 'Aplicando...' : n === 1 ? 'Aplicar 1 cambio' : `Aplicar ${n} cambios`}</button><button className="b chico" disabled={va} onClick={() => { setFin('Propuesta descartada'); nota('(La persona descartó la propuesta.)'); }}>Descartar</button></div>
      : volver && <div className="fila">{lugares.map((x) => <button key={x} className="b chico" onClick={() => ir(x)}>{x.startsWith('informes/') ? 'Ver el informe' : `Ver ${nombreSeccion(x).toLowerCase()}`}</button>)}<button className="b chico" disabled={va} onClick={deshacer}>Deshacer</button></div>}</div>
    {volver && hechos.flatMap((h) => h.mensajes ?? []).map((m, i) => <Carta key={i} m={m} />)}</>;
}

/** El asistente de todo el portal. Queda montado aunque se cierre, para no perder lo hablado. */
export default function Asistente({ local, nombre, rol, permisos, abierto, cerrar, plan, ir }: { local: string; nombre: string; rol: string; permisos: string[]; abierto: boolean; cerrar: () => void; plan: React.RefObject<PlanAbierto | null>; ir: (s: string) => void }) {
  const [l, setL] = useState<Globo[]>([]), [t, setT] = useState(''), [va, setVa] = useState<AbortController | null>(null), [cupo, setCupo] = useState<Pick<Respuesta, 'usadas' | 'tope' | 'propia'> | null>(null), voz = useVoz(setT), puede = (...p: string[]) => rol === 'admin' || p.some((x) => permisos.includes(x));
  const charla = useRef<Turno[]>([]), final = useRef<HTMLDivElement>(null), caja = useRef<HTMLTextAreaElement>(null), vivo = useRef<AbortController | null>(null), evento = abierto ? plan.current : null;
  const { datos: rev } = useDatos(() => (abierto && puede('papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario') ? rpc<Fila[]>('vigilancia', { p_local: local }) : Promise.resolve([])), [local, abierto]), urge = (rev ?? []).filter((x) => x.nivel === 1);
  useEffect(() => { if (abierto && matchMedia('(min-width:1001px)').matches) caja.current?.focus({ preventScroll: true }); }, [abierto]); useEffect(() => { if (l.length) final.current?.scrollIntoView({ block: 'nearest' }); }, [l, va]); useEffect(() => () => vivo.current?.abort(), []);
  const enviar = async (x: string) => { const p = x.trim(); if (!p || vivo.current) return; voz.parar(); const c = new AbortController(); vivo.current = c; setVa(c); setT(''); setL((v) => [...v, { de: 'yo', t: p }]); charla.current.push({ de: 'yo', t: p });
    try { const r = await preguntar(local, plan.current?.noche ?? null, charla.current, c.signal), hizo = [...r.propuestas.map((q) => q.que), ...r.mensajes.map((m) => `mensaje para ${m.nombre || 'enviar'}`)]; charla.current.push({ de: 'ia', t: r.texto + (hizo.length ? `\n\nPropuse: ${hizo.join('; ')}.` : '') }); setCupo(r); setL((v) => [...v, { de: 'ia', t: r.texto + (r.omitidas ? `\n\n${r.omitidas === 1 ? 'Dejé fuera 1 cosa que no calzaba' : `Dejé fuera ${r.omitidas} cosas que no calzaban`} con los datos del local.` : ''), r }]); }
    catch (e) { charla.current.pop(); setT((v) => v || p); setL((v) => [...v, { de: 'ia', t: c.signal.aborted ? 'Lo paré.' : mensaje(e), mal: !c.signal.aborted }]); } finally { vivo.current = null; setVa(null); } };
  const ideas = evento ? IDEAS_PLAN : [!!rev?.length && 'Ayúdame con lo que está por revisar', puede('personal') && 'Necesito 5 guardias para el próximo evento', puede('proveedores') && 'Pide lo que está bajo el mínimo', puede('proveedores') && 'Llegó un pedido, regístralo', puede('numeros') && 'Escribe el informe del mes para los socios', puede('proveedores', 'personal', 'artistas') && '¿Cuánto debemos y a quién?'].filter((x): x is string => !!x);
  return <aside className="asistente" hidden={!abierto} aria-label="Asistente" onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
    <header><div><h2>Asistente</h2><p className="suave">{evento ? `Viendo ${evento.nombre}` : nombre}</p></div><button className="b chico" onClick={cerrar}>Cerrar</button></header>
    <div className="charla" role="log" aria-live="polite">
      <div className="globo-ia"><p>{evento ? `Estoy viendo ${evento.nombre} y el resto del local. ` : ''}Dime qué necesitas, hablando o escribiendo. Preparo pedidos, turnos, mensajes e informes, y registro lo que llega. Tú revisas antes de que se aplique.</p>
        {!!rev?.length && <button className="revisa-ia" onClick={() => ir('pendientes')}><b>{urge.length ? `${urge.length} ${urge.length === 1 ? 'cosa urgente' : 'cosas urgentes'} por revisar` : `${rev.length} ${rev.length === 1 ? 'cosa' : 'cosas'} por revisar`}</b><span>{(urge.length ? urge : rev).slice(0, 3).map((x) => x.que).join('. ')}</span></button>}</div>
      {l.map((g, i) => <div key={i} className={`globo-${g.de} ${g.mal ? 'mal' : ''}`}><p>{g.t}</p>{g.de === 'ia' && !g.mal && g.t.length > 120 && <div className="fila"><Copiar t={g.t} />{typeof speechSynthesis !== 'undefined' && <button className="enlace" onClick={() => leerEnVoz(g.t)}>Escuchar</button>}</div>}
        {!!g.r?.propuestas.length && <Cambios l={g.r.propuestas} {...{ local, nombre, plan, ir }} nota={(x) => charla.current.push({ de: 'nota', t: x })} />}{g.r?.mensajes.map((m, j) => <Carta key={j} m={m} />)}{!!g.r?.abrir && puedeVer(g.r.abrir, rol, permisos) && <button className="b chico" onClick={() => ir(g.r!.abrir)}>Abrir {nombreSeccion(g.r.abrir).toLowerCase()}</button>}</div>)}
      {va && <p className="globo-ia pensando">Pensando. Puede tardar medio minuto.</p>}
      {!l.length && <div className="ideas">{ideas.map((x) => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</div>}<div ref={final} /></div>
    <form onSubmit={(e) => { e.preventDefault(); enviar(t); }}><textarea ref={caja} aria-label="Pregunta o pide algo" placeholder={voz.oye ? 'Te escucho' : 'Pregunta o pide algo'} rows={2} maxLength={LARGO} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(t); } }} />
      <div className="fila botones-ia">{va ? <button type="button" className="b" onClick={() => va.abort()}>Parar</button> : <><button type="button" className={`b ${voz.oye ? 'rojo' : ''}`} aria-pressed={voz.oye} onClick={() => (voz.oye ? voz.parar() : voz.partir(t))}>{voz.oye ? 'Dejar de oír' : 'Hablar'}</button><button className="b p" disabled={!t.trim()}>Enviar</button></>}</div>
      <p className="suave">{voz.error || (cupo && !cupo.propia && cupo.usadas >= cupo.tope * .8 ? `Van ${cupo.usadas} de ${cupo.tope} preguntas de este mes. ` : '') + 'Puede equivocarse. Revisa antes de aplicar.'}</p></form></aside>;
}
const puedeVer = (s: string, rol: string, permisos: string[]) => mias(rol, permisos).has(s);
const mias = (rol: string, permisos: string[]) => new Set(gruposDe(rol, permisos).flatMap((g) => g[1].map((x) => x[0])));
