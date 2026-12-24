-- Desvelo · mantenedor del local: fotos de la carta, eventos con afiche, cortesías, códigos de descuento y enlaces medibles.

-- ── Permisos por persona. El rol da lo básico y administración suma lo que esa persona necesite. ──
-- Los de puesto (recepcion, barra, seguridad) abren esa pantalla; los demás abren un mantenedor. Ser administración solo se da por rol.
alter table public.equipo add column permisos text[] not null default '{}',
  drop constraint equipo_rol_check, add constraint equipo_rol_check check (rol in ('admin','recepcion','barra','seguridad','totem','oficina')),
  add constraint equipo_permisos_check check (array_position(permisos, null) is null
    and permisos <@ array['recepcion','barra','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros'] and (rol <> 'totem' or permisos = '{}'));
grant update (permisos) on public.equipo to authenticated;
create or replace function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e
    where e.local_id = p_local and e.user_id = auth.uid() and e.activo and (e.rol = any(p_roles) or e.permisos && p_roles));
$$;
do $$ declare f regprocedure; p text; d text; begin -- las mismas funciones de antes, que ahora también aceptan el permiso
  for f, p in values ('public.mover_insumo(uuid,text,numeric,text)'::regprocedure, 'inventario'), ('public.resultados(uuid)', 'numeros'), ('public.caja_noche(uuid)', 'numeros'), ('public.guardar_otra_caja(uuid,integer)', 'numeros') loop
    d := replace(pg_get_functiondef(f), ', ''admin'');', ', ''admin'', ''' || p || ''');');
    if position(', ''admin'', ''' || p in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
    execute d;
  end loop; end $$;
alter policy equipo_ve on public.locales using (privado.tiene_rol(id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem', 'oficina'));
alter policy equipo_ve on public.noches using (privado.tiene_rol(local_id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem', 'oficina'));
alter policy admin_crea on public.noches with check (privado.tiene_rol(local_id, 'admin', 'eventos'));
alter policy admin_edita on public.noches using (privado.tiene_rol(local_id, 'admin', 'eventos') and cerrada_en is null);
alter policy equipo_ve on public.productos using (privado.tiene_rol(local_id, 'admin', 'barra', 'carta', 'promos'));
alter policy admin on public.productos using (privado.tiene_rol(local_id, 'admin', 'carta')) with check (privado.tiene_rol(local_id, 'admin', 'carta'));
alter policy equipo_ve on public.insumos using (privado.tiene_rol(local_id, 'admin', 'barra', 'carta', 'inventario'));
alter policy admin on public.insumos using (privado.tiene_rol(local_id, 'admin', 'inventario')) with check (privado.tiene_rol(local_id, 'admin', 'inventario'));
alter policy admin on public.recetas using (exists (select 1 from public.productos p where p.id = producto_id and privado.tiene_rol(p.local_id, 'admin', 'carta')))
  with check (exists (select 1 from public.productos p join public.insumos i on i.local_id = p.local_id where p.id = producto_id and i.id = insumo_id and privado.tiene_rol(p.local_id, 'admin', 'carta')));
alter policy admin on public.promociones using (privado.tiene_rol(local_id, 'admin', 'promos'))
  with check (privado.tiene_rol(local_id, 'admin', 'promos') and (producto_id is null or exists (select 1 from public.productos p where p.id = producto_id and p.local_id = promociones.local_id)));
alter policy admin on public.invitados using (exists (select 1 from public.noches n where n.id = noche_id and privado.tiene_rol(n.local_id, 'admin', 'cortesias')))
  with check (exists (select 1 from public.noches n where n.id = noche_id and privado.tiene_rol(n.local_id, 'admin', 'cortesias')));

-- ── Imágenes públicas del local (carta y afiches). Nunca fotos de personas: esas siguen en el bucket privado. ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('publico', 'publico', true, 3145728, array['image/jpeg']) on conflict (id) do nothing;
create function privado.administra_carpeta(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and e.activo and e.local_id::text = split_part(p_ruta, '/', 1)
    and (e.rol = 'admin' or split_part(p_ruta, '/', 2) in ('carta', 'eventos') and split_part(p_ruta, '/', 2) = any(e.permisos)));
$$;
revoke execute on function privado.administra_carpeta(text) from public, anon;
grant execute on function privado.administra_carpeta(text) to authenticated;
create policy "publico: ver lo propio" on storage.objects for select to authenticated using (bucket_id = 'publico' and privado.administra_carpeta(name));
create policy "publico: subir" on storage.objects for insert to authenticated with check (bucket_id = 'publico' and privado.administra_carpeta(name));
create policy "publico: borrar" on storage.objects for delete to authenticated using (bucket_id = 'publico' and privado.administra_carpeta(name));

alter table public.productos add column imagen text check (length(imagen) <= 200 and imagen like local_id::text || '/%');
alter table public.noches add column imagen text check (length(imagen) <= 200 and imagen like local_id::text || '/%'),
  add column descripcion text not null default '' check (length(descripcion) <= 600),
  add column publicada boolean not null default true; -- sin publicar no se ve en la app ni entrega entradas
grant insert (imagen, descripcion, publicada), update (imagen, descripcion, publicada) on public.noches to authenticated;
alter table public.locales add column instagram text check (instagram ~ '^[a-z0-9._]{1,30}$');
grant update (instagram) on public.locales to authenticated;
-- Minutos sin uso tras los que el portal cierra la sesión y vuelve a pedir huella, rostro o clave.
alter table public.locales add column bloqueo_min int not null default 10 check (bloqueo_min between 1 and 240);
grant update (bloqueo_min) on public.locales to authenticated;
alter table public.entradas drop constraint entradas_tipo_check, add constraint entradas_tipo_check check (tipo in ('General','Lista','Cortesía'));

-- ── Códigos: se comparten como QR o enlace <app>/c/<código> ──
create table public.codigos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid references public.noches on delete cascade, -- vacío: cualquier noche
  codigo text not null unique check (codigo ~ '^[A-Z0-9]{4,20}$'),
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  tipo text not null check (tipo in ('cortesia','descuento','enlace')), -- 'enlace' no rebaja nada: mide quién trajo a quién
  aplica text not null default 'entrada' check (aplica in ('entrada','barra','barra_sin_alcohol')),
  descuento_pct int not null default 0,
  cupo int not null check (cupo between 1 and 5000), -- personas distintas
  vence timestamptz,
  activo boolean not null default true,
  creado timestamptz not null default now(),
  check (case when tipo = 'descuento' then descuento_pct between 1 and 99 else descuento_pct = 0 and aplica = 'entrada' end),
  check (noche_id is not null or (tipo <> 'cortesia' and aplica = 'entrada'))
);
create index on public.codigos (local_id);
create index on public.codigos (noche_id);
create table public.codigo_usos (
  id bigint generated always as identity primary key,
  codigo_id uuid not null references public.codigos on delete cascade,
  user_id uuid references auth.users on delete set null,
  entrada_id uuid references public.entradas on delete set null, -- la entrada que se obtuvo con el código
  creado timestamptz not null default now(),
  unique (codigo_id, user_id)
);
create index on public.codigo_usos (user_id);
create index on public.codigo_usos (entrada_id);
alter table public.codigos enable row level security;
alter table public.codigo_usos enable row level security;
revoke all on public.codigos, public.codigo_usos from anon, authenticated;
grant all on public.codigos, public.codigo_usos to service_role;
-- Lo que ya se repartió no cambia de valor: se pausa y se crea otro.
grant select, insert (local_id, noche_id, codigo, nombre, tipo, aplica, descuento_pct, cupo, vence), update (nombre, cupo, vence, activo) on public.codigos to authenticated;
create policy admin on public.codigos for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'cortesias') or (tipo = 'enlace' and privado.tiene_rol(local_id, 'instagram')))
  with check ((privado.tiene_rol(local_id, 'admin', 'cortesias') or (tipo = 'enlace' and privado.tiene_rol(local_id, 'instagram'))) and (noche_id is null or exists (select 1 from public.noches n where n.id = noche_id and n.local_id = codigos.local_id)));

create function privado.codigo_vale(c public.codigos) returns boolean
language sql stable security definer set search_path = '' as $$
  select c.activo and (c.vence is null or c.vence > now())
    and (c.noche_id is null or exists (select 1 from public.noches n where n.id = c.noche_id and n.cerrada_en is null and n.cierra > now()));
$$;

-- Se ve sin sesión, igual que el QR del local. No entrega nada por sí sola.
create function public.ver_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', c.codigo, 'tipo', c.tipo, 'aplica', c.aplica, 'descuento_pct', c.descuento_pct,
    'estado', case when not privado.codigo_vale(c) then 'vencido' when (select count(*) from public.codigo_usos s where s.codigo_id = c.id) >= c.cupo then 'agotado' else 'ok' end,
    'local', jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion),
    'noche', (select jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'descripcion', n.descripcion) from public.noches n where n.id = c.noche_id))
  from public.codigos c join public.locales l on l.id = c.local_id where c.codigo = upper(trim(p_codigo));
$$;

create function public.canjear_codigo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); c public.codigos;
begin
  if u is null or not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into c from public.codigos where codigo = upper(trim(p_codigo)) for update; -- de a uno, para no pasar el cupo
  if c.id is null then raise exception 'Ese código no existe. Revisa que esté bien escrito.'; end if;
  if exists (select 1 from public.codigo_usos where codigo_id = c.id and user_id = u) then return public.ver_codigo(c.codigo); end if;
  if not privado.codigo_vale(c) then raise exception 'Ese código ya venció.'; end if;
  if (select count(*) from public.codigo_usos where codigo_id = c.id) >= c.cupo then raise exception 'Ese código ya se usó todas las veces disponibles.'; end if;
  if c.aplica = 'entrada' and c.noche_id is not null and exists (select 1 from public.entradas where noche_id = c.noche_id and user_id = u and estado <> 'pendiente_pago') then
    if c.tipo = 'enlace' then return public.ver_codigo(c.codigo); end if;
    raise exception 'Ya tienes tu entrada para esa noche.';
  end if;
  insert into public.codigo_usos (codigo_id, user_id) values (c.id, u);
  return public.ver_codigo(c.codigo);
end $$;

-- El mejor beneficio de una persona para una noche. Cada código sirve para una sola entrada.
create function privado.beneficio_entrada(p_user uuid, n public.noches) returns public.codigos
language sql stable security definer set search_path = '' as $$
  select c.* from public.codigo_usos s join public.codigos c on c.id = s.codigo_id left join public.entradas e on e.id = s.entrada_id
  where s.user_id = p_user and c.local_id = n.local_id and c.aplica = 'entrada' and c.tipo <> 'enlace' and (c.noche_id is null or c.noche_id = n.id)
    and (s.entrada_id is null or e.noche_id = n.id) and privado.codigo_vale(c)
  order by c.tipo = 'cortesia' desc, c.descuento_pct desc limit 1;
$$;
create function privado.precio_con(c public.codigos, p_precio int) returns int
language sql immutable set search_path = '' as $$
  select case when c.tipo = 'cortesia' then 0 when c.tipo = 'descuento' then round(p_precio * (100 - c.descuento_pct) / 100.0)::int else p_precio end;
$$;

create or replace function public.obtener_entrada(p_noche uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; e public.entradas; lista boolean; precio int; pago uuid; c public.codigos; t text;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada;
  if n.id is null then raise exception 'Esa noche ya no está disponible.'; end if;
  lista := exists (select 1 from public.invitados i join auth.users au on au.phone = i.telefono where i.noche_id = n.id and au.id = u);
  if not lista then c := privado.beneficio_entrada(u, n); end if;
  precio := case when lista then 0 else privado.precio_con(c, n.precio_entrada) end;
  t := case when lista then 'Lista' when c.tipo = 'cortesia' then 'Cortesía' else 'General' end;
  insert into public.entradas (noche_id, user_id, tipo, estado)
    values (n.id, u, t, case when precio = 0 then 'vigente' else 'pendiente_pago' end) on conflict (noche_id, user_id) do nothing;
  select * into e from public.entradas where noche_id = n.id and user_id = u for update;
  -- Queda anotado qué código la trajo: el que rebajó el precio y los enlaces de difusión.
  update public.codigo_usos s set entrada_id = e.id from public.codigos k
    where k.id = s.codigo_id and s.user_id = u and s.entrada_id is null and k.local_id = n.local_id and k.aplica = 'entrada'
      and (k.id = c.id or (k.tipo = 'enlace' and (k.noche_id is null or k.noche_id = n.id))) and e.estado <> 'usada';
  if e.estado <> 'pendiente_pago' then return jsonb_build_object('entrada_id', e.id); end if;
  if precio = 0 then -- recibió una cortesía después de intentar pagar
    update public.entradas set estado = 'vigente', tipo = t where id = e.id;
    return jsonb_build_object('entrada_id', e.id);
  end if;
  select id into pago from public.pagos where entrada_id = e.id and estado = 'pendiente' for update;
  if pago is null then
    insert into public.pagos (local_id, user_id, entrada_id, monto) values (n.local_id, u, e.id, precio) returning id into pago;
  else update public.pagos set monto = precio where id = pago; end if; -- el precio pudo cambiar desde el intento anterior
  return jsonb_build_object('entrada_id', e.id, 'pago_id', pago, 'monto', precio);
end $$;

create or replace function public.noches_disponibles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', n.id, 'nombre', n.nombre, 'local', l.nombre, 'local_codigo', l.codigo, 'direccion', l.direccion, 'instagram', l.instagram,
      'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'descripcion', n.descripcion, 'precio_lista', n.precio_entrada,
      'precio', case when inv.id is not null then 0 else privado.precio_con(b, n.precio_entrada) end,
      'en_lista', inv.id is not null, 'cortesia', inv.id is null and coalesce((b).tipo = 'cortesia', false),
      'descuento_pct', case when inv.id is null then coalesce((b).descuento_pct, 0) else 0 end) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  cross join lateral (select privado.beneficio_entrada(au.id, n) as b) x
  where n.cerrada_en is null and n.cierra > now() and n.publicada
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago');
$$;

create or replace function public.local_por_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion, 'instagram', l.instagram,
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'precio', n.precio_entrada, 'imagen', n.imagen, 'descripcion', n.descripcion) order by n.abre), '[]')
      from (select * from public.noches where local_id = l.id and cerrada_en is null and cierra > now() and publicada order by abre limit 6) n))
  from public.locales l where l.codigo = lower(trim(p_codigo));
$$;

alter function public.mi_noche() rename to mi_noche_base;
alter function public.mi_noche_base() set schema privado;
revoke execute on function privado.mi_noche_base() from public, anon, authenticated;
create function public.mi_noche() returns jsonb
language sql stable security definer set search_path = '' as $$
  select b || jsonb_build_object('imagen', n.imagen, 'descripcion', n.descripcion)
  from (select privado.mi_noche_base() as b) x left join public.noches n on n.id = (b->>'noche_id')::uuid;
$$;

-- Descuento de barra por código: vale toda esa noche para quien lo canjeó. No se suma a las promociones, gana el mayor.
create function privado.codigo_barra(p_local uuid, p_alcohol boolean) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(max(c.descuento_pct), 0) from public.codigo_usos s join public.codigos c on c.id = s.codigo_id join public.noches n on n.id = c.noche_id
  where s.user_id = auth.uid() and c.local_id = p_local and privado.codigo_vale(c) and n.abre <= now()
    and (c.aplica = 'barra' or (c.aplica = 'barra_sin_alcohol' and not p_alcohol));
$$;
create or replace function privado.descuento(pd public.productos) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(privado.codigo_barra(pd.local_id, pd.con_alcohol), (select coalesce(max(pr.descuento_pct), 0) from public.promociones pr
    where pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta and pr.descuento_pct > 0 and privado.promo_aplica(pr, pd)));
$$;
alter function public.carta(uuid) rename to carta_base;
alter function public.carta_base(uuid) set schema privado;
revoke execute on function privado.carta_base(uuid) from public, anon, authenticated;
create function public.carta(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select b || jsonb_build_object('imagenes', (select coalesce(jsonb_object_agg(p.id, p.imagen), '{}') from public.productos p where p.local_id = p_local and p.activo and p.imagen is not null),
    'codigo_pct', privado.codigo_barra(p_local, true), 'codigo_pct_sin_alcohol', privado.codigo_barra(p_local, false))
  from (select privado.carta_base(p_local) as b) x where b is not null;
$$;

-- Cuánta gente trajo cada código. Cuenta a quienes entraron de verdad, no solo a quienes lo abrieron.
create function public.codigos_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'cortesias', 'instagram');
  return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('noche', n.nombre, 'abre', n.abre, 'vale', privado.codigo_vale(c), 'usos', x.usos, 'entradas', x.entradas, 'entraron', x.entraron, 'venta', x.venta) order by c.creado desc, c.codigo), '[]')
    from public.codigos c left join public.noches n on n.id = c.noche_id
    cross join lateral (select count(*) as usos, count(*) filter (where e.estado in ('vigente','usada')) as entradas, count(*) filter (where e.estado = 'usada') as entraron,
        coalesce(sum((select sum(g.monto) from public.pagos g where g.entrada_id = e.id and g.estado = 'pagado')), 0) as venta
      from public.codigo_usos s left join public.entradas e on e.id = s.entrada_id where s.codigo_id = c.id) x
    where c.local_id = p_local and (c.tipo = 'enlace' or privado.tiene_rol(p_local, 'admin', 'cortesias')));
end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function public.ver_codigo(text), public.canjear_codigo(text), public.codigos_local(uuid), public.mi_noche(), public.carta(uuid) from public, anon;
grant execute on function public.ver_codigo(text) to anon;
grant execute on function public.ver_codigo(text), public.canjear_codigo(text), public.codigos_local(uuid), public.mi_noche(), public.carta(uuid) to authenticated;
revoke execute on function privado.codigo_vale(public.codigos), privado.beneficio_entrada(uuid, public.noches), privado.precio_con(public.codigos, int), privado.codigo_barra(uuid, boolean) from authenticated;
