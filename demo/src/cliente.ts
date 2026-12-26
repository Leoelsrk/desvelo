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
  in(c: string, x: unknown[]) { this.donde.push(`t.${q(c)}::text = any(${this.p(x.map(String))}::text[])`); return this; }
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

/** Huellas simuladas de la demo, por persona. */
export const huellas = new Map<string, { id: string; friendly_name: string; created_at: string; last_used_at?: string }[]>();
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
      getUser: async () => ({ data: { user: uid ? (await root('select id, email from auth.users where id = $1', [uid]))[0] : null } }),
      updateUser: async ({ password }: Fila) => { await root('update auth.users set clave = $1 where id = $2', [password, uid]); return { data: {}, error: null as Fila | null }; },
      getSession: async () => ({ data: { session: sesion() } }),
      signOut: async (_?: Fila) => { entrar(null); return { error: null }; },
      signInWithOtp: async (_: Fila) => ({ error: null as Fila | null }),
      verifyOtp: async ({ phone, token }: Fila) => {
        if (token !== '123456') return mal('Token has expired or is invalid');
        const tel = phone.replace(/\D/g, ''), [u] = await root('select id from auth.users where phone = $1', [tel]); entrar(u?.id ?? await cuentaNueva(tel)); return { data: {}, error: null as Fila | null };
      },
      signInWithPassword: async ({ email, password }: Fila) => { const [u] = await root('select id from auth.users where email = $1 and clave = $2', [email.trim().toLowerCase(), password]); if (!u) return mal('Invalid', 'invalid_credentials'); await root('update auth.users set last_sign_in_at = now() where id = $1', [u.id]); entrar(u.id); return { data: {}, error: null as Fila | null }; },
      admin: { createUser: (d: Fila) => envolver(async () => ({ user: (await root('insert into auth.users (email, phone, clave, phone_confirmed_at) values ($1, $2, $3, case when $4 then now() end) returning id', [d.email?.toLowerCase() ?? null, d.phone ?? null, d.password ?? null, !!d.phone_confirm]))[0] })) },
      startAutoRefresh() {}, stopAutoRefresh() {},
    },
    storage: { from: (cubo: string) => ({
      getPublicUrl: (ruta: string) => ({ data: { publicUrl: archivos.get(ruta) ?? '' } }),
      remove: (rutas: string[]) => envolver(async () => { for (const r of rutas) { await como(uid, 'delete from storage.objects where bucket_id = $1 and name = $2', [cubo, r]); archivos.delete(r); } return rutas; }),
      upload: (ruta: string, x: Blob | ArrayBuffer, o?: Fila) => envolver(async () => { await como(uid, `insert into storage.objects (bucket_id, name) values ($1, $2)`, [cubo, ruta]); archivos.set(ruta, URL.createObjectURL(new Blob([x], { type: o?.contentType ?? 'image/jpeg' }))); return { path: ruta }; }),
      // La página no puede volver a pedir un archivo que guardó en memoria: se copia desde la imagen.
      download: (ruta: string) => envolver(async () => { const r = await como(uid, `select 1 from storage.objects where bucket_id = 'fotos' and name = $1`, [ruta]), i = new Image(); if (!r.length || !archivos.has(ruta)) throw new Error('No encontrada'); i.src = archivos.get(ruta)!; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d')!.drawImage(i, 0, 0); return new Promise<Blob>((si) => c.toBlob((b) => si(b!), 'image/jpeg', 0.92)); }),
      createSignedUrl: (ruta: string, _: number) => envolver(async () => { const r = await como(uid, `select 1 from storage.objects where bucket_id = $1 and name = $2`, [cubo, ruta]); if (!r.length || !archivos.has(ruta)) throw new Error('No encontrada'); return { signedUrl: archivos.get(ruta)! }; }),
    }) },
  };
}

/** Las rutas del servidor del portal. */
export async function servidor(ruta: string, o?: RequestInit) {
  const uid = String(new Headers(o?.headers).get('authorization') ?? '').replace(/^Bearer /, ''), resp = (c: object, status = 200) => new Response(JSON.stringify(c), { status, headers: { 'content-type': 'application/json' } });
  if (ruta === '/api/central/cliente') {
    if (!(await root('select 1 from central_equipo where user_id::text = $1', [uid])).length) return resp({ error: 'Esto es solo para la central de Desvelo.' }, 403); const c = JSON.parse(String(o!.body)), correo = c.correo.trim().toLowerCase(), locales = await root('select id from locales where grupo = $1 and not archivado', [c.cliente]);
    if (o!.method === 'PATCH') { const [u] = await root(`select u.id from equipo e join locales l on l.id = e.local_id join auth.users u on u.id = e.user_id where l.grupo = $1 and e.rol = 'admin' and e.activo and u.email = $2`, [c.cliente, correo]); return u ? resp({ enlace: `https://desvelo.example/inscripcion#${crypto.randomUUID()}` }) : resp({ error: 'Esa persona no administra este cliente.' }, 400); }
    if ((await root('select 1 from auth.users where email = $1', [correo])).length) return resp({ error: 'Ese correo ya tiene una cuenta en Desvelo.' }, 400); const [u] = await root('insert into auth.users (email) values ($1) returning id', [correo]);
    for (const l of locales) await root(`insert into equipo (local_id, user_id, nombre, rol) values ($1, $2, $3, 'admin')`, [l.id, u.id, c.nombre.trim()]); return resp({ enlace: `https://desvelo.example/inscripcion#${crypto.randomUUID()}` });
  }
  if (ruta === '/api/correo/leer') { const c = JSON.parse(String(o!.body)), [r] = await root(`select recibir_documento($1, $2) as r`, [c.ruta.split('/')[0], { origen: 'subido', archivo: c.ruta, nombre_archivo: c.nombre, huella: crypto.randomUUID(), detalle: 'En esta demostración los archivos que subes no se leen' }]); cambio(); return resp(r.r); }
  const admin = (await root(`select local_id from equipo where user_id::text = $1 and rol = 'admin' and activo`, [uid])).map((x) => x.local_id);
  if (!admin.length && !ruta.startsWith('/api/equipo')) return resp({ error: 'Tu rol no permite hacer esto.' }, 403);
  if (ruta === '/api/ia/llave') return resp({ error: 'En la demo no se conectan cuentas de verdad. No escribas aquí tu llave.' }, 400);
  if (ruta.startsWith('/api/equipo')) {
    const enlace = () => `https://desvelo.example/inscripcion#${crypto.randomUUID()}`;
    if (!o?.method || o.method === 'GET') return resp(Object.fromEntries((await root(`select e.id, u.id as user_id, u.email, u.last_sign_in_at from equipo e join auth.users u on u.id = e.user_id where e.id in (select id from public.equipo_que_maneja($1, $2))`, [uid, ruta.split('local=')[1]])).map((x) => [x.id, { correo: x.email, ultimo: x.last_sign_in_at, huellas: huellas.get(x.user_id)?.length ?? 0 }])));
    const c = JSON.parse(String(o.body));
    if (o.method === 'PATCH') { const [{ v }] = await root('select public.puede_reiniciar($1, $2) as v', [uid, c.equipo_id]); if (v.error) return resp({ error: v.error }, 403); const m = { user_id: v.user }; huellas.delete(m.user_id); await root('update auth.users set clave = null, last_sign_in_at = null where id = $1', [m.user_id]); return resp({ enlace: enlace() }); }
    const correo = c.correo.trim().toLowerCase(); if ((await root('select 1 from auth.users where email = $1', [correo])).length) return resp({ error: 'Ese correo ya tiene una cuenta.' }, 400);
    const [u] = await root('insert into auth.users (email) values ($1) returning id', [correo]);
    try { const [m] = await root('select public.inscribir_persona($1, $2, $3, $4, $5, $6, $7, $8) as id', [uid, c.local_id, u.id, c.nombre, c.rol, c.permisos ?? [], c.noches ?? null, c.hasta ?? null]); return resp({ id: m.id, enlace: enlace() }); } catch (e) { await root('delete from auth.users where id = $1', [u.id]); return resp({ error: (e as Error).message }, 403); }
  }
  await root('select public.tarea_cerrar_vencidas()'); const fotos = await root('select id, ruta from public.tarea_fotos_por_borrar()');
  for (const f of fotos) { const u = archivos.get(f.ruta); if (u) URL.revokeObjectURL(u); archivos.delete(f.ruta); await root('delete from storage.objects where name = $1', [f.ruta]); await root('delete from fotos where id = $1', [f.id]); }
  cambio(); return resp({ borradas: fotos.length });
}
