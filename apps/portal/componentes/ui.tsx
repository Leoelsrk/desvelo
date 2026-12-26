'use client';
import { enLocal, formato } from 'comun';
import { useEffect, useRef, useState } from 'react';
import { conMiles, numeroDe } from '@/lib/numero';
import { mensaje, urlFoto } from '@/lib/supabase';

export type Lugar = { id: string; nombre: string; tipo: string; rol: string; permisos: string[] };
/** `lugares`: donde trabaja la persona y que siguen activos. `ir` cambia de sección y, si hace falta, de lugar. */
import type { PlanAbierto } from '@/secciones/Asistente';
export type Ctx = { local: string; rol: string; permisos: string[]; porEvento?: boolean; modulos?: string[]; yo: string; lugares: Lugar[]; ir: (seccion: string, local?: string) => void; recargarLugares: () => Promise<void>; plan: React.RefObject<PlanAbierto | null> };

type Vuelta = () => Promise<string | void>;
/** Ejecuta una acción, evita el doble toque y muestra el resultado. Si la acción devuelve también cómo volver atrás, el aviso trae "Deshacer".
 * `fugaz`: en los puestos de la noche el aviso se va solo, para no tapar lo que sigue. Los errores se quedan. */
export function useAccion({ fugaz = false } = {}) {
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ t: string; mal?: boolean; atras?: Vuelta } | null>(null);
  const enCurso = useRef(false);
  useEffect(() => { if (!fugaz || !aviso || aviso.mal) return; const r = setTimeout(() => setAviso(null), aviso.atras ? 12000 : 7000); return () => clearTimeout(r); }, [fugaz, aviso]);
  const correr = async (f: () => Promise<string | [string, Vuelta] | void>) => {
    if (enCurso.current) return;
    enCurso.current = true; setOcupado(true); setAviso(null);
    try { const r = await f(); if (r) setAviso(typeof r === 'string' ? { t: r } : { t: r[0], atras: r[1] }); }
    catch (e) { setAviso({ t: mensaje(e), mal: true }); }
    finally { enCurso.current = false; setOcupado(false); }
  };
  return { ocupado, correr, setAviso, fallo: !!aviso?.mal, aviso: <div role="status" aria-live="polite">{aviso && <p className={`aviso ${aviso.mal ? 'mal' : ''} ${aviso.atras ? 'con-vuelta' : ''}`}><span>{aviso.t}</span>{aviso.atras && <button type="button" className="b chico" onClick={(e) => { e.stopPropagation(); const v = aviso.atras!; correr(async () => (await v()) || 'Listo, quedó como antes.'); }}>Deshacer</button>}</p>}</div> };
}

export const Error_ = ({ t }: { t: string }) => (t ? <p className="aviso mal" role="alert">{t}</p> : null);
export const Vacio = ({ children }: { children: React.ReactNode }) => <div className="caja suave">{children}</div>;
export const Dato = ({ t, v, n, alerta }: { t: string; v: React.ReactNode; n?: string; alerta?: boolean }) => (
  <div className={`caja dato ${alerta ? 'alerta' : ''}`}><span className="suave" style={alerta ? { color: 'inherit' } : undefined}>{t}</span><b>{v}</b>{n && <span className="suave">{n}</span>}</div>
);

export function FotoPrivada({ ruta, alt, cubo }: { ruta: string; alt: string; cubo?: 'fotos' | 'papeles' }) {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { let v = true; urlFoto(ruta, cubo).then((x) => v && setU(x)); return () => { v = false; }; }, [ruta, cubo]);
  // eslint-disable-next-line @next/next/no-img-element
  return u ? <img src={u} alt={alt} /> : <div style={{ aspectRatio: '3/4', background: 'var(--tenue)', borderRadius: 14 }} />;
}

/** Números que se escriben con separador de miles. No usan `type="number"`, porque ahí "150.000" vale 150. Revisa mientras se escribe y ordena al salir. */
const revisa = (el: HTMLInputElement, dec: number) => { const n = numeroDe(el.value, dec), t = el.value.trim(), tope = (k: string) => (el.getAttribute(k) ? numeroDe(el.getAttribute(k)!, dec) : NaN); el.setCustomValidity(!t ? '' : Number.isNaN(n) ? 'Escribe solo el número.' : n < tope('min') ? `Lo mínimo es ${conMiles(tope('min'), dec)}.` : n > tope('max') ? `Lo máximo es ${conMiles(tope('max'), dec)}.` : ''); return n; };
const campo = (dec: number, v: number | null) => ({ type: 'text', inputMode: dec ? 'decimal' : 'numeric', autoComplete: 'off', maxLength: 18, defaultValue: v === null ? '' : conMiles(v, dec), onInput: (e: React.FormEvent<HTMLInputElement>) => { revisa(e.currentTarget, dec); }, onBlur: (e: React.FocusEvent<HTMLInputElement>) => { const n = revisa(e.currentTarget, dec); if (!Number.isNaN(n)) e.currentTarget.value = conMiles(n, dec); } }) as const;
const sin = (v?: number | string | null) => v === '' || v == null;
/** Plata: se escribe en pesos o en euros y se guarda en la unidad más chica. `leer` hace la vuelta. */
export const enPlata = (v?: number | string | null, dec = formato().dec) => ({ ...campo(dec, sin(v) ? null : Number(v) / 10 ** dec), 'data-plata': dec }) as const;
/** Mililitros, gramos y otras cantidades con decimales. Se leen tal como se escribieron. */
export const enCantidad = (v?: number | string | null) => ({ ...campo(2, sin(v) ? null : Number(v)), 'data-cantidad': 1 }) as const;
/** Personas, cupos y otras cantidades enteras. */
export const enNumero = (v?: number | string | null) => ({ ...campo(0, sin(v) ? null : Number(v)), 'data-plata': 0 }) as const;
export const aUnidad = (v: string, dec = formato().dec) => { const n = numeroDe(v, dec); return v.trim() === '' ? '' : String(Math.round(n * 10 ** dec)); };
export const deUnidad = (v?: number | string | null) => (sin(v) ? '' : conMiles(Number(v) / 10 ** formato().dec));
/** Lo mismo cuando otra parte de la pantalla cambia mientras se escribe. `v` y `pon` van en la unidad más chica. */
export function Numero({ v, pon, dec = 0, onBlur, ...x }: { v: number; pon: (n: number) => void; dec?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [t, setT] = useState<string | null>(null), ver = v ? conMiles(v / 10 ** dec, dec) : '';
  return <input {...x} type="text" autoComplete="off" maxLength={18} inputMode={dec ? 'decimal' : 'numeric'} value={t ?? ver} onChange={(e) => { setT(e.target.value); const n = revisa(e.target, dec); pon(Number.isNaN(n) ? 0 : Math.round(n * 10 ** dec)); }} onBlur={(e) => { setT(null); onBlur?.(e); }} />;
}

/** Lee un formulario como objeto; los casilleros quedan en true o false. */
export function leer(form: HTMLFormElement) {
  const d: Record<string, string | boolean> = {};
  for (const el of Array.from(form.elements) as HTMLInputElement[]) if (el.name) d[el.name] = el.type === 'checkbox' ? el.checked : el.dataset.cantidad && el.value.trim() ? String(numeroDe(el.value, 2)) : el.dataset.plata ? aUnidad(el.value, Number(el.dataset.plata)) : el.value;
  return d as Record<string, string>;
}
export const paraInput = (iso: string | Date) => enLocal(iso);
/** Un PDF, o el XML de una factura. El enlace dura un minuto: se pide al tocar y se abre con un segundo toque, porque Safari bloquea lo que se abre solo. */
export function AbrirArchivo({ ruta }: { ruta: string }) { const [u, setU] = useState(''), xml = ruta.endsWith('.xml'); return u ? <a className="b chico p" href={u} target="_blank" rel="noreferrer" {...(xml && { download: 'factura.xml' })} onClick={() => setTimeout(() => setU(''), 500)}>Abrir ahora</a> : <button type="button" className="b chico" onClick={async () => setU(await urlFoto(ruta, 'papeles') ?? '')}>{xml ? 'Preparar XML' : 'Preparar PDF'}</button>; }

/** Un botón que dice qué va a pasar antes de hacerlo. */
export function Confirmar({ texto, pregunta, si, ocupado, onHacer, clase = 'b chico', rojo }: { texto: string; pregunta: React.ReactNode; si: string; ocupado?: boolean; onHacer: () => void; clase?: string; rojo?: boolean }) {
  const [abierto, setAbierto] = useState(false), aqui = useRef<HTMLDivElement>(null); useEffect(() => { if (abierto) aqui.current?.scrollIntoView({ block: 'nearest' }); }, [abierto]);
  if (!abierto) return <button type="button" className={clase} disabled={ocupado} onClick={() => setAbierto(true)}>{texto}</button>;
  return <div ref={aqui} className="pila con-motivo" role="group" aria-label={texto}><p>{pregunta}</p><div className="fila"><button type="button" className={`b ${rojo ? 'rojo' : 'p'}`} disabled={ocupado} onClick={() => { setAbierto(false); onHacer(); }}>{si}</button><button type="button" className="b" onClick={() => setAbierto(false)}>Volver</button></div></div>;
}

/** Un botón que pide el motivo antes de actuar: un toque en un motivo frecuente, o escribirlo. */
export function ConMotivo({ texto, pregunta = '¿Por qué?', motivos, ocupado, onHacer, clase = 'b chico rojo' }: { texto: string; pregunta?: string; motivos: string[]; ocupado?: boolean; onHacer: (motivo: string) => void; clase?: string }) {
  const [abierto, setAbierto] = useState(false), [otro, setOtro] = useState(''), aqui = useRef<HTMLDivElement>(null); useEffect(() => { if (abierto) aqui.current?.scrollIntoView({ block: 'nearest' }); }, [abierto]); // en una tablet el motivo puede quedar bajo el borde
  if (!abierto) return <button type="button" className={clase} disabled={ocupado} onClick={() => setAbierto(true)}>{texto}</button>;
  const hacer = (m: string) => { setAbierto(false); setOtro(''); onHacer(m); };
  return <div ref={aqui} className="pila con-motivo"><b>{pregunta}</b><div className="fila">{motivos.map((m) => <button type="button" key={m} className="b chico" disabled={ocupado} onClick={() => hacer(m)}>{m}</button>)}</div>
    <div className="fila"><input aria-label="Otro motivo" placeholder="Otro motivo" maxLength={160} value={otro} onChange={(e) => setOtro(e.target.value)} /><button type="button" className={clase} disabled={ocupado || otro.trim().length < 3} onClick={() => hacer(otro.trim())}>{texto}</button><button type="button" className="enlace" onClick={() => setAbierto(false)}>Volver</button></div></div>;
}
