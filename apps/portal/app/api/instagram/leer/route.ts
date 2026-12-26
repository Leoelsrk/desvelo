import { leerMensajes } from '@/lib/instagram';
import { root } from '@/lib/servidor';

// El asistente ordena de una vez lo que espera respuesta y propone qué contestar. No envía nada.
export const maxDuration = 120;
const mal = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, ''), { local } = await req.json().catch(() => ({})); if (!token || typeof local !== 'string') return mal('Vuelve a ingresar.', 401);
  const sb = root(), { data: { user } } = await sb.auth.getUser(token); if (!user) return mal('Vuelve a ingresar.', 401);
  const { data: e } = await sb.from('equipo').select('rol, permisos, hasta').eq('local_id', local).eq('user_id', user.id).eq('activo', true).maybeSingle(); if (!e || (e.hasta && +new Date(e.hasta) <= Date.now()) || !(e.rol === 'admin' || (e.permisos.includes('instagram') && e.permisos.includes('asistente')))) return mal('El asistente lo usa administración o quien ella defina.', 403);
  try { const n = await leerMensajes(local, user.id); return n === null ? mal('El asistente no está disponible ahora. Puedes responder igual.', 503) : Response.json({ leidos: n }); } catch (x) { console.error('Leer Instagram:', (x as Error).name); return mal('El asistente no pudo leerlos. Prueba otra vez.', 502); }
}
