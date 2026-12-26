import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { conversacion } from '@/lib/ia';
import { preparar, validar } from '@/lib/ia-local';
import { abrirLlave } from '@/lib/llaves';
import { MODELO } from '@/lib/claude';
import { root } from '@/lib/servidor';

// Asistente de la administración. Lee con la sesión de quien pregunta, así que ve solo lo que esa persona puede ver, y responde con propuestas: aquí no se cambia nada.
// Usa la cuenta de inteligencia artificial de la empresa si la conectó en Conexiones; si no, la de la plataforma.
export const maxDuration = 120;
const mal = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]; if (!token) return mal('Vuelve a entrar para usar el asistente.', 401);
  const { local, noche, charla } = await req.json().catch(() => ({})), turnos = conversacion(charla);
  const id = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/.test(x);
  if (!id(local) || (noche != null && !id(noche)) || !turnos) return mal('Escribe una pregunta más corta.');
  // La base comprueba que tenga el permiso en este local y que quede cupo este mes.
  const yo = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { authorization: `Bearer ${token}` } } });
  const { data: a, error } = await yo.rpc('ia_abrir', { p_local: local, p_noche: noche ?? null });
  if (error) return error.code === 'P0001' ? mal(error.message, /rol/.test(error.message) ? 403 : 409) : mal('Vuelve a entrar para usar el asistente.', 401);
  const uso = () => root().from('ia_usos'), devolver = () => uso().delete().eq('id', a.uso); // no hubo respuesta: esa pregunta no cuenta
  const llave = a.propia ? await abrirLlave(a.grupo) : process.env.ANTHROPIC_API_KEY;
  if (!llave) { await devolver(); return mal(a.propia ? 'La cuenta de inteligencia artificial de la empresa ya no se puede leer. Vuelve a conectarla en Conexiones.' : 'El asistente todavía no está conectado. Se conecta en Conexiones o lo activa quien instaló Desvelo.', 503); }
  const { reglas, forma, datos } = preparar(a.datos);
  try {
    const r = await new Anthropic({ apiKey: llave, maxRetries: 1, timeout: 100_000 }).beta.messages.create({
      model: MODELO, max_tokens: 16000, output_config: { effort: 'medium', format: { type: 'json_schema', schema: forma } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', // si el modelo se niega por error, responde otro
      system: reglas, messages: [{ role: 'user', content: [{ type: 'text', text: `Datos del local:\n${datos}`, cache_control: { type: 'ephemeral' } }] }, ...turnos],
    }, { signal: req.signal });
    const u = r.usage; await uso().update({ entrada: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), salida: u.output_tokens }).eq('id', a.uso);
    if (r.stop_reason === 'refusal') return mal('No puedo ayudar con eso. Prueba pidiéndolo de otra forma.', 422);
    if (r.stop_reason === 'max_tokens') return mal('La respuesta quedó muy larga. Pide una parte a la vez.', 422);
    const t = r.content.findLast((b) => b.type === 'text'), v = r.stop_reason === 'end_turn' && t ? validar(JSON.parse(t.text), a.datos) : null;
    return v?.texto ? Response.json({ ...v, usadas: a.usadas, tope: a.tope, propia: a.propia }, { headers: { 'cache-control': 'no-store' } }) : mal('No pude responder. Prueba otra vez.', 502);
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) return mal('Lo paré.', 499);
    if (e instanceof Anthropic.APIError) await devolver();
    console.error('Asistente:', e instanceof Anthropic.APIError ? `${e.status ?? 'sin conexión'} ${e.type ?? ''} ${e.requestID ?? ''}` : (e as Error).name); // sin el contenido
    if (e instanceof Anthropic.RateLimitError || (e instanceof Anthropic.APIError && e.status === 529)) return mal('Hay mucha gente preguntando. Prueba en un minuto.', 503);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError || e instanceof Anthropic.BadRequestError) return mal(a.propia ? 'La cuenta de inteligencia artificial de la empresa rechazó la pregunta. Revisa su saldo y su llave en Conexiones.' : 'El asistente no está disponible. Avisa a quien instaló Desvelo.', 503);
    return mal('No pude responder. Prueba otra vez.', 502);
  }
}
