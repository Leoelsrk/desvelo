'use client';
import { clp, fecha, hora } from 'comun';
import { useState } from 'react';
import { Ctx, Error_, Vacio } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const CLASES: [string, string][] = [['', 'Todo'], ['anulacion', 'Anulaciones y rechazos'], ['devolucion', 'Devoluciones'], ['evento', 'Eventos'], ['mesa', 'Mesas'], ['equipo', 'Equipo y permisos']];

/** Quién hizo qué. Lo escribe la base y nadie lo puede editar desde el portal. */
export default function Registro({ local }: Ctx) {
  const [clase, setClase] = useState(''), [mas, setMas] = useState<Fila[]>([]), [fin, setFin] = useState(false);
  const traer = (antes: number | null) => rpc<Fila[]>('registro_local', { p_local: local, p_clase: clase || null, p_antes: antes });
  const { datos, error } = useDatos(() => traer(null), [local, clase], 20000);
  const filas = [...(datos ?? []), ...mas.filter((x) => !datos?.some((d) => d.id === x.id))];
  return <><Error_ t={error} /><p className="suave">Cada anulación, devolución y cambio importante queda aquí con el nombre de quien lo hizo. No se puede editar ni borrar, y se guarda dos años.</p>
    <div className="opciones" role="group" aria-label="Qué ver">{CLASES.map(([k, t]) => <button key={k} aria-pressed={clase === k} onClick={() => { setClase(k); setMas([]); setFin(false); }}>{t}</button>)}</div>
    {datos && !filas.length ? <Vacio>Todavía no hay nada anotado.</Vacio> : <div className="caja tabla"><table><thead><tr><th>Cuándo</th><th>Quién</th><th>Qué hizo</th><th className="num">Monto</th></tr></thead><tbody>
      {filas.map((r) => <tr key={r.id}><td>{fecha(r.creado)}<p className="suave">{hora(r.creado)}</p></td><td>{r.quien}</td><td>{r.que}{r.motivo && <p className="suave">Motivo: {r.motivo}</p>}{r.noche && <p className="suave">{r.noche}</p>}</td><td className="num">{r.monto ? clp(r.monto) : ''}</td></tr>)}</tbody></table></div>}
    {!fin && filas.length >= 60 && <button className="b" onClick={async () => { const x = await traer(filas[filas.length - 1].id).catch(() => []); setMas([...mas, ...x]); setFin(x.length < 60); }}>Ver anteriores</button>}</>;
}
