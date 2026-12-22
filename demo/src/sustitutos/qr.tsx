import { create } from 'qrcode';
import { useEffect } from 'react';
import { mostrarQr } from '../pantalla';
/** Dibuja el QR y avisa cuál está en la pantalla del teléfono, para que lo "vea" la cámara del local. */
export default function QR({ value, size, color, backgroundColor }: { value: string; size: number; color: string; backgroundColor: string; ecl?: string }) {
  useEffect(() => mostrarQr(value), [value]);
  return <DibujoQr valor={value} lado={size} color={color} fondo={backgroundColor} />;
}
export function DibujoQr({ valor, lado, color = '#120E1B', fondo = '#F4F1FA' }: { valor: string; lado: number | string; color?: string; fondo?: string }) {
  const m = create(valor, { errorCorrectionLevel: 'M' }).modules, n = m.size; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg width={lado} height={lado} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" style={{ background: fondo, display: 'block' }}><path d={d} fill={color} /></svg>;
}
