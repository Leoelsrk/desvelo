import { randomBytes } from 'node:crypto';
import { central, enlaceInscripcion, root } from '@/lib/servidor';

const mal = (error: string, status = 400) => Response.json({ error }, { status });
/** Agrega a quien administrará un cliente, en todos sus locales activos. Si el correo ya tiene cuenta, se usa la misma y no se toca su clave. */
export async function POST(req: Request) {
  if (!(await central(req))) return mal('Esto es solo para la central de Desvelo.', 403);
  const { cliente, nombre, correo } = await req.json().catch(() => ({})), sb = root(), c = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
  if (typeof cliente !== 'string' || !/^[0-9a-f-]{36}$/.test(cliente) || typeof nombre !== 'string' || !nombre.trim() || !/^\S+@\S+\.\S+$/.test(c)) return mal('Completa el nombre y el correo.');
  const { data: locales } = await sb.from('locales').select('id').eq('grupo', cliente).eq('archivado', false); if (!locales?.length) return mal('Ese cliente no tiene locales activos.');
  const { data, error } = await sb.auth.admin.createUser({ email: c, password: randomBytes(24).toString('base64url'), email_confirm: true });
  if (error) return mal(error.code === 'email_exists' ? 'Ese correo ya tiene una cuenta en Desvelo. Usa otro, o pide a su administración que la agregue en Equipo.' : 'No se pudo crear la cuenta. Revisa el correo.');
  const r = await sb.from('equipo').insert(locales.map((l) => ({ local_id: l.id, user_id: data.user.id, nombre: nombre.trim().slice(0, 60), rol: 'admin' })));
  if (r.error) { await sb.auth.admin.deleteUser(data.user.id); return mal('No se pudo agregar a la administración.', 500); }
  await sb.from('central_registro').insert({ que: `Creó el acceso de administración de ${nombre.trim().slice(0, 60)}`, cliente });
  const { count } = await sb.from('equipo').select('id', { count: 'exact', head: true }).in('local_id', locales.map((l) => l.id)).eq('rol', 'admin').neq('user_id', data.user.id); // en una cuenta nueva no hay a quién avisar
  if (count) await sb.from('avisos_plataforma').insert({ tipo: 'importante', titulo: 'Desvelo agregó a una persona a tu administración', texto: `${nombre.trim().slice(0, 60)} (${c}) ahora puede administrar tus locales. Si no lo pidieron ustedes, quítale el acceso en Equipo y permisos y escríbenos.`, clientes: [cliente] });
  return Response.json({ enlace: await enlaceInscripcion(req, c) });
}
