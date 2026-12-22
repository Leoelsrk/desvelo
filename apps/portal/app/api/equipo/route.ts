import { localesAdmin, root } from '@/lib/servidor';

const ROLES = ['admin', 'recepcion', 'barra', 'seguridad', 'totem'];

// Crea la cuenta de una persona del equipo. Necesita la clave secreta, por eso vive en el servidor.
export async function POST(req: Request) {
  const { local_id, nombre, correo, clave, rol } = await req.json().catch(() => ({}));
  if (!(await localesAdmin(req)).includes(local_id)) return Response.json({ error: 'Tu rol no permite hacer esto.' }, { status: 403 });
  if (typeof nombre !== 'string' || !nombre.trim() || typeof correo !== 'string' || !ROLES.includes(rol)) return Response.json({ error: 'Completa todos los datos.' }, { status: 400 });
  if (typeof clave !== 'string' || clave.length < 10) return Response.json({ error: 'La clave debe tener al menos 10 caracteres.' }, { status: 400 });
  const sb = root();
  const { data, error } = await sb.auth.admin.createUser({ email: correo.trim(), password: clave, email_confirm: true });
  if (error) return Response.json({ error: error.code === 'email_exists' ? 'Ese correo ya tiene una cuenta.' : 'No se pudo crear la cuenta. Revisa el correo.' }, { status: 400 });
  const r = await sb.from('equipo').insert({ local_id, user_id: data.user.id, nombre: nombre.trim(), rol });
  if (r.error) {
    await sb.auth.admin.deleteUser(data.user.id);
    return Response.json({ error: 'No se pudo agregar al equipo.' }, { status: 500 });
  }
  return Response.json({ ok: true });
}
