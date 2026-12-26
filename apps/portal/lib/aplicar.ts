// Lleva a la base lo que propuso el asistente y la persona aceptó, con los permisos de esa persona. Cada paso sabe cómo deshacerse.
import { apiEquipo } from './api-equipo';
import { armarPlan, dimensionar, haciaPlan, tipoDe } from './dimension';
import type { Borrador, Propuesta } from './ia';
import { azar } from './codigo';
import { correoPedido, mensajeTurno } from './operacion';
import { iso, mas } from './plan';
import { type Fila, ok, rpc, sb } from './supabase';

export type Paso = () => Promise<unknown>;
export type Hecho = { deshacer: Paso; mensajes?: (Borrador & { listo?: Paso })[]; ir?: string; codigo?: { nombre: string; enlace: string } };
const contacto = async ([tabla, id]: [string, string]) => ((await ok(sb.from(tabla).select('*').eq('id', id))) as Fila[])[0] ?? {};
export { contacto as buscarContacto };

async function proveedor(local: string, p: Fila): Promise<[string, Paso]> {
  if (p.proveedor_id) return [p.proveedor_id, async () => {}];
  const id = crypto.randomUUID(); await ok(sb.from('proveedores').insert({ id, local_id: local, nombre: p.proveedor }).select()); return [id, () => ok(sb.from('proveedores').update({ activo: false }).eq('id', id).select())];
}
/** Las gestiones: crea o cambia lo que la persona aceptó y sabe dejarlo como estaba. */
async function gestionar(p: Propuesta, local: string): Promise<Hecho> {
  const { accion, datos: d, antes, tabla, ir } = p.pon!, crear = async (t: string, a: string, x: Fila, quitar?: (id: string) => Promise<unknown>, id: string = crypto.randomUUID()): Promise<Hecho> => { await ok(sb.from(t).insert({ id, local_id: local, ...x }).select()); return { ir: a, deshacer: () => (quitar ? quitar(id) : ok(sb.from(t).delete().eq('id', id).select())) }; };
  if (tabla) { const pon = (x: Fila) => ok(sb.from(tabla).update(x).eq('id', p.id).select()).then((r) => { if (!(r as Fila[]).length) throw new Error('Ese dato ya no está o tu permiso no alcanza para cambiarlo.'); }); await pon(d); return { ir, deshacer: () => pon(antes) }; }
  switch (accion) {
    case 'evento_nuevo': return crear('noches', 'noches', d, async (id) => { if (d.publicada) await ok(sb.from('noches').update({ publicada: false }).eq('id', id).select()); await rpc('descartar_noche', { p_noche: id }); }, p.pon!.id).catch((e) => { throw /exclu|cruza|overlap|conflicting/i.test(String(e?.message)) ? new Error(`${d.nombre} se cruza con otro evento.`) : e; });
    case 'producto_nuevo': return crear('productos', 'carta', d);
    case 'insumo_nuevo': return crear('insumos', 'inventario', d, (id) => rpc('quitar_insumo', { p_insumo: id }));
    case 'codigo_nuevo': return crear('codigos', 'codigos', { ...d, codigo: azar() }, (id) => ok(sb.from('codigos').update({ activo: false }).eq('id', id).select()));
    case 'promo_nueva': return crear('promociones', 'promos', { likes_bono: 0, ...d });
    case 'artista_nuevo': return crear('artistas', 'artistas', d, (id) => ok(sb.from('artistas').update({ activo: false }).eq('id', id).select()), p.pon!.id);
    case 'presentacion_nueva': return crear('presentaciones', 'artistas', d);
    case 'mesa_reservar': { const r = await rpc<string>('reservar_en_local', { p_noche: d.evento, p_mesa: p.id, p_nombre: d.nombre, p_telefono: d.telefono, p_personas: d.personas, p_motivo: d.motivo, p_nota: d.nota }); return { ir: 'mesas', deshacer: () => rpc('cancelar_reserva', { p_reserva: r, p_devolver: true }) }; }
    case 'ley_marcar': await rpc('cumplir', { p_local: local, ...d }); return { ir: 'normas', deshacer: () => rpc('cumplir', { p_local: local, ...d, p_estado: antes, p_nota: '', p_vence: null }) };
    case 'acceso_nuevo': { const r = await apiEquipo<{ id: string; enlace: string | null }>('POST', { local_id: local, ...d }); return { ir: 'equipo', deshacer: () => ok(sb.from('equipo').update({ activo: false }).eq('id', r.id).select()), ...(r.enlace && { codigo: { nombre: d.nombre, enlace: r.enlace } }) }; }
    case 'acceso_copiar': { const id = await rpc<string>('sumar_al_local', { p_equipo: p.id, p_local: d.lugar, p_rol: d.rol, p_permisos: d.permisos }); return { ir: 'equipo', deshacer: () => ok(sb.from('equipo').update({ activo: false }).eq('id', id).select()) }; }
    case 'dimensionar': { const c = dimensionar(d.medidas), hoy = iso(new Date()), dia = iso(d.abre), para = (n: number) => { const x = mas(dia, -n); return x < hoy ? (dia < hoy ? dia : hoy) : x; }, plan = await rpc<Fila>('plan_noche', { p_noche: d.evento });
      if (!plan.plan) { const x = armarPlan(tipoDe(c.m), c, para, d.costos, d); await rpc('crear_plan', { p_noche: d.evento, p_tipo: tipoDe(c.m), p_plata: { personas: c.m.personas, medidas: c.m }, p_tarjetas: x.tarjetas, p_horas: x.horas }); return { ir: `planificar/${d.evento}`, deshacer: () => rpc('quitar_plan', { p_noche: d.evento }) }; }
      const x = haciaPlan(c, plan.tarjetas as never, para, d.costos), orden = Math.max(0, ...plan.tarjetas.map((t: Fila) => t.orden)) + 1, ids: string[] = [], era = { personas: plan.plan.personas, medidas: plan.plan.medidas }, volver = async () => { for (const id of ids) await ok(sb.from('plan_tarjetas').delete().eq('id', id).select()); for (const y of x.cambian) await ok(sb.from('plan_tarjetas').update({ cantidad: y.antes }).eq('id', y.id).select()); await ok(sb.from('planes').update(era).eq('noche_id', d.evento).select()); };
      try { for (const [i, y] of x.nuevas.entries()) { const id = crypto.randomUUID(); await ok(sb.from('plan_tarjetas').insert({ id, noche_id: d.evento, local_id: local, ...y, orden: orden + i }).select()); ids.push(id); } for (const y of x.cambian) await ok(sb.from('plan_tarjetas').update({ cantidad: y.cantidad }).eq('id', y.id).select()); await ok(sb.from('planes').update({ personas: c.m.personas, medidas: c.m }).eq('noche_id', d.evento).select()); } catch (e) { await volver().catch(() => {}); throw e; }
      return { ir: `planificar/${d.evento}`, deshacer: volver }; }
  }
  throw new Error('Esa gestión se hace desde su pantalla.');
}
/** Aplica una propuesta que no es del planificador. */
export async function aplicarUna(p: Propuesta, local: string, nombre: string): Promise<Hecho> {
  const d = p.pon!; if (p.en === 'gestion') return gestionar(p, local);
  if (p.en === 'pedido') { const [id, quitar] = await proveedor(local, d); let c: string; try { c = await rpc<string>('guardar_compra', { p_local: local, p_datos: { ...d, proveedor_id: id } }); } catch (e) { await quitar(); throw e; }
    const f = await contacto(['proveedores', id]); return { ir: 'proveedores', deshacer: async () => { await rpc('marcar_compra', { p_compra: c, p_estado: 'anulada' }); await quitar(); }, mensajes: [{ nombre: d.proveedor, a: ['proveedores', id], ...correoPedido({ ...d, contacto: f.contacto }, nombre), listo: () => rpc('marcar_compra', { p_compra: c, p_estado: 'enviada' }) }] }; }
  if (p.en === 'llegada') {
    if (p.id) { await rpc('recibir_compra', { p_compra: p.id, p_items: d.items, p_total: d.total }); return { ir: 'inventario', deshacer: () => rpc('deshacer_recepcion', { p_compra: p.id }) }; }
    const [id, quitar] = await proveedor(local, d), c = await rpc<string>('guardar_compra', { p_local: local, p_datos: { ...d, proveedor_id: id } }); try { await rpc('recibir_compra', { p_compra: c }); } catch (e) { await rpc('marcar_compra', { p_compra: c, p_estado: 'anulada' }); await quitar(); throw e; } return { ir: 'inventario', deshacer: async () => { await rpc('deshacer_recepcion', { p_compra: c }); await rpc('marcar_compra', { p_compra: c, p_estado: 'anulada' }); await quitar(); } }; }
  if (p.en === 'turnos') { const gente = d.personas.length ? ((await ok(sb.from('personas').select('id, nombre, valor').in('id', d.personas))) as Fila[]) : [], ids = await rpc<string[]>('pedir_turnos', { p_noche: d.noche, p_cargo: d.cargo, p_cantidad: d.cantidad, p_entra: d.entra, p_sale: d.sale, p_valor: d.valor, p_personas: d.personas });
    return { ir: 'personal', deshacer: () => ok(sb.from('turnos').delete().in('id', ids).select()), mensajes: d.personas.flatMap((x: string) => { const g = gente.find((y) => y.id === x); return g ? [{ nombre: g.nombre, a: ['personas', x] as [string, string], ...mensajeTurno({ ...d, nombre: g.nombre, valor: d.valor || g.valor }, { nombre: d.evento, abre: d.abre }, nombre) }] : []; }) }; }
  const crear = async (tabla: string, ir: string): Promise<Hecho> => { const id = crypto.randomUUID(), { retencion, ...x } = d; await ok(sb.from(tabla).insert({ id, local_id: local, ...x, ...(retencion !== undefined && { retencion }) }).select()); return { ir, deshacer: () => (tabla === 'personas' ? ok(sb.from(tabla).update({ activo: false }).eq('id', id).select()) : ok(sb.from(tabla).delete().eq('id', id).select())) }; };
  if (p.en === 'persona') return crear('personas', 'personal'); if (p.en === 'documento') return crear('papeles', 'papeles');
  if (p.en === 'pago') { const e = await rpc<string>('anotar_pago', { p_tipo: d.tipo, p_id: p.id, p_monto: d.monto, p_medio: d.medio, p_clave: crypto.randomUUID(), p_nota: d.nota }); return { ir: { turno: 'personal', compra: 'proveedores', artista: 'artistas' }[d.tipo as string], deshacer: () => rpc('quitar_pago', { p_pago: e }) }; }
  if (p.en === 'papel_pagado') { const poner = (x: string | null) => ok(sb.from('papeles').update({ pagado: x }).eq('id', p.id!).select()); await poner(d.pagado); return { ir: 'papeles', deshacer: () => poner(null) }; }
  if (p.en === 'conteo') { const mover = (x: number, nota: string) => rpc('mover_insumo', { p_insumo: p.id, p_motivo: 'ajuste', p_delta: x, p_nota: nota }); await mover(d.delta, 'Conteo'); return { ir: 'inventario', deshacer: () => mover(-d.delta, 'Conteo deshecho') }; }
  if (p.en === 'informe') { const id = await rpc<string>('guardar_informe', { p_local: local, p_datos: d }); return { ir: `informes/${id}`, deshacer: () => ok(sb.from('informes').delete().eq('id', id).select()) }; }
  throw new Error('Esto se aplica desde el planificador, con el evento abierto.');
}
