'use client';
import { clp, fecha, hora } from 'comun';
import { Ctx, Error_, useAccion, Vacio } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

export default function Reembolsos({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('reembolsos', { p_local: local }), [local]);
  const a = useAccion();
  return <><Error_ t={error} />{a.aviso}
    <p className="aviso info">Aquí quedan los pagos de pedidos rechazados, invitaciones no aceptadas, pedidos sin retirar al cierre y abonos de mesas canceladas. El dinero se devuelve por el mismo medio en que se pagó; después márcalo aquí.</p>
    {datos?.length === 0 ? <Vacio>No hay reembolsos pendientes.</Vacio> : <div className="caja tabla"><table><thead><tr><th>Pedido</th><th>Persona</th><th>Motivo</th><th>Referencia</th><th className="num">Monto</th><th /></tr></thead><tbody>
      {datos?.map((g) => <tr key={g.id}><td>{g.codigo ? `#${g.codigo}` : g.mesa ? `Mesa ${g.mesa}` : 'Entrada'}<p className="suave">{fecha(g.creado)} {hora(g.creado)}</p></td><td>{g.nombre ?? 'Cuenta eliminada'}</td><td>{g.motivo}</td><td className="suave">{g.proveedor} {g.referencia}</td><td className="num">{clp(g.monto)}</td>
        <td>{g.estado === 'por_reembolsar' ? <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('marcar_reembolsado', { p_pago: g.id }); recargar(); })}>Marcar devuelto</button> : <span className="eti ok">Devuelto</span>}</td></tr>)}</tbody></table></div>}</>;
}
