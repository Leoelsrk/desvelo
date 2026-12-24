'use client';
import { useEffect, useState } from 'react';
import { urlPublica } from '@/lib/imagenes';

/** Elegir, cambiar o quitar una imagen. Se sube al guardar el formulario, no antes. */
export function CampoFoto({ titulo, ayuda, actual, archivo, onArchivo, onQuitar, forma = 'cuadrada' }: { titulo: string; ayuda: string; actual?: string | null; archivo: File | null; onArchivo: (f: File | null) => void; onQuitar: () => void; forma?: 'cuadrada' | 'alta' }) {
  const [vista, setVista] = useState('');
  useEffect(() => { if (!archivo) return setVista(''); const u = URL.createObjectURL(archivo); setVista(u); return () => URL.revokeObjectURL(u); }, [archivo]);
  const src = vista || (actual ? urlPublica(actual) : '');
  return <div className={`campo-foto ${forma}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onArchivo(f); }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className="muestra">{src ? <img src={src} alt="Vista previa" /> : <span>Sin imagen</span>}</div>
    <div className="pila"><div><b>{titulo}</b><p className="suave">{ayuda}</p></div>
      <div className="fila"><label className="b chico archivo">{src ? 'Cambiar imagen' : 'Elegir imagen'}<input type="file" accept="image/*" aria-label={titulo} onChange={(e) => { const f = e.target.files?.[0]; if (f) onArchivo(f); e.target.value = ''; }} /></label>
        {src && <button type="button" className="b chico" onClick={() => { onArchivo(null); onQuitar(); }}>Quitar</button>}</div></div></div>;
}
/** Miniatura para listas. */
export const Mini = ({ ruta, alt = '' }: { ruta?: string | null; alt?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  ruta ? <img className="mini" src={urlPublica(ruta)} alt={alt} loading="lazy" /> : <span className="mini" aria-hidden="true" />
);
