'use client';
import { clp, enLocal, fecha, simbolo } from 'comun';
import { useState } from 'react';
import { Ctx, Dato, enPlata, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { enPlanilla, MEDIO, planilla } from '@/lib/bajar';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const CANAL: Record<string, string> = { manual: 'Venta manual', caja: 'App, pagado en caja', ventanilla: 'Ventanilla', otro_sistema: 'Otro sistema del local' };
const CON_CONTRATO = ['tarjeta', 'webpay', 'onepay', 'apple_pay', 'google_pay', 'transferencia'];
const ESTADO: Record<string, string> = { pagado: 'Cobrado', por_reembolsar: 'Por reembolsar', reembolsado: 'Reembolsado' };


export default function Caja({ local, rol }: Ctx) {
  const noches = useDatos(() => ok(sb.from('noches').select('id,nombre,abre').eq('local_id', local).lte('abre', new Date().toISOString()).order('abre', { ascending: false }).limit(40)), [local]);
  const [cual, setCual] = useState(''); const id = cual || noches.datos?.[0]?.id;
  const { datos: c, error, recargar } = useDatos(async () => (id ? rpc('caja_noche', { p_noche: id }) : null), [id], 15000);
  const a = useAccion();
  if (noches.datos && !noches.datos.length) return <Vacio>Aparece con la primera noche.</Vacio>;
  if (!c) return <Error_ t={error || noches.error} />;
  const suma = (k: string) => c.medios.reduce((s: number, m: Fila) => s + m[k], 0), comision = (m: Fila) => Math.round(m.neto * (c.cobros?.[m.medio]?.pct ?? 0) / 100), comisiones = c.medios.reduce((s: number, m: Fila) => s + comision(m), 0), hay = Object.keys(c.cobros ?? {}).length > 0, hora = (x: string) => enLocal(x).replace('T', ' ');
  const bajar = () => {
    const csv = planilla([['Fecha y hora', 'Concepto', 'Origen', 'Pedido', 'Detalle', 'Medio de pago', 'Monto', 'Estado', 'Referencia', 'Folio boleta'],
      ...c.movimientos.map((m: Fila) => [hora(m.creado), m.concepto, CANAL[m.canal] ?? 'App', m.codigo ? `#${m.codigo}` : '', m.detalle, MEDIO[m.medio] ?? m.medio, enPlanilla(m.monto), ESTADO[m.estado], m.referencia, m.boleta_folio])]);
    const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a');
    l.href = u; l.download = `caja-${c.abre.slice(0, 10)}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
  return <><Error_ t={error} />{a.aviso}
    <div className="fila entre"><label style={{ width: 300, maxWidth: '100%' }}>Evento<select value={id} onChange={(e) => setCual(e.target.value)}>{noches.datos?.map((n) => <option key={n.id} value={n.id}>{n.nombre}, {fecha(n.abre)}</option>)}</select></label>
      <button className="b p" disabled={!c.movimientos.length} onClick={bajar}>Descargar para Excel</button></div>
    {!c.cerrada && <p className="aviso info">La noche sigue abierta: estos montos todavía pueden cambiar.</p>}
    <div className="rejilla"><Dato t="Total cobrado" v={clp(suma('cobrado'))} /><Dato t="Ya reembolsado" v={clp(suma('reembolsado'))} /><Dato t="Por reembolsar" v={clp(suma('por_reembolsar'))} alerta={suma('por_reembolsar') > 0} /><Dato t="Queda para el local" v={clp(suma('neto'))} n={hay ? 'Antes de impuestos' : 'Antes de comisiones e impuestos'} />{hay && <Dato t="Después de comisiones" v={clp(suma('neto') - comisiones)} n={`${clp(comisiones)} de comisión, estimada`} />}</div>
    {c.cancelada && <p className="aviso ojo">Este evento se canceló. Lo pagado se devuelve desde Reembolsos.</p>}
    <div className="caja tabla">{c.medios.length ? <table><thead><tr><th>Medio de pago</th><th>Concepto</th><th className="num">Pagos</th><th className="num">Cobrado</th><th className="num">Reembolsos</th><th className="num">Queda</th>{hay && <><th className="num">Comisión</th><th>Te deposita</th></>}</tr></thead>
      <tbody>{c.medios.map((m: Fila) => <tr key={m.medio + m.concepto}><td>{MEDIO[m.medio] ?? m.medio}</td><td>{m.concepto}</td><td className="num">{m.cantidad}</td><td className="num">{clp(m.cobrado)}</td><td className="num">{clp(m.reembolsado + m.por_reembolsar)}</td><td className="num"><b>{clp(m.neto)}</b></td>{hay && <><td className="num">{comision(m) ? clp(comision(m)) : ''}</td><td className="suave">{c.cobros[m.medio]?.quien}{c.cobros[m.medio]?.dias != null && `${c.cobros[m.medio].quien ? ', ' : ''}en ${c.cobros[m.medio].dias} días hábiles`}</td></>}</tr>)}</tbody></table> : <p className="suave">Todavía no hay pagos en esta noche.</p>}</div>
    <form key={`${id}${c.otra_caja}`} className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { await rpc('guardar_otra_caja', { p_noche: id, p_monto: f.monto === '' ? null : Number(f.monto) }); await recargar(); return 'Guardado. Ya cuenta en Resultados.'; }); }}>
      <label>Venta de barra en otra caja ({simbolo()})<input name="monto" {...enPlata(c.otra_caja ?? '')} min={0} placeholder="Sin anotar" /></label><button className="b" disabled={a.ocupado}>Guardar</button>
      <p className="suave">Si la barra también vendió con la caja habitual del local, anota aquí ese total. No repitas lo que ya registraste como venta manual. No se suma arriba: se usa en Resultados.</p></form>
    {!!c.anulaciones?.length && <div className="caja tabla"><h3>Anulaciones, rechazos y devoluciones</h3><table><thead><tr><th>Hora</th><th>Quién</th><th>Qué hizo</th><th className="num">Monto</th></tr></thead><tbody>{c.anulaciones.map((r: Fila) => <tr key={r.id}><td>{hora(r.creado).slice(11, 16)}</td><td>{r.quien}</td><td>{r.que}{r.motivo && <p className="suave">Motivo: {r.motivo}</p>}</td><td className="num">{r.monto ? clp(r.monto) : ''}</td></tr>)}</tbody></table></div>}
    {rol === 'admin' && <details className="caja" key={`cobros${JSON.stringify(c.cobros)}`}><summary>Comisión y depósito de cada medio de pago</summary><form className="pila" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => {
      const cobros = Object.fromEntries(CON_CONTRATO.map((k) => [k, { ...(f[`${k}-pct`] !== '' && { pct: Number(f[`${k}-pct`]) }), ...(f[`${k}-dias`] !== '' && { dias: Number(f[`${k}-dias`]) }), ...(f[`${k}-quien`].trim() && { quien: f[`${k}-quien`].trim() }) }]).filter(([, v]) => Object.keys(v).length));
      await ok(sb.from('locales').update({ cobros }).eq('id', local).select()); await recargar(); return 'Guardado. La caja ya calcula lo que te queda después de comisiones.'; }); }}>
      <p className="suave">Anota lo que dice tu contrato con cada empresa. La plata de los pagos en línea la deposita esa empresa en la cuenta que registraste con ella. Desvelo no la recibe ni la guarda.</p>
      {CON_CONTRATO.map((k) => <div key={k} className="fila cobro"><b>{MEDIO[k]}</b><label>Comisión con impuesto (%)<input name={`${k}-pct`} type="number" step="0.01" min={0} max={30} defaultValue={c.cobros?.[k]?.pct} /></label><label>Días hábiles para el depósito<input name={`${k}-dias`} type="number" min={0} max={60} defaultValue={c.cobros?.[k]?.dias} /></label><label>Quién deposita<input name={`${k}-quien`} maxLength={40} defaultValue={c.cobros?.[k]?.quien} /></label></div>)}
      <div><button className="b p" disabled={a.ocupado}>Guardar comisiones</button></div></form></details>}
    <p className="suave">Este resumen ordena los pagos registrados en Desvelo. No reemplaza la boleta ni el cuadre del dinero físico.</p></>;
}
