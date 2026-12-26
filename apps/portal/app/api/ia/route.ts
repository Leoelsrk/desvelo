import { createClient } from '@supabase/supabase-js';
import { conversacion } from '@/lib/ia';
import { preparar, validar } from '@/lib/ia-local';
import { abrirLlave } from '@/lib/llaves';
import { responder } from '@/lib/responder';
import { root } from '@/lib/servidor';
import type { Fila } from '@/lib/supabase';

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
  return responder({ llave, propia: a.propia, reglas, forma, datos, de: 'Datos del local', turnos, signal: req.signal, revisar: (o) => validar(o as Fila, a.datos), mas: { usadas: a.usadas, tope: a.tope }, devolver, gasto: (entrada, salida) => uso().update({ entrada, salida }).eq('id', a.uso) });
}
