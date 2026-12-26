import 'server-only';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const opciones = { auth: { persistSession: false, autoRefreshToken: false } };

/** Cliente con todos los permisos. Solo se usa en rutas del servidor, después de validar a quien llama. */
export const root = () => createClient(url, process.env.SUPABASE_SECRET_KEY!, opciones);

/** Dirección pública del portal, para armar el enlace de inscripción. Las cabeceras las fija el servidor donde está publicado. */
export const origen = (req: Request) => { const h = req.headers, casa = h.get('x-forwarded-host') ?? h.get('host') ?? new URL(req.url).host; return `${h.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(casa) ? 'http' : 'https')}://${casa}`; };

/** Quien llama, según su propia sesión. */
export async function quien(req: Request): Promise<string | null> { const token = req.headers.get('authorization')?.replace(/^Bearer /, ''); if (!token) return null; const { data } = await root().auth.getUser(token); return data.user?.id ?? null; }

/** Devuelve los locales donde quien llama es administración, según su propia sesión. Con `sinTermino`, solo si su acceso no vence. */
export async function localesAdmin(req: Request, sinTermino = false): Promise<string[]> {
  const yo = await quien(req); if (!yo) return [];
  const { data: filas } = await root().from('equipo').select('local_id, hasta, locales(clientes(estado))').eq('user_id', yo).eq('rol', 'admin').eq('activo', true);
  return ((filas ?? []) as unknown as { local_id: string; hasta: string | null; locales: { clientes: { estado: string } | null } | null }[]).filter((f) => (!f.hasta || (!sinTermino && +new Date(f.hasta) > Date.now())) && !['suspendido', 'cerrado'].includes(f.locales?.clientes?.estado ?? 'cerrado')).map((f) => f.local_id);
}

/** Quien llama, si es parte de la central de Desvelo. */
export async function central(req: Request): Promise<string | null> {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, ''); if (!token) return null;
  const { data } = await root().auth.getUser(token); if (!data.user) return null;
  const { data: x } = await root().from('central_equipo').select('user_id').eq('user_id', data.user.id).maybeSingle(); return x ? data.user.id : null;
}
/** Enlace de un solo uso para que la persona cree su propia clave. Nadie más llega a saberla, y no se envía ningún correo. */
export async function enlaceInscripcion(req: Request, correo: string) { const { data, error } = await root().auth.admin.generateLink({ type: 'recovery', email: correo }); return error ? null : `${origen(req)}/inscripcion#${data.properties.hashed_token}`; }
