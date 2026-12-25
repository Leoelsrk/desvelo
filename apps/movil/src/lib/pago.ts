import { rpc } from './sb';

export type Medio = 'apple_pay' | 'google_pay' | 'webpay' | 'onepay' | 'caja';

/**
 * Punto único de pago. Hoy solo existe el modo de demostración.
 * Para producción: abrir aquí la pasarela según el medio, con el `pago_id`, y que el backend llame a confirmar_pago()
 * cuando la pasarela confirme. La app nunca marca un pago como hecho. Qué contratar para cada medio: docs/PAGOS.md
 */
export async function pagar(r: { pago_id?: string; monto?: number }, medio: Medio) {
  if (!r.pago_id || !r.monto) return;
  if (medio === 'caja') { await rpc('pagar_en_caja', { p_pago: r.pago_id }); return; }
  if (process.env.EXPO_PUBLIC_PAGO_SIMULADO !== 'si') throw new Error('El pago aún no está habilitado en este local.');
  await rpc('pagar_simulado', { p_pago: r.pago_id, p_medio: medio });
}
export const ES_DEMO = process.env.EXPO_PUBLIC_PAGO_SIMULADO === 'si';
