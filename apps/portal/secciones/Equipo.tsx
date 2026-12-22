'use client';
import { Ctx, Error_, leer, useAccion } from '@/componentes/ui';
import { ok, sb, useDatos } from '@/lib/supabase';

export const ROLES: Record<string, [string, string]> = {
  admin: ['Administrador general', 'Todo: noches, reglas, carta, inventario, promociones, equipo y moderación'],
  recepcion: ['Recepción', 'Escanear entradas, confirmar mayoría de edad y ver aforo'],
  barra: ['Barra', 'Ver y entregar pedidos, pausar productos y ver inventario'],
  seguridad: ['Seguridad', 'Recibir avisos de ayuda con la zona del local'],
  totem: ['Tótem espejo', 'Cuenta para la pantalla del espejo. Solo toma la foto'],
};

export default function Equipo({ local, yo }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('equipo').select('*').eq('local_id', local).order('nombre')), [local]);
  const a = useAccion();
  const cambiar = (id: string, c: object) => a.correr(async () => { await ok(sb.from('equipo').update(c).eq('id', id).select()); recargar(); });
  return <><Error_ t={error} />{a.aviso}
    <div className="caja tabla"><table><thead><tr><th>Persona</th><th>Rol</th><th>Puede</th><th /></tr></thead><tbody>
      {datos?.map((m) => <tr key={m.id} style={m.activo ? undefined : { opacity: .6 }}><td>{m.nombre}</td><td>{m.user_id === yo ? ROLES[m.rol][0] : <select aria-label={`Rol de ${m.nombre}`} value={m.rol} onChange={(e) => cambiar(m.id, { rol: e.target.value })}>{Object.entries(ROLES).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>}</td>
        <td className="suave">{ROLES[m.rol][1]}</td><td>{m.user_id === yo ? <span className="eti lila">Tú</span> : <button className="b chico" disabled={a.ocupado} onClick={() => cambiar(m.id, { activo: !m.activo })}>{m.activo ? 'Quitar acceso' : 'Devolver acceso'}</button>}</td></tr>)}
    </tbody></table></div>
    <form className="caja form" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => {
      const { data } = await sb.auth.getSession();
      const r = await fetch('/api/equipo', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ ...f, local_id: local }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'No se pudo agregar.');
      form.reset(); recargar(); return 'Cuenta creada. Entrégale el correo y la clave en persona.'; }); }}>
      <h3 style={{ gridColumn: '1/-1' }}>Agregar al equipo</h3>
      <label>Nombre<input name="nombre" required maxLength={80} /></label><label>Correo<input name="correo" type="email" required autoComplete="off" /></label>
      <label>Clave inicial<input name="clave" type="password" required minLength={10} autoComplete="new-password" /></label>
      <label>Rol<select name="rol" defaultValue="barra">{Object.entries(ROLES).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label><button className="b p" disabled={a.ocupado}>Agregar</button>
    </form></>;
}
