import { hace } from 'comun';
import { corta, iso } from '@/lib/plan';
import { Fila } from '@/lib/supabase';

export const ESTADO_CUENTA: Record<string, [string, string]> = { prueba: ['En prueba', 'lila'], activo: ['Activo', 'ok'], limitado: ['Limitado', 'ojo'], suspendido: ['Suspendido', 'mal'], cerrado: ['Cerrado', ''] };
export const lugarDe = (id: string | null, l: Fila[]): string => { const t = l.find((x) => x.id === id); return t ? (t.padre ? `${lugarDe(t.padre, l)}, ${t.nombre}` : t.nombre) : ''; };
/** Los lugares en orden de árbol, con su profundidad. */
export const arbol = (l: Fila[], padre: string | null = null, n = 0): [Fila, number][] => l.filter((x) => x.padre === padre).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).flatMap((x) => [[x, n] as [Fila, number], ...arbol(l, x.id, n + 1)]);
export const fue = (t: string) => (Date.now() - +new Date(t) < 864e5 ? (hace(t) === 'recién' ? 'recién' : `hace ${hace(t)}`) : `el ${corta(iso(t))}`);
export const aCampo = (n: number, dec: number) => n / 10 ** dec, deCampo = (v: string, dec: number) => Math.round(Number(v || 0) * 10 ** dec);
