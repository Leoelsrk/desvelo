'use client';
import { hace } from 'comun';
import { useEffect, useRef, useState } from 'react';
import { Icono } from '@/componentes/iconos';
import { useAccion } from '@/componentes/ui';
import { prepararSonido, sonar } from '@/lib/alarma';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const MOTIVOS = ['Pelea o discusión', 'Alguien no quiere irse', 'Alguien se siente mal', 'Otra cosa'];
const lapso = (iso: string) => hace(iso).replace('recién', 'un momento');

/** Franja roja que ven todos los puestos cuando alguien pide ayuda: dónde y hace cuánto. El nombre aparece solo para quien va. */
export function useAlertas(local: string, activo: boolean) {
  return useDatos(async () => (activo ? rpc<{ zonas: Fila[]; avisos: Fila[] }>('ayudas_alerta', { p_local: local }) : null), [local, activo], activo ? 5000 : 0);
}
export function Alertas({ avisos, recargar, suena, ver }: { avisos: Fila[]; recargar: () => void; suena: boolean; ver?: () => void }) {
  const a = useAccion(), nuevos = avisos.filter((x) => x.estado === 'abierta' && !x.mio).map((x) => x.id + x.avisado_en).join(), antes = useRef('');
  useEffect(() => { addEventListener('pointerdown', prepararSonido); return () => removeEventListener('pointerdown', prepararSonido); }, []);
  useEffect(() => { if (suena && nuevos && nuevos !== antes.current) sonar(2); antes.current = nuevos; }, [nuevos, suena]);
  if (!avisos.length) return null;
  const paso = (x: Fila, p_paso: string) => a.correr(async () => { await rpc('atender_ayuda', { p_ayuda: x.id, p_paso }); recargar(); });
  return <section className="alertas no-imprime" aria-label="Avisos de ayuda" role="alert">{avisos.map((x) => { const donde = x.zona ? `en ${x.zona}` : 'sin indicar zona'; return <div key={x.id} className={`alerta ${x.va ? 'atendida' : ''}`}>
    <Icono n="escudo" s={28} /><p><b>{x.voy_yo ? `Vas tú${x.nombre ? `: ${x.nombre}` : ''}, ${donde}` : x.mio ? `Pediste seguridad ${donde}` : x.puesto ? `${x.puesto} pide seguridad ${donde}` : `Piden ayuda ${donde}`}</b><span>{x.va && !x.voy_yo ? (x.estado === 'llego' ? `${x.va} ya está ahí` : `Va ${x.va}`) : `Hace ${lapso(x.creado)}`}</span></p>
    {ver ? <button className="b" onClick={ver}>Ver aviso</button> : x.voy_yo ? <><button className="b" disabled={a.ocupado} onClick={() => paso(x, 'soltar')}>Ya no puedo ir</button><button className="b" disabled={a.ocupado} onClick={() => paso(x, 'cerrar')}>Ya está bien</button></> : !x.va && !x.mio && <button className="b" disabled={a.ocupado} onClick={() => paso(x, 'voy')}>Voy yo</button>}</div>; })}{a.aviso}</section>;
}

/** Puerta y barra llaman a seguridad sin salir de lo que están haciendo. */
export function LlamarSeguridad({ local, zonas, listo }: { local: string; zonas: Fila[]; listo: () => void }) {
  const [abierto, setAbierto] = useState(false), [zona, setZona] = useState(''), [motivo, setMotivo] = useState(''), a = useAccion(), caja = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (abierto) caja.current?.scrollIntoView({ block: 'nearest' }); }, [abierto]);
  const cerrar = () => { setAbierto(false); setMotivo(''); };
  return <><button className="b rojo chico" onClick={() => { a.setAviso(null); setAbierto(!abierto); }} aria-expanded={abierto}><Icono n="escudo" s={18} />Seguridad</button>
    {abierto && <dialog open ref={caja} className="caja pila llamar" aria-label="Llamar a seguridad"><h2>Llamar a seguridad</h2>
      <p className="suave">¿Dónde?</p><div className="opciones">{zonas.map((z) => <button key={z.id} aria-pressed={zona === z.id} onClick={() => setZona(z.id)}>{z.nombre}</button>)}</div>
      <p className="suave">¿Qué pasa? No es obligatorio.</p><div className="opciones">{MOTIVOS.map((m) => <button key={m} aria-pressed={motivo === m} onClick={() => setMotivo(motivo === m ? '' : m)}>{m}</button>)}</div>{a.aviso}
      <div className="fila"><button className="b crece" onClick={cerrar}>Volver</button><button className="b p grande crece" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('pedir_seguridad', { p_local: local, p_zona: zona || null, p_motivo: motivo || null }); cerrar(); listo(); })}>Llamar ahora</button></div></dialog>}</>;
}
