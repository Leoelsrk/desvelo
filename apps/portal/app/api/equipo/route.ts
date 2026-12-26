import { randomBytes } from 'node:crypto';
import { origen, quien, root } from '@/lib/servidor';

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
const llaves = async (sb: Raiz, userId: string) => { const { data, error } = await sb.auth.admin.passkey.listPasskeys({ userId }); if (error && error.code !== 'passkey_disabled') throw error; return data ?? []; };

// Estado de cada acceso: correo, si ya entró alguna vez y cuántas huellas o rostros tiene.
export async function GET(req: Request) {
  const yo = await quien(req); if (!yo) return mal('Tu rol no permite hacer esto.', 403);
  const sb = root(), { data, error } = await sb.rpc('equipo_que_maneja', { p_quien: yo, p_local: new URL(req.url).searchParams.get('local') }); if (error) return mal('No se pudo leer el equipo.', 500); if (!data.length) return mal('Tu rol no permite hacer esto.', 403);
  return Response.json(Object.fromEntries(await Promise.all((data as { id: string; user_id: string }[]).map(async (m) => {
    const [u, l] = await Promise.all([sb.auth.admin.getUserById(m.user_id), llaves(sb, m.user_id).catch(() => [])]);
    return [m.id, { correo: u.data.user?.email ?? '', ultimo: u.data.user?.last_sign_in_at ?? null, huellas: l.length }];
  }))));
}

// Inscribe a una persona. La base decide si quien llama puede dar ese acceso: nadie da más de lo que tiene.
export async function POST(req: Request) {
  const { local_id, nombre, correo, rol, permisos = [], noches = null, hasta = null } = await req.json().catch(() => ({})), yo = await quien(req), sb = root(); if (!yo || typeof local_id !== 'string') return mal('Tu rol no permite hacer esto.', 403);
  const suyo = await sb.rpc('equipo_que_maneja', { p_quien: yo, p_local: local_id }); if (suyo.error || !suyo.data.length) return mal('Tu rol no permite hacer esto.', 403); // antes de crear cualquier cuenta
  if (typeof nombre !== 'string' || !nombre.trim() || typeof correo !== 'string' || !ROLES.includes(rol) || !Array.isArray(permisos) || (noches !== null && !Array.isArray(noches))) return mal('Completa todos los datos.');
  const { data, error } = await sb.auth.admin.createUser({ email: correo.trim(), password: azar(), email_confirm: true });
  if (error) return mal(error.code === 'email_exists' ? 'Ese correo ya tiene una cuenta.' : 'No se pudo crear la cuenta. Revisa el correo.');
  const r = await sb.rpc('inscribir_persona', { p_quien: yo, p_local: local_id, p_user: data.user.id, p_nombre: nombre.trim(), p_rol: rol, p_permisos: rol === 'totem' ? [] : permisos, p_noches: noches, p_hasta: hasta });
  if (r.error) { await sb.auth.admin.deleteUser(data.user.id); return r.error.code === 'P0001' ? mal(r.error.message, 403) : mal('No se pudo agregar al equipo.', 500); }
  return Response.json({ id: r.data, enlace: await enlace(sb, req, correo.trim()) });
}

// Acceso nuevo para alguien que ya está: anula su clave, sus huellas y sus sesiones, y entrega otro enlace.
export async function PATCH(req: Request) {
  const { equipo_id } = await req.json().catch(() => ({})), sb = root(), yo = await quien(req); if (!yo || typeof equipo_id !== 'string') return mal('Tu rol no permite hacer esto.', 403);
  const v = await sb.rpc('puede_reiniciar', { p_quien: yo, p_equipo: equipo_id }); if (v.error || v.data.error) return mal(v.data?.error ?? 'No se pudo revisar la cuenta.', 403); const b = { user: v.data.user as string };
  const { data, error } = await sb.auth.admin.updateUserById(b.user, { password: azar() }); if (error || !data.user.email) return mal('No se pudo anular la clave anterior.', 500);
  try { for (const l of await llaves(sb, b.user)) { const r = await sb.auth.admin.passkey.deletePasskey({ userId: b.user, passkeyId: l.id }); if (r.error) throw r.error; } }
  catch { return mal('La clave anterior ya no sirve, pero no se pudieron quitar todas sus huellas y rostros. Intenta otra vez.', 500); }
  const url = await enlace(sb, req, data.user.email); return url ? Response.json({ enlace: url }) : mal('El acceso anterior ya no sirve, pero no se pudo crear el enlace. Intenta otra vez.', 500);
}
