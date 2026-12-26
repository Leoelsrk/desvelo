-- Segunda parte de las correcciones: cada acceso llega justo hasta donde dice, y cada pago termina en una sola parte.
create function privado.ajustar(p_f text, p_de text, p_a text) returns void language plpgsql security definer set search_path = '' as $$
declare o text := pg_get_functiondef(p_f::regprocedure); d text := replace(o, p_de, p_a);
begin if d = o then raise exception 'No se pudo ajustar %: %', p_f, p_de; end if; execute d; end $$;

-- ACCESOS. Quien trabaja en un evento atiende ese evento, no el que esté pasando en el mismo local.
select privado.ajustar('privado.tiene_rol(uuid,text[])', 'now() between n.abre - interval ''12 hours'' and n.cierra + interval ''6 hours'')', 'now() between n.abre - interval ''12 hours'' and n.cierra + interval ''6 hours'')
          and coalesce((select v.id from privado.noche_vigente(e.local_id) v) = any(e.noches), true)');
select privado.ajustar('public.ventanilla_vender(uuid,uuid,integer,integer,text,uuid,boolean,text)', 'perform privado.exigir_rol(p_local, ''caja'', ''admin'');', 'perform privado.exigir_rol(p_local, ''caja'', ''admin''); perform privado.exigir_rol_en(p_local, p_noche, ''caja'', ''admin'');');
select privado.ajustar('public.ventanilla_estado(uuid)', 'where n.local_id = p_local and n.cerrada_en is null', 'where n.local_id = p_local and privado.rol_en(p_local, n.id, ''caja'', ''admin'') and n.cerrada_en is null');
select privado.ajustar('public.ventanilla_estado(uuid)', 'where v.local_id = p_local and v.origen = ''ventanilla'' and v.anulada_en is null', 'where v.local_id = p_local and privado.rol_en(p_local, n.id, ''caja'', ''admin'') and v.origen = ''ventanilla'' and v.anulada_en is null');
select privado.ajustar('public.ventanilla_anular(uuid,text)', 'perform privado.exigir_rol(v.local_id, ''caja'', ''admin'');', 'perform privado.exigir_rol(v.local_id, ''caja'', ''admin''); perform privado.exigir_rol_en(v.local_id, v.noche_id, ''caja'', ''admin'');');
select privado.ajustar('public.puerta_rechazar(uuid,text,uuid)', 'perform privado.exigir_rol(l, ''recepcion'', ''admin'');', 'perform privado.exigir_rol(l, ''recepcion'', ''admin''); perform privado.exigir_rol_en(l, coalesce((select noche_id from public.entradas where id = p_entrada), (select noche_id from public.boletos where id = p_boleto)), ''recepcion'', ''admin'');');
select privado.ajustar('public.barra_alcohol(uuid,boolean)', 'update public.entradas set', 'perform privado.exigir_rol_en((select n.local_id from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada), (select noche_id from public.entradas where id = p_entrada), ''barra'', ''admin'');
  update public.entradas set');
select privado.ajustar('public.ayudas_local(uuid)', 'where a.local_id = p_local and (', 'where a.local_id = p_local and privado.rol_en(p_local, a.noche_id, ''seguridad'', ''admin'') and (');
alter policy barra on public.pedidos using (privado.tiene_rol(local_id, 'barra', 'admin') and privado.rol_en(local_id, noche_id, 'barra', 'admin'));
alter policy seguridad on public.ayudas using (privado.tiene_rol(local_id, 'seguridad', 'admin') and privado.rol_en(local_id, noche_id, 'seguridad', 'admin'));

-- El horario de un evento decide quién puede trabajar en él: lo cambia quien ve todo el local.
select privado.ajustar('privado.cuidar_noche()', '    select (select count(*) from public.entradas where', '    if (new.abre, new.cierra) is distinct from (old.abre, old.cierra) then
      if not privado.tiene_rol(new.local_id, ''admin'', ''eventos'') then raise exception ''El horario de este evento lo cambia administración.''; end if;
      if exists (select 1 from public.locales l join public.clientes c on c.id = l.grupo where l.id = new.local_id and c.estado in (''suspendido'',''cerrado'')) then raise exception ''La cuenta está suspendida: el horario no se puede cambiar. Escribe a Desvelo.''; end if;
    end if;
    select (select count(*) from public.entradas where');

-- Un acceso con fecha de término no deja nada que dure más.
select privado.ajustar('public.crear_local(uuid,jsonb,text[])', 'perform privado.exigir_modulo(p_desde, ''varios'');', 'perform privado.exigir_modulo(p_desde, ''varios'');
  if exists (select 1 from public.equipo where local_id = p_desde and user_id = auth.uid() and hasta is not null) then raise exception ''Tu acceso tiene fecha de término. Un lugar nuevo lo crea alguien de administración sin esa fecha.''; end if;');
select privado.ajustar('public.crear_local(uuid,jsonb,text[])', 'update public.productos set pausado = true where local_id = nuevo; end if;', 'update public.productos set pausado = true where local_id = nuevo; update public.mesas set abono = 0, minimo = 0, en_app = false where local_id = nuevo; end if;');
select privado.ajustar('public.sumar_al_local(uuid,uuid,text,text[])', 'insert into public.equipo (local_id, user_id, nombre, rol, permisos) values (p_local, e.user_id, e.nombre, p_rol, p_permisos)', 'insert into public.equipo (local_id, user_id, nombre, rol, permisos, hasta) values (p_local, e.user_id, e.nombre, p_rol, p_permisos, least(e.hasta, (select max(y.hasta) from public.equipo y where y.user_id = auth.uid() and y.local_id in (e.local_id, p_local))))');
select privado.ajustar('privado.maneja_acceso(uuid,public.equipo)', 'e.noches && y.noches', 'exists (select 1 from public.noches n where n.id = any(e.noches) and n.id = any(y.noches) and n.cierra > now() - interval ''30 days'')');

-- Una cuenta suspendida atiende las noches que ya estaban publicadas, por la gente que compró. Una cerrada, ninguna.
select privado.ajustar('privado.cuenta_abierta(public.locales,public.clientes)', 'or exists (select 1 from public.noches n where n.local_id = l.id and privado.vigente(n))', 'or c.estado = ''suspendido'' and exists (select 1 from public.noches n where n.local_id = l.id and n.publicada and privado.vigente(n))');
create function privado.cuenta_al_dia(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.locales l join public.clientes c on c.id = l.grupo where l.id = p_local and privado.cuenta_abierta(l, c)) $$;
select privado.ajustar(f, 'privado.vale(e)', 'privado.vale(e) and privado.cuenta_al_dia(e.local_id)') from unnest(array['privado.sube_documentos(text)','privado.administra_carpeta(text)','privado.sube_evento(text)']) f;
select privado.ajustar('privado.sube_evento(text)', 'e.noches is not null', 'exists (select 1 from public.noches n where n.id = any(e.noches) and n.cierra > now() - interval ''30 days'')');
-- Un archivo que quedó sin su ficha lo ve solo administración.
create or replace function privado.ve_papeles(p_ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.sube_documentos(p_ruta) and (exists (select 1 from public.equipo e where e.user_id = auth.uid() and privado.vale(e) and e.rol = 'admin' and e.local_id::text = split_part(p_ruta, '/', 1))
    or (exists (select 1 from public.papeles p where p.archivo = p_ruta) or exists (select 1 from public.recibidos p where p.archivo = p_ruta and p.papel_id is null))
      and not exists (select 1 from public.papeles p where p.archivo = p_ruta and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id))
      and not exists (select 1 from public.recibidos p where p.archivo = p_ruta and p.papel_id is null and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id))) $$;

-- REGISTRO. El nombre queda escrito como era en ese momento.
alter table public.registro add column quien_nombre text;
update public.registro set quien_nombre = privado.nombre_equipo(local_id, quien) where quien is not null;
select privado.ajustar('privado.anotar(uuid,uuid,text,text,text,integer)', 'insert into public.registro (local_id, noche_id, quien, clase, que, motivo, monto) values (p_local, p_noche, auth.uid(),', 'insert into public.registro (local_id, noche_id, quien, quien_nombre, clase, que, motivo, monto) values (p_local, p_noche, auth.uid(), privado.nombre_equipo(p_local, auth.uid()),');
select privado.ajustar('public.registro_local(uuid,text,bigint)', 'coalesce(privado.nombre_equipo(r.local_id, r.quien),', 'coalesce(r.quien_nombre, privado.nombre_equipo(r.local_id, r.quien),');
select privado.ajustar('privado.cuidar_equipo()', '  if (new.activo, new.rol, new.permisos, new.noches, new.hasta) is not distinct from', '  if new.nombre <> old.nombre and auth.uid() is not null then perform privado.anotar(new.local_id, null, ''equipo'', ''Cambió el nombre de '' || old.nombre || '' a '' || new.nombre); end if;
  if (new.activo, new.rol, new.permisos, new.noches, new.hasta) is not distinct from');
select privado.ajustar('public.quitar_pago(uuid)', 'delete from public.egresos where id = e.id;', 'delete from public.egresos where id = e.id;
  perform privado.anotar(e.local_id, null, ''anulacion'', ''Quitó un pago anotado a '' || coalesce((select p.nombre from public.turnos t join public.personas p on p.id = t.persona_id where t.id = e.turno_id), (select p.nombre from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.id = e.compra_id), (select a.nombre from public.presentaciones s join public.artistas a on a.id = s.artista_id where s.id = e.presentacion_id), ''alguien''), '''', e.monto);');

-- Al apagar Promociones se apagan también sus descuentos.
select privado.ajustar('privado.descuento(public.productos)', 'where pr.estado = ''activa''', 'where privado.con_modulo(pd.local_id, ''promos'') and pr.estado = ''activa''');

-- DOCUMENTOS. Una cuenta que llega por correo se registra sola solo si viene del correo que ya se conoce, o de uno que una persona aprobó antes.
select privado.ajustar('public.recibir_documento(uuid,jsonb)', '    if coalesce((p->>''ajena'')::boolean, false)', '    if n = 1 and seguro and r.origen = ''correo'' and lower(trim(coalesce((select correo from public.personas where id = r.persona_id), (select correo from public.proveedores where id = r.proveedor_id), (select correo from public.artistas where id = r.artista_id), ''''))) <> r.de
      and not exists (select 1 from public.recibidos q where q.local_id = p_local and q.de = r.de and q.estado = ''registrado'' and not q.solo and (q.persona_id, q.proveedor_id, q.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id)) then
      r.motivos := r.motivos || (''Llegó desde '' || coalesce(nullif(r.de, ''''), ''un correo desconocido'') || '', que no es el correo de siempre. Si es correcto, apruébala y la próxima se registra sola.''); end if;
    if coalesce((p->>''ajena'')::boolean, false)');
-- La retención se compara con la tasa del día de la boleta.
create function privado.tasas_al(p_local uuid, p_dia date) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nombre', s.nombre, 'sobre', s.sobre, 'pct', s.pct, 'hasta', s.hasta, 'enlace', s.enlace) order by s.nombre), '[]')
    from (select distinct on (s.clave) s.* from public.locales l, privado.linaje(l.territorio_id) t join public.tasas s on s.territorio_id = t.id where l.id = p_local and s.estado = 'activa' and s.desde <= p_dia and (s.hasta is null or s.hasta >= p_dia) order by s.clave, t.nivel, s.desde desc) s $$;
select privado.ajustar('privado.reparos(public.recibidos)', 'privado.tasas_de(r.local_id)', 'privado.tasas_al(r.local_id, coalesce(r.fecha, hoy))');
select privado.ajustar('privado.calza(public.recibidos)', 'select c.total into otro from public.compras c', 'select c.total, c.id, c.noche_id into otro, compra, noche from public.compras c');
select privado.ajustar('privado.calza(public.recibidos)', '|| privado.plata(r.local_id, r.monto) || ''.''; return;', '|| privado.plata(r.local_id, r.monto) || ''. Si la apruebas, vale lo que dice la factura.''; return;');
-- La factura unida a un pedido manda sobre el total que se había anotado.
create function privado.total_de_factura() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.tipo in ('factura','boleta') and new.compra_id is not null and new.monto > 0 then update public.compras set total = new.monto where id = new.compra_id and total <> new.monto; end if; return new; end $$;
create trigger total_de_factura after insert or update of compra_id, monto, tipo on public.papeles for each row execute function privado.total_de_factura();

-- PAGOS. Lo que se paga tarde, dos veces o por algo agotado queda por devolver y se dice por qué.
alter table public.pagos add column motivo_devolucion text;
select privado.ajustar('privado.confirmar_pago(uuid,text,text)', 'declare g public.pagos;', 'declare en public.entradas; g public.pagos;');
select privado.ajustar('privado.confirmar_pago(uuid,text,text)', '    update public.entradas set estado = ''vigente'' where id = g.entrada_id and estado = ''pendiente_pago'';', '    select * into en from public.entradas where id = g.entrada_id for update; select * into n from public.noches where id = en.noche_id;
    if en.estado = ''pendiente_pago'' and n.cerrada_en is null and n.cierra > now() then update public.entradas set estado = ''vigente'' where id = en.id;
    else update public.pagos set estado = ''por_reembolsar'', motivo_devolucion = case when en.estado <> ''pendiente_pago'' then ''Pagó una entrada que ya tenía'' when n.cancelada_en is not null then ''Pagó cuando el evento ya estaba cancelado'' else ''Pagó cuando el evento ya había terminado'' end where id = g.id; end if;');
select privado.ajustar('privado.confirmar_pago(uuid,text,text)', '    if pe.estado = ''pendiente_pago'' and privado.vigente(n) then', '    if pe.estado = ''pendiente_pago'' and exists (select 1 from public.pedido_items i where i.pedido_id = pe.id and privado.unidades(i.producto_id) < i.cantidad) then
      update public.pedidos set estado = ''anulado'', motivo = ''Se agotó antes de que llegara el pago'' where id = pe.id;
      update public.pagos set estado = ''por_reembolsar'' where id = g.id;
    elsif pe.estado = ''pendiente_pago'' and privado.vigente(n) then');
select privado.ajustar('privado.confirmar_pago(uuid,text,text)', E'    end if;\n  end if;\nend', E'    end if;\n  elsif g.venta_entrada_id is null then update public.pagos set estado = ''por_reembolsar'', motivo_devolucion = ''Lo que pagó ya no existe'' where id = g.id;\n  end if;\nend');
-- Al anular boletos, la entrada que tiene un pago por devolver se conserva: así ese dinero sigue apareciendo en su evento.
select privado.ajustar('privado.anular_entradas(uuid)', '  delete from public.entradas e using public.boletos b where b.venta_id = p_venta and e.id = b.entrada_id;', '  with x as (update public.entradas e set estado = ''pendiente_pago'' from public.boletos b where b.venta_id = p_venta and e.id = b.entrada_id and exists (select 1 from public.pagos g where g.entrada_id = e.id and g.estado <> ''pendiente'') returning e.id)
    update public.boletos b set entrada_id = null from x where b.entrada_id = x.id;
  delete from public.entradas e using public.boletos b where b.venta_id = p_venta and e.id = b.entrada_id;');
select privado.ajustar('public.reembolsos(uuid)', 'else p.motivo end', 'else coalesce(p.motivo, g.motivo_devolucion, ''Entrada devuelta'') end');

/** Entradas pagadas por la app que se pueden devolver de a una. Primero las de quienes la puerta no dejó pasar. */
create function public.entradas_pagadas(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.rechazo is null, x.creado desc), '[]') from (select e.id, coalesce(f.nombre, 'Cuenta eliminada') as nombre, n.nombre as noche, n.abre, g.monto, g.creado, e.estado = 'usada' as entro,
      (select r.motivo from public.rechazos_puerta r where r.entrada_id = e.id order by r.id desc limit 1) as rechazo
    from public.pagos g join public.entradas e on e.id = g.entrada_id join public.noches n on n.id = e.noche_id left join public.perfiles f on f.user_id = e.user_id
    where g.local_id = p_local and g.estado = 'pagado' and g.monto > 0 and n.cierra > now() - interval '15 days' order by g.creado desc limit 1500) x);
end $$;
create function public.devolver_entrada(p_entrada uuid, p_motivo text) returns int language plpgsql security definer set search_path = '' as $$
declare e public.entradas; n public.noches; m int;
begin
  select * into e from public.entradas where id = p_entrada for update; select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'admin'); perform privado.exigir_motivo(p_motivo);
  update public.pagos set estado = 'por_reembolsar', motivo_devolucion = 'Entrada devuelta: ' || lower(left(trim(p_motivo), 1)) || substr(left(trim(p_motivo), 150), 2) where entrada_id = e.id and estado = 'pagado' and monto > 0 returning monto into m;
  if m is null then raise exception 'Esa entrada no tiene un pago por devolver.'; end if;
  if e.estado = 'vigente' then update public.entradas set estado = 'pendiente_pago' where id = e.id; end if; -- deja de servir para entrar
  perform privado.anotar(n.local_id, n.id, 'devolucion', 'Dejó una entrada por devolver', p_motivo, m); return m;
end $$;

select privado.ajustar('public.cancelar_noche(uuid,text)', '  perform privado.cerrar(n.id);', '  perform privado.cerrar(n.id);
  select count(*), coalesce(sum(g.monto), 0) into k, m from public.pagos g left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada v on v.id = g.venta_entrada_id left join public.reservas s on s.id = g.reserva_id left join public.pedidos p on p.id = g.pedido_id where g.estado = ''por_reembolsar'' and g.monto > 0 and n.id in (e.noche_id, v.noche_id, s.noche_id, p.noche_id);');
select privado.ajustar('public.puerta_salidas(uuid,boolean,integer)', 'if not p_vuelve and van + k > privado.sin_app(n.id) then raise exception ''No hay tantas personas adentro sin la app.''', 'if not p_vuelve and privado.fuera(n.id) - (select count(*) from public.entradas where noche_id = n.id and estado = ''usada'' and salio_en is not null) + k > privado.sin_app(n.id) then raise exception ''No hay tantas personas adentro sin la app. Quien salió mostrando su código ya está contado.''');

-- INFORMES
/** Lo que se debe hoy, una sola vez: el trabajo y su boleta son la misma deuda. La retención no se le paga a la persona. */
create function privado.debe(p_local uuid) returns table (area text, quien text, por text, vence date, monto bigint) language sql stable security definer set search_path = '' as $$
  with trabajo as (
      select 'personal' as area, t.persona_id as de, t.noche_id, sum(t.valor)::bigint as valor, coalesce(sum((select sum(e.monto) from public.egresos e where e.turno_id = t.id)), 0)::bigint as pagado, null::date as dia from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.persona_id is not null and t.estado = 'llego' and n.abre <= now() group by 2, 3
      union all select 'artistas', s.artista_id, s.noche_id, sum(s.monto)::bigint, coalesce(sum((select sum(e.monto) from public.egresos e where e.presentacion_id = s.id)), 0)::bigint, min((n.abre at time zone privado.zona(p_local))::date) from public.presentaciones s join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and n.abre <= now() group by 2, 3),
    doc as (select case when persona_id is not null then 'personal' else 'artistas' end as area, coalesce(persona_id, artista_id) as de, noche_id, papeles.monto::bigint as monto, retencion::bigint as ret, pagado is not null as listo, papeles.vence, nombre from public.papeles where local_id = p_local and tipo in ('liquidacion','boleta','factura') and compra_id is null and num_nonnulls(persona_id, artista_id) = 1),
    unido as (select t.area, t.de, sum(greatest(t.valor - d.ret - greatest(t.pagado, d.neto_listo), 0)) as falta, min(d.vence) as vence from trabajo t join lateral (select count(*) as n, sum(x.ret) as ret, coalesce(sum(x.monto - x.ret) filter (where x.listo), 0) as neto_listo, min(x.vence) filter (where not x.listo) as vence from doc x where x.area = t.area and x.de = t.de and x.noche_id = t.noche_id) d on d.n > 0 group by 1, 2),
    suelto as (select t.area, t.de, sum(t.valor) as valor, sum(t.pagado) as pagado, min(t.dia) filter (where t.pagado < t.valor) as dia from trabajo t where not exists (select 1 from doc x where x.area = t.area and x.de = t.de and x.noche_id = t.noche_id) group by 1, 2),
    libre as (select d.area, d.de, coalesce(sum(d.monto) filter (where d.listo), 0) as bruto_listo, coalesce(sum(d.ret) filter (where not d.listo), 0) as ret, coalesce(sum(d.monto - d.ret) filter (where not d.listo), 0) as neto, min(d.vence) filter (where not d.listo) as vence, count(*) filter (where not d.listo) as n, max(d.nombre) filter (where not d.listo) as nombre from doc d where not exists (select 1 from trabajo t where t.area = d.area and t.de = d.de and t.noche_id = d.noche_id) group by 1, 2),
    cada as (select area, de, coalesce(u.falta, 0) + greatest(coalesce(l.neto, 0), coalesce(s.valor, 0) - greatest(coalesce(s.pagado, 0), coalesce(l.bruto_listo, 0)) - coalesce(l.ret, 0), 0) as falta, least(u.vence, l.vence, s.dia) as vence, coalesce(s.valor, 0) + coalesce(u.falta, 0) > 0 as trabajo, coalesce(l.n, 0) as n, l.nombre
      from (select area, de from trabajo union select area, de from doc) q left join unido u using (area, de) left join suelto s using (area, de) left join libre l using (area, de))
  select c.area, coalesce((select p.nombre from public.personas p where p.id = c.de), (select a.nombre from public.artistas a where a.id = c.de)), case when c.trabajo then case c.area when 'personal' then 'Turnos' else 'Presentación' end when c.n = 1 then c.nombre else c.n || ' documentos' end, c.vence, c.falta::bigint from cada c where c.falta > 0
  union all select 'proveedores', p.nombre, 'Compra', c.vence, (c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0))::bigint from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'recibida'
  union all select 'proveedores', coalesce((select nombre from public.proveedores where id = d.proveedor_id), nullif(d.emisor, ''), d.nombre), d.nombre, d.vence, (d.monto - d.retencion)::bigint from public.papeles d where d.local_id = p_local and d.tipo in ('liquidacion','boleta','factura') and d.pagado is null and d.compra_id is null and num_nonnulls(d.persona_id, d.artista_id) = 0 $$;
do $$
declare d text := pg_get_functiondef('privado.informe(uuid,date,date)'::regprocedure); a int := position('select ''personal'' as area, p.nombre as quien' in d); b int := position(') x where x.monto > 0 and privado.tiene_rol(p_local, ''admin'', x.area)' in d);
begin
  if a = 0 or b < a then raise exception 'No se pudo ajustar el informe'; end if;
  d := left(d, a - 1) || 'select * from privado.debe(p_local)' || substr(d, b);
  d := replace(replace(d, 'sum(g.monto)::int', 'sum(g.monto)::bigint'), 'sum(i.cantidad * i.precio)::int', 'sum(i.cantidad::bigint * i.precio)::bigint');
  d := replace(d, E'  return r;\nend', $x$  -- Lo que todavía no ocurre en estas fechas, para que un informe del mes en curso no parezca una pérdida.
  r := r || jsonb_build_object('por_venir', (select jsonb_build_object('eventos', count(*), 'personal', case when privado.tiene_rol(p_local, 'admin', 'personal') then coalesce(sum((select sum(valor) from public.turnos where noche_id = n.id and estado not in ('no_puede','falto'))), 0) end,
      'artistas', case when privado.tiene_rol(p_local, 'admin', 'artistas') then coalesce(sum((select sum(monto) from public.presentaciones where noche_id = n.id and estado <> 'cancelado')), 0) end, 'proveedores', case when privado.tiene_rol(p_local, 'admin', 'proveedores') then coalesce(sum((select sum(total) from public.compras where noche_id = n.id and estado in ('borrador','enviada'))), 0) end)
    from public.noches n where n.local_id = p_local and n.abre > now() and n.cancelada_en is null and (n.abre at time zone privado.zona(p_local))::date between p_desde and p_hasta));
  if privado.tiene_rol(p_local, 'admin') then r := r || jsonb_build_object('retenido', (select coalesce(sum(retencion), 0) from public.papeles where local_id = p_local and tipo = 'boleta' and (creado at time zone privado.zona(p_local))::date between p_desde and p_hasta)); end if;
  return r;
end$x$);
  if position('por_venir' in d) = 0 then raise exception 'No se pudo ajustar el informe'; end if; execute d;
end $$;
select privado.ajustar('privado.ventas_entre(uuid,date,date)', 'where n.local_id = p_local and n.abre <= now()', 'where n.local_id = p_local and n.cancelada_en is null and n.abre <= now()');
-- El proveedor necesita saber para qué evento es y dónde. Un evento privado no se nombra.
select privado.ajustar('public.compras_local(uuid)', '''evento'', (select nombre from public.noches where id = c.noche_id),', '''evento'', (select nombre from public.noches where id = c.noche_id), ''entrega'', (select jsonb_build_object(''nombre'', n.nombre, ''abre'', n.abre, ''lugar'', coalesce(nullif(n.lugar, ''''), l.direccion)) from public.noches n join public.locales l on l.id = n.local_id where n.id = c.noche_id and not n.discreta),');

drop function privado.ajustar(text, text, text);
revoke all on function privado.cuenta_al_dia(uuid), privado.tasas_al(uuid, date), privado.total_de_factura(), privado.debe(uuid) from public, anon, authenticated;
revoke all on function public.entradas_pagadas(uuid), public.devolver_entrada(uuid, text) from public, anon;
grant execute on function public.entradas_pagadas(uuid), public.devolver_entrada(uuid, text) to authenticated;
