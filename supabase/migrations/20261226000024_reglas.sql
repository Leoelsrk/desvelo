-- Permisos y leyes de cada lugar. Las reglas cuelgan de un territorio (país, región, municipio) y se cargan cuando se elige, no antes.
-- Desvelo calcula a qué evento, persona o artista toca cada una y hasta cuándo hay plazo. Avisa, no bloquea.

-- ───────────── Quien administra la plataforma ─────────────
create table public.central_equipo ( -- la primera persona se agrega por SQL, nunca desde una pantalla
  user_id uuid primary key references auth.users on delete cascade, nombre text not null check (length(trim(nombre)) between 1 and 80), creado timestamptz not null default now()
);
create function privado.es_central() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.central_equipo where user_id = auth.uid()) $$;
create function privado.exigir_central() returns void language plpgsql stable security definer set search_path = '' as $$ begin if not privado.es_central() then raise exception 'Esto es solo para la central de Desvelo.' using errcode = '42501'; end if; end $$;
create table public.central_registro (id bigint generated always as identity primary key, creado timestamptz not null default now(), quien uuid, que text not null check (length(que) <= 300), cliente uuid, territorio uuid);
create function privado.anotar_central(p_que text, p_cliente uuid default null, p_territorio uuid default null) returns void language sql security definer set search_path = '' as $$ insert into public.central_registro (quien, que, cliente, territorio) values (auth.uid(), left(p_que, 300), p_cliente, p_territorio) $$;

-- ───────────── Reglas, tasas y feriados ─────────────
create table public.reglas (
  id uuid primary key default gen_random_uuid(), territorio_id uuid not null references public.territorios on delete cascade,
  clave text not null check (clave ~ '^[a-z0-9_]{2,60}$'), -- para reconocer la misma regla cuando se vuelve a cargar
  area text not null check (area in ('permisos','publico','personal','proveedores','artistas','impuestos')),
  titulo text not null check (length(trim(titulo)) between 3 and 120), detalle text not null default '' check (length(detalle) <= 1500), autoridad text not null default '' check (length(autoridad) <= 160),
  aplica text not null check (aplica in ('local','evento','persona','artista','mes','ano')),
  condiciones jsonb not null default '{}' check (jsonb_typeof(condiciones) = 'object'),
  dias int check (dias between 0 and 730), unidad text not null default 'corridos' check (unidad in ('corridos','habiles')), cuando text not null default 'antes' check (cuando in ('antes','despues')),
  multa text not null default '' check (length(multa) <= 300), enlace text not null default '' check (enlace = '' or enlace ~ '^https://[^\s]+$' and length(enlace) <= 500),
  desde date, hasta date, estado text not null default 'borrador' check (estado in ('borrador','activa','retirada')), origen text not null default 'a mano' check (origen in ('a mano','archivo','ia')),
  revisada_en timestamptz, revisada_por uuid, creado timestamptz not null default now()
);
create unique index on public.reglas (territorio_id, clave, estado) where estado <> 'retirada';
create table public.tasas (
  id uuid primary key default gen_random_uuid(), territorio_id uuid not null references public.territorios on delete cascade,
  clave text not null check (clave ~ '^[a-z0-9_]{2,60}$'), nombre text not null check (length(trim(nombre)) between 2 and 100), sobre text not null check (sobre in ('venta','entrada','honorarios','artista_extranjero','sueldo','aporte')),
  pct numeric(6,3) not null check (pct between 0 and 100), desde date not null default '2000-01-01', hasta date, enlace text not null default '' check (enlace = '' or enlace ~ '^https://[^\s]+$' and length(enlace) <= 500),
  estado text not null default 'borrador' check (estado in ('borrador','activa','retirada')), revisada_en timestamptz
);
create unique index on public.tasas (territorio_id, clave, desde, estado) where estado <> 'retirada';
create table public.feriados (
  territorio_id uuid not null references public.territorios on delete cascade, fecha date not null, nombre text not null check (length(trim(nombre)) between 2 and 80),
  habil boolean not null default false, restriccion text not null default '' check (length(restriccion) <= 300), -- por ejemplo, un día en que no se permite bailar
  estado text not null default 'borrador' check (estado in ('borrador','activa')), primary key (territorio_id, fecha)
);
/** Lo que cada lugar ya resolvió. Sin fila: falta. */
create table public.cumplimientos (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, regla_id uuid not null references public.reglas on delete cascade,
  ref uuid, periodo text check (periodo ~ '^[0-9]{4}(-[0-9]{2})?$'), -- el evento, la persona o la presentación; o el mes o el año
  estado text not null check (estado in ('tramite','listo','no_aplica')), nota text not null default '' check (length(nota) <= 400), vence date, papel_id uuid references public.papeles on delete set null,
  por uuid, en timestamptz not null default now(), unique nulls not distinct (local_id, regla_id, ref, periodo)
);
alter table public.artistas add pais char(2) check (pais ~ '^[A-Z]{2}$'); -- dónde vive: en muchos países cambia el impuesto

/** Un plazo contado hacia atrás o hacia adelante. Los días hábiles saltan fines de semana y feriados del lugar. */
create function privado.plazo(p_territorio uuid, p_fecha date, p_dias int, p_unidad text, p_cuando text) returns date language sql stable security definer set search_path = '' as $$
  select case when coalesce(p_dias, 0) = 0 then p_fecha when p_unidad = 'corridos' then p_fecha + case when p_cuando = 'antes' then -p_dias else p_dias end
    else (select d from (select x.d, row_number() over (order by x.i) as k from (select i, p_fecha + case when p_cuando = 'antes' then -i else i end as d from generate_series(1, p_dias * 2 + 60) i) x
      where extract(isodow from x.d) < 6 and not exists (select 1 from public.feriados f join privado.linaje(p_territorio) t on t.id = f.territorio_id where f.fecha = x.d and not f.habil and f.estado = 'activa')) y where k = p_dias) end $$;

/** Todo lo que se le pide hoy a un lugar: cada regla activa, a qué le toca, hasta cuándo y cómo va. */
create function privado.exigencias(p_local uuid) returns table (regla uuid, area text, titulo text, detalle text, aplica text, ref uuid, periodo text, de text, limite date, estado text, nota text, papel uuid) language sql stable security definer set search_path = '' as $$
  with l as (select x.*, (now() at time zone x.zona_horaria)::date as hoy, exists (select 1 from public.productos p where p.local_id = x.id and p.activo and p.con_alcohol) as alcohol from public.locales x where x.id = p_local and not x.archivado),
  r as (select r.*, r.condiciones as c from l, privado.linaje(l.territorio_id) t join public.reglas r on r.territorio_id = t.id where r.estado = 'activa' and (r.hasta is null or r.hasta >= l.hoy) and (not r.condiciones ? 'alcohol' or (r.condiciones->>'alcohol')::boolean = l.alcohol)
    and (not r.condiciones ? 'tipo' or r.condiciones->>'tipo' = l.tipo)),
  n as (select n.id, n.nombre, n.abre, (n.abre at time zone l.zona_horaria)::date as dia, n.precio_entrada, coalesce(nullif(p.personas, 0), l.aforo) as personas, (select count(*) from public.noches o where o.local_id = n.local_id and o.abre > n.abre - interval '1 year' and o.abre <= n.abre) as van
    from l join public.noches n on n.local_id = l.id left join public.planes p on p.noche_id = n.id where n.abre > now() - interval '60 days'),
  casos as (
    select r.id, null::uuid as ref, null::text as periodo, '' as de, case when r.desde > l.hoy then r.desde end as limite from l, r where r.aplica = 'local' and l.aforo between coalesce((c->>'personas_min')::int, 0) and coalesce((c->>'personas_max')::int, 2000000000)
    union all select r.id, n.id, null, n.nombre, privado.plazo(l.territorio_id, n.dia, r.dias, r.unidad, r.cuando) from l, r, n
      where r.aplica = 'evento' and (r.cuando = 'antes') = (n.abre > now()) and coalesce(r.desde, n.dia) <= n.dia and n.personas between coalesce((c->>'personas_min')::int, 0) and coalesce((c->>'personas_max')::int, 2000000000)
        and (not c ? 'entrada_pagada' or (c->>'entrada_pagada')::boolean = (n.precio_entrada > 0)) and n.van >= coalesce((c->>'eventos_ano_min')::int, 0)
    union all select r.id, p.id, null, p.nombre, privado.plazo(l.territorio_id, x.dia, r.dias, r.unidad, r.cuando) from l, r, public.personas p
      cross join lateral (select coalesce(min(n2.abre at time zone l.zona_horaria)::date, (p.creado at time zone l.zona_horaria)::date) as dia, coalesce(bool_or(n2.abre > now()), false) as viene from public.turnos t join public.noches n2 on n2.id = t.noche_id where t.persona_id = p.id and t.estado <> 'no_puede') x
      where r.aplica = 'persona' and p.local_id = l.id and p.activo and (x.viene or p.trato = 'contrato') and coalesce(r.desde, l.hoy) <= l.hoy and case when c ? 'trato' then c->'trato' ? p.trato else p.trato <> 'empresa' end
        and (not c ? 'cargo' or exists (select 1 from jsonb_array_elements_text(c->'cargo') k where lower(p.cargo) like '%' || lower(k) || '%'))
    union all select r.id, s.id, null, a.nombre || ', ' || n.nombre, privado.plazo(l.territorio_id, n.dia, r.dias, r.unidad, r.cuando) from l, r, n join public.presentaciones s on s.noche_id = n.id and s.estado <> 'cancelado' join public.artistas a on a.id = s.artista_id
      where r.aplica = 'artista' and (r.cuando = 'antes') = (n.abre > now()) and coalesce(r.desde, n.dia) <= n.dia and (not c ? 'artista_extranjero' or (c->>'artista_extranjero')::boolean = (a.pais is not null and a.pais <> l.pais))
    union all select r.id, null, to_char(l.hoy - interval '1 month', 'YYYY-MM'), to_char(l.hoy - interval '1 month', 'MM-YYYY'), (date_trunc('month', l.hoy) + make_interval(days => least(coalesce((c->>'dia')::int, 10), 28) - 1))::date from l, r
      where r.aplica = 'mes' and coalesce(r.desde, l.hoy) <= l.hoy and l.creado < date_trunc('month', l.hoy)
    union all select r.id, null, to_char(x.d, 'YYYY'), to_char(x.d, 'YYYY'), x.d from l, r cross join lateral (select min(d) as d from l l2, generate_series(0, 1) i cross join lateral (select make_date(extract(year from l2.hoy)::int + i, split_part(coalesce(c->>'fecha', '12-31'), '-', 1)::int, least(split_part(coalesce(c->>'fecha', '12-31'), '-', 2)::int, 28)) as d) y where d >= l2.hoy - 45) x
      where r.aplica = 'ano' and coalesce(r.desde, x.d) <= x.d)
  select r.id, r.area, r.titulo, r.detalle, r.aplica, k.ref, k.periodo, k.de, coalesce(v.vence, k.limite), case when c.estado = 'listo' and v.vence <= l.hoy + 30 then 'renovar' else coalesce(c.estado, 'falta') end, coalesce(c.nota, ''), c.papel_id
    from casos k join r on r.id = k.id cross join l left join public.cumplimientos c on c.local_id = l.id and c.regla_id = k.id and c.ref is not distinct from k.ref and c.periodo is not distinct from k.periodo
    left join public.papeles d on d.id = c.papel_id cross join lateral (select case when c.estado = 'listo' then coalesce(c.vence, d.vence) end as vence) v
  union all select null, 'permisos', 'Ese día tiene restricciones: ' || f.nombre, f.restriccion, 'evento', n.id, null, n.nombre, n.dia, 'aviso', '', null
    from l cross join n join privado.linaje(l.territorio_id) t on true join public.feriados f on f.territorio_id = t.id and f.estado = 'activa' and f.restriccion <> '' and f.fecha in (n.dia, n.dia + 1) where n.abre > now() $$;
/** Qué permiso del portal deja ver cada área. */
create function privado.permiso_area(p_area text) returns text language sql immutable set search_path = '' as $$ select case when p_area in ('personal','artistas','proveedores') then p_area else 'papeles' end $$;

/** Dónde queda, dicho completo: "Alemania, Baviera, Múnich". */
create function privado.camino(p_territorio uuid) returns text language sql stable security definer set search_path = '' as $$ select string_agg(x.nombre, ', ' order by a.nivel desc) from privado.linaje(p_territorio) a join public.territorios x on x.id = a.id $$;
create function public.normas(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.locales;
begin
  perform privado.exigir_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar'); select * into l from public.locales where id = p_local;
  return jsonb_build_object('lugar', privado.camino(l.territorio_id), 'revisado', (select max(r.revisada_en) from public.reglas r join privado.linaje(l.territorio_id) t on t.id = r.territorio_id where r.estado = 'activa'),
    'exigencias', (select coalesce(jsonb_agg(to_jsonb(e) order by e.limite nulls last, e.titulo), '[]') from privado.exigencias(p_local) e where privado.tiene_rol(p_local, 'admin', privado.permiso_area(e.area), case when e.aplica = 'evento' then 'planificar' end)),
    'reglas', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'area', r.area, 'titulo', r.titulo, 'detalle', r.detalle, 'autoridad', r.autoridad, 'aplica', r.aplica, 'dias', r.dias, 'unidad', r.unidad, 'cuando', r.cuando, 'condiciones', r.condiciones, 'multa', r.multa, 'enlace', r.enlace, 'desde', r.desde, 'de', x.nombre) order by r.area, r.titulo), '[]')
      from public.reglas r join privado.linaje(l.territorio_id) t on t.id = r.territorio_id join public.territorios x on x.id = r.territorio_id where r.estado = 'activa' and (r.hasta is null or r.hasta >= current_date) and privado.tiene_rol(p_local, 'admin', privado.permiso_area(r.area), case when r.aplica = 'evento' then 'planificar' end)),
    'tasas', privado.tasas_de(p_local));
end $$;
create function privado.tasas_de(p_local uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nombre', s.nombre, 'sobre', s.sobre, 'pct', s.pct, 'hasta', s.hasta, 'enlace', s.enlace) order by s.nombre), '[]')
    from (select distinct on (s.clave) s.* from public.locales l, privado.linaje(l.territorio_id) t join public.tasas s on s.territorio_id = t.id where l.id = p_local and s.estado = 'activa' and s.desde <= current_date and (s.hasta is null or s.hasta >= current_date) order by s.clave, t.nivel, s.desde desc) s $$;
create function public.tasas_local(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin perform privado.exigir_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas'); return privado.tasas_de(p_local); end $$;

/** Deja anotado cómo va algo que se exige. `falta` borra lo anotado. */
create function public.cumplir(p_local uuid, p_regla uuid, p_ref uuid, p_periodo text, p_estado text, p_nota text default '', p_vence date default null, p_papel uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  select e.area into a from privado.exigencias(p_local) e where e.regla = p_regla and e.ref is not distinct from p_ref and e.periodo is not distinct from p_periodo;
  if a is null then perform privado.exigir_rol(p_local, 'admin'); raise exception 'Eso ya no se exige aquí. Recarga la página.'; end if;
  perform privado.exigir_rol(p_local, 'admin', privado.permiso_area(a));
  if p_papel is not null and not exists (select 1 from public.papeles where id = p_papel and local_id = p_local) then raise exception 'Ese documento no es de este local.'; end if;
  if p_estado = 'falta' then delete from public.cumplimientos where local_id = p_local and regla_id = p_regla and ref is not distinct from p_ref and periodo is not distinct from p_periodo; return; end if;
  insert into public.cumplimientos (local_id, regla_id, ref, periodo, estado, nota, vence, papel_id, por) values (p_local, p_regla, p_ref, p_periodo, p_estado, coalesce(trim(p_nota), ''), p_vence, p_papel, privado.yo())
    on conflict (local_id, regla_id, ref, periodo) do update set estado = excluded.estado, nota = excluded.nota, vence = excluded.vence, papel_id = excluded.papel_id, por = excluded.por, en = now();
end $$;

-- Lo que exige el lugar entra a "Por revisar" y a lo que sabe el asistente.
do $$
declare x record; d text;
begin
  for x in select * from (values
    ('public.vigilancia(uuid)', '  select coalesce(jsonb_agg(to_jsonb(a) order by a.nivel, a.dia nulls last, a.que), ''[]'') from a', '  select coalesce(jsonb_agg(to_jsonb(a) order by a.nivel, a.dia nulls last, a.que), ''[]'') from (select * from a
    union all select privado.permiso_area(e.area), case when min(e.limite) < hoy + 4 then 1 else 2 end, case when min(e.limite) < hoy and e.estado = ''renovar'' then ''Venció: '' when min(e.limite) < hoy then ''Se pasó el plazo: '' when e.estado = ''renovar'' then ''Hay que renovar: '' else '''' end || e.titulo, string_agg(nullif(e.de, ''''), '', '' order by e.de), ''normas'', null, min(e.limite)
      from privado.exigencias(p_local) e where e.estado in (''falta'',''tramite'',''renovar'',''aviso'') and e.limite <= hoy + 30 group by e.regla, e.area, e.titulo, e.estado, e.ref is not null and e.aplica = ''evento'', case when e.aplica = ''evento'' then e.ref end
    union all select privado.permiso_area(e.area), 2, case count(*) when 1 then ''1 exigencia del lugar sin revisar'' else count(*) || '' exigencias del lugar sin revisar'' end, ''Marca lo que ya tienes en Permisos y leyes'', ''normas'', null, null
      from privado.exigencias(p_local) e where e.estado in (''falta'',''tramite'') and e.limite is null group by privado.permiso_area(e.area)) a'),
    ('privado.ia_datos(uuid)', '    ''puede'', jsonb_build_object(', '    ''leyes'', (select jsonb_build_object(''lugar'', privado.camino(l.territorio_id), ''tasas'', privado.tasas_de(l.id), ''se_exige'', (select coalesce(jsonb_agg(jsonb_build_object(''que'', e.titulo, ''detalle'', left(e.detalle, 300), ''para'', e.de, ''hasta'', e.limite, ''estado'', e.estado)), ''[]'') from (select * from privado.exigencias(p_local) e where e.estado <> ''no_aplica'' and privado.tiene_rol(p_local, ''admin'', privado.permiso_area(e.area)) order by e.limite nulls last limit 60) e)) from public.locales l where l.id = p_local and l.territorio_id is not null),
    ''puede'', jsonb_build_object(')) v(fn, a, b)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); if position(x.a in d) = 0 then raise exception 'No se pudo ajustar %', x.fn; end if; execute replace(d, x.a, x.b);
  end loop;
end $$;

-- ───────────── Central: elegir un lugar y cargar sus reglas ─────────────
/** Guarda un paquete de reglas como borrador. Si una regla ya existía, la versión nueva espera al lado de la que está en uso. */
create function privado.cargar_paquete(p_territorio uuid, p_paquete jsonb, p_origen text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; nr int := 0; nt int := 0; nf int := 0; igual int := 0; t public.territorios;
begin
  select * into t from public.territorios where id = p_territorio; if t.id is null then raise exception 'Elige primero el territorio.'; end if;
  if jsonb_array_length(coalesce(p_paquete->'reglas', '[]')) > 200 or jsonb_array_length(coalesce(p_paquete->'feriados', '[]')) > 400 or jsonb_array_length(coalesce(p_paquete->'tasas', '[]')) > 60 then raise exception 'El archivo trae demasiadas reglas para un solo lugar.'; end if;
  for r in select * from jsonb_array_elements(coalesce(p_paquete->'reglas', '[]')) loop
    if exists (select 1 from public.reglas x where x.territorio_id = t.id and x.clave = r->>'clave' and x.estado = 'activa' and (x.titulo, x.detalle, x.aplica, x.condiciones, x.unidad, x.cuando) = (r->>'titulo', coalesce(r->>'detalle', ''), r->>'aplica', coalesce(r->'condiciones', '{}'), coalesce(r->>'unidad', 'corridos'), coalesce(r->>'cuando', 'antes')) and x.dias is not distinct from (r->>'dias')::int) then igual := igual + 1; continue; end if;
    delete from public.reglas where territorio_id = t.id and clave = r->>'clave' and estado = 'borrador';
    insert into public.reglas (territorio_id, clave, area, titulo, detalle, autoridad, aplica, condiciones, dias, unidad, cuando, multa, enlace, desde, hasta, origen)
      values (t.id, r->>'clave', r->>'area', r->>'titulo', coalesce(r->>'detalle', ''), coalesce(r->>'autoridad', ''), r->>'aplica', coalesce(r->'condiciones', '{}'), (r->>'dias')::int, coalesce(r->>'unidad', 'corridos'), coalesce(r->>'cuando', 'antes'), coalesce(r->>'multa', ''), coalesce(r->>'enlace', ''), (r->>'desde')::date, (r->>'hasta')::date, p_origen);
    nr := nr + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_paquete->'tasas', '[]')) loop
    if exists (select 1 from public.tasas x where x.territorio_id = t.id and x.clave = r->>'clave' and x.desde = coalesce((r->>'desde')::date, '2000-01-01') and x.pct = (r->>'pct')::numeric and x.estado = 'activa') then igual := igual + 1; continue; end if;
    delete from public.tasas where territorio_id = t.id and clave = r->>'clave' and desde = coalesce((r->>'desde')::date, '2000-01-01') and estado = 'borrador';
    insert into public.tasas (territorio_id, clave, nombre, sobre, pct, desde, hasta, enlace) values (t.id, r->>'clave', r->>'nombre', r->>'sobre', (r->>'pct')::numeric, coalesce((r->>'desde')::date, '2000-01-01'), (r->>'hasta')::date, coalesce(r->>'enlace', '')); nt := nt + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_paquete->'feriados', '[]')) loop
    insert into public.feriados (territorio_id, fecha, nombre, habil, restriccion) values (t.id, (r->>'fecha')::date, r->>'nombre', coalesce((r->>'habil')::boolean, false), coalesce(r->>'restriccion', ''))
      on conflict (territorio_id, fecha) do update set nombre = excluded.nombre, habil = excluded.habil, restriccion = excluded.restriccion, estado = 'borrador' where (public.feriados.nombre, public.feriados.habil, public.feriados.restriccion) is distinct from (excluded.nombre, excluded.habil, excluded.restriccion); nf := nf + 1;
  end loop;
  update public.territorios set cargado_en = now(), palabras = palabras || coalesce(p_paquete->'palabras', '{}'), edad_alcohol = coalesce(edad_alcohol, (p_paquete->>'edad_alcohol')::int), edad_entrada = coalesce(edad_entrada, (p_paquete->>'edad_entrada')::int) where id = t.id;
  return jsonb_build_object('reglas', nr, 'tasas', nt, 'feriados', nf, 'iguales', igual);
end $$;
/** Pone en uso los borradores revisados. Lo que cada local ya marcó en la versión anterior se conserva. */
create function privado.activar_reglas(p_territorio uuid, p_ids uuid[]) returns int language plpgsql security definer set search_path = '' as $$
declare r public.reglas; s public.tasas; vieja uuid; n int := 0;
begin
  for r in select * from public.reglas where territorio_id = p_territorio and estado = 'borrador' and (p_ids is null or id = any(p_ids)) loop
    update public.reglas set estado = 'retirada' where territorio_id = p_territorio and clave = r.clave and estado = 'activa' returning id into vieja;
    if vieja is not null then update public.cumplimientos set regla_id = r.id where regla_id = vieja; end if;
    update public.reglas set estado = 'activa', revisada_en = now(), revisada_por = auth.uid() where id = r.id; n := n + 1; vieja := null;
  end loop;
  for s in select * from public.tasas where territorio_id = p_territorio and estado = 'borrador' and (p_ids is null or id = any(p_ids)) loop
    update public.tasas set estado = 'retirada' where territorio_id = p_territorio and clave = s.clave and desde = s.desde and estado = 'activa'; update public.tasas set estado = 'activa', revisada_en = now() where id = s.id; n := n + 1;
  end loop;
  if p_ids is null then update public.feriados set estado = 'activa' where territorio_id = p_territorio; end if;
  return n;
end $$;

create function public.central_territorios() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return (select coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object('activas', (select count(*) from public.reglas where territorio_id = t.id and estado = 'activa'), 'borradores', (select count(*) from public.reglas where territorio_id = t.id and estado = 'borrador') + (select count(*) from public.tasas where territorio_id = t.id and estado = 'borrador'),
    'locales', (select count(*) from public.locales where territorio_id = t.id and not archivado)) order by t.padre nulls first, t.nombre), '[]') from public.territorios t);
end $$;
create function public.central_guardar_territorio(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid := (p->>'id')::uuid; l uuid;
begin
  perform privado.exigir_central();
  if i is null then
    insert into public.territorios (padre, pais, tipo, nombre, moneda, decimales, idioma, zona, edad_entrada, edad_alcohol, palabras) values ((p->>'padre')::uuid, coalesce(p->>'pais', 'XX'), coalesce(nullif(trim(p->>'tipo'), ''), 'País'), trim(p->>'nombre'), p->>'moneda', (p->>'decimales')::int, p->>'idioma', nullif(p->>'zona', ''), (p->>'edad_entrada')::int, (p->>'edad_alcohol')::int, coalesce(p->'palabras', '{}')) returning id into i;
    perform privado.anotar_central('Agregó el lugar ' || privado.camino(i), null, i);
  else
    update public.territorios set nombre = coalesce(nullif(trim(p->>'nombre'), ''), nombre), tipo = case when padre is null then tipo else coalesce(nullif(trim(p->>'tipo'), ''), tipo) end, moneda = nullif(p->>'moneda', ''), decimales = case when nullif(p->>'moneda', '') is not null then coalesce((p->>'decimales')::int, 0) end, idioma = nullif(p->>'idioma', ''), zona = nullif(p->>'zona', ''),
      edad_entrada = (p->>'edad_entrada')::int, edad_alcohol = (p->>'edad_alcohol')::int, palabras = coalesce(p->'palabras', palabras) where id = i;
    if not found then raise exception 'Ese lugar ya no existe.'; end if;
    for l in select x.id from public.locales x where x.territorio_id is not null and i in (select id from privado.linaje(x.territorio_id)) loop perform privado.ubicar(l, (select territorio_id from public.locales where id = l)); end loop;
    perform privado.anotar_central('Cambió los datos de ' || privado.camino(i), null, i);
  end if;
  return i;
end $$;
create function public.central_borrar_territorio(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n text := privado.camino(p_id);
begin
  perform privado.exigir_central();
  if exists (select 1 from public.locales x where x.territorio_id is not null and p_id in (select id from privado.linaje(x.territorio_id))) then raise exception 'Hay locales en ese lugar. Muévelos antes de quitarlo.'; end if;
  delete from public.territorios where id = p_id; perform privado.anotar_central('Quitó el lugar ' || coalesce(n, ''));
end $$;
create function public.central_reglas(p_territorio uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return jsonb_build_object('lugar', privado.camino(p_territorio), 'reglas', (select coalesce(jsonb_agg(to_jsonb(r) order by r.area, r.titulo), '[]') from public.reglas r where territorio_id = p_territorio and estado <> 'retirada'),
    'tasas', (select coalesce(jsonb_agg(to_jsonb(s) order by s.nombre, s.desde), '[]') from public.tasas s where territorio_id = p_territorio and estado <> 'retirada'), 'feriados', (select coalesce(jsonb_agg(to_jsonb(f) order by f.fecha), '[]') from public.feriados f where territorio_id = p_territorio),
    'heredadas', (select count(*) from privado.linaje(p_territorio) a join public.reglas r on r.territorio_id = a.id and r.estado = 'activa' where a.nivel > 0));
end $$;
create function public.central_cargar(p_territorio uuid, p_paquete jsonb, p_origen text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin perform privado.exigir_central(); r := privado.cargar_paquete(p_territorio, p_paquete, p_origen); perform privado.anotar_central('Cargó borradores para ' || privado.camino(p_territorio) || ': ' || (r->>'reglas') || ' reglas', null, p_territorio); return r; end $$;
create function public.central_activar(p_territorio uuid, p_ids uuid[] default null) returns int language plpgsql security definer set search_path = '' as $$
declare n int; l record;
begin perform privado.exigir_central(); n := privado.activar_reglas(p_territorio, p_ids);
  for l in select x.id, x.territorio_id from public.locales x where x.territorio_id is not null and p_territorio in (select id from privado.linaje(x.territorio_id)) loop perform privado.ubicar(l.id, l.territorio_id); end loop; -- edades y palabras que traía el paquete
  perform privado.anotar_central('Puso en uso ' || n || ' reglas y tasas de ' || privado.camino(p_territorio), null, p_territorio); return n; end $$;
/** Quita una regla o una tasa. Un borrador se borra; lo que estaba en uso queda guardado como retirado. */
create function public.central_quitar_regla(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_central();
  delete from public.reglas where id = p_id and estado = 'borrador'; delete from public.tasas where id = p_id and estado = 'borrador'; update public.reglas set estado = 'retirada' where id = p_id; update public.tasas set estado = 'retirada' where id = p_id; end $$;

alter table public.central_equipo enable row level security; alter table public.central_registro enable row level security; alter table public.reglas enable row level security; alter table public.tasas enable row level security; alter table public.feriados enable row level security; alter table public.cumplimientos enable row level security;
revoke all on public.central_equipo, public.central_registro, public.reglas, public.tasas, public.feriados, public.cumplimientos from anon, authenticated; grant all on public.central_equipo, public.central_registro, public.reglas, public.tasas, public.feriados, public.cumplimientos to service_role;
revoke execute on function privado.es_central(), privado.exigir_central(), privado.anotar_central(text, uuid, uuid), privado.plazo(uuid, date, int, text, text), privado.exigencias(uuid), privado.permiso_area(text), privado.camino(uuid), privado.tasas_de(uuid), privado.cargar_paquete(uuid, jsonb, text), privado.activar_reglas(uuid, uuid[]) from public, anon, authenticated;
revoke execute on function public.normas(uuid), public.tasas_local(uuid), public.cumplir(uuid, uuid, uuid, text, text, text, date, uuid), public.central_territorios(), public.central_guardar_territorio(jsonb), public.central_borrar_territorio(uuid), public.central_reglas(uuid), public.central_cargar(uuid, jsonb, text), public.central_activar(uuid, uuid[]), public.central_quitar_regla(uuid) from public, anon;
grant execute on function public.normas(uuid), public.tasas_local(uuid), public.cumplir(uuid, uuid, uuid, text, text, text, date, uuid), public.central_territorios(), public.central_guardar_territorio(jsonb), public.central_borrar_territorio(uuid), public.central_reglas(uuid), public.central_cargar(uuid, jsonb, text), public.central_activar(uuid, uuid[]), public.central_quitar_regla(uuid) to authenticated;
