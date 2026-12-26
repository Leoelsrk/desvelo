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
  if (error) return mal(error.code === 'email_exists' ? 'Ese correo ya tiene una cuenta en Desvelo. Si la persona ya administra este cliente, crea un enlace nuevo en su fila. Si no, usa otro correo.' : 'No se pudo crear la cuenta. Revisa el correo.');
  const r = await sb.from('equipo').insert(locales.map((l) => ({ local_id: l.id, user_id: data.user.id, nombre: nombre.trim().slice(0, 60), rol: 'admin' })));
  if (r.error) { await sb.auth.admin.deleteUser(data.user.id); return mal('No se pudo agregar a la administración.', 500); }
  await sb.from('central_registro').insert({ que: `Creó el acceso de administración de ${nombre.trim().slice(0, 60)}`, cliente });
  const { count } = await sb.from('equipo').select('id', { count: 'exact', head: true }).in('local_id', locales.map((l) => l.id)).eq('rol', 'admin').neq('user_id', data.user.id); // en una cuenta nueva no hay a quién avisar
  if (count) await sb.from('avisos_plataforma').insert({ tipo: 'importante', titulo: 'Desvelo agregó a una persona a tu administración', texto: `${nombre.trim().slice(0, 60)} (${c}) ahora puede administrar tus locales. Si no lo pidieron ustedes, quítale el acceso en Equipo y permisos y escríbenos.`, clientes: [cliente] });
  return Response.json({ enlace: await enlaceInscripcion(req, c) });
}

/** Otro enlace para quien ya administra ese cliente y perdió el suyo, o su clave. La clave anterior sigue hasta que cree una nueva. */
export async function PATCH(req: Request) {
  if (!(await central(req))) return mal('Esto es solo para la central de Desvelo.', 403);
  const { cliente, correo } = await req.json().catch(() => ({})), sb = root(), c = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
  if (typeof cliente !== 'string' || !/^[0-9a-f-]{36}$/.test(cliente) || !c) return mal('Elige a la persona.');
  const { data } = await sb.from('equipo').select('user_id, nombre, locales!inner(grupo)').eq('locales.grupo', cliente).eq('rol', 'admin').eq('activo', true);
  const gente = await Promise.all([...new Map((data ?? []).map((x) => [x.user_id as string, x.nombre as string]))].map(async ([id, nombre]) => ({ nombre, u: (await sb.auth.admin.getUserById(id)).data.user }))), p = gente.find((x) => x.u?.email?.toLowerCase() === c);
  if (!p) return mal('Esa persona no administra este cliente.', 403);
  // Primero queda anotado y avisado; recién entonces se entrega el enlace.
  const a = await sb.from('central_registro').insert({ que: `Creó un enlace nuevo de ingreso para ${p.nombre}`, cliente }); if (a.error) return mal('No se pudo anotar. Prueba otra vez.', 500);
  if (p.u!.last_sign_in_at) { const v = await sb.from('avisos_plataforma').insert({ tipo: 'importante', titulo: 'Desvelo creó un ingreso nuevo para tu administración', texto: `Es para ${p.nombre} (${c}). Si no lo pidieron ustedes, escríbenos de inmediato y cambien su clave.`, clientes: [cliente] }); if (v.error) return mal('No se pudo avisar al cliente. Prueba otra vez.', 500); }
  const enlace = await enlaceInscripcion(req, c); return enlace ? Response.json({ enlace }) : mal('No se pudo crear el enlace. Prueba otra vez.', 500);
}
