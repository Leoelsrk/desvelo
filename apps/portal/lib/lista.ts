import { CATEGORIAS, formato } from 'comun';

const partir = (t: string) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const celdas = (l: string) => (l.includes('\t') ? l.split('\t') : l.includes(';') ? l.split(';') : l.split(',')).map((x) => x.trim());
const llano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** "$5.500" en pesos; "12,50" o "12.50 €" donde hay centavos. */
const precioDe = (t: string) => { const d = formato().dec, n = t.replace(/[^\d.,]/g, ''); if (!d) return /\d/.test(n) ? Number(n.replace(/[.,]/g, '')) : NaN; const m = n.match(/^([\d.,]*?)(?:[.,](\d{1,2}))?$/); return m ? Math.round(Number(`${m[1].replace(/[.,]/g, '') || 0}.${m[2] ?? 0}`) * 10 ** d) : NaN; };

export type Linea<T> = { dato?: T; error?: string; texto: string };
export type ProductoNuevo = { nombre: string; categoria: string; precio: number; descripcion: string; con_alcohol: boolean };

/** Una carta copiada desde Excel: nombre, categoría, precio y descripción opcional. */
export const leerCarta = (t: string): Linea<ProductoNuevo>[] => partir(t).filter((l, i) => i || !/precio/i.test(l)).map((texto) => {
  const [nombre = '', cat = '', valor = '', ...resto] = celdas(texto), categoria = CATEGORIAS.find((c) => llano(c) === llano(cat)), precio = precioDe(valor);
  if (!nombre || nombre.length > 60) return { texto, error: 'Falta el nombre, o pasa de 60 letras.' };
  if (!categoria) return { texto, error: `La categoría debe ser ${CATEGORIAS.join(', ')}.` };
  if (!Number.isInteger(precio) || precio < 1) return { texto, error: 'El precio debe ser un número, por ejemplo 5500.' };
  return { texto, dato: { nombre, categoria, precio, descripcion: resto.join(', ').slice(0, 120), con_alcohol: categoria === 'Tragos' || categoria === 'Cervezas' } };
});

/** Invitados pegados desde WhatsApp o Excel: un nombre y un teléfono por línea. */
export const leerInvitados = (t: string): Linea<{ nombre: string; telefono: string }>[] => partir(t).map((texto) => {
  const m = texto.match(/\+?\d[\d\s().-]{6,}\d/), n = (m?.[0] ?? '').replace(/\D/g, ''), telefono = n.length === 9 ? '56' + n : n, nombre = texto.replace(m?.[0] ?? '', '').replace(/^[\s,;:\-]+|[\s,;:\-]+$/g, '').slice(0, 80);
  if (telefono.length < 11 || telefono.length > 15) return { texto, error: 'Falta un teléfono de 9 cifras.' };
  return nombre ? { texto, dato: { nombre, telefono } } : { texto, error: 'Falta el nombre.' };
});
