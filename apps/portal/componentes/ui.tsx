'use client';
import { enLocal, formato } from 'comun';
import { useEffect, useRef, useState } from 'react';
import { mensaje, urlFoto } from '@/lib/supabase';

export type Lugar = { id: string; nombre: string; tipo: string; rol: string; permisos: string[] };
/** `lugares`: donde trabaja la persona y que siguen activos. `ir` cambia de sección y, si hace falta, de lugar. */
import type { PlanAbierto } from '@/secciones/Asistente';
export type Ctx = { local: string; rol: string; permisos: string[]; porEvento?: boolean; modulos?: string[]; yo: string; lugares: Lugar[]; ir: (seccion: string, local?: string) => void; recargarLugares: () => Promise<void>; plan: React.RefObject<PlanAbierto | null> };

/** Ejecuta una acción, evita el doble toque y muestra el resultado. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ t: string; mal?: boolean } | null>(null);
  const enCurso = useRef(false);
  const correr = async (f: () => Promise<string | void>) => {
    if (enCurso.current) return;
    enCurso.current = true; setOcupado(true); setAviso(null);
    try { const t = await f(); if (t) setAviso({ t }); }
    catch (e) { setAviso({ t: mensaje(e), mal: true }); }
    finally { enCurso.current = false; setOcupado(false); }
  };
  return { ocupado, correr, setAviso, fallo: !!aviso?.mal, aviso: <div role="status" aria-live="polite">{aviso && <p className={`aviso ${aviso.mal ? 'mal' : ''}`}>{aviso.t}</p>}</div> };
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

/** Lo que va en un campo de plata: se escribe en pesos o en euros, y se guarda en la unidad más chica. `leer` hace la vuelta. */
const vale = (v?: number | string | null) => (v === '' || v == null ? '' : Number(v) / 10 ** formato().dec);
export const enPlata = (v?: number | string | null) => ({ type: 'number', 'data-plata': 1, inputMode: formato().dec ? 'decimal' : 'numeric', step: 1 / 10 ** formato().dec, defaultValue: vale(v) }) as const;
export const aUnidad = (v: string) => (v === '' ? '' : String(Math.round(Number(v) * 10 ** formato().dec)));
export const deUnidad = vale;

/** Lee un formulario como objeto; los casilleros quedan en true o false. */
export function leer(form: HTMLFormElement) {
  const d: Record<string, string | boolean> = {};
  for (const el of Array.from(form.elements) as HTMLInputElement[]) if (el.name) d[el.name] = el.type === 'checkbox' ? el.checked : el.dataset.plata ? aUnidad(el.value) : el.value;
  return d as Record<string, string>;
}
export const paraInput = (iso: string | Date) => enLocal(iso);
/** Un PDF, o el XML de una factura. El enlace dura un minuto: se pide al tocar y se abre con un segundo toque, porque Safari bloquea lo que se abre solo. */
export function AbrirArchivo({ ruta }: { ruta: string }) { const [u, setU] = useState(''), xml = ruta.endsWith('.xml'); return u ? <a className="b chico p" href={u} target="_blank" rel="noreferrer" {...(xml && { download: 'factura.xml' })} onClick={() => setTimeout(() => setU(''), 500)}>Abrir ahora</a> : <button type="button" className="b chico" onClick={async () => setU(await urlFoto(ruta, 'papeles') ?? '')}>{xml ? 'Preparar XML' : 'Preparar PDF'}</button>; }

/** Un botón que pide el motivo antes de actuar: un toque en un motivo frecuente, o escribirlo. */
export function ConMotivo({ texto, pregunta = '¿Por qué?', motivos, ocupado, onHacer, clase = 'b chico rojo' }: { texto: string; pregunta?: string; motivos: string[]; ocupado?: boolean; onHacer: (motivo: string) => void; clase?: string }) {
  const [abierto, setAbierto] = useState(false), [otro, setOtro] = useState('');
  if (!abierto) return <button type="button" className={clase} disabled={ocupado} onClick={() => setAbierto(true)}>{texto}</button>;
  const hacer = (m: string) => { setAbierto(false); setOtro(''); onHacer(m); };
  return <div className="pila con-motivo"><b>{pregunta}</b><div className="fila">{motivos.map((m) => <button type="button" key={m} className="b chico" disabled={ocupado} onClick={() => hacer(m)}>{m}</button>)}</div>
    <div className="fila"><input aria-label="Otro motivo" placeholder="Otro motivo" maxLength={160} value={otro} onChange={(e) => setOtro(e.target.value)} /><button type="button" className={clase} disabled={ocupado || otro.trim().length < 3} onClick={() => hacer(otro.trim())}>{texto}</button><button type="button" className="enlace" onClick={() => setAbierto(false)}>Volver</button></div></div>;
}
