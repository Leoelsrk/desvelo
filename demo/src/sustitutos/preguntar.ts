// En la demo no hay servidor ni llave: responde el Claude de quien la mira, y solo si la abre dentro de Claude.
import { conversacion, type Respuesta, type Turno } from '../../../apps/portal/lib/ia';
import { prepararCentral, validarCentral } from '../../../apps/portal/lib/ia-central';
import { preparar, validar } from '../../../apps/portal/lib/ia-local';
import { rpc } from '../../../apps/portal/lib/supabase';
const FALLAS: Record<string, string> = { not_granted: 'Para usar el asistente hay que aceptar el permiso que muestra Claude. Recarga la página para que lo pida otra vez.', rate_limited: 'Se alcanzó el límite de uso de tu cuenta de Claude. Prueba en unos minutos.', session_expired: 'Tu sesión de Claude se cerró. Vuelve a entrar.', refused: 'No puedo ayudar con eso. Prueba pidiéndolo de otra forma.', sampling_disabled: 'El asistente no está disponible en esta cuenta de Claude.' };
export const sinIa = 'En esta demo el asistente responde solo si la abres dentro de Claude con tu cuenta. Todo lo demás funciona igual. En el sistema real responde siempre.';
export const disponible = () => !!(window as any).claude?.use;
async function pedir(abrir: () => Promise<any>, armar: (d: any) => { reglas: string; forma: object; datos: string }, revisar: (o: any, d: any) => Omit<Respuesta, 'usadas' | 'tope'>, de: string, charla: Turno[], signal: AbortSignal): Promise<Respuesta> {
  const pide = await (window as any).claude?.use?.('sample'); if (!pide) throw Object.assign(new Error(sinIa), { calma: true });
  const a = await abrir(), { reglas, forma, datos } = armar(a.datos);
  const v = await pide.json([{ role: 'user', content: `${reglas}\n\nResponde solo con un objeto JSON, sin texto antes ni después, que cumpla este esquema:\n${JSON.stringify(forma)}\n\n${de}:\n${datos}` }, ...conversacion(charla)!], { cache: false, signal })
    .catch((e: any) => { throw new Error(FALLAS[e?.code] ?? 'No pude responder. Prueba otra vez.'); });
  const r = revisar(v, a.datos); if (!r.texto) throw new Error('No pude responder. Prueba otra vez.'); return { ...r, usadas: a.usadas, tope: a.tope };
}
export const preguntar = (local: string, noche: string | null, charla: Turno[], signal: AbortSignal) => pedir(() => rpc('ia_abrir', { p_local: local, p_noche: noche }), preparar, validar, 'Datos del local', charla, signal);
export const preguntarCentral = (charla: Turno[], signal: AbortSignal) => pedir(() => rpc('central_ia_abrir', {}), prepararCentral, validarCentral, 'Datos de la central', charla, signal);
