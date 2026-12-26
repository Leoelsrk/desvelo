// Lleva a la base lo que propuso el asistente de la central y la persona aceptó. Cada paso sabe cómo deshacerse.
import type { Hecho } from './aplicar';
import type { Propuesta } from './ia';
import { rpc } from './supabase';

export async function aplicarCentral(p: Propuesta): Promise<Hecho> {
  const { antes, cliente, ...d } = p.pon!, ficha = (id: string) => `clientes/${id}`, estado = (e: string, m = '', solo = false) => rpc('central_estado', { p_cliente: p.id, p_estado: e, p_mensaje: m, p_por_pago: solo });
  if (p.en === 'c_pago') { await rpc('central_cobro', { p_cobro: p.id, p_estado: 'pagado', p_medio: d.medio, p_pagado: d.pagado }); return { ir: 'cobros', deshacer: () => rpc('central_cobro', { p_cobro: p.id, p_estado: 'pendiente' }) }; }
  if (p.en === 'c_anular') { await rpc('central_cobro', { p_cobro: p.id, p_estado: 'anulado' }); return { ir: 'cobros', deshacer: () => rpc('central_cobro', { p_cobro: p.id, p_estado: 'pendiente' }) }; }
  if (p.en === 'c_cobro') { const id = await rpc<string>('central_cobrar', { p_cliente: cliente, p_concepto: d.concepto, p_monto: d.monto, p_vence: d.vence }); return { ir: 'cobros', deshacer: () => rpc('central_cobro', { p_cobro: id, p_estado: 'anulado' }) }; }
  if (p.en === 'c_estado') { await estado(d.estado, d.mensaje); return { ir: ficha(p.id!), deshacer: () => estado(antes[0], antes[1], antes[2]) }; }
  if (p.en === 'c_ficha') { const guardar = (x: object) => rpc('central_guardar_cliente', { p_cliente: p.id, p: x }); await guardar(d); return { ir: ficha(p.id!), deshacer: () => guardar(antes) }; }
  if (p.en === 'c_aviso') { const id = await rpc<string>('central_avisar', { p: d }); return { ir: 'avisos', deshacer: () => rpc('central_quitar_aviso', { p_id: id }) }; }
  if (p.en === 'c_cliente') { const r = await rpc<{ cliente: string }>('central_crear_cliente', { p: d }); return { ir: ficha(r.cliente), deshacer: () => rpc('central_descartar_cliente', { p_cliente: r.cliente }) }; }
  if (p.en === 'c_lugar') { const poner = (t: string | null) => rpc('central_ubicar', { p_local: p.id, p_territorio: t }); await poner(d.territorio); return { ir: ficha(cliente), deshacer: () => poner(antes) }; }
  throw new Error('Eso no se puede aplicar desde la central.');
}
