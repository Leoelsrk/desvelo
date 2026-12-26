'use client';
import { clp, hora } from 'comun';
import Barras from '@/componentes/Barras';
import { Icono, NombreIcono } from '@/componentes/iconos';
import { Ctx, Error_, Vacio } from '@/componentes/ui';
import { porAtender, varios } from '@/lib/atender';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const Pendiente = ({ i, t, d, ir, urgente }: { i: NombreIcono; t: string; d: string; ir: string; urgente?: boolean }) => <a className={`pendiente ${urgente ? 'urgente' : ''}`} href={`#${ir}`}><Icono n={i} /><span><b>{t}</b><span>{d}</span></span></a>;

/** Lo que jefatura mira de un vistazo: cuánta gente hay, cuánto se vende, cómo va la barra y qué hay que atender. */
export default function Resumen({ local }: Ctx) {
  const { datos: r, error } = useDatos(() => rpc<Fila | null>('tablero', { p_local: local }).then((x) => ({ x })), [local], 8000);
  const { datos: v } = useDatos(() => rpc<Fila[]>('vigilancia', { p_local: local }), [local], 60000), revisar = (v ?? []).filter((x) => x.area !== 'inventario'), urge = revisar.filter((x) => x.nivel === 1);
  if (error && !r) return <Error_ t={error} />;
  if (!r) return <div className="tablero"><div className="noche hueco" /><div className="caja hueco" /><div className="caja hueco" /><div className="caja hueco" /></div>;
  const d = r.x; if (!d) return <Vacio>Todavía no hay eventos. Crea el primero en Eventos.</Vacio>;
  const total = d.barra_total + d.ventas_entradas + d.ventas_mesas, lleno = Math.round((100 * d.adentro) / d.aforo), tope = Math.max(1, ...d.top.map((t: Fila) => t.unidades));
  const abierta = !d.cerrada, atender = porAtender(d);
  const nada = !revisar.length && !atender.length && !d.bajo_minimo.length;
  return <><Error_ t={error} /><div className="tablero">
    <section className="noche"><div className="datos-noche"><div><h2>{d.nombre}</h2><p>{abierta ? `Abierta desde las ${hora(d.abre)}, cierra a las ${hora(d.cierra)}` : 'Noche cerrada'}</p></div>
        <div><p className="enorme">{abierta ? d.adentro : d.ingresados}<span>{abierta ? ' personas adentro' : d.ingresados === 1 ? ' persona vino' : ' personas vinieron'}</span></p><div className={`aforo ${lleno >= 95 ? 'lleno' : ''}`} role="meter" aria-valuenow={d.adentro} aria-valuemin={0} aria-valuemax={d.aforo} aria-label="Aforo"><div style={{ width: `${Math.min(100, lleno)}%` }} /></div><p>{lleno}% del aforo de {d.aforo}. Entraron {d.ingresados}: {d.con_app} con la app y {d.sin_app} sin ella{d.fuera > 0 ? `. ${d.fuera} ya ${d.fuera === 1 ? 'salió' : 'salieron'}` : ''}.</p>{d.rechazos.length > 0 && <p>La puerta rechazó a {d.rechazos.reduce((s: number, x: Fila) => s + x.n, 0)}: {d.rechazos.map((x: Fila) => `${x.motivo.toLowerCase()} (${x.n})`).join(', ')}.</p>}{d.papel.ventanilla + d.papel.externas > 0 && <p>{varios(d.papel.ventanilla, 'entrada vendida', 'entradas vendidas')} en ventanilla{d.papel.externas > 0 ? ` y ${d.papel.externas} de otra ticketera` : ''}.</p>}</div></div>
      <div><h3>Llegadas cada media hora</h3><Barras que="Personas" datos={d.tramos.map((t: Fila) => ({ desde: t.desde, v: t.ingresos }))} formato={(n) => varios(n, 'persona', 'personas')} alto={176} /></div></section>

    <section className="caja dos"><div className="fila entre"><h3>Venta en barra</h3><a href="#caja">Ver caja</a></div><p className="cifra">{clp(d.barra_total)}</p>{d.barra_total > d.ventas_barra && <p className="suave">{clp(d.ventas_barra)} en Desvelo y {clp(d.barra_total - d.ventas_barra)} en la otra caja</p>}<Barras que="Venta en barra" datos={d.tramos.map((t: Fila) => ({ desde: t.desde, v: t.barra }))} formato={clp} alto={184} />
      <div className="fila pares"><span>Entradas <b>{clp(d.ventas_entradas)}</b></span>{d.ventas_mesas > 0 && <span>Abonos de mesas <b>{clp(d.ventas_mesas)}</b></span>}<span>Total de la noche <b>{clp(total)}</b></span><span>Barra por persona <b>{d.ingresados ? clp(Math.round(d.barra_total / d.ingresados)) : '—'}</b></span></div></section>

    <section className="caja pila"><h3>Por atender</h3>
      {atender.map((x) => <Pendiente key={x.t + x.d} {...x} />)}
      {d.bajo_minimo.length > 0 && <Pendiente i="cajas" ir="inventario" t="Stock bajo el mínimo" d={d.bajo_minimo.join(', ')} />}
      {revisar.length > 0 && <Pendiente i="lista" ir="pendientes" t={urge.length ? varios(urge.length, 'cosa urgente por resolver', 'cosas urgentes por resolver') : varios(revisar.length, 'cosa por resolver', 'cosas por resolver')} d={`${(urge.length ? urge : revisar).slice(0, 2).map((x) => x.que).join('. ')}${urge.length && revisar.length > urge.length ? `. Y ${revisar.length - urge.length} con más tiempo` : ''}`} />}
      {nada && <p className="suave">Todo en orden por ahora.</p>}</section>

    <section className="caja pila"><div className="fila entre"><h3>La barra ahora</h3><a href="#barra">Ver pedidos</a></div>
      <div className="etapas">{[['Nuevos', d.cola.nuevos], ['Preparando', d.cola.preparando], ['Listos', d.cola.listos]].map(([t, n]) => <div key={t}><b>{n}</b><span>{t}</span></div>)}</div>
      <p className="suave">{varios(d.pedidos, 'pedido entregado', 'pedidos entregados')}{d.espera_min !== null ? `, listos en ${String(d.espera_min).replace('.', ',')} min en promedio` : ''}.</p></section>

    {d.mesas.reservadas > 0 && <section className="caja pila"><div className="fila entre"><h3>Mesas</h3><a href="#mesas">Ver mesas</a></div><div className="etapas"><div><b>{d.mesas.reservadas}</b><span>Reservadas</span></div><div><b>{d.mesas.llegaron}</b><span>Llegaron</span></div><div><b>{d.mesas.personas}</b><span>Personas</span></div></div></section>}

    <section className="caja pila"><h3>Lo más vendido</h3>{d.top.length ? <ul className="ranking">{d.top.slice(0, 5).map((t: Fila) => <li key={t.nombre}><div className="fila entre"><span>{t.nombre}</span><span className="suave">{t.unidades} unid., <b>{clp(t.venta)}</b></span></div><div className="riel"><div style={{ width: `${(100 * t.unidades) / tope}%` }} /></div></li>)}</ul> : <p className="suave">Aparece con el primer pedido entregado.</p>}</section>

    <section className="caja pila"><h3>La gente en la app</h3><div className="etapas"><div><b>{d.matches}</b><span>Matches</span></div><div><b>{d.likes}</b><span>Likes</span></div><div><b>{d.con_espejo}</b><span>Fotos espejo</span></div></div>
      <p className="suave">{d.con_app ? `${Math.round((100 * d.con_match) / d.con_app)}% de quienes usan la app ya hizo match.` : 'Aparece con el primer ingreso.'} <a href="#resultados">Ver resultados</a></p></section>
  </div></>;
}
