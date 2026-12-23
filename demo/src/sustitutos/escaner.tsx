import { useEffect, useState } from 'react';
import { Icono } from '../../../apps/portal/componentes/iconos';
import { siguiente } from '../lector';
import { DibujoQr } from './qr';
/** En la demo no se usa la cámara: un botón acerca el teléfono de la siguiente persona, con su código verdadero. */
export default function Escaner({ activo, onCodigo, texto }: { activo: boolean; onCodigo: (qr: string) => void; texto: string }) {
  const [qr, setQr] = useState(''), [nadie, setNadie] = useState(false), para = /retiro/.test(texto) ? 'barra' : /misma? de la puerta|mismo de la puerta/.test(texto) ? 'espejo' : 'puerta';
  useEffect(() => { if (!qr) return; const t = setTimeout(() => { onCodigo(qr); setQr(''); }, 1100); return () => clearTimeout(t); }, [qr]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!activo) return null;
  return <div className="pila"><div className="camara" style={{ background: 'radial-gradient(circle at 30% 20%,#3B2A66,transparent 55%),radial-gradient(circle at 80% 85%,#5A2340,transparent 50%),#0B0714' }}>{qr ? <div style={{ background: '#fff', borderRadius: 26, padding: 18, width: '44%', boxShadow: '0 0 0 9px #17121F,0 24px 60px #000' }}><DibujoQr valor={qr} lado="100%" fondo="#fff" /></div> : <Icono n="qr" s={72} />}</div>
    <button className="b p grande" disabled={!!qr} onClick={async () => { const q = await siguiente(para); setNadie(!q); if (q) setQr(q); }}>{qr ? 'Leyendo el código' : para === 'barra' ? 'Escanear al siguiente (demo)' : para === 'espejo' ? 'Acercar un teléfono (demo)' : 'Escanear a la siguiente persona (demo)'}</button>
    <p className="suave">{nadie ? (para === 'barra' ? 'No hay pedidos listos. Marca uno como listo primero.' : 'No hay nadie en la fila por ahora. Llega más gente en unos segundos.') : texto}</p></div>;
}
