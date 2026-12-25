'use client';
import { clp, fecha } from 'comun';
import { useState } from 'react';
import { Ctx, Dato, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const MEDIO: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', apple_pay: 'Apple Pay', google_pay: 'Google Pay', webpay: 'Webpay', onepay: 'Onepay', otro_sistema: 'Otro sistema del local', simulado: 'App, pago simulado' };
const CANAL: Record<string, string> = { manual: 'Venta manual', caja: 'App, pagado en caja', ventanilla: 'Ventanilla', otro_sistema: 'Otro sistema del local' };
const ESTADO: Record<string, string> = { pagado: 'Cobrado', por_reembolsar: 'Por reembolsar', reembolsado: 'Reembolsado' };
// Excel en español separa con punto y coma. El apóstrofo evita que un texto que parte con = se lea como fórmula.
const celda = (v: unknown) => { const t = String(v ?? ''); return `"${(typeof v !== 'number' && /^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
const planilla = (filas: unknown[][]) => '\ufeff' + filas.map((f) => f.map(celda).join(';')).join('\r\n');

export default function Caja({ local }: Ctx) {
  const noches = useDatos(() => ok(sb.from('noches').select('id,nombre,abre').eq('local_id', local).lte('abre', new Date().toISOString()).order('abre', { ascending: false }).limit(40)), [local]);
  const [cual, setCual] = useState(''); const id = cual || noches.datos?.[0]?.id;
  const { datos: c, error, recargar } = useDatos(async () => (id ? rpc('caja_noche', { p_noche: id }) : null), [id], 15000);
  const a = useAccion();
  if (noches.datos && !noches.datos.length) return <Vacio>Aparece con la primera noche.</Vacio>;
  if (!c) return <Error_ t={error || noches.error} />;
  const suma = (k: string) => c.medios.reduce((s: number, m: Fila) => s + m[k], 0), hora = (x: string) => new Date(x).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Santiago' });
  const bajar = () => {
    const csv = planilla([['Fecha y hora', 'Concepto', 'Origen', 'Pedido', 'Detalle', 'Medio de pago', 'Monto', 'Estado', 'Referencia', 'Folio boleta'],
      ...c.movimientos.map((m: Fila) => [hora(m.creado), m.concepto, CANAL[m.canal] ?? 'App', m.codigo ? `#${m.codigo}` : '', m.detalle, MEDIO[m.medio] ?? m.medio, m.monto, ESTADO[m.estado], m.referencia, m.boleta_folio])]);
    const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a');
    l.href = u; l.download = `caja-${c.abre.slice(0, 10)}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
  return <><Error_ t={error} />{a.aviso}
    <div className="fila entre"><label style={{ width: 300, maxWidth: '100%' }}>Noche<select value={id} onChange={(e) => setCual(e.target.value)}>{noches.datos?.map((n) => <option key={n.id} value={n.id}>{n.nombre}, {fecha(n.abre)}</option>)}</select></label>
      <button className="b p" disabled={!c.movimientos.length} onClick={bajar}>Descargar para Excel</button></div>
    {!c.cerrada && <p className="aviso info">La noche sigue abierta: estos montos todavía pueden cambiar.</p>}
    <div className="rejilla"><Dato t="Total cobrado" v={clp(suma('cobrado'))} /><Dato t="Ya reembolsado" v={clp(suma('reembolsado'))} /><Dato t="Por reembolsar" v={clp(suma('por_reembolsar'))} alerta={suma('por_reembolsar') > 0} /><Dato t="Queda para el local" v={clp(suma('neto'))} n="Antes de comisiones e impuestos" /></div>
    <div className="caja tabla">{c.medios.length ? <table><thead><tr><th>Medio de pago</th><th>Concepto</th><th className="num">Pagos</th><th className="num">Cobrado</th><th className="num">Reembolsos</th><th className="num">Queda</th></tr></thead>
      <tbody>{c.medios.map((m: Fila) => <tr key={m.medio + m.concepto}><td>{MEDIO[m.medio] ?? m.medio}</td><td>{m.concepto}</td><td className="num">{m.cantidad}</td><td className="num">{clp(m.cobrado)}</td><td className="num">{clp(m.reembolsado + m.por_reembolsar)}</td><td className="num"><b>{clp(m.neto)}</b></td></tr>)}</tbody></table> : <p className="suave">Todavía no hay pagos en esta noche.</p>}</div>
    <form key={`${id}${c.otra_caja}`} className="caja form" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { await rpc('guardar_otra_caja', { p_noche: id, p_monto: f.monto === '' ? null : Number(f.monto) }); await recargar(); return 'Guardado. Ya cuenta en Resultados.'; }); }}>
      <label>Venta de barra en otra caja ($)<input name="monto" type="number" min={0} defaultValue={c.otra_caja ?? ''} placeholder="Sin anotar" /></label><button className="b" disabled={a.ocupado}>Guardar</button>
      <p className="suave">Si la barra también vendió con la caja habitual del local, anota aquí ese total. No repitas lo que ya registraste como venta manual. No se suma arriba: se usa en Resultados.</p></form>
    <p className="suave">Este resumen ordena los pagos registrados en Desvelo. No reemplaza la boleta ni el cuadre del dinero físico.</p></>;
}
