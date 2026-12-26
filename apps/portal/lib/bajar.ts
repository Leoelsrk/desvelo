/** Guarda un archivo creado en el navegador. */
export async function bajar(b: Blob, nombre: string) {
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

export const MEDIO: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', apple_pay: 'Apple Pay', google_pay: 'Google Pay', webpay: 'Webpay', onepay: 'Onepay', otro_sistema: 'Otro sistema del local', simulado: 'App, pago simulado' };
// Excel en español separa con punto y coma. El apóstrofo evita que un texto que parte con = se lea como fórmula.
const celda = (v: unknown) => { const t = String(v ?? ''); return `"${(typeof v !== 'number' && /^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
/** Filas para abrir en Excel. */
export const planilla = (filas: unknown[][]) => '\ufeff' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
