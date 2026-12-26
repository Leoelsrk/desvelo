import { formato } from 'comun';

/** Entiende un número como se escribe en cada país: "150.000", "150000", "$ 1.234,50" o "12.50". Devuelve NaN si no es un número. */
export function numeroDe(t: string, dec = formato().dec): number {
  const s = t.replace(/[^\d.,-]/g, ''), i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')); if (!/\d/.test(s) || s.lastIndexOf('-') > 0) return NaN; if (i < 0) return Number(s);
  const cola = s.length - i - 1, propio = (1.1).toLocaleString(formato().idioma)[1], unico = s.split(s[i]).length === 2, partes = cola !== 3 || (dec > 2 && s[i] === propio);
  const limpio = (x: string) => x.replace(/[.,]/g, ''); return Number(unico && partes ? `${limpio(s.slice(0, i))}.${s.slice(i + 1)}` : limpio(s));
}
/** Con separador de miles, como se muestra en el resto del portal. */
export const conMiles = (n: number, dec = formato().dec) => (Number.isFinite(n) ? n.toLocaleString(formato().idioma, { maximumFractionDigits: dec }) : '');
