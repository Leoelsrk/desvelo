'use client';
import { useEffect, useRef, useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { useAccion } from '@/componentes/ui';
import { Fila, ok, rpc, sb } from '@/lib/supabase';

const TOMAS = 3;
const ESPERA = 90_000; // si nadie toca la pantalla, vuelve al inicio y descarta la foto

/** Tótem del espejo: escanear entrada, aceptar, foto con cuenta regresiva, revisar y publicar. */
export default function Espejo({ salir }: { salir: () => void }) {
  const [s, setS] = useState<Fila | null>(null);
  const [paso, setPaso] = useState<'inicio' | 'acepta' | 'camara' | 'revisa' | 'listo'>('inicio');
  const [cuenta, setCuenta] = useState(0);
  const [toma, setToma] = useState(0);
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [vis, setVis] = useState('todos');
  const [likes, setLikes] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const a = useAccion();
  const { setAviso } = a;

  const reiniciar = () => { if (foto) URL.revokeObjectURL(foto.url); setFoto(null); setS(null); setToma(0); setVis('todos'); setPaso('inicio'); setAviso(null); };
  const volver = useRef(reiniciar);
  useEffect(() => { volver.current = reiniciar; });
  useEffect(() => {
    if (paso === 'inicio') return;
    const t = setTimeout(() => volver.current(), paso === 'listo' ? 8000 : ESPERA);
    return () => clearTimeout(t);
  }, [paso, toma, vis]);

  useEffect(() => {
    if (paso !== 'camara') return;
    let vivo = true; let stream: MediaStream | undefined; const ts: ReturnType<typeof setTimeout>[] = [];
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1920 } } }); }
      catch { setAviso({ t: 'La cámara no está disponible. Avisa a recepción.', mal: true }); setPaso('acepta'); return; }
      const v = video.current;
      if (!vivo || !v) { stream.getTracks().forEach((t) => t.stop()); return; }
      v.srcObject = stream; await v.play().catch(() => {});
      for (let n = 5; n > 0; n--) ts.push(setTimeout(() => setCuenta(n), (5 - n) * 1000));
      ts.push(setTimeout(() => {
        setCuenta(0);
        // Recorta al centro en 9:16. Sin espejar y sin retoques.
        const alto = Math.min(v.videoHeight, v.videoWidth * 16 / 9), ancho = alto * 9 / 16, e = Math.min(1, 1600 / alto);
        const c = document.createElement('canvas'); c.width = ancho * e; c.height = alto * e;
        c.getContext('2d')!.drawImage(v, (v.videoWidth - ancho) / 2, (v.videoHeight - alto) / 2, ancho, alto, 0, 0, c.width, c.height);
        c.toBlob((blob) => { if (vivo && blob) { setFoto({ blob, url: URL.createObjectURL(blob) }); setToma((t) => t + 1); setPaso('revisa'); } }, 'image/jpeg', 0.85);
      }, 5000));
    })();
    return () => { vivo = false; setCuenta(0); ts.forEach(clearTimeout); stream?.getTracks().forEach((t) => t.stop()); };
  }, [paso, setAviso]);

  const publicar = () => a.correr(async () => {
    const ruta = `${s!.carpeta}/${crypto.randomUUID()}.jpg`;
    await ok(sb.storage.from('fotos').upload(ruta, foto!.blob, { contentType: 'image/jpeg' }));
    const r = await rpc('espejo_publicar', { p_sesion: s!.sesion, p_ruta: ruta, p_visibilidad: vis, p_acepto: true });
    URL.revokeObjectURL(foto!.url); setFoto(null); setLikes(r.likes); setPaso('listo');
  });

  return <div className="totem">
    {paso === 'inicio' && <>
      <h1>Espejo mágico</h1>
      <p style={{ maxWidth: 460, fontSize: 18 }}>Tu foto de cómo vienes hoy, sin retoques. Activa tu match de esta noche y suma likes. Es opcional.</p>
      <div className="oscuro"><Escaner activo texto="Muestra el QR de tu entrada, el mismo de la puerta." onCodigo={(qr) => a.correr(async () => { setS(await rpc('espejo_iniciar', { p_qr: qr })); setPaso('acepta'); })} />{a.aviso}</div>
      <button className="b" style={{ background: 'none', color: '#B9B2C8', border: 0 }} onClick={salir}>Salir (equipo)</button>
    </>}
    {paso === 'acepta' && s && <div className="oscuro">
      <h1>Hola, {s.nombre}</h1>
      <p style={{ fontSize: 17 }}>{s.texto}</p>
      <p style={{ color: '#DDD6FE', fontWeight: 600 }}>{s.likes ? `Al publicarla sumas ${s.likes} likes para esta noche.` : 'Ya sumaste los likes de esta noche. Puedes cambiar tu foto cuando quieras.'}</p>
      <button className="b p" onClick={() => setPaso('camara')}>Sí, acepto y quiero mi foto</button>
      <button className="b" onClick={reiniciar}>No, gracias</button>{a.aviso}
    </div>}
    {paso === 'camara' && <><h1>Ponte frente al espejo</h1><div className="retrato"><video ref={video} muted playsInline />{cuenta > 0 && <div className="cuenta" aria-live="assertive">{cuenta}</div>}</div></>}
    {paso === 'revisa' && foto && <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="retrato"><img src={foto.url} alt="Tu foto, todavía sin publicar" /></div>
      <div className="oscuro">
        <p style={{ fontWeight: 600 }}>¿Quién puede verla?</p>
        <div className="fila">{[['todos', 'Todos en modo noche'], ['matches', 'Solo mis matches']].map(([k, t]) => <button key={k} className={`b crece ${vis === k ? 'p' : ''}`} style={{ flexBasis: 160 }} aria-pressed={vis === k} onClick={() => setVis(k)}>{t}</button>)}</div>
        <button className="b" style={{ background: '#FF7A7A', borderColor: '#FF7A7A', color: '#1A0E14' }} disabled={a.ocupado} onClick={publicar}>Publicar mi foto de esta noche</button>
        <div className="fila"><button className="b crece" style={{ flexBasis: 140 }} disabled={toma >= TOMAS || a.ocupado} onClick={() => { URL.revokeObjectURL(foto.url); setFoto(null); setPaso('camara'); }}>{toma < TOMAS ? `Repetir (quedan ${TOMAS - toma})` : 'Sin más intentos'}</button>
          <button className="b crece" style={{ flexBasis: 140 }} onClick={reiniciar}>Descartar</button></div>{a.aviso}
      </div>
    </>}
    {paso === 'listo' && <><h1>Listo, tu match está activo</h1><p style={{ fontSize: 20 }}>{likes ? `Sumaste ${likes} likes.` : 'Reemplazó a la anterior.'} En tu app puedes publicarla en Instagram, compartirla o quitarla. Se borra de Desvelo al cierre.</p></>}
  </div>;
}
