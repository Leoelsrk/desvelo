// Foto del espejo para las personas de ejemplo: sin ella no aparecen en Explorar. Es un degradado; en desarrollo no se usan caras. Va aparte de sembrar.mjs porque la demo del navegador usa esa semilla y dibuja sus propias fotos.
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
import { PNG } from 'pngjs';
const url = process.env.SUPABASE_URL ?? '';
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) { console.error('La semilla solo corre en local.'); process.exit(1); }
const sb = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }), db = new pg.Client(process.env.SUPABASE_DB_URL); await db.connect();
const degradado = (h) => { const p = new PNG({ width: 90, height: 160 }); for (let y = 0; y < 160; y++) for (let x = 0; x < 90; x++) { const k = (y * 90 + x) * 4; for (let c = 0; c < 3; c++) p.data[k + c] = 70 + 90 * (1 - y / 160) * (0.5 + 0.5 * Math.cos(h + c * 2.1 + x / 60)); p.data[k + 3] = 255; } return PNG.sync.write(p); };
const { rows } = await db.query(`select e.noche_id as noche, p.user_id as id, p.nombre from entradas e join perfiles p using (user_id) join auth.users u on u.id = p.user_id
  where u.phone between '56900000002' and '56900000006' and e.estado = 'usada' and not exists (select 1 from fotos f where f.user_id = p.user_id and f.noche_id = e.noche_id and f.tipo = 'espejo' and f.retirada_en is null) order by u.phone`);
for (const [i, r] of rows.entries()) {
  const ruta = `espejo/${r.noche}/ejemplo/${r.nombre}.png`, { error } = await sb.storage.from('fotos').upload(ruta, degradado(i * 1.3), { contentType: 'image/png', upsert: true }); if (error) throw error;
  await db.query(`insert into fotos (user_id, tipo, noche_id, ruta, estado) values ($1,'espejo',$2,$3,'aprobada')`, [r.id, r.noche, ruta]);
}
await db.end(); console.log(`Fotos de ejemplo: ${rows.length}.`);
