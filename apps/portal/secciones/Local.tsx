'use client';
import { Ctx, Error_, leer, useAccion } from '@/componentes/ui';
import { ok, sb, useDatos } from '@/lib/supabase';

function Lista({ local, tabla, titulo, ayuda }: { local: string; tabla: 'zonas' | 'estaciones'; titulo: string; ayuda: string }) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from(tabla).select('*').eq('local_id', local).order('nombre')), [local, tabla]);
  const a = useAccion();
  return <div className="caja pila crece"><h3>{titulo}</h3><p className="suave">{ayuda}</p><Error_ t={error} />
    {datos?.map((x) => <div key={x.id} className="fila entre"><span style={x.activa ? undefined : { opacity: .5 }}>{x.nombre}</span><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from(tabla).update({ activa: !x.activa }).eq('id', x.id).select()); recargar(); })}>{x.activa ? 'Desactivar' : 'Activar'}</button></div>)}
    <form className="fila" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => { await ok(sb.from(tabla).insert({ local_id: local, nombre: f.nombre }).select()); form.reset(); recargar(); }); }}><input name="nombre" aria-label={`Nueva en ${titulo}`} required maxLength={40} style={{ flex: 1, minWidth: 120 }} /><button className="b">Agregar</button></form>{a.aviso}</div>;
}

/** Acepta @usuario, usuario o la dirección completa del perfil. */
export const usuario = (t: string) => { const u = t.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, ''); if (u && !/^[a-z0-9._]{1,30}$/.test(u)) throw new Error('Revisa el usuario de Instagram, por ejemplo @tulocal.'); return u || null; };

const PAGOS: [string, string, string][] = [['apple_pay', 'Apple Pay', 'Tarjetas guardadas en el iPhone'], ['google_pay', 'Google Pay', 'Tarjetas guardadas en el Android'], ['webpay', 'Webpay', 'Débito, crédito y prepago'], ['onepay', 'Onepay y otras billeteras', 'Las apps de los bancos'], ['caja', 'En la caja del local', 'El pedido de barra queda registrado y espera el pago']];
const medios = (f: Record<string, unknown>) => { const m = PAGOS.map((x) => x[0]).filter((k) => f[`pago_${k}`]); if (!m.length) throw new Error('Deja al menos una forma de pago.'); return m; };

export default function Local({ local }: Ctx) {
  const { datos: l, error, recargar } = useDatos(() => ok(sb.from('locales').select('*').eq('id', local).single()), [local]);
  const a = useAccion();
  return <><Error_ t={error} />{l && <form className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { await ok(sb.from('locales').update({ nombre: f.nombre, direccion: f.direccion, contacto: f.contacto, aforo: Number(f.aforo), edad_entrada: Number(f.edad), bloqueo_min: Number(f.bloqueo), pista_sin_grabar: !!f.sin_grabar, match_con_espejo: !!f.match_espejo, medios_pago: medios(f), instagram: usuario(f.instagram) }).eq('id', local).select()); recargar(); return 'Datos guardados.'; }); }}>
    <label>Nombre del local<input name="nombre" defaultValue={l.nombre} required maxLength={80} /></label><label>Dirección<input name="direccion" defaultValue={l.direccion ?? ''} /></label>
    <label>Contacto para denuncias (público)<input name="contacto" defaultValue={l.contacto ?? ''} required /></label><label>Aforo, para avisarte cuando se complete<input name="aforo" type="number" min={1} defaultValue={l.aforo} required /></label><label>Edad mínima en la puerta<input name="edad" type="number" min={Math.min(18, l.edad_entrada)} max={30} defaultValue={l.edad_entrada} required /></label><label>Instagram (opcional)<input name="instagram" defaultValue={l.instagram ? `@${l.instagram}` : ''} placeholder="@tulocal" autoCapitalize="none" /></label><label>Bloquear equipos sin uso (minutos)<input name="bloqueo" type="number" min={1} max={240} defaultValue={l.bloqueo_min} required /></label><label className="lin ancho"><input type="checkbox" name="sin_grabar" defaultChecked={l.pista_sin_grabar} />Pista sin grabar. La app avisa, antes de comprar y al entrar, que el local pide no grabar ni sacar fotos en la pista.</label><label className="lin ancho"><input type="checkbox" name="match_espejo" defaultChecked={l.match_con_espejo} />Match solo con foto del espejo mágico. Quien no se la tome igual entra, pide en la barra y reserva mesas, pero no aparece ni da likes.</label><fieldset className="roles ancho"><legend>Formas de pago en la app</legend>{PAGOS.map(([k, t, x]) => <label key={k} className="opcion"><input type="checkbox" name={`pago_${k}`} defaultChecked={l.medios_pago.includes(k)} /><span><b>{t}</b><small>{x}</small></span></label>)}</fieldset><button className="b p" disabled={a.ocupado}>Guardar</button></form>}{a.aviso}
    <div className="fila" style={{ alignItems: 'stretch', gap: 18 }}><Lista local={local} tabla="zonas" titulo="Zonas" ayuda="Puntos de encuentro y avisos de ayuda. Nunca se usa la ubicación exacta." /><Lista local={local} tabla="estaciones" titulo="Estaciones de barra" ayuda="Cada pedido va a la estación activa con menos cola." /></div></>;
}
