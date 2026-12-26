import Anthropic from '@anthropic-ai/sdk';
import { cifrar } from '@/lib/llaves';
import { localesAdmin, root } from '@/lib/servidor';

// Administración conecta o quita la cuenta de inteligencia artificial de su empresa. La llave entra una vez, se prueba y se guarda cifrada: nunca se devuelve.
const mal = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const { local, llave } = await req.json().catch(() => ({})); if (!(await localesAdmin(req, true)).includes(local)) return mal('Esto lo cambia alguien de administración sin fecha de término.', 403);
  const { data: l } = await root().from('locales').select('grupo').eq('id', local).single(); if (!l) return mal('No encontré el local.', 404);
  if (llave === null) { const { error } = await root().from('ia_llaves').delete().eq('grupo', l.grupo); return error ? mal('No se pudo quitar. Prueba otra vez.', 502) : Response.json({ ok: true }); }
  if (typeof llave !== 'string' || !/^sk-ant-[\w-]{20,300}$/.test(llave.trim())) return mal('Esa llave no tiene la forma correcta. Cópiala completa: parte con sk-ant-.');
  try { await new Anthropic({ apiKey: llave.trim(), maxRetries: 1, timeout: 15_000 }).models.list({ limit: 1 }); } // pregunta gratis: solo comprueba que la llave sirva
  catch (e) { return e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError ? mal('Claude no aceptó esa llave. Revisa que esté activa.') : mal('No pude comprobar la llave ahora. Prueba en un minuto.', 502); }
  const { error } = await root().from('ia_llaves').upsert({ grupo: l.grupo, cifrada: cifrar(llave.trim()), pista: llave.trim().slice(-4), creada: new Date().toISOString() }); return error ? mal('No se pudo guardar. Prueba otra vez.', 502) : Response.json({ ok: true });
}
