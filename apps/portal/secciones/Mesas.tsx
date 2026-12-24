'use client';
import { clp, fecha, hora } from 'comun';
import { useEffect, useRef, useState } from 'react';
import { Icono } from '@/componentes/iconos';
import { Ctx, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { leerInvitados } from '@/lib/lista';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';
import { enlaceDe } from './Codigos';

const MOTIVOS = ['Salida con amistades', 'Cumpleaños', 'Celebración', 'Empresa', 'Otro'];
const MEDIOS = [['transferencia', 'Transferencia'], ['efectivo', 'Efectivo'], ['tarjeta', 'Tarjeta']];
const ESTADO: Record<string, [string, string]> = { pendiente_pago: ['Pagando ahora', 'ojo'], confirmada: ['Reservada', 'lila'], llego: ['Llegó', 'ok'], no_llego: ['No llegó', ''], cancelada: ['Cancelada', ''] };
const tel = (t: string) => `+${t.slice(0, 2)} ${t.slice(2, 3)} ${t.slice(3, 7)} ${t.slice(7)}`;
const porSector = (m: Fila[]) => [...new Set(m.map((x) => x.sector as string))].map((s) => [s, m.filter((x) => x.sector === s)] as [string, Fila[]]);
const Pago = ({ monto }: { monto?: number }) => <><label>Abono recibido ($)<input name="abono" type="number" min={0} max={5000000} defaultValue={monto || ''} placeholder="0 si aún no paga" /></label><label>Cómo pagó<select name="medio">{MEDIOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label></>;

/** Una reserva: quién viene, qué se acordó y lo que se puede hacer con ella. */
function Reserva({ r, abierto, noche, listo, cerrar }: { r: Fila; abierto: boolean; noche: Fila; listo: (t: string) => void; cerrar: () => void }) {
  const a = useAccion(), [cancela, setCancela] = useState(false), [abona, setAbona] = useState(false), [t, c] = ESTADO[r.estado], enlace = r.codigo ? enlaceDe(r.codigo) : '';
  const hacer = (f: string, d: object, dicho: string) => a.correr(async () => { await rpc(f, { p_reserva: r.id, ...d }); listo(dicho); });
  const texto = `Tu mesa ${r.mesa} para ${noche.nombre} está reservada: ${fecha(noche.abre)}, desde las ${hora(noche.abre)}, para ${r.personas} personas.${enlace ? ` Cada persona del grupo saca aquí su entrada: ${enlace}` : ''}`;
  return <div className="caja pila"><div className="fila entre"><div><h2>{r.nombre}</h2><p className="suave">{r.mesa}, {r.sector}. {r.personas === 1 ? '1 persona' : `${r.personas} personas`}. {r.motivo}</p></div><span className={`eti ${c}`}>{t}</span></div>
    {r.nota && <p className="aviso info">{r.nota}</p>}
    <div className="cuentas"><div><b>{r.pagado ? clp(r.pagado) : r.abono ? 'Falta' : 'Sin'}</b><span>{r.pagado ? 'abono recibido' : r.abono ? `abono de ${clp(r.abono)}` : 'abono'}</span></div>{!!r.minimo && <div><b>{clp(r.minimo)}</b><span>consumo mínimo</span></div>}{!!r.entradas && <div><b>{r.usadas}<small> de {r.entradas}</small></b><span>sacaron su entrada</span></div>}{!!r.entradas && abierto && <div><b>{r.entraron}</b><span>ya entraron</span></div>}</div>
    {!!r.pagado && r.estado === 'llego' && <p className="aviso ojo">Al cobrar la mesa, descuenta los {clp(r.pagado)} del abono y anota en la barra solo la diferencia. Así la caja no los cuenta dos veces.</p>}
    <p className="suave">{r.origen === 'app' ? 'Reservó en la app' : 'La anotó el equipo'} el {fecha(r.creado)} a las {hora(r.creado)}.{r.telefono && <> Teléfono <a href={`tel:+${r.telefono}`}>{tel(r.telefono)}</a>.</>}</p>
    <div className="fila">{abierto && r.estado === 'confirmada' && <><button className="b si" disabled={a.ocupado} onClick={() => hacer('marcar_reserva', { p_estado: 'llego' }, `${r.nombre} está en la mesa.`)}>Llegó</button><button className="b" disabled={a.ocupado} onClick={() => hacer('marcar_reserva', { p_estado: 'no_llego' }, 'Marcada como no llegó. La mesa vuelve a estar libre y el abono queda en caja.')}>No llegó</button></>}
      {['llego', 'no_llego'].includes(r.estado) && abierto && <button className="b" disabled={a.ocupado} onClick={() => hacer('marcar_reserva', { p_estado: 'confirmada' }, 'La reserva volvió a quedar pendiente de llegada.')}>Deshacer</button>}
      {['confirmada', 'llego'].includes(r.estado) && <>{r.telefono && <a className="b" target="_blank" rel="noreferrer" href={`https://wa.me/${r.telefono}?text=${encodeURIComponent(texto)}`}>Escribir por WhatsApp</a>}{enlace && <button className="b" onClick={() => a.correr(async () => { await navigator.clipboard.writeText(enlace); return 'Enlace copiado. Cada persona del grupo saca ahí su entrada.'; })}>Copiar enlace de entradas</button>}
        {!r.pagado && <button className="b" onClick={() => setAbona(!abona)}>Anotar abono</button>}</>}
      {['confirmada', 'no_llego', 'pendiente_pago'].includes(r.estado) && <button className="b rojo" onClick={() => setCancela(!cancela)}>Cancelar reserva</button>}<button className="b" onClick={cerrar}>Cerrar</button></div>
    {abona && <form className="form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); hacer('abonar_reserva', { p_monto: Number(f.abono), p_medio: f.medio }, 'Abono anotado. Ya cuenta en la caja.'); }}><Pago monto={r.abono} /><button className="b p" disabled={a.ocupado}>Guardar abono</button></form>}
    {cancela && <div className="aviso mal pila"><p>La mesa queda libre y las entradas del grupo que nadie ha usado dejan de servir.{r.pagado ? ' ¿Qué pasa con el abono?' : ''}</p><div className="fila">{r.pagado ? <><button className="b" disabled={a.ocupado} onClick={() => hacer('cancelar_reserva', { p_devolver: true }, `Reserva cancelada. Quedan ${clp(r.pagado)} por devolver en Reembolsos.`)}>Cancelar y devolver {clp(r.pagado)}</button><button className="b" disabled={a.ocupado} onClick={() => hacer('cancelar_reserva', { p_devolver: false }, 'Reserva cancelada. El abono queda en caja.')}>Cancelar sin devolver</button></> : <button className="b" disabled={a.ocupado} onClick={() => hacer('cancelar_reserva', { p_devolver: true }, 'Reserva cancelada.')}>Confirmar cancelación</button>}<button className="b" onClick={() => setCancela(false)}>Volver</button></div></div>}{a.aviso}</div>;
}

function Anotar({ m, noche, listo, cerrar }: { m: Fila; noche: Fila; listo: (t: string) => void; cerrar: () => void }) {
  const a = useAccion();
  return <div className="caja pila"><div><h2>Reservar {m.nombre}</h2><p className="suave">{noche.nombre}, {fecha(noche.abre)}. Hasta {m.capacidad} personas{m.minimo ? `, consumo mínimo ${clp(m.minimo)}` : ''}{m.entradas ? `, ${m.entradas} entradas incluidas` : ''}.</p></div>
    <form className="form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => {
      let p = ''; if (f.telefono.trim()) { const l = leerInvitados(`x ${f.telefono}`)[0]; if (!l?.dato) throw new Error('Revisa el teléfono: son 9 cifras, por ejemplo 9 1234 5678.'); p = l.dato.telefono; }
      const monto = Number(f.abono || 0);
      await rpc('reservar_en_local', { p_noche: noche.id, p_mesa: m.id, p_nombre: f.nombre, p_telefono: p, p_personas: Number(f.personas), p_motivo: f.motivo, p_nota: f.nota, p_abono: monto, p_medio: monto ? f.medio : null }); listo(`${m.nombre} quedó a nombre de ${f.nombre.trim()}.`); }); }}>
      <label>A nombre de<input name="nombre" required maxLength={80} autoFocus /></label><label>Teléfono (opcional)<input name="telefono" inputMode="tel" maxLength={20} placeholder="9 1234 5678" /></label>
      <label>Personas<input name="personas" type="number" min={1} max={m.capacidad} defaultValue={Math.min(m.capacidad, 6)} required /></label><label>Motivo<select name="motivo">{MOTIVOS.map((x) => <option key={x}>{x}</option>)}</select></label>
      <Pago /><label className="ancho">Nota (opcional)<input name="nota" maxLength={200} placeholder="Traen torta, llegan a medianoche" /></label>
      <div className="fila"><button className="b p" disabled={a.ocupado}>Reservar mesa</button><button type="button" className="b" onClick={cerrar}>Volver</button></div></form>{a.aviso}</div>;
}

function Configurar({ local, rol }: Ctx) {
  const mesas = useDatos(() => ok(sb.from('mesas').select('*').eq('local_id', local).eq('activa', true).order('sector')), [local]), l = useDatos(() => ok(sb.from('locales').select('mesas_cancela_h').eq('id', local).single()), [local]);
  const [sel, setSel] = useState<Fila | null>(null); const a = useAccion(), orden = (mesas.datos ?? []).sort((x: Fila, y: Fila) => x.sector.localeCompare(y.sector) || x.nombre.localeCompare(y.nombre, 'es', { numeric: true }));
  const guardar = (f: Record<string, string>) => a.correr(async () => {
    const d = { nombre: f.nombre.trim(), sector: f.sector.trim(), capacidad: Number(f.capacidad), abono: Number(f.abono || 0), minimo: Number(f.minimo || 0), entradas: Number(f.entradas || 0), descripcion: f.descripcion.trim(), en_app: !!f.en_app };
    if (d.entradas > d.capacidad) throw new Error('Las entradas incluidas no pueden ser más que las personas de la mesa.'); if (d.minimo && d.minimo < d.abono) throw new Error('El consumo mínimo incluye el abono, así que no puede ser menor.');
    await ok(sel!.id ? sb.from('mesas').update(d).eq('id', sel!.id).select() : sb.from('mesas').insert({ ...d, local_id: local }).select()).catch(() => { throw new Error('No se pudo guardar. Puede que ya exista una mesa con ese nombre.'); });
    setSel(null); mesas.recargar(); return sel!.id ? 'Mesa guardada. Las reservas ya hechas conservan sus condiciones.' : 'Mesa agregada. Ya se puede reservar en los eventos publicados.';
  });
  const otra = (m: Fila) => ({ ...m, id: undefined, nombre: m.nombre.replace(/\d+$/, (n: string) => String(Math.max(...orden.map((x: Fila) => (x.nombre.replace(/\d+$/, '') === m.nombre.replace(/\d+$/, '') ? Number(x.nombre.match(/\d+$/)?.[0] ?? 0) : 0)), +n) + 1)) });
  return <>{!sel && <div><button className="b p" onClick={() => { a.setAviso(null); setSel({}); }}>Agregar mesa</button></div>}{a.aviso}<Error_ t={mesas.error} />
    {sel && <form className="caja form" key={sel.id ?? `nueva${sel.nombre}`} onSubmit={(e) => { e.preventDefault(); guardar(leer(e.currentTarget)); }}><h3 className="ancho">{sel.id ? `Editar ${sel.nombre}` : 'Mesa nueva'}</h3>
      <label>Nombre<input name="nombre" required maxLength={30} defaultValue={sel.nombre} placeholder="VIP 1" /></label><label>Sector<input name="sector" required maxLength={30} defaultValue={sel.sector} placeholder="VIP, Terraza, Pista" list="sectores" /></label><datalist id="sectores">{porSector(orden).map(([s]) => <option key={s} value={s} />)}</datalist>
      <label>Personas como máximo<input name="capacidad" type="number" min={1} max={60} required defaultValue={sel.capacidad ?? 6} /></label><label>Abono para reservar ($)<input name="abono" type="number" min={0} max={5000000} defaultValue={sel.abono ?? 0} /></label>
      <label>Consumo mínimo ($, 0 es sin mínimo)<input name="minimo" type="number" min={0} max={20000000} defaultValue={sel.minimo ?? 0} /></label><label>Entradas incluidas<input name="entradas" type="number" min={0} max={60} defaultValue={sel.entradas ?? 0} /></label>
      <label className="ancho">Descripción (opcional)<input name="descripcion" maxLength={200} defaultValue={sel.descripcion} placeholder="Junto a la cabina, con atención en la mesa" /></label>
      <label className="lin ancho"><input type="checkbox" name="en_app" defaultChecked={sel.en_app ?? true} />Ofrecerla en la app. Sin marcar, solo la asigna el equipo.</label>
      <div className="fila"><button className="b p" disabled={a.ocupado}>{sel.id ? 'Guardar cambios' : 'Agregar'}</button><button type="button" className="b" onClick={() => setSel(null)}>Cancelar</button>{sel.id && <button type="button" className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('mesas').update({ activa: false }).eq('id', sel.id).select()); setSel(null); mesas.recargar(); return 'Mesa quitada. Si tenía reservas, siguen en pie.'; })}>Quitar mesa</button>}</div></form>}
    {orden.length === 0 && mesas.datos && <Vacio>Todavía no hay mesas. Agrega la primera; las parecidas las copias con un toque.</Vacio>}
    {!!orden.length && <div className="caja tabla"><table><thead><tr><th>Mesa</th><th className="num">Personas</th><th className="num">Abono</th><th className="num">Mínimo</th><th className="num">Entradas</th><th /></tr></thead><tbody>{orden.map((m: Fila) => <tr key={m.id}><td><b>{m.nombre}</b><p className="suave">{m.sector}{m.en_app ? '' : ', solo la asigna el equipo'}</p></td><td className="num">{m.capacidad}</td><td className="num">{m.abono ? clp(m.abono) : 'Sin abono'}</td><td className="num">{m.minimo ? clp(m.minimo) : 'Sin mínimo'}</td><td className="num">{m.entradas}</td><td><div className="fila"><button className="b chico" onClick={() => setSel(m)}>Editar</button><button className="b chico" onClick={() => setSel(otra(m))}>Copiar</button></div></td></tr>)}</tbody></table></div>}
    {l.datos && <form className="caja form" key={l.datos.mesas_cancela_h} onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { await ok(sb.from('locales').update({ mesas_cancela_h: Number(f.h) }).eq('id', local).select()); l.recargar(); return 'Guardado. Vale para las reservas nuevas.'; }); }}>
      <label>Horas antes del evento para cancelar y recuperar el abono<input name="h" type="number" min={0} max={168} required defaultValue={l.datos.mesas_cancela_h} disabled={rol !== 'admin'} /></label>{rol === 'admin' ? <button className="b" disabled={a.ocupado}>Guardar</button> : <p className="suave">Lo cambia administración.</p>}<p className="suave ancho">La app muestra esta regla antes de pagar. Revísala con tu abogado: en compras por internet la ley puede dar más plazo.</p></form>}</>;
}

/** Mesas por sector para un evento: libres, pagándose, reservadas y con gente. */
export default function Mesas(p: Ctx) {
  const [vista, setVista] = useState('reservas'), [noche, setNoche] = useState(''), [sel, setSel] = useState(''); const a = useAccion();
  const noches = useDatos(async () => (await ok(sb.from('noches').select('id, nombre, abre, cierra, cerrada_en').eq('local_id', p.local).order('abre'))).filter((n: Fila) => !n.cerrada_en && +new Date(n.cierra) > Date.now()), [p.local]);
  const n: Fila | undefined = noches.datos?.find((x: Fila) => x.id === noche) ?? noches.datos?.[0];
  const { datos: d, error, recargar } = useDatos(async () => (n ? rpc<Fila>('reservas_noche', { p_noche: n.id }) : null), [n?.id], 8000);
  const abierto = !!n && +new Date(n.abre) <= Date.now(), mesas: Fila[] = d?.mesas ?? [], tomadas = mesas.filter((m) => m.reserva && m.reserva.estado !== 'pendiente_pago');
  const mesa = mesas.find((m) => m.id === sel), otra = d?.otras.find((r: Fila) => r.id === sel), listo = (t: string) => { setSel(''); a.setAviso({ t }); recargar(); }, elegir = (id: string) => { a.setAviso(null); setSel(sel === id ? '' : id); };
  const panel = useRef<HTMLDivElement>(null); useEffect(() => { if (sel) panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [sel]);
  return <><div className="opciones" role="group" aria-label="Qué ver"><button aria-pressed={vista === 'reservas'} onClick={() => setVista('reservas')}>Reservas</button><button aria-pressed={vista === 'mesas'} onClick={() => setVista('mesas')}>Mesas y precios</button></div>
    {vista === 'mesas' ? <Configurar {...p} /> : <><Error_ t={error || noches.error} />
      {noches.datos && !n && <Vacio>No hay eventos por venir. Crea uno en Eventos para tomar reservas.</Vacio>}
      {n && <label>Evento<select value={n.id} onChange={(e) => { setNoche(e.target.value); setSel(''); a.setAviso(null); }}>{noches.datos?.map((x: Fila) => <option key={x.id} value={x.id}>{x.nombre}, {fecha(x.abre)}</option>)}</select></label>}
      {a.aviso}{d && !mesas.length && <Vacio>Primero agrega tus mesas en Mesas y precios.</Vacio>}
      {n && !!mesas.length && <><div className="caja cuentas"><div><b>{tomadas.length}<small> de {mesas.length}</small></b><span>mesas reservadas</span></div><div><b>{tomadas.reduce((t, m) => t + m.reserva.personas, 0)}</b><span>personas</span></div>{abierto && <div><b>{tomadas.filter((m) => m.reserva.estado === 'llego').length}</b><span>ya llegaron</span></div>}<div><b>{clp(tomadas.reduce((t, m) => t + (m.reserva.pagado ?? 0), 0))}</b><span>en abonos</span></div></div>
        <div className="con-panel"><div className="pila">{porSector(mesas).map(([s, ms]) => <section key={s} className="pila sector"><h3>{s}</h3><div className="plano">{ms.map((m) => { const r = m.reserva; return <button key={m.id} className={`mesa ${r?.estado ?? 'libre'}`} aria-pressed={sel === m.id} onClick={() => elegir(m.id)}><span className="fila entre"><b>{m.nombre}</b><span className="cupo"><Icono n="equipo" s={16} />{r ? r.personas : m.capacidad}</span></span><span className="quien">{r ? r.nombre : 'Libre'}</span><small>{!r ? (m.abono ? `Abono ${clp(m.abono)}` : 'Sin abono') : r.estado === 'confirmada' && !r.pagado && r.abono ? 'Falta el abono' : ESTADO[r.estado][0]}</small></button>; })}</div></section>)}
            {!!d?.otras.length && <section className="caja pila"><h3>Canceladas y que no llegaron</h3>{d.otras.map((r: Fila) => <div key={r.id} className="fila entre"><span><b>{r.nombre}</b>, {r.mesa}. {r.por_devolver ? `${clp(r.por_devolver)} por devolver` : r.pagado ? `${clp(r.pagado)} quedan en caja` : ESTADO[r.estado][0]}</span>{r.estado === 'no_llego' && <button className="b chico" onClick={() => elegir(r.id)}>Ver</button>}</div>)}</section>}</div>
          <div className="panel-mesa" key={sel} ref={panel}>{mesa?.reserva || otra ? <Reserva r={mesa?.reserva ?? otra} abierto={abierto} noche={n} listo={listo} cerrar={() => setSel('')} /> : mesa ? <Anotar m={mesa} noche={n} listo={listo} cerrar={() => setSel('')} /> : <p className="caja suave">Toca una mesa libre para anotar una reserva de WhatsApp o teléfono. Toca una reservada para ver quién viene.</p>}</div></div></>}</>}</>;
}
