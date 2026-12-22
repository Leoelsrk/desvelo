// Reemplaza a @supabase/supabase-js: mismas llamadas que usan la app y el portal, contra la base del navegador.
import { alCambiar, archivos, cambio, como, Fila, llamar, root } from './base';

const HACIA_UNO: Record<string, string> = { locales: 'local_id', productos: 'producto_id', insumos: 'insumo_id' };
const TABLAS_HIJAS: Record<string, string> = { recetas: 'producto_id' };
const q = (n: string) => '"' + n.replace(/"/g, '') + '"';

/** "a, b(c, d(e))" → lista de columnas, con las tablas relacionadas como JSON. */
function columnas(t: string, padre: string): string {
  const partes: string[] = []; let n = 0, desde = 0;
  for (let i = 0; i <= t.length; i++) { if (t[i] === '(') n++; else if (t[i] === ')') n--; if (i === t.length || (t[i] === ',' && !n)) { partes.push(t.slice(desde, i).trim()); desde = i + 1; } }
  return partes.map((p) => {
    const m = p.match(/^(\w+)\((.*)\)$/s); if (!m) return p === '*' ? `${padre}.*` : `${padre}.${q(p)}`;
    const h = `${padre}_${m[1]}`, dentro = `select ${columnas(m[2], h)} from public.${q(m[1])} ${h} where`;
    return TABLAS_HIJAS[m[1]] ? `(select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (${dentro} ${h}.${TABLAS_HIJAS[m[1]]} = ${padre}.id) x) as ${q(m[1])}` : `(select to_jsonb(x) from (${dentro} ${h}.id = ${padre}.${HACIA_UNO[m[1]]}) x) as ${q(m[1])}`;
  }).join(', ');
}

class Consulta implements PromiseLike<{ data: any; error: any }> {
  v: unknown[] = []; donde: string[] = []; orden: string[] = []; cols = ''; tope = ''; uno = ''; accion: 'select' | 'insert' | 'update' | 'delete' = 'select'; datos: Fila = {}; choque = '';
  constructor(private uid: () => string | null | undefined, private tabla: string) {}
  private p(x: unknown) { this.v.push(x instanceof Date ? x.toISOString() : x); return `$${this.v.length}`; }
  private cond(c: string, op: string, x: unknown) { this.donde.push(`t.${q(c)} ${op} ${this.p(x)}`); return this; }
  select(c = '*') { this.cols = c; return this; }
  insert(d: Fila) { this.accion = 'insert'; this.datos = d; return this; }
  upsert(d: Fila) { this.choque = 'si'; return this.insert(d); }
  update(d: Fila) { this.accion = 'update'; this.datos = d; return this; }
  delete() { this.accion = 'delete'; return this; }
  eq(c: string, x: unknown) { return this.cond(c, '=', x); } neq(c: string, x: unknown) { return this.cond(c, '<>', x); } lte(c: string, x: unknown) { return this.cond(c, '<=', x); }
  is(c: string, _: null) { this.donde.push(`t.${q(c)} is null`); return this; }
  order(c: string, o?: { ascending?: boolean }) { this.orden.push(`t.${q(c)}${o?.ascending === false ? ' desc' : ''}`); return this; }
  limit(n: number) { this.tope = ` limit ${Number(n)}`; return this; }
  single() { this.uno = 'si'; return this; } maybeSingle() { this.uno = 'quizas'; return this; }
  private async correr() {
    const tb = `public.${q(this.tabla)}`, w = this.donde.length ? ` where ${this.donde.join(' and ')}` : '', sel = this.cols && columnas(this.cols, 't'); let t: string;
    const ks = Object.keys(this.datos).filter((k) => this.datos[k] !== undefined), lista = ks.map(q).join(', ');
    if (this.accion === 'select') t = `select ${sel} from ${tb} t${w}${this.orden.length ? ` order by ${this.orden.join(', ')}` : ''}${this.tope}`;
    else {
      const fuente = () => `jsonb_populate_record(null::${tb}, ${this.p(JSON.stringify(this.datos))}::jsonb) d`;
      const llaves = this.tabla === 'recetas' ? ['producto_id', 'insumo_id'] : ['id'];
      const base = this.accion === 'insert' ? `insert into ${tb} as t (${lista}) select ${ks.map((k) => 'd.' + q(k)).join(', ')} from ${fuente()}${this.choque && ` on conflict (${llaves.join(', ')}) do update set ${ks.filter((k) => !llaves.includes(k)).map((k) => `${q(k)} = excluded.${q(k)}`).join(', ')}`}`
        : this.accion === 'update' ? `update ${tb} t set ${ks.map((k) => `${q(k)} = d.${q(k)}`).join(', ')} from ${fuente()}${w}` : `delete from ${tb} t${w}`;
      t = this.cols ? `${base} returning ${sel}` : base;
    }
    const f = this.cols ? (await como(this.uid() ?? null, this.accion === 'select' ? `select to_jsonb(r) as r from (${t}) r` : `with r as (${t}) select to_jsonb(r) as r from r`, this.v)).map((x) => x.r) : (await como(this.uid() ?? null, t, this.v), null);
    if (this.accion !== 'select') cambio();
    if (!f || !this.uno) return f;
    if (f.length > 1 || (!f.length && this.uno === 'si')) throw new Error('No se encontró el registro.');
    return f[0] ?? null;
  }
  then<A, B>(si?: ((r: { data: any; error: any }) => A | PromiseLike<A>) | null, no?: ((e: any) => B | PromiseLike<B>) | null) { return envolver(() => this.correr()).then(si, no); }
}
const envolver = async (f: () => Promise<any>) => { try { return { data: await f(), error: null }; } catch (e) { return { data: null, error: { message: String((e as Error).message ?? e), code: (e as Fila).code } }; } };

export const sesiones: Record<string, { uid: string | null; entrar: (id: string | null) => void }> = {};
/** Cuando alguien crea su cuenta, Cami y Fran ya le dieron like: así se puede ver un match. */
async function cuentaNueva(phone: string) {
  const [{ id }] = await root(`insert into auth.users (phone, phone_confirmed_at) values ($1, now()) returning id`, [phone]);
  await root(`with n as (select id from noches where cerrada_en is null and now() between abre and cierra limit 1), g as (insert into likes (noche_id, de, a) select n.id, p.user_id, $1 from n, perfiles p join auth.users u on u.id = p.user_id where u.phone in ('56900000002', '56900000004') returning noche_id, de) insert into likes_movimientos (noche_id, user_id, tipo, cantidad) select noche_id, de, 'gasto', -1 from g`, [id]);
  return id as string;
}

export function createClient(quien: string) {
  let uid: string | null = null; const oyen = new Set<(e: string, s: Fila | null) => void>();
  const sesion = () => (uid ? { user: { id: uid }, access_token: uid } : null);
  const entrar = (id: string | null) => { uid = id; s.uid = id; oyen.forEach((f) => f(id ? 'SIGNED_IN' : 'SIGNED_OUT', sesion())); cambio(); };
  const s = { uid, entrar }; sesiones[quien] = s;
  const mal = (message: string, code = '') => ({ data: null, error: { message, code } });
  return {
    from: (t: string) => new Consulta(() => uid, t),
    rpc: (f: string, a?: Fila) => envolver(() => llamar(uid, f, a)),
    channel: () => { const fs: (() => void)[] = []; let fuera = () => {}; const c = { on: (_: string, __: Fila, f: () => void) => { fs.push(f); return c; }, subscribe: () => { fuera = alCambiar(() => fs[0]?.()); return c; }, cerrar: () => fuera() }; return c; },
    removeChannel: (c: Fila) => c.cerrar(),
    auth: {
      onAuthStateChange: (f: (e: string, s: Fila | null) => void) => { oyen.add(f); queueMicrotask(() => f('INITIAL_SESSION', sesion())); return { data: { subscription: { unsubscribe: () => oyen.delete(f) } } }; },
      getSession: async () => ({ data: { session: sesion() } }),
      signOut: async () => { entrar(null); return { error: null }; },
      signInWithOtp: async (_: Fila) => ({ error: null as Fila | null }),
      verifyOtp: async ({ phone, token }: Fila) => {
        if (token !== '123456') return mal('Token has expired or is invalid');
        const tel = phone.replace(/\D/g, ''), [u] = await root('select id from auth.users where phone = $1', [tel]); entrar(u?.id ?? await cuentaNueva(tel)); return { data: {}, error: null as Fila | null };
      },
      signInWithPassword: async ({ email, password }: Fila) => { const [u] = await root('select id from auth.users where email = $1 and clave = $2', [email.trim().toLowerCase(), password]); if (!u) return mal('Invalid', 'invalid_credentials'); entrar(u.id); return { data: {}, error: null as Fila | null }; },
      admin: { createUser: (d: Fila) => envolver(async () => ({ user: (await root('insert into auth.users (email, phone, clave, phone_confirmed_at) values ($1, $2, $3, case when $4 then now() end) returning id', [d.email?.toLowerCase() ?? null, d.phone ?? null, d.password ?? null, !!d.phone_confirm]))[0] })) },
      startAutoRefresh() {}, stopAutoRefresh() {},
    },
    storage: { from: () => ({
      upload: (ruta: string, x: Blob | ArrayBuffer, _?: Fila) => envolver(async () => { await como(uid, `insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [ruta]); archivos.set(ruta, URL.createObjectURL(new Blob([x], { type: 'image/jpeg' }))); return { path: ruta }; }),
      createSignedUrl: (ruta: string, _: number) => envolver(async () => { const r = await como(uid, `select 1 from storage.objects where bucket_id = 'fotos' and name = $1`, [ruta]); if (!r.length || !archivos.has(ruta)) throw new Error('No encontrada'); return { signedUrl: archivos.get(ruta)! }; }),
    }) },
  };
}

/** Las dos rutas del servidor del portal. */
export async function servidor(ruta: string, o?: RequestInit) {
  const uid = String(new Headers(o?.headers).get('authorization') ?? '').replace(/^Bearer /, ''), resp = (c: object, status = 200) => new Response(JSON.stringify(c), { status, headers: { 'content-type': 'application/json' } });
  const admin = (await root(`select local_id from equipo where user_id::text = $1 and rol = 'admin' and activo`, [uid])).map((x) => x.local_id);
  if (!admin.length) return resp({ error: 'Tu rol no permite hacer esto.' }, 403);
  if (ruta === '/api/equipo') {
    const { local_id, nombre, correo, clave, rol } = JSON.parse(String(o?.body)); if (!admin.includes(local_id)) return resp({ error: 'Tu rol no permite hacer esto.' }, 403);
    if (String(clave).length < 10) return resp({ error: 'La clave debe tener al menos 10 caracteres.' }, 400);
    if ((await root('select 1 from auth.users where email = $1', [correo.trim().toLowerCase()])).length) return resp({ error: 'Ese correo ya tiene una cuenta.' }, 400);
    const [u] = await root('insert into auth.users (email, clave) values ($1, $2) returning id', [correo.trim().toLowerCase(), clave]);
    await root('insert into equipo (local_id, user_id, nombre, rol) values ($1, $2, $3, $4)', [local_id, u.id, nombre.trim(), rol]); return resp({ ok: true });
  }
  await root('select public.tarea_cerrar_vencidas()'); const fotos = await root('select id, ruta from public.tarea_fotos_por_borrar()');
  for (const f of fotos) { const u = archivos.get(f.ruta); if (u) URL.revokeObjectURL(u); archivos.delete(f.ruta); await root('delete from storage.objects where name = $1', [f.ruta]); await root('delete from fotos where id = $1', [f.id]); }
  cambio(); return resp({ borradas: fotos.length });
}
