import PostalMime from 'postal-mime';
import { createHash, timingSafeEqual } from 'node:crypto';
import { comprobado, tipoArchivo } from '@/lib/documentos';
import { recibir } from '@/lib/leer-documento';
import { root } from '@/lib/servidor';

// Aquí llega el correo de los buzones, tal como se recibió. Lo manda el servicio de correo con CORREO_SECRETO. Guía: docs/PUBLICAR.md
export const maxDuration = 300;
const igual = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function POST(req: Request) {
  const s = process.env.CORREO_SECRETO; if (!s || !igual(req.headers.get('authorization') ?? '', `Bearer ${s}`)) return new Response(null, { status: 401 });
  const clave = /\+([0-9a-f]{12})@/i.exec(req.headers.get('x-para') ?? '')?.[1]; if (!clave) return Response.json({ error: 'Buzón desconocido' }, { status: 404 });
  const { data: local, error } = await root().rpc('abrir_buzon', { p_clave: clave }); if (error) return new Response(null, { status: 500 }); if (!local) return Response.json({ error: 'Buzón desconocido' }, { status: 404 });
  try {
    const m = await PostalMime.parse(await req.arrayBuffer()), piezas = m.attachments.filter((a) => typeof a.content !== 'string').map((a) => ({ a, tipo: tipoArchivo(a.filename ?? '', a.mimeType) })).filter(({ a, tipo }) => tipo && !(tipo.startsWith('image/') && (a.related || a.disposition === 'inline')) && (a.content as ArrayBuffer).byteLength <= 10_485_760).slice(0, 10);
    const r = await recibir(local, piezas.map(({ a, tipo }) => ({ nombre: a.filename ?? '', tipo: tipo!, datos: new Uint8Array(a.content as ArrayBuffer) })), { de: m.from?.address?.toLowerCase() ?? '', asunto: m.subject ?? '', texto: m.text ?? (m.html ?? '').replace(/<(style|script)[\s\S]*?<\/\1>|<[^>]+>/gi, ' '), verificado: comprobado(m.headers, process.env.CORREO_SERVIDOR ?? 'mx.cloudflare.net'), origen: 'correo' });
    return Response.json({ recibidos: r.length });
  } catch (e) { console.error('Correo:', (e as Error).name); return new Response(null, { status: 500 }); } // el servicio de correo lo intenta de nuevo, y lo ya guardado no se repite
}
