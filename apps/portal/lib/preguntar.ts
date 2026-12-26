import type { Respuesta, Turno } from './ia';
import { sb } from './supabase';

async function pedir(ruta: string, cuerpo: object, signal: AbortSignal): Promise<Respuesta> {
  const { data } = await sb.auth.getSession(), r = await fetch(ruta, { method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? 'No pude responder. Prueba otra vez.'); return j;
}
/** En el sistema real siempre hay a quién preguntarle. En la demo depende de dónde se abra. */
export const disponible = () => true, sinIa = '';
/** Pregunta a la IA por este local y, si hay uno abierto, por el evento del planificador. La llave vive en el servidor. */
export const preguntar = (local: string, noche: string | null, charla: Turno[], signal: AbortSignal) => pedir('/api/ia', { local, noche, charla }, signal);
/** Lo mismo, para la central. */
export const preguntarCentral = (charla: Turno[], signal: AbortSignal) => pedir('/api/central/ia', { charla }, signal);
