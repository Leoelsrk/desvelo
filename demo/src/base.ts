import { PGlite } from '@electric-sql/pglite';
import sql from 'virtual:sql';

// Lo mínimo de Supabase que usan las migraciones: roles, sesión, usuarios, archivos y tareas.
const PREPARAR = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage; create schema extensions; create schema cron; create schema net;
grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, phone text unique, clave text, phone_confirmed_at timestamptz, last_sign_in_at timestamptz, created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('demo.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
alter table storage.objects enable row level security; grant select, insert, delete on storage.objects to authenticated;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
create function extensions.gen_random_bytes(n int) returns bytea language sql volatile as $$ select substr(decode(string_agg(replace(gen_random_uuid()::text, '-', ''), ''), 'hex'), 1, n) from generate_series(1, n / 16 + 1) $$;
create function extensions.hmac(t text, k text, tipo text) returns bytea language plpgsql immutable as $$
declare c bytea := convert_to(k, 'UTF8'); i bytea := decode(repeat('36', 64), 'hex'); o bytea := decode(repeat('5c', 64), 'hex');
begin
  if length(c) > 64 then c := sha256(c); end if;
  for n in 0..length(c) - 1 loop i := set_byte(i, n, get_byte(c, n) # 54); o := set_byte(o, n, get_byte(c, n) # 92); end loop;
  return sha256(o || sha256(i || convert_to(t, 'UTF8')));
end $$;
create table cron.job (jobname text, schedule text, active boolean default true); create table cron.job_run_details (end_time timestamptz);
create function cron.schedule(n text, s text, c text) returns void language sql as $$ insert into cron.job values (n, s) $$;
create table net._http_response (id bigint, status_code int);
create function net.http_get(url text, headers jsonb, timeout_milliseconds int) returns bigint language sql as $$ select 0::bigint $$;
create publication supabase_realtime;`;

export type Fila = Record<string, any>;
let pg: PGlite;
const tipos = new Map<string, { args: Record<string, string>; escribe: boolean }>();

export async function encender(avance: (t: string, p: number) => void) {
  const pesos = { 'pglite.wasm': 9.5, 'postgres.json': 2.3, 'initdb.wasm': 0.3, 'plpgsql.wasm': 0.2, 'dict_snowball.wasm': 0.6 }, total = 12.9; let van = 0;
  const bajar = async (f: keyof typeof pesos) => {
    const r = await fetch(f); if (!r.ok || !r.body) throw new Error(`No se pudo descargar ${f}`);
    const partes: BlobPart[] = [], l = r.body.getReader();
    for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); van += value.length / 1e6; avance('Descargando la demo', Math.min(0.75, (van / total) * 0.75)); }
    return new Blob(partes);
  };
  const [w, i, j, ...mods] = await Promise.all([bajar('pglite.wasm'), bajar('initdb.wasm'), bajar('postgres.json'), bajar('plpgsql.wasm'), bajar('dict_snowball.wasm')]);
  // Rearma el paquete de archivos de PostgreSQL: cada parte en su posición y lo que no se usa, en blanco.
  const a: { largo: number; textos: [number, string][]; modulos: [number, string][]; tablas: [number, string][] } = JSON.parse(await j.text()), paquete = new Uint8Array(a.largo), letras = new TextEncoder();
  for (const [n, t] of a.textos) paquete.set(letras.encode(t), n); for (const [n, t] of a.tablas) paquete.set(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), n);
  for (const [n, f] of a.modulos) paquete.set(new Uint8Array(await mods[f.startsWith('plpgsql') ? 0 : 1].arrayBuffer()), n);
  const fsBundle = new Blob([paquete]);
  avance('Preparando la base de datos', 0.8);
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([w, i].map(async (b) => WebAssembly.compile(await b.arrayBuffer())));
  pg = await PGlite.create({ pgliteWasmModule, initdbWasmModule, fsBundle });
  avance('Abriendo el local', 0.92); await cargar(pg);
}
/** Deja una base vacía con todas las migraciones. Las pruebas rápidas la usan en Node. */
export async function cargar(base: PGlite) {
  pg = base; await pg.exec(PREPARAR); await pg.exec(sql);
  for (const f of await root(`select proname, provolatile = 'v' as escribe, coalesce(proargnames, '{}') as nombres, array(select format_type(t, null) from unnest(proargtypes) with ordinality x(t, n) order by n) as tipos from pg_proc where pronamespace = 'public'::regnamespace`))
    tipos.set(f.proname, { escribe: f.escribe, args: Object.fromEntries(f.tipos.map((t: string, n: number) => [f.nombres[n], t])) });
}

/** Consulta con todos los permisos. La usa solo la demo: datos iniciales, guía y personas simuladas. */
export const root = async (t: string, v?: unknown[]) => (await pg.query<Fila>(t, v as any[])).rows;

/** Consulta como la persona que tiene la sesión: aplican los mismos permisos que en la versión publicada. */
export const como = (uid: string | null, t: string, v: unknown[] = []) => pg.transaction(async (tx) => {
  await tx.query(`select set_config('demo.uid', $1, true)`, [uid ?? '']);
  await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
  return (await tx.query<Fila>(t, v as any[])).rows;
});

const oyentes = new Set<() => void>(); let turno: ReturnType<typeof setTimeout>;
export const alCambiar = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const cambio = () => { clearTimeout(turno); turno = setTimeout(() => oyentes.forEach((f) => f()), 60); };

export async function llamar(uid: string | null, f: string, args: Fila = {}) {
  const d = tipos.get(f); if (!d) throw new Error(`No existe ${f}`);
  const ks = Object.keys(args).filter((k) => args[k] !== undefined);
  const [r] = await como(uid, `select to_jsonb(public.${f}(${ks.map((k, i) => `${k} => $${i + 1}::${d.args[k]}`).join(', ')})) as r`, ks.map((k) => args[k]));
  if (d.escribe) cambio();
  return r?.r === '' ? null : r?.r ?? null;
}

export const archivos = new Map<string, string>();
