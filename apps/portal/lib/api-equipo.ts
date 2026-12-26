import { sb } from './supabase';

/** Inscribir gente y reiniciar claves pasa por el servidor, que tiene la llave para crear cuentas. */
export const apiEquipo = async <T,>(method: string, c?: object, q = ''): Promise<T> => {
  const { data } = await sb.auth.getSession(), r = await fetch(`/api/equipo${q}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, ...(c && { body: JSON.stringify(c) }) });
  const x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(x.error ?? 'No se pudo completar.'); return x;
};
