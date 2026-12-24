import { createHash } from 'node:crypto';
import { root } from '@/lib/servidor';

// Conexión con el sistema propio del local. Guía: docs/CONEXIONES.md
const ESTADOS: Record<string, number> = { '28000': 401, '42501': 403, '42883': 404, P0001: 400 };
async function atender(req: Request, { params }: { params: Promise<{ recurso: string }> }) {
  const llave = req.headers.get('authorization')?.match(/^Bearer (dvl_[0-9a-f]{48})$/)?.[1];
  if (!llave) return Response.json({ error: 'Falta la llave en la cabecera Authorization: Bearer dvl_…' }, { status: 401 });
  const u = new URL(req.url); let datos: unknown = Object.fromEntries(u.searchParams);
  if (req.method !== 'GET') { const t = await req.text(); if (t.length > 1e6) return Response.json({ error: 'El envío es muy grande.' }, { status: 413 }); try { datos = JSON.parse(t); } catch { return Response.json({ error: 'El contenido debe ser JSON.' }, { status: 400 }); } }
  const { data, error } = await root().rpc('api_local', { p_hash: createHash('sha256').update(llave).digest('hex'), p_accion: `${req.method} ${(await params).recurso}`, p_datos: datos });
  if (error) { const s = ESTADOS[error.code] ?? 500; return Response.json({ error: s === 500 ? 'No se pudo completar. Intenta otra vez.' : error.message }, { status: s }); }
  return Response.json(data, { headers: { 'cache-control': 'no-store' } });
}
export { atender as GET, atender as PUT, atender as POST };
