import { useEffect, useRef, useState } from 'react';

/** Dictado del propio navegador. Quien no lo tiene usa el micrófono del teclado. */
export function useVoz(alHablar: (t: string) => void) {
  const [oye, setOye] = useState(false), [error, setError] = useState(''), r = useRef<any>(null), fn = useRef(alHablar); fn.current = alHablar;
  const parar = () => { const x = r.current; r.current = null; setOye(false); if (x) { x.onresult = null; x.stop(); } };
  useEffect(() => () => parar(), []); // eslint-disable-line react-hooks/exhaustive-deps
  /** Con `alCallar` escucha una sola frase y avisa qué oyó, o nada si nadie habló o no pudo oír. Devuelve si alcanzó a partir. */
  const partir = (antes: string, alCallar?: (t: string, fallo: boolean) => void): boolean => {
    const V = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition, no = 'Este navegador no dejó usar el micrófono. Toca el cuadro de texto y usa el micrófono del teclado.'; setError(''); if (!V) { setError(no); return false; }
    const v = new V(); v.lang = 'es-CL'; v.continuous = !alCallar; v.interimResults = true; const base = antes.trim() ? `${antes.trim()} ` : ''; let oyo = '', fallo = false;
    v.onresult = (e: any) => { oyo = [...e.results].map((x: any) => x[0].transcript.trim()).join(' '); fn.current(base + oyo); }; v.onerror = (e: any) => { if (e.error !== 'aborted' && e.error !== 'no-speech') { fallo = true; setError(e.error === 'network' ? 'El dictado necesita internet. Escribe o prueba otra vez.' : no); } }; v.onend = () => { if (r.current === v) { r.current = null; setOye(false); alCallar?.(oyo.trim(), fallo); } };
    try { v.start(); r.current = v; setOye(true); return true; } catch { setError(no); return false; }
  };
  return { oye, error, partir, parar };
}
export const callar = () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); };
/** Lee en voz alta. Volver a tocar lo calla. */
export const leerEnVoz = (t: string) => { const s = window.speechSynthesis; if (s.speaking) return s.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-CL'; s.speak(u); };
/** Lee y avisa cuando termina. Donde no hay voz, avisa altiro. */
export const decir = (t: string, fin: () => void) => { if (typeof speechSynthesis === 'undefined' || !t) return fin(); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-CL'; u.onend = u.onerror = () => fin(); speechSynthesis.speak(u); };
