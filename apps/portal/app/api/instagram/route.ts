import { firmado, quien } from '@/lib/instagram';
import { clasificar, leerAviso } from '@/lib/redes';
import { root } from '@/lib/servidor';

// Instagram avisa aquí cada mensaje y comentario. Solo se cree lo que viene firmado con el secreto de la aplicación.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, s = process.env.INSTAGRAM_AVISOS; return s && q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') === s ? new Response(q.get('hub.challenge') ?? '') : new Response(null, { status: 403 });
}
export async function POST(req: Request) {
  const cuerpo = await req.text(); if (cuerpo.length > 1_000_000 || !firmado(cuerpo, req.headers.get('x-hub-signature-256'))) return new Response(null, { status: 401 });
  let avisos; try { avisos = leerAviso(JSON.parse(cuerpo)); } catch { return new Response(null, { status: 400 }); }
  const sb = root();
  for (const a of avisos) {
    const { data, error } = a.que === 'eco' ? await sb.rpc('insta_eco', { p_ig: a.ig, p_de: a.de, p_texto: a.texto }) : a.que === 'borra' ? await sb.rpc('insta_borrar', { p_ig: a.ig, p_ref: a.ref }) : await sb.rpc('insta_recibir', { p_ig: a.ig, p: { ...a.m, ...clasificar(a.m.texto) } });
    if (error) { console.error('Aviso de Instagram:', error.code); return new Response(null, { status: 500 }); } // lo mandan otra vez, y lo ya guardado no se repite
    if (a.que === 'llega' && data && !a.m.de) { const n = await quien(a.ig, a.m.de_id); if (n) await sb.from('insta_mensajes').update({ de: n.slice(0, 60) }).eq('id', data).eq('de', ''); }
  }
  return new Response('ok');
}
