'use client';
import { hora } from 'comun';
import { useState } from 'react';

/** Barras por tramo de la noche. Una sola serie, así que no lleva leyenda. Lo que todavía no pasa se ve como espacio vacío. */
export default function Barras({ datos, que, formato, alto = 150 }: { datos: { desde: string; v: number | null }[]; que: string; formato: (n: number) => string; alto?: number }) {
  const [i, setI] = useState<number | null>(null), max = Math.max(1, ...datos.map((d) => d.v ?? 0)), n = datos.length, pico = datos.findIndex((d) => d.v === max), cada = n > 20 ? 6 : n > 12 ? 4 : 2;
  const d = i === null ? null : datos[i], ultimo = datos.reduce((u, x, k) => (x.v !== null ? k : u), -1);
  return <figure className="barras"><div className="lienzo" style={{ height: alto }} onPointerLeave={() => setI(null)}>
    {datos.map((x, k) => <div key={x.desde} className={`tramo ${x.v === null ? 'falta' : ''} ${k === ultimo ? 'ahora' : ''} ${k === i ? 'activo' : ''}`} onPointerEnter={() => setI(k)} onPointerDown={() => setI(k)}>
      {k === pico && x.v! > 0 && i === null && <span className="pico">{formato(max)}</span>}<div style={{ height: `${((x.v ?? 0) / max) * 80}%` }} /></div>)}
    {d && <div className="globo" role="status" style={{ left: `${Math.min(84, Math.max(16, ((i! + 0.5) / n) * 100))}%` }}><b>{d.v === null ? 'Todavía no' : formato(d.v)}</b>{hora(d.desde)} a {hora(new Date(+new Date(d.desde) + 18e5).toISOString())}</div>}</div>
    <div className="eje" aria-hidden="true">{datos.map((x, k) => <span key={x.desde}>{k % cada === 0 ? hora(x.desde) : ''}</span>)}</div>
    <table className="oculto"><caption>{que}</caption><thead><tr><th>Desde</th><th>{que}</th></tr></thead><tbody>{datos.filter((x) => x.v !== null).map((x) => <tr key={x.desde}><td>{hora(x.desde)}</td><td>{formato(x.v!)}</td></tr>)}</tbody></table></figure>;
}
