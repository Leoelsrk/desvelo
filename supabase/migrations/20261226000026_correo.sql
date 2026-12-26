-- Boletas y facturas que llegan por correo. Cada local tiene su buzón. Lo que calza con lo esperado se registra solo; lo demás queda por revisar, con el motivo.
-- Registrar no es pagar: los pagos los anota siempre una persona.

create table public.buzones ( -- la clave va en la dirección del local: boletas+clave@dominio
  local_id uuid primary key references public.locales on delete cascade, clave text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), ultimo timestamptz, creado timestamptz not null default now()
);
create table public.recibidos (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade,
  estado text not null default 'revisar' check (estado in ('revisar','registrado','descartado')), solo boolean not null default false, -- se registró sin que nadie lo tocara
  tipo text not null default 'factura' check (tipo in ('boleta','factura','otro')), origen text not null default 'correo' check (origen in ('correo','subido')),
  de text not null default '' check (length(de) <= 120), asunto text not null default '' check (length(asunto) <= 200),
  emisor text not null default '' check (length(emisor) <= 80), emisor_huella text not null default '' check (length(emisor_huella) <= 64), -- el número tributario no se guarda: solo una huella para reconocerlo la próxima vez
  folio text not null default '' check (length(folio) <= 30), fecha date, vence date, detalle text not null default '' check (length(detalle) <= 400),
  monto int not null default 0 check (monto between 0 and 2000000000), retencion int not null default 0 check (retencion between 0 and 2000000000), moneda text not null default '' check (moneda ~ '^([A-Z]{3})?$'),
  archivo text check (length(archivo) <= 200 and archivo like local_id::text || '/%'), nombre_archivo text not null default '' check (length(nombre_archivo) <= 120), huella text not null default '' check (length(huella) <= 64),
  lectura text not null default 'no' check (lectura in ('xml','ia','no')), motivos text[] not null default '{}',
  persona_id uuid, proveedor_id uuid, artista_id uuid, compra_id uuid, noche_id uuid, papel_id uuid references public.papeles on delete set null,
  por uuid references auth.users on delete set null, resuelto_en timestamptz, creado timestamptz not null default now(),
  check (retencion <= monto), check (num_nonnulls(persona_id, proveedor_id, artista_id) <= 1),
  foreign key (persona_id, local_id) references public.personas (id, local_id) on delete set null (persona_id), foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete set null (proveedor_id), foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete set null (artista_id),
  foreign key (compra_id, local_id) references public.compras (id, local_id) on delete set null (compra_id), foreign key (noche_id, local_id) references public.noches (id, local_id) on delete set null (noche_id)
);
create index on public.recibidos (local_id, estado, creado); create index on public.recibidos (archivo); create index on public.recibidos (papel_id);
create table public.emisores ( -- quién es quién, aprendido cuando una persona lo confirma
  local_id uuid not null references public.locales on delete cascade, huella text not null, persona_id uuid, proveedor_id uuid, artista_id uuid, primary key (local_id, huella),
  check (num_nonnulls(persona_id, proveedor_id, artista_id) = 1),
  foreign key (persona_id, local_id) references public.personas (id, local_id) on delete cascade, foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete cascade, foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete cascade
);
do $$ declare t text; begin foreach t in array array['buzones','recibidos','emisores'] loop execute format('alter table public.%1$I enable row level security; revoke all on public.%1$I from anon, authenticated; grant all on public.%1$I to service_role', t); end loop; end $$;
grant select on public.recibidos to authenticated;
create policy equipo on public.recibidos for select to authenticated using (privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id));

update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','application/xml'] where id = 'papeles';
create or replace function privado.ve_papeles(p_ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.sube_documentos(p_ruta) and not exists (select 1 from public.papeles p where p.archivo = p_ruta and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id))
    and not exists (select 1 from public.recibidos p where p.archivo = p_ruta and p.papel_id is null and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id)) $$;

/** Para comparar nombres: sin tildes, signos ni el tipo de sociedad. */
create function privado.llano(p text) returns text language sql immutable set search_path = '' as $$
  select trim(regexp_replace(regexp_replace(' ' || regexp_replace(translate(lower(coalesce(p, '')), 'áàäâéèëêíìïîóòöôúùüûñç', 'aaaaeeeeiiiioooouuuunc'), '[.]', '', 'g') || ' ', '[^a-z0-9]+', ' ', 'g'), ' (spa|ltda|limitada|sa|eirl|gmbh|ug|kg|ag|sl|srl|sas|inc|llc|ltd) ', ' ', 'g')) $$;
create function public.mi_buzon(p_local uuid, p_nuevo boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare b public.buzones;
begin
  if p_nuevo then perform privado.exigir_rol(p_local, 'admin'); else perform privado.exigir_rol(p_local, 'admin', 'papeles', 'proveedores', 'personal', 'artistas'); end if;
  perform privado.exigir_modulo(p_local, 'papeles');
  insert into public.buzones (local_id) values (p_local) on conflict (local_id) do update set clave = case when p_nuevo then substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) else public.buzones.clave end returning * into b;
  return jsonb_build_object('clave', b.clave, 'ultimo', b.ultimo);
end $$;

/** El servidor pregunta de qué local es un buzón. */
create function public.abrir_buzon(p_clave text) returns uuid language plpgsql security definer set search_path = '' as $$
declare l uuid;
begin
  update public.buzones b set ultimo = now() from public.locales x join public.clientes c on c.id = x.grupo where b.clave = lower(p_clave) and x.id = b.local_id and not x.archivado and c.estado <> 'cerrado' and 'papeles' = any(c.modulos) returning b.local_id into l;
  if (select count(*) from public.recibidos where local_id = l and creado > now() - interval '1 day') >= 200 then return null; end if; -- una avalancha no llena el local
  return l;
end $$;
/** ¿Se puede gastar una lectura con inteligencia artificial en esto? Cuenta contra el mismo tope del asistente. Lo que manda un desconocido tiene además su propio tope por día. */
create function public.leer_con_ia(p_local uuid, p_de text, p_user uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb; conocido boolean;
begin
  if not privado.con_modulo(p_local, 'asistente') then return jsonb_build_object('puede', false); end if;
  perform 1 from public.locales where grupo = (select grupo from public.locales where id = p_local) order by id for update;
  c := privado.ia_cupo(p_local);
  if not (c->>'propia')::boolean and (c->>'usadas')::int >= (c->>'tope')::int then return jsonb_build_object('puede', false); end if;
  conocido := p_user is not null or p_de <> '' and exists (select 1 from (select correo from public.proveedores where local_id = p_local and activo union all select correo from public.personas where local_id = p_local and activo union all select correo from public.artistas where local_id = p_local and activo) x where lower(x.correo) = lower(p_de));
  if not conocido and (select count(*) from public.recibidos where local_id = p_local and lectura = 'ia' and creado > now() - interval '1 day') >= 30 then return jsonb_build_object('puede', false); end if;
  insert into public.ia_usos (local_id, user_id) values (p_local, p_user);
  return jsonb_build_object('puede', true, 'grupo', c->>'grupo', 'propia', c->'propia');
end $$;

create function privado.anotar_papel(r public.recibidos) returns uuid language sql security definer set search_path = '' as $$
  insert into public.papeles (local_id, nombre, tipo, detalle, estado, vence, avisar_dias, archivo, persona_id, proveedor_id, artista_id, compra_id, noche_id, monto, retencion, folio, emisor, origen)
    values (r.local_id, left(case r.tipo when 'boleta' then 'Boleta' when 'factura' then 'Factura' else 'Documento' end || coalesce(' ' || nullif(r.folio, ''), '') || coalesce(' de ' || nullif(coalesce((select nombre from public.personas where id = r.persona_id), (select nombre from public.proveedores where id = r.proveedor_id), (select nombre from public.artistas where id = r.artista_id), r.emisor), ''), ''), 80),
      r.tipo, r.detalle, 'listo', case when r.tipo <> 'otro' then coalesce(r.vence, coalesce(r.fecha, r.creado::date) + coalesce((select dias_pago from public.proveedores where id = r.proveedor_id), 30)) end, 7, r.archivo, r.persona_id, r.proveedor_id, r.artista_id, r.compra_id, r.noche_id, r.monto, r.retencion, r.folio, case when num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 0 then r.emisor else '' end, case r.origen when 'correo' then 'correo' else 'manual' end)
  returning id $$;

/** ¿Había algo por este monto? Un pedido, un turno, una presentación o una cuenta que se repite. */
create function privado.calza(r public.recibidos, out ok boolean, out compra uuid, out noche uuid, out motivo text) language plpgsql stable security definer set search_path = '' as $$
declare dia date := coalesce(r.fecha, r.creado::date); iva numeric := coalesce((select (t->>'pct')::numeric from jsonb_array_elements(privado.tasas_de(r.local_id)) t where t->>'sobre' = 'venta' limit 1), 0); liquido int := r.monto - r.retencion; otro int; holgura numeric := greatest(r.monto * 0.01, 1); z text := privado.zona(r.local_id);
begin
  ok := false;
  if r.proveedor_id is not null then
    select c.id, c.noche_id into compra, noche from public.compras c where c.local_id = r.local_id and c.proveedor_id = r.proveedor_id and c.estado in ('enviada','recibida') and c.creado > now() - interval '120 days' and not exists (select 1 from public.papeles d where d.compra_id = c.id and d.tipo in ('factura','boleta'))
      and (abs(c.total - r.monto) <= holgura or abs(round(c.total * (1 + iva / 100)) - r.monto) <= holgura) order by abs(c.creado::date - dia) limit 1;
    ok := compra is not null; if ok then return; end if;
    select c.total into otro from public.compras c where c.local_id = r.local_id and c.proveedor_id = r.proveedor_id and c.estado in ('enviada','recibida') and c.creado > now() - interval '45 days' and not exists (select 1 from public.papeles d where d.compra_id = c.id and d.tipo in ('factura','boleta')) order by c.creado desc limit 1;
    if otro is not null then motivo := 'El pedido era por ' || privado.plata(r.local_id, otro) || ' y aquí dice ' || privado.plata(r.local_id, r.monto) || '.'; return; end if;
    ok := exists (select 1 from (select d.monto from public.papeles d where d.local_id = r.local_id and d.proveedor_id = r.proveedor_id and d.tipo in ('factura','boleta') and d.monto > 0 order by d.creado desc limit 1) u where abs(u.monto - r.monto) <= u.monto * 0.1); -- una cuenta que se repite, como el internet
    if not ok then motivo := 'No hay un pedido por ese monto.'; end if;
  elsif r.persona_id is not null then
    select t.noche_id into noche from public.turnos t join public.noches n on n.id = t.noche_id where t.persona_id = r.persona_id and t.estado = 'llego' and (n.abre at time zone z)::date between dia - 60 and dia + 1 and (abs(t.valor - r.monto) <= holgura or abs(t.valor - liquido) <= holgura) order by n.abre desc limit 1;
    ok := noche is not null or exists (select 1 from public.turnos t join public.noches n on n.id = t.noche_id where t.persona_id = r.persona_id and t.estado = 'llego' and (n.abre at time zone z)::date between dia - 60 and dia + 1 group by date_trunc('month', n.abre at time zone z) having abs(sum(t.valor) - r.monto) <= holgura or abs(sum(t.valor) - liquido) <= holgura);
    if not ok then motivo := 'No calza con los turnos trabajados.'; end if;
  elsif r.artista_id is not null then
    select s.noche_id into noche from public.presentaciones s join public.noches n on n.id = s.noche_id where s.artista_id = r.artista_id and s.estado = 'confirmado' and (n.abre at time zone z)::date between dia - 90 and dia + 90 and (abs(s.monto - r.monto) <= holgura or abs(s.monto - liquido) <= holgura) order by abs((n.abre at time zone z)::date - dia) limit 1;
    ok := noche is not null; if not ok then motivo := 'No calza con lo acordado por su presentación.'; end if;
  end if;
end $$;
/** Lo que está mal en el documento mismo, sin contar de dónde viene. */
create function privado.reparos(r public.recibidos) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare m text[] := '{}'; l public.locales; pct numeric; hoy date; afuera boolean;
begin
  select * into l from public.locales where id = r.local_id; hoy := (now() at time zone l.zona_horaria)::date;
  if r.tipo = 'otro' then return m; end if;
  if r.monto = 0 then return array['No se pudo leer el total.']; end if;
  if r.moneda not in ('', l.moneda) then m := m || format('Viene en %s y este local trabaja en %s.', r.moneda, l.moneda); end if;
  if r.fecha > hoy + 3 then m := m || 'Tiene fecha de más adelante.'::text; elsif r.fecha < hoy - 120 then m := m || 'Es de hace más de cuatro meses.'::text; end if;
  if r.folio <> '' and exists (select 1 from public.papeles d where d.local_id = r.local_id and d.tipo = r.tipo and lower(d.folio) = lower(r.folio) and d.id is distinct from r.papel_id and (d.persona_id, d.proveedor_id, d.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id) and (num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1 or privado.llano(d.emisor) = privado.llano(r.emisor))) then m := m || 'Ya hay una registrada con ese número.'::text;
  elsif num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1 and exists (select 1 from public.papeles d where d.local_id = r.local_id and d.tipo in ('boleta','factura') and d.monto = r.monto and d.id is distinct from r.papel_id and d.creado > now() - interval '15 days' and (d.persona_id, d.proveedor_id, d.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id)) then m := m || 'Hace poco llegó otra por el mismo monto.'::text; end if;
  if r.tipo = 'boleta' then
    afuera := (select a.pais <> l.pais from public.artistas a where a.id = r.artista_id);
    select (t->>'pct')::numeric into pct from jsonb_array_elements(privado.tasas_de(r.local_id)) t where t->>'sobre' = case when afuera then 'artista_extranjero' else 'honorarios' end limit 1;
    if pct > 0 and r.retencion = 0 then m := m || format('No trae %s. La tasa vigente es %s%%.', lower(coalesce(l.palabras->>'retencion', 'retención')), replace(trim_scale(pct)::text, '.', ','));
    elsif pct > 0 and abs(r.retencion - r.monto * pct / 100) > greatest(r.monto * 0.005, 2) then m := m || format('Descuenta %s y la tasa vigente es %s%%.', privado.plata(r.local_id, r.retencion), replace(trim_scale(pct)::text, '.', ',')); end if;
  end if;
  return m;
end $$;

/** Entra un documento ya leído. Solo el servidor puede llamarla. */
create function public.recibir_documento(p_local uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.recibidos; n int; seguro boolean := false; c record; confiable boolean := coalesce((p->>'verificado')::boolean, false);
begin
  perform pg_advisory_xact_lock(hashtextextended(p_local::text, 26));
  if coalesce(p->>'huella', '') <> '' then select * into r from public.recibidos where local_id = p_local and huella = p->>'huella' and estado <> 'descartado' limit 1; if r.id is not null then return jsonb_build_object('id', r.id, 'estado', r.estado, 'repetido', true); end if; end if;
  r.id := gen_random_uuid(); r.local_id := p_local; r.creado := now(); r.estado := 'revisar'; r.solo := false; r.motivos := '{}';
  r.tipo := case when p->>'tipo' in ('boleta','factura') then p->>'tipo' else 'otro' end; r.origen := case p->>'origen' when 'subido' then 'subido' else 'correo' end;
  r.de := left(lower(coalesce(p->>'de', '')), 120); r.asunto := left(coalesce(p->>'asunto', ''), 200); r.emisor := left(trim(coalesce(p->>'emisor', '')), 80); r.emisor_huella := left(coalesce(p->>'emisor_huella', ''), 64);
  r.folio := left(trim(coalesce(p->>'folio', '')), 30); r.fecha := (p->>'fecha')::date; r.vence := (p->>'vence')::date; r.detalle := left(coalesce(p->>'detalle', ''), 400);
  r.monto := least(greatest(coalesce((p->>'monto')::bigint, 0), 0), 2000000000); r.retencion := case when r.tipo = 'boleta' then least(greatest(coalesce((p->>'retencion')::bigint, 0), 0), r.monto) else 0 end; r.moneda := case when p->>'moneda' ~ '^[A-Z]{3}$' then p->>'moneda' else '' end;
  r.archivo := p->>'archivo'; r.nombre_archivo := left(coalesce(p->>'nombre_archivo', ''), 120); r.huella := left(coalesce(p->>'huella', ''), 64); r.lectura := coalesce(p->>'lectura', 'no');

  -- Quién la emitió: por su número tributario ya confirmado, por su correo, o por el nombre
  if r.emisor_huella <> '' then select e.persona_id, e.proveedor_id, e.artista_id into r.persona_id, r.proveedor_id, r.artista_id from public.emisores e where e.local_id = p_local and e.huella = r.emisor_huella; seguro := num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1; end if;
  if not seguro then
    for c in select x.via, count(*) as cuantos, (array_agg(x.persona))[1] as persona, (array_agg(x.proveedor))[1] as proveedor, (array_agg(x.artista))[1] as artista from (
        select v.via, y.* from (select id as persona, null::uuid as proveedor, null::uuid as artista, nombre, correo from public.personas where local_id = p_local and activo union all select null, id, null, nombre, correo from public.proveedores where local_id = p_local and activo union all select null, null, id, nombre, correo from public.artistas where local_id = p_local and activo) y, (values (1), (2)) v(via)
        where case v.via when 1 then r.de <> '' and lower(trim(y.correo)) = r.de else r.emisor <> '' and privado.llano(y.nombre) <> '' and privado.llano(y.nombre) = privado.llano(r.emisor) end) x group by x.via order by x.via loop
      if c.cuantos = 1 then r.persona_id := c.persona; r.proveedor_id := c.proveedor; r.artista_id := c.artista; seguro := c.via = 1 and r.origen = 'correo'; exit; end if;
    end loop;
    if seguro and r.emisor_huella <> '' and exists (select 1 from public.emisores e where e.local_id = p_local and (e.persona_id, e.proveedor_id, e.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id)) then
      r.motivos := r.motivos || format('Viene del correo de siempre, pero con otro %s.', coalesce((select palabras->>'tributario' from public.locales where id = p_local), 'RUT')); end if;
  end if;
  n := num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id);

  if r.lectura = 'no' then r.motivos := r.motivos || 'No se pudo leer sola. Completa los datos mirando el archivo.'::text;
  elsif r.tipo = 'otro' then r.motivos := r.motivos || 'No parece una boleta ni una factura por pagar.'::text;
  else
    if coalesce((p->>'cambia_banco')::boolean, false) then r.motivos := r.motivos || 'Pide pagar en una cuenta de banco nueva. Es un engaño común: llama al número que ya tenías antes de pagar.'::text; end if;
    if not confiable then r.motivos := r.motivos || 'No se pudo comprobar que el correo sea de quien dice.'::text; end if;
    if coalesce((p->>'ajena')::boolean, false) then r.motivos := r.motivos || 'Está a nombre de otra empresa.'::text; end if;
    if n = 0 then r.motivos := r.motivos || case when r.emisor = '' then 'No se sabe quién la envía.' else 'Es la primera vez que llega algo de ' || r.emisor || '.' end;
    elsif not seguro then r.motivos := r.motivos || 'Se reconoció solo por el nombre. Confirma que es quien dice.'::text; end if;
    r.motivos := r.motivos || privado.reparos(r);
    if n = 1 and r.monto > 0 then select * into c from privado.calza(r); r.compra_id := c.compra; r.noche_id := c.noche; if not c.ok then r.motivos := r.motivos || c.motivo; end if; end if;
  end if;
  if r.motivos = '{}' then r.estado := 'registrado'; r.solo := true; r.resuelto_en := now(); r.papel_id := privado.anotar_papel(r); end if;
  insert into public.recibidos select r.*;
  if r.solo and r.emisor_huella <> '' then insert into public.emisores values (p_local, r.emisor_huella, r.persona_id, r.proveedor_id, r.artista_id) on conflict do nothing; end if;
  return jsonb_build_object('id', r.id, 'estado', r.estado, 'repetido', false);
end $$;

create function privado.mi_recibido(p_id uuid) returns public.recibidos language plpgsql security definer set search_path = '' as $$
declare r public.recibidos;
begin
  select * into r from public.recibidos where id = p_id for update;
  if r.id is null or not privado.ve_documento(r.local_id, r.tipo, r.persona_id, r.proveedor_id, r.artista_id) then raise exception 'Tu rol no permite hacer esto.' using errcode = '42501'; end if;
  return r;
end $$;
/** Una persona la revisó y la registra, con lo que haya corregido. `de` es 'proveedor_id:uuid', 'nuevo' para crear la ficha del proveedor, o vacío. */
create function public.registrar_recibido(p_id uuid, p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.recibidos := privado.mi_recibido(p_id); k text := split_part(coalesce(p->>'de', ''), ':', 1); v uuid := nullif(split_part(coalesce(p->>'de', ''), ':', 2), '')::uuid; c record;
begin
  if r.estado = 'registrado' then return r.papel_id; end if; -- doble toque
  r.tipo := coalesce(p->>'tipo', r.tipo); r.folio := trim(coalesce(p->>'folio', r.folio)); r.monto := coalesce((p->>'monto')::int, r.monto); r.retencion := case when r.tipo = 'boleta' then coalesce((p->>'retencion')::int, r.retencion) else 0 end;
  r.vence := nullif(p->>'vence', '')::date; r.emisor := left(trim(coalesce(p->>'emisor', r.emisor)), 80); r.moneda := '';
  if r.retencion > r.monto then raise exception 'La retención no puede ser mayor que el total.'; end if;
  if r.tipo <> 'otro' and r.monto <= 0 then raise exception 'Escribe el total.'; end if;
  r.persona_id := case when k = 'persona_id' then v end; r.proveedor_id := case when k = 'proveedor_id' then v end; r.artista_id := case when k = 'artista_id' then v end; r.compra_id := null; r.noche_id := null;
  if k = 'nuevo' then perform privado.exigir_rol(r.local_id, 'admin', 'proveedores'); if r.emisor = '' then raise exception 'Escribe el nombre de quien la envía.'; end if;
    insert into public.proveedores (local_id, nombre, correo) values (r.local_id, r.emisor, case when r.de ~ '^[^@\s]+@[^@\s]+$' then r.de else '' end) returning id into r.proveedor_id; end if;
  if not privado.ve_documento(r.local_id, r.tipo, r.persona_id, r.proveedor_id, r.artista_id) then raise exception 'Tu rol no permite hacer esto.' using errcode = '42501'; end if;
  if 'Ya hay una registrada con ese número.' = any(privado.reparos(r)) then raise exception 'Ya hay una registrada con ese número. Descártala, o corrige el número si es otra.'; end if;
  if num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1 and r.tipo <> 'otro' then
    select * into c from privado.calza(r); r.compra_id := c.compra; r.noche_id := c.noche;
    if r.emisor_huella <> '' then insert into public.emisores values (r.local_id, r.emisor_huella, r.persona_id, r.proveedor_id, r.artista_id) on conflict (local_id, huella) do update set persona_id = excluded.persona_id, proveedor_id = excluded.proveedor_id, artista_id = excluded.artista_id; end if;
  end if;
  r.papel_id := privado.anotar_papel(r);
  update public.recibidos set estado = 'registrado', solo = false, por = auth.uid(), resuelto_en = now(), papel_id = r.papel_id, tipo = r.tipo, folio = r.folio, monto = r.monto, retencion = r.retencion, vence = r.vence, emisor = r.emisor, persona_id = r.persona_id, proveedor_id = r.proveedor_id, artista_id = r.artista_id, compra_id = r.compra_id, noche_id = r.noche_id where id = r.id;
  return r.papel_id;
end $$;
create function public.descartar_recibido(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.recibidos := privado.mi_recibido(p_id);
begin if r.estado = 'registrado' then raise exception 'Ya está registrada. Primero devuélvela a revisar.'; end if; update public.recibidos set estado = 'descartado', por = auth.uid(), resuelto_en = now() where id = r.id; end $$;
/** Deshace: saca el documento que se había creado y la deja otra vez por revisar. */
create function public.volver_a_revisar(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.recibidos := privado.mi_recibido(p_id);
begin
  if exists (select 1 from public.papeles where id = r.papel_id and pagado is not null) then raise exception 'Ya figura como pagada. Si fue un error, quita la fecha de pago en Documentos.'; end if;
  update public.recibidos set estado = 'revisar', solo = false, papel_id = null, por = auth.uid(), resuelto_en = null, motivos = case when motivos = '{}' then array['Alguien pidió revisarla otra vez.'] else motivos end where id = r.id;
  delete from public.papeles where id = r.papel_id;
end $$;
/** Los descartados se borran a los 90 días, con su archivo. */
create function public.tarea_recibidos_por_borrar() returns text[] language sql volatile security definer set search_path = '' as $$
  with x as (delete from public.recibidos where estado = 'descartado' and resuelto_en < now() - interval '90 days' returning archivo) select coalesce(array_agg(archivo), '{}') from x where archivo is not null and not exists (select 1 from public.papeles p where p.archivo = x.archivo) $$;

-- Avisos: lo que quedó por revisar se junta con el resto.
do $$ declare d text; f regprocedure := 'public.vigilancia(uuid)'; de text := '    union all select ''planificar'','; begin
  d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
  execute replace(d, de, '    union all select x.area, 1, case count(*) when 1 then ''1 boleta o factura por revisar'' else count(*) || '' boletas y facturas por revisar'' end, string_agg(distinct nullif(x.emisor, ''''), '', ''), ''recibidos'', null, null
      from (select r.emisor, case when r.persona_id is not null then ''personal'' when r.artista_id is not null then ''artistas'' when r.proveedor_id is not null or r.tipo in (''boleta'',''factura'') then ''proveedores'' else ''papeles'' end as area from public.recibidos r where r.local_id = p_local and r.estado = ''revisar'') x group by x.area
' || de);
end $$;

revoke execute on function privado.llano(text), privado.anotar_papel(public.recibidos), privado.calza(public.recibidos), privado.reparos(public.recibidos), privado.mi_recibido(uuid) from public, anon, authenticated;
revoke execute on function public.mi_buzon(uuid, boolean), public.registrar_recibido(uuid, jsonb), public.descartar_recibido(uuid), public.volver_a_revisar(uuid), public.abrir_buzon(text), public.leer_con_ia(uuid, text, uuid), public.recibir_documento(uuid, jsonb), public.tarea_recibidos_por_borrar() from public, anon, authenticated;
grant execute on function public.mi_buzon(uuid, boolean), public.registrar_recibido(uuid, jsonb), public.descartar_recibido(uuid), public.volver_a_revisar(uuid) to authenticated;
grant execute on function public.abrir_buzon(text), public.leer_con_ia(uuid, text, uuid), public.recibir_documento(uuid, jsonb), public.tarea_recibidos_por_borrar() to service_role;
