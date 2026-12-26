// Lo que se le puede ordenar al asistente sin gastar una pregunta: aplicar, descartar o deshacer lo que propuso, y abrir una pantalla.
export type Orden = { que: 'aplicar' | 'descartar' | 'deshacer' } | { que: 'abrir'; sec: string; nombre: string };
const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[¡!¿?.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
const FIJAS: [Extract<Orden, { que: string }>['que'] & ('aplicar' | 'descartar' | 'deshacer'), RegExp][] = [
  ['aplicar', /^(si |ya |ok |dale |bueno )*(aplica(lo|la|los|las|r)?|confirm(o|a|ar|alo|ado))( todos?| todo| los cambios| el cambio)?( por favor)?$/],
  ['descartar', /^(no )?(descarta(lo|la|los|las|r)?|no (lo |los |la |las )?apliques( nada| eso)?)( todo| los cambios| la propuesta)?( por favor)?$/],
  ['deshacer', /^((no|mejor|uy|perdon|oye|ya|me arrepenti|me equivoque) )*(deshace?(lo|la|los|las|r)?|deshaz(lo|la|los|las)?)( todo| eso| esto| lo ultimo| lo anterior| los cambios| el cambio| el ultimo cambio| los ultimos cambios)?( que (hiciste|aplicaste|hice|aplique))?( por favor)?$/],
];
const IR = /^(?:abre|abrir|abreme|ve a|anda a|vamos a|ir a|llevame a|muestrame|quiero ver|entra a) (?:(?:la|el|los|las|mi|mis|seccion|pantalla|de) )*(.+)$/;
/** Entiende una orden solo si es inequívoca. Lo demás se le pregunta a la inteligencia artificial. */
export function ordenDe(t: string, secciones: [string, string][] = []): Orden | null {
  const x = llano(t), fija = FIJAS.find((f) => f[1].test(x)); if (fija) return { que: fija[0] };
  const pide = x.match(IR)?.[1].replace(/ por favor$/, ''); if (!pide) return null;
  const de = (s: [string, string]) => llano(s[1]).replace(/^mis? /, ''), igual = secciones.filter((s) => de(s) === pide), parte = secciones.filter((s) => { const n = de(s); return n.startsWith(`${pide} `) || n.split(' y ').some((y) => y === pide); }), sale = igual.length ? igual : parte;
  return sale.length === 1 ? { que: 'abrir', sec: sale[0][0], nombre: sale[0][1] } : null;
}
