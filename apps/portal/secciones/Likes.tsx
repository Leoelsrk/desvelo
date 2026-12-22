'use client';
import { useEffect, useState } from 'react';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { ok, sb, useDatos } from '@/lib/supabase';

const REGLAS = [
  ['ingreso', 'Likes al ingresar', 'Se entregan cuando recepción confirma la entrada.', 0, 30],
  ['espejo', 'Likes por la foto del espejo', 'Una vez por noche, al publicar la foto. Es opcional.', 0, 10],
  ['pedido', 'Likes por pedido retirado', 'Cualquier producto. Entre 1 y 10 por pedido.', 1, 10],
  ['tope', 'Tope de likes extra por noche', 'Máximo que se puede sumar con pedidos y promociones.', 0, 40],
] as const;

export default function Likes({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('reglas_likes').select('*').eq('local_id', local).single()), [local]);
  const [r, setR] = useState<Record<string, number> | null>(null);
  const a = useAccion();
  useEffect(() => { if (datos) setR(datos); }, [datos]);
  if (!r) return <Error_ t={error} />;
  const cambio = REGLAS.some(([k]) => r[k] !== datos[k]);
  return <><div className="caja pila" style={{ maxWidth: 720 }}>
    {REGLAS.map(([k, t, ay, min, max]) => <div key={k} className="fila entre" style={{ borderBottom: '1px solid var(--linea)', paddingBottom: 12 }}>
      <div className="crece"><h3>{t}</h3><p className="suave">{ay}</p></div>
      <div className="fila"><button className="b" aria-label={`Bajar ${t}`} disabled={r[k] <= min} onClick={() => setR({ ...r, [k]: r[k] - 1 })}>−</button><b style={{ width: 40, textAlign: 'center', fontFamily: 'var(--titulo)', fontSize: 22 }}>{r[k]}</b><button className="b p" aria-label={`Subir ${t}`} disabled={r[k] >= max} onClick={() => setR({ ...r, [k]: r[k] + 1 })}>+</button></div></div>)}
    <p className="aviso info"><b>Fijo en la plataforma:</b> los likes se ganan por pedido retirado, no por cantidad ni por alcohol. Agua y bebidas sin alcohol suman igual. Vencen al cierre y no se venden.</p>
    <p>Con estas reglas, una persona con foto del espejo puede llegar a <b>{r.ingreso + r.espejo + r.tope} likes</b> en la noche.</p>
    <button className="b p" disabled={!cambio || a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('reglas_likes').update({ ingreso: r.ingreso, espejo: r.espejo, pedido: r.pedido, tope: r.tope }).eq('local_id', local).select()); await recargar(); return 'Reglas guardadas. Rigen desde ahora.'; })}>Guardar reglas</button>
  </div>{a.aviso}</>;
}
