-- Control del local: quién hizo qué, eventos que se cancelan, preventa a la vista, cobros que vencen y comisiones.

-- 1. Registro. Lo escribe solo la base y nadie lo puede editar ni borrar desde el portal.
create table public.registro (
  id bigint generated always as identity primary key,
  local_id uuid not null references public.locales(id) on delete cascade,
  noche_id uuid references public.noches(id) on delete set null,
  quien uuid, clase text not null check (clase in ('anulacion','devolucion','evento','equipo','mesa','inventario')),
  que text not null, motivo text not null default '', monto int, creado timestamptz not null default now());
create index on public.registro (local_id, creado desc);
create index on public.registro (noche_id);
alter table public.registro enable row level security;
revoke all on public.registro from anon, authenticated;

create function privado.anotar(p_local uuid, p_noche uuid, p_clase text, p_que text, p_motivo text default '', p_monto int default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.registro (local_id, noche_id, quien, clase, que, motivo, monto) values (p_local, p_noche, auth.uid(), p_clase, left(p_que, 300), left(coalesce(trim(p_motivo), ''), 200), p_monto) $$;

create function privado.exigir_motivo(p_motivo text) returns void language plpgsql immutable set search_path = '' as $$
begin if length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escribe el motivo.'; end if; end $$;

create function public.registro_local(p_local uuid, p_clase text default null, p_antes bigint default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]') from (
    select r.id, r.clase, r.que, r.motivo, r.monto, r.creado, n.nombre as noche, coalesce(privado.nombre_equipo(r.local_id, r.quien), case when r.quien is null then 'Automático' else 'Alguien que ya no está' end) as quien
    from public.registro r left join public.noches n on n.id = r.noche_id
    where r.local_id = p_local and (p_clase is null or r.clase = p_clase) and (p_antes is null or r.id < p_antes) order by r.id desc limit 60) x);
end $$;

-- 2. Anular y devolver: siempre con motivo y con nombre.
alter table public.pagos add devuelto_en timestamptz, add devuelto_por uuid;
create function privado.fechar_devolucion() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'reembolsado' and old.estado <> 'reembolsado' then new.devuelto_en := now(); new.devuelto_por := auth.uid(); end if;
  return new;
end $$;
create trigger fechar_devolucion before update of estado on public.pagos for each row execute function privado.fechar_devolucion();

drop function public.anular_venta_manual(uuid);
create function public.anular_venta_manual(p_pedido uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'caja', 'admin'); perform privado.exigir_motivo(p_motivo);
  if p.estado not in ('entregado','pagado','preparando','listo') then raise exception 'Esta venta ya está anulada.'; end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerró.'; end if;
  if p.creado < now() - interval '10 minutes' and not privado.tiene_rol(p.local_id, 'admin') then raise exception 'Pasaron más de 10 minutos. Pide a administración que la anule.'; end if;
  update public.pedidos set estado = 'anulado', motivo = trim(p_motivo) where id = p.id;
  update public.pagos set estado = 'reembolsado' where pedido_id = p.id;
  if p.estado = 'entregado' then perform privado.mover_receta(p.id, 1); end if;
  perform privado.anotar(p.local_id, p.noche_id, 'anulacion', 'Anuló la venta #' || p.codigo || case when p.estado = 'entregado' then ', que ya estaba entregada' else '' end, p_motivo, p.total);
end $$;

drop function public.ventanilla_anular(uuid);
create function public.ventanilla_anular(p_venta uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.ventas_entrada;
begin
  select * into v from public.ventas_entrada where id = p_venta and origen = 'ventanilla' for update;
  perform privado.exigir_rol(v.local_id, 'caja', 'admin'); perform privado.exigir_motivo(p_motivo);
  if v.anulada_en is not null then raise exception 'Esta venta ya está anulada.'; end if;
  if v.creado < now() - interval '10 minutes' and not privado.tiene_rol(v.local_id, 'admin') then raise exception 'Pasaron más de 10 minutos. Pide a administración que la anule.'; end if;
  perform privado.anular_entradas(v.id);
  perform privado.anotar(v.local_id, v.noche_id, 'anulacion', 'Anuló ' || v.cantidad || case when v.cantidad = 1 then ' entrada' else ' entradas' end || ' de ventanilla', p_motivo, v.cantidad * v.precio);
end $$;

create or replace function public.marcar_reembolsado(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.pagos;
begin
  select * into g from public.pagos where id = p_pago for update; perform privado.exigir_rol(g.local_id, 'admin');
  if g.estado <> 'por_reembolsar' then return; end if;
  update public.pagos set estado = 'reembolsado' where id = g.id;
  perform privado.anotar(g.local_id, coalesce((select noche_id from public.pedidos where id = g.pedido_id), (select noche_id from public.reservas where id = g.reserva_id), (select noche_id from public.entradas where id = g.entrada_id), (select noche_id from public.ventas_entrada where id = g.venta_entrada_id)),
    'devolucion', 'Marcó como devuelto un pago', '', g.monto);
end $$;

-- Un pedido que se entregó sin marcarlo quedaba «por devolver» al cerrar, y el local perdía el trago y la plata.
create function public.reembolso_no_va(p_pago uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.pagos; p public.pedidos;
begin
  select * into g from public.pagos where id = p_pago for update; perform privado.exigir_rol(g.local_id, 'admin'); perform privado.exigir_motivo(p_motivo);
  select * into p from public.pedidos where id = g.pedido_id for update;
  if g.estado <> 'por_reembolsar' or p.id is null or p.estado <> 'anulado' or p.pagado_en is null or p.motivo is distinct from 'El local cerró antes del retiro' then raise exception 'Solo se puede corregir un pedido que quedó sin retirar al cierre.'; end if;
  update public.pagos set estado = 'pagado' where id = g.id;
  update public.pedidos set estado = 'entregado', entregado_en = (select least(now(), cerrada_en) from public.noches where id = p.noche_id), entregado_por = auth.uid(), motivo = null where id = p.id;
  perform privado.mover_receta(p.id, -1);
  perform privado.anotar(g.local_id, p.noche_id, 'devolucion', 'Corrigió el pedido #' || p.codigo || ': sí se entregó y no se devuelve', p_motivo, g.monto);
end $$;

create or replace function public.reembolsos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'monto', g.monto, 'estado', g.estado, 'proveedor', g.proveedor, 'referencia', g.referencia, 'codigo', p.codigo, 'mesa', m.nombre,
      'motivo', case when n.cancelada_en is not null then 'Evento cancelado: ' || n.nombre when rv.id is not null then 'Reserva de mesa cancelada' when g.venta_entrada_id is not null then 'Venta de ventanilla anulada' else p.motivo end,
      'sin_retirar', p.estado = 'anulado' and p.pagado_en is not null and p.motivo = 'El local cerró antes del retiro',
      'nombre', coalesce(rv.nombre, pf.nombre, case when ve.id is not null then ve.cantidad || ' de ventanilla' end), 'creado', g.creado, 'devuelto_en', g.devuelto_en, 'devuelto_por', privado.nombre_equipo(p_local, g.devuelto_por)) order by g.estado, g.creado desc), '[]')
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.perfiles pf on pf.user_id = g.user_id left join public.reservas rv on rv.id = g.reserva_id left join public.mesas m on m.id = rv.mesa_id
      left join public.ventas_entrada ve on ve.id = g.venta_entrada_id left join public.entradas e on e.id = g.entrada_id left join public.noches n on n.id = coalesce(p.noche_id, rv.noche_id, ve.noche_id, e.noche_id)
    where g.local_id = p_local and g.monto > 0 and (g.estado = 'por_reembolsar' or (g.estado = 'reembolsado' and g.creado > now() - interval '30 days')));
end $$;

-- 3. Cancelar un evento completo.
alter table public.noches add cancelada_en timestamptz, add cancelada_motivo text not null default '';
create function public.cancelar_noche(p_noche uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches; k int; m int; r int; t int; ar int; pe int;
begin
  select * into n from public.noches where id = p_noche for update; perform privado.exigir_rol(n.local_id, 'admin'); perform privado.exigir_motivo(p_motivo);
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya terminó.'; end if;
  if privado.con_app(n.id) + privado.sin_app(n.id) > 0 then raise exception 'Ya entró gente. Usa «Cerrar noche» y devuelve desde Reembolsos lo que corresponda.'; end if;
  with x as (update public.pagos g set estado = 'por_reembolsar' from public.entradas e where e.id = g.entrada_id and e.noche_id = n.id and g.estado = 'pagado' and g.monto > 0 returning g.monto),
    y as (update public.pagos g set estado = 'por_reembolsar' from public.ventas_entrada v where v.id = g.venta_entrada_id and v.noche_id = n.id and g.estado = 'pagado' and g.monto > 0 returning g.monto),
    z as (update public.pagos g set estado = 'por_reembolsar' from public.reservas s where s.id = g.reserva_id and s.noche_id = n.id and g.estado = 'pagado' and g.monto > 0 returning g.monto),
    w as (select monto from x union all select monto from y union all select monto from z)
  select count(*), coalesce(sum(monto), 0) into k, m from w;
  select count(*) into pe from public.entradas where noche_id = n.id and estado = 'vigente';
  with x as (update public.reservas set estado = 'cancelada' where noche_id = n.id and estado in ('pendiente_pago','confirmada','no_llego') returning 1) select count(*) into r from x;
  update public.boletos set anulado = true where noche_id = n.id and not anulado;
  update public.codigos set activo = false where noche_id = n.id and activo;
  select count(*) into t from public.turnos where noche_id = n.id and estado in ('avisado','confirmado');
  select count(*) into ar from public.presentaciones where noche_id = n.id;
  update public.noches set cancelada_en = now(), cancelada_motivo = left(trim(p_motivo), 200) where id = n.id;
  perform privado.cerrar(n.id);
  perform privado.anotar(n.local_id, n.id, 'evento', 'Canceló el evento ' || n.nombre, p_motivo, m);
  return jsonb_build_object('pagos', k, 'monto', m, 'personas', pe, 'reservas', r, 'turnos', t, 'artistas', ar);
end $$;

-- Lo que ve la persona que tenía entrada o mesa.
create function public.mis_cancelados() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'local', l.nombre, 'contacto', l.contacto, 'formato', privado.formato(l), 'abre', n.abre, 'motivo', n.cancelada_motivo,
      'monto', x.monto, 'devuelto', x.devuelto) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  cross join lateral (select coalesce(sum(g.monto), 0)::int as monto, coalesce(bool_and(g.estado = 'reembolsado'), false) as devuelto from public.pagos g left join public.entradas e on e.id = g.entrada_id left join public.reservas r on r.id = g.reserva_id
    where g.user_id = privado.yo() and g.estado in ('por_reembolsar','reembolsado') and coalesce(e.noche_id, r.noche_id) = n.id) x
  where n.cancelada_en is not null and n.cancelada_en > now() - interval '45 days' and n.abre > now() - interval '30 days'
    and (exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago') or exists (select 1 from public.reservas r where r.noche_id = n.id and r.user_id = privado.yo())) $$;

-- 4. Preventa: cuánto va vendido de cada evento por venir. La plata, solo para administración y números.
create function public.preventa(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare plata boolean := privado.tiene_rol(p_local, 'admin', 'numeros'); cupo int := (select aforo from public.locales where id = p_local);
begin
  perform privado.exigir_rol(p_local, 'admin', 'eventos', 'numeros');
  return (select coalesce(jsonb_object_agg(n.id, jsonb_build_object('aforo', cupo, 'app', a.app, 'gratis', a.gratis, 'ventanilla', b.ventanilla, 'externas', b.externas, 'mesas', r.mesas,
      'total', a.app + a.gratis + b.ventanilla + b.externas, 'dia', a.dia + b.dia) || case when plata then jsonb_build_object('monto', a.monto + b.monto + r.monto) else '{}' end), '{}')
    from public.noches n
    cross join lateral (select count(*) filter (where g.id is not null) as app, count(*) filter (where g.id is null) as gratis, count(*) filter (where e.creado > now() - interval '1 day') as dia, coalesce(sum(g.monto), 0) as monto
      from public.entradas e left join public.pagos g on g.entrada_id = e.id and g.estado = 'pagado' and g.monto > 0 where e.noche_id = n.id and e.estado <> 'pendiente_pago' and not exists (select 1 from public.boletos t where t.entrada_id = e.id)) a
    cross join lateral (select count(*) filter (where v.origen = 'ventanilla') as ventanilla, count(*) filter (where v.origen = 'externo') as externas, count(*) filter (where v.creado > now() - interval '1 day') as dia,
      (select coalesce(sum(g.monto), 0) from public.pagos g join public.ventas_entrada v2 on v2.id = g.venta_entrada_id where v2.noche_id = n.id and g.estado = 'pagado') as monto
      from public.boletos t join public.ventas_entrada v on v.id = t.venta_id where t.noche_id = n.id and not t.anulado) b
    cross join lateral (select count(*) filter (where s.estado in ('confirmada','llego')) as mesas, (select coalesce(sum(g.monto), 0) from public.pagos g join public.reservas s2 on s2.id = g.reserva_id where s2.noche_id = n.id and g.estado = 'pagado') as monto from public.reservas s where s.noche_id = n.id) r
    where n.local_id = p_local and n.cerrada_en is null and n.cierra > now());
end $$;

-- 5. Permisos que daban de más. Quien administra puede todo; los permisos sueltos, solo lo suyo.
create function privado.cuidar_promo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or privado.tiene_rol(new.local_id, 'admin') then return new; end if;
  if (new.estado = 'activa' and (tg_op = 'INSERT' or old.estado <> 'activa')) or (new.revision_legal and (tg_op = 'INSERT' or not old.revision_legal)) then raise exception 'La promoción queda lista y administración la activa.'; end if;
  if tg_op = 'UPDATE' and old.estado = 'activa' and new.estado = 'activa' then raise exception 'Pausa la promoción para cambiarla. Administración la vuelve a activar.'; end if;
  return new;
end $$;
create trigger cuidar_promo before insert or update on public.promociones for each row execute function privado.cuidar_promo();

create function privado.cuidar_noche() returns trigger language plpgsql security definer set search_path = '' as $$
declare k int; t text := '';
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' then
    if (new.abre, new.cierra, new.publicada, new.precio_entrada, new.lugar) is not distinct from (old.abre, old.cierra, old.publicada, old.precio_entrada, old.lugar) then return new; end if;
    select (select count(*) from public.entradas where noche_id = new.id and estado <> 'pendiente_pago') + (select count(*) from public.boletos where noche_id = new.id and not anulado) into k;
    if k > 0 and (new.abre, new.cierra, new.publicada, new.lugar) is distinct from (old.abre, old.cierra, old.publicada, old.lugar) and not privado.tiene_rol(new.local_id, 'admin') then
      raise exception 'Ya hay % entradas de este evento. La fecha, el lugar y la publicación los cambia administración.', k; end if;
    if new.abre <> old.abre or new.cierra <> old.cierra then t := t || ', el horario'; end if; if new.precio_entrada <> old.precio_entrada then t := t || ', el precio (de ' || privado.plata(new.local_id, old.precio_entrada) || ' a ' || privado.plata(new.local_id, new.precio_entrada) || ')'; end if;
    if new.publicada <> old.publicada then t := t || case when new.publicada then ', la publicación (ahora se ve en la app)' else ', la publicación (ya no se ve en la app)' end; end if; if new.lugar <> old.lugar then t := t || ', el lugar'; end if;
    perform privado.anotar(new.local_id, new.id, 'evento', 'Cambió ' || substr(t, 3) || ' de ' || new.nombre || case when k > 0 then ', con ' || k || ' entradas ya entregadas' else '' end);
  end if;
  return new;
end $$;
create trigger cuidar_noche before update on public.noches for each row execute function privado.cuidar_noche();

-- Un insumo con historia no se borra: así no se tapa un faltante.
revoke delete on public.insumos from authenticated;

-- 6. La cuenta titular: otra persona con administración no la puede sacar ni rebajar.
alter table public.equipo add titular boolean not null default false;
create unique index equipo_titular on public.equipo (local_id) where titular;
update public.equipo e set titular = true from (select distinct on (x.local_id) x.id from public.equipo x join auth.users u on u.id = x.user_id where x.rol = 'admin' and x.activo order by x.local_id, u.created_at) p where p.id = e.id;

create function privado.cuidar_equipo() returns trigger language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if tg_op = 'INSERT' then
    if new.rol = 'admin' and new.activo and not exists (select 1 from public.equipo where local_id = new.local_id and titular) then new.titular := true; end if;
    if auth.uid() is not null and new.user_id <> auth.uid() then perform privado.anotar(new.local_id, null, 'equipo', 'Sumó a ' || new.nombre || ' como ' || new.rol); end if;
    return new;
  end if;
  if (new.activo, new.rol, new.permisos) is not distinct from (old.activo, old.rol, old.permisos) then return new; end if;
  if old.titular and auth.uid() is not null and auth.uid() <> old.user_id and not privado.es_central() then raise exception '% es titular de la cuenta. Solo esa persona puede traspasarla.', old.nombre; end if;
  t := case when new.activo <> old.activo then case when new.activo then 'Devolvió el acceso a ' else 'Quitó el acceso a ' end || new.nombre else 'Cambió los permisos de ' || new.nombre || ': ' || new.rol || case when cardinality(new.permisos) > 0 then ' con ' || array_to_string(new.permisos, ', ') else '' end end;
  perform privado.anotar(new.local_id, null, 'equipo', t); return new;
end $$;
create trigger cuidar_equipo before insert or update on public.equipo for each row execute function privado.cuidar_equipo();

create function public.pasar_titular(p_equipo uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.equipo;
begin
  select * into e from public.equipo where id = p_equipo;
  if not privado.es_central() then perform privado.exigir_rol(e.local_id, 'admin');
    if not exists (select 1 from public.equipo where local_id = e.local_id and user_id = auth.uid() and titular) then raise exception 'Solo quien es titular puede traspasar la cuenta.'; end if; end if;
  if e.rol <> 'admin' or not e.activo then raise exception 'La persona tiene que estar activa y ser administradora general.'; end if;
  update public.equipo set titular = false where local_id = e.local_id and titular; update public.equipo set titular = true where id = e.id;
  perform privado.anotar(e.local_id, null, 'equipo', 'Traspasó la cuenta titular a ' || e.nombre);
end $$;

-- 7. Los pedidos por pagar en la caja vencen a los 45 minutos.
create function privado.vencer_por_cobrar(p_noche uuid) returns void language sql security definer set search_path = '' as $$
  update public.pedidos set estado = 'anulado', motivo = 'Pasaron 45 minutos y no se pagó en la caja' where noche_id = p_noche and en_caja and estado = 'pendiente_pago' and creado < now() - interval '45 minutes' $$;
create or replace function public.pedidos_por_cobrar(p_local uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'caja', 'barra', 'admin'); perform privado.vencer_por_cobrar(n.id);
  return jsonb_build_object('noche', n.nombre, 'pedidos', privado.por_cobrar(n.id));
end $$;

-- 8. Cuánto cobra cada medio de pago y cuándo deposita. Lo anota el local, según su contrato.
alter table public.locales add cobros jsonb not null default '{}' check (jsonb_typeof(cobros) = 'object' and length(cobros::text) < 2000);
grant update (cobros) on public.locales to authenticated;

-- 9. Movimientos de inventario con nombre, y nota obligatoria cuando baja o se ajusta.
create function public.movimientos_inventario(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'inventario');
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.creado desc), '[]') from (select m.id, i.nombre, i.unidad, m.motivo, m.delta, m.nota, m.creado, privado.nombre_equipo(p_local, m.por) as quien
    from public.inventario_movimientos m join public.insumos i on i.id = m.insumo_id where i.local_id = p_local and m.motivo <> 'venta' order by m.creado desc limit 40) x);
end $$;

-- 10. Funciones que ya estaban y solo cambian en una parte.
do $$
declare f text; a text; r record;
begin
  for r in select * from (values
    ('public.mover_insumo(uuid,text,numeric,text)', $a$  insert into public.inventario_movimientos$a$, $a$  if p_motivo in ('merma','ajuste') then perform privado.exigir_motivo(p_nota); end if;
  insert into public.inventario_movimientos$a$),
    ('public.inventario(uuid)', $a$exigir_rol(p_local, 'admin', 'barra')$a$, $a$exigir_rol(p_local, 'admin', 'barra', 'inventario')$a$),
    ('public.resultados(uuid)', $a$abre <= now() order by abre desc limit 12$a$, $a$abre <= now() and cancelada_en is null order by abre desc limit 12$a$),
    ('public.cancelar_reserva(uuid,boolean)', $a$  perform privado.soltar_reserva(r.id, coalesce(p_devolver, true));$a$, $a$  perform privado.soltar_reserva(r.id, coalesce(p_devolver, true));
  perform privado.anotar(r.local_id, r.noche_id, 'mesa', 'Canceló la reserva de ' || r.nombre || case when not exists (select 1 from public.pagos where reserva_id = r.id and estado in ('pagado','por_reembolsar') and monto > 0) then '' when coalesce(p_devolver, true) then ', con devolución del abono' else ', sin devolver el abono' end, '', (select sum(monto)::int from public.pagos where reserva_id = r.id and estado in ('pagado','por_reembolsar')));$a$),
    ('public.barra_deshacer(uuid)', $a$  return p.codigo;$a$, $a$  perform privado.anotar(p.local_id, p.noche_id, 'anulacion', 'Corrigió una entrega: el pedido #' || p.codigo || ' volvió a «Listos»', '', p.total);
  return p.codigo;$a$),
    ('public.barra_rechazar(uuid,text,boolean)', $a$  if p_bloquear_alcohol then$a$, $a$  perform privado.anotar(p.local_id, p.noche_id, 'anulacion', 'Rechazó el pedido #' || p.codigo, p_motivo, p.total);
  if p_bloquear_alcohol then$a$),
    ('public.descartar_por_cobrar(uuid)', $a$  if not found then raise exception 'Ese pedido ya no está por cobrar.'; end if;$a$, $a$  if not found then raise exception 'Ese pedido ya no está por cobrar.'; end if;
  perform privado.anotar(p.local_id, p.noche_id, 'anulacion', 'Descartó sin cobrar el pedido #' || p.codigo, '', p.total) from public.pedidos p where p.id = p_pedido;$a$),
    ('public.cerrar_noche(uuid)', $a$  perform privado.cerrar(p_noche);$a$, $a$  if (select cerrada_en from public.noches where id = p_noche) is null then perform privado.anotar(n.local_id, n.id, 'evento', 'Cerró la noche ' || n.nombre) from public.noches n where n.id = p_noche; end if;
  perform privado.cerrar(p_noche);$a$),
    ('public.tarea_cerrar_vencidas()', $a$  update public.reservas r set telefono$a$, $a$  perform privado.vencer_por_cobrar(id) from public.noches where cerrada_en is null and abre <= now();
  update public.reservas r set telefono$a$),
    ('privado.borrar_a_tiempo()', $a$  delete from public.suspensiones_huella$a$, $a$  delete from public.registro where creado < now() - interval '24 months';
  delete from public.suspensiones_huella$a$),
    ('public.mis_pedidos()', $a$'creado', p.creado, 'en_caja', p.en_caja,$a$, $a$'creado', p.creado, 'en_caja', p.en_caja, 'vence', case when p.en_caja and p.estado = 'pendiente_pago' then p.creado + interval '45 minutes' end,$a$),
    ('public.caja_noche(uuid)', $a$'otra_caja', n.otra_caja,$a$, $a$'otra_caja', n.otra_caja, 'cancelada', n.cancelada_en is not null, 'cobros', (select cobros from public.locales where id = n.local_id),
      'anulaciones', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'que', r.que, 'motivo', r.motivo, 'monto', r.monto, 'creado', r.creado, 'quien', coalesce(privado.nombre_equipo(r.local_id, r.quien), 'Automático')) order by r.id desc), '[]') from public.registro r where r.noche_id = n.id and r.clase in ('anulacion','devolucion','mesa')),$a$),
    ('public.crear_local(uuid,jsonb,text[])', $a$from public.equipo where local_id = b.id and user_id = auth.uid();$a$, $a$from public.equipo where local_id = b.id and (user_id = auth.uid() or (titular and activo)) order by titular desc;$a$)
  ) v(fn, de, por) loop
    f := pg_get_functiondef(r.fn::regprocedure); a := replace(f, r.de, r.por);
    if a = f then raise exception 'No se pudo ajustar %', r.fn; end if;
    execute a;
  end loop;
end $$;

revoke all on function public.registro_local(uuid, text, bigint), public.anular_venta_manual(uuid, text), public.ventanilla_anular(uuid, text), public.reembolso_no_va(uuid, text), public.cancelar_noche(uuid, text), public.mis_cancelados(), public.preventa(uuid), public.pasar_titular(uuid), public.movimientos_inventario(uuid) from public, anon;
grant execute on function public.registro_local(uuid, text, bigint), public.anular_venta_manual(uuid, text), public.ventanilla_anular(uuid, text), public.reembolso_no_va(uuid, text), public.cancelar_noche(uuid, text), public.mis_cancelados(), public.preventa(uuid), public.pasar_titular(uuid), public.movimientos_inventario(uuid) to authenticated;
revoke all on function privado.anotar(uuid, uuid, text, text, text, int), privado.exigir_motivo(text), privado.fechar_devolucion(), privado.cuidar_promo(), privado.cuidar_noche(), privado.cuidar_equipo(), privado.vencer_por_cobrar(uuid) from public, anon, authenticated;
