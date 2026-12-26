'use client';
import { useEffect, useRef, useState } from 'react';
import { LARGO, Propuesta, Respuesta, Turno } from '@/lib/ia';
import { preguntar } from '@/lib/preguntar';
import { mensaje } from '@/lib/supabase';

type Paso = () => Promise<unknown>;
/** Aplica propuestas en el evento. Devuelve cómo deshacerlas, o el texto del error. */
export type Aplicar = (l: Propuesta[]) => Promise<Paso | string>;
type Globo = { de: 'yo' | 'ia'; t: string; mal?: boolean; propuestas?: Propuesta[] };
const IDEAS = ['¿Qué está en peligro y qué hago primero?', 'Revisa si falta algo importante y agrégalo', 'Calcula hielo, vasos y personal para la gente que espero', '¿Qué cambió esta semana?', '¿Qué pasa con la plata si llega la mitad?', 'Escribe el informe de avance para los socios'];

function Cambios({ l, aplicar, cima, deshacer, nota }: { l: Propuesta[]; aplicar: Aplicar; cima: Paso | undefined; deshacer: () => void; nota: (t: string) => void }) {
  const [si, setSi] = useState(() => l.map(() => true)), [va, setVa] = useState(false), [fin, setFin] = useState(''), [error, setError] = useState(''), [paso, setPaso] = useState<Paso | null>(null), elegidos = l.filter((_, i) => si[i]), n = elegidos.length;
  return <div className={`propuesta ${fin ? 'lista' : ''}`}><h3>{fin || (l.length === 1 ? 'Propone 1 cambio' : `Propone ${l.length} cambios`)}</h3>
    <ul>{l.map((p, i) => <li key={i}><label><input type="checkbox" checked={si[i]} disabled={!!fin || va} onChange={(e) => setSi(si.map((x, j) => (j === i ? e.target.checked : x)))} /><span><b>{p.que}</b>{p.mas && <small>{p.mas}</small>}</span></label></li>)}</ul>
    {error && <p className="aviso mal" role="alert">{error}</p>}
    {!fin ? <div className="fila"><button className="b p chico" disabled={!n || va} onClick={async () => { setVa(true); setError(''); const r = await aplicar(elegidos); setVa(false); if (typeof r === 'string') return setError(r); setPaso(() => r); setFin(n === 1 ? 'Cambio aplicado' : `${n} cambios aplicados`); nota(`(La persona aplicó: ${elegidos.map((x) => x.que).join('; ')}.)`); }}>{va ? 'Aplicando...' : n === 1 ? 'Aplicar 1 cambio' : `Aplicar ${n} cambios`}</button><button className="b chico" disabled={va} onClick={() => { setFin('Propuesta descartada'); nota('(La persona descartó la propuesta.)'); }}>Descartar</button></div>
      : paso && paso === cima && <button className="b chico" onClick={() => { deshacer(); setFin('Cambios deshechos'); setPaso(null); nota('(La persona deshizo esos cambios.)'); }}>Deshacer</button>}</div>;
}

function Copiar({ t }: { t: string }) { const [r, setR] = useState('Copiar texto'); return <button className="enlace" onClick={() => navigator.clipboard.writeText(t).then(() => setR('Copiado'), () => setR('Este navegador no dejó copiar'))}>{r}</button>; }

/** Conversación al costado del planificador. Queda montada aunque se cierre, para no perder lo hablado. */
export default function Asistente({ noche, nombre, abierto, cerrar, ...resto }: { noche: string; nombre: string; abierto: boolean; cerrar: () => void; aplicar: Aplicar; cima: Paso | undefined; deshacer: () => void }) {
  const [l, setL] = useState<Globo[]>([]), [t, setT] = useState(''), [va, setVa] = useState<AbortController | null>(null), [cupo, setCupo] = useState<Pick<Respuesta, 'usadas' | 'tope'> | null>(null);
  const charla = useRef<Turno[]>([]), final = useRef<HTMLDivElement>(null), caja = useRef<HTMLTextAreaElement>(null), vivo = useRef<AbortController | null>(null);
  useEffect(() => { if (abierto) caja.current?.focus({ preventScroll: true }); }, [abierto]); useEffect(() => { final.current?.scrollIntoView({ block: 'nearest' }); }, [l, va]); useEffect(() => () => vivo.current?.abort(), []);
  const enviar = async (x: string) => { const p = x.trim(); if (!p || vivo.current) return; const c = new AbortController(); vivo.current = c; setVa(c); setT(''); setL((v) => [...v, { de: 'yo', t: p }]); charla.current.push({ de: 'yo', t: p });
    try { const r = await preguntar(noche, charla.current, c.signal); charla.current.push({ de: 'ia', t: r.texto + (r.propuestas.length ? `\n\nPropuse: ${r.propuestas.map((q) => q.que).join('; ')}.` : '') }); setCupo(r); setL((v) => [...v, { de: 'ia', t: r.texto + (r.omitidas ? `\n\n${r.omitidas === 1 ? 'Dejé fuera 1 cambio que no calzaba' : `Dejé fuera ${r.omitidas} cambios que no calzaban`} con los datos del evento.` : ''), propuestas: r.propuestas }]); }
    catch (e) { charla.current.pop(); setT((v) => v || p); setL((v) => [...v, { de: 'ia', t: c.signal.aborted ? 'Lo paré.' : mensaje(e), mal: !c.signal.aborted }]); } finally { vivo.current = null; setVa(null); } };
  return <aside className="asistente" hidden={!abierto} aria-label="Asistente" onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
    <header><div><h2>Asistente</h2><p className="suave">Solo lo ve administración</p></div><button className="b chico" onClick={cerrar}>Cerrar</button></header>
    <div className="charla" role="log" aria-live="polite">
      <p className="globo-ia">Estoy viendo {nombre}. Puedo ordenar tareas, calcular insumos y turnos, revisar la plata y escribir informes. Propongo los cambios y tú decides cuáles se aplican.</p>
      {l.map((g, i) => <div key={i} className={`globo-${g.de} ${g.mal ? 'mal' : ''}`}><p>{g.t}</p>{g.de === 'ia' && g.t.length > 260 && <Copiar t={g.t} />}{!!g.propuestas?.length && <Cambios l={g.propuestas} nota={(x) => charla.current.push({ de: 'nota', t: x })} {...resto} />}</div>)}
      {va && <p className="globo-ia pensando">Pensando. Puede tardar medio minuto.</p>}
      {!l.length && <div className="ideas">{IDEAS.map((x) => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</div>}<div ref={final} /></div>
    <form onSubmit={(e) => { e.preventDefault(); enviar(t); }}><textarea ref={caja} aria-label="Pregunta o pide algo" placeholder="Pregunta o pide algo" rows={2} maxLength={LARGO} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(t); } }} />{va ? <button type="button" className="b" onClick={() => va.abort()}>Parar</button> : <button className="b p" disabled={!t.trim()}>Enviar</button>}
      <p className="suave">{cupo && cupo.usadas >= cupo.tope * .8 ? `Van ${cupo.usadas} de ${cupo.tope} preguntas de este mes. ` : ''}Puede equivocarse. Revisa antes de aplicar.</p></form></aside>;
}
