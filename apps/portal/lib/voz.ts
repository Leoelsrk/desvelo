import { useEffect, useRef, useState } from 'react';

/** Dictado del propio navegador. Quien no lo tiene usa el micrófono del teclado. */
export function useVoz(alHablar: (t: string) => void) {
  const [oye, setOye] = useState(false), [error, setError] = useState(''), r = useRef<any>(null), fn = useRef(alHablar); fn.current = alHablar;
  const parar = () => { const x = r.current; r.current = null; setOye(false); if (x) { x.onresult = null; x.stop(); } };
  useEffect(() => () => parar(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const partir = (antes: string) => {
    const V = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition, no = 'Este navegador no dejó usar el micrófono. Toca el cuadro de texto y usa el micrófono del teclado.'; setError(''); if (!V) return setError(no);
    const v = new V(); v.lang = 'es-CL'; v.continuous = true; v.interimResults = true; const base = antes.trim() ? `${antes.trim()} ` : '';
    v.onresult = (e: any) => fn.current(base + [...e.results].map((x: any) => x[0].transcript.trim()).join(' ')); v.onerror = (e: any) => { if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error === 'network' ? 'El dictado necesita internet. Escribe o prueba otra vez.' : no); }; v.onend = () => { if (r.current === v) { r.current = null; setOye(false); } };
    try { v.start(); r.current = v; setOye(true); } catch { setError(no); }
  };
  return { oye, error, partir, parar };
}
/** Lee en voz alta. Volver a tocar lo calla. */
export const leerEnVoz = (t: string) => { const s = window.speechSynthesis; if (s.speaking) return s.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-CL'; s.speak(u); };
