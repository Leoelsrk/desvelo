import 'server-only';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const opciones = { auth: { persistSession: false, autoRefreshToken: false } };

/** Cliente con todos los permisos. Solo se usa en rutas del servidor, después de validar a quien llama. */
export const root = () => createClient(url, process.env.SUPABASE_SECRET_KEY!, opciones);

/** Dirección pública del portal, para armar el enlace de inscripción. Las cabeceras las fija el servidor donde está publicado. */
export const origen = (req: Request) => { const h = req.headers, casa = h.get('x-forwarded-host') ?? h.get('host') ?? new URL(req.url).host; return `${h.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(casa) ? 'http' : 'https')}://${casa}`; };

/** Devuelve los locales donde quien llama es administración, según su propia sesión. */
export async function localesAdmin(req: Request): Promise<string[]> {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return [];
  const { data } = await root().auth.getUser(token);
  if (!data.user) return [];
  const { data: filas } = await root().from('equipo').select('local_id').eq('user_id', data.user.id).eq('rol', 'admin').eq('activo', true);
  return (filas ?? []).map((f) => f.local_id);
}
