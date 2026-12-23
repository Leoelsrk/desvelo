'use client';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { ok, rpc, sb, useDatos } from '@/lib/supabase';

/** Se acabó algo: un toque y nadie más lo puede pedir desde la app. */
export default function Disponibilidad({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('productos').select('id,nombre,categoria,pausado').eq('local_id', local).eq('activo', true).order('categoria').order('nombre')), [local], 20000);
  const a = useAccion();
  return <><Error_ t={error} /><p className="suave">Toca un producto para pausarlo. Deja de venderse en la app de inmediato.</p>{a.aviso}
    <div className="productos">{datos?.map((p) => <button key={p.id} className={`producto ${p.pausado ? 'pausado' : ''}`} aria-pressed={p.pausado} disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('pausar_producto', { p_producto: p.id, p_pausado: !p.pausado }); await recargar(); return p.pausado ? `${p.nombre} vuelve a la venta.` : `${p.nombre} quedó en pausa.`; })}>
      <span><b>{p.nombre}</b><span className="suave">{p.categoria}</span></span><span className={`eti ${p.pausado ? 'mal' : 'ok'}`}>{p.pausado ? 'En pausa' : 'A la venta'}</span></button>)}</div></>;
}
