'use client';
import { hace } from 'comun';
import { useEffect, useRef, useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { Icono } from '@/componentes/iconos';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const COLS = [['pagado', 'Nuevos', 'Empezar a preparar'], ['preparando', 'Preparando', 'Marcar listo y avisar'], ['listo', 'Listos para retirar', '']];
const RECHAZOS = ['Estado de ebriedad', 'Sin stock', 'La persona no llegó', 'Otro'];
const COMO: Record<string, string> = { codigo: 'con su código', clave: 'con su clave', identidad: 'revisando su documento', vale: 'por su número' };
const lista = (it: Fila[]) => it.map((i) => `${i.cantidad} ${i.nombre}`).join(', ');

/** Puesto de barra, pensado para una tablet apoyada: los pedidos avanzan de izquierda a derecha. */
export default function Barra({ local }: Ctx) {
  const cola = useDatos(() => rpc('barra_cola', { p_local: local }), [local], 5000);
  const est = useDatos(() => ok(sb.from('estaciones').select('id,nombre').eq('local_id', local).eq('activa', true).order('nombre')), [local]);
  const [estacion, setEstacion] = useState('');
  const [camara, setCamara] = useState(false);
  const [rech, setRech] = useState<Fila | null>(null), [ebrio, setEbrio] = useState(false), [mano, setMano] = useState<Fila | null>(null), [clave, setClave] = useState(''), [ver, setVer] = useState(false);
  // Al avanzar un pedido, el siguiente ocupa su lugar bajo el dedo. Medio segundo de pausa evita avanzarlo sin querer.
  const recien = useRef(0), avanzar = (p: Fila) => { if (Date.now() - recien.current < 600) return; recien.current = Date.now(); a.correr(async () => { await rpc('barra_avanzar', { p_pedido: p.id, p_desde: p.estado }); await recargar(); recien.current = Date.now(); }); };
  const rechazar = (p: Fila, m: string, pausa = false) => a.correr(async () => { await rpc('barra_rechazar', { p_pedido: p.id, p_motivo: m, p_bloquear_alcohol: pausa }); setRech(null); setEbrio(false); await recargar(); return [`Pedido #${p.codigo} rechazado, queda para reembolso.${pausa ? ` ${p.cliente ?? 'La persona'} no puede comprar alcohol esta noche.` : ''}`, async () => { const c = await rpc<number>('deshacer_pedido', { p_pedido: p.id }); await recargar(); return `El pedido #${c} volvió a la cola.`; }]; });
  const entregar = (p: Fila, k: string | null) => a.correr(async () => { const r = await rpc('barra_entregar_mano', { p_pedido: p.id, p_clave: k }); setMano(null); setClave(''); await recargar(); return [`Entrega a ${r.cliente ?? 'la persona'}: ${lista(r.items)}. Pedido #${r.codigo}.`, () => noFue(p.id)]; });
  const a = useAccion({ fugaz: true }), noFue = async (id: string) => { const c = await rpc('barra_deshacer', { p_pedido: id }); await recargar(); return `El pedido #${c} volvió a «Listos». Su inventario y sus likes quedaron como antes.`; };
  const { recargar } = cola;

  useEffect(() => { // el tiempo real avisa al instante; la consulta cada 5 s cubre los cortes de red
    const c = sb.channel('barra').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `local_id=eq.${local}` }, recargar).subscribe();
    return () => { sb.removeChannel(c); };
  }, [local, recargar]);

  const d = cola.datos;
  const peds: Fila[] = (d?.pedidos ?? []).filter((p: Fila) => !estacion || p.estacion_id === estacion);
  const minutos = (p: Fila) => (Date.now() - +new Date(p.desde)) / 60000;
  return <>
    <Error_ t={cola.error} />
    {d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento.</p>}
    <div className="fila entre">
      <div className="opciones" role="group" aria-label="Estación">{[{ id: '', nombre: 'Todas' }, ...(est.datos ?? [])].map((x) => <button key={x.id} aria-pressed={estacion === x.id} onClick={() => setEstacion(x.id)}>{x.nombre}</button>)}</div>
      <button className="b p grande" onClick={() => setCamara(!camara)}><Icono n="qr" />{camara ? 'Cerrar lector' : 'Escanear y entregar'}</button>
    </div>
    {(d?.bajo_minimo ?? []).length > 0 && <p className="aviso ojo">Queda poco: {d!.bajo_minimo.join(', ')}</p>}
    {camara && <div className="caja lector-barra"><div><h2>Entregar pedido</h2><p className="suave">El escaneo confirma a la persona, entrega, suma sus likes y descuenta el inventario.</p></div><Escaner activo texto="Apunta al QR de retiro."
      onCodigo={(qr) => a.correr(async () => { const r = await rpc('barra_entregar', { p_qr: qr }); recargar(); return `Entrega a ${r.cliente ?? 'la persona'}: ${lista(r.items)}. Pedido #${r.codigo}, sumó ${r.likes} likes.`; })} /></div>}
    <div className="cola">{COLS.map(([k, t, acc]) => { const its = peds.filter((p) => p.estado === k); return (
      <section key={k} className={`col ${k}`} aria-label={t}><h3>{t}<b>{its.length}</b></h3>
        {its.map((p) => { const m = minutos(p); return <article key={p.id} className="ped">
          <div className="fila entre"><b className="codigo">#{p.codigo}</b>{k !== 'listo' ? <span className={`eti ${m >= 6 ? 'mal' : m >= 3 ? 'ojo' : ''}`}>{hace(p.desde)}</span> : <span className="eti ok">{p.vale ? 'Llama el número' : 'Avisado'}</span>}</div>
          <ul>{p.items.map((i: Fila) => <li key={i.nombre}><b>{i.cantidad}</b>{i.nombre}</li>)}</ul>
          <div className="fila entre"><span className="suave">{p.vale ? 'Pagó en la caja, sin app' : p.cliente}</span>{rech?.id !== p.id && <button className="b rechaza" aria-label={`Rechazar el pedido ${p.codigo}`} onClick={() => { setRech(p); setEbrio(false); setMano(null); }}>Rechazar</button>}</div>
          {p.pausado && <p className="aviso mal">Tiene el alcohol en pausa. Recházalo para que se le devuelva.</p>}
          {rech?.id === p.id ? <div className="pila" role="group" aria-label={`Rechazar el pedido ${p.codigo}`}>{ebrio ? <><p><b>¿Pausar también el alcohol para {p.cliente ?? 'esta persona'}?</b></p><p className="suave">Vale por esta noche y se puede quitar. Conserva sus likes y puede pedir agua o algo sin alcohol.</p>
              <button className="b rojo" disabled={a.ocupado} onClick={() => rechazar(p, RECHAZOS[0], true)}>Rechazar y pausar el alcohol</button><button className="b" disabled={a.ocupado} onClick={() => rechazar(p, RECHAZOS[0])}>Solo rechazar</button></>
              : <><p><b>¿Por qué? Queda para reembolso.</b></p>{RECHAZOS.map((m) => <button key={m} className="b" disabled={a.ocupado} onClick={() => (m === RECHAZOS[0] && !p.vale && p.con_alcohol ? setEbrio(true) : rechazar(p, m))}>{m}</button>)}</>}<button className="b" onClick={() => { setRech(null); setEbrio(false); }}>Volver sin rechazar</button></div> : <>
          {k === 'listo' && p.vale && <button className="b si grande" disabled={a.ocupado} onClick={() => a.correr(async () => { const c = await rpc('barra_entregar_vale', { p_pedido: p.id }); await recargar(); return [`Pedido #${c} entregado.`, () => noFue(p.id)]; })}>Entregar a quien diga el número</button>}
          {k === 'listo' && !p.vale && (mano?.id === p.id ? <div className="pila"><label className="campo">Clave de 4 cifras que muestra su app<input inputMode="numeric" maxLength={4} value={clave} autoFocus onChange={(x) => setClave(x.target.value.replace(/\D/g, ''))} /></label>
            <button className="b si" disabled={a.ocupado || clave.length < 4} onClick={() => entregar(p, clave)}>Entregar con la clave</button><button className="b" disabled={a.ocupado} onClick={() => entregar(p, null)}>No tiene teléfono, revisé su documento: es {p.cliente}</button><button className="b" onClick={() => setMano(null)}>Volver</button></div>
            : <button className="b" onClick={() => { setMano(p); setClave(''); }}>No lee el código</button>)}
          {acc && <button className={`b grande ${k === 'pagado' ? '' : 'si'}`} disabled={a.ocupado || p.pausado} onClick={() => avanzar(p)}>{acc}</button>}</>}
        </article>; })}
        {!its.length && <p className="suave nada">{k === 'pagado' ? 'Los pedidos pagados aparecen aquí al instante.' : k === 'preparando' ? 'Nada en preparación.' : 'Nadie espera retirar.'}</p>}
      </section>); })}</div>
    {!!d && (d.entregados.length > 0 || d.pausados.length > 0) && <section className="caja pila"><button className="b" aria-expanded={ver} onClick={() => setVer(!ver)}>{ver ? 'Ocultar' : `Corregir una entrega${d.pausados.length ? ` o ver a quién se le pausó el alcohol (${d.pausados.length})` : ''}`}</button>
      {ver && <>{d.pausados.map((x: Fila) => <div key={x.entrada_id} className="fila entre"><span><b>{x.nombre}</b><p className="suave">Alcohol en pausa{x.desde ? ` hace ${hace(x.desde)}` : ''}{x.por ? `, lo pidió ${x.por}` : ''}</p></span><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('barra_alcohol', { p_entrada: x.entrada_id, p_pausar: false }); await recargar(); return `${x.nombre} puede volver a pedir alcohol.`; })}>Quitar la pausa</button></div>)}
        {d.entregados.map((x: Fila) => <div key={x.id} className="fila entre"><span><b>#{x.codigo}, {x.cliente}</b><p className="suave">{x.items}. Entregado hace {hace(x.entregado_en)}, {COMO[x.como]}</p></span><button className="b chico" disabled={a.ocupado} onClick={() => a.correr(() => noFue(x.id))}>No se entregó</button></div>)}
        {d.entregados.length > 0 && <p className="suave">Una entrega se puede corregir durante 10 minutos.</p>}</>}</section>}
    <div className="pegado" onClick={() => a.setAviso(null)}>{a.aviso}</div>
  </>;
}
