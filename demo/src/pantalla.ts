import { useSyncExternalStore } from 'react';
// Qué código QR muestra ahora el teléfono.
let qr = ''; const oyen = new Set<() => void>(); const avisar = () => oyen.forEach((f) => f());
export const mostrarQr = (v: string) => { qr = v; avisar(); return () => { if (qr === v) { qr = ''; avisar(); } }; };
export const useQrEnPantalla = () => useSyncExternalStore((f) => { oyen.add(f); return () => { oyen.delete(f); }; }, () => qr);
