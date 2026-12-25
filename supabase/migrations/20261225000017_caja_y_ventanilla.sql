-- Desvelo · caja y ventanilla: lo que se vende y se cobra en el local también queda registrado,
-- venga de la app, de la ventanilla o del sistema que el local ya usa.
alter table public.equipo drop constraint equipo_rol_check, add constraint equipo_rol_check check (rol in ('admin','recepcion','barra','caja','seguridad','totem','oficina')),
  drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
    and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas'] and (rol <> 'totem' or permisos = '{}'));
alter policy equipo_ve on public.locales using (privado.tiene_rol(id, 'admin', 'recepcion', 'barra', 'caja', 'seguridad', 'totem', 'oficina'));
alter policy equipo_ve on public.noches using (privado.tiene_rol(local_id, 'admin', 'recepcion', 'barra', 'caja', 'seguridad', 'totem', 'oficina'));
alter table public.llaves_api drop constraint llaves_api_permisos_check, add constraint llaves_api_permisos_check check (permisos <@ array['leer','carta','invitados','cobros'] and cardinality(permisos) > 0);

-- Con qué se puede pagar. El local quita lo que no tenga contratado.
alter table public.locales add column medios_pago text[] not null default '{apple_pay,google_pay,webpay,onepay,caja}'
  check (array_position(medios_pago, null) is null and medios_pago <@ array['apple_pay','google_pay','webpay','onepay','caja'] and cardinality(medios_pago) > 0);
grant update (medios_pago) on public.locales to authenticated;
create function public.medios_de_pago(p_local uuid) returns text[]
language sql stable security definer set search_path = '' as $$ select medios_pago from public.locales where id = p_local; $$;
drop function public.pagar_simulado(uuid);
create function public.pagar_simulado(p_pago uuid, p_medio text default 'simulado') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select valor from privado.config where clave = 'pagos_simulados') is distinct from 'si' then raise exception 'El pago aún no está habilitado en este local.'; end if;
  if p_medio is null or p_medio not in ('simulado','apple_pay','google_pay','webpay','onepay') then raise exception 'Elige cómo pagar.'; end if;
  if not exists (select 1 from public.pagos where id = p_pago and user_id = privado.yo()) then raise exception 'Pago no encontrado.'; end if;
  perform privado.confirmar_pago(p_pago, p_medio, 'demo-' || p_pago);
end $$;

-- ───────────── Entradas de papel: ventanilla y otras ticketeras ─────────────
create table public.ventas_entrada (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  origen text not null check (origen in ('ventanilla','externo')),
  tipo text not null default 'General' check (length(trim(tipo)) between 1 and 40),
  cantidad int not null check (cantidad between 1 and 50),
  precio int not null check (precio between 0 and 10000000),
  clave uuid unique, -- repetir el envío no vende dos veces
  por uuid references auth.users on delete set null,
  anulada_en timestamptz,
  creado timestamptz not null default now()
);
create index on public.ventas_entrada (noche_id, creado);
create index on public.ventas_entrada (local_id);
create table public.boletos (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid not null references public.ventas_entrada on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  codigo text not null unique,  -- al azar: es el que permite pasar la entrada a la app
  externo text check (length(externo) between 1 and 80), -- el que imprime el otro sistema: solo sirve en la puerta
  usado_en timestamptz,
  usado_por uuid references auth.users on delete set null,
  anulado boolean not null default false,
  entrada_id uuid unique references public.entradas on delete set null,
  unique (noche_id, externo)
);
create index on public.boletos (venta_id);
alter table public.ventas_entrada enable row level security; alter table public.boletos enable row level security; -- solo se tocan con las funciones de abajo
revoke all on public.ventas_entrada, public.boletos from anon, authenticated;
grant all on public.ventas_entrada, public.boletos to service_role;
alter table public.pagos add column venta_entrada_id uuid references public.ventas_entrada on delete set null, add column cobrado_por uuid references auth.users on delete set null;
create index on public.pagos (venta_entrada_id);

create function privado.codigo_boleto() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare t text; b bytea; abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  loop
    b := extensions.gen_random_bytes(10); t := '';
    for i in 0..9 loop t := t || substr(abc, 1 + get_byte(b, i) % 31, 1); end loop;
    exit when not exists (select 1 from public.boletos where codigo = t) and not exists (select 1 from public.codigos where codigo = t);
  end loop;
  return t;
end $$;

-- Quien entró con boleto de papel cuenta como persona sin la app, hasta que lo pasa a su teléfono.
create or replace function privado.sin_app(p_noche uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select coalesce(sum(delta), 0) from public.conteo_puerta where noche_id = p_noche)::int
    + (select count(*) from public.boletos b left join public.entradas e on e.id = b.entrada_id where b.noche_id = p_noche and b.usado_en is not null and not b.anulado and e.estado is distinct from 'usada')::int;
$$;

create function privado.vender_entradas(n public.noches, p_origen text, p_cantidad int, p_precio int, p_tipo text, p_medio text, p_ref text, p_clave uuid) returns public.ventas_entrada
language plpgsql security definer set search_path = '' as $$
declare v public.ventas_entrada;
begin
  insert into public.ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio, clave, por) values (n.local_id, n.id, p_origen, coalesce(nullif(trim(p_tipo), ''), 'General'), p_cantidad, p_precio, p_clave, auth.uid()) returning * into v;
  if p_cantidad * p_precio > 0 then insert into public.pagos (local_id, venta_entrada_id, monto, proveedor, referencia, estado, cobrado_por) values (n.local_id, v.id, p_cantidad * p_precio, p_medio, p_ref, 'pagado', auth.uid()); end if;
  return v;
end $$;
create function privado.anular_entradas(p_venta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.boletos b join public.entradas e on e.id = b.entrada_id where b.venta_id = p_venta and e.estado = 'usada') then raise exception 'Alguien ya entró con una de estas entradas en la app. No se puede anular.'; end if;
  delete from public.entradas e using public.boletos b where b.venta_id = p_venta and e.id = b.entrada_id;
  update public.boletos set anulado = true where venta_id = p_venta;
  update public.ventas_entrada set anulada_en = now() where id = p_venta;
  update public.pagos set estado = 'reembolsado' where venta_entrada_id = p_venta;
end $$;

create function public.ventanilla_vender(p_local uuid, p_noche uuid, p_cantidad int, p_precio int, p_medio text, p_clave uuid, p_entran boolean default false, p_tipo text default 'General') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches; v public.ventas_entrada;
begin
  perform privado.exigir_rol(p_local, 'caja', 'admin');
  select * into n from public.noches where id = p_noche and local_id = p_local for update;
  if n.id is null or n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya terminó.'; end if;
  if p_cantidad is null or p_cantidad not between 1 and 50 then raise exception 'Vende entre 1 y 50 entradas a la vez.'; end if;
  if p_precio is null or p_precio not between 0 and 10000000 then raise exception 'Revisa el precio.'; end if;
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige cómo pagó.'; end if;
  if p_entran and not privado.vigente(n) then raise exception 'La noche todavía no abre. Entrega las entradas con su código.'; end if;
  select * into v from public.ventas_entrada where clave = p_clave and local_id = p_local;
  if v.id is null then
    v := privado.vender_entradas(n, 'ventanilla', p_cantidad, p_precio, p_tipo, p_medio, null, p_clave);
    insert into public.boletos (venta_id, noche_id, codigo, usado_en, usado_por) select v.id, n.id, privado.codigo_boleto(), case when p_entran then now() end, case when p_entran then auth.uid() end from generate_series(1, p_cantidad);
  end if;
  return jsonb_build_object('venta_id', v.id, 'total', v.cantidad * v.precio, 'codigos', (select jsonb_agg(codigo order by codigo) from public.boletos where venta_id = v.id), 'ingresados', privado.con_app(n.id) + privado.sin_app(n.id));
end $$;
create function public.ventanilla_anular(p_venta uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.ventas_entrada;
begin
  select * into v from public.ventas_entrada where id = p_venta and origen = 'ventanilla' for update;
  perform privado.exigir_rol(v.local_id, 'caja', 'admin');
  if v.anulada_en is not null then raise exception 'Esta venta ya está anulada.'; end if;
  if v.creado < now() - interval '10 minutes' and not privado.tiene_rol(v.local_id, 'admin') then raise exception 'Pasaron más de 10 minutos. Pide a administración que la anule.'; end if;
  perform privado.anular_entradas(v.id);
end $$;
create function public.ventanilla_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'caja', 'admin');
  return jsonb_build_object('aforo', (select aforo from public.locales where id = p_local),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'precio', n.precio_entrada, 'abierta', privado.vigente(n),
        'ingresados', case when privado.vigente(n) then privado.con_app(n.id) + privado.sin_app(n.id) end,
        'ventanilla', (select count(*) from public.boletos b join public.ventas_entrada v on v.id = b.venta_id where b.noche_id = n.id and v.origen = 'ventanilla' and not b.anulado),
        'externas', (select count(*) from public.boletos b join public.ventas_entrada v on v.id = b.venta_id where b.noche_id = n.id and v.origen = 'externo' and not b.anulado)) order by n.abre), '[]')
      from public.noches n where n.local_id = p_local and n.cerrada_en is null and n.cierra > now()),
    'ventas', (select coalesce(jsonb_agg(to_jsonb(x) order by x.creado desc), '[]') from (select v.id, v.tipo, v.cantidad, v.cantidad * v.precio as total, v.creado, n.nombre as noche, (select proveedor from public.pagos g where g.venta_entrada_id = v.id) as medio,
        (select jsonb_agg(b.codigo order by b.codigo) from public.boletos b where b.venta_id = v.id) as codigos
      from public.ventas_entrada v join public.noches n on n.id = v.noche_id where v.local_id = p_local and v.origen = 'ventanilla' and v.anulada_en is null and n.cierra > now() order by v.creado desc limit 6) x));
end $$;

-- En la puerta: el código de la ventanilla o el que imprimió el otro sistema.
create function public.puerta_boleto(p_local uuid, p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); b public.boletos; t text := trim(coalesce(p_codigo, '')); otra text;
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  select x.* into b from public.boletos x where x.noche_id = n.id and (x.codigo = upper(t) or x.externo = t) limit 1;
  if b.id is null then
    select m.nombre into otra from public.boletos x join public.noches m on m.id = x.noche_id where m.local_id = p_local and (x.codigo = upper(t) or x.externo = t) limit 1;
    if otra is not null then raise exception 'La entrada es para otra noche: %.', otra; end if;
    raise exception 'Este código no es una entrada de este local.';
  end if;
  if b.anulado then raise exception 'Esta entrada está anulada.'; end if;
  if b.usado_en is not null then raise exception 'Esta entrada ya se usó a las %.', to_char(b.usado_en at time zone 'America/Santiago', 'HH24:MI'); end if;
  return (select jsonb_build_object('boleto_id', b.id, 'tipo', v.tipo, 'origen', v.origen, 'nombre', f.nombre,
      'nacido_hasta', ((now() at time zone l.zona_horaria)::date - interval '18 years')::date)
    from public.ventas_entrada v join public.locales l on l.id = v.local_id left join public.entradas e on e.id = b.entrada_id left join public.perfiles f on f.user_id = e.user_id where v.id = b.venta_id);
end $$;
create function public.puerta_boleto_entra(p_boleto uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare b public.boletos; n public.noches;
begin
  select * into b from public.boletos where id = p_boleto for update; select * into n from public.noches where id = b.noche_id;
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no está abierta.'; end if;
  if b.anulado then raise exception 'Esta entrada está anulada.'; end if;
  if b.usado_en is not null then raise exception 'Esta entrada ya se usó.'; end if;
  update public.boletos set usado_en = now(), usado_por = auth.uid() where id = b.id;
  return privado.con_app(n.id) + privado.sin_app(n.id);
end $$;

-- En la app: el código del boleto se convierte en la entrada de esa persona, sin volver a pagar.
alter function public.ver_codigo(text) rename to ver_codigo_base; alter function public.ver_codigo_base(text) set schema privado;
create function public.ver_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(privado.ver_codigo_base(p_codigo), (select jsonb_build_object('codigo', b.codigo, 'tipo', 'boleto', 'aplica', 'entrada', 'descuento_pct', 0, 'mesa', null,
    'estado', case when b.anulado or n.cerrada_en is not null or n.cierra <= now() then 'vencido' when b.entrada_id is not null and (select e.user_id from public.entradas e where e.id = b.entrada_id) is distinct from auth.uid() then 'agotado' else 'ok' end,
    'local', jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion),
    'noche', jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'descripcion', n.descripcion))
    from public.boletos b join public.noches n on n.id = b.noche_id join public.locales l on l.id = n.local_id where b.codigo = upper(trim(p_codigo))));
$$;
alter function public.canjear_codigo(text) rename to canjear_codigo_base; alter function public.canjear_codigo_base(text) set schema privado;
create function public.canjear_codigo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); b public.boletos; n public.noches; e public.entradas;
begin
  select * into b from public.boletos where codigo = upper(trim(p_codigo)) for update;
  if b.id is null then return privado.canjear_codigo_base(p_codigo); end if;
  if u is null or not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = b.noche_id;
  if b.anulado or n.cerrada_en is not null or n.cierra <= now() then raise exception 'Esa entrada ya no es válida.'; end if;
  if b.entrada_id is not null then
    if (select user_id from public.entradas where id = b.entrada_id) = u then return public.ver_codigo(b.codigo); end if;
    raise exception 'Otra persona ya pasó esa entrada a su teléfono.';
  end if;
  select * into e from public.entradas where noche_id = n.id and user_id = u;
  if e.estado in ('vigente','usada') then raise exception 'Ya tienes tu entrada para esa noche.'; end if;
  if e.id is not null then update public.entradas set estado = 'vigente' where id = e.id returning * into e; -- había dejado un pago a medias
  else insert into public.entradas (noche_id, user_id, estado) values (n.id, u, 'vigente') returning * into e; end if;
  update public.boletos set entrada_id = e.id where id = b.id;
  return public.ver_codigo(b.codigo);
end $$;

-- ───────────── Pedidos de la app que se pagan en la caja ─────────────
alter table public.pedidos add column en_caja boolean not null default false;
alter table public.pedidos drop constraint pedidos_canal_check, add constraint pedidos_canal_check check (canal in ('app','manual','otro_sistema'));
create index on public.pedidos (local_id) where en_caja and estado = 'pendiente_pago';

create function public.pagar_en_caja(p_pago uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); p public.pedidos;
begin
  select x.* into p from public.pagos g join public.pedidos x on x.id = g.pedido_id where g.id = p_pago and g.user_id = u and g.estado = 'pendiente' for update of x;
  if p.id is null or p.estado <> 'pendiente_pago' then raise exception 'Pago no encontrado.'; end if;
  if not 'caja' = any(public.medios_de_pago(p.local_id)) then raise exception 'Este local no recibe el pago en la caja. Elige otra forma.'; end if;
  if (select count(*) from public.pedidos where comprador = u and noche_id = p.noche_id and en_caja and estado = 'pendiente_pago') >= 3 then raise exception 'Ya tienes 3 pedidos por pagar en la caja. Paga o cancela uno primero.'; end if;
  if p.es_invitacion and exists (select 1 from public.pedidos where match_id = p.match_id and comprador = u and en_caja and estado = 'pendiente_pago') then raise exception 'Ya tienes una invitación por pagar para esa persona.'; end if;
  update public.pedidos set en_caja = true where id = p.id;
  return p.codigo;
end $$;
create function public.cancelar_en_caja(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.pedidos set estado = 'anulado', motivo = 'Lo cancelaste antes de pagar' where id = p_pedido and comprador = privado.yo() and en_caja and estado = 'pendiente_pago';
  if not found then raise exception 'Ese pedido ya no se puede cancelar.'; end if;
end $$;

create function privado.cobrar(p_pedido uuid, p_medio text, p_ref text, p_boleta text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos; n public.noches; g uuid; it record;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  if p.estado <> 'pendiente_pago' then raise exception 'El pedido #% ya no está por cobrar.', p.codigo; end if;
  select * into n from public.noches where id = p.noche_id;
  if not privado.vigente(n) then raise exception 'La noche ya cerró.'; end if;
  for it in select i.nombre, i.cantidad, i.con_alcohol, i.producto_id from public.pedido_items i where i.pedido_id = p.id loop
    if privado.unidades(it.producto_id) < it.cantidad then raise exception 'No cobres: ya no queda suficiente %.', it.nombre; end if;
    if it.con_alcohol and exists (select 1 from public.entradas where noche_id = p.noche_id and user_id = p.comprador and alcohol_bloqueado) then raise exception 'No cobres: la barra pausó la venta de alcohol para esta persona.'; end if;
  end loop;
  if p.es_invitacion and (not privado.match_abierto(p.match_id, p.comprador) or exists (select 1 from public.pedidos where match_id = p.match_id and comprador = p.comprador and estado = 'invitacion')) then raise exception 'No cobres: esa invitación ya no se puede enviar.'; end if;
  select id into g from public.pagos where pedido_id = p.id and estado = 'pendiente';
  update public.pagos set cobrado_por = auth.uid(), boleta_folio = coalesce(nullif(trim(p_boleta), ''), boleta_folio), creado = now() where id = g;
  perform privado.confirmar_pago(g, p_medio, p_ref);
  return jsonb_build_object('codigo', p.codigo, 'total', p.total, 'es_invitacion', p.es_invitacion, 'cliente', (select nombre from public.perfiles where user_id = p.comprador));
end $$;
create function public.cobrar_pedido(p_pedido uuid, p_medio text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.pedidos where id = p_pedido and en_caja), 'caja', 'barra', 'admin');
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige cómo pagó.'; end if;
  return privado.cobrar(p_pedido, p_medio, null, null);
end $$;
create function public.descartar_por_cobrar(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.pedidos where id = p_pedido and en_caja), 'caja', 'barra', 'admin');
  update public.pedidos set estado = 'anulado', motivo = 'No se pagó en la caja' where id = p_pedido and estado = 'pendiente_pago';
  if not found then raise exception 'Ese pedido ya no está por cobrar.'; end if;
end $$;
create function privado.por_cobrar(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'codigo', p.codigo, 'total', p.total, 'creado', p.creado, 'cliente', f.nombre, 'es_invitacion', p.es_invitacion,
      'items', (select jsonb_agg(jsonb_build_object('sku', d.sku, 'nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio) order by i.id) from public.pedido_items i left join public.productos d on d.id = i.producto_id where i.pedido_id = p.id)) order by p.creado), '[]')
  from public.pedidos p left join public.perfiles f on f.user_id = p.comprador where p.noche_id = p_noche and p.en_caja and p.estado = 'pendiente_pago';
$$;
create function public.pedidos_por_cobrar(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'caja', 'barra', 'admin');
  return jsonb_build_object('noche', (privado.noche_vigente(p_local)).nombre, 'pedidos', privado.por_cobrar((privado.noche_vigente(p_local)).id));
end $$;

-- Quien paga en la caja sin usar la app se lleva un número y retira en la barra.
create function public.barra_entregar_vale(p_pedido uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado <> 'listo' then raise exception 'El pedido #% no está listo para retirar.', p.codigo; end if;
  update public.pedidos set estado = 'entregado', entregado_en = now(), entregado_por = auth.uid() where id = p.id;
  perform privado.mover_receta(p.id, -1);
  return p.codigo;
end $$;

-- ───────────── Lo que registra el sistema del local ─────────────
create function privado.api_caja(n public.noches, p_accion text, p_datos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x jsonb; it jsonb; v public.ventas_entrada; b public.boletos; p public.pedidos; pd public.productos; hechos int := 0; otros int := 0; sal jsonb := '[]'; k uuid; cod int; tot int; med text; lista text := case p_accion when 'POST entradas' then 'entradas' when 'POST ventas' then 'ventas' else 'pagos' end;
begin
  if p_accion = 'GET pedidos' then return (select coalesce(jsonb_agg(jsonb_build_object('pedido', pc->'codigo', 'total', pc->'total', 'creado', pc->'creado', 'productos', pc->'items') order by pc->>'creado'), '[]') from jsonb_array_elements(privado.por_cobrar(n.id)) pc); end if;
  if p_accion = 'GET entradas' then
    return (select coalesce(jsonb_agg(jsonb_build_object('codigo', bo.externo, 'codigo_desvelo', bo.codigo, 'origen', ve.origen, 'tipo', ve.tipo, 'precio', ve.precio, 'estado', case when bo.anulado then 'anulada' when bo.usado_en is not null then 'usada' else 'vigente' end, 'ingreso', bo.usado_en) order by ve.creado, bo.codigo), '[]')
      from public.boletos bo join public.ventas_entrada ve on ve.id = bo.venta_id where bo.noche_id = n.id);
  end if;
  if jsonb_typeof(p_datos->lista) is distinct from 'array' or jsonb_array_length(p_datos->lista) not between 1 and 500 then raise exception 'Envía entre 1 y 500 elementos en "%".', lista; end if;
  if p_accion <> 'POST ventas' and (n.cerrada_en is not null or n.cierra <= now()) then raise exception 'Ese evento ya terminó.'; end if;
  for x in select value from jsonb_array_elements(p_datos->lista) loop
    med := case when x->>'medio' in ('efectivo','tarjeta','transferencia') then x->>'medio' else 'otro_sistema' end;
    if p_accion = 'POST entradas' then
      if coalesce(trim(x->>'codigo'), '') = '' then raise exception 'Cada entrada necesita su "codigo".'; end if;
      select * into b from public.boletos where noche_id = n.id and externo = trim(x->>'codigo') for update;
      if x->>'estado' = 'anulada' then
        if b.id is not null and not b.anulado then
          if b.usado_en is not null then raise exception 'La entrada "%" ya se usó y no se puede anular.', b.externo; end if;
          perform privado.anular_entradas(b.venta_id); otros := otros + 1;
        end if; continue;
      end if;
      if b.id is null then
        begin
          v := privado.vender_entradas(n, 'externo', 1, coalesce((x->>'precio')::int, 0), x->>'tipo', med, left(x->>'referencia', 80), null);
          insert into public.boletos (venta_id, noche_id, codigo, externo) values (v.id, n.id, privado.codigo_boleto(), trim(x->>'codigo')) returning * into b;
        exception when check_violation or data_exception then raise exception 'Revisa la entrada "%": código de hasta 80 letras y precio entero.', left(x->>'codigo', 40);
        end;
        hechos := hechos + 1;
      end if;
      sal := sal || jsonb_build_object('codigo', b.externo, 'codigo_desvelo', b.codigo);
    elsif p_accion = 'POST pagos' then
      select * into p from public.pedidos where noche_id = n.id and codigo::text = x->>'pedido' and en_caja;
      if p.id is null then raise exception 'El pedido "%" no está por cobrar.', left(coalesce(x->>'pedido', ''), 20); end if;
      if exists (select 1 from public.pagos where pedido_id = p.id and estado = 'pagado') then continue; end if; -- repetir el envío no cobra dos veces
      perform privado.cobrar(p.id, med, left(x->>'referencia', 80), left(x->>'boleta', 40)); hechos := hechos + 1;
    else
      if coalesce(trim(x->>'referencia'), '') = '' then raise exception 'Cada venta necesita su "referencia".'; end if;
      if jsonb_typeof(x->'productos') is distinct from 'array' or jsonb_array_length(x->'productos') = 0 then raise exception 'La venta "%" no trae productos.', left(x->>'referencia', 40); end if;
      k := md5(n.local_id::text || ':' || trim(x->>'referencia'))::uuid;
      if exists (select 1 from public.pedidos where clave_venta = k) then continue; end if;
      update public.noches set ultimo_codigo = ultimo_codigo + 1 where id = n.id returning ultimo_codigo into cod; tot := 0;
      insert into public.pedidos (codigo, local_id, noche_id, estado, total, canal, clave_venta, pagado_en, entregado_en) values (cod, n.local_id, n.id, 'entregado', 0, 'otro_sistema', k, now(), now()) returning * into p;
      begin
        for it in select value from jsonb_array_elements(x->'productos') loop
          select * into pd from public.productos where local_id = n.local_id and sku = trim(it->>'sku');
          if pd.id is null and coalesce(trim(it->>'nombre'), '') = '' then raise exception 'La venta "%" trae el producto "%", que no está en la carta. Envía también su "nombre".', left(x->>'referencia', 40), left(coalesce(it->>'sku', ''), 40) using errcode = 'P0001'; end if;
          insert into public.pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio) values (p.id, pd.id, coalesce(pd.nombre, left(it->>'nombre', 80)), coalesce(pd.con_alcohol, false), (it->>'cantidad')::int, coalesce((it->>'precio')::int, pd.precio), coalesce((it->>'precio')::int, pd.precio));
          tot := tot + (it->>'cantidad')::int * coalesce((it->>'precio')::int, pd.precio);
        end loop;
      exception when check_violation or not_null_violation or data_exception then raise exception 'Revisa la venta "%": cantidad y precio deben ser números enteros.', left(x->>'referencia', 40);
      end;
      update public.pedidos set total = tot where id = p.id;
      insert into public.pagos (local_id, pedido_id, monto, proveedor, referencia, boleta_folio, estado) values (n.local_id, p.id, tot, med, left(x->>'referencia', 80), left(x->>'boleta', 40), 'pagado');
      perform privado.mover_receta(p.id, -1); hechos := hechos + 1;
    end if;
  end loop;
  return case p_accion when 'POST entradas' then jsonb_build_object('agregadas', hechos, 'anuladas', otros, 'entradas', sal) when 'POST ventas' then jsonb_build_object('registradas', hechos) else jsonb_build_object('cobrados', hechos) end;
end $$;

-- ───────────── Lo que ya existía y ahora también conoce la caja ─────────────
do $$ declare x record; d text; begin
  for x in select * from (values
    (1, 'public.puerta_sin_app(uuid, boolean)'::regprocedure, 'privado.sin_app(n.id) < 1', '(select coalesce(sum(delta), 0) from public.conteo_puerta where noche_id = n.id) < 1'),
    (2, 'privado.puerta_confirmar_base(uuid)', '  select ingreso into k', '  update public.boletos set usado_en = coalesce(usado_en, now()), usado_por = coalesce(usado_por, auth.uid()) where entrada_id = e.id;
  select ingreso into k'),
    (3, 'privado.puerta_confirmar_base(uuid)', '''ingresados'', dentro + 1', '''ingresados'', privado.con_app(n.id) + privado.sin_app(n.id)'),
    (4, 'privado.puerta_escanear_base(text)', '''suspendido'', ', '''ya_entro'', (select usado_en from public.boletos where entrada_id = e.id), ''suspendido'', '),
    (5, 'privado.puerta_estado_base(uuid)', '''por_llegar'', (select count(*) from public.entradas where noche_id = n.id and estado = ''vigente'')', '''por_llegar'', (select count(*) from public.entradas e where e.noche_id = n.id and e.estado = ''vigente'' and not exists (select 1 from public.boletos b where b.entrada_id = e.id and b.usado_en is not null)) + (select count(*) from public.boletos b where b.noche_id = n.id and b.usado_en is null and not b.anulado and b.entrada_id is null)'),
    (6, 'public.mis_pedidos()', '''creado'', p.creado,', '''creado'', p.creado, ''en_caja'', p.en_caja,'),
    (7, 'public.mis_pedidos()', 'p.estado <> ''pendiente_pago''', '(p.estado <> ''pendiente_pago'' or p.en_caja) and (p.pagado_en is not null or (p.comprador = yo.id and p.en_caja))'),
    (8, 'privado.cerrar(uuid)', '  update public.pedidos set estado = ''anulado''', '  update public.pedidos set estado = ''anulado'', motivo = ''No se pagó en la caja'' where noche_id = p_noche and en_caja and estado = ''pendiente_pago'';
  update public.pedidos set estado = ''anulado'''),
    (9, 'public.barra_cola(uuid)', '''codigo'', p.codigo,', '''codigo'', p.codigo, ''vale'', p.canal = ''manual'','),
    (10, 'public.barra_manual(uuid)', '''barra'', ''admin''', '''barra'', ''caja'', ''admin'''),
    (11, 'public.barra_manual(uuid)', 'p.estado = ''entregado''', 'p.estado in (''entregado'',''pagado'',''preparando'',''listo'')'),
    (12, 'public.anular_venta_manual(uuid)', '''barra'', ''admin''', '''barra'', ''caja'', ''admin'''),
    (13, 'public.anular_venta_manual(uuid)', 'p.estado <> ''entregado''', 'p.estado not in (''entregado'',''pagado'',''preparando'',''listo'')'),
    (14, 'public.anular_venta_manual(uuid)', '  perform privado.mover_receta(p.id, 1);', '  if p.estado = ''entregado'' then perform privado.mover_receta(p.id, 1); end if;'),
    (15, 'privado.metricas(public.noches)', 'p.canal = ''manual''', 'p.canal <> ''app'''),
    (16, 'public.resumen_noche(uuid)', 'join public.entradas e on e.id = g.entrada_id where e.noche_id = n.id', 'left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id where n.id in (e.noche_id, ve.noche_id)'),
    (17, 'public.resumen_noche(uuid)', '    ''ventas_mesas'',', '    ''por_cobrar'', (select jsonb_build_object(''cantidad'', count(*), ''monto'', coalesce(sum(total), 0)) from public.pedidos where noche_id = n.id and en_caja and estado = ''pendiente_pago''),
    ''papel'', (select jsonb_build_object(''ventanilla'', count(*) filter (where v.origen = ''ventanilla''), ''externas'', count(*) filter (where v.origen = ''externo''), ''entraron'', count(*) filter (where b.usado_en is not null)) from public.boletos b join public.ventas_entrada v on v.id = b.venta_id where b.noche_id = n.id and not b.anulado),
    ''ventas_mesas'','),
    (18, 'public.tablero(uuid)', '          + (select coalesce(sum(c.delta), 0)', '          + (select count(*) from public.boletos b left join public.entradas e on e.id = b.entrada_id where b.noche_id = n.id and not b.anulado and e.estado is distinct from ''usada'' and b.usado_en >= t and b.usado_en < t + interval ''30 minutes'')
          + (select coalesce(sum(c.delta), 0)'),
    (19, 'public.caja_noche(uuid)', 'when g.entrada_id is not null then ''Entrada''', 'when g.entrada_id is not null or ve.id is not null then ''Entrada'''),
    (20, 'public.caja_noche(uuid)', 'case when rv.origen = ''local'' then', 'case when ve.origen = ''externo'' then ''otro_sistema'' when ve.id is not null then ''ventanilla'' when p.en_caja then ''caja'' when rv.origen = ''local'' then'),
    (21, 'public.caja_noche(uuid)', 'where id = rv.mesa_id) else (', 'where id = rv.mesa_id) when ve.id is not null then ve.cantidad || '' '' || ve.tipo else ('),
    (22, 'public.caja_noche(uuid)', 'left join public.reservas rv on rv.id = g.reserva_id', 'left join public.reservas rv on rv.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id'),
    (23, 'public.caja_noche(uuid)', 'or rv.noche_id = n.id)', 'or rv.noche_id = n.id or ve.noche_id = n.id)'),
    (24, 'privado.ventas_noche(uuid)', 'left join public.reservas rv on rv.id = g.reserva_id', 'left join public.reservas rv on rv.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id'),
    (31, 'public.noches_disponibles()', '''local'', l.nombre,', '''local'', l.nombre, ''local_id'', l.id,'),
    (32, 'public.mesas_noche(uuid)', '''local'', l.nombre,', '''local'', l.nombre, ''local_id'', l.id,'),
    (25, 'privado.ventas_noche(uuid)', 'when g.entrada_id is not null then ''entrada''', 'when g.entrada_id is not null or ve.id is not null then ''entrada'''),
    (26, 'privado.ventas_noche(uuid)', 'case when rv.origen = ''local'' then', 'case when ve.origen = ''externo'' then ''otro_sistema'' when ve.id is not null then ''ventanilla'' when p.en_caja then ''caja'' when rv.origen = ''local'' then'),
    (27, 'privado.ventas_noche(uuid)', 'or rv.noche_id = p_noche)', 'or rv.noche_id = p_noche or ve.noche_id = p_noche)'),
    (28, 'public.reembolsos(uuid)', 'else p.motivo end', 'when g.venta_entrada_id is not null then ''Venta de ventanilla anulada'' else p.motivo end'),
    (29, 'public.api_local(text, text, jsonb)', 'when ''POST invitados'' then ''invitados''', 'when ''POST invitados'' then ''invitados'' when ''POST entradas'' then ''invitados'' when ''GET entradas'' then ''leer'' when ''GET pedidos'' then ''cobros'' when ''POST pagos'' then ''cobros'' when ''POST ventas'' then ''cobros'''),
    (30, 'public.api_local(text, text, jsonb)', 'then return privado.ventas_noche(n.id); end if;', 'then return privado.ventas_noche(n.id); end if;
  if p_accion in (''POST entradas'',''GET entradas'',''GET pedidos'',''POST pagos'',''POST ventas'') then return privado.api_caja(n, p_accion, p_datos); end if;')
  ) v(i, f, de, a) order by v.i loop
    d := pg_get_functiondef(x.f); if position(x.de in d) = 0 then raise exception 'No se pudo ajustar % (%)', x.f, x.i; end if;
    execute replace(d, x.de, x.a);
  end loop; end $$;
do $$ declare d text := pg_get_functiondef('public.venta_manual(uuid, jsonb, text, uuid)'::regprocedure); x text[]; begin -- cambia de firma: va aparte
  foreach x slice 1 in array array[['p_clave uuid)', 'p_clave uuid, p_a_barra boolean default false)'], ['''barra'', ''admin''', '''barra'', ''caja'', ''admin'''],
    ['  perform privado.mover_receta(p.id, -1);', '  if p_a_barra then -- sigue el camino de un pedido de la app: el inventario baja al entregar
    update public.pedidos set estado = ''pagado'', entregado_en = null, entregado_por = null, estacion_id = (select s.id from public.estaciones s where s.local_id = p_local and s.activa
      order by (select count(*) from public.pedidos q where q.estacion_id = s.id and q.noche_id = n.id and q.estado in (''pagado'',''preparando'')), s.nombre limit 1) where id = p.id;
  else perform privado.mover_receta(p.id, -1); end if;']] loop
    if position(x[1] in d) = 0 then raise exception 'No se pudo ajustar venta_manual: %', x[1]; end if; d := replace(d, x[1], x[2]);
  end loop;
  drop function public.venta_manual(uuid, jsonb, text, uuid); execute d;
end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.codigo_boleto(), privado.sin_app(uuid), privado.vender_entradas(public.noches, text, int, int, text, text, text, uuid), privado.anular_entradas(uuid), privado.ver_codigo_base(text), privado.canjear_codigo_base(text),
  privado.cobrar(uuid, text, text, text), privado.por_cobrar(uuid), privado.api_caja(public.noches, text, jsonb) from authenticated;
revoke execute on function public.medios_de_pago(uuid), public.pagar_simulado(uuid, text), public.ventanilla_vender(uuid, uuid, int, int, text, uuid, boolean, text), public.ventanilla_anular(uuid), public.ventanilla_estado(uuid), public.puerta_boleto(uuid, text), public.puerta_boleto_entra(uuid),
  public.ver_codigo(text), public.canjear_codigo(text), public.pagar_en_caja(uuid), public.cancelar_en_caja(uuid), public.cobrar_pedido(uuid, text), public.descartar_por_cobrar(uuid), public.pedidos_por_cobrar(uuid), public.barra_entregar_vale(uuid), public.venta_manual(uuid, jsonb, text, uuid, boolean) from public, anon;
grant execute on function public.medios_de_pago(uuid), public.pagar_simulado(uuid, text), public.ventanilla_vender(uuid, uuid, int, int, text, uuid, boolean, text), public.ventanilla_anular(uuid), public.ventanilla_estado(uuid), public.puerta_boleto(uuid, text), public.puerta_boleto_entra(uuid),
  public.ver_codigo(text), public.canjear_codigo(text), public.pagar_en_caja(uuid), public.cancelar_en_caja(uuid), public.cobrar_pedido(uuid, text), public.descartar_por_cobrar(uuid), public.pedidos_por_cobrar(uuid), public.barra_entregar_vale(uuid), public.venta_manual(uuid, jsonb, text, uuid, boolean) to authenticated;
grant execute on function public.ver_codigo(text) to anon;
