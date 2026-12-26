-- Correcciones de la primera vuelta de pruebas: lo que se marca por error en una noche se puede volver atrás, y queda anotado.
grant insert (pais), update (pais) on public.artistas to authenticated;

/** Si algo pasó hace poco. El registro es la única fuente: cada acción que se puede deshacer deja su línea ahí. */
create function privado.recien(p_noche uuid, p_que text, p_minutos int) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.registro where noche_id = p_noche and que = p_que and creado > now() - make_interval(mins => p_minutos)) $$;

/** Cómo se pagó algo cobrado en el local. Solo cambia el medio: ni el monto ni el pedido. */
create function public.corregir_medio(p_pedido uuid, p_medio text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.pedidos; g public.pagos;
begin
  select * into p from public.pedidos where id = p_pedido and (en_caja or canal = 'manual') for update;
  perform privado.exigir_rol(p.local_id, 'caja', 'barra', 'admin');
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige cómo pagó.'; end if;
  select * into g from public.pagos where pedido_id = p.id and estado = 'pagado' for update; if g.id is null then raise exception 'Ese pedido no está pagado.'; end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerró.'; end if;
  if g.creado < now() - interval '30 minutes' and not privado.tiene_rol(p.local_id, 'admin') then raise exception 'Pasaron más de 30 minutos. Pide a administración que lo corrija.'; end if;
  if g.proveedor <> p_medio then
    update public.pagos set proveedor = p_medio where id = g.id;
    perform privado.anotar(p.local_id, p.noche_id, 'anulacion', 'Corrigió cómo se pagó el pedido #' || p.codigo || ': de ' || coalesce(g.proveedor, 'sin dato') || ' a ' || p_medio, '', p.total);
  end if;
  return jsonb_build_object('codigo', p.codigo, 'medio', p_medio, 'antes', g.proveedor);
end $$;

/** Vuelve atrás un toque equivocado: un cobro que no fue, un pedido descartado o uno rechazado. */
create function public.deshacer_pedido(p_pedido uuid) returns int language plpgsql security definer set search_path = '' as $$
declare p public.pedidos; q text;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  if p.estado = 'rechazado' then perform privado.exigir_rol(p.local_id, 'barra', 'admin'); else perform privado.exigir_rol(p.local_id, 'caja', 'barra', 'admin'); end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerró.'; end if;
  if p.estado = 'rechazado' then
    if not privado.recien(p.noche_id, 'Rechazó el pedido #' || p.codigo, 5) then raise exception 'Pasaron más de 5 minutos desde el rechazo.'; end if;
    if exists (select 1 from public.pagos where pedido_id = p.id and estado = 'reembolsado') then raise exception 'El dinero de ese pedido ya se devolvió.'; end if;
    update public.pagos set estado = 'pagado' where pedido_id = p.id and estado = 'por_reembolsar';
    update public.entradas set alcohol_bloqueado = false, alcohol_en = null, alcohol_por = null where noche_id = p.noche_id and user_id = p.retira and alcohol_bloqueado and alcohol_por = auth.uid() and alcohol_en > now() - interval '5 minutes' and p.motivo = 'Estado de ebriedad';
    update public.pedidos set estado = case when listo_en is null then 'pagado' else 'listo' end, motivo = null where id = p.id; q := 'Recuperó el pedido rechazado #';
  elsif p.estado = 'anulado' and p.en_caja then
    if not privado.recien(p.noche_id, 'Descartó sin cobrar el pedido #' || p.codigo, 10) then raise exception 'Ese pedido ya no se puede recuperar. Pide que lo hagan de nuevo.'; end if;
    update public.pedidos set estado = 'pendiente_pago', motivo = null, creado = greatest(creado, now() - interval '30 minutes') where id = p.id; q := 'Recuperó el pedido descartado #';
  elsif p.estado = 'pagado' and p.en_caja then
    if p.pagado_en < now() - interval '10 minutes' then raise exception 'Pasaron más de 10 minutos desde el cobro.'; end if;
    update public.pagos set estado = 'pendiente', proveedor = null, referencia = null, cobrado_por = null where pedido_id = p.id and estado = 'pagado';
    update public.pedidos set estado = 'pendiente_pago', pagado_en = null, creado = greatest(creado, now() - interval '30 minutes') where id = p.id; q := 'Volvió atrás el cobro del pedido #';
  else raise exception '%', case when p.en_caja and p.estado in ('preparando','listo','entregado') then 'La barra ya empezó ese pedido. Se puede corregir cómo se pagó, o pedir que lo rechacen.' else 'Ese pedido no se puede volver atrás.' end; end if;
  perform privado.anotar(p.local_id, p.noche_id, 'anulacion', q || p.codigo, '', p.total); return p.codigo;
end $$;

/** La puerta confirmó a quien no era. La entrada queda como si no se hubiera usado. */
create function public.puerta_deshacer(p_entrada uuid default null, p_boleto uuid default null) returns int language plpgsql security definer set search_path = '' as $$
declare v_noche uuid; n public.noches; cuando timestamptz; quien uuid;
begin
  if p_entrada is not null then select noche_id, ingreso_en, user_id into v_noche, cuando, quien from public.entradas where id = p_entrada and estado = 'usada' for update;
  else select noche_id, usado_en into v_noche, cuando from public.boletos where id = p_boleto and entrada_id is null for update; end if;
  select * into n from public.noches where id = v_noche for update; perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no está abierta.'; end if;
  if cuando is null or cuando < now() - interval '5 minutes' then raise exception 'Pasaron más de 5 minutos desde el ingreso.'; end if;
  if p_entrada is not null then
    if exists (select 1 from public.pedidos where noche_id = n.id and comprador = quien and creado > cuando and estado not in ('anulado','pendiente_pago')) then raise exception 'Esa persona ya compró adentro. Si sale, regístralo como salida.'; end if;
    update public.reservas r set estado = 'confirmada', llego_en = null where r.noche_id = n.id and r.estado = 'llego' and r.llego_en >= cuando and r.id = (privado.reserva_de(n.id, quien)).id;
    delete from public.likes_movimientos where noche_id = n.id and user_id = quien and tipo = 'ingreso';
    update public.entradas set estado = 'vigente', ingreso_en = null, ingreso_por = null, salio_en = null where id = p_entrada;
    update public.boletos set usado_en = null, usado_por = null where entrada_id = p_entrada and usado_en >= cuando;
  else update public.boletos set usado_en = null, usado_por = null, salio_en = null where id = p_boleto; end if;
  perform privado.anotar(n.local_id, n.id, 'anulacion', 'Volvió atrás un ingreso en la puerta'); return privado.dentro(n.id);
end $$;

-- Lo último cobrado en la caja queda a la vista, para corregirlo ahí mismo.
create or replace function public.pedidos_por_cobrar(p_local uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'caja', 'barra', 'admin'); perform privado.vencer_por_cobrar(n.id);
  return jsonb_build_object('noche', n.nombre, 'pedidos', privado.por_cobrar(n.id),
    'cobrados', (select coalesce(jsonb_agg(to_jsonb(x) order by x.creado desc), '[]') from (select p.id, p.codigo, p.total, p.estado, g.creado, g.proveedor as medio, coalesce(f.nombre, 'Sin nombre') as cliente
      from public.pedidos p join public.pagos g on g.pedido_id = p.id and g.estado = 'pagado' left join public.perfiles f on f.user_id = p.comprador where p.noche_id = n.id and p.en_caja and g.creado > now() - interval '30 minutes' order by g.creado desc limit 6) x));
end $$;

-- La central: cada cambio dice de qué cliente es, y el cliente se entera cuando la central toca quién administra su cuenta.
create or replace function public.central_historia() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central(); return jsonb_build_object('equipo', (select jsonb_agg(jsonb_build_object('nombre', e.nombre, 'correo', u.email, 'ultimo', u.last_sign_in_at) order by e.creado) from public.central_equipo e join auth.users u on u.id = e.user_id),
  'historia', (select coalesce(jsonb_agg(jsonb_build_object('en', r.creado, 'que', r.que, 'cliente', (select nombre from public.clientes where id = r.cliente), 'quien', (select nombre from public.central_equipo where user_id = r.quien)) order by r.id desc), '[]') from (select * from public.central_registro order by id desc limit 100) r)); end $$;
create or replace function public.central_titular(p_cliente uuid, p_correo text) returns int language plpgsql security definer set search_path = '' as $$
declare e record; n int := 0; quien text;
begin perform privado.exigir_central();
  for e in select q.id, q.nombre from public.equipo q join public.locales l on l.id = q.local_id join auth.users u on u.id = q.user_id where l.grupo = p_cliente and lower(u.email) = lower(trim(p_correo)) and q.rol = 'admin' and q.activo order by q.id loop
    perform public.pasar_titular(e.id); n := n + 1; quien := e.nombre; end loop;
  if n = 0 then raise exception 'Esa persona no administra ningún local de este cliente.'; end if;
  insert into public.avisos_plataforma (tipo, titulo, texto, clientes) values ('importante', 'Cambió quién es titular de tu cuenta', 'Desvelo dejó como titular a ' || quien || '. Si no lo pidieron ustedes, escríbenos de inmediato.', array[p_cliente]);
  perform privado.anotar_central('Dejó como titular a ' || quien, p_cliente); return n;
end $$;

revoke all on function privado.recien(uuid, text, int) from public, anon, authenticated;
revoke all on function public.corregir_medio(uuid, text), public.deshacer_pedido(uuid), public.puerta_deshacer(uuid, uuid) from public, anon;
grant execute on function public.corregir_medio(uuid, text), public.deshacer_pedido(uuid), public.puerta_deshacer(uuid, uuid) to authenticated;
