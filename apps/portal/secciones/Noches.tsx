'use client';
import { clp, fecha, hora } from 'comun';
import { useState } from 'react';
import { Ctx, Error_, leer, paraInput, useAccion } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const estado = (n: Fila) => { const t = Date.now(); return n.cerrada_en || +new Date(n.cierra) <= t ? ['Cerrada', ''] : +new Date(n.abre) <= t ? ['Abierta', 'ok'] : ['Programada', 'lila']; };

export default function Noches({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('noches').select('*').eq('local_id', local).order('abre', { ascending: false }).limit(40)), [local], 20000);
  const [sel, setSel] = useState<Fila | null>(null);
  const [cierre, setCierre] = useState<string | null>(null);
  const inv = useDatos(async () => (sel ? ok(sb.from('invitados').select('*').eq('noche_id', sel.id).order('nombre')) : []), [sel?.id]);
  const a = useAccion();
  const [sug] = useState(() => { const d = new Date(); d.setHours(23, 0, 0, 0); return { abre: paraInput(d), cierra: paraInput(new Date(+d + 5 * 36e5)) }; });

  const cerrar = (n: Fila) => a.correr(async () => {
    await rpc('cerrar_noche', { p_noche: n.id }); setCierre(null); recargar();
    const { data } = await sb.auth.getSession();
    const r = await fetch('/api/tareas', { method: 'POST', headers: { authorization: `Bearer ${data.session?.access_token}` } }).catch(() => null);
    return r?.ok ? 'Noche cerrada. Los perfiles se apagaron y las fotos del espejo se borraron.' : 'Noche cerrada y perfiles apagados. Las fotos ya no son visibles y se borran en la próxima tarea automática.';
  });
  return <><Error_ t={error} />{a.aviso}
    <form className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => {
      await ok(sb.from('noches').insert({ local_id: local, nombre: f.nombre, abre: new Date(f.abre), cierra: new Date(f.cierra), precio_entrada: Number(f.precio) }).select()).catch(() => { throw new Error('No se pudo crear. Revisa que no se cruce con otra noche y que dure menos de 14 horas.'); });
      recargar(); return 'Noche creada. Ya aparece en la app.'; }); }}>
      <label>Nueva noche<input name="nombre" required maxLength={80} placeholder="Nombre del evento" /></label>
      <label>Abre<input name="abre" type="datetime-local" required defaultValue={sug.abre} /></label><label>Cierra<input name="cierra" type="datetime-local" required defaultValue={sug.cierra} /></label>
      <label>Entrada ($, 0 es liberada)<input name="precio" type="number" min={0} defaultValue={0} required /></label><button className="b p" disabled={a.ocupado}>Crear noche</button>
    </form>
    <div className="caja tabla"><table><thead><tr><th>Noche</th><th>Horario</th><th className="num">Entrada</th><th>Estado</th><th /></tr></thead><tbody>
      {datos?.map((n) => { const [t, c] = estado(n); return <tr key={n.id}><td>{n.nombre}</td><td>{fecha(n.abre)}, {hora(n.abre)} a {hora(n.cierra)}</td><td className="num">{n.precio_entrada ? clp(n.precio_entrada) : 'Liberada'}</td><td><span className={`eti ${c}`}>{t}</span></td>
        <td>{t !== 'Cerrada' && <div className="fila"><button className="b chico" onClick={() => setSel(sel?.id === n.id ? null : n)}>Lista de invitados</button>
          {t === 'Abierta' && (cierre === n.id ? <><button className="b chico rojo" disabled={a.ocupado} onClick={() => cerrar(n)}>Confirmar cierre</button><button className="b chico" onClick={() => setCierre(null)}>Volver</button></> : <button className="b chico rojo" onClick={() => setCierre(n.id)}>Cerrar noche</button>)}</div>}</td></tr>; })}
    </tbody></table></div>
    {cierre && <p className="aviso mal">Al cerrar se apagan los perfiles, vencen los likes, se borran las fotos del espejo y los pedidos sin retirar pasan a reembolso. No se puede deshacer.</p>}
    {sel && <div className="caja pila"><h3>Invitados de {sel.nombre}</h3><p className="suave">Quien ingrese a la app con ese teléfono ve su entrada liberada.</p>
      <form className="form" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => {
        const t = f.telefono.replace(/\D/g, ''); await ok(sb.from('invitados').insert({ noche_id: sel.id, nombre: f.nombre, telefono: t.length === 9 ? '56' + t : t }).select()); form.reset(); inv.recargar(); }); }}>
        <label>Nombre<input name="nombre" required maxLength={80} /></label><label>Teléfono<input name="telefono" type="tel" required placeholder="9 1234 5678" /></label><button className="b" disabled={a.ocupado}>Agregar</button></form>
      {inv.datos?.map((i: Fila) => <div key={i.id} className="fila entre"><span>{i.nombre} · +{i.telefono}</span><button className="b chico" onClick={() => a.correr(async () => { await ok(sb.from('invitados').delete().eq('id', i.id).select()); inv.recargar(); })}>Quitar</button></div>)}
    </div>}</>;
}
