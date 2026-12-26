import { sb } from './supabase';

async function ir(ruta: string, cuerpo: object) {
  const { data } = await sb.auth.getSession(), r = await fetch(`/api/instagram/${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? 'No se pudo conectar. Prueba otra vez.'); return j;
}
/** Lleva a la página de Instagram donde se da permiso. */
export const conectarInsta = async (local: string) => { location.href = (await ir('conectar', { local })).ir; };
export const responderInsta = async (id: string, texto: string, privado: boolean) => { await ir('responder', { id, texto, privado }); };
/** El asistente ordena lo que espera y propone respuestas. Devuelve cuántos leyó. */
export const leerInsta = async (local: string): Promise<number> => (await ir('leer', { local })).leidos;
