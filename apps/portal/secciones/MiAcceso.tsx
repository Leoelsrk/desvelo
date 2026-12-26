'use client';
import { clp, fecha, hora } from 'comun';
import { useEffect, useState } from 'react';
import { Icono } from '@/componentes/iconos';
import { Ctx, leer, useAccion } from '@/componentes/ui';
import { activar, disponible, listar, quitar } from '@/lib/biometria';
import { Fila, mensaje, rpc, sb, useDatos } from '@/lib/supabase';

/** Los turnos de quien entró. Responde desde su teléfono y administración lo ve al tiro. */
function MisTurnos() {
  const { datos, recargar } = useDatos(() => rpc<Fila[]>('mis_turnos'), [], 60000), a = useAccion(); if (!datos?.length) return null;
  return <div className="caja pila"><h3>Mis próximos turnos</h3><ul className="renglones altos">{datos.map((t) => <li key={t.id}><span><b>{fecha(t.abre)}, {t.entra} a {t.sale}</b><small>{t.cargo} en {t.local}, {t.evento}{t.valor ? `. ${clp(t.valor)}` : ''}</small></span>{t.estado === 'llego' ? <i className="eti ok">Ya llegaste</i> : t.estado === 'falto' ? <i className="eti mal">Ausente</i> : <span className="fila"><button className={`b chico ${t.estado === 'confirmado' ? 'si' : ''}`} aria-pressed={t.estado === 'confirmado'} disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('responder_turno', { p_turno: t.id, p_si: true }); recargar(); return 'Confirmaste el turno.'; })}>{t.estado === 'confirmado' ? 'Confirmado' : 'Voy'}</button><button className="b chico" aria-pressed={t.estado === 'no_puede'} disabled={a.ocupado || t.estado === 'no_puede'} onClick={() => a.correr(async () => { await rpc('responder_turno', { p_turno: t.id, p_si: false }); recargar(); return 'Avisamos a administración que no puedes.'; })}>{t.estado === 'no_puede' ? 'Avisaste que no' : 'No puedo'}</button></span>}</li>)}</ul>{a.aviso}</div>;
}

/** Huella o rostro en los equipos de cada persona, y su propia clave. */
export default function MiAcceso(_: Partial<Ctx>) {
  const [bio, setBio] = useState<boolean | null>(null); const { datos, recargar } = useDatos(listar, []); const a = useAccion(), b = useAccion();
  useEffect(() => { disponible().then(setBio); }, []);
  return <><MisTurnos /><div className="caja pila"><div><h3>Huella o rostro</h3><p className="suave">La próxima vez entras con un toque, y al bloquearse la pantalla vuelves igual de rápido. Tu huella no sale del equipo: nosotros no la recibimos.</p><p className="suave">Hazlo en tu propio teléfono. En una tablet compartida, quien pueda desbloquearla también podría usar tu acceso.</p></div>
      {datos?.map((l) => <div key={l.id} className="fila entre"><div><b>{l.friendly_name || 'Equipo activado'}</b><p className="suave">Desde el {fecha(l.created_at)}{l.last_used_at && `, último uso ${fecha(l.last_used_at)} a las ${hora(l.last_used_at)}`}</p></div><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await quitar(l.id); recargar(); return 'Ese acceso ya no sirve para entrar.'; })}>Quitar</button></div>)}
      {bio === false ? <p className="aviso info">Este equipo no tiene lector de huella, rostro ni PIN configurado. Puedes seguir entrando con tu clave.</p>
        : <div><button className="b p" disabled={a.ocupado || !bio} onClick={() => a.correr(async () => { await activar(); recargar(); return 'Listo. La próxima vez entra con tu huella o rostro.'; })}><Icono n="huella" />Activar en este equipo</button></div>}{a.aviso}</div>
    <form className="caja form" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); b.correr(async () => {
      if (f.nueva !== f.otra) throw new Error('Las dos claves nuevas no son iguales.');
      const { data } = await sb.auth.getUser(), r = await sb.auth.signInWithPassword({ email: data.user?.email ?? '', password: f.actual }); if (r.error) throw new Error('Tu clave actual no es correcta.');
      const { error } = await sb.auth.updateUser({ password: f.nueva }); if (error) throw new Error(error.code === 'same_password' ? 'La clave nueva debe ser distinta.' : mensaje(error)); form.reset(); return 'Clave cambiada.'; }); }}>
      <h3 className="ancho">Cambiar mi clave</h3><label>Clave actual<input name="actual" type="password" required autoComplete="current-password" /></label><label>Clave nueva<input name="nueva" type="password" required minLength={10} autoComplete="new-password" /></label><label>Repite la nueva<input name="otra" type="password" required minLength={10} autoComplete="new-password" /></label>
      <button className="b" disabled={b.ocupado}>Cambiar clave</button><div className="ancho">{b.aviso}</div></form></>;
}
