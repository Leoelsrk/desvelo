import type { Respuesta, Turno } from './ia';
import { sb } from './supabase';

/** Pregunta a la IA por un evento. La llave vive en el servidor. */
export async function preguntar(noche: string, charla: Turno[], signal: AbortSignal): Promise<Respuesta> {
  const { data } = await sb.auth.getSession(), r = await fetch('/api/ia', { method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ noche, charla }) });
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? 'No pude responder. Prueba otra vez.'); return j;
}
