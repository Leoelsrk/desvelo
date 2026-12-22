-- Desvelo · API del portal: puerta, espejo, barra, inventario, moderación y cierre.

create extension if not exists btree_gist with schema extensions;
alter table public.noches add constraint noches_sin_traslape
  exclude using gist (local_id extensions.gist_uuid_ops with =, tstzrange(abre, cierra) with &&) where (cerrada_en is null);

-- ───────────── Puerta ─────────────
create function privado.leer_qr_entrada(p_qr text) returns public.entradas
language plpgsql stable security definer set search_path = '' as $$
declare p text[] := string_to_array(trim(coalesce(p_qr, '')), '.'); e public.entradas; ahora bigint := floor(extract(epoch from now()) / 30);
begin
  if cardinality(p) <> 4 or p[1] <> 'DE1' or p[2] !~ '^[0-9a-f-]{36}$' or p[3] !~ '^[0-9]{1,12}$'
     or p[4] <> privado.firmar(p[1] || '.' || p[2] || '.' || p[3]) then
    raise exception 'Este código no es una entrada de Desvelo.';
  end if;
  if ahora - p[3]::bigint not between 0 and 1 then
    raise exception 'El código venció. Pide que lo muestre en la app, no en una captura.';
  end if;
  select * into e from public.entradas where id = p[2]::uuid;
  if e.id is null or e.user_id is null then raise exception 'La entrada ya no existe.'; end if;
  return e;
end $$;

create function public.puerta_escanear(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.leer_qr_entrada(p_qr); n public.noches; pf public.perfiles; l public.locales;
begin
  select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La entrada es para otra noche: %.', n.nombre; end if;
  if e.estado = 'usada' then
    raise exception 'Esta entrada ya se usó a las %.', to_char(e.ingreso_en at time zone 'America/Santiago', 'HH24:MI');
  end if;
  if e.estado <> 'vigente' then raise exception 'La entrada no está pagada.'; end if;
  update public.entradas set escaneada_en = now() where id = e.id;
  select * into pf from public.perfiles where user_id = e.user_id;
  select * into l from public.locales where id = n.local_id;
  return jsonb_build_object('entrada_id', e.id, 'nombre', pf.nombre, 'tipo', e.tipo, 'nacimiento', pf.nacimiento,
    'nacido_hasta', ((now() at time zone l.zona_horaria)::date - interval '18 years')::date,
    'suspendido', privado.suspendido(n.local_id, e.user_id));
end $$;

create function public.puerta_confirmar(p_entrada uuid) returns jsonb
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
  select count(*) into dentro from public.entradas where noche_id = n.id and estado = 'usada';
  if dentro >= l.aforo then raise exception 'El local llegó a su aforo máximo.'; end if;
  update public.entradas set estado = 'usada', ingreso_en = now(), ingreso_por = auth.uid() where id = e.id;
  select ingreso into k from public.reglas_likes where local_id = n.local_id;
  insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad) values (n.id, e.user_id, 'ingreso', k);
  return jsonb_build_object('nombre', (select nombre from public.perfiles where user_id = e.user_id), 'likes', k, 'ingresados', dentro + 1);
end $$;

create function public.puerta_rechazar(p_entrada uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare l uuid;
begin
  select n.local_id into l from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada;
  perform privado.exigir_rol(l, 'recepcion', 'admin');
  insert into public.rechazos_puerta (entrada_id, motivo, por) values (p_entrada, p_motivo, auth.uid());
  update public.entradas set escaneada_en = null where id = p_entrada;
end $$;

create function public.puerta_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  return jsonb_build_object('noche', n.nombre, 'cierra', n.cierra,
    'aforo', (select aforo from public.locales where id = p_local),
    'ingresados', (select count(*) from public.entradas where noche_id = n.id and estado = 'usada'),
    'por_llegar', (select count(*) from public.entradas where noche_id = n.id and estado = 'vigente'),
    'con_espejo', (select count(*) from public.fotos where noche_id = n.id and tipo = 'espejo' and retirada_en is null));
end $$;

-- ───────────── Espejo (tótem) ─────────────
create function public.espejo_iniciar(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.leer_qr_entrada(p_qr); n public.noches; s uuid; r public.reglas_likes;
begin
  select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'totem', 'admin');
  if e.estado <> 'usada' or not privado.vigente(n) then raise exception 'Primero pasa por recepción.'; end if;
  select * into r from public.reglas_likes where local_id = n.local_id;
  insert into privado.espejo_sesiones (entrada_id) values (e.id) returning id into s;
  return jsonb_build_object('sesion', s, 'carpeta', 'espejo/' || n.id || '/' || s,
    'nombre', (select nombre from public.perfiles where user_id = e.user_id),
    'texto', privado.texto_consentimiento('espejo'),
    'likes', case when exists (select 1 from public.likes_movimientos where noche_id = n.id and user_id = e.user_id and tipo = 'espejo') then 0 else r.espejo end);
end $$;

create function privado.sesion_espejo_abierta(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.espejo_sesiones s join public.entradas e on e.id = s.entrada_id join public.noches n on n.id = e.noche_id
    where p_ruta like 'espejo/' || n.id || '/' || s.id || '/%' and not s.usada and s.creado > now() - interval '10 minutes'
      and privado.tiene_rol(n.local_id, 'totem', 'admin'));
$$;

create function public.espejo_publicar(p_sesion uuid, p_ruta text, p_visibilidad text, p_acepto boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s privado.espejo_sesiones; e public.entradas; n public.noches; k int := 0;
begin
  select * into s from privado.espejo_sesiones where id = p_sesion for update;
  select * into e from public.entradas where id = s.entrada_id for update;
  select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'totem', 'admin');
  if s.usada or not privado.sesion_espejo_abierta(p_ruta) or not privado.vigente(n) then raise exception 'La sesión venció. Escanea tu entrada otra vez.'; end if;
  if p_acepto is not true then raise exception 'Falta tu consentimiento para publicar la foto.'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'fotos' and name = p_ruta) then raise exception 'La foto no terminó de subir.'; end if;
  update privado.espejo_sesiones set usada = true where id = s.id;
  update public.consentimientos set revocado_en = now() where user_id = e.user_id and tipo = 'espejo' and revocado_en is null;
  insert into public.consentimientos (user_id, tipo, texto) values (e.user_id, 'espejo', privado.texto_consentimiento('espejo'));
  update public.fotos set retirada_en = now() where user_id = e.user_id and noche_id = n.id and tipo = 'espejo' and retirada_en is null;
  -- Se toma en el tótem, con el staff al lado: queda aprobada y como primera foto.
  insert into public.fotos (user_id, tipo, noche_id, ruta, estado, visibilidad) values (e.user_id, 'espejo', n.id, p_ruta, 'aprobada', p_visibilidad);
  if not exists (select 1 from public.likes_movimientos where noche_id = n.id and user_id = e.user_id and tipo = 'espejo') then
    select espejo into k from public.reglas_likes where local_id = n.local_id;
    insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad) values (n.id, e.user_id, 'espejo', k);
  end if;
  return jsonb_build_object('likes', k);
end $$;

-- ───────────── Barra ─────────────
create function public.barra_cola(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'barra', 'admin');
  return jsonb_build_object('noche', n.nombre,
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'codigo', p.codigo, 'estado', p.estado, 'estacion_id', p.estacion_id, 'cliente', c.nombre,
        'desde', coalesce(p.pagado_en, p.creado), 'con_alcohol', (select bool_or(con_alcohol) from public.pedido_items where pedido_id = p.id),
        'items', (select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad) order by i.id) from public.pedido_items i where i.pedido_id = p.id)
      ) order by p.pagado_en), '[]')
      from public.pedidos p left join public.perfiles c on c.user_id = p.retira
      where p.noche_id = n.id and p.estado in ('pagado','preparando','listo')),
    'bajo_minimo', (select coalesce(jsonb_agg(i.nombre order by i.nombre), '[]') from public.insumos i where i.local_id = p_local and i.stock < i.minimo));
end $$;

create function public.barra_avanzar(p_pedido uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado = 'pagado' then
    update public.pedidos set estado = 'preparando' where id = p.id; return 'preparando';
  elsif p.estado = 'preparando' then
    update public.pedidos set estado = 'listo', listo_en = now() where id = p.id; return 'listo';
  end if;
  raise exception 'Este pedido no se puede avanzar. Para entregarlo, escanea el QR de retiro.';
end $$;

-- Un escaneo hace todo: valida a la persona, entrega, da los likes y descuenta inventario.
create function public.barra_entregar(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q text[] := string_to_array(trim(coalesce(p_qr, '')), '.'); p public.pedidos; r public.reglas_likes; ganados int; k int := 0; con_receta record;
begin
  if cardinality(q) <> 4 or q[1] <> 'DP1' or q[2] !~ '^[0-9a-f-]{36}$' or q[4] <> privado.firmar(q[1] || '.' || q[2] || '.' || q[3]) then
    raise exception 'Este código no es de un pedido de Desvelo.';
  end if;
  select * into p from public.pedidos where id = q[2]::uuid for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.retiro_nonce <> q[3] then raise exception 'Este código ya no es válido.'; end if;
  if p.estado = 'entregado' then
    raise exception 'El pedido #% ya se entregó a las %.', p.codigo, to_char(p.entregado_en at time zone 'America/Santiago', 'HH24:MI');
  end if;
  if p.estado <> 'listo' then raise exception 'El pedido #% no está listo para retirar.', p.codigo; end if;

  if p.retira is not null then
    perform 1 from public.entradas where noche_id = p.noche_id and user_id = p.retira for update;
    select * into r from public.reglas_likes where local_id = p.local_id;
    select coalesce(sum(cantidad), 0) into ganados from public.likes_movimientos where noche_id = p.noche_id and user_id = p.retira and tipo = 'pedido';
    k := greatest(least(r.pedido + p.likes_bono, r.tope - ganados), 0); -- por pedido, nunca por unidad ni por alcohol
    insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad, ref) values (p.noche_id, p.retira, 'pedido', k, p.id);
  end if;

  for con_receta in select rc.insumo_id, sum(i.cantidad * rc.cantidad) as usa from public.pedido_items i
      join public.recetas rc on rc.producto_id = i.producto_id where i.pedido_id = p.id group by 1 order by 1 loop
    update public.insumos set stock = stock - con_receta.usa where id = con_receta.insumo_id;
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, pedido_id, por)
      values (con_receta.insumo_id, p.noche_id, 'venta', -con_receta.usa, p.id, auth.uid());
  end loop;

  update public.pedidos set estado = 'entregado', entregado_en = now(), entregado_por = auth.uid(), likes_dados = k where id = p.id;
  return jsonb_build_object('codigo', p.codigo, 'cliente', (select nombre from public.perfiles where user_id = p.retira), 'likes', k,
    'items', (select jsonb_agg(jsonb_build_object('nombre', nombre, 'cantidad', cantidad)) from public.pedido_items where pedido_id = p.id));
end $$;

create function public.barra_rechazar(p_pedido uuid, p_motivo text, p_bloquear_alcohol boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado not in ('pagado','preparando','listo') then raise exception 'Este pedido ya está cerrado.'; end if;
  if length(trim(coalesce(p_motivo, ''))) = 0 then raise exception 'Indica el motivo.'; end if;
  update public.pedidos set estado = 'rechazado', motivo = trim(p_motivo) where id = p.id;
  update public.pagos set estado = 'por_reembolsar' where pedido_id = p.id and estado = 'pagado' and monto > 0;
  if p_bloquear_alcohol then -- Ley 19.925, art. 41. No pierde los likes que ya tiene.
    update public.entradas set alcohol_bloqueado = true where noche_id = p.noche_id and user_id = p.retira;
  end if;
end $$;

create function public.pausar_producto(p_producto uuid, p_pausado boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.productos where id = p_producto), 'barra', 'admin');
  update public.productos set pausado = p_pausado where id = p_producto;
end $$;

-- ───────────── Inventario ─────────────
create function public.mover_insumo(p_insumo uuid, p_motivo text, p_delta numeric, p_nota text default null) returns numeric
language plpgsql security definer set search_path = '' as $$
declare i public.insumos;
begin
  select * into i from public.insumos where id = p_insumo for update;
  perform privado.exigir_rol(i.local_id, 'admin');
  if p_motivo not in ('compra','merma','ajuste') then raise exception 'Motivo no válido.'; end if;
  if p_delta is null or p_delta = 0 or (p_motivo = 'compra' and p_delta < 0) or (p_motivo = 'merma' and p_delta > 0) then
    raise exception 'La cantidad no corresponde al motivo.';
  end if;
  insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por)
    values (i.id, (privado.noche_vigente(i.local_id)).id, p_motivo, p_delta, nullif(trim(p_nota), ''), auth.uid());
  update public.insumos set stock = stock + p_delta where id = i.id returning stock into i.stock;
  return i.stock;
end $$;

create function public.inventario(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := (privado.noche_vigente(p_local)).id;
begin
  perform privado.exigir_rol(p_local, 'admin', 'barra');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'nombre', i.nombre, 'unidad', i.unidad, 'stock', i.stock, 'minimo', i.minimo,
      'usado', coalesce((select -sum(m.delta) from public.inventario_movimientos m where m.insumo_id = i.id and m.noche_id = n and m.motivo = 'venta'), 0)) order by i.nombre), '[]')
    from public.insumos i where i.local_id = p_local);
end $$;

-- ───────────── Seguridad y moderación ─────────────
create function public.ayudas_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nombre', p.nombre, 'zona', a.zona, 'estado', a.estado, 'creado', a.creado)
      order by a.estado, a.creado desc), '[]')
    from public.ayudas a left join public.perfiles p on p.user_id = a.user_id
    where a.local_id = p_local and (a.estado = 'abierta' or a.creado > now() - interval '12 hours'));
end $$;

create function public.atender_ayuda(p_ayuda uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.ayudas where id = p_ayuda), 'seguridad', 'admin');
  update public.ayudas set estado = 'atendida', atendida_por = auth.uid() where id = p_ayuda;
end $$;

create function public.moderacion(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return jsonb_build_object(
    'denuncias', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'motivo', d.motivo, 'detalle', d.detalle, 'mensajes', d.mensajes,
        'estado', d.estado, 'creado', d.creado, 'noche', n.nombre, 'de', de.nombre, 'sobre', so.nombre,
        'suspendido', d.sobre is not null and privado.suspendido(p_local, d.sobre),
        'fotos', case when d.estado = 'abierta' then (select coalesce(jsonb_agg(f.ruta), '[]') from public.fotos f where f.user_id = d.sobre
            and (f.tipo = 'galeria' or f.noche_id = d.noche_id)) else '[]' end)
        order by d.estado = 'abierta' desc, d.creado desc), '[]')
      from public.denuncias d join public.noches n on n.id = d.noche_id
      left join public.perfiles de on de.user_id = d.de left join public.perfiles so on so.user_id = d.sobre
      where d.local_id = p_local and (d.estado = 'abierta' or d.creado > now() - interval '30 days')),
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'ruta', f.ruta, 'nombre', p.nombre) order by f.creado), '[]')
      from public.fotos f join public.perfiles p on p.user_id = f.user_id
      where f.tipo = 'galeria' and f.estado = 'pendiente' and f.retirada_en is null
        and exists (select 1 from public.entradas e join public.noches n on n.id = e.noche_id where e.user_id = f.user_id and n.local_id = p_local)));
end $$;

create function public.resolver_denuncia(p_denuncia uuid, p_suspender boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia for update;
  perform privado.exigir_rol(d.local_id, 'admin');
  update public.denuncias set estado = case when p_suspender then 'suspendida' else 'descartada' end, resuelta_por = auth.uid() where id = d.id;
  if p_suspender and d.sobre is not null then
    insert into public.suspensiones (local_id, user_id) values (d.local_id, d.sobre) on conflict do nothing;
  end if;
end $$;

create function public.levantar_suspension(p_denuncia uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia;
  perform privado.exigir_rol(d.local_id, 'admin');
  delete from public.suspensiones where local_id = d.local_id and user_id = d.sobre;
end $$;

create function public.moderar_foto(p_foto uuid, p_aprobar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.fotos;
begin
  select * into f from public.fotos where id = p_foto for update;
  if not exists (select 1 from public.entradas e join public.noches n on n.id = e.noche_id where e.user_id = f.user_id and privado.tiene_rol(n.local_id, 'admin')) then
    raise exception 'Tu rol no permite hacer esto.';
  end if;
  update public.fotos set estado = case when p_aprobar then 'aprobada' else 'rechazada' end where id = f.id and estado = 'pendiente' and tipo = 'galeria';
end $$;

-- ───────────── Resumen, reembolsos y cierre ─────────────
create function public.resumen_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  return jsonb_build_object(
    'ingresados', (select count(*) from public.entradas where noche_id = n.id and estado = 'usada'),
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

create function public.reembolsos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'monto', g.monto, 'estado', g.estado, 'proveedor', g.proveedor, 'referencia', g.referencia,
      'codigo', p.codigo, 'motivo', p.motivo, 'nombre', pf.nombre, 'creado', g.creado) order by g.estado, g.creado desc), '[]')
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.perfiles pf on pf.user_id = g.user_id
    where g.local_id = p_local and (g.estado = 'por_reembolsar' or (g.estado = 'reembolsado' and g.creado > now() - interval '30 days')));
end $$;

create function public.marcar_reembolsado(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.pagos where id = p_pago), 'admin');
  update public.pagos set estado = 'reembolsado' where id = p_pago and estado = 'por_reembolsar';
end $$;

create function privado.cerrar(p_noche uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.noches set cerrada_en = now() where id = p_noche and cerrada_en is null;
  if not found then return; end if;
  update public.pagos g set estado = 'por_reembolsar' from public.pedidos p
    where g.pedido_id = p.id and p.noche_id = p_noche and p.estado in ('invitacion','pagado','preparando','listo') and g.estado = 'pagado' and g.monto > 0;
  update public.pedidos set estado = 'anulado', motivo = 'El local cerró antes del retiro'
    where noche_id = p_noche and estado in ('pendiente_pago','invitacion','pagado','preparando','listo');
end $$;

create function public.cerrar_noche(p_noche uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin');
  perform privado.cerrar(p_noche);
end $$;

-- Tareas programadas (service_role): cerrar noches vencidas y borrar archivos.
create function public.tarea_cerrar_vencidas() returns int
language plpgsql security definer set search_path = '' as $$
declare n uuid; k int := 0;
begin
  for n in select id from public.noches where cerrada_en is null and cierra <= now() loop
    perform privado.cerrar(n); k := k + 1;
  end loop;
  delete from privado.espejo_sesiones where creado < now() - interval '1 day';
  return k;
end $$;

-- Fotos del espejo de noches cerradas, retiradas o rechazadas. Con denuncia abierta se guardan hasta 7 días.
create function public.tarea_fotos_por_borrar() returns setof public.fotos
language sql stable security definer set search_path = '' as $$
  select f.* from public.fotos f left join public.noches n on n.id = f.noche_id
  where (f.retirada_en is not null or f.estado = 'rechazada'
         or (f.tipo = 'espejo' and (n.id is null or n.cerrada_en is not null or n.cierra <= now())))
    and not exists (select 1 from public.denuncias d where d.sobre = f.user_id and d.estado = 'abierta' and d.creado > now() - interval '7 days'
      and (f.tipo = 'galeria' or d.noche_id = f.noche_id))
  limit 500;
$$;
