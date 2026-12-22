-- Desvelo · noche de prueba: personas sin la app, venta manual, resultados y caja.

-- ───────────── Personas que entran sin la app ─────────────
create table public.conteo_puerta (
  id bigint generated always as identity primary key,
  noche_id uuid not null references public.noches on delete cascade,
  delta int not null check (delta in (1, -1)), -- -1 corrige un toque de más
  por uuid references auth.users on delete set null,
  creado timestamptz not null default now()
);
create index on public.conteo_puerta (noche_id);
alter table public.conteo_puerta enable row level security; -- solo se toca con puerta_sin_app()

create function privado.sin_app(p_noche uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(delta), 0)::int from public.conteo_puerta where noche_id = p_noche;
$$;
create function privado.con_app(p_noche uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.entradas where noche_id = p_noche and estado = 'usada';
$$;

create function public.puerta_sin_app(p_local uuid, p_corregir boolean default false) returns int
language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  perform 1 from public.noches where id = n.id for update; -- serializa el aforo
  if p_corregir and privado.sin_app(n.id) < 1 then raise exception 'No hay personas sin la app para descontar.'; end if;
  if not p_corregir and privado.con_app(n.id) + privado.sin_app(n.id) >= (select aforo from public.locales where id = p_local) then
    raise exception 'El local llegó a su aforo máximo.';
  end if;
  insert into public.conteo_puerta (noche_id, delta, por) values (n.id, case when p_corregir then -1 else 1 end, auth.uid());
  return privado.sin_app(n.id);
end $$;

-- Igual que antes, pero el aforo suma a quienes entraron sin la app.
create or replace function public.puerta_confirmar(p_entrada uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas; n public.noches; l public.locales; dentro int; k int;
begin
  select * into e from public.entradas where id = p_entrada for update;
  select * into n from public.noches where id = e.noche_id for update; -- serializa el aforo
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no está abierta.'; end if;
  if e.estado <> 'vigente' then raise exception 'Esta entrada ya se usó.'; end if;
  if e.escaneada_en is null or e.escaneada_en < now() - interval '10 minutes' then raise exception 'Vuelve a escanear la entrada.'; end if;
  select * into l from public.locales where id = n.local_id;
  dentro := privado.con_app(n.id) + privado.sin_app(n.id);
  if dentro >= l.aforo then raise exception 'El local llegó a su aforo máximo.'; end if;
  update public.entradas set estado = 'usada', ingreso_en = now(), ingreso_por = auth.uid() where id = e.id;
  select ingreso into k from public.reglas_likes where local_id = n.local_id;
  insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad) values (n.id, e.user_id, 'ingreso', k);
  return jsonb_build_object('nombre', (select nombre from public.perfiles where user_id = e.user_id), 'likes', k, 'ingresados', dentro + 1);
end $$;

create or replace function public.puerta_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  return jsonb_build_object('noche', n.nombre, 'cierra', n.cierra,
    'aforo', (select aforo from public.locales where id = p_local),
    'ingresados', privado.con_app(n.id) + privado.sin_app(n.id), 'sin_app', privado.sin_app(n.id),
    'por_llegar', (select count(*) from public.entradas where noche_id = n.id and estado = 'vigente'),
    'con_espejo', (select count(*) from public.fotos where noche_id = n.id and tipo = 'espejo' and retirada_en is null));
end $$;

-- ───────────── Venta manual en barra ─────────────
alter table public.pedidos add column canal text not null default 'app' check (canal in ('app','manual'));
alter table public.pedidos add column clave_venta uuid unique; -- repetir el envío no cobra dos veces

create function public.barra_manual(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'barra', 'admin');
  return jsonb_build_object(
    'productos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre, 'categoria', p.categoria, 'precio', privado.precio_final(p)) order by p.categoria, p.nombre), '[]')
      from public.productos p where p.local_id = p_local and p.activo and not p.pausado),
    'ventas', (select coalesce(jsonb_agg(to_jsonb(v) order by v.creado desc), '[]') from (
      select p.id, p.codigo, p.total, p.creado, g.proveedor as medio,
        (select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad) order by i.id) from public.pedido_items i where i.pedido_id = p.id) as items
      from public.pedidos p join public.pagos g on g.pedido_id = p.id
      where p.noche_id = n.id and p.canal = 'manual' and p.estado = 'entregado' order by p.creado desc limit 5) v));
end $$;

-- Registra algo que la barra ya cobró y entregó. No bloquea por stock: anota lo que de verdad salió. No da likes.
create function public.venta_manual(p_local uuid, p_items jsonb, p_medio text, p_clave uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); p public.pedidos; pd public.productos; it record; v_total int := 0; cod int;
begin
  perform privado.exigir_rol(p_local, 'barra', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige cómo pagó.'; end if;
  if p_clave is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Agrega algo para vender.'; end if;
  update public.noches set ultimo_codigo = ultimo_codigo where id = n.id; -- una venta a la vez por noche
  select * into p from public.pedidos where clave_venta = p_clave and local_id = p_local;
  if p.id is not null then return jsonb_build_object('pedido_id', p.id, 'codigo', p.codigo, 'total', p.total); end if;

  update public.noches set ultimo_codigo = ultimo_codigo + 1 where id = n.id returning ultimo_codigo into cod;
  insert into public.pedidos (codigo, local_id, noche_id, estado, total, canal, clave_venta, pagado_en, entregado_en, entregado_por)
    values (cod, p_local, n.id, 'entregado', 0, 'manual', p_clave, now(), now(), auth.uid()) returning * into p;
  for it in select (x->>'producto_id')::uuid as producto_id, sum((x->>'cantidad')::int)::int as cantidad from jsonb_array_elements(p_items) x group by 1 loop
    if it.cantidad is null or it.cantidad not between 1 and 10 then raise exception 'Puedes vender entre 1 y 10 de cada producto.'; end if;
    select * into pd from public.productos where id = it.producto_id and local_id = p_local and activo and not pausado;
    if pd.id is null then raise exception 'Uno de los productos no está a la venta.'; end if;
    insert into public.pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio)
      values (p.id, pd.id, pd.nombre, pd.con_alcohol, it.cantidad, pd.precio, privado.precio_final(pd));
    v_total := v_total + it.cantidad * privado.precio_final(pd);
  end loop;
  update public.pedidos set total = v_total where id = p.id;
  insert into public.pagos (local_id, pedido_id, monto, proveedor, estado) values (p_local, p.id, v_total, p_medio, 'pagado');
  perform privado.mover_receta(p.id, -1);
  return jsonb_build_object('pedido_id', p.id, 'codigo', cod, 'total', v_total);
end $$;

create function privado.mover_receta(p_pedido uuid, p_signo int) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select rc.insumo_id, p.noche_id, sum(i.cantidad * rc.cantidad) as usa from public.pedido_items i join public.pedidos p on p.id = i.pedido_id
      join public.recetas rc on rc.producto_id = i.producto_id where i.pedido_id = p_pedido group by 1, 2 order by 1 loop
    update public.insumos set stock = stock + p_signo * r.usa where id = r.insumo_id;
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, pedido_id, por, nota)
      values (r.insumo_id, r.noche_id, 'venta', p_signo * r.usa, p_pedido, auth.uid(), case when p_signo > 0 then 'Venta manual anulada' end);
  end loop;
end $$;

-- Para errores al anotar. La barra tiene 10 minutos; administración, mientras la noche siga abierta.
create function public.anular_venta_manual(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado <> 'entregado' then raise exception 'Esta venta ya está anulada.'; end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerró.'; end if;
  if p.creado < now() - interval '10 minutes' and not privado.tiene_rol(p.local_id, 'admin') then raise exception 'Pasaron más de 10 minutos. Pide a administración que la anule.'; end if;
  update public.pedidos set estado = 'anulado', motivo = 'Venta manual anulada' where id = p.id;
  update public.pagos set estado = 'reembolsado' where pedido_id = p.id;
  perform privado.mover_receta(p.id, 1);
end $$;

-- ───────────── Resultados ─────────────
-- Lo que la barra vendió en otra caja. Sin esto, el gasto por persona queda por debajo del real.
alter table public.noches add column otra_caja int check (otra_caja >= 0);

create table public.noches_base ( -- noches parecidas, sin la app, para comparar
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 80),
  fecha date not null,
  asistentes int not null check (asistentes > 0),
  ventas_barra int not null check (ventas_barra >= 0),
  creado timestamptz not null default now()
);
create index on public.noches_base (local_id);
alter table public.noches_base enable row level security;
revoke all on public.noches_base, public.conteo_puerta from anon, authenticated;
grant select, insert, delete on public.noches_base to authenticated;
create policy admin on public.noches_base for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));
grant all on public.noches_base, public.conteo_puerta to service_role;

create function privado.metricas(n public.noches) returns jsonb
language sql stable security definer set search_path = '' as $$
  with b as (
    select coalesce(sum(g.monto) filter (where p.canal = 'app'), 0)::int as app, coalesce(sum(g.monto) filter (where p.canal = 'manual'), 0)::int as manual
    from public.pagos g join public.pedidos p on p.id = g.pedido_id where p.noche_id = n.id and g.estado = 'pagado')
  select jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cerrada', n.cerrada_en is not null or n.cierra <= now(),
    'con_app', privado.con_app(n.id), 'sin_app', privado.sin_app(n.id), 'ingresados', privado.con_app(n.id) + privado.sin_app(n.id),
    'con_match', (select count(distinct e.user_id) from public.entradas e join public.matches m on m.noche_id = n.id and e.user_id in (m.a, m.b) where e.noche_id = n.id and e.estado = 'usada'),
    'barra_app', b.app, 'barra_manual', b.manual, 'otra_caja', n.otra_caja, 'barra_total', b.app + b.manual + coalesce(n.otra_caja, 0),
    'entrega_min', (select round((avg(extract(epoch from entregado_en - pagado_en)) / 60)::numeric, 1) from public.pedidos where noche_id = n.id and canal = 'app' and estado = 'entregado'),
    -- De quienes entraron con la app, cuántos volvieron a este local en los 30 días siguientes. Se sabe del todo cuando pasan los 30 días.
    'volvieron', (select count(*) from public.entradas e where e.noche_id = n.id and e.estado = 'usada' and exists (
        select 1 from public.entradas e2 join public.noches n2 on n2.id = e2.noche_id where e2.user_id = e.user_id and e2.estado = 'usada'
          and n2.local_id = n.local_id and n2.abre > n.abre and n2.abre <= n.abre + interval '30 days')),
    'retorno_final', n.abre + interval '30 days' <= now())
  from b;
$$;

create function public.resultados(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return jsonb_build_object(
    'noches', (select coalesce(jsonb_agg(privado.metricas(n) order by n.abre desc), '[]') from (select * from public.noches where local_id = p_local and abre <= now() order by abre desc limit 12) n),
    'base', (select coalesce(jsonb_agg(to_jsonb(x) order by x.fecha desc), '[]') from public.noches_base x where x.local_id = p_local));
end $$;

create or replace function public.resumen_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  return privado.metricas(n) || jsonb_build_object(
    'aforo', (select aforo from public.locales where id = n.local_id),
    'ventas_barra', (select coalesce(sum(g.monto), 0) from public.pagos g join public.pedidos p on p.id = g.pedido_id where p.noche_id = n.id and g.estado = 'pagado'),
    'ventas_entradas', (select coalesce(sum(g.monto), 0) from public.pagos g join public.entradas e on e.id = g.entrada_id where e.noche_id = n.id and g.estado = 'pagado'),
    'pedidos', (select count(*) from public.pedidos where noche_id = n.id and estado = 'entregado'),
    'espera_min', (select round((avg(extract(epoch from listo_en - pagado_en)) / 60)::numeric, 1) from public.pedidos where noche_id = n.id and listo_en is not null),
    'matches', (select count(*) from public.matches where noche_id = n.id),
    'likes', (select count(*) from public.likes where noche_id = n.id),
    'con_espejo', (select count(*) from public.likes_movimientos where noche_id = n.id and tipo = 'espejo'),
    'denuncias', (select count(*) from public.denuncias where local_id = n.local_id and estado = 'abierta'),
    'ayudas', (select count(*) from public.ayudas where local_id = n.local_id and estado = 'abierta'),
    'fotos_pendientes', jsonb_array_length(public.moderacion(n.local_id)->'fotos'),
    'top', (select coalesce(jsonb_agg(t), '[]') from (select i.nombre, sum(i.cantidad)::int as unidades, sum(i.cantidad * i.precio)::int as venta
        from public.pedido_items i join public.pedidos p on p.id = i.pedido_id where p.noche_id = n.id and p.estado = 'entregado'
        group by i.nombre order by 2 desc, 1 limit 6) t));
end $$;

-- ───────────── Caja ─────────────
create function public.caja_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  return (with m as (
      select g.creado, case when g.entrada_id is not null then 'Entrada' else 'Barra' end as concepto, p.codigo, coalesce(p.canal, 'app') as canal, p.estado as pedido,
        (select string_agg(i.cantidad || ' ' || i.nombre, ', ' order by i.id) from public.pedido_items i where i.pedido_id = p.id) as detalle,
        coalesce(g.proveedor, 'sin dato') as medio, g.monto, g.estado, g.referencia, g.boleta_folio
      from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id
      where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = n.id or e.noche_id = n.id))
    select jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cerrada', n.cerrada_en is not null, 'otra_caja', n.otra_caja,
      'medios', (select coalesce(jsonb_agg(to_jsonb(x) order by x.medio, x.concepto), '[]') from (select medio, concepto, count(*)::int as cantidad, sum(monto)::int as cobrado,
          coalesce(sum(monto) filter (where estado = 'reembolsado'), 0)::int as reembolsado, coalesce(sum(monto) filter (where estado = 'por_reembolsar'), 0)::int as por_reembolsar,
          coalesce(sum(monto) filter (where estado = 'pagado'), 0)::int as neto from m group by 1, 2) x),
      'movimientos', (select coalesce(jsonb_agg(to_jsonb(m) order by m.creado), '[]') from m)));
end $$;

create function public.guardar_otra_caja(p_noche uuid, p_monto int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin');
  if p_monto < 0 then raise exception 'El monto no puede ser negativo.'; end if;
  update public.noches set otra_caja = p_monto where id = p_noche;
end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.sin_app(uuid), privado.con_app(uuid), privado.mover_receta(uuid, int), privado.metricas(public.noches) from authenticated;
revoke execute on function public.puerta_sin_app(uuid, boolean), public.barra_manual(uuid), public.venta_manual(uuid, jsonb, text, uuid), public.anular_venta_manual(uuid),
  public.resultados(uuid), public.caja_noche(uuid), public.guardar_otra_caja(uuid, int) from public, anon;
grant execute on function public.puerta_sin_app(uuid, boolean), public.barra_manual(uuid), public.venta_manual(uuid, jsonb, text, uuid), public.anular_venta_manual(uuid),
  public.resultados(uuid), public.caja_noche(uuid), public.guardar_otra_caja(uuid, int) to authenticated;
