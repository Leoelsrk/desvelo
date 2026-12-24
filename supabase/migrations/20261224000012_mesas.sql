-- Desvelo · mesas: el local las define una vez, y se reservan por evento desde la app (con abono) o las anota el equipo.
-- El abono es un adelanto del consumo: queda en caja como "Mesa" y en el local se descuenta de la cuenta.

create table public.mesas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 30),
  sector text not null default 'Mesas' check (length(trim(sector)) between 1 and 30),
  capacidad int not null check (capacidad between 1 and 60),
  abono int not null default 0 check (abono between 0 and 5000000),
  minimo int not null default 0 check (minimo between 0 and 20000000), -- consumo mínimo, incluye el abono
  entradas int not null default 0, -- entradas incluidas para el grupo
  descripcion text not null default '' check (length(descripcion) <= 200),
  en_app boolean not null default true, -- si no, solo la asigna el equipo
  activa boolean not null default true,
  creado timestamptz not null default now(),
  check (entradas between 0 and capacidad), check (minimo = 0 or minimo >= abono)
);
create unique index mesas_nombre on public.mesas (local_id, lower(trim(nombre))) where activa;
alter table public.mesas enable row level security;
revoke all on public.mesas from anon, authenticated;
grant all on public.mesas to service_role;
grant select, insert (local_id, nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app), update (nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app, activa) on public.mesas to authenticated;
create policy equipo on public.mesas for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'mesas')) with check (privado.tiene_rol(local_id, 'admin', 'mesas'));

alter table public.equipo drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
  and permisos <@ array['recepcion','barra','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas'] and (rol <> 'totem' or permisos = '{}'));
-- Hasta cuántas horas antes se puede cancelar desde la app y recuperar el abono.
alter table public.locales add column mesas_cancela_h int not null default 24 check (mesas_cancela_h between 0 and 168);
grant update (mesas_cancela_h) on public.locales to authenticated;

create table public.reservas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  mesa_id uuid not null references public.mesas on delete cascade,
  user_id uuid references auth.users on delete set null, -- vacío: la anotó el equipo
  origen text not null check (origen in ('app','local')),
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  telefono text check (telefono ~ '^[0-9]{8,15}$'),
  personas int not null check (personas between 1 and 60),
  motivo text not null default 'Salida con amistades' check (motivo in ('Salida con amistades','Cumpleaños','Celebración','Empresa','Otro')),
  nota text not null default '' check (length(nota) <= 200),
  estado text not null check (estado in ('pendiente_pago','confirmada','llego','no_llego','cancelada')),
  -- Condiciones de cuando reservó: si la mesa cambia de precio, esta reserva no.
  abono int not null, minimo int not null, entradas int not null,
  devuelve_hasta timestamptz,
  codigo_id uuid references public.codigos on delete set null, -- entradas del grupo, para compartir
  vence timestamptz, -- mientras paga, la mesa queda apartada hasta aquí
  llego_en timestamptz,
  creado timestamptz not null default now()
);
create unique index reservas_mesa_ocupada on public.reservas (noche_id, mesa_id) where estado in ('pendiente_pago','confirmada','llego');
create unique index reservas_una_por_persona on public.reservas (noche_id, user_id) where estado in ('pendiente_pago','confirmada','llego');
create index on public.reservas (user_id);
create index on public.reservas (codigo_id);
create index on public.reservas (local_id);
alter table public.reservas enable row level security; -- tiene teléfonos: solo se toca con las funciones de abajo
revoke all on public.reservas from anon, authenticated;
grant all on public.reservas to service_role;
alter table public.pagos add column reserva_id uuid references public.reservas on delete set null;
create index on public.pagos (reserva_id);
alter table public.codigos add column de_mesa boolean not null default false; -- sin permiso de escritura: lo pone solo la reserva

-- ── Piezas internas ──
create function privado.soltar_vencidas(p_noche uuid) returns void
language sql security definer set search_path = '' as $$
  update public.reservas set estado = 'cancelada' where noche_id = p_noche and estado = 'pendiente_pago' and vence <= now();
$$;
create function privado.confirmar_reserva(p_reserva uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas; k uuid; letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; cod text;
begin
  select * into r from public.reservas where id = p_reserva for update;
  if r.entradas > 0 then
    loop
      b := extensions.gen_random_bytes(10); select string_agg(substr(letras, 1 + get_byte(b, i) % length(letras), 1), '') into cod from generate_series(0, 9) i;
      exit when not exists (select 1 from public.codigos where codigo = cod);
    end loop;
    insert into public.codigos (local_id, noche_id, codigo, nombre, tipo, cupo, de_mesa) values (r.local_id, r.noche_id, cod, 'Reserva de mesa', 'cortesia', least(r.entradas, r.personas), true) returning id into k;
    -- Quien reserva usa una de las entradas del grupo, salvo que ya tenga la suya.
    if r.user_id is not null and not exists (select 1 from public.entradas where noche_id = r.noche_id and user_id = r.user_id and estado <> 'pendiente_pago') then
      insert into public.codigo_usos (codigo_id, user_id) values (k, r.user_id);
    end if;
  end if;
  update public.reservas set estado = 'confirmada', vence = null, codigo_id = k where id = r.id;
end $$;
-- Al soltar la mesa, las entradas que regalaba y nadie ha usado dejan de servir.
create function privado.soltar_reserva(p_reserva uuid, p_devolver boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas;
begin
  update public.reservas set estado = 'cancelada' where id = p_reserva returning * into r;
  if r.codigo_id is not null then
    delete from public.entradas e using public.codigo_usos s where s.codigo_id = r.codigo_id and s.entrada_id = e.id and e.estado = 'vigente' and e.tipo = 'Cortesía';
    update public.codigos set activo = false where id = r.codigo_id;
  end if;
  if p_devolver then update public.pagos set estado = 'por_reembolsar' where reserva_id = r.id and estado = 'pagado' and monto > 0; end if;
end $$;
-- Reserva a la que pertenece una entrada: la de quien reservó o la de quien usó una entrada del grupo.
create function privado.reserva_de(p_noche uuid, p_user uuid) returns public.reservas
language sql stable security definer set search_path = '' as $$
  select r.* from public.reservas r where r.noche_id = p_noche and r.estado in ('confirmada','llego')
    and (r.user_id = p_user or exists (select 1 from public.codigo_usos s where s.codigo_id = r.codigo_id and s.user_id = p_user))
  order by r.user_id = p_user desc nulls last limit 1;
$$;

-- ── App ──
create function public.mesas_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('noche_id', n.id, 'noche', n.nombre, 'local', l.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen,
    'devuelve_hasta', n.abre - make_interval(hours => l.mesas_cancela_h),
    'mesas', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'sector', m.sector, 'capacidad', m.capacidad, 'abono', m.abono, 'minimo', m.minimo, 'entradas', m.entradas, 'descripcion', m.descripcion,
        'libre', not exists (select 1 from public.reservas r where r.noche_id = n.id and r.mesa_id = m.id and r.user_id is distinct from privado.yo() and (r.estado in ('confirmada','llego') or (r.estado = 'pendiente_pago' and r.vence > now()))))
        order by m.sector, length(m.nombre), m.nombre), '[]') from public.mesas m where m.local_id = l.id and m.activa and m.en_app))
  from public.noches n join public.locales l on l.id = n.local_id
  where n.id = p_noche and n.publicada and n.cerrada_en is null and n.cierra > now() and privado.yo() is not null;
$$;

create function public.reservar_mesa(p_noche uuid, p_mesa uuid, p_personas int, p_motivo text, p_nota text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; m public.mesas; r public.reservas; pago uuid;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada;
  if n.id is null then raise exception 'Esa noche ya no está disponible.'; end if;
  select * into m from public.mesas where id = p_mesa and local_id = n.local_id and activa and en_app for update; -- de a una persona por mesa
  if m.id is null then raise exception 'Esa mesa ya no está disponible.'; end if;
  if p_personas is null or p_personas < 1 or p_personas > m.capacidad then raise exception 'Esta mesa es para % personas como máximo.', m.capacidad; end if;
  perform privado.soltar_vencidas(n.id);
  if exists (select 1 from public.reservas where noche_id = n.id and user_id = u and estado in ('confirmada','llego')) then raise exception 'Ya tienes una mesa para esa noche.'; end if;
  update public.reservas set estado = 'cancelada' where noche_id = n.id and user_id = u and estado = 'pendiente_pago'; -- empezó con otra y cambió de idea
  if exists (select 1 from public.reservas where noche_id = n.id and mesa_id = m.id and estado in ('pendiente_pago','confirmada','llego')) then raise exception 'Alguien acaba de tomar esa mesa. Elige otra.'; end if;
  insert into public.reservas (local_id, noche_id, mesa_id, user_id, origen, nombre, telefono, personas, motivo, nota, estado, abono, minimo, entradas, devuelve_hasta, vence)
    select n.local_id, n.id, m.id, u, 'app', p.nombre, au.phone, p_personas, coalesce(p_motivo, 'Salida con amistades'), trim(coalesce(p_nota, '')), 'pendiente_pago', m.abono, m.minimo, m.entradas,
      n.abre - make_interval(hours => l.mesas_cancela_h), now() + interval '10 minutes'
    from public.perfiles p join auth.users au on au.id = p.user_id join public.locales l on l.id = n.local_id where p.user_id = u returning * into r;
  if m.abono = 0 then perform privado.confirmar_reserva(r.id); return jsonb_build_object('reserva_id', r.id); end if;
  insert into public.pagos (local_id, user_id, reserva_id, monto) values (n.local_id, u, r.id, m.abono) returning id into pago;
  return jsonb_build_object('reserva_id', r.id, 'pago_id', pago, 'monto', m.abono);
end $$;

-- Lo que la portada de la app necesita: mis mesas y en qué noches quedan.
create function public.mis_mesas() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reservas', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'noche_id', n.id, 'noche', n.nombre, 'local', l.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'mesa', m.nombre, 'sector', m.sector,
        'personas', r.personas, 'motivo', r.motivo, 'abono', r.abono, 'minimo', r.minimo, 'entradas', least(r.entradas, r.personas), 'estado', r.estado, 'devuelve_hasta', r.devuelve_hasta,
        'codigo', k.codigo, 'usadas', (select count(*) from public.codigo_usos s where s.codigo_id = k.id)) order by n.abre), '[]')
      from public.reservas r join public.noches n on n.id = r.noche_id join public.locales l on l.id = r.local_id join public.mesas m on m.id = r.mesa_id left join public.codigos k on k.id = r.codigo_id
      where r.user_id = privado.yo() and r.estado in ('confirmada','llego') and n.cerrada_en is null and n.cierra > now()),
    'noches', (select coalesce(jsonb_object_agg(n.id, x.libres), '{}') from public.noches n
      cross join lateral (select count(*) as libres from public.mesas m where m.local_id = n.local_id and m.activa and m.en_app
        and not exists (select 1 from public.reservas r where r.noche_id = n.id and r.mesa_id = m.id and (r.estado in ('confirmada','llego') or (r.estado = 'pendiente_pago' and r.vence > now())))) x
      where n.publicada and n.cerrada_en is null and n.cierra > now() and x.libres > 0));
$$;

create function public.cancelar_mi_reserva(p_reserva uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.reservas; dev boolean;
begin
  select * into r from public.reservas where id = p_reserva and user_id = privado.yo() for update;
  if r.id is null or r.estado not in ('pendiente_pago','confirmada') then raise exception 'Esa reserva ya no se puede cancelar.'; end if;
  dev := now() <= r.devuelve_hasta;
  perform privado.soltar_reserva(r.id, dev);
  return jsonb_build_object('devuelve', dev and exists (select 1 from public.pagos where reserva_id = r.id and estado = 'por_reembolsar'));
end $$;

-- ── Portal. Recepción ve quién viene y marca la llegada; los teléfonos y la plata son de quien lleva las mesas. ──
create function public.reservas_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l uuid := (select local_id from public.noches where id = p_noche); lleva boolean;
begin
  perform privado.exigir_rol(l, 'admin', 'mesas', 'recepcion'); lleva := privado.tiene_rol(l, 'admin', 'mesas');
  return (with r as (
      select r.mesa_id, r.estado, jsonb_build_object('id', r.id, 'mesa', m.nombre, 'sector', m.sector, 'nombre', r.nombre, 'personas', r.personas, 'motivo', r.motivo, 'nota', r.nota, 'estado', r.estado, 'origen', r.origen, 'llego_en', r.llego_en, 'vence', r.vence, 'creado', r.creado,
          'entradas', least(r.entradas, r.personas), 'entraron', (select count(*) from public.codigo_usos s join public.entradas e on e.id = s.entrada_id where s.codigo_id = r.codigo_id and e.estado = 'usada'))
        || case when lleva then jsonb_build_object('telefono', r.telefono, 'abono', r.abono, 'minimo', r.minimo, 'codigo', k.codigo, 'usadas', (select count(*) from public.codigo_usos s where s.codigo_id = r.codigo_id),
          'pagado', (select coalesce(sum(g.monto), 0) from public.pagos g where g.reserva_id = r.id and g.estado = 'pagado'), 'por_devolver', (select coalesce(sum(g.monto), 0) from public.pagos g where g.reserva_id = r.id and g.estado = 'por_reembolsar')) else '{}' end as j, r.creado
      from public.reservas r join public.mesas m on m.id = r.mesa_id left join public.codigos k on k.id = r.codigo_id
      where r.noche_id = p_noche and not (r.estado = 'pendiente_pago' and r.vence <= now()))
    select jsonb_build_object(
      'mesas', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'sector', m.sector, 'capacidad', m.capacidad, 'abono', m.abono, 'minimo', m.minimo, 'entradas', m.entradas, 'en_app', m.en_app, 'reserva', a.j) order by m.sector, length(m.nombre), m.nombre), '[]')
        from public.mesas m left join r a on a.mesa_id = m.id and a.estado in ('pendiente_pago','confirmada','llego') where m.local_id = l and (m.activa or a.mesa_id is not null)),
      'otras', (select coalesce(jsonb_agg(r.j order by r.creado desc), '[]') from r where r.estado = 'no_llego' or (r.estado = 'cancelada' and lleva and (coalesce((r.j->>'pagado')::int, 0) + coalesce((r.j->>'por_devolver')::int, 0) > 0 or r.j->>'origen' = 'local')))));
end $$;

create function privado.anotar_abono(r public.reservas, p_monto int, p_medio text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige cómo pagó.'; end if;
  if p_monto is null or p_monto not between 1 and 5000000 then raise exception 'Revisa el monto del abono.'; end if;
  insert into public.pagos (local_id, reserva_id, monto, proveedor, estado) values (r.local_id, r.id, p_monto, p_medio, 'pagado');
end $$;
create function public.reservar_en_local(p_noche uuid, p_mesa uuid, p_nombre text, p_telefono text, p_personas int, p_motivo text, p_nota text, p_abono int default 0, p_medio text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare n public.noches; m public.mesas; r public.reservas;
begin
  select * into n from public.noches where id = p_noche; perform privado.exigir_rol(n.local_id, 'admin', 'mesas');
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya terminó.'; end if;
  select * into m from public.mesas where id = p_mesa and local_id = n.local_id and activa for update;
  if m.id is null then raise exception 'Esa mesa ya no existe.'; end if;
  if p_personas is null or p_personas < 1 or p_personas > m.capacidad then raise exception 'Esta mesa es para % personas como máximo.', m.capacidad; end if;
  if coalesce(trim(p_nombre), '') = '' then raise exception 'Escribe a nombre de quién queda.'; end if;
  perform privado.soltar_vencidas(n.id);
  if exists (select 1 from public.reservas where noche_id = n.id and mesa_id = m.id and estado in ('pendiente_pago','confirmada','llego')) then raise exception 'Alguien acaba de tomar esa mesa. Elige otra.'; end if;
  insert into public.reservas (local_id, noche_id, mesa_id, origen, nombre, telefono, personas, motivo, nota, estado, abono, minimo, entradas)
    values (n.local_id, n.id, m.id, 'local', trim(p_nombre), nullif(regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g'), ''), p_personas, coalesce(p_motivo, 'Salida con amistades'), trim(coalesce(p_nota, '')), 'confirmada', m.abono, m.minimo, m.entradas) returning * into r;
  perform privado.confirmar_reserva(r.id);
  if coalesce(p_abono, 0) <> 0 then perform privado.anotar_abono(r, p_abono, p_medio); end if;
  return r.id;
end $$;
create function public.abonar_reserva(p_reserva uuid, p_monto int, p_medio text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas;
begin
  select * into r from public.reservas where id = p_reserva for update; perform privado.exigir_rol(r.local_id, 'admin', 'mesas');
  if r.estado not in ('confirmada','llego') then raise exception 'Esa reserva ya no está activa.'; end if;
  if exists (select 1 from public.pagos where reserva_id = r.id and estado = 'pagado') then raise exception 'Esa reserva ya tiene su abono.'; end if;
  perform privado.anotar_abono(r, p_monto, p_medio);
end $$;
create function public.marcar_reserva(p_reserva uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas; n public.noches;
begin
  select * into r from public.reservas where id = p_reserva for update;
  if p_estado = 'no_llego' then perform privado.exigir_rol(r.local_id, 'admin', 'mesas'); else perform privado.exigir_rol(r.local_id, 'admin', 'mesas', 'recepcion'); end if;
  select * into n from public.noches where id = r.noche_id;
  if n.abre > now() then raise exception 'La llegada se marca cuando el evento está abierto.'; end if;
  if not ((p_estado = 'llego' and r.estado in ('confirmada','llego')) or (p_estado = 'confirmada' and r.estado in ('llego','no_llego')) or (p_estado = 'no_llego' and r.estado = 'confirmada')) then raise exception 'La reserva cambió. Actualiza la pantalla.'; end if;
  begin update public.reservas set estado = p_estado, llego_en = case when p_estado = 'llego' then coalesce(llego_en, now()) end where id = r.id;
  exception when unique_violation then raise exception 'Esa mesa ya la tomó otra persona. Anota la reserva en otra mesa.'; end;
end $$;
create function public.cancelar_reserva(p_reserva uuid, p_devolver boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas;
begin
  select * into r from public.reservas where id = p_reserva for update; perform privado.exigir_rol(r.local_id, 'admin', 'mesas');
  if r.estado not in ('pendiente_pago','confirmada','no_llego') then raise exception 'Esa reserva ya no se puede cancelar.'; end if;
  perform privado.soltar_reserva(r.id, coalesce(p_devolver, true));
end $$;

-- ── Lo que ya existía y ahora también conoce las mesas ──
create or replace function privado.confirmar_pago(p_pago uuid, p_proveedor text, p_referencia text) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.pagos; pe public.pedidos; n public.noches; r public.reservas;
begin
  select * into g from public.pagos where id = p_pago for update;
  if g.id is null then raise exception 'Pago no encontrado.'; end if;
  if g.estado <> 'pendiente' then return; end if; -- la pasarela puede avisar dos veces
  update public.pagos set estado = 'pagado', proveedor = p_proveedor, referencia = p_referencia where id = g.id;
  if g.entrada_id is not null then
    update public.entradas set estado = 'vigente' where id = g.entrada_id and estado = 'pendiente_pago';
  elsif g.reserva_id is not null then
    select * into r from public.reservas where id = g.reserva_id for update;
    select * into n from public.noches where id = r.noche_id;
    if r.estado = 'pendiente_pago' and n.cerrada_en is null and n.cierra > now() then perform privado.confirmar_reserva(r.id);
    else update public.pagos set estado = 'por_reembolsar' where id = g.id; end if; -- pagó tarde y la mesa ya se soltó
  elsif g.pedido_id is not null then
    select * into pe from public.pedidos where id = g.pedido_id for update;
    select * into n from public.noches where id = pe.noche_id;
    if pe.estado = 'pendiente_pago' and privado.vigente(n) then
      update public.pedidos set estado = case when es_invitacion then 'invitacion' else 'pagado' end, pagado_en = now() where id = pe.id;
    else -- pagó cuando el pedido ya no se puede atender
      update public.pagos set estado = 'por_reembolsar' where id = g.id;
    end if;
  end if;
end $$;

create or replace function public.caja_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'numeros');
  return (with m as (
      select g.creado, case when g.entrada_id is not null then 'Entrada' when g.reserva_id is not null then 'Mesa' else 'Barra' end as concepto, p.codigo, case when rv.origen = 'local' then 'manual' else coalesce(p.canal, 'app') end as canal, p.estado as pedido,
        case when rv.id is not null then 'Abono, ' || (select nombre from public.mesas where id = rv.mesa_id) else (select string_agg(i.cantidad || ' ' || i.nombre, ', ' order by i.id) from public.pedido_items i where i.pedido_id = p.id) end as detalle,
        coalesce(g.proveedor, 'sin dato') as medio, g.monto, g.estado, g.referencia, g.boleta_folio
      from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas rv on rv.id = g.reserva_id
      where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = n.id or e.noche_id = n.id or rv.noche_id = n.id))
    select jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cerrada', n.cerrada_en is not null, 'otra_caja', n.otra_caja,
      'medios', (select coalesce(jsonb_agg(to_jsonb(x) order by x.medio, x.concepto), '[]') from (select medio, concepto, count(*)::int as cantidad, sum(monto)::int as cobrado,
          coalesce(sum(monto) filter (where estado = 'reembolsado'), 0)::int as reembolsado, coalesce(sum(monto) filter (where estado = 'por_reembolsar'), 0)::int as por_reembolsar,
          coalesce(sum(monto) filter (where estado = 'pagado'), 0)::int as neto from m group by 1, 2) x),
      'movimientos', (select coalesce(jsonb_agg(to_jsonb(m) order by m.creado), '[]') from m)));
end $$;
create or replace function privado.ventas_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'fecha', g.creado, 'tipo', case when g.entrada_id is not null then 'entrada' when g.reserva_id is not null then 'mesa' else 'barra' end, 'pedido', p.codigo, 'canal', case when rv.origen = 'local' then 'manual' else coalesce(p.canal, 'app') end,
      'medio', coalesce(g.proveedor, 'sin dato'), 'monto', g.monto, 'estado', g.estado, 'boleta', g.boleta_folio,
      'productos', (select coalesce(jsonb_agg(jsonb_build_object('sku', d.sku, 'nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio) order by i.id), '[]') from public.pedido_items i left join public.productos d on d.id = i.producto_id where i.pedido_id = p.id)) order by g.creado, g.id), '[]')
  from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas rv on rv.id = g.reserva_id
  where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = p_noche or e.noche_id = p_noche or rv.noche_id = p_noche);
$$;
create or replace function public.reembolsos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'monto', g.monto, 'estado', g.estado, 'proveedor', g.proveedor, 'referencia', g.referencia, 'codigo', p.codigo,
      'mesa', m.nombre, 'motivo', case when rv.id is not null then 'Reserva de mesa cancelada' else p.motivo end, 'nombre', coalesce(rv.nombre, pf.nombre), 'creado', g.creado) order by g.estado, g.creado desc), '[]')
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.perfiles pf on pf.user_id = g.user_id left join public.reservas rv on rv.id = g.reserva_id left join public.mesas m on m.id = rv.mesa_id
    where g.local_id = p_local and (g.estado = 'por_reembolsar' or (g.estado = 'reembolsado' and g.creado > now() - interval '30 days')));
end $$;

do $$ declare x record; d text; begin -- cambios de una línea en funciones que se conservan
  for x in select * from (values
    ('public.resumen_noche(uuid)'::regprocedure, '    ''pedidos'', (select', '    ''ventas_mesas'', (select coalesce(sum(g.monto), 0) from public.pagos g join public.reservas r on r.id = g.reserva_id where r.noche_id = n.id and g.estado = ''pagado''),
    ''mesas'', (select jsonb_build_object(''reservadas'', count(*), ''llegaron'', count(*) filter (where estado = ''llego''), ''personas'', coalesce(sum(personas), 0)) from public.reservas where noche_id = n.id and estado in (''confirmada'',''llego'')),
    ''pedidos'', (select'),
    ('public.codigos_local(uuid)', 'where c.local_id = p_local and (', 'where c.local_id = p_local and not c.de_mesa and ('),
    ('public.ver_codigo(text)', '''estado'', case', '''mesa'', (select m.nombre from public.reservas r join public.mesas m on m.id = r.mesa_id where r.codigo_id = c.id), ''estado'', case'),
    -- Los teléfonos y notas de una reserva no se guardan más de 30 días.
    ('public.tarea_cerrar_vencidas()', '  delete from privado.espejo_sesiones', '  update public.reservas r set telefono = null, nota = '''' from public.noches x where x.id = r.noche_id and x.cierra < now() - interval ''30 days'' and (r.telefono is not null or r.nota <> '''');
  delete from privado.espejo_sesiones'),
    ('public.eliminar_cuenta()', '  delete from auth.users', '  perform privado.soltar_reserva(r.id, now() <= r.devuelve_hasta) from public.reservas r join public.noches n on n.id = r.noche_id where r.user_id = u and r.estado in (''pendiente_pago'',''confirmada'') and n.cerrada_en is null and n.cierra > now();
  update public.reservas set nombre = ''Cuenta eliminada'', telefono = null, nota = '''' where user_id = u;
  delete from auth.users')) v(f, de, a) loop
    d := pg_get_functiondef(x.f); if position(x.de in d) = 0 then raise exception 'No se pudo ajustar %', x.f; end if;
    execute replace(d, x.de, x.a);
  end loop; end $$;

-- Puerta: al escanear se ve la mesa, y la primera persona del grupo que entra marca su llegada.
alter function public.puerta_escanear(text) rename to puerta_escanear_base; alter function public.puerta_escanear_base(text) set schema privado;
alter function public.puerta_confirmar(uuid) rename to puerta_confirmar_base; alter function public.puerta_confirmar_base(uuid) set schema privado;
create function privado.mesa_de_entrada(p_entrada uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', m.nombre, 'sector', m.sector, 'reserva', r.nombre, 'personas', r.personas, 'motivo', r.motivo)
  from public.entradas e cross join lateral privado.reserva_de(e.noche_id, e.user_id) r join public.mesas m on m.id = r.mesa_id where e.id = p_entrada;
$$;
create function public.puerta_escanear(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d jsonb := privado.puerta_escanear_base(p_qr);
begin return d || jsonb_build_object('mesa', privado.mesa_de_entrada((d->>'entrada_id')::uuid)); end $$;
create function public.puerta_confirmar(p_entrada uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d jsonb := privado.puerta_confirmar_base(p_entrada);
begin
  update public.reservas r set estado = 'llego', llego_en = now() from public.entradas e where e.id = p_entrada and r.id = (privado.reserva_de(e.noche_id, e.user_id)).id and r.estado = 'confirmada';
  return d || jsonb_build_object('mesa', privado.mesa_de_entrada(p_entrada));
end $$;
alter function public.puerta_estado(uuid) rename to puerta_estado_base; alter function public.puerta_estado_base(uuid) set schema privado;
create function public.puerta_estado(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select privado.puerta_estado_base(p_local) || jsonb_build_object('noche_id', (privado.noche_vigente(p_local)).id);
$$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.soltar_vencidas(uuid), privado.confirmar_reserva(uuid), privado.soltar_reserva(uuid, boolean), privado.reserva_de(uuid, uuid), privado.anotar_abono(public.reservas, int, text), privado.mesa_de_entrada(uuid),
  privado.puerta_escanear_base(text), privado.puerta_confirmar_base(uuid), privado.puerta_estado_base(uuid) from authenticated;
revoke execute on function public.mesas_noche(uuid), public.reservar_mesa(uuid, uuid, int, text, text), public.mis_mesas(), public.cancelar_mi_reserva(uuid), public.reservas_noche(uuid),
  public.reservar_en_local(uuid, uuid, text, text, int, text, text, int, text), public.abonar_reserva(uuid, int, text), public.marcar_reserva(uuid, text), public.cancelar_reserva(uuid, boolean),
  public.puerta_escanear(text), public.puerta_confirmar(uuid), public.puerta_estado(uuid) from public, anon;
grant execute on function public.mesas_noche(uuid), public.reservar_mesa(uuid, uuid, int, text, text), public.mis_mesas(), public.cancelar_mi_reserva(uuid), public.reservas_noche(uuid),
  public.reservar_en_local(uuid, uuid, text, text, int, text, text, int, text), public.abonar_reserva(uuid, int, text), public.marcar_reserva(uuid, text), public.cancelar_reserva(uuid, boolean),
  public.puerta_escanear(text), public.puerta_confirmar(uuid), public.puerta_estado(uuid) to authenticated;
