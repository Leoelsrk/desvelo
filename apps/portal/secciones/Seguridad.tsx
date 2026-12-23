'use client';
import { hace } from 'comun';
import { useEffect } from 'react';
import { Ctx, Error_, useAccion, Vacio } from '@/componentes/ui';
import { Fila, rpc, sb, useDatos } from '@/lib/supabase';

export default function Seguridad({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('ayudas_local', { p_local: local }), [local], 5000);
  const a = useAccion();
  useEffect(() => {
    const c = sb.channel('ayudas').on('postgres_changes', { event: '*', schema: 'public', table: 'ayudas', filter: `local_id=eq.${local}` }, () => { recargar(); navigator.vibrate?.([300, 100, 300]); }).subscribe();
    return () => { sb.removeChannel(c); };
  }, [local, recargar]);
  return <><Error_ t={error} />{a.aviso}
    {datos?.length === 0 && <Vacio>Sin avisos por ahora. Deja esta pantalla abierta: los avisos de ayuda aparecen al instante.</Vacio>}
    {datos?.map((x) => <div key={x.id} className={`caja fila entre ${x.estado === 'abierta' ? 'dato alerta' : ''}`}>
      <div><p style={{ fontSize: 22, fontWeight: 700 }}>{x.nombre ?? 'Una persona'} pidió ayuda</p><p>{x.zona ? `Zona: ${x.zona}` : 'No indicó zona'}, hace {hace(x.creado)}</p></div>
      {x.estado === 'abierta' ? <button className="b p grande" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('atender_ayuda', { p_ayuda: x.id }); recargar(); })}>Marcar atendida</button> : <span className="eti ok">Atendida</span>}
    </div>)}</>;
}
