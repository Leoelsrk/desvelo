import { formato } from 'comun';
/** Guarda un archivo creado en el navegador. */
export async function bajar(b: Blob, nombre: string) {
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

export const MEDIO: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', apple_pay: 'Apple Pay', google_pay: 'Google Pay', webpay: 'Webpay', onepay: 'Onepay', otro_sistema: 'Otro sistema del local', simulado: 'App, pago simulado' };
// Excel en español separa con punto y coma. El apóstrofo evita que un texto que parte con = se lea como fórmula.
const celda = (v: unknown) => { const t = String(v ?? ''); return `"${(typeof v !== 'number' && /^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
/** Un monto para sumar en Excel: sin separador de miles, y con la coma o el punto del país solo si la moneda usa centavos. */
export const enPlanilla = (v?: number | string | null) => { if (v === null || v === undefined || v === '') return ''; const { dec, idioma } = formato(), t = (Number(v) / 10 ** dec).toFixed(dec); return dec ? t.replace('.', (1.1).toLocaleString(idioma)[1]) : Number(t); };
/** Filas para abrir en Excel. */
export const planilla = (filas: unknown[][]) => '\ufeff' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
