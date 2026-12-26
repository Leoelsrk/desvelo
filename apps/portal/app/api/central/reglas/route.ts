import Anthropic from '@anthropic-ai/sdk';
import { MODELO } from '@/lib/claude';
import { deIa, FORMA_REGLAS, PARTES, REGLAS_IA, revisarPaquete } from '@/lib/reglas';
import { central, root } from '@/lib/servidor';
import type { Fila } from '@/lib/supabase';

// Investiga una parte de la normativa de un territorio, solo cuando alguien de la central lo pide. No guarda nada: devuelve un borrador que se revisa.
export const maxDuration = 300;
const mal = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!(await central(req))) return mal('Esto es solo para la central de Desvelo.', 403);
  const { territorio, parte } = await req.json().catch(() => ({})), p = PARTES.find((x) => x[0] === parte); if (typeof territorio !== 'string' || !/^[0-9a-f-]{36}$/.test(territorio) || !p) return mal('Elige un lugar y una parte.');
  if (!process.env.ANTHROPIC_API_KEY) return mal('Falta conectar la cuenta de inteligencia artificial de la plataforma. Mientras tanto puedes subir un archivo o escribir las reglas a mano.', 503);
  const sb = root(), { data: todos } = await sb.from('territorios').select('id, padre, tipo, nombre, pais'), linea: Fila[] = []; for (let x: Fila | undefined = todos?.find((t) => t.id === territorio); x; x = todos!.find((t) => t.id === x!.padre)) linea.unshift(x);
  const lugar = linea.at(-1); if (!lugar) return mal('Ese lugar ya no existe.', 404);
  const { data: hay } = await sb.from('reglas').select('territorio_id, clave, titulo').in('territorio_id', linea.map((x) => x.id)).neq('estado', 'retirada');
  const ya = (de: string) => (hay ?? []).filter((r) => r.territorio_id === de).map((r) => `- ${r.clave}: ${r.titulo}`).join('\n') || '- nada todavía', arriba = linea.slice(0, -1);
  const pedido = `Lugar: ${linea.map((x) => x.nombre).join(', ')} (${lugar.pais}). Busca lo propio de este nivel: ${lugar.tipo} ${lugar.nombre}.\nHoy es ${new Date().toISOString().slice(0, 10)}.\n\nParte: ${p[1]}. ${p[2]}\n\nYa cargado en este nivel (usa la misma clave si lo corriges):\n${ya(lugar.id)}${arriba.length ? `\n\nYa cargado más arriba (no lo repitas):\n${arriba.map((x) => ya(x.id)).join('\n')}` : ''}`;
  const mensajes: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: pedido }], ia = new Anthropic({ maxRetries: 1 }), tope = AbortSignal.any([req.signal, AbortSignal.timeout(285_000)]);
  try {
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      const r = await ia.beta.messages.stream({
        model: MODELO, max_tokens: 32000, output_config: { effort: 'medium' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', system: REGLAS_IA, messages: mensajes,
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 8 }, { name: 'guardar_reglas', description: 'Entrega las reglas, tasas y feriados que encontraste, con su fuente. Se llama una sola vez, al final.', strict: true, input_schema: FORMA_REGLAS as Anthropic.Beta.BetaTool.InputSchema }],
      }, { signal: tope }).finalMessage();
      if (r.stop_reason === 'pause_turn') { mensajes.push({ role: 'assistant', content: r.content }); continue; } // la búsqueda sigue donde quedó
      const uso = r.content.find((b) => b.type === 'tool_use' && b.name === 'guardar_reglas');
      if (r.stop_reason === 'tool_use' && uso?.type === 'tool_use') return Response.json(revisarPaquete(deIa(uso.input as Fila)), { headers: { 'cache-control': 'no-store' } });
      if (r.stop_reason === 'end_turn' && vuelta < 5) { mensajes.push({ role: 'assistant', content: r.content }, { role: 'user', content: 'Llama ahora a guardar_reglas con lo que encontraste.' }); continue; }
      return mal(r.stop_reason === 'max_tokens' ? 'Salió demasiado largo. Prueba otra vez con esta parte.' : 'No se pudo armar esta parte. Prueba otra vez o súbela en un archivo.', 502);
    }
    return mal('La búsqueda dio demasiadas vueltas. Prueba otra vez con esta parte.', 502);
  } catch (e) {
    if (tope.aborted) return mal('La búsqueda no alcanzó a terminar. Prueba otra vez con esta parte.', 504);
    console.error('Reglas:', e instanceof Anthropic.APIError ? `${e.status ?? 'sin conexión'} ${e.type ?? ''} ${e.requestID ?? ''}` : (e as Error).name);
    return mal(e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError || e instanceof Anthropic.BadRequestError ? 'La cuenta de inteligencia artificial de la plataforma rechazó la búsqueda. Revisa su saldo y su llave.' : 'No se pudo buscar. Prueba en un minuto.', 502);
  }
}
