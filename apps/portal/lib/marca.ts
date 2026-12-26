// La marca de cada cliente. Su color se ajusta solo lo necesario para que siempre se pueda leer.
import type { Fila } from './supabase';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (c: number[]) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`;
const luz = (h: string) => { const [r, g, b] = rgb(h).map((x) => { const v = x / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** Acerca un color al negro o al blanco hasta que se lea sobre el fondo. */
export const legible = (color: string, fondo: string) => { const hacia = luz(fondo) > 0.4 ? 0 : 255; let c = color; for (let i = 0; i < 30 && contraste(c, fondo) < 4.6; i++) c = hex(rgb(c).map((x) => x + (hacia - x) * 0.08)); return c; };
export const colorDe = (color: unknown, oscuro = false) => { if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) return undefined; const f = legible(color, oscuro ? '#0F0A19' : '#EDE8F8'); return { '--fuerte': f, '--sobre': contraste(f, '#ffffff') >= 4.5 ? '#ffffff' : '#160E26' } as React.CSSProperties; };
export type MarcaDe = { nombre?: string; color?: string; logo?: string };
export const marcaDe = (c?: Fila | null): MarcaDe => c?.marca ?? {};
