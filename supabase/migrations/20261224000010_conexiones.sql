-- Desvelo · conexión con el sistema que el local ya usa (caja, ticketera, contabilidad). El local no tiene que desecharlo.
-- Su sistema consulta a Desvelo con una llave. Desvelo no entrega nombres, teléfonos ni nada de los perfiles.
alter table public.productos add column sku text check (length(trim(sku)) between 1 and 40); -- el código del producto en el otro sistema
create unique index on public.productos (local_id, sku);

create table public.llaves_api (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  hash text not null unique, -- la llave completa se muestra una vez y no se guarda
  final text not null,
  permisos text[] not null check (permisos <@ array['leer','carta','invitados'] and cardinality(permisos) > 0),
  activa boolean not null default true,
  usada_en timestamptz,
  creado timestamptz not null default now()
);
create index on public.llaves_api (local_id);
alter table public.llaves_api enable row level security;
revoke all on public.llaves_api from anon, authenticated;
grant all on public.llaves_api to service_role;
grant select (id, local_id, nombre, final, permisos, activa, usada_en, creado), update (nombre, activa) on public.llaves_api to authenticated;
create policy admin on public.llaves_api for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));

create function public.crear_llave(p_local uuid, p_nombre text, p_permisos text[]) returns text
language plpgsql security definer set search_path = '' as $$
declare k text := 'dvl_' || encode(extensions.gen_random_bytes(24), 'hex');
begin
  perform privado.exigir_rol(p_local, 'admin');
  if (select count(*) from public.llaves_api where local_id = p_local and activa) >= 10 then raise exception 'Ya hay 10 llaves activas. Anula una que no uses.'; end if;
  insert into public.llaves_api (local_id, nombre, hash, final, permisos) values (p_local, trim(p_nombre), encode(sha256(k::bytea), 'hex'), right(k, 4), p_permisos);
  return k;
end $$;

create function privado.ventas_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'fecha', g.creado, 'tipo', case when g.entrada_id is not null then 'entrada' else 'barra' end, 'pedido', p.codigo, 'canal', coalesce(p.canal, 'app'),
      'medio', coalesce(g.proveedor, 'sin dato'), 'monto', g.monto, 'estado', g.estado, 'boleta', g.boleta_folio,
      'productos', (select coalesce(jsonb_agg(jsonb_build_object('sku', d.sku, 'nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio) order by i.id), '[]') from public.pedido_items i left join public.productos d on d.id = i.producto_id where i.pedido_id = p.id)) order by g.creado, g.id), '[]')
  from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id
  where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = p_noche or e.noche_id = p_noche);
$$;
create function public.exportar_ventas(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin', 'numeros');
  return privado.ventas_noche(p_noche);
end $$;

-- Puerta única de la conexión. Solo la llama el servidor del portal, con el hash de la llave recibida.
create function public.api_local(p_hash text, p_accion text, p_datos jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.llaves_api; n public.noches; x jsonb; hechos int := 0; permiso text;
begin
  select * into k from public.llaves_api where hash = p_hash and activa;
  if k.id is null then raise exception 'Llave no válida o anulada.' using errcode = '28000'; end if;
  permiso := case p_accion when 'GET eventos' then 'leer' when 'GET ventas' then 'leer' when 'GET carta' then 'leer' when 'PUT carta' then 'carta' when 'POST invitados' then 'invitados' end;
  if permiso is null then raise exception 'Esa consulta no existe.' using errcode = '42883'; end if;
  if not permiso = any(k.permisos) then raise exception 'Esta llave no tiene permiso para eso.' using errcode = '42501'; end if;
  if k.usada_en is null or k.usada_en < now() - interval '1 minute' then update public.llaves_api set usada_en = now() where id = k.id; end if;

  if p_accion = 'GET eventos' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'abre', m.abre, 'cierra', m.cierra, 'cerrado', m.cerrada_en is not null, 'precio_entrada', m.precio_entrada,
        'entradas', (select count(*) from public.entradas e where e.noche_id = m.id and e.estado <> 'pendiente_pago'), 'ingresaron', (select count(*) from public.entradas e where e.noche_id = m.id and e.estado = 'usada')) order by m.abre desc), '[]')
      from (select * from public.noches where local_id = k.local_id order by abre desc limit 100) m);
  elsif p_accion = 'GET carta' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'sku', p.sku, 'nombre', p.nombre, 'descripcion', p.descripcion, 'categoria', p.categoria, 'precio', p.precio, 'con_alcohol', p.con_alcohol, 'disponible', p.activo and not p.pausado) order by p.categoria, p.nombre), '[]')
      from public.productos p where p.local_id = k.local_id);
  elsif p_accion = 'PUT carta' then
    if jsonb_typeof(p_datos->'productos') is distinct from 'array' or jsonb_array_length(p_datos->'productos') not between 1 and 500 then raise exception 'Envía entre 1 y 500 productos en "productos".'; end if;
    for x in select value from jsonb_array_elements(p_datos->'productos') loop
      if coalesce(trim(x->>'sku'), '') = '' then raise exception 'Cada producto necesita su "sku".'; end if;
      begin -- lo que no viene en el envío no cambia; las fotos y recetas quedan como están
        update public.productos set nombre = coalesce(x->>'nombre', nombre), descripcion = coalesce(x->>'descripcion', descripcion), categoria = coalesce(x->>'categoria', categoria),
          precio = coalesce((x->>'precio')::int, precio), con_alcohol = coalesce((x->>'con_alcohol')::boolean, con_alcohol), activo = coalesce((x->>'disponible')::boolean, activo)
          where local_id = k.local_id and sku = trim(x->>'sku');
        if not found then insert into public.productos (local_id, sku, nombre, descripcion, categoria, precio, con_alcohol, activo)
          values (k.local_id, trim(x->>'sku'), x->>'nombre', coalesce(x->>'descripcion', ''), x->>'categoria', (x->>'precio')::int, coalesce((x->>'con_alcohol')::boolean, x->>'categoria' in ('Tragos','Cervezas')), coalesce((x->>'disponible')::boolean, true)); end if;
      exception when check_violation or not_null_violation or data_exception then raise exception 'Revisa el producto con sku "%": nombre, categoría (Tragos, Cervezas, Sin alcohol o Comida) y precio entero mayor que cero.', left(x->>'sku', 40);
      end;
      hechos := hechos + 1;
    end loop;
    return jsonb_build_object('guardados', hechos);
  end if;

  begin select * into n from public.noches where id = (p_datos->>'evento')::uuid and local_id = k.local_id; exception when invalid_text_representation then null; end;
  if n.id is null then raise exception 'Indica un "evento" de este local. Los encuentras en /eventos.'; end if;
  if p_accion = 'GET ventas' then return privado.ventas_noche(n.id); end if;

  -- Entradas ya vendidas en otra ticketera: esas personas ingresan a la app con su teléfono y no vuelven a pagar.
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya terminó.'; end if;
  if jsonb_typeof(p_datos->'personas') is distinct from 'array' or jsonb_array_length(p_datos->'personas') not between 1 and 1000 then raise exception 'Envía entre 1 y 1000 personas en "personas".'; end if;
  for x in select value from jsonb_array_elements(p_datos->'personas') loop
    begin insert into public.invitados (noche_id, nombre, telefono) values (n.id, x->>'nombre', regexp_replace(coalesce(x->>'telefono', ''), '\D', '', 'g')); hechos := hechos + 1;
    exception when unique_violation then null; -- ya estaba: repetir el envío no duplica
      when check_violation or not_null_violation then raise exception 'Revisa a "%": falta el nombre o el teléfono con código de país, por ejemplo 56912345678.', left(coalesce(x->>'nombre', ''), 40);
    end;
  end loop;
  return jsonb_build_object('agregados', hechos);
end $$;

revoke execute on function privado.ventas_noche(uuid), public.crear_llave(uuid, text, text[]), public.exportar_ventas(uuid), public.api_local(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.crear_llave(uuid, text, text[]), public.exportar_ventas(uuid) to authenticated;
grant execute on function public.api_local(text, text, jsonb) to service_role;
