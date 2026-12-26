import { createClient } from '@supabase/supabase-js';
import { Caida, enviar } from '@/lib/instagram';
import { root } from '@/lib/servidor';

// Envía la respuesta que escribió o aprobó una persona. La base revisa con su propia sesión si puede, y que nadie haya respondido antes.
export async function POST(req: Request) {
  const { id, texto, privado } = await req.json().catch(() => ({})), authorization = req.headers.get('authorization'); if (!authorization || typeof id !== 'string' || typeof texto !== 'string') return Response.json({ error: 'Vuelve a ingresar.' }, { status: 401 });
  const yo = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { authorization } } }), { data: t, error } = await yo.rpc('insta_tomar', { p_id: id, p_texto: texto }); if (error) return Response.json({ error: error.message }, { status: 400 });
  try { await enviar(t, texto.trim(), privado === true); await root().rpc('insta_cerrar', { p_id: id, p_bien: true }); return Response.json({ ok: true }); }
  catch (e) { await root().rpc('insta_cerrar', { p_id: id, p_bien: false }); console.error('Responder Instagram:', e instanceof Caida ? e.codigo : (e as Error).name); return Response.json({ error: e instanceof Caida && e.codigo === 190 ? 'Instagram cerró la conexión. Administración tiene que conectar la cuenta otra vez.' : 'Instagram no aceptó la respuesta. Revisa en su app si se alcanzó a enviar y prueba otra vez.' }, { status: 502 }); }
}
