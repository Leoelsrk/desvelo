-- Lo que pasa una noche con gente real: rechazos, salidas y regresos, retiros sin código, errores que se deshacen y datos que se borran a tiempo.

-- 1. Puerta: rechazos con memoria, salidas y regresos ---------------------------------------------
alter table public.entradas add column salio_en timestamptz, add column alcohol_en timestamptz, add column alcohol_por uuid references auth.users on delete set null;
alter table public.boletos add column salio_en timestamptz;
alter table public.rechazos_puerta alter column entrada_id drop not null, add column boleto_id uuid references public.boletos on delete cascade, add check (num_nonnulls(entrada_id, boleto_id) = 1);
create index on public.rechazos_puerta (boleto_id);
alter table public.conteo_puerta drop constraint conteo_puerta_delta_check, add constraint conteo_puerta_delta_check check (delta <> 0 and abs(delta) <= 50);
create table public.salidas_puerta (id bigint generated always as identity primary key, noche_id uuid not null references public.noches on delete cascade, delta int not null check (delta <> 0 and abs(delta) <= 50), por uuid references auth.users on delete set null, creado timestamptz not null default now());
create index on public.salidas_puerta (noche_id);
alter table public.salidas_puerta enable row level security; -- solo se toca con puerta_salidas()

create function privado.fuera(p_noche uuid) returns int language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.entradas where noche_id = p_noche and estado = 'usada' and salio_en is not null)::int
    + (select count(*) from public.boletos b left join public.entradas e on e.id = b.entrada_id where b.noche_id = p_noche and b.salio_en is not null and not b.anulado and e.estado is distinct from 'usada')::int
    + (select coalesce(sum(delta), 0) from public.salidas_puerta where noche_id = p_noche)::int;
$$;
/** Cuántas personas hay ahora: las que entraron menos las que salieron. */
create function privado.dentro(p_noche uuid) returns int language sql stable security definer set search_path = '' as $$
  select greatest(privado.con_app(p_noche) + privado.sin_app(p_noche) - privado.fuera(p_noche), 0);
$$;
create function privado.rechazo_de(p_entrada uuid, p_boleto uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('motivo', r.motivo, 'cuando', r.creado) from public.rechazos_puerta r where r.entrada_id = p_entrada or r.boleto_id = p_boleto order by r.creado desc limit 1;
$$;

create or replace function privado.adentro(p_user uuid) returns public.entradas language sql stable security definer set search_path = '' as $$
  select e.* from public.entradas e join public.noches n on n.id = e.noche_id
  where e.user_id = p_user and e.estado = 'usada' and e.salio_en is null and privado.vigente(n)
  order by e.ingreso_en desc limit 1;
$$;

do $$ declare d text; r text[];
begin
  d := pg_get_functiondef('privado.visible(uuid,uuid,uuid)'::regprocedure);
  foreach r slice 1 in array array[['em.estado = ''usada''', 'em.estado = ''usada'' and em.salio_en is null'], ['eo.estado = ''usada''', 'eo.estado = ''usada'' and eo.salio_en is null']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.mi_noche_base()'::regprocedure);
  foreach r slice 1 in array array[['adentro := e.estado = ''usada'' and', 'adentro := e.estado = ''usada'' and e.salio_en is null and'], ['''adentro'', adentro,', '''adentro'', adentro, ''salio_en'', e.salio_en,']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.puerta_estado_base(uuid)'::regprocedure);
  foreach r slice 1 in array array[['''sin_app'', privado.sin_app(n.id),', '''sin_app'', privado.sin_app(n.id), ''adentro'', privado.dentro(n.id), ''fuera'', privado.fuera(n.id), ''fuera_sin_app'', (select coalesce(sum(delta), 0) from public.salidas_puerta where noche_id = n.id),']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.resumen_noche(uuid)'::regprocedure);
  foreach r slice 1 in array array[['return privado.metricas(n) || jsonb_build_object(', 'return privado.metricas(n) || jsonb_build_object(''adentro'', privado.dentro(n.id), ''fuera'', privado.fuera(n.id), ''rechazos'', (select coalesce(jsonb_agg(jsonb_build_object(''motivo'', x.motivo, ''n'', x.n) order by x.n desc, x.motivo), ''[]'') from (select q.motivo, count(*) as n from public.rechazos_puerta q left join public.entradas e on e.id = q.entrada_id left join public.boletos b on b.id = q.boleto_id where n.id in (e.noche_id, b.noche_id) group by 1) x),']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.mis_locales()'::regprocedure);
  foreach r slice 1 in array array[['''adentro'', privado.con_app(h.id) + privado.sin_app(h.id)', '''adentro'', privado.dentro(h.id)']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.ventanilla_estado(uuid)'::regprocedure);
  foreach r slice 1 in array array[['case when privado.vigente(n) then privado.con_app(n.id) + privado.sin_app(n.id) end', 'case when privado.vigente(n) then privado.dentro(n.id) end']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.ventanilla_vender(uuid,uuid,integer,integer,text,uuid,boolean,text)'::regprocedure);
  foreach r slice 1 in array array[['privado.con_app(n.id) + privado.sin_app(n.id))', 'privado.dentro(n.id))']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.mover_receta(uuid,integer)'::regprocedure);
  foreach r slice 1 in array array[['Venta manual anulada', 'Entrega o venta anulada']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  -- La edad se comprueba también en la base: la pantalla sola no basta.
  d := pg_get_functiondef('privado.puerta_confirmar_base(uuid)'::regprocedure);
  foreach r slice 1 in array array[['  dentro := privado.con_app(n.id) + privado.sin_app(n.id);' || chr(10), '  if exists (select 1 from public.perfiles where user_id = e.user_id and nacimiento > (now() at time zone l.zona_horaria)::date - make_interval(years => l.edad_entrada)) then raise exception ''No cumple % años. No puede entrar.'', l.edad_entrada; end if;' || chr(10)], ['dentro int; ', ''], ['''ingresados'', privado.con_app(n.id) + privado.sin_app(n.id)', '''ingresados'', privado.dentro(n.id)']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.puerta_escanear_base(text)'::regprocedure);
  foreach r slice 1 in array array[['    raise exception ''Esta entrada ya se usó a las %.'', to_char(e.ingreso_en at time zone privado.zona(n.local_id), ''HH24:MI'');', '    return jsonb_build_object(''usada'', true, ''entrada_id'', e.id, ''ingreso_en'', e.ingreso_en, ''salio_en'', e.salio_en, ''nombre'', (select nombre from public.perfiles where user_id = e.user_id), ''nacimiento'', (select nacimiento from public.perfiles where user_id = e.user_id), ''suspendido'', privado.suspendido(n.local_id, e.user_id));'],
    ['''ya_entro'', (select', '''rechazo'', privado.rechazo_de(e.id, null), ''ya_entro'', (select']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.puerta_boleto(uuid,text)'::regprocedure);
  foreach r slice 1 in array array[['  if b.usado_en is not null then raise', '  if b.usado_en is not null and not exists (select 1 from public.entradas where id = b.entrada_id and estado = ''usada'') then return jsonb_build_object(''usada'', true, ''boleto_id'', b.id, ''ingreso_en'', b.usado_en, ''salio_en'', b.salio_en); end if;' || chr(10) || '  if b.usado_en is not null then raise'],
    ['''nombre'', f.nombre,', '''nombre'', f.nombre, ''rechazo'', privado.rechazo_de(null, b.id),']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
end $$;

-- Una entrada ya rechazada no pasa por descuido: hay que decir que se vuelve a revisar.
drop function public.puerta_confirmar(uuid);
create function public.puerta_confirmar(p_entrada uuid, p_pese boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare d jsonb; r jsonb := privado.rechazo_de(p_entrada, null);
begin
  if r is not null and p_pese is not true then
    perform privado.exigir_rol((select n.local_id from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada), 'recepcion', 'admin');
    raise exception 'La puerta ya rechazó esta entrada: %.', lower(r->>'motivo');
  end if;
  d := privado.puerta_confirmar_base(p_entrada);
  update public.reservas r set estado = 'llego', llego_en = now() from public.entradas e where e.id = p_entrada and r.id = (privado.reserva_de(e.noche_id, e.user_id)).id and r.estado = 'confirmada';
  return d || jsonb_build_object('mesa', privado.mesa_de_entrada(p_entrada));
end $$;

drop function public.puerta_boleto_entra(uuid);
create function public.puerta_boleto_entra(p_boleto uuid, p_pese boolean default false) returns int language plpgsql security definer set search_path = '' as $$
declare b public.boletos; n public.noches; r jsonb := privado.rechazo_de(null, p_boleto);
begin
  select * into b from public.boletos where id = p_boleto for update; select * into n from public.noches where id = b.noche_id;
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no está abierta.'; end if;
  if b.anulado then raise exception 'Esta entrada está anulada.'; end if;
  if b.usado_en is not null then raise exception 'Esta entrada ya se usó.'; end if;
  if r is not null and p_pese is not true then raise exception 'La puerta ya rechazó esta entrada: %.', lower(r->>'motivo'); end if;
  update public.boletos set usado_en = now(), usado_por = auth.uid() where id = b.id;
  return privado.dentro(n.id);
end $$;

drop function public.puerta_rechazar(uuid, text);
create function public.puerta_rechazar(p_entrada uuid default null, p_motivo text default null, p_boleto uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare l uuid;
begin
  select n.local_id into l from public.noches n where n.id = coalesce((select noche_id from public.entradas where id = p_entrada), (select noche_id from public.boletos where id = p_boleto));
  perform privado.exigir_rol(l, 'recepcion', 'admin');
  if length(trim(coalesce(p_motivo, ''))) = 0 then raise exception 'Indica el motivo.'; end if;
  insert into public.rechazos_puerta (entrada_id, boleto_id, motivo, por) values (p_entrada, case when p_entrada is null then p_boleto end, trim(p_motivo), auth.uid());
  update public.entradas set escaneada_en = null where id = p_entrada;
end $$;

/** Alguien con entrada sale o vuelve. Mientras está afuera no aparece en la app. */
create function public.puerta_paso(p_vuelve boolean, p_entrada uuid default null, p_boleto uuid default null) returns int language plpgsql security definer set search_path = '' as $$
declare n public.noches; k int;
begin
  select * into n from public.noches where id = coalesce((select noche_id from public.entradas where id = p_entrada), (select noche_id from public.boletos where id = p_boleto));
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no está abierta.'; end if;
  if p_entrada is not null then
    update public.entradas set salio_en = case when p_vuelve then null else now() end where id = p_entrada and estado = 'usada' and (salio_en is not null) = p_vuelve;
  else
    update public.boletos set salio_en = case when p_vuelve then null else now() end where id = p_boleto and usado_en is not null and (salio_en is not null) = p_vuelve;
  end if;
  get diagnostics k = row_count;
  if k = 0 then raise exception '%', case when p_vuelve then 'Esta persona ya figura adentro.' else 'Esta persona ya figura afuera.' end; end if;
  return privado.dentro(n.id);
end $$;

/** Salidas y regresos de quienes entraron sin la app. Se cuentan con un toque. */
create function public.puerta_salidas(p_local uuid, p_vuelve boolean default false, p_cantidad int default 1) returns int language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); k int := least(greatest(coalesce(p_cantidad, 1), 1), 50); van int;
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  perform 1 from public.noches where id = n.id for update;
  select coalesce(sum(delta), 0) into van from public.salidas_puerta where noche_id = n.id;
  if p_vuelve and van < k then raise exception 'No hay tantas personas afuera sin la app.'; end if;
  if not p_vuelve and van + k > privado.sin_app(n.id) then raise exception 'No hay tantas personas adentro sin la app.'; end if;
  insert into public.salidas_puerta (noche_id, delta, por) values (n.id, case when p_vuelve then -k else k end, auth.uid());
  return privado.dentro(n.id);
end $$;

drop function public.puerta_sin_app(uuid, boolean);
create function public.puerta_sin_app(p_local uuid, p_corregir boolean default false, p_cantidad int default 1) returns int language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); k int := least(greatest(coalesce(p_cantidad, 1), 1), 50);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  perform 1 from public.noches where id = n.id for update; -- los toques se suman de a uno
  if p_corregir and (select coalesce(sum(delta), 0) from public.conteo_puerta where noche_id = n.id) < k then raise exception 'No hay personas sin la app para descontar.'; end if;
  insert into public.conteo_puerta (noche_id, delta, por) values (n.id, case when p_corregir then -k else k end, auth.uid());
  return privado.sin_app(n.id);
end $$;

-- 2. Barra: un toque, un pedido; retiro sin código; deshacer; alcohol en pausa ---------------------
alter table public.pedidos add column entrega_como text check (entrega_como in ('codigo','clave','identidad','vale'));

/** Cuatro cifras que cambian con el código. Sirven cuando la cámara no lee. */
create function privado.clave_retiro(p public.pedidos, p_atras int default 0) returns text language sql stable security definer set search_path = '' as $$
  select lpad(((('x' || left(privado.firmar('clave.' || p.id || '.' || p.retiro_nonce || '.' || (floor(extract(epoch from now()) / 300)::bigint - p_atras)), 7))::bit(28)::int) % 10000)::text, 4, '0');
$$;

create or replace function public.qr_retiro(p_pedido uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare p public.pedidos; t text;
begin
  select * into p from public.pedidos where id = p_pedido and retira = privado.yo() and estado = 'listo';
  if p.id is null then raise exception 'El código aparece cuando el pedido está listo.'; end if;
  t := 'DP2.' || p.id || '.' || p.retiro_nonce || '.' || floor(extract(epoch from now()) / 300)::bigint;
  return t || '.' || privado.firmar(t);
end $$;
create function public.retiro(p_pedido uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('qr', public.qr_retiro(p_pedido), 'clave', (select privado.clave_retiro(p) from public.pedidos p where p.id = p_pedido));
$$;

create function privado.sin_alcohol(p public.pedidos) returns boolean language sql stable security definer set search_path = '' as $$
  select p.retira is not null and exists (select 1 from public.entradas where noche_id = p.noche_id and user_id = p.retira and alcohol_bloqueado) and exists (select 1 from public.pedido_items where pedido_id = p.id and con_alcohol);
$$;

create function privado.entregar(p public.pedidos, p_como text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.reglas_likes; ganados int; k int := 0;
begin
  if p.estado = 'entregado' then raise exception 'El pedido #% ya se entregó a las %.', p.codigo, to_char(p.entregado_en at time zone privado.zona(p.local_id), 'HH24:MI'); end if;
  if p.estado <> 'listo' then raise exception 'El pedido #% no está listo para retirar.', p.codigo; end if;
  if privado.sin_alcohol(p) then raise exception 'El pedido #% lleva alcohol y esta persona lo tiene en pausa. Recházalo para que se le devuelva, o quita la pausa.', p.codigo; end if;
  if p.retira is not null then
    perform 1 from public.entradas where noche_id = p.noche_id and user_id = p.retira for update;
    select * into r from public.reglas_likes where local_id = p.local_id;
    select coalesce(sum(cantidad), 0) into ganados from public.likes_movimientos where noche_id = p.noche_id and user_id = p.retira and tipo = 'pedido';
    k := greatest(least(r.pedido + p.likes_bono, r.tope - ganados), 0); -- por pedido, nunca por unidad ni por alcohol
    insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad, ref) values (p.noche_id, p.retira, 'pedido', k, p.id);
  end if;
  perform privado.mover_receta(p.id, -1);
  update public.pedidos set estado = 'entregado', entregado_en = now(), entregado_por = auth.uid(), likes_dados = k, entrega_como = p_como where id = p.id;
  return jsonb_build_object('pedido_id', p.id, 'codigo', p.codigo, 'cliente', (select nombre from public.perfiles where user_id = p.retira), 'likes', k,
    'items', (select jsonb_agg(jsonb_build_object('nombre', nombre, 'cantidad', cantidad)) from public.pedido_items where pedido_id = p.id));
end $$;

create or replace function public.barra_entregar(p_qr text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare q text[] := string_to_array(trim(coalesce(p_qr, '')), '.'); p public.pedidos;
begin
  if cardinality(q) <> 5 or q[1] <> 'DP2' or q[2] !~ '^[0-9a-f-]{36}$' or q[4] !~ '^[0-9]{1,12}$' or q[5] <> privado.firmar(q[1] || '.' || q[2] || '.' || q[3] || '.' || q[4]) then
    raise exception 'Este código no es de un pedido de Desvelo.';
  end if;
  select * into p from public.pedidos where id = q[2]::uuid for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.retiro_nonce <> q[3] then raise exception 'Este código ya no es válido.'; end if;
  -- Primero lo que ya pasó con el pedido: es más útil que decir que el código venció.
  if p.estado = 'listo' and floor(extract(epoch from now()) / 300)::bigint - q[4]::bigint not between 0 and 1 then raise exception 'El código venció. Pide que lo muestre en la app, no en una captura.'; end if;
  return privado.entregar(p, 'codigo');
end $$;

/** Cuando la cámara no lee: con las 4 cifras de la app, o revisando el documento si no tiene teléfono. */
create function public.barra_entregar_mano(p_pedido uuid, p_clave text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.canal = 'manual' then raise exception 'Este pedido se entrega por su número.'; end if;
  if p_clave is not null and trim(p_clave) not in (privado.clave_retiro(p), privado.clave_retiro(p, 1)) then raise exception 'Esa clave no es del pedido #%.', p.codigo; end if;
  return privado.entregar(p, case when p_clave is null then 'identidad' else 'clave' end);
end $$;

/** Se entregó el que no era. Vuelve a «Listos», con su inventario y sus likes como estaban. */
create function public.barra_deshacer(p_pedido uuid) returns int language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado <> 'entregado' or p.entrega_como is null then raise exception 'Este pedido no se puede volver atrás.'; end if;
  if p.entregado_en < now() - interval '10 minutes' then raise exception 'Pasaron más de 10 minutos desde la entrega.'; end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerró.'; end if;
  delete from public.likes_movimientos where noche_id = p.noche_id and tipo = 'pedido' and ref = p.id;
  perform privado.mover_receta(p.id, 1);
  update public.pedidos set estado = 'listo', entregado_en = null, entregado_por = null, entrega_como = null, likes_dados = 0 where id = p.id;
  return p.codigo;
end $$;

create or replace function public.barra_entregar_vale(p_pedido uuid) returns int language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  perform privado.entregar(p, 'vale'); return p.codigo;
end $$;

drop function public.barra_avanzar(uuid);
create function public.barra_avanzar(p_pedido uuid, p_desde text default null) returns text language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p_desde is not null and p.estado <> p_desde then return p.estado; end if; -- el segundo toque no avanza dos veces
  if p.estado in ('pagado','preparando') and privado.sin_alcohol(p) then raise exception 'El pedido #% lleva alcohol y esta persona lo tiene en pausa. Recházalo para que se le devuelva, o quita la pausa.', p.codigo; end if;
  if p.estado = 'pagado' then
    update public.pedidos set estado = 'preparando' where id = p.id; return 'preparando';
  elsif p.estado = 'preparando' then
    update public.pedidos set estado = 'listo', listo_en = now() where id = p.id; return 'listo';
  end if;
  raise exception 'Este pedido no se puede avanzar. Para entregarlo, escanea el QR de retiro.';
end $$;

/** Pausar o devolver la venta de alcohol a una persona, por esta noche. */
create function public.barra_alcohol(p_entrada uuid, p_pausar boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select n.local_id from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada), 'barra', 'admin');
  update public.entradas set alcohol_bloqueado = p_pausar, alcohol_en = case when p_pausar then now() end, alcohol_por = case when p_pausar then auth.uid() end where id = p_entrada and estado = 'usada';
end $$;

do $$ declare d text; r text[];
begin
  d := pg_get_functiondef('public.barra_rechazar(uuid,text,boolean)'::regprocedure);
  foreach r slice 1 in array array[['set alcohol_bloqueado = true where', 'set alcohol_bloqueado = true, alcohol_en = now(), alcohol_por = auth.uid() where']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.barra_cola(uuid)'::regprocedure);
  foreach r slice 1 in array array[['''con_alcohol'', (select', '''pausado'', privado.sin_alcohol(p), ''con_alcohol'', (select'],
    ['    ''bajo_minimo'', (select', '    ''pausados'', (select coalesce(jsonb_agg(jsonb_build_object(''entrada_id'', e.id, ''nombre'', f.nombre, ''desde'', e.alcohol_en, ''por'', privado.nombre_equipo(p_local, e.alcohol_por)) order by e.alcohol_en desc), ''[]'') from public.entradas e join public.perfiles f on f.user_id = e.user_id where e.noche_id = n.id and e.alcohol_bloqueado),
    ''entregados'', (select coalesce(jsonb_agg(to_jsonb(x) order by x.entregado_en desc), ''[]'') from (select p.id, p.codigo, p.entregado_en, p.entrega_como as como, coalesce(c.nombre, ''sin app'') as cliente, (select string_agg(i.cantidad || '' '' || i.nombre, '', '' order by i.id) from public.pedido_items i where i.pedido_id = p.id) as items
      from public.pedidos p left join public.perfiles c on c.user_id = p.retira where p.noche_id = n.id and p.estado = ''entregado'' and p.entrega_como is not null and p.entregado_en > now() - interval ''10 minutes'' order by p.entregado_en desc limit 6) x),
    ''bajo_minimo'', (select']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
end $$;

-- 3. Personas: suspensión que no se borra con la cuenta, género, limpieza y copia de los datos -----
alter table public.denuncias add column huella text, add column sobre_nombre text, add column sobre_fotos text[] not null default '{}';
create table public.suspensiones_huella (local_id uuid not null references public.locales on delete cascade, huella text not null, creado timestamptz not null default now(), primary key (local_id, huella));
alter table public.suspensiones_huella enable row level security; -- no guarda el teléfono: solo una marca que no se puede leer
alter table public.perfiles add column genero_en timestamptz;

create function privado.huella(p_user uuid) returns text language sql stable security definer set search_path = '' as $$
  select privado.firmar('persona.' || coalesce(nullif(phone, ''), email)) from auth.users where id = p_user;
$$;
create function privado.volver_a_suspender() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.suspensiones (local_id, user_id) select h.local_id, new.user_id from public.suspensiones_huella h where h.huella = privado.huella(new.user_id) on conflict do nothing;
  return new;
end $$;
create trigger volver_a_suspender after insert on public.perfiles for each row execute function privado.volver_a_suspender();

create or replace function public.eliminar_cuenta() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); h text := privado.huella(u);
begin
  if exists (select 1 from public.equipo where user_id = u and activo) then
    raise exception 'Esta cuenta es del equipo de un local. Pide a administración que la elimine.';
  end if;
  insert into public.suspensiones_huella (local_id, huella) select local_id, h from public.suspensiones where user_id = u on conflict do nothing;
  update public.denuncias d set huella = h, sobre_nombre = (select nombre from public.perfiles where user_id = u),
      sobre_fotos = array(select f.ruta from public.fotos f where f.user_id = u and (f.tipo = 'galeria' or f.noche_id = d.noche_id)) where d.sobre = u and d.estado = 'abierta';
  update public.fotos set retirada_en = coalesce(retirada_en, now()) where user_id = u;
  perform privado.soltar_reserva(r.id, now() <= r.devuelve_hasta) from public.reservas r join public.noches n on n.id = r.noche_id where r.user_id = u and r.estado in ('pendiente_pago','confirmada') and n.cerrada_en is null and n.cierra > now();
  update public.reservas set nombre = 'Cuenta eliminada', telefono = null, nota = '' where user_id = u;
  delete from auth.users where id = u; -- borra perfil, likes, matches y mensajes; las ventas quedan anónimas
end $$;

create or replace function public.resolver_denuncia(p_denuncia uuid, p_suspender boolean) returns void language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia for update;
  perform privado.exigir_rol(d.local_id, 'admin');
  update public.denuncias set estado = case when p_suspender then 'suspendida' else 'descartada' end, resuelta_por = auth.uid(), sobre_fotos = '{}' where id = d.id;
  if p_suspender and d.sobre is not null then insert into public.suspensiones (local_id, user_id) values (d.local_id, d.sobre) on conflict do nothing;
  elsif p_suspender and d.huella is not null then
    insert into public.suspensiones_huella (local_id, huella) values (d.local_id, d.huella) on conflict do nothing;
    insert into public.suspensiones (local_id, user_id) select d.local_id, f.user_id from public.perfiles f where privado.huella(f.user_id) = d.huella on conflict do nothing;
  end if;
end $$;
create or replace function public.levantar_suspension(p_denuncia uuid) returns void language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia;
  perform privado.exigir_rol(d.local_id, 'admin');
  delete from public.suspensiones where local_id = d.local_id and user_id = d.sobre;
  delete from public.suspensiones_huella where local_id = d.local_id and huella = coalesce(d.huella, privado.huella(d.sobre));
end $$;

do $$ declare d text; r text[];
begin
  d := pg_get_functiondef('public.moderacion(uuid)'::regprocedure);
  foreach r slice 1 in array array[['''sobre'', so.nombre,', '''sobre'', coalesce(so.nombre, d.sobre_nombre), ''borrada'', d.sobre is null and d.huella is not null,'],
    ['d.sobre is not null and privado.suspendido(p_local, d.sobre)', '(d.sobre is not null and privado.suspendido(p_local, d.sobre) or exists (select 1 from public.suspensiones_huella h where h.local_id = p_local and h.huella = d.huella))'],
    ['case when d.estado = ''abierta'' then (select', 'case when cardinality(d.sobre_fotos) > 0 then to_jsonb(d.sobre_fotos) when d.estado = ''abierta'' then (select']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.tarea_fotos_por_borrar()'::regprocedure);
  foreach r slice 1 in array array[['where d.sobre = f.user_id and', 'where (d.sobre = f.user_id or f.ruta = any(d.sobre_fotos)) and'], ['(f.tipo = ''galeria'' or', '(f.ruta = any(d.sobre_fotos) or f.tipo = ''galeria'' or']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  -- Cambiar de género varias veces en una noche permite deducir a quién quiere ver cada persona.
  d := pg_get_functiondef('public.guardar_sensibles(text,text,text,boolean)'::regprocedure);
  foreach r slice 1 in array array[['  update public.perfiles set situacion = p_situacion, genero = p_genero, mostrar = p_mostrar where',
    '  if p_genero is not null and exists (select 1 from public.perfiles f where f.user_id = u and f.genero is distinct from p_genero and f.genero_en > now() - interval ''12 hours'') and (privado.adentro(u)).id is not null then raise exception ''Ya elegiste tu género esta noche. Puedes cambiarlo cuando termine.''; end if;' || chr(10) || '  update public.perfiles set situacion = p_situacion, mostrar = p_mostrar, genero_en = case when p_genero is not null and genero is distinct from p_genero then now() else genero_en end, genero = p_genero where']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.tarea_cerrar_vencidas()'::regprocedure);
  foreach r slice 1 in array array[['  return k;', '  perform privado.borrar_a_tiempo();' || chr(10) || '  return k;']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
end $$;

/** Los plazos que promete la política de privacidad. Si cambian aquí, cambian allá. */
create function privado.borrar_a_tiempo() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mensajes q using public.matches m, public.noches n where m.id = q.match_id and n.id = m.noche_id and n.cierra < now() - interval '30 days';
  delete from public.pases p using public.noches n where n.id = p.noche_id and n.cierra < now() - interval '30 days';
  delete from public.likes k using public.noches n where n.id = k.noche_id and n.cierra < now() - interval '12 months';
  delete from public.matches m using public.noches n where n.id = m.noche_id and n.cierra < now() - interval '12 months';
  update public.denuncias set mensajes = '[]', detalle = null where creado < now() - interval '12 months' and (mensajes <> '[]' or detalle is not null);
  update public.denuncias set sobre_fotos = '{}' where cardinality(sobre_fotos) > 0 and creado < now() - interval '7 days';
  update public.ayudas set nota = null where creado < now() - interval '12 months' and nota is not null;
  delete from public.suspensiones_huella where creado < now() - interval '24 months';
end $$;

create function public.corregir_nacimiento(p_fecha date) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if exists (select 1 from public.entradas where user_id = u and estado = 'usada') then raise exception 'La puerta ya revisó tu fecha con tu documento. Si está mal, pide al local que lo vea contigo.'; end if;
  if p_fecha is null or privado.edad(p_fecha) > 110 then raise exception 'Revisa tu fecha de nacimiento.'; end if;
  if privado.edad(p_fecha) < 18 then raise exception 'Desvelo es solo para mayores de 18 años.'; end if;
  update public.perfiles set nacimiento = p_fecha where user_id = u;
end $$;

/** Todo lo que guardamos de una persona, para que se lo lleve. */
create function public.mis_datos() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  return jsonb_build_object('generado', now(), 'telefono', (select phone from auth.users where id = u),
    'perfil', (select to_jsonb(p) - 'user_id' from public.perfiles p where p.user_id = u),
    'consentimientos', (select coalesce(jsonb_agg(jsonb_build_object('tipo', c.tipo, 'aceptado', c.aceptado_en, 'retirado', c.revocado_en, 'texto', c.texto) order by c.aceptado_en), '[]') from public.consentimientos c where c.user_id = u),
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('tipo', f.tipo, 'subida', f.creado, 'retirada', f.retirada_en) order by f.creado), '[]') from public.fotos f where f.user_id = u),
    'entradas', (select coalesce(jsonb_agg(jsonb_build_object('noche', n.nombre, 'local', l.nombre, 'fecha', n.abre, 'tipo', e.tipo, 'ingreso', e.ingreso_en) order by n.abre), '[]') from public.entradas e join public.noches n on n.id = e.noche_id join public.locales l on l.id = n.local_id where e.user_id = u),
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('fecha', p.creado, 'total', p.total, 'estado', p.estado, 'productos', (select string_agg(i.cantidad || ' ' || i.nombre, ', ') from public.pedido_items i where i.pedido_id = p.id)) order by p.creado), '[]') from public.pedidos p where p.comprador = u),
    'reservas', (select coalesce(jsonb_agg(jsonb_build_object('fecha', r.creado, 'personas', r.personas, 'nombre', r.nombre, 'telefono', r.telefono, 'nota', r.nota, 'estado', r.estado) order by r.creado), '[]') from public.reservas r where r.user_id = u),
    'likes_dados', (select count(*) from public.likes k where k.de = u), 'matches', (select count(*) from public.matches m where u in (m.a, m.b)),
    'mensajes_enviados', (select coalesce(jsonb_agg(jsonb_build_object('fecha', q.creado, 'texto', q.texto) order by q.id), '[]') from public.mensajes q where q.de = u),
    'denuncias_hechas', (select coalesce(jsonb_agg(jsonb_build_object('fecha', d.creado, 'motivo', d.motivo, 'detalle', d.detalle, 'estado', d.estado) order by d.creado), '[]') from public.denuncias d where d.de = u),
    'pedidos_de_ayuda', (select coalesce(jsonb_agg(jsonb_build_object('fecha', a.creado, 'motivo', a.motivo) order by a.creado), '[]') from public.ayudas a where a.user_id = u));
end $$;

revoke execute on function privado.fuera(uuid), privado.dentro(uuid), privado.rechazo_de(uuid, uuid), privado.clave_retiro(public.pedidos, int), privado.sin_alcohol(public.pedidos), privado.entregar(public.pedidos, text), privado.huella(uuid), privado.volver_a_suspender(), privado.borrar_a_tiempo(),
  public.puerta_confirmar(uuid, boolean), public.puerta_boleto_entra(uuid, boolean), public.puerta_rechazar(uuid, text, uuid), public.puerta_paso(boolean, uuid, uuid), public.puerta_salidas(uuid, boolean, int), public.puerta_sin_app(uuid, boolean, int),
  public.retiro(uuid), public.barra_entregar_mano(uuid, text), public.barra_deshacer(uuid), public.barra_avanzar(uuid, text), public.barra_alcohol(uuid, boolean), public.mis_datos(), public.corregir_nacimiento(date) from public, anon, authenticated;
grant execute on function public.puerta_confirmar(uuid, boolean), public.puerta_boleto_entra(uuid, boolean), public.puerta_rechazar(uuid, text, uuid), public.puerta_paso(boolean, uuid, uuid), public.puerta_salidas(uuid, boolean, int), public.puerta_sin_app(uuid, boolean, int),
  public.retiro(uuid), public.barra_entregar_mano(uuid, text), public.barra_deshacer(uuid), public.barra_avanzar(uuid, text), public.barra_alcohol(uuid, boolean), public.mis_datos(), public.corregir_nacimiento(date) to authenticated;
