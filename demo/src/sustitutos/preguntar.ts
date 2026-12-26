// En la demo no hay servidor ni llave: responde el Claude de quien la mira, y solo si la abre dentro de Claude.
import { conversacion, datos, FORMA, REGLAS, type Respuesta, type Turno, validar } from '../../../apps/portal/lib/ia';
import { rpc } from '../../../apps/portal/lib/supabase';
const FALLAS: Record<string, string> = { not_granted: 'Para usar el asistente hay que aceptar el permiso que muestra Claude. Recarga la página para que lo pida otra vez.', rate_limited: 'Se alcanzó el límite de uso de tu cuenta de Claude. Prueba en unos minutos.', session_expired: 'Tu sesión de Claude se cerró. Vuelve a entrar.', refused: 'No puedo ayudar con eso. Prueba pidiéndolo de otra forma.', sampling_disabled: 'El asistente no está disponible en esta cuenta de Claude.' };
const FUERA = 'En la demo, el asistente responde solo cuando la abres dentro de Claude con tu cuenta. En el sistema real funciona para cualquier administrador.';
export async function preguntar(noche: string, charla: Turno[], signal: AbortSignal): Promise<Respuesta> {
  const pide = await (window as any).claude?.use?.('sample'); if (!pide) throw new Error(FUERA);
  const a = await rpc('ia_abrir', { p_noche: noche });
  const v = await pide.json([{ role: 'user', content: `${REGLAS}\n\nResponde solo con un objeto JSON, sin texto antes ni después, que cumpla este esquema:\n${JSON.stringify(FORMA)}\n\nDatos del evento:\n${datos(a.datos)}` }, ...conversacion(charla)!], { cache: false, signal })
    .catch((e: any) => { throw new Error(FALLAS[e?.code] ?? 'No pude responder. Prueba otra vez.'); });
  const r = validar(v, a.datos); if (!r.texto) throw new Error('No pude responder. Prueba otra vez.'); return { ...r, usadas: a.usadas, tope: a.tope };
}
