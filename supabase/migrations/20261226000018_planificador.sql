-- Desvelo · papeles del local y planificador de eventos.
-- Todo esto registra y avisa. Nada de aquí impide abrir, vender ni publicar: esa decisión es del local.
alter table public.equipo drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
  and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas','papeles','planificar'] and (rol <> 'totem' or permisos = '{}'));

-- ───────────── Papeles: patente, resolución sanitaria, seguros, fotos de extintores ─────────────
create table public.papeles (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  detalle text not null default '' check (length(detalle) <= 400),
  a_cargo text not null default '' check (length(a_cargo) <= 40),
  estado text not null default 'falta' check (estado in ('falta','tramite','listo')),
  vence date, -- vacío: no vence
  avisar_dias int not null default 30 check (avisar_dias between 1 and 180),
  archivo text check (length(archivo) <= 200 and archivo like local_id::text || '/%'),
  archivo_en timestamptz, -- cuándo se subió la foto o el PDF que se ve
  creado timestamptz not null default now()
);
create index on public.papeles (local_id, vence);
create function privado.fechar_archivo() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.archivo is distinct from old.archivo then new.archivo_en := case when new.archivo is not null then now() end; end if;
  return new;
end $$;
create trigger fechar_archivo before insert or update on public.papeles for each row execute function privado.fechar_archivo();
alter table public.papeles enable row level security;
revoke all on public.papeles from anon, authenticated; grant all on public.papeles to service_role;
grant select, delete, insert (local_id, nombre, detalle, a_cargo, estado, vence, avisar_dias, archivo), update (nombre, detalle, a_cargo, estado, vence, avisar_dias, archivo) on public.papeles to authenticated;
create policy equipo on public.papeles for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'papeles')) with check (privado.tiene_rol(local_id, 'admin', 'papeles'));

-- Los archivos son privados: se abren con un enlace que dura un minuto y solo para quien administra los papeles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('papeles', 'papeles', false, 10485760, array['image/jpeg','application/pdf']) on conflict (id) do nothing;
create function privado.ve_papeles(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and e.activo and e.local_id::text = split_part(p_ruta, '/', 1) and (e.rol = 'admin' or 'papeles' = any(e.permisos)));
$$;
create policy "papeles: ver" on storage.objects for select to authenticated using (bucket_id = 'papeles' and privado.ve_papeles(name));
create policy "papeles: subir" on storage.objects for insert to authenticated with check (bucket_id = 'papeles' and privado.ve_papeles(name));
create policy "papeles: borrar" on storage.objects for delete to authenticated using (bucket_id = 'papeles' and privado.ve_papeles(name));

-- ───────────── Un plan por evento ─────────────
create table public.planes (
  noche_id uuid primary key references public.noches on delete cascade,
  local_id uuid not null,
  tipo text not null check (tipo in ('club','festival','privado','copia')),
  personas int not null default 0 check (personas between 0 and 200000),
  precio int not null default 0 check (precio between 0 and 5000000),
  gasto int not null default 0 check (gasto between 0 and 5000000), -- lo que gasta cada persona en la barra
  mesas int not null default 0 check (mesas between 0 and 1000000000),
  auspicio int not null default 0 check (auspicio between 0 and 1000000000),
  creado timestamptz not null default now(),
  unique (noche_id, local_id)
);
create table public.plan_tarjetas (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null, local_id uuid not null,
  zona text not null check (zona in ('permisos','artistas','personal','proveedores','difusion','publico')),
  titulo text not null check (length(trim(titulo)) between 1 and 80),
  detalle text not null default '' check (length(detalle) <= 400),
  a_cargo text not null default '' check (length(a_cargo) <= 40),
  para date not null,
  estado int not null default 0 check (estado between 0 and 2), -- por hacer, en curso, lista
  cantidad int not null default 1 check (cantidad between 1 and 100000),
  costo int not null default 0 check (costo between 0 and 1000000000), -- de cada uno
  orden double precision not null default 0,
  foreign key (noche_id, local_id) references public.planes (noche_id, local_id) on delete cascade
);
create index on public.plan_tarjetas (noche_id); create index on public.plan_tarjetas (local_id, para) where estado < 2;
create table public.plan_horas (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null, local_id uuid not null,
  hora text not null check (hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  que text not null check (length(trim(que)) between 1 and 80),
  a_cargo text not null default '' check (length(a_cargo) <= 40),
  hecho boolean not null default false,
  foreign key (noche_id, local_id) references public.planes (noche_id, local_id) on delete cascade
);
create index on public.plan_horas (noche_id);
do $$ declare t text; begin
  foreach t in array array['planes','plan_tarjetas','plan_horas'] loop
    execute format('alter table public.%1$I enable row level security; revoke all on public.%1$I from anon, authenticated; grant all on public.%1$I to service_role; grant select on public.%1$I to authenticated;
      create policy equipo on public.%1$I for all to authenticated using (privado.tiene_rol(local_id, ''admin'', ''planificar'')) with check (privado.tiene_rol(local_id, ''admin'', ''planificar''))', t);
  end loop; end $$;
grant update (personas, precio, gasto, mesas, auspicio) on public.planes to authenticated; -- el plan nace con crear_plan
grant insert, delete, update (zona, titulo, detalle, a_cargo, para, estado, cantidad, costo, orden) on public.plan_tarjetas to authenticated;
grant insert, delete, update (hora, que, a_cargo, hecho) on public.plan_horas to authenticated;

create function public.crear_plan(p_noche uuid, p_tipo text, p_plata jsonb, p_tarjetas jsonb, p_horas jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'planificar');
  if exists (select 1 from public.planes where noche_id = n.id) then raise exception 'Este evento ya tiene un plan.'; end if;
  if jsonb_array_length(p_tarjetas) > 300 or jsonb_array_length(p_horas) > 200 then raise exception 'El plan es demasiado largo.'; end if;
  insert into public.planes (noche_id, local_id, tipo, personas, precio, gasto, mesas, auspicio)
    select n.id, n.local_id, p_tipo, coalesce(x.personas, 0), coalesce(x.precio, n.precio_entrada), coalesce(x.gasto, 0), coalesce(x.mesas, 0), coalesce(x.auspicio, 0) from jsonb_to_record(p_plata) x(personas int, precio int, gasto int, mesas int, auspicio int);
  insert into public.plan_tarjetas (noche_id, local_id, zona, titulo, detalle, a_cargo, para, cantidad, costo, orden)
    select n.id, n.local_id, x.d->>'zona', x.d->>'titulo', coalesce(x.d->>'detalle', ''), coalesce(x.d->>'a_cargo', ''), (x.d->>'para')::date, coalesce((x.d->>'cantidad')::int, 1), coalesce((x.d->>'costo')::int, 0), x.i from jsonb_array_elements(p_tarjetas) with ordinality x(d, i);
  insert into public.plan_horas (noche_id, local_id, hora, que, a_cargo) select n.id, n.local_id, x->>'hora', x->>'que', coalesce(x->>'a_cargo', '') from jsonb_array_elements(p_horas) x;
end $$;

-- Lo que pasó de verdad en la caja. Suma lo mismo que Caja de la noche.
create function privado.plan_real(n public.noches) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('personas', privado.con_app(n.id) + privado.sin_app(n.id), 'otra_caja', coalesce(n.otra_caja, 0)) || coalesce((select jsonb_object_agg(lower(c), m) from (
    select x->>'concepto' as c, sum((x->>'neto')::int) as m from jsonb_array_elements(public.caja_noche(n.id)->'medios') x group by 1) s), '{}');
$$;
create function public.plan_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches; numeros boolean; hist int;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'planificar');
  numeros := privado.tiene_rol(n.local_id, 'admin', 'numeros'); -- las ventas reales siguen siendo de quien ve los números
  if numeros then select round(avg(g.b / g.p)) into hist from (select coalesce((r->>'barra')::numeric, 0) + (r->>'otra_caja')::numeric as b, (r->>'personas')::numeric as p
    from (select privado.plan_real(x) as r from public.noches x where x.local_id = n.local_id and x.id <> n.id and x.cerrada_en is not null order by x.abre desc limit 4) y) g where g.p > 0 and g.b > 0; end if;
  return jsonb_build_object('noche', jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'publicada', n.publicada, 'precio', n.precio_entrada, 'cerrada', n.cerrada_en is not null),
    'plan', (select to_jsonb(p) from public.planes p where p.noche_id = n.id),
    'tarjetas', (select coalesce(jsonb_agg(to_jsonb(t) order by t.orden, t.id), '[]') from public.plan_tarjetas t where t.noche_id = n.id),
    'horas', (select coalesce(jsonb_agg(to_jsonb(h) order by h.hora, h.id), '[]') from public.plan_horas h where h.noche_id = n.id),
    'papeles', (select coalesce(jsonb_agg(jsonb_build_object('nombre', p.nombre, 'estado', p.estado, 'vence', p.vence) order by p.vence nulls first, p.nombre), '[]') from public.papeles p where p.local_id = n.local_id and (p.estado <> 'listo' or p.vence < (n.cierra at time zone 'America/Santiago')::date)),
    'gasto_habitual', hist, 'real', case when numeros and n.abre <= now() then privado.plan_real(n) end);
end $$;

-- Lo pendiente de aquí a 7 días, para el resumen de jefatura.
create function public.avisos_plan(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'America/Santiago')::date;
begin
  perform privado.exigir_rol(p_local, 'admin');
  return jsonb_build_object(
    'papeles', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'estado', estado, 'vence', vence) order by vence nulls last, nombre), '[]') from public.papeles where local_id = p_local and (estado <> 'listo' or vence <= hoy + avisar_dias)),
    'eventos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.abre), '[]') from (select n.id, n.nombre, n.abre, count(*)::int as atrasadas from public.plan_tarjetas t join public.noches n on n.id = t.noche_id
      where t.local_id = p_local and t.estado < 2 and t.para < hoy and n.cerrada_en is null and n.cierra > now() group by n.id) x));
end $$;

revoke execute on function privado.fechar_archivo(), privado.ve_papeles(text), privado.plan_real(public.noches) from public, anon, authenticated;
grant execute on function privado.ve_papeles(text) to authenticated;
revoke execute on function public.crear_plan(uuid, text, jsonb, jsonb, jsonb), public.plan_noche(uuid), public.avisos_plan(uuid) from public, anon;
grant execute on function public.crear_plan(uuid, text, jsonb, jsonb, jsonb), public.plan_noche(uuid), public.avisos_plan(uuid) to authenticated;
