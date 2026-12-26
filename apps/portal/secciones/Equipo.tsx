'use client';
import { fecha, hora } from 'comun';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Icono } from '@/componentes/iconos';
import { Ctx, Error_, leer, useAccion } from '@/componentes/ui';
import { gruposDe, nombrePermiso, PERMISOS, ROLES } from '@/lib/permisos';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const api = async <T,>(method: string, c?: object, q = ''): Promise<T> => {
  const { data } = await sb.auth.getSession(), r = await fetch(`/api/equipo${q}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, ...(c && { body: JSON.stringify(c) }) });
  const x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(x.error ?? 'No se pudo completar.'); return x;
};
type Estado = Record<string, { correo: string; ultimo: string | null; huellas: number }>;

/** QR que la persona escanea con su teléfono para crear su propia clave y activar su huella. */
function Inscribir({ nombre, enlace, cerrar }: { nombre: string; enlace: string; cerrar: () => void }) {
  const [qr, setQr] = useState(''); const a = useAccion();
  useEffect(() => { QRCode.toDataURL(enlace, { width: 720, margin: 2, color: { dark: '#1B1429', light: '#FFFFFF' } }).then(setQr); }, [enlace]);
  return <div className="caja pila"><h3>Falta que {nombre} active su acceso</h3><div className="compartir sin-linea">{qr && // eslint-disable-next-line @next/next/no-img-element
    <img src={qr} alt={`Código QR para que ${nombre} active su acceso`} />}<div className="pila"><ol className="pasos"><li>{nombre} escanea este código con su teléfono.</li><li>Crea su propia clave. Nadie más la conoce, tampoco tú.</li><li>Activa su huella o rostro.</li></ol>
      <p className="suave">El código sirve una sola vez y vence en una hora. Muéstralo solo a {nombre}: quien lo escanee queda con su acceso.</p>
      <div className="fila"><button className="b chico" onClick={() => a.correr(async () => { await navigator.clipboard.writeText(enlace); return 'Enlace copiado. Envíalo solo a esa persona.'; })}>Copiar enlace</button><button className="b chico p" onClick={cerrar}>Listo</button></div>{a.aviso}</div></div></div>;
}

/** Alguien que ya trabaja en otro de mis locales: se suma sin crear otra cuenta. */
function Traer({ local, estan, lugares, listo }: { local: string; estan: string[]; lugares: Ctx['lugares']; listo: (t: string) => void }) {
  const otros = lugares.filter((l) => l.id !== local && l.rol === 'admin'), { datos } = useDatos(async () => (await Promise.all(otros.map((l) => ok(sb.from('equipo').select('id, user_id, nombre, rol, permisos, activo').eq('local_id', l.id).order('nombre'))))).flatMap((x, i) => (x as Fila[]).map((e) => ({ ...e, en: otros[i].nombre }) as Fila)), [local, otros.length]); const a = useAccion();
  const gente = datos?.filter((x, i, l) => x.activo && x.rol !== 'totem' && !estan.includes(x.user_id) && l.findIndex((y) => y.user_id === x.user_id && y.activo) === i) ?? []; if (!gente.length) return null;
  return <form className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { const g = gente.find((x) => x.id === f.quien)!; await rpc('sumar_al_local', { p_equipo: g.id, p_local: local, p_rol: g.rol, p_permisos: g.permisos }); listo(`${g.nombre} ya puede entrar aquí, con su misma clave o huella. Revisa sus permisos.`); }); }}>
    <label>Traer a alguien de otro local<select name="quien">{gente.map((x) => <option key={x.id} value={x.id}>{x.nombre}, {ROLES[x.rol][0].toLowerCase()} en {x.en}</option>)}</select></label><button className="b" disabled={a.ocupado}>Sumar a este equipo</button>{a.aviso}</form>;
}

export default function Equipo({ local, yo, lugares }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('equipo').select('*').eq('local_id', local).order('nombre')), [local], 15000);
  const estados = useDatos(() => api<Estado>('GET', undefined, `?local=${local}`), [local], 15000);
  const [sel, setSel] = useState<Fila | null>(null); const [rol, setRol] = useState('barra'); const [permisos, setPermisos] = useState<string[]>([]);
  const [qr, setQr] = useState<{ nombre: string; enlace: string } | null>(null); const [anular, setAnular] = useState(false); const a = useAccion();
  const abrir = (m: Fila | null) => { setSel(m); setRol(m?.rol ?? 'barra'); setPermisos(m?.permisos ?? []); setAnular(false); setPasa(false); setQr(null); a.setAviso(null); scrollTo({ top: 0 }); };
  const listo = () => { recargar(); estados.recargar(); };
  const libre = rol !== 'admin' && rol !== 'totem', extra = libre ? permisos.filter((p) => p !== rol) : [], vera = gruposDe(rol, extra).flatMap((g) => g[1]);
  const guardar = (f: Record<string, string>) => a.correr(async () => {
    if (rol === 'oficina' && !extra.length) throw new Error('Marca al menos un permiso, o elige un puesto.');
    if (sel!.id) { await ok(sb.from('equipo').update({ nombre: f.nombre, rol, permisos: extra }).eq('id', sel!.id).select()); setSel(null); listo(); return 'Permisos guardados. Se aplican la próxima vez que abra el portal, y lo que quitaste deja de funcionar ahora mismo.'; }
    const r = await api<{ enlace: string | null }>('POST', { local_id: local, nombre: f.nombre, correo: f.correo, rol, permisos: extra });
    setSel(null); listo(); if (!r.enlace) return 'Persona agregada. Abre su ficha y pide un acceso nuevo para mostrarle el código.'; setQr({ nombre: f.nombre, enlace: r.enlace });
  });
  const estado = (m: Fila) => { const e = estados.datos?.[m.id]; return !m.activo ? ['Sin acceso', ''] : !e ? ['', ''] : !e.ultimo ? ['Falta activar', 'ojo'] : e.huellas ? ['Con huella o rostro', 'ok'] : ['Con clave', 'lila']; };
  const mio = sel?.user_id === yo, soyTitular = !!datos?.some((m) => m.user_id === yo && m.titular), [pasa, setPasa] = useState(false);

  return <><Error_ t={error || estados.error} />{!sel && !qr && <div><button className="b p" onClick={() => abrir({})}>Inscribir a una persona</button></div>}{a.aviso}
    {qr && <Inscribir {...qr} cerrar={() => { setQr(null); listo(); }} />}
    {sel && <form className="caja pila" key={sel.id ?? 'nuevo'} onSubmit={(e) => { e.preventDefault(); guardar(leer(e.currentTarget)); }}><h3>{sel.id ? `Ficha de ${sel.nombre}` : 'Persona nueva'}</h3>
      <div className="form"><label>Nombre<input name="nombre" required maxLength={80} defaultValue={sel.nombre} /></label>{sel.id ? <label>Correo<input value={estados.datos?.[sel.id]?.correo ?? ''} readOnly /></label> : <label>Correo, para ingresar<input name="correo" type="email" required autoComplete="off" /></label>}</div>
      <fieldset className="roles"><legend>Rol</legend>{Object.entries(ROLES).map(([k, [t, d]]) => <label key={k} className="opcion"><input type="radio" name="rol" checked={rol === k} onChange={() => setRol(k)} /><span><b>{t}</b><small>{d}</small></span></label>)}</fieldset>
      {libre && <fieldset className="roles"><legend>Permisos adicionales</legend>{PERMISOS.map(([g, ps]) => <div key={g} className="grupo-permisos"><p>{g}</p>{ps.map(([k, t, d]) => <label key={k} className="opcion"><input type="checkbox" checked={rol === k || permisos.includes(k)} disabled={rol === k} onChange={(e) => setPermisos(e.target.checked ? [...permisos, k] : permisos.filter((x) => x !== k))} /><span><b>{t}</b><small>{rol === k ? 'Incluido en su rol' : d}</small></span></label>)}</div>)}</fieldset>}
      <div className="vera"><b>{rol === 'totem' ? 'Verá solo la cámara del espejo' : 'Al ingresar verá'}</b>{rol !== 'totem' && <div className="fila">{vera.map((s) => <span key={s[0]} className="eti"><Icono n={s[3]} s={16} />{s[1]}</span>)}</div>}</div>
      <div className="fila"><button className="b p" disabled={a.ocupado}>{sel.id ? 'Guardar permisos' : 'Inscribir y mostrar código'}</button><button type="button" className="b" onClick={() => abrir(null)}>Cancelar</button>
        {sel.id && sel.activo && !mio && (anular ? <><button type="button" className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { const r = await api<{ enlace: string }>('PATCH', { equipo_id: sel.id }); setSel(null); setQr({ nombre: sel.nombre, enlace: r.enlace }); listo(); })}>Confirmar acceso nuevo</button><button type="button" className="b" onClick={() => setAnular(false)}>Volver</button></> : <button type="button" className="b" onClick={() => setAnular(true)}>Dar un acceso nuevo</button>)}
        {soyTitular && sel.id && sel.activo && !mio && sel.rol === 'admin' && !anular && <button type="button" className="b" onClick={() => setPasa(!pasa)}>Hacer titular</button>}</div>
      {pasa && <div className="aviso ojo pila"><p>Es la cuenta que nadie más puede sacar del local. Si la traspasas a {sel.nombre}, dejas de ser titular y desde ese momento {sel.nombre} puede cambiar tu acceso.</p><div className="fila"><button type="button" className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('pasar_titular', { p_equipo: sel.id }); setSel(null); listo(); return `${sel.nombre} es ahora titular de la cuenta.`; })}>Traspasar a {sel.nombre}</button><button type="button" className="b" onClick={() => setPasa(false)}>Volver</button></div></div>}
      {anular && <p className="aviso ojo">Su clave, sus huellas y sus rostros dejan de servir. Si tiene el portal abierto, puede seguir ahí hasta una hora: para cortarlo al instante usa Quitar acceso. Úsalo si perdió su teléfono, olvidó su clave o alguien más la conoce.</p>}</form>}
    {!sel && !qr && datos && lugares.length > 1 && <Traer local={local} lugares={lugares} estan={datos.map((m) => m.user_id)} listo={(t) => { listo(); a.setAviso({ t }); }} />}
    <div className="caja tabla"><table><thead><tr><th>Persona</th><th>Rol y permisos</th><th>Acceso</th><th /></tr></thead><tbody>
      {datos?.map((m) => { const e = estados.datos?.[m.id], [t, c] = estado(m); return <tr key={m.id} style={m.activo ? undefined : { opacity: .6 }}><td><b>{m.nombre}</b>{m.titular && <> <span className="eti lila">Titular</span></>}<p className="suave">{e?.correo}</p></td>
        <td><b>{ROLES[m.rol][0]}</b>{m.permisos.length > 0 && <p className="suave">{m.rol === 'oficina' ? 've' : 'y además'} {m.permisos.map((p: string) => nombrePermiso(p).toLowerCase()).join(', ')}</p>}</td>
        <td>{t && <span className={`eti ${c}`}>{t}</span>}{e?.ultimo && <p className="suave">Entró el {fecha(e.ultimo)} a las {hora(e.ultimo)}</p>}</td>
        <td>{m.user_id === yo ? <span className="eti lila">Tú</span> : m.titular ? <span className="suave">Solo esa persona cambia su acceso</span> : <div className="fila"><button className="b chico" onClick={() => abrir(m)}>Editar</button><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('equipo').update({ activo: !m.activo }).eq('id', m.id).select()); recargar(); })}>{m.activo ? 'Quitar acceso' : 'Devolver acceso'}</button></div>}</td></tr>; })}
    </tbody></table></div></>;
}
