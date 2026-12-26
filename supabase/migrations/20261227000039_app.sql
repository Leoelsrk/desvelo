-- Lo que faltaba tras probar todo otra vez. En la central: saber si un correo está libre antes de crear, qué cambió exactamente en un cobro, y qué tasas están por vencer sin otra que las siga.

/** Antes de crear un cliente: un correo sirve para una sola empresa. */
create function public.central_correo_libre(p_correo text) returns boolean language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central(); return not exists (select 1 from auth.users where lower(email) = lower(trim(p_correo))); end $$;

create function privado.monto_texto(p_monto bigint, p_dec int, p_moneda text) returns text language sql immutable set search_path = '' as $$
  select replace(to_char(floor(p_monto / power(10, p_dec)::numeric), 'FM999,999,999,990'), ',', '.') || case when p_dec > 0 then ',' || lpad((p_monto % power(10, p_dec)::bigint)::text, p_dec, '0') else '' end || ' ' || p_moneda $$;

do $$
declare f record; d text;
begin
  for f in select * from (values
    ('public.central_guardar_cliente(uuid,jsonb)',
     'case when (n.mensualidad, n.moneda, n.dia_cobro, n.gracia_dias, n.suspende_solo) is distinct from (v.mensualidad, v.moneda, v.dia_cobro, v.gracia_dias, v.suspende_solo) then ''cobro'' end,',
     'case when (n.mensualidad, n.moneda, n.decimales) is distinct from (v.mensualidad, v.moneda, v.decimales) then ''mensualidad: de '' || privado.monto_texto(v.mensualidad, v.decimales, v.moneda) || '' a '' || privado.monto_texto(n.mensualidad, n.decimales, n.moneda) end,
    case when n.dia_cobro is distinct from v.dia_cobro then ''día de cobro: del '' || v.dia_cobro || '' al '' || n.dia_cobro end, case when n.gracia_dias is distinct from v.gracia_dias then ''días para pagar: de '' || v.gracia_dias || '' a '' || n.gracia_dias end,
    case when n.suspende_solo is distinct from v.suspende_solo then case when n.suspende_solo then ''se limita sola al vencer'' else ''ya no se limita sola al vencer'' end end,'),
    ('public.central_territorios()',
     '''locales'', (select count(*) from public.locales where territorio_id = t.id and not archivado))',
     '''locales'', (select count(*) from public.locales where territorio_id = t.id and not archivado),
    ''tasas_vencen'', (select coalesce(jsonb_agg(jsonb_build_object(''nombre'', a.nombre, ''hasta'', a.hasta) order by a.hasta), ''[]'') from public.tasas a where a.territorio_id = t.id and a.estado = ''activa'' and a.hasta between current_date - 60 and current_date + 45
      and not exists (select 1 from public.tasas b where b.territorio_id = a.territorio_id and b.clave = a.clave and b.id <> a.id and b.estado = ''activa'' and coalesce(b.hasta, ''infinity''::date) > a.hasta)))')
    ,('public.reembolsos(uuid)', 'case when ve.id is not null then ve.cantidad || '' de ventanilla'' end)', 'case when ve.id is not null then ve.cantidad || '' de ventanilla'' when p.canal <> ''app'' then ''Venta sin la app'' end)'),
    ('public.entradas_pagadas(uuid)', 'g.creado, e.estado = ''usada'' as entro,', 'g.creado, g.proveedor as medio, f.nacimiento, e.ingreso_en, e.estado = ''usada'' as entro,')
  ) x(fn, a, b) loop
    d := pg_get_functiondef(f.fn::regprocedure); if position(f.a in d) = 0 then raise exception 'No se pudo ajustar %', f.fn; end if; execute replace(d, f.a, f.b);
  end loop;
end $$;
revoke all on function public.central_correo_libre(text) from public, anon; revoke all on function privado.monto_texto(bigint, int, text) from public, anon, authenticated;
grant execute on function public.central_correo_libre(text) to authenticated;

/** Antes de cerrar la noche: qué queda abierto. Solo informa; la decisión es de administración. */
create function public.cierre_previo(p_noche uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin');
  return jsonb_build_object('dentro', privado.dentro(p_noche), 'ayudas', (select count(*) from public.ayudas where noche_id = p_noche and cerrada_en is null),
    'pedidos', (select count(*) from public.pedidos where noche_id = p_noche and estado in ('invitacion','pagado','preparando','listo')),
    'monto', (select coalesce(sum(g.monto), 0) from public.pagos g join public.pedidos p on p.id = g.pedido_id where p.noche_id = p_noche and p.estado in ('invitacion','pagado','preparando','listo') and g.estado = 'pagado'));
end $$;

/** Un toque de más en "Marcar devuelto" se puede corregir en el momento. */
create function public.deshacer_reembolso(p_pago uuid) returns void language plpgsql security definer set search_path = '' as $$
declare g public.pagos;
begin
  select * into g from public.pagos where id = p_pago for update; perform privado.exigir_rol(g.local_id, 'admin');
  if g.estado <> 'reembolsado' or g.devuelto_por is distinct from auth.uid() or g.devuelto_en < now() - interval '10 minutes' then raise exception 'Ya no se puede deshacer. Queda anotado como devuelto.'; end if;
  update public.pagos set estado = 'por_reembolsar', devuelto_en = null, devuelto_por = null where id = g.id;
  perform privado.anotar(g.local_id, coalesce((select noche_id from public.pedidos where id = g.pedido_id), (select noche_id from public.reservas where id = g.reserva_id), (select noche_id from public.entradas where id = g.entrada_id), (select noche_id from public.ventas_entrada where id = g.venta_entrada_id)),
    'devolucion', 'Corrigió: ese pago todavía no se devuelve', '', g.monto);
end $$;

/** Anular toda la venta, o solo algunas de sus entradas: esas pasan a una venta aparte, que es la que se anula. Devuelve los códigos que dejan de servir. */
drop function public.ventanilla_anular(uuid, text);
create function public.ventanilla_anular(p_venta uuid, p_motivo text, p_cuantas int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.ventas_entrada; k int; otra uuid;
begin
  select * into v from public.ventas_entrada where id = p_venta and origen = 'ventanilla' for update;
  perform privado.exigir_rol(v.local_id, 'caja', 'admin'); perform privado.exigir_rol_en(v.local_id, v.noche_id, 'caja', 'admin'); perform privado.exigir_motivo(p_motivo);
  if v.anulada_en is not null then raise exception 'Esta venta ya está anulada.'; end if;
  if v.creado < now() - interval '10 minutes' and not privado.tiene_rol(v.local_id, 'admin') then raise exception 'Pasaron más de 10 minutos. Pide a administración que la anule.'; end if;
  k := coalesce(p_cuantas, v.cantidad); if k not between 1 and v.cantidad then raise exception 'Esa venta tiene % entradas.', v.cantidad; end if;
  if k < v.cantidad then
    insert into public.ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio, por, creado) values (v.local_id, v.noche_id, v.origen, v.tipo, k, v.precio, v.por, v.creado) returning id into otra;
    update public.boletos set venta_id = otra where id in (select b.id from public.boletos b where b.venta_id = v.id order by b.entrada_id is not null, b.codigo desc limit k);
    update public.ventas_entrada set cantidad = v.cantidad - k where id = v.id;
    insert into public.pagos (local_id, venta_entrada_id, monto, proveedor, referencia, estado, creado, cobrado_por) select g.local_id, otra, k * v.precio, g.proveedor, g.referencia, g.estado, g.creado, g.cobrado_por from public.pagos g where g.venta_entrada_id = v.id;
    update public.pagos set monto = monto - k * v.precio where venta_entrada_id = v.id;
  else otra := v.id; end if;
  perform privado.anular_entradas(otra);
  perform privado.anotar(v.local_id, v.noche_id, 'anulacion', 'Anuló ' || k || case when k = 1 then ' entrada' else ' entradas' end || ' de ventanilla', p_motivo, k * v.precio);
  return (select coalesce(jsonb_agg(codigo order by codigo), '[]') from public.boletos where venta_id = otra);
end $$;

revoke all on function public.cierre_previo(uuid), public.deshacer_reembolso(uuid), public.ventanilla_anular(uuid, text, int) from public, anon;
grant execute on function public.cierre_previo(uuid), public.deshacer_reembolso(uuid), public.ventanilla_anular(uuid, text, int) to authenticated;

/** Todas mis entradas para noches que todavía no terminan. La pantalla principal muestra una; el resto también tiene que verse. */
create function public.mis_entradas() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('entrada_id', e.id, 'tipo', e.tipo, 'salio_en', e.salio_en, 'noche_id', n.id, 'noche', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'local_id', l.id, 'local', l.nombre, 'imagen', n.imagen, 'discreta', n.discreta,
      'lugar', privado.lugar_de(n, e.user_id), 'formato', privado.formato(l), 'dos', (select jsonb_build_object('codigo', k.codigo, 'nombre', (select p.nombre from public.codigo_usos s join public.perfiles p on p.user_id = s.user_id where s.codigo_id = k.id limit 1)) from public.codigos k where k.id = e.codigo_dos)) order by n.abre), '[]')
  from public.entradas e join public.noches n on n.id = e.noche_id join public.locales l on l.id = n.local_id
  where e.user_id = privado.yo() and e.estado <> 'pendiente_pago' and n.cerrada_en is null and n.cierra > now() $$;

/** Quien invita puede arrepentirse mientras la otra persona no responde. */
create function public.retirar_invitacion(p_pedido uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.pedidos where id = p_pedido and comprador = privado.yo() and es_invitacion and estado = 'invitacion' for update;
  if not found then raise exception 'Ya respondió, o esa invitación ya no está.'; end if;
  update public.pedidos set estado = 'anulado', motivo = 'Retiraste la invitación' where id = p_pedido;
  update public.pagos set estado = 'por_reembolsar' where pedido_id = p_pedido and estado = 'pagado';
end $$;
revoke all on function public.mis_entradas(), public.retirar_invitacion(uuid) from public, anon;
grant execute on function public.mis_entradas(), public.retirar_invitacion(uuid) to authenticated;

-- El asistente sabe que alguien pide ayuda ahora: dónde, hace cuánto y si ya van. Nunca quién es ni por qué.
do $$ declare f text; g text; begin
  f := pg_get_functiondef('public.ia_abrir(uuid, uuid)'::regprocedure);
  g := replace(f, 'jsonb_build_object(''plan'', plan))', 'jsonb_build_object(''plan'', plan, ''piden_ayuda'', case when privado.tiene_rol(p_local, ''admin'', ''seguridad'') then (select coalesce(jsonb_agg(jsonb_build_object(''zona'', coalesce(a.zona, ''sin indicar''), ''hace_minutos'', floor(extract(epoch from now() - a.creado) / 60)::int, ''alguien_va'', a.va is not null) order by a.creado), ''[]'') from public.ayudas a where a.local_id = p_local and privado.ayuda_activa(a.estado)) end))');
  if f = g then raise exception 'No se pudo ajustar ia_abrir'; end if; execute g;
end $$;

-- Con su id, el asistente también puede dejar anotado el pago de una boleta o una factura.
do $$ declare f text; g text; begin
  f := pg_get_functiondef('privado.ia_datos(uuid)'::regprocedure); g := replace(f, 'jsonb_agg(jsonb_build_object(''nombre'', d.nombre, ''tipo'', d.tipo', 'jsonb_agg(jsonb_build_object(''id'', d.id, ''nombre'', d.nombre, ''tipo'', d.tipo');
  if f = g then raise exception 'No se pudo ajustar ia_datos'; end if; execute g;
end $$;
