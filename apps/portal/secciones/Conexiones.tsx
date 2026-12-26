'use client';
import { enLocal, fecha, hora } from 'comun';
import { useState } from 'react';
import { Ctx, Error_, leer, useAccion } from '@/componentes/ui';
import { bajar, enPlanilla } from '@/lib/bajar';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

const PERMISOS: [string, string, string][] = [
  ['leer', 'Llevarse ventas, eventos y carta', 'Para contabilidad, reportes o cuadrar con tu caja'],
  ['carta', 'Actualizar la carta', 'Tu sistema manda productos y precios, y aquí se actualizan solos'],
  ['invitados', 'Traer entradas vendidas en otro lado', 'Por teléfono o por código: la puerta lee la entrada de tu ticketera'],
  ['cobros', 'Cobrar y anotar ventas', 'Tu caja ve los pedidos por pagar, los marca pagados y suma lo que vendió'],
];
// Excel ejecuta celdas que parten con estos signos: se neutralizan.
const celda = (x: unknown) => { const t = String(x ?? ''); return `"${(/^[=+\-@\t]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
const planilla = (v: Fila[]) => '\ufeff' + [['Fecha', 'Hora', 'Tipo', 'Pedido', 'Canal', 'Medio', 'Estado', 'Código producto', 'Producto', 'Cantidad', 'Precio unitario', 'Total'],
  ...v.flatMap((g) => (g.productos.length ? g.productos : [{ nombre: 'Entrada', cantidad: 1, precio: g.monto }]).map((p: Fila) => [enLocal(g.fecha).slice(0, 10), hora(g.fecha), g.tipo, g.pedido, g.canal, g.medio, g.estado.replace(/_/g, ' '), p.sku, p.nombre, p.cantidad, enPlanilla(p.precio), enPlanilla(p.cantidad * p.precio)]))].map((f) => f.map(celda).join(';')).join('\r\n');

/** De quién es la inteligencia artificial que usa el asistente: la incluida en Desvelo o la cuenta de la propia empresa. */
function CuentaIa({ local }: { local: string }) {
  const { datos: d, recargar } = useDatos(() => rpc<Fila>('ia_estado', { p_local: local }), [local]), a = useAccion(), [abre, setAbre] = useState(false);
  const mandar = async (llave: string | null) => { const { data } = await sb.auth.getSession(), r = await fetch('/api/ia/llave', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ local, llave }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? 'No se pudo guardar. Prueba otra vez.'); setAbre(false); recargar(); };
  if (!d) return null;
  return <div className="caja pila"><div><h3>Inteligencia artificial del asistente</h3><p className="suave">{d.propia ? `Usa la cuenta de Claude de tu empresa, con la llave que termina en ${d.pista}. El consumo se paga directo a Anthropic y no hay tope en Desvelo.` : `Usa la incluida en Desvelo: van ${d.usadas} de ${d.tope} preguntas este mes, entre todos tus locales. Si tu empresa tiene cuenta propia de Claude para desarrolladores, puedes usarla aquí.`}</p></div>
    {abre ? <form className="fila abajo" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => { await mandar(f.llave); return 'Cuenta conectada. Las próximas preguntas usan la de tu empresa.'; }); }}><label className="crece">Llave de tu cuenta de Claude<input name="llave" type="password" autoComplete="off" required placeholder="sk-ant-" /></label><button className="b p" disabled={a.ocupado}>Conectar</button><button type="button" className="b" onClick={() => setAbre(false)}>Cancelar</button></form>
      : <div className="fila"><button className="b" onClick={() => setAbre(true)}>{d.propia ? 'Cambiar la llave' : 'Usar la cuenta de mi empresa'}</button>{d.propia && <button className="b rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await mandar(null); return 'Vuelve a usarse la incluida en Desvelo.'; })}>Quitar</button>}</div>}{abre && <p className="suave">Se prueba y se guarda cifrada. Nadie puede volver a verla, ni siquiera administración.</p>}{a.aviso}</div>;
}

export default function Conexiones({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => ok(sb.from('llaves_api').select('id, nombre, final, permisos, activa, usada_en, creado').eq('local_id', local).order('creado', { ascending: false })), [local], 20000);
  const noches = useDatos(async () => (await ok(sb.from('noches').select('id, nombre, abre').eq('local_id', local).order('abre', { ascending: false }).limit(60))).filter((n: Fila) => +new Date(n.abre) < Date.now()), [local]);
  const [elegida, setElegida] = useState(''), [llave, setLlave] = useState(''), [anular, setAnular] = useState(''); const a = useAccion(), b = useAccion(); const n = noches.datos?.find((x: Fila) => x.id === elegida) ?? noches.datos?.[0];
  return <><Error_ t={error || noches.error} />
    <div className="caja pila"><div><h3>¿Ya usas otro sistema? No tienes que dejarlo</h3><p className="suave">Desvelo puede trabajar junto a tu caja, tu ticketera o tu contabilidad. Parte con una planilla, y si quieres que sea automático, crea una llave para quien administra ese sistema.</p></div></div>
    <div className="caja pila"><div><h3>Con planilla, sin instalar nada</h3><p className="suave">Descarga las ventas de una noche y ábrelas en Excel o cárgalas en tu sistema. Para traer datos, pega tu carta en Carta y recetas, y tus invitados en Cortesías y códigos.</p></div>
      <div className="fila abajo"><label className="crece">Evento<select value={n?.id ?? ''} onChange={(e) => setElegida(e.target.value)}>{noches.datos?.map((x: Fila) => <option key={x.id} value={x.id}>{x.nombre}, {fecha(x.abre)}</option>)}</select></label>
        <button className="b p" disabled={!n || b.ocupado} onClick={() => b.correr(async () => { const v = await rpc<Fila[]>('exportar_ventas', { p_noche: n!.id }); if (!v.length) throw new Error('Esa noche todavía no tiene ventas.'); await bajar(new Blob([planilla(v)], { type: 'text/csv;charset=utf-8' }), `ventas-${n!.abre.slice(0, 10)}.csv`); return `Planilla lista, con ${v.length === 1 ? '1 venta' : `${v.length} ventas`}.`; })}>Descargar ventas</button></div>{b.aviso}</div>
    <CuentaIa local={local} />
    <div className="caja pila"><div><h3>Automático, con una llave</h3><p className="suave">Una llave deja que tu otro sistema converse con Desvelo. Entrégala a la persona técnica o al proveedor junto con la guía de conexión. Nunca incluye teléfonos, perfiles ni fotos de tus clientes.</p></div>
      {llave ? <div className="aviso info pila"><b>Copia la llave ahora. No se vuelve a mostrar.</b><code className="enlace-largo">{llave}</code><div className="fila"><button className="b chico p" onClick={() => a.correr(async () => { await navigator.clipboard.writeText(llave); return 'Llave copiada.'; })}>Copiar llave</button><button className="b chico" onClick={() => { setLlave(''); a.setAviso(null); }}>Ya la guardé</button></div></div>
        : <form className="pila" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = leer(form); a.correr(async () => { const p = PERMISOS.map((x) => x[0]).filter((k) => f[k]); if (!p.length) throw new Error('Marca al menos una opción.'); setLlave(await rpc<string>('crear_llave', { p_local: local, p_nombre: f.nombre, p_permisos: p })); form.reset(); recargar(); }); }}>
          <label>Sistema que se conecta<input name="nombre" required maxLength={60} placeholder="Caja del local" /></label><fieldset className="roles"><legend>Qué puede hacer</legend>{PERMISOS.map(([k, t, d]) => <label key={k} className="opcion"><input type="checkbox" name={k} defaultChecked={k === 'leer'} /><span><b>{t}</b><small>{d}</small></span></label>)}</fieldset><div><button className="b" disabled={a.ocupado}>Crear llave</button></div></form>}{a.aviso}</div>
    {!!datos?.length && <div className="caja tabla"><table><thead><tr><th>Sistema</th><th>Puede</th><th>Último uso</th><th /></tr></thead><tbody>{datos.map((l: Fila) => <tr key={l.id} style={l.activa ? undefined : { opacity: .6 }}><td><b>{l.nombre}</b><p className="suave">Termina en {l.final}</p></td><td>{l.permisos.map((p: string) => PERMISOS.find((x) => x[0] === p)?.[1]).join(', ')}</td><td>{l.usada_en ? `${fecha(l.usada_en)}, ${hora(l.usada_en)}` : 'Sin uso todavía'}</td>
      <td>{!l.activa ? <span className="eti">Anulada</span> : anular === l.id ? <div className="fila"><button className="b chico rojo" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('llaves_api').update({ activa: false }).eq('id', l.id).select('id')); setAnular(''); recargar(); return 'Llave anulada. Ese sistema ya no puede conectarse.'; })}>Confirmar</button><button className="b chico" onClick={() => setAnular('')}>Volver</button></div> : <button className="b chico" onClick={() => setAnular(l.id)}>Anular</button>}</td></tr>)}</tbody></table></div>}</>;
}
