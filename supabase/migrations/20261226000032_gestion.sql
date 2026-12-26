-- El asistente del local gestiona también eventos, carta, códigos, promociones, mesas, artistas y permisos. Y el cumplimiento queda siempre a la vista.
-- La IA solo propone: cada cambio lo aplica una persona, con sus permisos, y estas funciones sirven para deshacerlo.

/** Saca un borrador que nadie alcanzó a usar. Un evento con gente, ventas o turnos se cancela, no se borra. */
create function public.descartar_noche(p_noche uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche for update; perform privado.exigir_rol(n.local_id, 'admin', 'eventos');
  if n.publicada then raise exception 'Este evento ya se ve en la app. Cancélalo desde Eventos.'; end if;
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya terminó.'; end if;
  if exists (select 1 from public.entradas where noche_id = n.id) or exists (select 1 from public.ventas_entrada where noche_id = n.id) or exists (select 1 from public.reservas r where r.noche_id = n.id and (r.estado <> 'cancelada' or exists (select 1 from public.pagos where reserva_id = r.id))) or exists (select 1 from public.solicitudes where noche_id = n.id)
    or exists (select 1 from public.turnos where noche_id = n.id) or exists (select 1 from public.presentaciones where noche_id = n.id) or exists (select 1 from public.compras where noche_id = n.id and estado <> 'anulada')
    then raise exception 'Este evento ya tiene entradas, turnos, artistas o pedidos. Quítalos primero, o cancélalo desde Eventos.'; end if;
  perform privado.anotar(n.local_id, null, 'evento', 'Eliminó el borrador ' || n.nombre);
  delete from public.noches where id = n.id;
end $$;

/** Saca un insumo recién creado. Con stock o movimientos se conserva, porque es parte de la historia del inventario. */
create function public.quitar_insumo(p_insumo uuid) returns void language plpgsql security definer set search_path = '' as $$
declare i public.insumos;
begin
  select * into i from public.insumos where id = p_insumo for update; perform privado.exigir_rol(i.local_id, 'admin', 'inventario');
  if i.stock <> 0 or exists (select 1 from public.inventario_movimientos where insumo_id = i.id) or exists (select 1 from public.recetas where insumo_id = i.id) or exists (select 1 from public.compra_items where insumo_id = i.id) then raise exception 'Este insumo ya se usó. Se conserva para no perder la historia.'; end if;
  delete from public.insumos where id = i.id;
end $$;

/** Cómo va el local con lo que exige su país, su región y su municipio: el total y evento por evento. Solo cuenta lo que esa persona puede ver. */
create function public.cumplimiento(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare hoy date := (now() at time zone privado.zona(p_local))::date;
begin
  perform privado.exigir_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'eventos');
  return (with e as (select x.*, x.estado in ('falta','tramite','renovar') as pide from privado.exigencias(p_local) x where x.estado <> 'no_aplica' and (privado.tiene_rol(p_local, 'admin', privado.permiso_area(x.area)) or x.aplica = 'evento' and privado.tiene_rol(p_local, 'planificar', 'eventos')))
    select jsonb_build_object('lugar', privado.camino(l.territorio_id), 'cargado', exists (select 1 from public.reglas r join privado.linaje(l.territorio_id) t on t.id = r.territorio_id where r.estado = 'activa'),
      'listas', (select count(*) from e where estado = 'listo'), 'atrasadas', (select count(*) from e where pide and limite < hoy), 'cerca', (select count(*) from e where pide and limite between hoy and hoy + 30), 'sin_fecha', (select count(*) from e where pide and limite is null),
      'proxima', (select jsonb_build_object('que', titulo, 'de', de, 'limite', limite) from e where pide and limite is not null order by limite, titulo limit 1),
      'eventos', (select coalesce(jsonb_object_agg(z.ref, z.x), '{}') from (select ref, jsonb_build_object('total', count(*), 'listas', count(*) filter (where estado = 'listo'), 'atrasadas', count(*) filter (where pide and limite < hoy), 'proxima', (array_agg(titulo order by limite, titulo) filter (where pide))[1], 'limite', min(limite) filter (where pide)) as x
        from e where aplica = 'evento' and ref is not null and estado <> 'aviso' group by ref) z))
    from public.locales l where l.id = p_local);
end $$;

/** Lo que el asistente necesita para gestionar: carta, mesas, códigos y promociones, según los permisos de quien pregunta. Sin nombres ni teléfonos de clientes. */
create function privado.ia_gestion(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb := '{}'; p jsonb;
begin
  p := jsonb_build_object('eventos', privado.tiene_rol(p_local, 'admin', 'eventos'), 'carta', privado.tiene_rol(p_local, 'admin', 'carta'), 'mesas', privado.tiene_rol(p_local, 'admin', 'mesas') and privado.con_modulo(p_local, 'mesas'),
    'cortesias', privado.tiene_rol(p_local, 'admin', 'cortesias') and privado.con_modulo(p_local, 'cortesias'), 'promos', privado.tiene_rol(p_local, 'admin', 'promos') and privado.con_modulo(p_local, 'promos'), 'planificar', privado.tiene_rol(p_local, 'admin', 'planificar') and privado.con_modulo(p_local, 'planificar'), 'admin', privado.tiene_rol(p_local, 'admin'));
  if (p->>'carta')::boolean or (p->>'promos')::boolean then
    r := r || jsonb_build_object('productos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'categoria', categoria, 'precio', precio, 'con_alcohol', con_alcohol, 'en_carta', activo, 'disponible', not pausado, 'descripcion', descripcion) order by categoria, nombre), '[]') from (select * from public.productos where local_id = p_local order by activo desc, nombre limit 200) x));
  end if;
  if (p->>'promos')::boolean then
    r := r || jsonb_build_object('promociones', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.titulo, 'tipo', x.tipo, 'aplica', coalesce((select nombre from public.productos where id = x.producto_id), x.categoria, 'toda la carta'), 'pct', x.descuento_pct, 'desde', x.desde, 'hasta', x.hasta, 'estado', x.estado) order by x.desde), '[]') from (select * from public.promociones where local_id = p_local and hasta > now() order by desde limit 60) x));
  end if;
  if (p->>'cortesias')::boolean then
    r := r || jsonb_build_object('codigos', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.nombre, 'tipo', x.tipo, 'evento', x.noche_id, 'aplica', x.aplica, 'pct', x.descuento_pct, 'cupo', x.cupo, 'activo', x.activo) order by x.creado desc), '[]')
      from (select c.* from public.codigos c left join public.noches n on n.id = c.noche_id where c.local_id = p_local and not c.de_mesa and (n.id is null or n.cerrada_en is null and n.cierra > now()) order by c.creado desc limit 80) x));
  end if;
  if (p->>'mesas')::boolean then
    r := r || jsonb_build_object('mesas', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'sector', m.sector, 'personas_max', m.capacidad, 'abono', m.abono, 'consumo_minimo', m.minimo, 'reservada_en', (select coalesce(jsonb_agg(s.noche_id), '[]') from public.reservas s join public.noches n on n.id = s.noche_id where s.mesa_id = m.id and s.estado in ('confirmada','llego') and n.cerrada_en is null and n.cierra > now())) order by m.sector, length(m.nombre), m.nombre), '[]') from public.mesas m where m.local_id = p_local and m.activa));
  end if;
  return r || jsonb_build_object('puede_gestionar', p);
end $$;

do $$
declare d text; o text; par text[];
begin
  d := pg_get_functiondef('privado.ia_datos(uuid)'::regprocedure);
  foreach par slice 1 in array array[
    ['''con_plan'', exists (select 1 from public.planes where noche_id = n.id))', '''con_plan'', exists (select 1 from public.planes where noche_id = n.id), ''precio'', n.precio_entrada, ''descripcion'', n.descripcion, ''acceso'', n.acceso, ''cancelado'', n.cancelada_en is not null, ''entradas'', case when privado.tiene_rol(p_local, ''admin'', ''eventos'', ''numeros'') then (select count(*) from public.entradas e where e.noche_id = n.id and e.estado <> ''pendiente_pago'' and not exists (select 1 from public.boletos t where t.entrada_id = e.id)) + (select count(*) from public.boletos t where t.noche_id = n.id and not t.anulado) end)'],
    ['jsonb_build_object(''que'', e.titulo,', 'jsonb_build_object(''id'', md5(e.regla::text || coalesce(e.ref::text, '''') || coalesce(e.periodo, ''''))::uuid, ''regla'', e.regla, ''ref'', e.ref, ''periodo'', e.periodo, ''que'', e.titulo,'],
    ['return r || jsonb_build_object(''documentos''', 'return r || privado.ia_gestion(p_local) || jsonb_build_object(''documentos''']] loop
    o := d; d := replace(d, par[1], par[2]); if d = o then raise exception 'No se pudo ajustar ia_datos: %', par[1]; end if;
  end loop; execute d;
end $$;

grant insert (id) on public.noches, public.codigos, public.insumos to authenticated; -- el asistente necesita el id para seguir usándolo y para deshacer
revoke execute on function public.descartar_noche(uuid), public.quitar_insumo(uuid), public.cumplimiento(uuid), privado.ia_gestion(uuid) from public, anon;
revoke execute on function privado.ia_gestion(uuid) from authenticated;
grant execute on function public.descartar_noche(uuid), public.quitar_insumo(uuid), public.cumplimiento(uuid) to authenticated;
