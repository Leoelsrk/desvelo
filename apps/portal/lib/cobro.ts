import { clp, CHILE, formatoDe } from 'comun';
import type { Fila } from './supabase';

/** La plata de la mensualidad va en la moneda en que cobra Desvelo, no en la del local. */
export const cobro = (x: Fila, monto = x.monto) => clp(monto, x.moneda ? { ...formatoDe({ ...x, palabras: {} }), idioma: 'es-CL' } : CHILE);
/** Un total por moneda: los pesos y los euros no se suman. */
export const sumar = (l: Fila[], f: (x: Fila) => number) => { const m = new Map<string, [number, Fila]>(); for (const x of l) if (f(x)) m.set(x.moneda, [(m.get(x.moneda)?.[0] ?? 0) + f(x), x]); return [...m.values()].map(([n, x]) => cobro(x, n)).join(' y ') || '$0'; };
