import { useEffect, useSyncExternalStore } from 'react';

let audio: AudioContext | null = null;
/** El navegador solo deja sonar después de un toque: se prepara en cualquier botón. */
export function prepararSonido() { try { audio ??= new AudioContext(); if (audio.state === 'suspended') audio.resume().catch(() => {}); } catch { /* sin sonido, queda la vibración */ } }
export function sonar(veces = 3) {
  try { navigator.vibrate?.(Array.from({ length: veces }, () => [350, 130]).flat()); } catch { /* el equipo no vibra */ }
  if (!audio || audio.state !== 'running') return;
  for (let i = 0; i < veces; i++) for (const [tono, d] of [[880, 0], [1320, 0.16]]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.48 + d; o.type = 'square'; o.frequency.value = tono; o.connect(g).connect(audio.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.start(t); o.stop(t + 0.16);
  }
}
/** Suena cada pocos segundos mientras `llama` tenga algo, y otra vez al instante si cambia. */
export function useAlarma(llama: string, cada = 5000) {
  useEffect(() => { if (!llama) return; sonar(); const i = setInterval(() => sonar(), cada); return () => clearInterval(i); }, [llama, cada]);
}

/** Turno de seguridad en este equipo: mientras dura, la pantalla no se cierra por falta de uso. */
type Turno = { local: string; zona: string } | null;
const CLAVE = 'desvelo.turno', oyen = new Set<() => void>(); let turno: Turno | undefined;
const leer = (): Turno => { if (turno === undefined) try { turno = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null'); } catch { turno = null; } return turno ?? null; };
export function ponerTurno(t: Turno) { turno = t; try { if (t) sessionStorage.setItem(CLAVE, JSON.stringify(t)); else sessionStorage.removeItem(CLAVE); } catch { /* vale solo en esta pestaña */ } oyen.forEach((f) => f()); }
export const useTurno = () => useSyncExternalStore((f) => { oyen.add(f); return () => { oyen.delete(f); }; }, leer, () => null);

/** Mantiene la pantalla encendida, donde el equipo lo permite. */
export function usePantallaEncendida(activa: boolean) {
  useEffect(() => {
    if (!activa) return; let l: WakeLockSentinel | null = null, vivo = true;
    const f = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then((x) => { if (vivo) l = x; else x.release(); }).catch(() => {}); };
    f(); document.addEventListener('visibilitychange', f); return () => { vivo = false; document.removeEventListener('visibilitychange', f); l?.release().catch(() => {}); };
  }, [activa]);
}
