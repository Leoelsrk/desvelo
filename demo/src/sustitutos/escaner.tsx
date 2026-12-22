import { useEffect, useRef } from 'react';
import { useQrEnPantalla } from '../pantalla';
import { DibujoQr } from './qr';
/** En la demo la cámara apunta al teléfono de al lado: lee el código real que se muestra ahí. */
export default function Escaner({ activo, onCodigo, texto }: { activo: boolean; onCodigo: (qr: string) => void; texto: string }) {
  const qr = useQrEnPantalla(), llamar = useRef(onCodigo); useEffect(() => { llamar.current = onCodigo; });
  useEffect(() => { if (!activo || !qr) return; const t = setTimeout(() => llamar.current(qr), 1300); return () => clearTimeout(t); }, [activo, qr]);
  if (!activo) return null;
  return <div className="pila"><div className="camara" style={qr ? { background: '#F4F1FA', borderStyle: 'solid', borderColor: '#7CE0B5' } : undefined}>{qr ? <DibujoQr valor={qr} lado="68%" /> : <p style={{ padding: 20 }}>La cámara apunta al teléfono. Muestra ahí el código QR.</p>}</div><p className="suave">{texto}</p></div>;
}
