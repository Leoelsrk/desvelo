// Lleva a la base lo que propuso el asistente y la persona aceptó, con los permisos de esa persona. Cada paso sabe cómo deshacerse.
import type { Borrador, Propuesta } from './ia';
import { correoPedido, mensajeTurno } from './operacion';
import { type Fila, ok, rpc, sb } from './supabase';

export type Paso = () => Promise<unknown>;
export type Hecho = { deshacer: Paso; mensajes?: (Borrador & { listo?: Paso })[]; ir?: string };
const contacto = async ([tabla, id]: [string, string]) => ((await ok(sb.from(tabla).select('*').eq('id', id))) as Fila[])[0] ?? {};
export { contacto as buscarContacto };

async function proveedor(local: string, p: Fila): Promise<[string, Paso]> {
  if (p.proveedor_id) return [p.proveedor_id, async () => {}];
  const id = crypto.randomUUID(); await ok(sb.from('proveedores').insert({ id, local_id: local, nombre: p.proveedor }).select()); return [id, () => ok(sb.from('proveedores').update({ activo: false }).eq('id', id).select())];
}
/** Aplica una propuesta que no es del planificador. */
export async function aplicarUna(p: Propuesta, local: string, nombre: string): Promise<Hecho> {
  const d = p.pon!;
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
  if (p.en === 'conteo') { const mover = (x: number, nota: string) => rpc('mover_insumo', { p_insumo: p.id, p_motivo: 'ajuste', p_delta: x, p_nota: nota }); await mover(d.delta, 'Conteo'); return { ir: 'inventario', deshacer: () => mover(-d.delta, 'Conteo deshecho') }; }
  if (p.en === 'informe') { const id = await rpc<string>('guardar_informe', { p_local: local, p_datos: d }); return { ir: `informes/${id}`, deshacer: () => ok(sb.from('informes').delete().eq('id', id).select()) }; }
  throw new Error('Esto se aplica desde el planificador, con el evento abierto.');
}
