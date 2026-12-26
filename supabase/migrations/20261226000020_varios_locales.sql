-- 20. Varios locales en una misma cuenta, y eventos especiales en otro lugar.
-- Un evento especial es un lugar propio: tiene su puerta, barra, equipo y caja, así que puede correr la misma noche que el local. Nada se mezcla.

alter table public.locales
  add column tipo text not null default 'local' check (tipo in ('local', 'evento')),
  add column archivado boolean not null default false,
  add column grupo uuid not null default gen_random_uuid(); -- los lugares de una misma empresa. Comparten las preguntas del asistente
create index on public.locales (grupo);

-- Crea otro lugar a partir de uno que ya administro. Quien lo crea queda como administración.
create function public.crear_local(p_desde uuid, p_datos jsonb, p_copiar text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare b public.locales; nuevo uuid;
begin
  perform privado.exigir_rol(p_desde, 'admin');
  select * into b from public.locales where id = p_desde for update; -- en fila: un doble toque no crea dos veces
  if exists (select 1 from public.locales where grupo = b.grupo and not archivado and lower(trim(nombre)) = lower(trim(p_datos->>'nombre'))) then raise exception 'Ya tienes un lugar con ese nombre.'; end if;
  if (select count(*) from public.locales where grupo = b.grupo and not archivado) >= 60 then raise exception 'Llegaste a 60 lugares activos. Archiva los que ya no uses.'; end if;
  insert into public.locales (nombre, tipo, direccion, contacto, aforo, instagram, zona_horaria, bloqueo_min, mesas_cancela_h, pista_sin_grabar, match_con_espejo, medios_pago, grupo, ia_tope)
    values (trim(p_datos->>'nombre'), coalesce(p_datos->>'tipo', 'local'), nullif(trim(p_datos->>'direccion'), ''), coalesce(nullif(trim(p_datos->>'contacto'), ''), b.contacto), coalesce((p_datos->>'aforo')::int, b.aforo), b.instagram, b.zona_horaria, b.bloqueo_min, b.mesas_cancela_h, b.pista_sin_grabar, b.match_con_espejo, b.medios_pago, b.grupo, b.ia_tope) returning id into nuevo;
  insert into public.reglas_likes (local_id, ingreso, espejo, pedido, tope) select nuevo, ingreso, espejo, pedido, tope from public.reglas_likes where local_id = b.id;
  insert into public.reglas_likes (local_id) values (nuevo) on conflict do nothing;
  insert into public.estaciones (local_id, nombre) values (nuevo, 'Barra 1');
  insert into public.zonas (local_id, nombre) select nuevo, unnest(array['Entrada', 'Barra', 'Pista']);
  insert into public.equipo (local_id, user_id, nombre, rol) select nuevo, user_id, nombre, 'admin' from public.equipo where local_id = b.id and user_id = auth.uid();
  if 'equipo' = any(p_copiar) then
    insert into public.equipo (local_id, user_id, nombre, rol, permisos) select nuevo, user_id, nombre, rol, permisos from public.equipo where local_id = b.id and activo and rol <> 'totem' on conflict do nothing;
  end if;
  if 'mesas' = any(p_copiar) then
    insert into public.mesas (local_id, nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app) select nuevo, nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app from public.mesas where local_id = b.id and activa;
  end if;
  if 'carta' = any(p_copiar) then -- con recetas, y el inventario en cero: cada lugar cuenta lo suyo
    with i as materialized (select id as viejo, gen_random_uuid() as id, nombre, unidad, minimo from public.insumos where local_id = b.id),
      p as materialized (select id as viejo, gen_random_uuid() as id, nombre, descripcion, categoria, precio, con_alcohol, imagen, sku from public.productos where local_id = b.id and activo),
      a as (insert into public.insumos (id, local_id, nombre, unidad, stock, minimo) select id, nuevo, nombre, unidad, 0, minimo from i),
      c as (insert into public.productos (id, local_id, nombre, descripcion, categoria, precio, con_alcohol, imagen, sku) select id, nuevo, nombre, descripcion, categoria, precio, con_alcohol, imagen, sku from p)
    insert into public.recetas (producto_id, insumo_id, cantidad) select p.id, i.id, r.cantidad from public.recetas r join p on p.viejo = r.producto_id join i on i.viejo = r.insumo_id;
  end if;
  return nuevo;
end $$;

create function public.archivar_local(p_local uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  if p_si and exists (select 1 from public.noches where local_id = p_local and cerrada_en is null and cierra > now()) then raise exception 'Todavía tiene un evento abierto o por venir. Ciérralo o cámbialo de fecha antes de archivar.'; end if;
  update public.locales set archivado = p_si where id = p_local;
end $$;

-- Un vistazo a todos los lugares que administro.
create function public.mis_locales() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'tipo', l.tipo, 'direccion', l.direccion, 'archivado', l.archivado, 'aforo', l.aforo,
    'ahora', case when h.id is not null then jsonb_build_object('id', h.id, 'nombre', h.nombre, 'cierra', h.cierra, 'adentro', privado.con_app(h.id) + privado.sin_app(h.id),
      'entradas', v.entradas, 'barra', v.barra + coalesce(h.otra_caja, 0), 'mesas', v.mesas, 'ayudas', (select count(*) from public.ayudas a where a.local_id = l.id and privado.ayuda_activa(a.estado))) end,
    'proximo', case when s.id is not null then jsonb_build_object('id', s.id, 'nombre', s.nombre, 'abre', s.abre, 'publicada', s.publicada,
      'vendidas', (select count(*) from public.entradas e where e.noche_id = s.id and e.estado in ('vigente', 'usada')) + (select count(*) from public.boletos b where b.noche_id = s.id and not b.anulado and b.entrada_id is null),
      'atrasadas', (select count(*) from public.plan_tarjetas t where t.noche_id = s.id and t.estado < 2 and t.para < (now() at time zone 'America/Santiago')::date)) end,
    'ventas', m.van + m.otra, 'antes', m.antes + m.otra_antes,
    'papeles', (select count(*) from public.papeles x where x.local_id = l.id and (x.estado <> 'listo' or x.vence <= (now() at time zone 'America/Santiago')::date + x.avisar_dias)),
    'insumos', (select count(*) from public.insumos i where i.local_id = l.id and i.stock < i.minimo),
    'personas', (select count(*) from public.equipo q where q.local_id = l.id and q.activo and q.rol <> 'totem')) order by l.archivado, l.tipo = 'evento', l.creado, l.nombre), '[]')
  from public.equipo yo join public.locales l on l.id = yo.local_id
  left join lateral (select * from privado.noche_vigente(l.id) x where x.id is not null) h on true
  left join lateral (select * from public.noches n where n.local_id = l.id and n.cerrada_en is null and n.abre > now() order by n.abre limit 1) s on true
  left join lateral (select coalesce(sum(g.monto) filter (where p.id is not null), 0)::int as barra, coalesce(sum(g.monto) filter (where rv.id is not null), 0)::int as mesas, coalesce(sum(g.monto) filter (where p.id is null and rv.id is null), 0)::int as entradas
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas rv on rv.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id
    where h.id is not null and g.local_id = l.id and g.estado = 'pagado' and h.id in (p.noche_id, e.noche_id, rv.noche_id, ve.noche_id)) v on true
  cross join lateral (select coalesce(sum(g.monto) filter (where g.creado > now() - interval '30 days'), 0)::bigint as van, coalesce(sum(g.monto) filter (where g.creado <= now() - interval '30 days'), 0)::bigint as antes,
      (select coalesce(sum(n.otra_caja), 0) from public.noches n where n.local_id = l.id and n.abre > now() - interval '30 days' and n.abre <= now()) as otra,
      (select coalesce(sum(n.otra_caja), 0) from public.noches n where n.local_id = l.id and n.abre > now() - interval '60 days' and n.abre <= now() - interval '30 days') as otra_antes
    from public.pagos g where g.local_id = l.id and g.estado = 'pagado' and g.creado > now() - interval '60 days') m
  where yo.user_id = auth.uid() and yo.activo and yo.rol = 'admin';
$$;

-- Suma a otro lugar a alguien que ya trabaja en uno de los míos. Entra con la misma clave o huella.
create function public.sumar_al_local(p_equipo uuid, p_local uuid, p_rol text, p_permisos text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.equipo; r uuid;
begin
  select * into e from public.equipo where id = p_equipo and activo and rol <> 'totem';
  perform privado.exigir_rol(e.local_id, 'admin'); perform privado.exigir_rol(p_local, 'admin');
  if exists (select 1 from public.equipo where local_id = p_local and user_id = e.user_id) then raise exception 'Esa persona ya está en este lugar.'; end if;
  insert into public.equipo (local_id, user_id, nombre, rol, permisos) values (p_local, e.user_id, e.nombre, p_rol, p_permisos) returning id into r;
  return r;
end $$;

-- Lleva insumos de un lugar a otro: baja aquí y sube allá, con el detalle en los dos inventarios.
create function public.traspasar_insumo(p_insumo uuid, p_local uuid, p_cantidad numeric) returns numeric
language plpgsql security definer set search_path = '' as $$
declare i public.insumos; d uuid; de text; a text;
begin
  select * into i from public.insumos where id = p_insumo;
  perform privado.exigir_rol(i.local_id, 'admin', 'inventario'); perform privado.exigir_rol(p_local, 'admin', 'inventario');
  if p_local = i.local_id then raise exception 'Elige otro lugar.'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'Escribe cuánto llevas.'; end if;
  perform 1 from public.locales where id in (i.local_id, p_local) order by id for update;
  select nombre into de from public.locales where id = i.local_id; select nombre into a from public.locales where id = p_local;
  select id into d from public.insumos where local_id = p_local and lower(trim(nombre)) = lower(trim(i.nombre)) and unidad = i.unidad limit 1;
  if d is null then insert into public.insumos (local_id, nombre, unidad, stock, minimo) values (p_local, i.nombre, i.unidad, 0, 0) returning id into d; end if;
  insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por) values (i.id, (privado.noche_vigente(i.local_id)).id, 'traspaso', -p_cantidad, 'A ' || a, auth.uid()), (d, (privado.noche_vigente(p_local)).id, 'traspaso', p_cantidad, 'Desde ' || de, auth.uid());
  update public.insumos set stock = stock + p_cantidad where id = d; update public.insumos set stock = stock - p_cantidad where id = i.id returning stock into i.stock;
  return i.stock;
end $$;
alter table public.inventario_movimientos drop constraint inventario_movimientos_motivo_check, add constraint inventario_movimientos_motivo_check check (motivo in ('venta','compra','merma','ajuste','traspaso'));

-- Las preguntas del asistente se cuentan por empresa: abrir otro lugar no suma cupo.
do $$ declare d text; f constant regprocedure := 'public.ia_abrir(uuid)'; de text; a text; begin
  for de, a in values
    ('select ia_tope into tope from public.locales where id = n.local_id for update;', 'perform 1 from public.locales where grupo = (select grupo from public.locales where id = n.local_id) order by id for update;
  select max(ia_tope) into tope from public.locales where grupo = (select grupo from public.locales where id = n.local_id);'),
    ('from public.ia_usos where local_id = n.local_id and creado', 'from public.ia_usos where local_id in (select id from public.locales where grupo = (select grupo from public.locales where id = n.local_id)) and creado')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if; execute replace(d, de, a);
  end loop;
end $$;

revoke execute on function public.crear_local(uuid, jsonb, text[]), public.archivar_local(uuid, boolean), public.mis_locales(), public.sumar_al_local(uuid, uuid, text, text[]), public.traspasar_insumo(uuid, uuid, numeric) from public, anon;
grant execute on function public.crear_local(uuid, jsonb, text[]), public.archivar_local(uuid, boolean), public.mis_locales(), public.sumar_al_local(uuid, uuid, text, text[]), public.traspasar_insumo(uuid, uuid, numeric) to authenticated;
