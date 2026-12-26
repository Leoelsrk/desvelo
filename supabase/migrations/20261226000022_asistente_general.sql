-- 22. El asistente sirve para toda la administración, los informes se guardan con sus cifras y cada empresa puede usar su propia cuenta de inteligencia artificial.
-- La regla sigue igual: la IA lee lo que puede ver quien pregunta y propone. Una persona aplica, con sus propios permisos.

-- ───────────── Informes ─────────────
create table public.informes (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  titulo text not null check (length(trim(titulo)) between 1 and 120),
  para text not null default '' check (length(para) <= 60),
  desde date not null, hasta date not null check (hasta >= desde),
  bloques text[] not null,
  texto text not null default '' check (length(texto) <= 8000),
  datos jsonb not null, -- las cifras de ese día. No las escribe nadie: las calcula guardar_informe
  por uuid references auth.users on delete set null, creado timestamptz not null default now()
);
create index on public.informes (local_id, creado desc);
alter table public.informes enable row level security;
revoke all on public.informes from anon, authenticated; grant all on public.informes to service_role; grant select, delete on public.informes to authenticated;
create policy equipo on public.informes for all to authenticated using (privado.tiene_rol(local_id, 'admin') or por = auth.uid() and privado.tiene_rol(local_id, 'numeros'));

create function privado.ventas_entre(p_local uuid, p_desde date, p_hasta date) returns table (id uuid, nombre text, abre timestamptz, personas int, entradas int, mesas int, barra int)
language sql stable security definer set search_path = '' as $$
  select n.id, n.nombre, n.abre, (m.d->>'ingresados')::int,
    (select coalesce(sum(g.monto), 0)::int from public.pagos g left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id where n.id in (e.noche_id, ve.noche_id) and g.estado = 'pagado'),
    (select coalesce(sum(g.monto), 0)::int from public.pagos g join public.reservas r on r.id = g.reserva_id where r.noche_id = n.id and g.estado = 'pagado'),
    (m.d->>'barra_total')::int
  from public.noches n cross join lateral (select privado.metricas(n) as d) m
  where n.local_id = p_local and n.abre <= now() and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta
$$;

/* Todo lo que puede llevar un informe entre dos fechas. Cada parte sale solo si quien pregunta puede verla. */
create function privado.informe(p_local uuid, p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb := '{}'; largo int := p_hasta - p_desde + 1; hoy date := (now() at time zone 'America/Santiago')::date;
begin
  if p_hasta < p_desde or largo > 400 then raise exception 'Elige un periodo de hasta un año.'; end if;
  if privado.tiene_rol(p_local, 'admin', 'numeros') then
    r := r || jsonb_build_object(
      'noches', (select coalesce(jsonb_agg(jsonb_build_object('nombre', v.nombre, 'abre', v.abre, 'personas', v.personas, 'entradas', v.entradas, 'mesas', v.mesas, 'barra', v.barra, 'total', v.entradas + v.mesas + v.barra) order by v.abre), '[]') from privado.ventas_entre(p_local, p_desde, p_hasta) v),
      'antes', (select jsonb_build_object('noches', count(*), 'personas', coalesce(sum(personas), 0), 'total', coalesce(sum(entradas + mesas + barra), 0)) from privado.ventas_entre(p_local, p_desde - largo, p_desde - 1)),
      'medios', (select coalesce(jsonb_agg(jsonb_build_object('medio', x.medio, 'monto', x.monto) order by x.monto desc), '[]') from (
        select coalesce(g.proveedor, 'sin dato') as medio, sum(g.monto)::int as monto from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas v on v.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id
          join public.noches n on n.id = coalesce(p.noche_id, e.noche_id, v.noche_id, ve.noche_id) where n.local_id = p_local and g.estado = 'pagado' and g.monto > 0 and n.abre <= now() and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta group by 1) x),
      'productos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.venta desc), '[]') from (select i.nombre, sum(i.cantidad)::int as unidades, sum(i.cantidad * i.precio)::int as venta from public.pedido_items i join public.pedidos p on p.id = i.pedido_id join public.noches n on n.id = p.noche_id
          where n.local_id = p_local and p.estado = 'entregado' and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta group by i.nombre order by 3 desc limit 10) x),
      'proximos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'publicada', n.publicada, 'entradas', (select count(*) from public.entradas e where e.noche_id = n.id and e.estado in ('vigente','usada')) + (select count(*) from public.boletos b where b.noche_id = n.id and not b.anulado and b.entrada_id is null), 'vendido', (select coalesce(sum(g.monto), 0) from public.pagos g left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id where n.id in (e.noche_id, ve.noche_id) and g.estado = 'pagado')) order by n.abre), '[]')
          from (select * from public.noches where local_id = p_local and abre > now() order by abre limit 6) n));
  end if;
  -- Lo que costó el periodo. Un turno se cuenta por lo acordado; la boleta o la liquidación de esa persona no se suma otra vez.
  if privado.tiene_rol(p_local, 'admin', 'personal') then
    r := r || jsonb_build_object('personal', (select jsonb_build_object('turnos', count(*) filter (where t.estado = 'llego'), 'faltas', count(*) filter (where t.estado = 'falto'), 'costo', coalesce(sum(t.valor) filter (where t.estado = 'llego'), 0), 'pagado', coalesce(sum((select sum(monto) from public.egresos where turno_id = t.id)), 0),
        'puestos', (select coalesce(jsonb_agg(jsonb_build_object('puesto', y.cargo, 'turnos', y.n, 'faltas', y.f, 'costo', y.c) order by y.c desc), '[]') from (select t2.cargo, count(*) filter (where t2.estado = 'llego') as n, count(*) filter (where t2.estado = 'falto') as f, coalesce(sum(t2.valor) filter (where t2.estado = 'llego'), 0) as c
          from public.turnos t2 join public.noches n2 on n2.id = t2.noche_id where t2.local_id = p_local and t2.estado in ('llego','falto') and (n2.abre at time zone 'America/Santiago')::date between p_desde and p_hasta group by 1) y))
      from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'proveedores') then
    r := r || jsonb_build_object('proveedores', (select jsonb_build_object('compras', count(*), 'costo', coalesce(sum(c.total), 0), 'pagado', coalesce(sum((select sum(monto) from public.egresos where compra_id = c.id)), 0),
        'quienes', (select coalesce(jsonb_agg(jsonb_build_object('nombre', y.nombre, 'compras', y.n, 'costo', y.c) order by y.c desc), '[]') from (select p.nombre, count(*) as n, sum(c2.total) as c from public.compras c2 join public.proveedores p on p.id = c2.proveedor_id where c2.local_id = p_local and c2.estado = 'recibida' and (c2.recibida_en at time zone 'America/Santiago')::date between p_desde and p_hasta group by 1) y),
        'otros', (select coalesce(sum(d.monto), 0) from public.papeles d where d.local_id = p_local and d.tipo in ('boleta','factura') and d.compra_id is null and d.persona_id is null and d.artista_id is null and (coalesce(d.pagado, d.vence, (d.creado at time zone 'America/Santiago')::date)) between p_desde and p_hasta))
      from public.compras c where c.local_id = p_local and c.estado = 'recibida' and (c.recibida_en at time zone 'America/Santiago')::date between p_desde and p_hasta));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'artistas') then
    r := r || jsonb_build_object('artistas', (select jsonb_build_object('presentaciones', count(*), 'costo', coalesce(sum(s.monto), 0), 'pagado', coalesce(sum((select sum(monto) from public.egresos where presentacion_id = s.id)), 0), 'quienes', coalesce(jsonb_agg(jsonb_build_object('nombre', a.nombre, 'evento', n.nombre, 'costo', s.monto) order by n.abre), '[]'))
      from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and (n.abre at time zone 'America/Santiago')::date between p_desde and least(p_hasta, hoy)));
  end if;
  -- Lo que se debe hoy, venga de donde venga.
  r := r || jsonb_build_object('por_pagar', (select coalesce(jsonb_agg(to_jsonb(x) - 'area' order by x.vence nulls last, x.monto desc), '[]') from (
      select 'personal' as area, p.nombre as quien, 'Turnos' as por, null::date as vence, sum(t.valor - coalesce((select sum(monto) from public.egresos where turno_id = t.id), 0))::int as monto from public.turnos t join public.personas p on p.id = t.persona_id join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado = 'llego' and n.abre <= now() group by p.id
      union all select 'proveedores', p.nombre, 'Compra', c.vence, c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0)::int from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'recibida'
      union all select 'artistas', a.nombre, 'Presentación', (n.abre at time zone 'America/Santiago')::date, s.monto - coalesce((select sum(monto) from public.egresos where presentacion_id = s.id), 0)::int from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and n.abre <= now()
      union all select case when d.persona_id is not null or d.tipo = 'liquidacion' then 'personal' when d.artista_id is not null then 'artistas' else 'proveedores' end, coalesce((select nombre from public.personas where id = d.persona_id), (select nombre from public.proveedores where id = d.proveedor_id), (select nombre from public.artistas where id = d.artista_id), nullif(d.emisor, ''), d.nombre), d.nombre, d.vence, d.monto - d.retencion
        from public.papeles d where d.local_id = p_local and d.tipo in ('liquidacion','boleta','factura') and d.pagado is null and d.compra_id is null) x where x.monto > 0 and privado.tiene_rol(p_local, 'admin', x.area)));
  if privado.tiene_rol(p_local, 'admin', 'inventario') then
    r := r || jsonb_build_object('bajo_minimo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'queda', stock, 'minimo', minimo, 'unidad', unidad) order by nombre), '[]') from public.insumos where local_id = p_local and stock < minimo),
      'mermas', (select coalesce(jsonb_agg(jsonb_build_object('nombre', x.nombre, 'cantidad', x.c, 'unidad', x.unidad) order by x.nombre), '[]') from (select i.nombre, i.unidad, -sum(m.delta) as c from public.inventario_movimientos m join public.insumos i on i.id = m.insumo_id where i.local_id = p_local and m.motivo = 'merma' and (m.creado at time zone 'America/Santiago')::date between p_desde and p_hasta group by i.id) x));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'papeles') then
    r := r || jsonb_build_object('permisos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'estado', case when vence < hoy then 'vencido' when estado = 'listo' then 'al día' when estado = 'tramite' then 'en trámite' else 'falta' end, 'vence', vence) order by vence nulls last, nombre), '[]') from public.papeles where local_id = p_local and tipo = 'permiso'));
  end if;
  return r;
end $$;
create function public.informe_datos(p_local uuid, p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$ begin perform privado.exigir_rol(p_local, 'admin', 'numeros'); return privado.informe(p_local, p_desde, p_hasta); end $$;
create function public.guardar_informe(p_local uuid, p_datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; d date := (p_datos->>'desde')::date; h date := (p_datos->>'hasta')::date;
begin
  perform privado.exigir_rol(p_local, 'admin', 'numeros');
  insert into public.informes (local_id, titulo, para, desde, hasta, bloques, texto, datos, por) values (p_local, trim(p_datos->>'titulo'), coalesce(p_datos->>'para', ''), d, h, array(select jsonb_array_elements_text(p_datos->'bloques')), coalesce(p_datos->>'texto', ''), privado.informe(p_local, d, h), auth.uid()) returning id into v;
  return v;
end $$;

-- ───────────── Lo que lee el asistente ─────────────
-- Sin correos, teléfonos, notas internas ni archivos del personal. Nada de los clientes.
create function privado.ia_datos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; hoy date := (now() at time zone 'America/Santiago')::date;
begin
  select jsonb_build_object('local', l.nombre, 'tipo', l.tipo, 'eventos', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'publicada', n.publicada, 'cerrada', n.cerrada_en is not null or n.cierra < now(), 'con_plan', exists (select 1 from public.planes where noche_id = n.id)) order by n.abre), '[]')
      from (select * from public.noches where local_id = p_local and abre > now() - interval '30 days' order by abre desc limit 25) n)) into r from public.locales l where l.id = p_local;
  if privado.tiene_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario') then r := r || jsonb_build_object('por_revisar', public.vigilancia(p_local)); end if;
  if privado.tiene_rol(p_local, 'admin', 'numeros') then r := r || jsonb_build_object('ultimos_30_dias', privado.informe(p_local, hoy - 29, hoy)); end if;
  if privado.tiene_rol(p_local, 'admin', 'personal') then
    r := r || jsonb_build_object('personas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'cargo', cargo, 'trato', trato, 'valor', valor) order by nombre), '[]') from (select * from public.personas where local_id = p_local and activo order by nombre limit 150) p),
      'turnos', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'evento', n.id, 'cargo', t.cargo, 'persona', (select nombre from public.personas where id = t.persona_id), 'entra', t.entra, 'sale', t.sale, 'valor', t.valor, 'estado', t.estado, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where turno_id = t.id)) order by n.abre, t.cargo), '[]')
        from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and (n.cierra > now() or n.abre > now() - interval '30 days' and t.estado = 'llego' and t.valor > (select coalesce(sum(monto), 0) from public.egresos where turno_id = t.id))));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'proveedores') then
    r := r || jsonb_build_object('proveedores', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'rubro', rubro, 'dias_pago', dias_pago) order by nombre), '[]') from (select * from public.proveedores where local_id = p_local and activo order by nombre limit 100) p),
      'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'proveedor', p.nombre, 'estado', c.estado, 'para', c.para, 'evento', c.noche_id, 'total', c.total, 'vence', c.vence, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where compra_id = c.id), 'items', (select jsonb_agg(jsonb_build_object('id', i.id, 'insumo', i.insumo_id, 'nombre', i.nombre, 'cantidad', i.cantidad, 'medida', i.medida) order by i.orden) from public.compra_items i where i.compra_id = c.id)) order by c.creado desc), '[]')
        from (select * from public.compras where local_id = p_local and (estado in ('borrador','enviada') or estado = 'recibida' and recibida_en > now() - interval '60 days') order by creado desc limit 40) c join public.proveedores p on p.id = c.proveedor_id));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'inventario', 'proveedores') then
    r := r || jsonb_build_object('insumos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'queda', stock, 'unidad', unidad, 'minimo', minimo) order by nombre), '[]') from (select * from public.insumos where local_id = p_local order by nombre limit 200) i));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'artistas') then
    r := r || jsonb_build_object('artistas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'genero', genero, 'valor', valor, 'pide', pide) order by nombre), '[]') from (select * from public.artistas where local_id = p_local and activo order by nombre limit 100) a),
      'presentaciones', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'evento', s.noche_id, 'artista', a.nombre, 'llega', s.llega, 'hora', s.hora, 'termina', s.termina, 'monto', s.monto, 'estado', s.estado, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where presentacion_id = s.id)) order by n.abre, s.hora), '[]') from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and n.abre > now() - interval '30 days'));
  end if;
  return r || jsonb_build_object('documentos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', d.nombre, 'tipo', d.tipo, 'de', coalesce((select nombre from public.personas where id = d.persona_id), (select nombre from public.proveedores where id = d.proveedor_id), (select nombre from public.artistas where id = d.artista_id), nullif(d.emisor, '')), 'estado', d.estado, 'vence', d.vence, 'monto', d.monto, 'retencion', d.retencion, 'folio', d.folio, 'pagado', d.pagado, 'con_archivo', d.archivo is not null) order by d.vence nulls last), '[]')
    from (select * from public.papeles where local_id = p_local and privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id) and (pagado is null or pagado > hoy - 60) order by vence nulls last limit 150) d),
    'puede', jsonb_build_object('personal', privado.tiene_rol(p_local, 'admin', 'personal'), 'proveedores', privado.tiene_rol(p_local, 'admin', 'proveedores'), 'inventario', privado.tiene_rol(p_local, 'admin', 'inventario'), 'artistas', privado.tiene_rol(p_local, 'admin', 'artistas'), 'papeles', privado.tiene_rol(p_local, 'admin', 'papeles'), 'numeros', privado.tiene_rol(p_local, 'admin', 'numeros')));
end $$;

-- La llave de la empresa, cifrada. La lee solo el servidor, y nadie la vuelve a ver completa.
create table public.ia_llaves (grupo uuid primary key, cifrada text not null, pista text not null, por uuid references auth.users on delete set null, creada timestamptz not null default now());
alter table public.ia_llaves enable row level security; revoke all on public.ia_llaves from anon, authenticated; grant all on public.ia_llaves to service_role;

create function privado.ia_cupo(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('grupo', g.grupo, 'usadas', (select count(*) from public.ia_usos where local_id in (select id from public.locales where grupo = g.grupo) and creado >= date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago'),
    'tope', (select max(ia_tope) from public.locales where grupo = g.grupo), 'propia', exists (select 1 from public.ia_llaves where grupo = g.grupo)) from public.locales g where g.id = p_local
$$;
drop function public.ia_abrir(uuid);
create function public.ia_abrir(p_local uuid, p_noche uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb; uso uuid; plan jsonb;
begin
  perform privado.exigir_rol(p_local, 'admin', 'asistente');
  perform 1 from public.locales where grupo = (select grupo from public.locales where id = p_local) order by id for update; -- en fila: dos preguntas a la vez no pasan el tope
  c := privado.ia_cupo(p_local);
  if not (c->>'propia')::boolean and (c->>'usadas')::int >= (c->>'tope')::int then raise exception 'Ya se usaron las % preguntas de este mes. Se renuevan el día 1.', c->>'tope'; end if;
  if p_noche is not null and privado.tiene_rol(p_local, 'admin', 'planificar') and exists (select 1 from public.planes p join public.noches n on n.id = p.noche_id where p.noche_id = p_noche and n.local_id = p_local) then
    plan := public.plan_noche(p_noche) || jsonb_build_object('equipo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', e.nombre, 'cargo', e.rol) order by e.nombre), '[]') from public.equipo e where e.local_id = p_local and e.activo and e.rol <> 'totem'));
  end if;
  insert into public.ia_usos (local_id, user_id) values (p_local, auth.uid()) returning id into uso;
  return c || jsonb_build_object('uso', uso, 'usadas', (c->>'usadas')::int + 1, 'datos', privado.ia_datos(p_local) || jsonb_build_object('plan', plan));
end $$;
create function public.ia_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$ begin perform privado.exigir_rol(p_local, 'admin'); return (privado.ia_cupo(p_local) - 'grupo') || jsonb_build_object('pista', (select pista from public.ia_llaves where grupo = (select grupo from public.locales where id = p_local))); end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.ventas_entre(uuid, date, date), privado.informe(uuid, date, date), privado.ia_datos(uuid), privado.ia_cupo(uuid) from authenticated;
do $$ declare f regprocedure; begin
  foreach f in array array['public.informe_datos(uuid,date,date)','public.guardar_informe(uuid,jsonb)','public.ia_abrir(uuid,uuid)','public.ia_estado(uuid)']::regprocedure[] loop execute format('revoke execute on function %1$s from public, anon; grant execute on function %1$s to authenticated', f); end loop;
end $$;
