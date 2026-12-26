import { tipoArchivo } from '@/lib/documentos';
import { recibir } from '@/lib/leer-documento';
import { root } from '@/lib/servidor';

// Lee un archivo que alguien del equipo ya subió desde el portal. Pasa por las mismas revisiones que uno que llega por correo.
export const maxDuration = 120;
const mal = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, ''), { ruta, nombre } = await req.json().catch(() => ({})); if (!token || typeof ruta !== 'string' || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.\w{3,4}$/.test(ruta)) return mal('Elige un archivo.');
  const sb = root(), { data: { user } } = await sb.auth.getUser(token), local = ruta.split('/')[0]; if (!user) return mal('Vuelve a ingresar.', 401);
  const { data: e } = await sb.from('equipo').select('rol, permisos, hasta').eq('local_id', local).eq('user_id', user.id).eq('activo', true).maybeSingle(); if (!e || (e.hasta && +new Date(e.hasta) <= Date.now()) || !(e.rol === 'admin' || ['papeles', 'proveedores', 'personal', 'artistas'].some((p) => e.permisos.includes(p)))) return mal('Tu rol no permite hacer esto.', 403);
  const usada = await Promise.all((['papeles', 'recibidos'] as const).map((t) => sb.from(t).select('id').eq('archivo', ruta).limit(1))); if (usada.some((x) => x.data?.length)) return mal('Ese archivo ya se leyó.');
  const { data: archivo } = await sb.storage.from('papeles').download(ruta), tipo = tipoArchivo(ruta, ''); if (!archivo || !tipo) return mal('No encontré el archivo.', 404);
  try { const [r] = await recibir(local, [{ nombre: String(nombre ?? '').slice(0, 120), tipo, datos: new Uint8Array(await archivo.arrayBuffer()), ruta }], { de: '', asunto: '', texto: '', verificado: true, origen: 'subido', user: user.id }); return Response.json(r); } catch (x) { console.error('Leer:', (x as Error).name); return mal('No se pudo leer el archivo. Prueba otra vez.', 502); }
}
