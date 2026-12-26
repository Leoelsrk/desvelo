// Accesos del equipo: lo que comparten la pantalla de permisos y el asistente.
import { desdeLocal, enLocal, fecha } from 'comun';
import { nombrePermiso, PERMISOS, POR_EVENTO, ROLES } from './permisos';
import { type Fila, sb } from './supabase';

export const apiEquipo = async <T,>(method: string, c?: object, q = ''): Promise<T> => {
  const { data } = await sb.auth.getSession(), r = await fetch(`/api/equipo${q}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, ...(c && { body: JSON.stringify(c) }) });
  const x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(x.error ?? 'No se pudo completar.'); return x;
};
export const TODOS = PERMISOS.flatMap((g) => g[1].map((x) => x[0]));
/** Combinaciones que se repiten, para no marcar permiso por permiso: nombre, qué es, rol, permisos y si conviene para un solo evento. */
export const PLANTILLAS: [string, string, string, string[], boolean][] = [
  ['A cargo de un evento', 'Lo arma y lo vende de principio a fin, con su propia gente', 'oficina', ['eventos', 'planificar', 'mesas', 'cortesias', 'numeros', 'equipo'], true],
  ['Mano derecha', 'Lleva el día a día sin ser administrador general', 'oficina', ['eventos', 'planificar', 'carta', 'inventario', 'personal', 'proveedores', 'artistas', 'mesas', 'cortesias', 'papeles', 'asistente', 'equipo'], false],
  ['Contabilidad', 'Ventas, boletas, contratos y pagos', 'oficina', ['numeros', 'papeles', 'personal', 'proveedores', 'artistas'], false],
  ['Relaciones públicas', 'Lista de invitados, mesas e Instagram', 'oficina', ['cortesias', 'mesas', 'instagram'], false],
];
/** La fecha de término vale el día completo, en la hora del lugar. */
export const finDe = (dia: string) => desdeLocal(`${dia}T23:59`).toISOString(), diaDe = (t: string) => enLocal(t).slice(0, 10);
export const terminado = (m: Fila) => !!m.hasta && +new Date(m.hasta) <= Date.now();
/** Un acceso dicho en una frase. */
export const contar = (rol: string, permisos: string[], noches: string[] | null, hasta: string | null, eventos: Fila[]) => [ROLES[rol]?.[0] ?? rol, permisos.length && `${rol === 'oficina' ? 've' : 'y además'} ${permisos.map((p) => nombrePermiso(p).toLowerCase()).join(', ')}`,
  noches && `solo en ${noches.map((n) => eventos.find((e) => e.id === n)?.nombre ?? 'un evento anterior').join(', ')}`, hasta && `hasta el ${fecha(hasta)}`].filter(Boolean) as string[];
/** Por qué no se puede dar ese acceso, o nada si se puede. La base lo revisa otra vez. */
export const reparo = (x: { rol: string; permisos: string[]; noches: string[] | null }, tengo: string[] | null) => x.rol === 'oficina' && !x.permisos.length ? 'Marca al menos un permiso, o elige un puesto.'
  : x.noches && !x.noches.length ? 'Elige al menos un evento.' : x.noches && (x.rol === 'admin' || x.permisos.some((p) => !POR_EVENTO.includes(p))) ? 'Eso es de todo el local: no se puede dar para un solo evento.'
  : tengo && [x.rol, ...x.permisos].some((p) => p !== 'oficina' && (p === 'equipo' || !tengo.includes(p))) ? 'Solo puedes dar permisos que tú también tienes.' : '';
