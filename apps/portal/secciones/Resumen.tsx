'use client';
import { clp } from 'comun';
import { Ctx, Dato, Error_, Vacio } from '@/componentes/ui';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

export default function Resumen({ local }: Ctx) {
  const { datos: d, error } = useDatos(async () => {
    const [n] = await ok(sb.from('noches').select('*').eq('local_id', local).lte('abre', new Date().toISOString()).order('abre', { ascending: false }).limit(1));
    return n ? { n, r: await rpc('resumen_noche', { p_noche: n.id }) } : { n: null, r: null };
  }, [local], 10000);
  if (error) return <Error_ t={error} />;
  if (!d) return null;
  if (!d.r) return <Vacio>Todavía no hay noches. Crea la primera en Noches.</Vacio>;
  const r = d.r; const atender = r.denuncias + r.ayudas + r.fotos_pendientes;
  return <>
    <p className="suave">{d.n.nombre}{d.n.cerrada_en ? ' · cerrada' : ''}</p>
    <div className="rejilla">
      <Dato t="Personas adentro" v={`${r.ingresados} / ${r.aforo}`} n={r.sin_app ? `${r.con_app} con la app, ${r.sin_app} sin la app` : undefined} />
      <Dato t="Ventas en barra" v={clp(r.ventas_barra)} n={r.barra_manual ? `${clp(r.barra_manual)} en venta manual` : undefined} />
      <Dato t="Ventas de entradas" v={clp(r.ventas_entradas)} />
      <Dato t="Pedidos entregados" v={r.pedidos} n={r.espera_min === null ? undefined : `${String(r.espera_min).replace('.', ',')} min de espera promedio`} />
      <Dato t="Matches" v={r.matches} n={`${r.likes} likes enviados`} />
      <Dato t="Fotos del espejo" v={r.con_espejo} n={r.con_app ? `${Math.round(100 * r.con_espejo / r.con_app)}% de quienes usan la app` : undefined} />
      {atender > 0 && <Dato alerta t="Por atender" v={atender} n={`${r.ayudas} de ayuda · ${r.denuncias} denuncias · ${r.fotos_pendientes} fotos`} />}
    </div>
    <div className="caja tabla"><h3 style={{ marginBottom: 8 }}>Lo más vendido</h3>{r.top.length ? <table><thead><tr><th>Producto</th><th className="num">Unidades</th><th className="num">Venta</th></tr></thead><tbody>{r.top.map((t: Fila) => <tr key={t.nombre}><td>{t.nombre}</td><td className="num">{t.unidades}</td><td className="num">{clp(t.venta)}</td></tr>)}</tbody></table> : <p className="suave">Aparece con el primer pedido entregado.</p>}</div>
  </>;
}
