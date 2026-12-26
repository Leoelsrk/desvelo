import { randomBytes } from 'node:crypto';
import { listo, pase, permiso } from '@/lib/instagram';
import { localesAdmin, origen } from '@/lib/servidor';

// Administración parte aquí: devuelve la página de Instagram donde el dueño de la cuenta da permiso. La clave de Instagram nunca pasa por Desvelo.
export async function POST(req: Request) {
  const { local } = await req.json().catch(() => ({})); if (!(await localesAdmin(req)).includes(local)) return Response.json({ error: 'Solo administración puede conectar la cuenta.' }, { status: 403 });
  if (!listo()) return Response.json({ error: 'La conexión con Instagram todavía no está activada en esta plataforma. Mientras tanto puedes medir tus publicaciones con un enlace.' }, { status: 503 });
  const marca = randomBytes(24).toString('base64url'), casa = origen(req);
  return Response.json({ ir: permiso(`${casa}/api/instagram/volver`, pase(local, marca)) }, { headers: { 'set-cookie': `insta=${marca}; Path=/api/instagram; Max-Age=900; HttpOnly; SameSite=Lax${casa.startsWith('https') ? '; Secure' : ''}` } });
}
