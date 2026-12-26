-- Base para cualquier país: cada lugar tiene su moneda, su hora, su idioma de formatos y sus edades.
-- Los territorios (país, región, comuna, Land, municipio) parten vacíos: se cargan cuando se elige uno, no antes.

create table public.territorios (
  id uuid primary key default gen_random_uuid(),
  padre uuid references public.territorios on delete cascade,
  pais char(2) not null check (pais ~ '^[A-Z]{2}$'),
  tipo text not null default 'País' check (length(trim(tipo)) between 1 and 40), -- como le digan en cada país
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  moneda char(3) check (moneda ~ '^[A-Z]{3}$'), decimales smallint check (decimales between 0 and 3), idioma text check (idioma ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'), zona text check (length(zona) <= 60), -- vacío: el de arriba
  edad_entrada smallint check (edad_entrada between 0 and 30), edad_alcohol smallint check (edad_alcohol between 0 and 30),
  palabras jsonb not null default '{}' check (jsonb_typeof(palabras) = 'object'), -- cómo se llaman ahí el documento, la boleta de honorarios, la retención
  cargado_en timestamptz, creado timestamptz not null default now(),
  check ((padre is null) = (tipo = 'País')), check (padre is not null or (moneda is not null and decimales is not null and idioma is not null and zona is not null))
);
create unique index on public.territorios (pais) where padre is null;
create unique index on public.territorios (padre, lower(nombre)) where padre is not null;

/** De un territorio hacia arriba, hasta el país. El más cercano primero. */
create function privado.linaje(p_territorio uuid) returns table (id uuid, nivel int) language sql stable security definer set search_path = '' as $$
  with recursive t as (select x.id, x.padre, 0 as nivel from public.territorios x where x.id = p_territorio union all select x.id, x.padre, t.nivel + 1 from public.territorios x join t on x.id = t.padre where t.nivel < 8)
  select id, nivel from t $$;
create function privado.territorio_ok() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.padre is not null then
    select pais into new.pais from public.territorios where id = new.padre;
    if new.id in (select id from privado.linaje(new.padre)) then raise exception 'Un lugar no puede quedar dentro de sí mismo.'; end if;
  end if;
  if new.zona is not null and not exists (select 1 from pg_catalog.pg_timezone_names where name = new.zona) then raise exception 'Esa zona horaria no existe: %.', new.zona; end if;
  return new;
end $$;
create trigger territorio_ok before insert or update on public.territorios for each row execute function privado.territorio_ok();

alter table public.locales
  add territorio_id uuid references public.territorios on delete restrict,
  add pais char(2) not null default 'CL' check (pais ~ '^[A-Z]{2}$'), add moneda char(3) not null default 'CLP' check (moneda ~ '^[A-Z]{3}$'), add decimales smallint not null default 0 check (decimales between 0 and 3),
  add idioma text not null default 'es-CL' check (idioma ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'), add edad_entrada smallint not null default 18 check (edad_entrada between 0 and 30), add edad_alcohol smallint not null default 18 check (edad_alcohol between 0 and 30),
  add palabras jsonb not null default '{}' check (jsonb_typeof(palabras) = 'object');
grant update (edad_entrada) on public.locales to authenticated; -- el local puede pedir más edad; moneda, hora y país los pone la central
create index on public.locales (territorio_id);

/** Lo que un teléfono necesita para mostrar precios y horas de un lugar. */
create function privado.formato(l public.locales) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('moneda', l.moneda, 'dec', l.decimales, 'idioma', l.idioma, 'zona', l.zona_horaria, 'edad', l.edad_entrada, 'alcohol', l.edad_alcohol, 'palabras', l.palabras) $$;
create function privado.zona(p_local uuid) returns text language sql stable security definer set search_path = '' as $$ select coalesce((select zona_horaria from public.locales where id = p_local), 'UTC') $$;
create function privado.plata(p_local uuid, n numeric) returns text language sql stable security definer set search_path = '' as $$
  select case when l.moneda in ('CLP','ARS','COP','MXN','UYU','USD','AUD','CAD','NZD') then '$' || x.t else x.t || ' ' || l.moneda end from public.locales l
  cross join lateral (select translate(to_char(n / 10 ^ l.decimales, 'FM999,999,999,990' || case when l.decimales > 0 and n % (10 ^ l.decimales)::numeric <> 0 then '.' || repeat('0', l.decimales) else '' end), ',.', '.,') as t) x where l.id = p_local $$;

/** Deja un lugar en un territorio: toma de ahí, o de más arriba, la moneda, la hora, el idioma y las edades. */
create function privado.ubicar(p_local uuid, p_territorio uuid) returns void language plpgsql security definer set search_path = '' as $$
declare l public.locales; t record; mudanza boolean;
begin
  select * into l from public.locales where id = p_local for update;
  select max(x.pais) as pais, (array_agg(x.moneda order by a.nivel) filter (where x.moneda is not null))[1] as moneda, (array_agg(x.decimales order by a.nivel) filter (where x.moneda is not null))[1] as decimales,
      (array_agg(x.idioma order by a.nivel) filter (where x.idioma is not null))[1] as idioma, (array_agg(x.zona order by a.nivel) filter (where x.zona is not null))[1] as zona,
      (array_agg(x.edad_entrada order by a.nivel) filter (where x.edad_entrada is not null))[1] as entrada, (array_agg(x.edad_alcohol order by a.nivel) filter (where x.edad_alcohol is not null))[1] as alcohol
    into t from privado.linaje(p_territorio) a join public.territorios x on x.id = a.id;
  if t.pais is null then raise exception 'Ese territorio no existe.'; end if;
  if (t.moneda, t.decimales) is distinct from (l.moneda, l.decimales) and (exists (select 1 from public.pagos where local_id = l.id) or exists (select 1 from public.egresos where local_id = l.id)) then
    raise exception '% ya tiene movimientos en %. Para usar otra moneda, crea un lugar nuevo.', l.nombre, l.moneda;
  end if;
  mudanza := l.territorio_id is distinct from p_territorio;
  update public.locales set territorio_id = p_territorio, pais = t.pais, moneda = t.moneda, decimales = coalesce(t.decimales, 0), idioma = t.idioma, zona_horaria = t.zona, edad_alcohol = coalesce(t.alcohol, 18),
    edad_entrada = case when mudanza then coalesce(t.entrada, 18) else greatest(edad_entrada, coalesce(t.entrada, 0)) end,
    palabras = (select coalesce(jsonb_object_agg(k, v), '{}') from (select distinct on (e.key) e.key as k, e.value as v from privado.linaje(p_territorio) a join public.territorios x on x.id = a.id, jsonb_each(x.palabras) e order by e.key, a.nivel) z) where id = l.id;
end $$;

-- La hora deja de ser la de Chile para todos: es la del lugar.
do $$
declare x record; f text; d text; antes text;
begin
  for x in select * from (values
    ('public.barra_entregar(text)', 'p.local_id'), ('public.puerta_boleto(uuid,text)', 'p_local'), ('public.plan_noche(uuid)', 'n.local_id'), ('public.avisos_plan(uuid)', 'p_local'), ('public.mis_locales()', 'l.id'), ('public.recibir_compra(uuid,jsonb,integer,date)', 'c.local_id'),
    ('public.vigilancia(uuid)', 'p_local'), ('privado.puerta_escanear_base(text)', 'n.local_id'), ('privado.ventas_entre(uuid,date,date)', 'p_local'), ('privado.informe(uuid,date,date)', 'p_local'), ('privado.ia_datos(uuid)', 'p_local'), ('privado.ia_cupo(uuid)', 'p_local')) v(fn, l)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); antes := d;
    d := replace(d, '''America/Santiago''', 'privado.zona(' || x.l || ')');
    d := replace(d, 'l.zona_horaria)::date - interval ''18 years''', 'l.zona_horaria)::date - make_interval(years => l.edad_entrada)');
    d := regexp_replace(d, '''\$'' \|\| replace\(to_char\(((?:sum\()?x\.falta\)?), ''FM999,999,999,999''\), '','', ''\.''\)', 'privado.plata(p_local, \1)', 'g');
    if d = antes or d ~ 'America/Santiago|FM999|18 years' then raise exception 'No se pudo ajustar %', x.fn; end if;
    execute d;
  end loop;
  for x in select * from (values
    ('public.mis_locales()', '''archivado'', l.archivado,', '''archivado'', l.archivado, ''formato'', privado.formato(l),'),
    ('public.noches_disponibles()', '''direccion'', l.direccion,', '''direccion'', l.direccion, ''formato'', privado.formato(l),'),
    ('public.mi_noche()', '''instagram'', l.instagram,', '''instagram'', l.instagram, ''formato'', case when l.id is not null then privado.formato(l) end,'),
    ('public.mis_mesas()', '''mesa'', m.nombre,', '''mesa'', m.nombre, ''formato'', privado.formato(l),'),
    ('privado.ver_codigo_base(text)', '''codigo'', c.codigo,', '''codigo'', c.codigo, ''formato'', privado.formato(l),'),
    ('public.local_por_codigo(text)', '''direccion'', l.direccion,', '''direccion'', l.direccion, ''formato'', privado.formato(l),'),
    ('privado.ia_datos(uuid)', '''tipo'', l.tipo,', '''tipo'', l.tipo, ''pais'', l.pais, ''moneda'', l.moneda, ''decimales'', l.decimales, ''zona'', l.zona_horaria, ''edad_entrada'', l.edad_entrada, ''palabras'', l.palabras,'),
    ('public.crear_local(uuid,jsonb,text[])', 'pago, grupo, ia_tope)
    values', 'pago, grupo, ia_tope, territorio_id, pais, moneda, decimales, idioma, edad_entrada, edad_alcohol, palabras)
    values'),
    ('public.crear_local(uuid,jsonb,text[])', 'b.grupo, b.ia_tope) returning', 'b.grupo, b.ia_tope, b.territorio_id, b.pais, b.moneda, b.decimales, b.idioma, b.edad_entrada, b.edad_alcohol, b.palabras) returning'),
    ('public.crear_local(uuid,jsonb,text[])', '  return nuevo;', '  if (p_datos->>''territorio_id'')::uuid is distinct from b.territorio_id and p_datos->>''territorio_id'' is not null then
    perform privado.ubicar(nuevo, (p_datos->>''territorio_id'')::uuid);
    if (select moneda from public.locales where id = nuevo) <> b.moneda then update public.productos set pausado = true where local_id = nuevo; end if; -- otros precios: se revisan antes de vender
  end if;
  return nuevo;')) v(fn, a, b)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); if position(x.a in d) = 0 then raise exception 'No se pudo ajustar %: %', x.fn, x.a; end if;
    execute replace(d, x.a, x.b);
  end loop;
end $$;
-- Sin saber en qué país está el teléfono, se cuenta con la fecha del último lugar del mundo donde aún no cambia el día.
create or replace function privado.edad(p date) returns int language sql stable set search_path = '' as $$ select extract(year from age((now() at time zone 'UTC' - interval '12 hours')::date, p))::int $$;

/** Los territorios ya cargados, para elegir dónde queda un lugar nuevo. */
create function public.territorios_cargados() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.equipo where user_id = privado.yo() and activo and rol = 'admin') then raise exception 'Solo administración puede ver esto.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'padre', padre, 'pais', pais, 'tipo', tipo, 'nombre', nombre) order by padre nulls first, nombre), '[]') from public.territorios);
end $$;

alter table public.territorios enable row level security; revoke all on public.territorios from anon, authenticated; grant all on public.territorios to service_role;
revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.linaje(uuid), privado.territorio_ok(), privado.formato(public.locales), privado.zona(uuid), privado.plata(uuid, numeric), privado.ubicar(uuid, uuid) from authenticated;
revoke execute on function public.territorios_cargados() from public, anon; grant execute on function public.territorios_cargados() to authenticated;
