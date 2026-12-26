import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { MODELO } from '@/lib/claude';
import type { conversacion, Respuesta } from '@/lib/ia';

const mal = (error: string, status: number) => Response.json({ error }, { status });
type Pedido = { llave: string; propia?: boolean; reglas: string; forma: object; datos: string; de: string; turnos: NonNullable<ReturnType<typeof conversacion>>; signal: AbortSignal; revisar: (o: unknown) => Omit<Respuesta, 'usadas' | 'tope'>; mas: object; gasto: (entrada: number, salida: number) => PromiseLike<unknown>; devolver: () => PromiseLike<unknown> };
/** Hace la pregunta a la IA y devuelve la respuesta ya revisada. Lo usan el asistente de cada local y el de la central. */
export async function responder({ llave, propia, reglas, forma, datos, de, turnos, signal, revisar, mas, gasto, devolver }: Pedido): Promise<Response> {
  try {
    const r = await new Anthropic({ apiKey: llave, maxRetries: 1, timeout: 100_000 }).beta.messages.create({
      model: MODELO, max_tokens: 16000, output_config: { effort: 'medium', format: { type: 'json_schema', schema: forma as Record<string, unknown> } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', // si el modelo se niega por error, responde otro
      system: reglas, messages: [{ role: 'user', content: [{ type: 'text', text: `${de}:\n${datos}`, cache_control: { type: 'ephemeral' } }] }, ...turnos],
    }, { signal });
    const u = r.usage; await gasto(u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), u.output_tokens);
    if (r.stop_reason === 'refusal') return mal('No puedo ayudar con eso. Prueba pidiéndolo de otra forma.', 422);
    if (r.stop_reason === 'max_tokens') return mal('La respuesta quedó muy larga. Pide una parte a la vez.', 422);
    const t = r.content.findLast((b) => b.type === 'text'), v = r.stop_reason === 'end_turn' && t ? revisar(JSON.parse(t.text)) : null;
    return v?.texto ? Response.json({ ...v, ...mas, propia }, { headers: { 'cache-control': 'no-store' } }) : mal('No pude responder. Prueba otra vez.', 502);
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) return mal('Lo paré.', 499);
    if (e instanceof Anthropic.APIError) await devolver();
    console.error('Asistente:', e instanceof Anthropic.APIError ? `${e.status ?? 'sin conexión'} ${e.type ?? ''} ${e.requestID ?? ''}` : (e as Error).name); // sin el contenido
    if (e instanceof Anthropic.RateLimitError || (e instanceof Anthropic.APIError && e.status === 529)) return mal('Hay mucha gente preguntando. Prueba en un minuto.', 503);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError || e instanceof Anthropic.BadRequestError) return mal(propia ? 'La cuenta de inteligencia artificial de la empresa rechazó la pregunta. Revisa su saldo y su llave en Conexiones.' : 'El asistente no está disponible. Avisa a quien instaló Desvelo.', 503);
    return mal('No pude responder. Prueba otra vez.', 502);
  }
}
