'use client';
import { fecha, hace, hora } from 'comun';
import { useState } from 'react';
import { Ctx, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { leerInvitados } from '@/lib/lista';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const visitas = (n: number) => (n ? `Ha venido ${n === 1 ? '1 vez' : `${n} veces`}` : 'Primera vez aquí');
const beneficio = (m: Fila) => (m.descuento_pct === 100 ? 'Entra sin pagar' : m.descuento_pct ? `Paga ${m.descuento_pct}% menos` : 'Paga la entrada completa');
const dia = (f: string) => f.split('-').reverse().join('-');

function Solicitudes({ local, ir }: Pick<Ctx, 'local' | 'ir'>) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('solicitudes_local', { p_local: local }), [local], 12000), a = useAccion();
  const responder = (x: Fila, si: boolean) => a.correr(async () => { await rpc('responder_acceso', { p_id: x.id, p_aprobar: si }); await recargar(); return si ? `Aprobaste a ${x.nombre}. Ya puede sacar su entrada en la app.` : `Rechazaste a ${x.nombre}.`; });
  const pendientes = datos?.filter((x) => x.estado === 'pendiente') ?? [], listas = datos?.filter((x) => x.estado !== 'pendiente') ?? [];
  return <><Error_ t={error} />{a.aviso}
    {datos && !datos.length && <Vacio>Nadie ha pedido acceso todavía. Las solicitudes llegan desde la app cuando un evento es con solicitud o con invitación. <button className="enlace" onClick={() => ir('noches')}>Ir a Eventos</button></Vacio>}
    {!!datos?.length && <h2>{pendientes.length ? `Esperan tu respuesta (${pendientes.length})` : 'No queda nadie por responder'}</h2>}
    <div className="eventos">{pendientes.map((x) => <article key={x.id} className="caja pila"><div><h3>{x.nombre}, {x.edad} años</h3><p className="suave">{x.noche}, {fecha(x.abre)} a las {hora(x.abre)}. Pidió hace {hace(x.creado)}</p></div>
      {x.mensaje && <p className="mensaje">{x.mensaje}</p>}<p>{visitas(x.visitas)}{x.enlace ? `. Llegó por el enlace de ${x.enlace}` : ''}.</p>{x.suspendido && <p className="aviso mal">Su perfil está suspendido en este local.</p>}
      <div className="fila"><button className="b p" disabled={a.ocupado} aria-label={`Aprobar a ${x.nombre}`} onClick={() => responder(x, true)}>Aprobar</button><button className="b" disabled={a.ocupado} aria-label={`Rechazar a ${x.nombre}`} onClick={() => responder(x, false)}>Rechazar</button></div></article>)}</div>
    {!!listas.length && <><h2>Respondidas</h2><section className="caja"><ul className="renglones">{listas.map((x) => <li key={x.id}><span><b>{x.nombre}, {x.edad}</b><br /><span className="suave">{x.noche}. {x.estado === 'rechazada' ? 'Sin acceso' : x.entrada === 'usada' ? 'Ya entró' : x.entrada === 'vigente' ? 'Tiene su entrada' : 'Aprobada, aún no saca su entrada'}{x.por ? `. Respondió ${x.por}` : ''}</span></span>
      {!['vigente', 'usada'].includes(x.entrada) && <button className="b chico" disabled={a.ocupado} aria-label={`${x.estado === 'aprobada' ? 'Quitar acceso' : 'Aprobar'} a ${x.nombre}`} onClick={() => responder(x, x.estado !== 'aprobada')}>{x.estado === 'aprobada' ? 'Quitar acceso' : 'Aprobar'}</button>}</li>)}</ul></section></>}</>;
}

const Campos = ({ m }: { m?: Fila }) => <><label>Rebaja en la entrada (%, 100 es sin pagar)<input name="pct" type="number" min={0} max={100} required defaultValue={m?.descuento_pct ?? 0} /></label><label>Vigente hasta (vacío, sin fecha)<input name="vence" type="date" defaultValue={m?.vence ?? ''} /></label></>;
function Miembros({ local }: Pick<Ctx, 'local'>) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('socios').select('*').eq('local_id', local).order('nombre')), [local], 30000), a = useAccion(), [pegado, setPegado] = useState(''), [abre, setAbre] = useState(''), [busca, setBusca] = useState('');
  const lineas = leerInvitados(pegado), buenas = lineas.filter((l) => l.dato), malas = lineas.filter((l) => l.error), hoy = new Date().toLocaleDateString('sv');
  const agregar = (f: Record<string, string>) => a.correr(async () => {
    const hay = new Set(datos?.map((x: Fila) => x.telefono)), nuevos = buenas.map((l) => l.dato!).filter((d) => !hay.has(d.telefono) && hay.add(d.telefono));
    for (const d of nuevos) await ok(sb.from('socios').insert({ ...d, local_id: local, descuento_pct: Number(f.pct), vence: f.vence || null }).select());
    setPegado(malas.map((l) => l.texto).join('\n')); await recargar(); return nuevos.length ? `${nuevos.length === 1 ? '1 persona agregada' : `${nuevos.length} personas agregadas`}.` : 'Esas personas ya son miembros.';
  });
  const cambiar = (id: string, d: Fila, t: string) => a.correr(async () => { await ok(sb.from('socios').update(d).eq('id', id).select()); setAbre(''); await recargar(); return t; });
  const lista = datos?.filter((m: Fila) => !busca || `${m.nombre} ${m.telefono} ${m.nota}`.toLowerCase().includes(busca.toLowerCase()));
  return <><Error_ t={error} />
    <form className="caja form" onSubmit={(e) => { e.preventDefault(); agregar(leer(e.currentTarget)); }}><div className="ancho"><h2>Agregar miembros</h2><p className="suave">Ven tus eventos privados y entran sin pedir aprobación. La app los reconoce por su teléfono: no hay que enviarles nada.</p></div>
      <label className="ancho">Una persona por línea: nombre y teléfono<textarea rows={3} value={pegado} onChange={(e) => setPegado(e.target.value)} placeholder={'Camila Rojas 9 1234 5678\nDiego Soto, 9 8765 4321'} /></label>{malas.slice(0, 4).map((l, i) => <p key={i} className="aviso ojo ancho">“{l.texto}”: {l.error}</p>)}<Campos />
      <button className="b p" disabled={!buenas.length || a.ocupado}>{buenas.length > 1 ? `Agregar ${buenas.length} personas` : 'Agregar'}</button></form>{a.aviso}
    {datos?.length === 0 && <Vacio>Todavía no hay miembros.</Vacio>}
    {!!datos?.length && <section className="caja pila"><div className="fila entre"><h2>{datos.length === 1 ? '1 miembro' : `${datos.length} miembros`}</h2>{datos.length > 8 && <label>Buscar<input value={busca} onChange={(e) => setBusca(e.target.value)} /></label>}</div>
      <ul className="renglones">{lista?.map((m: Fila) => { const vencio = m.vence && m.vence < hoy; return <li key={m.id}><span><b>{m.nombre}</b>{(!m.activo || vencio) && <> <span className="eti ojo">{m.activo ? 'Venció' : 'En pausa'}</span></>}<br /><span className="suave">+{m.telefono}. {beneficio(m)}{m.vence ? `, hasta el ${dia(m.vence)}` : ''}{m.nota ? `. ${m.nota}` : ''}</span></span><button className="b chico" aria-expanded={abre === m.id} aria-label={`Editar a ${m.nombre}`} onClick={() => setAbre(abre === m.id ? '' : m.id)}>{abre === m.id ? 'Cerrar' : 'Editar'}</button>
        {abre === m.id && <form className="form" style={{ flexBasis: '100%' }} onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); cambiar(m.id, { descuento_pct: Number(f.pct), vence: f.vence || null, nota: f.nota.trim() }, 'Guardado.'); }}><Campos m={m} /><label className="ancho">Nota<input name="nota" maxLength={200} defaultValue={m.nota} /></label><div className="fila ancho"><button className="b p" disabled={a.ocupado}>Guardar</button><button type="button" className="b" disabled={a.ocupado} onClick={() => cambiar(m.id, { activo: !m.activo }, m.activo ? `${m.nombre} quedó en pausa.` : `${m.nombre} volvió.`)}>{m.activo ? 'Poner en pausa' : 'Reactivar'}</button><button type="button" className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('socios').delete().eq('id', m.id).select()); setAbre(''); await recargar(); return `Quitaste a ${m.nombre}.`; })}>Quitar</button></div></form>}</li>; })}</ul></section>}</>;
}

export default function Accesos({ local, ir }: Ctx) {
  const [ver, setVer] = useState('solicitudes');
  return <><div className="opciones" role="group" aria-label="Qué ver"><button aria-pressed={ver === 'solicitudes'} onClick={() => setVer('solicitudes')}>Piden acceso</button><button aria-pressed={ver === 'miembros'} onClick={() => setVer('miembros')}>Miembros</button></div>{ver === 'solicitudes' ? <Solicitudes local={local} ir={ir} /> : <Miembros local={local} />}</>;
}
