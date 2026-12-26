import { randomBytes } from 'node:crypto';
import { localesAdmin, origen, root } from '@/lib/servidor';

// Cuentas del equipo. Necesita la clave secreta, por eso vive en el servidor.
const ROLES = ['admin', 'recepcion', 'barra', 'caja', 'seguridad', 'oficina', 'totem'];
const mal = (error: string, status = 400) => Response.json({ error }, { status });
const azar = () => randomBytes(24).toString('base64url');
type Raiz = ReturnType<typeof root>;

/** Enlace de un solo uso: la persona lo abre, crea su propia clave y activa su huella. Nadie más llega a saber la clave. No se envía ningún correo. */
async function enlace(sb: Raiz, req: Request, correo: string) {
  const { data, error } = await sb.auth.admin.generateLink({ type: 'recovery', email: correo });
  return error ? null : `${origen(req)}/inscripcion#${data.properties.hashed_token}`;
}
/** Una persona del equipo de quien llama. Si también trabaja en otro local, esa cuenta no se toca desde aquí. */
async function buscar(sb: Raiz, req: Request, equipo_id: unknown) {
  const mios = await localesAdmin(req); if (!mios.length || typeof equipo_id !== 'string') return { error: mal('Tu rol no permite hacer esto.', 403) };
  const { data: m } = await sb.from('equipo').select('user_id, local_id').eq('id', equipo_id).maybeSingle();
  if (!m || !mios.includes(m.local_id)) return { error: mal('Tu rol no permite hacer esto.', 403) };
  const { data: cargos, error } = await sb.from('equipo').select('local_id, titular').eq('user_id', m.user_id); if (error) return { error: mal('No se pudo revisar la cuenta.', 500) };
  if (cargos.some((x) => !mios.includes(x.local_id))) return { error: mal('Esta persona también trabaja en otro local. Pídele que cambie su clave en Mi acceso.') };
  if (cargos.some((x) => x.titular)) return { error: mal('Es titular de la cuenta. Solo esa persona puede cambiar su clave, en Mi acceso.', 403) };
  return { user: m.user_id as string };
}
const llaves = async (sb: Raiz, userId: string) => { const { data, error } = await sb.auth.admin.passkey.listPasskeys({ userId }); if (error && error.code !== 'passkey_disabled') throw error; return data ?? []; };

// Estado de cada acceso: correo, si ya entró alguna vez y cuántas huellas o rostros tiene.
export async function GET(req: Request) {
  const local = new URL(req.url).searchParams.get('local') ?? ''; if (!(await localesAdmin(req)).includes(local)) return mal('Tu rol no permite hacer esto.', 403);
  const sb = root(), { data, error } = await sb.from('equipo').select('id, user_id').eq('local_id', local); if (error) return mal('No se pudo leer el equipo.', 500);
  return Response.json(Object.fromEntries(await Promise.all(data.map(async (m) => {
    const [u, l] = await Promise.all([sb.auth.admin.getUserById(m.user_id), llaves(sb, m.user_id).catch(() => [])]);
    return [m.id, { correo: u.data.user?.email ?? '', ultimo: u.data.user?.last_sign_in_at ?? null, huellas: l.length }];
  }))));
}

// Inscribe a una persona. Los permisos se validan otra vez en la base.
export async function POST(req: Request) {
  const { local_id, nombre, correo, rol, permisos = [] } = await req.json().catch(() => ({}));
  if (!(await localesAdmin(req)).includes(local_id)) return mal('Tu rol no permite hacer esto.', 403);
  if (typeof nombre !== 'string' || !nombre.trim() || typeof correo !== 'string' || !ROLES.includes(rol) || !Array.isArray(permisos)) return mal('Completa todos los datos.');
  const sb = root(), { data, error } = await sb.auth.admin.createUser({ email: correo.trim(), password: azar(), email_confirm: true });
  if (error) return mal(error.code === 'email_exists' ? 'Ese correo ya tiene una cuenta.' : 'No se pudo crear la cuenta. Revisa el correo.');
  const r = await sb.from('equipo').insert({ local_id, user_id: data.user.id, nombre: nombre.trim(), rol, permisos: rol === 'totem' ? [] : permisos }).select('id').single();
  if (r.error) { await sb.auth.admin.deleteUser(data.user.id); return mal('No se pudo agregar al equipo.', 500); }
  return Response.json({ id: r.data.id, enlace: await enlace(sb, req, correo.trim()) });
}

// Acceso nuevo para alguien que ya está: anula su clave, sus huellas y sus sesiones, y entrega otro enlace.
export async function PATCH(req: Request) {
  const { equipo_id } = await req.json().catch(() => ({})), sb = root(), b = await buscar(sb, req, equipo_id); if (b.error) return b.error;
  const { data, error } = await sb.auth.admin.updateUserById(b.user, { password: azar() }); if (error || !data.user.email) return mal('No se pudo anular la clave anterior.', 500);
  try { for (const l of await llaves(sb, b.user)) { const r = await sb.auth.admin.passkey.deletePasskey({ userId: b.user, passkeyId: l.id }); if (r.error) throw r.error; } }
  catch { return mal('La clave anterior ya no sirve, pero no se pudieron quitar todas sus huellas y rostros. Intenta otra vez.', 500); }
  const url = await enlace(sb, req, data.user.email); return url ? Response.json({ enlace: url }) : mal('El acceso anterior ya no sirve, pero no se pudo crear el enlace. Intenta otra vez.', 500);
}
