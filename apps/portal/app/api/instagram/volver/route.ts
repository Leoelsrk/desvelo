import { abrirPase, conectar } from '@/lib/instagram';
import { origen, root } from '@/lib/servidor';

// Instagram devuelve aquí a quien dio permiso.
export async function GET(req: Request) {
  const u = new URL(req.url), casa = origen(req), fin = (r: string) => new Response(null, { status: 303, headers: { location: `${casa}/?instagram=${r}#instagram`, 'set-cookie': 'insta=; Path=/api/instagram; Max-Age=0' } });
  const marca = /(?:^|;\s*)insta=([\w-]+)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '', local = abrirPase(u.searchParams.get('state') ?? '', marca), codigo = u.searchParams.get('code'); if (!local || !codigo) return fin('no');
  const { data } = await root().rpc('con_instagram', { p_local: local }); if (!data) return fin('no');
  try { await conectar(local, codigo, `${casa}/api/instagram/volver`); return fin('si'); } catch (e) { console.error('Conectar Instagram:', (e as Error).message === 'ocupada' ? 'ocupada' : (e as Error).name); return fin((e as Error).message === 'ocupada' ? 'ocupada' : 'no'); }
}
