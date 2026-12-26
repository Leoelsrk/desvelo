'use client';
import { clp, fecha, hora } from 'comun';
import { ConMotivo, Ctx, Error_, useAccion, Vacio } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

export default function Reembolsos({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('reembolsos', { p_local: local }), [local]);
  const a = useAccion();
  return <><Error_ t={error} />{a.aviso}
    <p className="aviso info">Aquí quedan los pagos de pedidos rechazados, invitaciones no aceptadas, pedidos sin retirar al cierre, abonos de mesas canceladas y eventos cancelados. Si un pedido sin retirar en verdad se entregó, corrígelo aquí y no se devuelve. El dinero se devuelve por el mismo medio en que se pagó; después márcalo aquí.</p>
    {datos?.length === 0 ? <Vacio>No hay reembolsos pendientes.</Vacio> : <div className="caja tabla"><table><thead><tr><th>Pedido</th><th>Persona</th><th>Motivo</th><th>Referencia</th><th className="num">Monto</th><th /></tr></thead><tbody>
      {datos?.map((g) => <tr key={g.id}><td>{g.codigo ? `#${g.codigo}` : g.mesa ? `Mesa ${g.mesa}` : 'Entrada'}<p className="suave">{fecha(g.creado)} {hora(g.creado)}</p></td><td>{g.nombre ?? 'Cuenta eliminada'}</td><td>{g.motivo}</td><td className="suave">{g.proveedor} {g.referencia}</td><td className="num">{clp(g.monto)}</td>
        <td>{g.estado === 'por_reembolsar' ? <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('marcar_reembolsado', { p_pago: g.id }); recargar(); })}>Marcar devuelto</button> : <><span className="eti ok">Devuelto</span>{g.devuelto_en && <p className="suave">{g.devuelto_por && `${g.devuelto_por}, `}{fecha(g.devuelto_en)} {hora(g.devuelto_en)}</p>}</>}{g.estado === 'por_reembolsar' && g.sin_retirar && <ConMotivo clase="b chico" texto="Sí se entregó" pregunta="¿Cómo lo sabes?" motivos={['La barra lo confirmó', 'La persona lo confirmó']} ocupado={a.ocupado} onHacer={(m) => a.correr(async () => { await rpc('reembolso_no_va', { p_pago: g.id, p_motivo: m }); recargar(); return `El pedido #${g.codigo} quedó como entregado y ya no se devuelve. El inventario también se corrigió.`; })} />}</td></tr>)}</tbody></table></div>}</>;
}
