'use client';
import { useEffect, useRef, useState } from 'react';
import { Resultado } from '@/componentes/Dimension';
import Inscribir from '@/componentes/Inscribir';
import { Enviar } from '@/componentes/Operacion';
import type { Hecho, Paso } from '@/lib/aplicar';
import { Borrador, LARGO, Propuesta, Respuesta, Turno } from '@/lib/ia';
import { Fila, mensaje, useDatos } from '@/lib/supabase';
import { leerEnVoz, useVoz } from '@/lib/voz';

/** Lo que cambia entre el asistente de un local y el de la central. `aplicar` va sumando a `listos` lo que ya hizo, para poder devolverlo si algo falla. */
export type Oficio = {
  sub: string; saludo: string; revisar?: React.ReactNode; ideas: string[]; preguntar: (charla: Turno[], signal: AbortSignal) => Promise<Respuesta>; aplicar: (l: Propuesta[], listos: Hecho[]) => Promise<void>;
  contacto: (a: [string, string]) => Promise<Fila>; rotulo: (s: string) => string; ir: (s: string) => void; puedeVer?: (s: string) => boolean;
};
type Globo = { de: 'yo' | 'ia'; t: string; mal?: boolean; r?: Pick<Respuesta, 'propuestas' | 'mensajes' | 'abrir' | 'calculos'> };

function Copiar({ t }: { t: string }) { const [r, setR] = useState('Copiar texto'); return <button className="enlace" onClick={() => navigator.clipboard.writeText(t).then(() => setR('Copiado'), () => setR('Este navegador no dejó copiar'))}>{r}</button>; }

/** Un mensaje escrito. El correo y el teléfono se buscan aquí: la IA no los ve. */
function Carta({ m, o }: { m: Borrador & { listo?: Paso }; o: Oficio }) {
  const [ver, setVer] = useState(false), [listo, setListo] = useState(false), { datos: f } = useDatos(async () => (ver && m.a ? o.contacto(m.a).catch(() => ({}) as Fila) : null), [ver]);
  return <div className="propuesta lista"><h3>{listo ? 'Quedó como enviado' : `Mensaje${m.nombre ? ` para ${m.nombre}` : ''}`}</h3>{!ver ? <><p className="suave recorta">{m.texto}</p>{!listo && <div className="fila"><button className="b p chico" onClick={() => setVer(true)}>Revisar y enviar</button></div>}</>
    : (!m.a || f) && <Enviar m={m} correo={f?.correo} telefono={f?.telefono} cerrar={() => setVer(false)} listo={m.listo && (() => { m.listo!().then(() => { setListo(true); setVer(false); }, () => {}); })} />}</div>;
}

function Cambios({ l, o, nota }: { l: Propuesta[]; o: Oficio; nota: (t: string) => void }) {
  const [si, setSi] = useState(() => l.map(() => true)), [va, setVa] = useState(false), [fin, setFin] = useState(''), [error, setError] = useState(''), [volver, setVolver] = useState<Paso | null>(null), [hechos, setHechos] = useState<Hecho[]>([]), elegidos = l.filter((_, i) => si[i]), n = elegidos.length;
  const aplicar = async () => {
    setVa(true); setError(''); const listos: Hecho[] = [], devolver = async () => { for (const h of [...listos].reverse()) await h.deshacer(); };
    try {
      await o.aplicar(elegidos, listos);
      setHechos(listos); setVolver(() => devolver); setFin(n === 1 ? 'Cambio aplicado' : `${n} cambios aplicados`); nota(`(La persona aplicó: ${elegidos.map((x) => x.que).join('; ')}.)`); dispatchEvent(new Event('desvelo-cambio'));
    } catch (e) { await devolver().catch(() => {}); setError(`${mensaje(e)} No se aplicó nada.`); } finally { setVa(false); }
  };
  const deshacer = async () => { setVa(true); setError(''); try { await volver!(); setFin('Cambios deshechos'); setVolver(null); setHechos([]); nota('(La persona deshizo esos cambios.)'); dispatchEvent(new Event('desvelo-cambio')); } catch (e) { setError(mensaje(e)); } finally { setVa(false); } }, lugares = [...new Set(hechos.map((h) => h.ir).filter((x): x is string => !!x && x !== 'planificar'))];
  return <><div className={`propuesta ${fin ? 'lista' : ''}`}><h3>{fin || (l.length === 1 ? 'Propone 1 cambio' : `Propone ${l.length} cambios`)}</h3>
    <ul>{l.map((p, i) => <li key={i}><label><input type="checkbox" checked={si[i]} disabled={!!fin || va} onChange={(e) => setSi(si.map((x, j) => (j === i ? e.target.checked : x)))} /><span><b>{p.que}</b>{p.mas && <small>{p.mas}</small>}{p.ojo && <small className="ojo-ia">{p.ojo}</small>}</span></label>{p.calculo && <details className="ver-calculo"><summary>Ver el cálculo</summary><Resultado c={p.calculo} /></details>}</li>)}</ul>
    {error && <p className="aviso mal" role="alert">{error}</p>}
    {!fin ? <div className="fila"><button className="b p chico" disabled={!n || va} onClick={aplicar}>{va ? 'Aplicando...' : n === 1 ? 'Aplicar 1 cambio' : `Aplicar ${n} cambios`}</button><button className="b chico" disabled={va} onClick={() => { setFin('Propuesta descartada'); nota('(La persona descartó la propuesta.)'); }}>Descartar</button></div>
      : volver && <div className="fila">{lugares.map((x) => <button key={x} className="b chico" onClick={() => o.ir(x)}>{o.rotulo(x)}</button>)}<button className="b chico" disabled={va} onClick={deshacer}>Deshacer</button></div>}</div>
    {volver && hechos.flatMap((h) => (h.codigo ? [h.codigo] : [])).map((c) => <Inscribir key={c.enlace} {...c} />)}
    {volver && hechos.flatMap((h) => h.mensajes ?? []).map((m, i) => <Carta key={i} m={m} o={o} />)}</>;
}

/** La conversación con el asistente. Queda montada aunque se cierre, para no perder lo hablado. */
export default function Charla({ o, abierto, cerrar }: { o: Oficio; abierto: boolean; cerrar: () => void }) {
  const [l, setL] = useState<Globo[]>([]), [t, setT] = useState(''), [va, setVa] = useState<AbortController | null>(null), [cupo, setCupo] = useState<Pick<Respuesta, 'usadas' | 'tope' | 'propia'> | null>(null), voz = useVoz(setT);
  const charla = useRef<Turno[]>([]), final = useRef<HTMLDivElement>(null), caja = useRef<HTMLTextAreaElement>(null), vivo = useRef<AbortController | null>(null);
  useEffect(() => { if (abierto && matchMedia('(min-width:1001px)').matches) caja.current?.focus({ preventScroll: true }); }, [abierto]); useEffect(() => { if (l.length) final.current?.scrollIntoView({ block: 'nearest' }); }, [l, va]); useEffect(() => () => vivo.current?.abort(), []);
  const enviar = async (x: string) => { const p = x.trim(); if (!p || vivo.current) return; voz.parar(); const c = new AbortController(); vivo.current = c; setVa(c); setT(''); setL((v) => [...v, { de: 'yo', t: p }]); charla.current.push({ de: 'yo', t: p });
    try { const r = await o.preguntar(charla.current, c.signal), hizo = [...r.propuestas.map((q) => q.que), ...r.mensajes.map((m) => `mensaje para ${m.nombre || 'enviar'}`), ...(r.calculos ?? []).map((c) => `cálculo para ${c.m.personas} personas, sin guardar`)]; charla.current.push({ de: 'ia', t: r.texto + (hizo.length ? `\n\nPropuse: ${hizo.join('; ')}.` : '') }); setCupo(r); setL((v) => [...v, { de: 'ia', t: r.texto + (r.omitidas ? `\n\n${r.omitidas === 1 ? 'Dejé fuera 1 cosa que no calzaba' : `Dejé fuera ${r.omitidas} cosas que no calzaban`} con los datos.` : ''), r }]); }
    catch (e) { charla.current.pop(); setT((v) => v || p); setL((v) => [...v, { de: 'ia', t: c.signal.aborted ? 'Lo paré.' : mensaje(e), mal: !c.signal.aborted }]); } finally { vivo.current = null; setVa(null); } };
  return <aside className="asistente" hidden={!abierto} aria-label="Asistente" onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
    <header><div><h2>Asistente</h2><p className="suave">{o.sub}</p></div><button className="b chico" onClick={cerrar}>Cerrar</button></header>
    <div className="charla" role="log" aria-live="polite">
      <div className="globo-ia"><p>{o.saludo}</p>{o.revisar}</div>
      {l.map((g, i) => <div key={i} className={`globo-${g.de} ${g.mal ? 'mal' : ''}`}><p>{g.t}</p>{g.de === 'ia' && !g.mal && g.t.length > 120 && <div className="fila"><Copiar t={g.t} />{typeof speechSynthesis !== 'undefined' && <button className="enlace" onClick={() => leerEnVoz(g.t)}>Escuchar</button>}</div>}
        {g.r?.calculos?.map((c, j) => <div key={`c${j}`} className="propuesta lista"><h3>Para {c.m.personas.toLocaleString('es-CL')} personas</h3><Resultado c={c} /></div>)}{!!g.r?.propuestas.length && <Cambios l={g.r.propuestas} o={o} nota={(x) => charla.current.push({ de: 'nota', t: x })} />}{g.r?.mensajes.map((m, j) => <Carta key={j} m={m} o={o} />)}{!!g.r?.abrir && (o.puedeVer?.(g.r.abrir) ?? true) && <button className="b chico" onClick={() => o.ir(g.r!.abrir)}>{o.rotulo(g.r.abrir)}</button>}</div>)}
      {va && <p className="globo-ia pensando">Pensando. Puede tardar medio minuto.</p>}
      {!l.length && <div className="ideas">{o.ideas.map((x) => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</div>}<div ref={final} /></div>
    <form onSubmit={(e) => { e.preventDefault(); enviar(t); }}><textarea ref={caja} aria-label="Pregunta o pide algo" placeholder={voz.oye ? 'Te escucho' : 'Pregunta o pide algo'} rows={2} maxLength={LARGO} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(t); } }} />
      <div className="fila botones-ia">{va ? <button type="button" className="b" onClick={() => va.abort()}>Parar</button> : <><button type="button" className={`b ${voz.oye ? 'rojo' : ''}`} aria-pressed={voz.oye} onClick={() => (voz.oye ? voz.parar() : voz.partir(t))}>{voz.oye ? 'Dejar de oír' : 'Hablar'}</button><button className="b p" disabled={!t.trim()}>Enviar</button></>}</div>
      <p className="suave">{voz.error || (cupo && !cupo.propia && cupo.usadas >= cupo.tope * .8 ? `Van ${cupo.usadas} de ${cupo.tope} preguntas de este mes. ` : '') + 'Puede equivocarse. Revisa antes de aplicar.'}</p></form></aside>;
}
