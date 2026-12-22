import { rpc } from './sb';

/**
 * Punto único de pago. Hoy solo existe el modo de demostración.
 * Para producción: abrir aquí la pasarela (Webpay Plus o Mercado Pago) en el navegador con el `pago_id`,
 * y que el backend llame a confirmar_pago() cuando la pasarela confirme. La app nunca marca un pago como hecho.
 */
export async function pagar(r: { pago_id?: string; monto?: number }) {
  if (!r.pago_id || !r.monto) return;
  if (process.env.EXPO_PUBLIC_PAGO_SIMULADO !== 'si') throw new Error('El pago aún no está habilitado en este local.');
  await rpc('pagar_simulado', { p_pago: r.pago_id });
}
export const ES_DEMO = process.env.EXPO_PUBLIC_PAGO_SIMULADO === 'si';
