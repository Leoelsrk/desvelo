'use client';
import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';

/** Lee QR con la cámara. También acepta un lector USB o Bluetooth, que escribe el código como si fuera un teclado. */
export default function Escaner({ activo, onCodigo, texto }: { activo: boolean; onCodigo: (qr: string) => void; texto: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const llamar = useRef(onCodigo);
  const [estado, setEstado] = useState('Abriendo la cámara…');
  const [manual, setManual] = useState('');
  useEffect(() => { llamar.current = onCodigo; });

  useEffect(() => {
    if (!activo) return;
    let vivo = true; let stream: MediaStream | undefined; let i: ReturnType<typeof setInterval>;
    let ultimo = ''; let cuando = 0;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
      } catch { if (vivo) setEstado('No hay cámara disponible. Permite el acceso o usa un lector.'); return; }
      if (!vivo || !video.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const v = video.current; v.srcObject = stream; await v.play().catch(() => {}); setEstado('');
      const c = document.createElement('canvas'); const g = c.getContext('2d', { willReadFrequently: true })!;
      i = setInterval(() => {
        if (!v.videoWidth) return;
        const e = Math.min(1, 720 / v.videoWidth); c.width = v.videoWidth * e; c.height = v.videoHeight * e;
        g.drawImage(v, 0, 0, c.width, c.height);
        const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
        if (r?.data && (r.data !== ultimo || Date.now() - cuando > 4000)) { ultimo = r.data; cuando = Date.now(); llamar.current(r.data); }
      }, 180);
    })();
    return () => { vivo = false; clearInterval(i); stream?.getTracks().forEach((t) => t.stop()); };
  }, [activo]);

  if (!activo) return null;
  return (
    <div className="pila">
      <div className="camara"><video ref={video} muted playsInline aria-label="Vista de la cámara" style={{ visibility: estado ? 'hidden' : 'visible' }} />{estado && <p style={{ padding: 20 }}>{estado}</p>}</div>
      <p className="suave">{texto}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (manual.trim()) onCodigo(manual.trim()); setManual(''); }}>
        <label>Lector USB o código pegado<input value={manual} onChange={(e) => setManual(e.target.value)} autoComplete="off" name="codigo" /></label>
      </form>
    </div>
  );
}
