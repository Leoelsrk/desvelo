import type { Paquete } from './reglas';
import { sb } from './supabase';

/** Investiga una parte de la normativa de un territorio con inteligencia artificial. Devuelve un paquete ya revisado en su forma, que entra como borrador. */
export async function buscarReglas(territorio: string, parte: string, signal: AbortSignal): Promise<{ paquete: Paquete; fuera: number }> {
  const { data } = await sb.auth.getSession(), r = await fetch('/api/central/reglas', { method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ territorio, parte }) });
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? 'La búsqueda no alcanzó a terminar. Prueba otra vez con esta parte.'); return j;
}
