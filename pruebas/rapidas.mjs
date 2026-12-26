// Corre noche.test.mjs y asistente.mjs sin Docker ni Supabase, con la misma base en miniatura que usan las demos: npm run pruebas:rapidas
// Sirve para revisar reglas y permisos en segundos. Antes de publicar, corre igual `npm run pruebas` contra Supabase.
import { build } from 'esbuild';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
const raiz = resolve(import.meta.dirname, '..'), sal = join(raiz, 'pruebas/.rapidas.test.mjs');
const sql = readdirSync(join(raiz, 'supabase/migrations')).sort().map((f) => readFileSync(join(raiz, 'supabase/migrations', f), 'utf8')).join('\n').replace(/^create extension (?!.*btree_gist)[^;]+;$/gm, '');
const falso = `
import { PGlite } from '@electric-sql/pglite'; import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { archivos, cargar, como, root } from '../demo/src/base.ts'; import { createClient as persona } from '../demo/src/cliente.ts';
const base = await PGlite.create({ extensions: { btree_gist } }); await cargar(base).catch((e) => { console.error('La migración no corre:', e.message, String(e.where ?? '').slice(-300)); process.exit(1); });
globalThis.lab = { base, root };
const con = async (f) => { try { return { data: await f(), error: null }; } catch (e) { return { data: null, error: Object.assign(new Error(e.message), { code: e.code }) }; } };
let n = 0;
export function createClient(url, llave) {
  const c = persona('p' + n++); const de = c.storage.from;
  c.storage.from = (cubo) => ({ ...de(cubo), remove: (rs) => con(async () => { const x = await como(c.quien(), 'delete from storage.objects where bucket_id = $1 and name = any($2) returning name', [cubo, rs]); return x; }), list: (carpeta) => con(() => como(c.quien(), 'select name from storage.objects where bucket_id = $1 and name like $2', [cubo, carpeta + '/%'])), getPublicUrl: (r) => ({ data: { publicUrl: 'data:,' + r } }) });
  let id = null; c.quien = () => id; c.auth.onAuthStateChange((_, s) => { id = s?.user.id ?? null; });
  if (llave === 'secreta') { c.rpc = (f, a = {}) => con(() => base.transaction(async (t) => { await t.exec('set local role service_role'); const ks = Object.keys(a); if (f === 'tarea_fotos_por_borrar') return (await t.query('select * from public.' + f + '()')).rows; return (await t.query('select to_jsonb(public.' + f + '(' + ks.map((k, i) => k + ' => $' + (i + 1)).join(', ') + ')) as r', ks.map((k) => a[k]))).rows[0].r; }));
    c.from = (t) => ({ select: () => ({ then: (si) => con(() => root('select * from public.' + t)).then(si) }) });
    c.auth.admin.deleteUser = (u) => con(() => root('delete from auth.users where id = $1', [u])); }
  return c;
}`, pg = `export default { Client: class { connect() {} end() {} query(t, v) { return globalThis.lab.base.query(t, v); } } };`;
await build({ entryPoints: [join(raiz, 'pruebas/noche.test.mjs')], outfile: sal, bundle: true, format: 'esm', platform: 'node', target: 'node22', external: ['@electric-sql/pglite', '@electric-sql/pglite/*'], logLevel: 'warning', plugins: [{ name: 'falso', setup(b) {
  b.onResolve({ filter: /^(@supabase\/supabase-js|pg|virtual:sql)$/ }, (a) => ({ path: a.path, namespace: 'f' }));
  b.onLoad({ filter: /.*/, namespace: 'f' }, (a) => (a.path === 'virtual:sql' ? { contents: sql, loader: 'text' } : { contents: a.path === 'pg' ? pg : falso, loader: 'js', resolveDir: join(raiz, 'pruebas') }));
} }] });
const correr = (f, env = {}) => new Promise((si) => spawn('node', ['--test', '--test-reporter=spec', f], { stdio: 'inherit', env: { ...process.env, ...env } }).on('exit', (c) => si(c ?? 1)));
const r = await Promise.all([correr(sal, { SUPABASE_URL: 'http://localhost', SUPABASE_PUBLISHABLE_KEY: 'publica', SUPABASE_SECRET_KEY: 'secreta', SUPABASE_DB_URL: '-' }), correr(join(raiz, 'pruebas/asistente.mjs')), correr(join(raiz, 'pruebas/documentos.mjs')), correr(join(raiz, 'pruebas/redes.mjs'))]);
rmSync(sal, { force: true }); process.exit(Math.max(...r));
