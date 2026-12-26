'use client';
import { useEffect, useRef, useState } from 'react';
import { Resultado } from '@/componentes/Dimension';
import Inscribir from '@/componentes/Inscribir';
import { Enviar } from '@/componentes/Operacion';
import type { Hecho, Paso } from '@/lib/aplicar';
import { Borrador, LARGO, Propuesta, Respuesta, Turno } from '@/lib/ia';
import { Fila, mensaje, useDatos } from '@/lib/supabase';
import { ordenDe } from '@/lib/ordenes';
import { disponible, sinIa } from '@/lib/preguntar';
import { callar, decir, leerEnVoz, useVoz } from '@/lib/voz';

/** Lo que cambia entre el asistente de un local y el de la central. `aplicar` va sumando a `listos` lo que ya hizo, para poder devolverlo si algo falla. */
export type Oficio = {
  /** El lugar que se está mirando: si cambia a mitad de la conversación, se dice. */ lugar?: string; sub: string; saludo: string; revisar?: React.ReactNode; ideas: string[]; preguntar: (charla: Turno[], signal: AbortSignal, lugar?: string) => Promise<Respuesta>; aplicar: (l: Propuesta[], listos: Hecho[], en?: Respuesta['en']) => Promise<void>;
  contacto: (a: [string, string]) => Promise<Fila>; rotulo: (s: string) => string; ir: (s: string, lugar?: string) => void; puedeVer?: (s: string, lugar?: string) => boolean;
  /** Si maneja más de un lugar, cada respuesta dice de cuál es. */ varios?: boolean; /** Pantallas que puede abrir por su nombre. */ secciones?: [string, string][];
};
/** La última propuesta a la vista, para poder aplicarla o deshacerla hablando. */
type Mano = { fase: 'propuesta' | 'hecha' | 'nada'; toque: boolean; aplicar: () => Promise<string>; descartar: () => void; deshacer: () => Promise<string> };
type Globo = { de: 'yo' | 'ia' | 'paso'; t: string; mal?: boolean; r?: Pick<Respuesta, 'propuestas' | 'mensajes' | 'abrir' | 'calculos' | 'en'> };

function Copiar({ t }: { t: string }) { const [r, setR] = useState('Copiar texto'); return <button className="enlace" onClick={() => navigator.clipboard.writeText(t).then(() => setR('Copiado'), () => setR('Este navegador no dejó copiar'))}>{r}</button>; }

/** Un mensaje escrito. El correo y el teléfono se buscan aquí: la IA no los ve. */
function Carta({ m, o }: { m: Borrador & { listo?: Paso }; o: Oficio }) {
  const [ver, setVer] = useState(false), [listo, setListo] = useState(false), aqui = useRef<HTMLDivElement>(null), { datos: f } = useDatos(async () => (ver && m.a ? o.contacto(m.a).catch(() => ({}) as Fila) : null), [ver]);
  useEffect(() => { if (ver) aqui.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [ver, f]); // al abrirlo, que se vean sus botones
  return <div ref={aqui} className="propuesta lista"><h3>{listo ? 'Quedó como enviado' : `Mensaje${m.nombre ? ` para ${m.nombre}` : ''}`}</h3>{!ver ? <><p className="suave recorta">{m.texto}</p>{!listo && <div className="fila"><button className="b p chico" onClick={() => setVer(true)}>Revisar y enviar</button></div>}</>
    : (!m.a || f) && <Enviar m={m} correo={f?.correo} telefono={f?.telefono} cerrar={() => setVer(false)} listo={m.listo && (() => { m.listo!().then(() => { setListo(true); setVer(false); }, () => {}); })} />}</div>;
}

function Cambios({ l, o, en, mano, nota }: { l: Propuesta[]; o: Oficio; en: Respuesta['en']; mano?: React.RefObject<Mano | null>; nota: (t: string) => void }) {
  const [si, setSi] = useState(() => l.map(() => true)), [va, setVa] = useState(false), [fin, setFin] = useState(''), [error, setError] = useState(''), [volver, setVolver] = useState<Paso | null>(null), [hechos, setHechos] = useState<Hecho[]>([]), elegidos = l.filter((_, i) => si[i]), n = elegidos.length;
  const aplicar = async (): Promise<string> => {
    setVa(true); setError(''); const listos: Hecho[] = [], devolver = async () => { for (const h of [...listos].reverse()) await h.deshacer(); };
    try {
      await o.aplicar(elegidos, listos, en);
      setHechos(listos); setVolver(() => devolver); const t = n === 1 ? 'Cambio aplicado' : `${n} cambios aplicados`; setFin(t + (listos.some((h) => h.codigo) ? '. Muestra este código' : '')); nota(`(La persona aplicó ${n === l.length ? 'todo' : `${n} de ${l.length}`}${n > 12 ? '' : `: ${elegidos.map((x) => x.que).join('; ')}`}.)`); dispatchEvent(new Event('desvelo-cambio')); return `${t}.`;
    } catch (e) { await devolver().catch(() => {}); const t = `${mensaje(e)} No se aplicó nada.`; setError(t); return t; } finally { setVa(false); }
  };
  const deshacer = async (): Promise<string> => { setVa(true); setError(''); try { await volver!(); setFin('Cambios deshechos'); setVolver(null); setHechos([]); nota('(La persona deshizo esos cambios.)'); dispatchEvent(new Event('desvelo-cambio')); return 'Cambios deshechos.'; } catch (e) { setError(mensaje(e)); return mensaje(e); } finally { setVa(false); } }, lugares = [...new Set(hechos.map((h) => h.ir).filter((x): x is string => !!x && x !== 'planificar'))];
  const descartar = () => { setFin('Propuesta descartada'); nota('(La persona descartó la propuesta.)'); };
  const sale = useRef<HTMLDivElement>(null), trae = !!volver && hechos.some((h) => h.codigo || h.mensajes?.length); useEffect(() => { if (trae) sale.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [trae]); // el código o el correo que quedó listo
  // Dar accesos o borrar algo se confirma con un toque: por voz se puede oír mal.
  useEffect(() => { if (mano) mano.current = { fase: volver ? 'hecha' : fin || !n || va ? 'nada' : 'propuesta', toque: elegidos.some((x) => x.quita || String(x.pon?.accion).startsWith('acceso_')), aplicar, descartar, deshacer }; });
  return <><div className={`propuesta ${fin ? 'lista' : ''}`}><h3>{fin || (l.length === 1 ? 'Propone 1 cambio' : `Propone ${l.length} cambios`)}</h3>
    <ul>{l.map((p, i) => <li key={i}><label><input type="checkbox" checked={si[i]} disabled={!!fin || va} onChange={(e) => setSi(si.map((x, j) => (j === i ? e.target.checked : x)))} /><span><b>{p.que}</b>{p.mas && <small>{p.mas}</small>}{p.ojo && <small className="ojo-ia">{p.ojo}</small>}</span></label>{p.calculo && <details className="ver-calculo"><summary>Ver el cálculo</summary><Resultado c={p.calculo} /></details>}</li>)}</ul>
    {error && <p className="aviso mal" role="alert">{error}</p>}
    {!fin ? <div className="fila"><button className="b p chico" disabled={!n || va} onClick={() => void aplicar()}>{va ? 'Aplicando...' : n === 1 ? 'Aplicar 1 cambio' : `Aplicar ${n} cambios`}</button><button className="b chico" disabled={va} onClick={descartar}>Descartar</button></div>
      : volver && <div className="fila">{lugares.map((x) => <button key={x} className="b chico" onClick={() => o.ir(x, en?.id)}>{o.rotulo(x)}</button>)}<button className="b chico" disabled={va} onClick={() => void deshacer()}>Deshacer</button></div>}</div>
    <div ref={sale} className="resultado-ia" hidden={!trae}>{volver && hechos.flatMap((h) => (h.codigo ? [h.codigo] : [])).map((c) => <Inscribir key={c.enlace} {...c} />)}
    {volver && hechos.flatMap((h) => h.mensajes ?? []).map((m, i) => <Carta key={i} m={m} o={o} />)}</div></>;
}

/** La conversación con el asistente. Queda montada aunque se cierre o pase de la portada al costado, para no perder lo hablado. */
export default function Charla({ o, abierto, centro, cerrar, mando }: { o: Oficio; abierto: boolean; centro?: boolean; cerrar: () => void; mando?: React.RefObject<((t: string, lugar?: string) => void) | null> }) {
  const [l, setL] = useState<Globo[]>([]), [t, setT] = useState(''), [va, setVa] = useState<AbortController | null>(null), [cupo, setCupo] = useState<Pick<Respuesta, 'usadas' | 'tope' | 'propia'> | null>(null), [libre, setLibre] = useState(false), voz = useVoz(setT);
  const charla = useRef<Turno[]>([]), final = useRef<HTMLDivElement>(null), caja = useRef<HTMLTextAreaElement>(null), vivo = useRef<AbortController | null>(null), mano = useRef<Mano | null>(null), manos = useRef(false);
  useEffect(() => { if (abierto && matchMedia('(min-width:1001px)').matches) caja.current?.focus({ preventScroll: true }); }, [abierto]); useEffect(() => { if (l.length) final.current?.scrollIntoView({ block: 'nearest' }); }, [l, va]); useEffect(() => () => { vivo.current?.abort(); manos.current = false; callar(); }, []);
  const soltar = () => { manos.current = false; setLibre(false); voz.parar(); callar(); }; useEffect(() => { if (!abierto && manos.current) soltar(); }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Escucha una frase, la manda, lee la respuesta y vuelve a escuchar. Si dos veces seguidas no oye nada, se detiene. */
  const escuchar = (vacias = 0) => { if (!manos.current) return; if (!voz.partir('', (x, fallo) => { if (!manos.current) return; if (fallo || (!x && vacias)) return soltar(); if (!x) return escuchar(vacias + 1); void enviar(x); })) soltar(); };
  const contesta = (de: string, r?: Globo['r'], mal?: boolean) => { setL((v) => [...v, { de: 'ia', t: de, r, mal }]); if (!manos.current) return; const n = r?.propuestas.length ?? 0;
    decir([de, n && `Propongo ${n === 1 ? 'un cambio' : `${n} cambios`}: ${r!.propuestas.slice(0, 4).map((x) => x.que).join('. ')}. Di aplica o descarta.`].filter(Boolean).join(' '), () => escuchar()); };
  /** Lo que se resuelve aquí mismo, sin preguntarle a nadie. */
  const mandar = async (p: string): Promise<boolean> => {
    const x = ordenDe(p, o.secciones); if (!x) return false; const m = mano.current, dicho = manos.current;
    if (x.que === 'abrir') { setL((v) => [...v, { de: 'yo', t: p }]); setT(''); contesta(`Abrí ${x.nombre}.`); o.ir(x.sec); return true; }
    if (m?.fase !== (x.que === 'deshacer' ? 'hecha' : 'propuesta')) { setL((v) => [...v, { de: 'yo', t: p }]); setT(''); contesta(x.que === 'deshacer' ? 'No hay cambios recientes que deshacer.' : 'No hay una propuesta pendiente.'); return true; }
    setL((v) => [...v, { de: 'yo', t: p }]); setT(''); if (x.que === 'aplicar' && m.toque && dicho) { contesta('Esto se confirma con un toque. Revísalo y toca Aplicar.'); return true; }
    if (x.que === 'descartar') { m.descartar(); contesta('Descartado.'); } else contesta(await (x.que === 'aplicar' ? m.aplicar() : m.deshacer())); return true; };
  const enviar = async (x: string, lugar?: string) => { const p = x.trim(); if (!p || vivo.current) return; voz.parar(); if (!lugar && await mandar(p)) return; const c = new AbortController(); vivo.current = c; setVa(c); setT(''); setL((v) => [...v, { de: 'yo', t: p }]); charla.current.push({ de: 'yo', t: p });
    try { const r = await o.preguntar(charla.current, c.signal, lugar), hizo = [...r.propuestas.map((q) => q.que), ...r.mensajes.map((m) => `mensaje para ${m.nombre || 'enviar'}`), ...(r.calculos ?? []).map((c) => `cálculo para ${c.m.personas} personas, sin guardar`)], lista = hizo.length > 12 ? [...hizo.slice(0, 12), `y ${hizo.length - 12} más`] : hizo; if (r.propuestas.length) mano.current = null;
      charla.current.push({ de: 'ia', t: (o.varios && r.en ? `(Sobre ${r.en.nombre}.) ` : '') + r.texto + (hizo.length ? `\n\nPropuse: ${lista.join('; ')}.` : '') }); setCupo(r); vivo.current = null; contesta(r.texto + (r.omitidas ? `\n\n${r.omitidas === 1 ? 'Dejé fuera 1 cosa que no calzaba' : `Dejé fuera ${r.omitidas} cosas que no calzaban`} con los datos.` : ''), r); }
    catch (e) { charla.current.pop(); setT((v) => v || p); vivo.current = null; if (manos.current) soltar(); contesta(c.signal.aborted ? 'Lo paré.' : mensaje(e), undefined, !c.signal.aborted && !(e as { calma?: boolean }).calma); } finally { vivo.current = null; setVa(null); } };
  const donde = useRef(o.lugar); useEffect(() => { if (donde.current === o.lugar) return; donde.current = o.lugar; if (!l.length) return; const t = `Ahora miras ${o.lugar}`; setL((v) => [...(v.at(-1)?.de === 'paso' ? v.slice(0, -1) : v), { de: 'paso', t }]); charla.current.push({ de: 'nota', t: `(${t}.)` }); }, [o.lugar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (mando) mando.current = (x, lugar) => { void enviar(x, lugar); final.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; });
  const ultima = l.findLastIndex((g) => !!g.r?.propuestas.length), partir = () => { manos.current = true; setLibre(true); setT(''); decir('', () => escuchar()); };
  return <aside className={`asistente ${centro ? 'centro' : ''}`} hidden={!abierto} aria-label="Asistente" onKeyDown={(e) => { if (e.key === 'Escape') { if (libre) soltar(); else if (!centro) cerrar(); } }}>
    {(!centro || !!l.length) && <header><div><h2>Asistente</h2>{!centro && <p className="suave">{o.sub}</p>}</div><div className="fila">{!!l.length && !va && <button className="b chico" onClick={() => { setL([]); charla.current = []; mano.current = null; }}>Empezar de nuevo</button>}{!centro && <button className="b chico" onClick={cerrar}>Cerrar</button>}</div></header>}
    <div className="charla" role="log" aria-live="polite">
      <div className="globo-ia"><p>{o.saludo}</p>{o.revisar}</div>{!disponible() && <p className="aviso info">{sinIa}</p>}
      {l.map((g, i) => g.de === 'paso' ? <p key={i} className="separa">{g.t}</p> : <div key={i} className={`globo-${g.de} ${g.mal ? 'mal' : ''}`}>{o.varios && g.r?.en && <span className="eti lila">{g.r.en.nombre}</span>}<p>{g.t}</p>{g.de === 'ia' && !g.mal && g.t.length > 120 && <div className="fila"><Copiar t={g.t} />{typeof speechSynthesis !== 'undefined' && <button className="enlace" onClick={() => leerEnVoz(g.t)}>Escuchar</button>}</div>}
        {g.r?.calculos?.map((c, j) => <div key={`c${j}`} className="propuesta lista"><h3>Para {c.m.personas.toLocaleString('es-CL')} personas</h3><Resultado c={c} /></div>)}{!!g.r?.propuestas.length && <Cambios l={g.r.propuestas} o={o} en={g.r.en} mano={i === ultima ? mano : undefined} nota={(x) => charla.current.push({ de: 'nota', t: x })} />}{g.r?.mensajes.map((m, j) => <Carta key={j} m={m} o={o} />)}{!!g.r?.abrir && (o.puedeVer?.(g.r.abrir, g.r.en?.id) ?? true) && <button className="b chico" onClick={() => o.ir(g.r!.abrir, g.r!.en?.id)}>{o.rotulo(g.r.abrir)}</button>}</div>)}
      {va && <p className="globo-ia pensando">Pensando. Puede tardar medio minuto.</p>}
      {!l.length && disponible() && <div className="ideas">{o.ideas.map((x) => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</div>}<div ref={final} /></div>
    <form onSubmit={(e) => { e.preventDefault(); enviar(t); }}><textarea ref={caja} aria-label="Pregunta o pide algo" placeholder={voz.oye ? 'Te escucho' : 'Pregunta o pide algo'} rows={2} maxLength={LARGO} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(t); } }} />
      <div className="fila botones-ia">{va ? <button type="button" className="b" onClick={() => { soltar(); va.abort(); }}>Parar</button> : libre ? <button type="button" className="b rojo" onClick={soltar}>Terminar de conversar</button> : <><button type="button" className={`b ${voz.oye ? 'rojo' : ''}`} aria-pressed={voz.oye} onClick={() => (voz.oye ? voz.parar() : voz.partir(t))}>{voz.oye ? 'Dejar de oír' : 'Dictar'}</button>{!voz.oye && !t.trim() && <button type="button" className="b" onClick={partir}>Conversar</button>}<button className="b p" disabled={!t.trim()}>Enviar</button></>}</div>
      <p className="suave">{voz.error || (libre ? (voz.oye ? 'Te escucho. También puedes decir aplica, descarta o abre la caja.' : 'Un momento.') : (cupo && !cupo.propia && cupo.usadas >= cupo.tope * .8 ? `Van ${cupo.usadas} de ${cupo.tope} preguntas de este mes. ` : '') + 'Puede equivocarse. Revisa antes de aplicar.')}</p></form></aside>;
}
