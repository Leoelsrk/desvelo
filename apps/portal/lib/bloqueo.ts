import { useCallback, useEffect, useState } from 'react';
import { sb } from './supabase';

const CLAVE = 'desvelo.uso';
const leer = () => { try { return Number(localStorage.getItem(CLAVE)) || 0; } catch { return 0; } };
const anotar = () => { try { localStorage.setItem(CLAVE, String(Date.now())); } catch { /* sin almacenamiento, vale el reloj de esta pestaña */ } };

/** Cierra la sesión tras un rato sin uso, también si el equipo quedó apagado o la pestaña cerrada. Cierra de verdad: no es solo un velo sobre la pantalla. */
export function useBloqueo(activo: boolean, minutos: number, alCerrar: () => void) {
  const [motivo, setMotivo] = useState('');
  useEffect(() => {
    if (!activo) return;
    let ultimo = leer() || Date.now(), escrito = 0;
    const revisar = () => { if (Date.now() - Math.max(ultimo, leer()) > minutos * 60000) { setMotivo('Se cerró la sesión porque nadie usó este equipo.'); alCerrar(); sb.auth.signOut({ scope: 'local' }); } };
    const uso = () => { ultimo = Date.now(); if (ultimo - escrito > 5000) { escrito = ultimo; anotar(); } };
    revisar(); const i = setInterval(revisar, 5000), ev = ['pointerdown', 'keydown'] as const, volver = () => { if (!document.hidden) revisar(); };
    ev.forEach((e) => addEventListener(e, uso, true)); document.addEventListener('visibilitychange', volver);
    return () => { clearInterval(i); ev.forEach((e) => removeEventListener(e, uso, true)); document.removeEventListener('visibilitychange', volver); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, minutos]);
  return { motivo, limpiar: useCallback(() => setMotivo(''), []) };
}
/** Al ingresar, el conteo parte de nuevo. */
export const reiniciarUso = anotar;
