'use client';
import { clp, fecha, simbolo } from 'comun';
import { Ctx, enNumero, enPlata, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : null);
const gasto = (n: Fila) => (n.ingresados ? Math.round(n.barra_total / n.ingresados) : null);

/** Los cinco indicadores de la prueba, por noche, contra noches parecidas sin la app. */
export default function Resultados({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('resultados', { p_local: local }), [local], 20000);
  const a = useAccion();
  if (!d) return <Error_ t={error} />;
  const base: Fila[] = d.base, gente = base.reduce((s, b) => s + b.asistentes, 0), ref = gente ? base.reduce((s, b) => s + b.ventas_barra, 0) / gente : null;
  // valor, texto y si llega a la meta; sin datos suficientes no se juzga
  const filas = (n: Fila) => {
    const p = pct(n.con_app, n.ingresados), m = pct(n.con_match, n.con_app), g = gasto(n), dif = g !== null && ref ? Math.round(100 * (g / ref - 1)) : null, v = pct(n.volvieron, n.con_app);
    return [
      [p === null ? '—' : `${p}%`, `${n.con_app} de ${n.ingresados}`, p === null ? null : p >= 30],
      [m === null ? '—' : `${m}%`, `${n.con_match} de ${n.con_app}`, m === null ? null : m >= 25],
      [g === null ? '—' : clp(g), n.otra_caja === null ? 'Falta anotar la otra caja' : dif === null ? 'Sin noche para comparar' : `${dif > 0 ? '+' : ''}${dif}% frente a sin app`, n.otra_caja === null || dif === null || !n.cerrada ? null : dif >= 8],
      [n.entrega_min === null ? '—' : `${String(n.entrega_min).replace('.', ',')} min`, '', n.entrega_min === null ? null : n.entrega_min < 3],
      [v === null ? '—' : `${v}%`, n.retorno_final ? '30 días completos' : 'Aún en curso', v === null || (!n.retorno_final && v < 20) ? null : v >= 20],
    ] as [string, string, boolean | null][];
  };
  return <><Error_ t={error} />{a.aviso}
    {!d.noches.length ? <Vacio>Aparece con la primera noche.</Vacio> : <div className="caja tabla"><table>
      <thead><tr><th>Evento</th><th>Usó la app<br />meta 30%</th><th>Hizo match<br />meta 25%</th><th>Barra por persona<br />meta +8%</th><th>Entrega del pedido<br />meta menos de 3 min</th><th>Volvió en 30 días<br />meta 20%</th></tr></thead>
      <tbody>{d.noches.map((n: Fila) => <tr key={n.id}><td><b>{n.nombre}</b><br /><span className="suave">{fecha(n.abre)}{n.cerrada ? '' : ', en curso'}</span></td>
        {filas(n).map(([v, t, bien], i) => <td key={i}><b style={{ fontSize: 17 }}>{v}</b> {bien !== null && <span className={`eti ${bien ? 'ok' : 'ojo'}`}>{bien ? 'Cumple' : 'Bajo la meta'}</span>}<br /><span className="suave">{t}</span></td>)}</tr>)}</tbody>
    </table></div>}
    <p className="suave">Las metas son una sugerencia inicial, no un estándar del rubro. Para que estos números sirvan, recepción debe contar a quienes entran sin la app, y en Caja debe estar anotado lo que la barra vendió fuera de Desvelo (si no hubo, anota 0). Una sola noche no prueba nada: compara varias del mismo día de la semana.</p>
    <div className="caja pila"><h3>Noches sin la app, para comparar</h3><p className="suave">Anota noches parecidas de antes: mismo día, música y precio.{ref ? ` Promedio actual: ${clp(Math.round(ref))} por persona.` : ''}</p>
      <form className="form" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => {
        await ok(sb.from('noches_base').insert({ local_id: local, nombre: f.nombre, fecha: f.fecha, asistentes: Number(f.asistentes), ventas_barra: Number(f.ventas) }).select()); form.reset(); await recargar(); return 'Noche agregada a la comparación.'; }); }}>
        <label>Evento<input name="nombre" required maxLength={80} placeholder="Viernes 12, sin la app" /></label><label>Fecha<input name="fecha" type="date" required /></label>
        <label>Personas que entraron<input name="asistentes" {...enNumero()} min={1} required /></label><label>Venta total de barra ({simbolo()})<input name="ventas" {...enPlata()} min={0} required /></label><button className="b" disabled={a.ocupado}>Agregar noche</button></form>
      {base.map((b) => <div key={b.id} className="fila entre"><span>{b.nombre}, {b.fecha.split('-').reverse().join('-')}, {b.asistentes} personas, {clp(Math.round(b.ventas_barra / b.asistentes))} por persona</span>
        <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('noches_base').delete().eq('id', b.id).select()); await recargar(); })}>Quitar</button></div>)}
    </div></>;
}
