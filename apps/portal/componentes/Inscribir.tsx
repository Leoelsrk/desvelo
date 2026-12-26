'use client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useAccion } from '@/componentes/ui';

/** QR que la persona escanea con su teléfono para crear su propia clave y activar su huella. */
export default function Inscribir({ nombre, enlace, cerrar }: { nombre: string; enlace: string; cerrar?: () => void }) {
  const [qr, setQr] = useState(''); const a = useAccion();
  useEffect(() => { QRCode.toDataURL(enlace, { width: 720, margin: 2, color: { dark: '#1B1429', light: '#FFFFFF' } }).then(setQr); }, [enlace]);
  return <div className="caja pila inscribir"><h3>Falta que {nombre} active su acceso</h3><div className="compartir sin-linea">{qr && // eslint-disable-next-line @next/next/no-img-element
    <img src={qr} alt={`Código QR para que ${nombre} active su acceso`} />}<div className="pila"><ol className="pasos"><li>{nombre} escanea este código con su teléfono.</li><li>Crea su propia clave. Nadie más la conoce, tampoco tú.</li><li>Activa su huella o rostro.</li></ol>
      <p className="suave">El código sirve una sola vez y vence en una hora. Muéstralo solo a {nombre}: quien lo escanee queda con su acceso.</p>
      <div className="fila"><button className="b chico" onClick={() => a.correr(async () => { await navigator.clipboard.writeText(enlace); return 'Enlace copiado. Envíalo solo a esa persona.'; })}>Copiar enlace</button>{cerrar && <button className="b chico p" onClick={cerrar}>Listo</button>}</div>{a.aviso}</div></div></div>;
}
