import { tareaInstagram } from '@/lib/instagram';
import { localesAdmin, root } from '@/lib/servidor';

// Cierra las noches vencidas y borra los archivos de fotos que ya no corresponde guardar.
// La llama la base de datos cada 10 minutos (migración 6) con CRON_SECRET, y el portal al cerrar una noche.
export const maxDuration = 300;
async function correr() {
  const sb = root();
  const cierre = await sb.rpc('tarea_cerrar_vencidas');
  if (cierre.error) throw cierre.error;
  let borradas = 0;
  for (;;) {
    const { data, error } = await sb.rpc('tarea_fotos_por_borrar');
    if (error) throw error;
    const fotos = (data ?? []) as { id: string; ruta: string }[];
    if (!fotos.length) break;
    const r = await sb.storage.from('fotos').remove(fotos.map((f) => f.ruta));
    if (r.error) throw r.error; // si el archivo no se borró, la fila queda para el próximo intento
    const d = await sb.from('fotos').delete().in('id', fotos.map((f) => f.id));
    if (d.error) throw d.error;
    borradas += fotos.length;
  }
  const { data: viejos } = await sb.rpc('tarea_recibidos_por_borrar'); if (viejos?.length) await sb.storage.from('papeles').remove(viejos as string[]);
  const instagram = await tareaInstagram().catch((e) => { console.error('Instagram:', (e as Error).name); return 0; }); // que falle Instagram no detiene lo demás
  return Response.json({ instagram, cerradas: cierre.data, borradas });
}

export async function GET(req: Request) {
  const s = process.env.CRON_SECRET;
  if (!s || req.headers.get('authorization') !== `Bearer ${s}`) return new Response(null, { status: 401 });
  return correr();
}

export async function POST(req: Request) {
  if (!(await localesAdmin(req)).length) return new Response(null, { status: 401 });
  return correr();
}
