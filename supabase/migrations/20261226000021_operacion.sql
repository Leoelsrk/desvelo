-- 21. La operación completa: personal y turnos, proveedores y compras, artistas, documentos y lo que hay que pagar.
-- Desvelo registra y avisa. No paga, no contrata ni firma por nadie: aquí se anota lo que el local decidió.
alter table public.equipo drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
  and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas','papeles','planificar','personal','proveedores','artistas','asistente'] and (rol <> 'totem' or permisos = '{}'));
-- Con estas llaves la base impide mezclar datos de dos locales.
alter table public.noches add unique (id, local_id); alter table public.equipo add unique (id, local_id); alter table public.insumos add unique (id, local_id);

-- ───────────── Personal y turnos ─────────────
create table public.personas ( -- gente que trabaja en el local. No todas tienen cuenta en el portal. No se guarda RUT ni datos de salud
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  equipo_id uuid,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  cargo text not null check (length(trim(cargo)) between 1 and 40),
  trato text not null default 'por definir' check (trato in ('contrato','honorarios','empresa','por definir')),
  telefono text not null default '' check (length(telefono) <= 20), correo text not null default '' check (length(correo) <= 120),
  valor int not null default 0 check (valor between 0 and 100000000), -- por turno
  nota text not null default '' check (length(nota) <= 400),
  activo boolean not null default true, creado timestamptz not null default now(),
  unique (id, local_id), foreign key (equipo_id, local_id) references public.equipo (id, local_id) on delete set null (equipo_id)
);
create table public.turnos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null, noche_id uuid not null, persona_id uuid, -- sin persona: falta cubrirlo
  cargo text not null check (length(trim(cargo)) between 1 and 40),
  entra text not null check (entra ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), sale text not null check (sale ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  valor int not null default 0 check (valor between 0 and 100000000),
  estado text not null default 'abierto' check (estado in ('abierto','avisado','confirmado','no_puede','llego','falto')),
  llego_en timestamptz, salio_en timestamptz, nota text not null default '' check (length(nota) <= 400), creado timestamptz not null default now(),
  foreign key (noche_id, local_id) references public.noches (id, local_id) on delete cascade, foreign key (persona_id, local_id) references public.personas (id, local_id) on delete cascade
);
create index on public.turnos (noche_id); create index on public.turnos (persona_id);
create function privado.ordenar_turno() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.persona_id is null then new.estado := 'abierto'; elsif new.estado = 'abierto' or (tg_op = 'UPDATE' and new.persona_id is distinct from old.persona_id and new.estado = old.estado) then new.estado := 'avisado'; end if;
  if new.estado = 'llego' then new.llego_en := coalesce(new.llego_en, now()); else new.llego_en := null; new.salio_en := null; end if;
  return new;
end $$;
create trigger ordenar_turno before insert or update on public.turnos for each row execute function privado.ordenar_turno();

-- ───────────── Proveedores y compras ─────────────
create table public.proveedores (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80), rubro text not null default '' check (length(rubro) <= 60), contacto text not null default '' check (length(contacto) <= 80),
  correo text not null default '' check (length(correo) <= 120), telefono text not null default '' check (length(telefono) <= 20),
  dias_pago int not null default 30 check (dias_pago between 0 and 365), nota text not null default '' check (length(nota) <= 400),
  activo boolean not null default true, creado timestamptz not null default now(), unique (id, local_id)
);
create table public.compras (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null, proveedor_id uuid not null, noche_id uuid,
  estado text not null default 'borrador' check (estado in ('borrador','enviada','recibida','anulada')),
  para date, nota text not null default '' check (length(nota) <= 400), total int not null default 0 check (total between 0 and 2000000000), vence date, -- hasta cuándo se paga
  enviada_en timestamptz, recibida_en timestamptz, creado timestamptz not null default now(), unique (id, local_id),
  foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete cascade, foreign key (noche_id, local_id) references public.noches (id, local_id) on delete set null (noche_id)
);
create index on public.compras (local_id, creado);
create table public.compra_items (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null, local_id uuid not null, insumo_id uuid, -- sin insumo: no mueve el inventario
  nombre text not null check (length(trim(nombre)) between 1 and 80), cantidad numeric not null check (cantidad > 0 and cantidad <= 1000000), medida text not null default 'unidad' check (length(trim(medida)) between 1 and 20),
  rinde numeric not null default 1 check (rinde > 0 and rinde <= 1000000), -- cuánto suma cada una al inventario: una botella son 750 ml
  recibido numeric check (recibido >= 0), orden int not null default 0,
  foreign key (compra_id, local_id) references public.compras (id, local_id) on delete cascade, foreign key (insumo_id, local_id) references public.insumos (id, local_id) on delete set null (insumo_id)
);
create index on public.compra_items (compra_id);

-- ───────────── Artistas ─────────────
create table public.artistas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80), genero text not null default '' check (length(genero) <= 60), contacto text not null default '' check (length(contacto) <= 80),
  correo text not null default '' check (length(correo) <= 120), telefono text not null default '' check (length(telefono) <= 20), instagram text check (instagram ~ '^[a-z0-9._]{1,30}$'),
  valor int not null default 0 check (valor between 0 and 1000000000), pide text not null default '' check (length(pide) <= 1000), -- equipos, camarín, traslado
  nota text not null default '' check (length(nota) <= 400), activo boolean not null default true, creado timestamptz not null default now(), unique (id, local_id)
);
create table public.presentaciones (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null, noche_id uuid not null, artista_id uuid not null,
  llega text check (llega ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), hora text not null check (hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), termina text not null check (termina ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  monto int not null default 0 check (monto between 0 and 1000000000), estado text not null default 'conversando' check (estado in ('conversando','confirmado','cancelado')),
  equipos boolean not null default false, -- lo que pidió ya está resuelto
  en_app boolean not null default true, nota text not null default '' check (length(nota) <= 400), creado timestamptz not null default now(), unique (id, local_id),
  foreign key (noche_id, local_id) references public.noches (id, local_id) on delete cascade, foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete cascade
);
create index on public.presentaciones (noche_id);

-- ───────────── Lo que el local paga: se anota, no se transfiere desde aquí ─────────────
create table public.egresos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  turno_id uuid references public.turnos on delete cascade, compra_id uuid references public.compras on delete cascade, presentacion_id uuid references public.presentaciones on delete cascade,
  monto int not null check (monto between 1 and 2000000000), medio text not null check (medio in ('efectivo','transferencia','tarjeta','cheque')), nota text not null default '' check (length(nota) <= 200),
  clave uuid not null unique, por uuid references auth.users on delete set null, creado timestamptz not null default now(), check (num_nonnulls(turno_id, compra_id, presentacion_id) = 1)
);
create index on public.egresos (turno_id); create index on public.egresos (compra_id); create index on public.egresos (presentacion_id); create index on public.egresos (local_id, creado);

-- ───────────── Documentos: los papeles del local, y ahora también contratos, liquidaciones, boletas y facturas ─────────────
alter table public.papeles
  add column tipo text not null default 'permiso' check (tipo in ('permiso','contrato','liquidacion','boleta','factura','otro')),
  add column persona_id uuid, add column proveedor_id uuid, add column artista_id uuid, add column compra_id uuid, add column noche_id uuid,
  add column monto int not null default 0 check (monto between 0 and 2000000000), add column pagado date,
  add column folio text not null default '' check (length(folio) <= 30), add column emisor text not null default '' check (length(emisor) <= 80), -- quién la emitió, si no tiene ficha
  add column retencion int not null default 0 check (retencion between 0 and 2000000000), -- lo que se descuenta de la boleta de honorarios y se entrega al fisco
  add column origen text not null default 'manual' check (origen in ('manual','correo')),
  add check (retencion <= monto),
  add foreign key (persona_id, local_id) references public.personas (id, local_id) on delete cascade, add foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete cascade, add foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete cascade,
  add foreign key (compra_id, local_id) references public.compras (id, local_id) on delete set null (compra_id), add foreign key (noche_id, local_id) references public.noches (id, local_id) on delete set null (noche_id);
-- Un contrato o una liquidación la ve quien lleva al personal, no quien solo cuida las patentes.
create function privado.ve_documento(p_local uuid, p_tipo text, p_persona uuid, p_proveedor uuid, p_artista uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when p_persona is not null or p_tipo = 'liquidacion' then privado.tiene_rol(p_local, 'admin', 'personal') when p_artista is not null then privado.tiene_rol(p_local, 'admin', 'artistas')
    when p_proveedor is not null or p_tipo in ('boleta','factura') then privado.tiene_rol(p_local, 'admin', 'proveedores') else privado.tiene_rol(p_local, 'admin', 'papeles') end;
$$;
drop policy equipo on public.papeles;
create policy equipo on public.papeles for all to authenticated using (privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id)) with check (privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id));
grant insert (tipo, persona_id, proveedor_id, artista_id, compra_id, noche_id, monto, pagado, folio, emisor, retencion), update (tipo, persona_id, proveedor_id, artista_id, compra_id, noche_id, monto, pagado, folio, emisor, retencion) on public.papeles to authenticated;
create index on public.papeles (archivo);
-- El archivo sigue la misma regla que su ficha. Recién subido, antes de tener ficha, solo lo ve quien puede subir.
create function privado.sube_documentos(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and e.activo and e.local_id::text = split_part(p_ruta, '/', 1) and (e.rol = 'admin' or e.permisos && array['papeles','personal','proveedores','artistas']));
$$;
create or replace function privado.ve_papeles(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.sube_documentos(p_ruta) and not exists (select 1 from public.papeles p where p.archivo = p_ruta and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id));
$$;
drop policy "papeles: subir" on storage.objects;
create policy "papeles: subir" on storage.objects for insert to authenticated with check (bucket_id = 'papeles' and privado.sube_documentos(name));

do $$ declare t text; r text; begin
  for t, r in values ('personas','personal'), ('turnos','personal'), ('proveedores','proveedores'), ('compras','proveedores'), ('compra_items','proveedores'), ('artistas','artistas'), ('presentaciones','artistas') loop
    execute format('alter table public.%1$I enable row level security; revoke all on public.%1$I from anon, authenticated; grant all on public.%1$I to service_role; grant select on public.%1$I to authenticated;
      create policy equipo on public.%1$I for all to authenticated using (privado.tiene_rol(local_id, ''admin'', %2$L)) with check (privado.tiene_rol(local_id, ''admin'', %2$L))', t, r);
  end loop; end $$;
alter table public.egresos enable row level security; revoke all on public.egresos from anon, authenticated; grant all on public.egresos to service_role;
grant insert (id, local_id, equipo_id, nombre, cargo, trato, telefono, correo, valor, nota), update (equipo_id, nombre, cargo, trato, telefono, correo, valor, nota, activo) on public.personas to authenticated;
grant delete, update (persona_id, cargo, entra, sale, valor, estado, salio_en, nota) on public.turnos to authenticated;
grant insert (id, local_id, nombre, rubro, contacto, correo, telefono, dias_pago, nota), update (nombre, rubro, contacto, correo, telefono, dias_pago, nota, activo) on public.proveedores to authenticated;
grant insert (id, local_id, nombre, genero, contacto, correo, telefono, instagram, valor, pide, nota), update (nombre, genero, contacto, correo, telefono, instagram, valor, pide, nota, activo) on public.artistas to authenticated;
grant insert (id, local_id, noche_id, artista_id, llega, hora, termina, monto, estado, equipos, en_app, nota), delete, update (llega, hora, termina, monto, estado, equipos, en_app, nota) on public.presentaciones to authenticated;

-- ───────────── Turnos: pedir, cubrir, asistir ─────────────
create function public.pedir_turnos(p_noche uuid, p_cargo text, p_cantidad int, p_entra text, p_sale text, p_valor int, p_personas uuid[] default '{}') returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare n public.noches; r uuid[];
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'personal');
  if p_cantidad is null or p_cantidad not between 1 and 200 then raise exception 'Pide entre 1 y 200 turnos.'; end if;
  if cardinality(p_personas) > p_cantidad then raise exception 'Elegiste más personas que turnos.'; end if;
  with x as (insert into public.turnos (local_id, noche_id, persona_id, cargo, entra, sale, valor)
    select n.local_id, n.id, p_personas[i], trim(p_cargo), p_entra, p_sale, coalesce(nullif(p_valor, 0), (select valor from public.personas where id = p_personas[i]), 0) from generate_series(1, p_cantidad) i returning id) select array_agg(id) into r from x;
  return r;
end $$;
-- La misma persona a la misma hora en dos partes, también si es en otro local de la misma empresa.
create function privado.choque_turno(t public.turnos) returns text
language sql stable security definer set search_path = '' as $$
  select l.nombre || ', ' || n2.nombre from public.turnos o join public.noches n2 on n2.id = o.noche_id join public.noches n1 on n1.id = t.noche_id join public.locales l on l.id = o.local_id
    join public.personas p on p.id = t.persona_id join public.personas q on q.id = o.persona_id left join public.equipo e on e.id = p.equipo_id left join public.equipo f on f.id = q.equipo_id
  where o.id <> t.id and (q.id = p.id or e.user_id = f.user_id) and l.grupo = (select grupo from public.locales where id = t.local_id) and tstzrange(n1.abre, n1.cierra) && tstzrange(n2.abre, n2.cierra) and o.noche_id <> t.noche_id and o.estado not in ('no_puede','falto') limit 1;
$$;
create function public.turnos_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche; perform privado.exigir_rol(n.local_id, 'admin', 'personal');
  return (select coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object('nombre', p.nombre, 'telefono', p.telefono, 'correo', p.correo, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where turno_id = t.id), 'choque', case when t.persona_id is not null then privado.choque_turno(t) end)
      order by t.cargo, t.persona_id is null, p.nombre, t.creado), '[]') from public.turnos t left join public.personas p on p.id = t.persona_id where t.noche_id = n.id);
end $$;
create function public.personal(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'personal');
  return jsonb_build_object('personas', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('con_cuenta', p.equipo_id is not null, 'contrato', exists (select 1 from public.papeles d where d.persona_id = p.id and d.tipo = 'contrato' and d.estado = 'listo'),
        'turnos', (select count(*) from public.turnos t where t.persona_id = p.id and t.estado = 'llego'), 'faltas', (select count(*) from public.turnos t where t.persona_id = p.id and t.estado = 'falto'),
        'debe', (select coalesce(sum(t.valor - coalesce((select sum(monto) from public.egresos where turno_id = t.id), 0)), 0) from public.turnos t where t.persona_id = p.id and t.estado = 'llego')) order by p.nombre), '[]') from public.personas p where p.local_id = p_local),
    'sin_ficha', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'nombre', e.nombre, 'rol', e.rol) order by e.nombre), '[]') from public.equipo e where e.local_id = p_local and e.activo and e.rol <> 'totem' and not exists (select 1 from public.personas p where p.equipo_id = e.id)),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'cerrada', n.cerrada_en is not null or n.cierra < now(), 'turnos', (select count(*) from public.turnos t where t.noche_id = n.id), 'faltan', (select count(*) from public.turnos t where t.noche_id = n.id and t.estado in ('abierto','no_puede'))) order by n.abre), '[]')
      from (select * from public.noches where local_id = p_local and abre > now() - interval '45 days' order by abre desc limit 40) n));
end $$;
-- Cada persona con cuenta ve sus turnos y responde desde su teléfono.
create function public.mis_turnos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'local', l.nombre, 'direccion', l.direccion, 'evento', n.nombre, 'abre', n.abre, 'cargo', t.cargo, 'entra', t.entra, 'sale', t.sale, 'valor', t.valor, 'estado', t.estado) order by n.abre, t.entra), '[]')
  from public.turnos t join public.personas p on p.id = t.persona_id join public.equipo e on e.id = p.equipo_id join public.noches n on n.id = t.noche_id join public.locales l on l.id = t.local_id
  where e.user_id = auth.uid() and e.activo and n.cerrada_en is null and n.cierra > now();
$$;
create function public.responder_turno(p_turno uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.turnos t set estado = case when p_si then 'confirmado' else 'no_puede' end from public.personas p join public.equipo e on e.id = p.equipo_id
    where t.id = p_turno and p.id = t.persona_id and e.user_id = auth.uid() and e.activo and t.estado in ('avisado','confirmado','no_puede');
  if not found then raise exception 'Este turno ya cambió. Habla con administración.'; end if;
end $$;

-- ───────────── Compras: pedir, recibir, sumar al inventario ─────────────
create function public.guardar_compra(p_local uuid, p_datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.compras; v uuid := (p_datos->>'id')::uuid;
begin
  perform privado.exigir_rol(p_local, 'admin', 'proveedores');
  if jsonb_array_length(coalesce(p_datos->'items', '[]')) not between 1 and 100 then raise exception 'Agrega al menos un producto al pedido.'; end if;
  if v is null then insert into public.compras (local_id, proveedor_id) values (p_local, (p_datos->>'proveedor_id')::uuid) returning id into v; end if;
  update public.compras set proveedor_id = (p_datos->>'proveedor_id')::uuid, noche_id = (p_datos->>'noche_id')::uuid, para = (p_datos->>'para')::date, nota = coalesce(p_datos->>'nota', ''), total = coalesce((p_datos->>'total')::int, 0)
    where id = v and local_id = p_local and estado in ('borrador','enviada') returning * into c;
  if c.id is null then raise exception 'Este pedido ya se recibió o se anuló.'; end if;
  delete from public.compra_items where compra_id = c.id;
  insert into public.compra_items (compra_id, local_id, insumo_id, nombre, cantidad, medida, rinde, orden)
    select c.id, p_local, (x.d->>'insumo_id')::uuid, trim(x.d->>'nombre'), (x.d->>'cantidad')::numeric, coalesce(nullif(trim(x.d->>'medida'), ''), 'unidad'), coalesce((x.d->>'rinde')::numeric, 1), x.i from jsonb_array_elements(p_datos->'items') with ordinality x(d, i);
  return c.id;
end $$;
create function public.marcar_compra(p_compra uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.compras;
begin
  select * into c from public.compras where id = p_compra for update; perform privado.exigir_rol(c.local_id, 'admin', 'proveedores');
  if c.estado = 'recibida' then raise exception 'Este pedido ya se recibió. Si fue un error, deshaz la recepción.'; end if;
  if p_estado not in ('borrador','enviada','anulada') then raise exception 'Estado no válido.'; end if;
  update public.compras set estado = p_estado, enviada_en = case when p_estado = 'enviada' then coalesce(enviada_en, now()) end where id = c.id;
end $$;
-- p_items: [{id, recibido}]. Lo que no se nombra llegó completo.
create function public.recibir_compra(p_compra uuid, p_items jsonb default '[]', p_total int default null, p_vence date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.compras; i record; n uuid; quien text; dias int;
begin
  select * into c from public.compras where id = p_compra for update; perform privado.exigir_rol(c.local_id, 'admin', 'proveedores');
  if c.estado not in ('borrador','enviada') then raise exception 'Este pedido ya se recibió o se anuló.'; end if;
  select nombre, dias_pago into quien, dias from public.proveedores where id = c.proveedor_id; n := (privado.noche_vigente(c.local_id)).id;
  update public.compra_items t set recibido = coalesce((select (x->>'recibido')::numeric from jsonb_array_elements(p_items) x where (x->>'id')::uuid = t.id), t.cantidad) where compra_id = c.id;
  for i in select * from public.compra_items where compra_id = c.id and insumo_id is not null and recibido > 0 order by insumo_id loop
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por) values (i.insumo_id, n, 'compra', i.recibido * i.rinde, 'De ' || quien, auth.uid());
    update public.insumos set stock = stock + i.recibido * i.rinde where id = i.insumo_id;
  end loop;
  update public.compras set estado = 'recibida', recibida_en = now(), total = coalesce(p_total, total), vence = coalesce(p_vence, (now() at time zone 'America/Santiago')::date + dias) where id = c.id;
end $$;
create function public.deshacer_recepcion(p_compra uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.compras; i record;
begin
  select * into c from public.compras where id = p_compra for update; perform privado.exigir_rol(c.local_id, 'admin', 'proveedores');
  if c.estado <> 'recibida' then raise exception 'Este pedido no se ha recibido.'; end if;
  if exists (select 1 from public.egresos where compra_id = c.id) then raise exception 'Ya tiene pagos anotados. Quítalos primero.'; end if;
  for i in select * from public.compra_items where compra_id = c.id and insumo_id is not null and recibido > 0 order by insumo_id loop
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por) values (i.insumo_id, (privado.noche_vigente(c.local_id)).id, 'ajuste', -i.recibido * i.rinde, 'Recepción deshecha', auth.uid());
    update public.insumos set stock = stock - i.recibido * i.rinde where id = i.insumo_id;
  end loop;
  update public.compra_items set recibido = null where compra_id = c.id;
  update public.compras set estado = case when enviada_en is null then 'borrador' else 'enviada' end, recibida_en = null, vence = null where id = c.id;
end $$;
create function public.compras_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'proveedores');
  return jsonb_build_object('proveedores', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('compras', (select count(*) from public.compras c where c.proveedor_id = p.id and c.estado = 'recibida'),
        'debe', (select coalesce(sum(c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0)), 0) from public.compras c where c.proveedor_id = p.id and c.estado = 'recibida')) order by p.nombre), '[]') from public.proveedores p where p.local_id = p_local),
    'compras', (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('proveedor', p.nombre, 'correo', p.correo, 'telefono', p.telefono, 'evento', (select nombre from public.noches where id = c.noche_id),
        'pagado', (select coalesce(sum(monto), 0) from public.egresos where compra_id = c.id), 'factura', exists (select 1 from public.papeles d where d.compra_id = c.id),
        'items', (select jsonb_agg(to_jsonb(i) order by i.orden) from public.compra_items i where i.compra_id = c.id)) order by c.creado desc), '[]')
      from (select * from public.compras where local_id = p_local order by estado in ('borrador','enviada') desc, creado desc limit 120) c join public.proveedores p on p.id = c.proveedor_id),
    'insumos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'unidad', unidad, 'stock', stock, 'minimo', minimo) order by nombre), '[]') from public.insumos where local_id = p_local),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'abre', abre) order by abre), '[]') from public.noches where local_id = p_local and cerrada_en is null and cierra > now()));
end $$;

-- ───────────── Artistas y pagos ─────────────
create function public.artistas_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'artistas');
  return jsonb_build_object('artistas', (select coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object('veces', (select count(*) from public.presentaciones s join public.noches n on n.id = s.noche_id where s.artista_id = a.id and s.estado = 'confirmado' and n.abre < now())) order by a.nombre), '[]') from public.artistas a where a.local_id = p_local),
    'presentaciones', (select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object('artista', a.nombre, 'pide', a.pide, 'telefono', a.telefono, 'correo', a.correo, 'evento', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where presentacion_id = s.id),
        'contrato', exists (select 1 from public.papeles d where d.artista_id = a.id and d.tipo = 'contrato' and d.estado = 'listo' and (d.noche_id is null or d.noche_id = n.id))) order by n.abre, s.hora), '[]')
      from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and n.abre > now() - interval '90 days'),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'abre', abre, 'cierra', cierra) order by abre), '[]') from public.noches where local_id = p_local and cerrada_en is null and cierra > now()));
end $$;
-- Quién toca, para la gente que mira el evento en la app. Sin montos ni contactos.
create function public.cartel_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nombre', a.nombre, 'genero', a.genero, 'instagram', a.instagram, 'hora', s.hora) order by (s.hora < '12:00'), s.hora), '[]')
  from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.noche_id = p_noche and s.estado = 'confirmado' and s.en_app and n.publicada;
$$;
create function public.anotar_pago(p_tipo text, p_id uuid, p_monto int, p_medio text, p_clave uuid, p_nota text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare l uuid; r uuid;
begin
  if p_tipo = 'turno' then select local_id into l from public.turnos where id = p_id; perform privado.exigir_rol(l, 'admin', 'personal');
  elsif p_tipo = 'compra' then select local_id into l from public.compras where id = p_id; perform privado.exigir_rol(l, 'admin', 'proveedores');
  elsif p_tipo = 'artista' then select local_id into l from public.presentaciones where id = p_id; perform privado.exigir_rol(l, 'admin', 'artistas');
  else raise exception 'No se sabe qué pago es.'; end if;
  select id into r from public.egresos where clave = p_clave; if r is not null then return r; end if; -- doble toque
  insert into public.egresos (local_id, turno_id, compra_id, presentacion_id, monto, medio, nota, clave, por)
    values (l, case when p_tipo = 'turno' then p_id end, case when p_tipo = 'compra' then p_id end, case when p_tipo = 'artista' then p_id end, p_monto, p_medio, coalesce(p_nota, ''), p_clave, auth.uid()) returning id into r;
  return r;
end $$;
create function public.pagos_anotados(p_tipo text, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l uuid;
begin
  select case p_tipo when 'turno' then (select local_id from public.turnos where id = p_id) when 'compra' then (select local_id from public.compras where id = p_id) when 'artista' then (select local_id from public.presentaciones where id = p_id) end into l;
  perform privado.exigir_rol(l, 'admin', case p_tipo when 'turno' then 'personal' when 'compra' then 'proveedores' else 'artistas' end);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'monto', monto, 'medio', medio, 'nota', nota, 'creado', creado, 'por', privado.nombre_equipo(l, por)) order by creado), '[]') from public.egresos where p_id in (turno_id, compra_id, presentacion_id));
end $$;
create function public.quitar_pago(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.egresos;
begin
  select * into e from public.egresos where id = p_pago; perform privado.exigir_rol(e.local_id, 'admin', case when e.turno_id is not null then 'personal' when e.compra_id is not null then 'proveedores' else 'artistas' end);
  delete from public.egresos where id = e.id;
end $$;

-- ───────────── Vigilancia: lo que está por vencer, falta o se debe. Cada persona ve solo lo de sus permisos ─────────────
create function public.vigilancia(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'America/Santiago')::date;
begin
  if not privado.tiene_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario') then raise exception 'Tu rol no permite hacer esto.'; end if;
  return (with a(area, nivel, que, detalle, ir, ref, dia) as (
    select case when d.persona_id is not null or d.tipo = 'liquidacion' then 'personal' when d.artista_id is not null then 'artistas' when d.proveedor_id is not null or d.tipo in ('boleta','factura') then 'proveedores' else 'papeles' end,
        case when d.vence < hoy then 1 else 2 end,
        case when d.tipo in ('liquidacion','boleta','factura') then case when d.vence < hoy then 'Pago atrasado: ' else 'Por pagar: ' end || d.nombre when d.vence < hoy then 'Venció: ' || d.nombre when d.estado <> 'listo' and d.tipo = 'contrato' then 'Contrato sin firmar: ' || d.nombre
          when d.estado = 'falta' then 'Falta: ' || d.nombre when d.estado = 'tramite' then 'En trámite: ' || d.nombre else 'Por vencer: ' || d.nombre end,
        coalesce((select nombre from public.personas where id = d.persona_id), (select nombre from public.proveedores where id = d.proveedor_id), (select nombre from public.artistas where id = d.artista_id), nullif(d.emisor, ''), d.a_cargo), 'papeles', d.id, d.vence
      from public.papeles d where d.local_id = p_local and case when d.tipo in ('liquidacion','boleta','factura') then d.pagado is null and d.compra_id is null and (d.vence is null or d.vence <= hoy + d.avisar_dias) else d.estado <> 'listo' or d.vence <= hoy + d.avisar_dias end
    union all select 'personal', case when min(n.abre) < now() + interval '2 days' then 1 else 2 end, case count(*) when 1 then 'Falta 1 persona: ' else 'Faltan ' || count(*) || ' personas: ' end || t.cargo, n.nombre, 'personal', n.id, (min(n.abre) at time zone 'America/Santiago')::date
      from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado in ('abierto','no_puede') and n.cerrada_en is null and n.cierra > now() group by n.id, t.cargo
    union all select 'personal', 2, 'Sin confirmar: ' || string_agg(p.nombre, ', ' order by p.nombre), n.nombre, 'personal', n.id, (min(n.abre) at time zone 'America/Santiago')::date
      from public.turnos t join public.noches n on n.id = t.noche_id join public.personas p on p.id = t.persona_id where t.local_id = p_local and t.estado = 'avisado' and n.cerrada_en is null and n.abre between now() and now() + interval '3 days' group by n.id
    union all select 'personal', 2, 'Sin contrato guardado: ' || string_agg(distinct p.nombre, ', '), 'Tienen turnos por venir. Confirma con tu contador qué corresponde', 'personal', null, null
      from public.personas p where p.local_id = p_local and p.trato <> 'empresa' and exists (select 1 from public.turnos t join public.noches n on n.id = t.noche_id where t.persona_id = p.id and n.cerrada_en is null and n.cierra > now()) and not exists (select 1 from public.papeles d where d.persona_id = p.id and d.tipo = 'contrato') having count(*) > 0
    union all select 'personal', 2, 'Turnos por pagar: ' || count(distinct x.persona_id) || ' personas', '$' || replace(to_char(sum(x.falta), 'FM999,999,999,999'), ',', '.'), 'personal', null, null
      from (select t.persona_id, t.valor - coalesce((select sum(monto) from public.egresos where turno_id = t.id), 0) as falta from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado = 'llego' and (n.cerrada_en is not null or n.cierra < now())) x where x.falta > 0 having count(*) > 0
    union all select 'proveedores', 1, 'No ha llegado el pedido a ' || p.nombre, 'Pregúntale cuándo llega', 'proveedores', c.id, c.para from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'enviada' and c.para < hoy
    union all select 'proveedores', 2, 'Pedido sin enviar a ' || p.nombre, 'Quedó escrito y falta mandarlo', 'proveedores', c.id, c.para from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'borrador' and (c.para <= hoy + 4 or c.creado < now() - interval '3 days')
    union all select 'proveedores', case when x.vence < hoy then 1 else 2 end, case when x.vence < hoy then 'Pago atrasado a ' else 'Por pagar a ' end || x.nombre, '$' || replace(to_char(x.falta, 'FM999,999,999,999'), ',', '.'), 'proveedores', x.id, x.vence
      from (select c.id, c.vence, p.nombre, c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0) as falta from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'recibida') x where x.falta > 0 and x.vence <= hoy + 7
    union all select 'inventario', 2, case count(*) when 1 then '1 insumo bajo el mínimo' else count(*) || ' insumos bajo el mínimo' end, string_agg(i.nombre, ', ' order by i.nombre), 'inventario', null, null from public.insumos i where i.local_id = p_local and i.stock < i.minimo having count(*) > 0
    union all select 'artistas', case when n.abre < now() + interval '4 days' then 1 else 2 end, case when s.estado = 'conversando' then 'Sin confirmar: ' else 'Falta contrato: ' end || a.nombre, n.nombre, 'artistas', s.id, (n.abre at time zone 'America/Santiago')::date
      from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and n.cerrada_en is null and n.abre between now() and now() + interval '21 days'
        and (s.estado = 'conversando' or s.estado = 'confirmado' and not exists (select 1 from public.papeles d where d.artista_id = a.id and d.tipo = 'contrato' and d.estado = 'listo' and (d.noche_id is null or d.noche_id = n.id)))
    union all select 'artistas', 2, 'Saldo por pagar: ' || x.nombre, '$' || replace(to_char(x.falta, 'FM999,999,999,999'), ',', '.'), 'artistas', x.id, x.dia
      from (select s.id, a.nombre, (n.abre at time zone 'America/Santiago')::date as dia, s.monto - coalesce((select sum(monto) from public.egresos where presentacion_id = s.id), 0) as falta from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and n.cierra < now()) x where x.falta > 0
    union all select 'planificar', case when min(n.abre) < now() + interval '3 days' then 1 else 2 end, case count(*) when 1 then '1 tarea atrasada' else count(*) || ' tareas atrasadas' end, n.nombre, 'planificar', n.id, (min(n.abre) at time zone 'America/Santiago')::date
      from public.plan_tarjetas t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado < 2 and t.para < hoy and n.cerrada_en is null and n.cierra > now() group by n.id)
  select coalesce(jsonb_agg(to_jsonb(a) order by a.nivel, a.dia nulls last, a.que), '[]') from a where privado.tiene_rol(p_local, 'admin', a.area));
end $$;

-- Lo ya comprometido para un evento, con nombre y apellido: turnos, pedidos y artistas.
create function privado.comprometido(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('personal', (select coalesce(sum(valor), 0) from public.turnos where noche_id = p_noche and estado not in ('no_puede','falto')), 'proveedores', (select coalesce(sum(total), 0) from public.compras where noche_id = p_noche and estado <> 'anulada'),
    'artistas', (select coalesce(sum(monto), 0) from public.presentaciones where noche_id = p_noche and estado <> 'cancelado'), 'pagado', (select coalesce(sum(e.monto), 0) from public.egresos e left join public.turnos t on t.id = e.turno_id left join public.compras c on c.id = e.compra_id left join public.presentaciones s on s.id = e.presentacion_id where p_noche in (t.noche_id, c.noche_id, s.noche_id)));
$$;
do $$ declare d text; f regprocedure; de text; a text; begin
  for f, de, a in values
    ('public.plan_noche(uuid)'::regprocedure, '''gasto_habitual'', hist,', '''comprometido'', case when privado.tiene_rol(n.local_id, ''admin'') then privado.comprometido(n.id) end, ''gasto_habitual'', hist,'),
    ('public.plan_noche(uuid)'::regprocedure, 'where p.local_id = n.local_id and (p.estado', 'where p.local_id = n.local_id and p.tipo = ''permiso'' and (p.estado'),
    ('public.avisos_plan(uuid)'::regprocedure, 'where local_id = p_local and (estado', 'where local_id = p_local and tipo = ''permiso'' and (estado'),
    ('public.mis_locales()'::regprocedure, '(select count(*) from public.papeles x where x.local_id = l.id and (x.estado <> ''listo'' or x.vence <= (now() at time zone ''America/Santiago'')::date + x.avisar_dias))', 'jsonb_array_length(public.vigilancia(l.id))')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %: %', f, de; end if; execute replace(d, de, a);
  end loop; end $$;

revoke execute on function privado.ordenar_turno(), privado.choque_turno(public.turnos), privado.comprometido(uuid), privado.ve_documento(uuid, text, uuid, uuid, uuid), privado.sube_documentos(text) from public, anon, authenticated;
grant execute on function privado.ve_documento(uuid, text, uuid, uuid, uuid), privado.sube_documentos(text) to authenticated;
do $$ declare f regprocedure; begin
  foreach f in array array['public.pedir_turnos(uuid,text,int,text,text,int,uuid[])','public.turnos_noche(uuid)','public.personal(uuid)','public.mis_turnos()','public.responder_turno(uuid,boolean)','public.guardar_compra(uuid,jsonb)','public.marcar_compra(uuid,text)','public.recibir_compra(uuid,jsonb,int,date)','public.deshacer_recepcion(uuid)','public.compras_local(uuid)','public.artistas_local(uuid)','public.anotar_pago(text,uuid,int,text,uuid,text)','public.pagos_anotados(text,uuid)','public.quitar_pago(uuid)','public.vigilancia(uuid)','public.cartel_noche(uuid)']::regprocedure[] loop
    execute format('revoke execute on function %1$s from public, anon; grant execute on function %1$s to authenticated', f);
  end loop; end $$;
