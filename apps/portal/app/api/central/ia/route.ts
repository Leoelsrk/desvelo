import { createClient } from '@supabase/supabase-js';
import { conversacion } from '@/lib/ia';
import { prepararCentral, validarCentral } from '@/lib/ia-central';
import { responder } from '@/lib/responder';
import { root } from '@/lib/servidor';
import type { Fila } from '@/lib/supabase';

// Asistente de la central. Lee con la sesión de quien pregunta y responde con propuestas: aquí no se cambia nada.
export const maxDuration = 120;
const mal = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]; if (!token) return mal('Vuelve a entrar para usar el asistente.', 401);
  const { charla } = await req.json().catch(() => ({})), turnos = conversacion(charla); if (!turnos) return mal('Escribe una pregunta más corta.');
  const yo = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { authorization: `Bearer ${token}` } } });
  const { data: a, error } = await yo.rpc('central_ia_abrir'); // la base comprueba que sea de la central y que quede cupo
  if (error) return error.code === '42501' ? mal('Esto es solo para la central de Desvelo.', 403) : error.code === 'P0001' ? mal(error.message, 409) : mal('Vuelve a entrar para usar el asistente.', 401);
  const uso = () => root().from('central_usos'), devolver = () => uso().delete().eq('id', a.uso), llave = process.env.ANTHROPIC_API_KEY;
  if (!llave) { await devolver(); return mal('Falta conectar la cuenta de inteligencia artificial de la plataforma.', 503); }
  return responder({ llave, ...prepararCentral(a.datos), de: 'Datos de la central', turnos, signal: req.signal, revisar: (o) => validarCentral(o as Fila, a.datos), mas: { usadas: a.usadas, tope: a.tope }, devolver, gasto: (entrada, salida) => uso().update({ entrada, salida }).eq('id', a.uso) });
}
