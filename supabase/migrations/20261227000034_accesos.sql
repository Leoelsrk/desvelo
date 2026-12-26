-- Accesos por local y por evento. Cada lugar tiene su propio equipo; dentro de un lugar, una persona puede quedar solo con algunos eventos
-- o con fecha de término, y administración puede dejar que alguien más maneje los accesos, sin dar nunca más de lo que esa persona tiene.

alter table public.equipo add column hasta timestamptz, add column noches uuid[];
alter table public.equipo drop constraint equipo_permisos_check;
alter table public.equipo add constraint equipo_permisos_check check (array_position(permisos, null) is null and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas','papeles','planificar','personal','proveedores','artistas','asistente','equipo'] and (rol <> 'totem' or permisos = '{}'));
-- Quien tiene solo algunos eventos no puede tener permisos que son de todo el local, como la carta o los pagos.
alter table public.equipo add constraint equipo_noches_check check (noches is null or (cardinality(noches) between 1 and 60 and rol not in ('admin','totem') and permisos <@ array['recepcion','barra','caja','seguridad','eventos','planificar','mesas','cortesias','numeros','equipo']));
alter table public.equipo add constraint equipo_titular_check check (not titular or hasta is null);
grant update (hasta, noches) on public.equipo to authenticated;

create function privado.vale(e public.equipo) returns boolean language sql stable set search_path = '' as $$ select e.activo and (e.hasta is null or e.hasta > now()) $$;

-- Permiso sobre el lugar completo. A quien tiene solo algunos eventos le sirve para su puesto, y solo desde 12 horas antes hasta 6 horas después de cada uno.
create or replace function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e join public.locales l on l.id = e.local_id join public.clientes c on c.id = l.grupo
    where e.local_id = p_local and e.user_id = auth.uid() and privado.vale(e) and privado.modulo_ok(c.modulos, p_roles) and privado.cuenta_abierta(l, c)
      and case when e.noches is null then e.rol = any(p_roles) or e.permisos && p_roles
        else (e.permisos || e.rol) && (select coalesce(array_agg(r), '{}') from unnest(p_roles) r where r in ('recepcion','barra','caja','seguridad'))
          and exists (select 1 from public.noches n where n.id = any(e.noches) and n.local_id = e.local_id and now() between n.abre - interval '12 hours' and n.cierra + interval '6 hours') end) $$;

-- Permiso sobre un evento: lo tiene quien lo tiene en todo el lugar, o quien está a cargo de ese evento, hasta 30 días después.
create function privado.rol_en(p_local uuid, p_noche uuid, variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e join public.locales l on l.id = e.local_id join public.clientes c on c.id = l.grupo
    where e.local_id = p_local and e.user_id = auth.uid() and privado.vale(e) and privado.modulo_ok(c.modulos, p_roles) and privado.cuenta_abierta(l, c) and (e.rol = any(p_roles) or e.permisos && p_roles)
      and (e.noches is null or p_noche = any(e.noches) and exists (select 1 from public.noches n where n.id = p_noche and n.local_id = p_local and n.cierra > now() - interval '30 days'))) $$;
create function privado.exigir_rol_en(p_local uuid, p_noche uuid, variadic p_roles text[]) returns void
language plpgsql stable security definer set search_path = '' as $$
begin if p_local is null or not privado.rol_en(p_local, p_noche, variadic p_roles) then raise exception 'Tu rol no permite hacer esto.'; end if; end $$;
-- Para las listas que cruzan eventos: entra quien tenga el permiso en el lugar o en alguno de sus eventos. La lista filtra después.
create function privado.exigir_algo(p_local uuid, variadic p_roles text[]) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_local is null or not (privado.tiene_rol(p_local, variadic p_roles) or exists (select 1 from public.equipo e cross join unnest(e.noches) x where e.local_id = p_local and e.user_id = auth.uid() and privado.rol_en(p_local, x, variadic p_roles))) then raise exception 'Tu rol no permite hacer esto.'; end if;
end $$;
create or replace function privado.es_del_equipo(p_local uuid) returns boolean
language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.equipo e where e.local_id = p_local and e.user_id = auth.uid() and privado.vale(e)) $$;

-- Quién puede ver y manejar un acceso. Quien maneja solo algunos eventos ve a la gente de esos eventos.
create function privado.maneja_acceso(p_quien uuid, e public.equipo) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo y join public.locales l on l.id = y.local_id join public.clientes c on c.id = l.grupo where y.local_id = e.local_id and y.user_id = p_quien and privado.vale(y) and privado.cuenta_abierta(l, c)
    and (y.rol = 'admin' or 'equipo' = any(y.permisos)) and (y.noches is null or e.noches && y.noches)) $$;

-- La regla de fondo: nadie da más de lo que tiene, ni toca su propio acceso, a quien administra o a la cuenta titular.
create function privado.revisar_acceso(p_quien uuid, antes public.equipo, nuevo public.equipo) returns void
language plpgsql stable security definer set search_path = '' as $$
declare y public.equipo; tiene text[];
begin
  if exists (select 1 from public.central_equipo where user_id = p_quien) then return; end if;
  select * into y from public.equipo e where e.local_id = nuevo.local_id and e.user_id = p_quien and privado.vale(e);
  if y.id is null or not (y.rol = 'admin' or 'equipo' = any(y.permisos)) then raise exception 'Tu rol no permite hacer esto.'; end if;
  if nuevo.user_id = p_quien then raise exception 'Tu propio acceso lo cambia otra persona.'; end if;
  if antes.titular then raise exception '% es titular de la cuenta. Solo esa persona puede traspasarla.', antes.nombre; end if;
  if nuevo.activo and y.hasta is not null and (nuevo.hasta is null or nuevo.hasta > y.hasta) then raise exception 'Tu acceso termina antes. No puedes dar uno que dure más.'; end if;
  if y.rol = 'admin' then return; end if;
  if 'admin' in (nuevo.rol, coalesce(antes.rol, '')) or 'totem' in (nuevo.rol, coalesce(antes.rol, '')) then raise exception 'Eso solo lo cambia administración.'; end if;
  tiene := array_remove(y.permisos, 'equipo') || y.rol || 'oficina'::text;
  if not (nuevo.permisos || nuevo.rol) <@ tiene or (antes.id is not null and not (antes.permisos || antes.rol) <@ tiene) then raise exception 'Solo puedes manejar permisos que tú también tienes.'; end if;
  if y.noches is not null and (nuevo.noches is null or not nuevo.noches <@ y.noches or (antes.id is not null and (antes.noches is null or not antes.noches <@ y.noches))) then raise exception 'Solo puedes dar acceso a los eventos que tienes a cargo.'; end if;
end $$;

create function privado.dice_acceso(e public.equipo) returns text language sql stable security definer set search_path = '' as $$
  select e.rol || case when cardinality(e.permisos) > 0 then ' con ' || array_to_string(e.permisos, ', ') else '' end
    || coalesce(', solo en ' || (select string_agg(nombre, ', ' order by abre) from public.noches where id = any(e.noches)), '') || coalesce(', hasta el ' || to_char(e.hasta at time zone privado.zona(e.local_id), 'DD-MM-YYYY'), '') $$;

create or replace function privado.cuidar_equipo() returns trigger language plpgsql security definer set search_path = '' as $$
declare t text; buenas uuid[];
begin
  if new.activo and new.noches is not null and (tg_op = 'INSERT' or new.noches is distinct from old.noches or new.activo <> old.activo) then
    select array_agg(id order by abre) into buenas from public.noches where id = any(new.noches) and local_id = new.local_id;
    if buenas is null then raise exception 'Elige al menos un evento de este lugar.'; end if; new.noches := buenas;
  end if;
  if tg_op = 'INSERT' then
    if new.rol = 'admin' and new.activo and not exists (select 1 from public.equipo where local_id = new.local_id and titular) then new.titular := true; new.hasta := null; end if;
    if auth.uid() is not null and new.user_id <> auth.uid() then perform privado.anotar(new.local_id, null, 'equipo', 'Sumó a ' || new.nombre || ' como ' || privado.dice_acceso(new)); end if;
    return new;
  end if;
  if auth.uid() is not null and auth.uid() <> old.user_id and (new.activo, new.rol, new.permisos, new.noches, new.hasta, new.nombre) is distinct from (old.activo, old.rol, old.permisos, old.noches, old.hasta, old.nombre) then
    if old.titular and (new.activo, new.rol, new.permisos, new.noches, new.hasta) is not distinct from (old.activo, old.rol, old.permisos, old.noches, old.hasta) and privado.tiene_rol(old.local_id, 'admin') then null; else perform privado.revisar_acceso(auth.uid(), old, new); end if;
  end if;
  if (new.activo, new.rol, new.permisos, new.noches, new.hasta) is not distinct from (old.activo, old.rol, old.permisos, old.noches, old.hasta) then return new; end if;
  t := case when new.activo <> old.activo then case when new.activo then 'Devolvió el acceso a ' else 'Quitó el acceso a ' end || new.nombre else 'Cambió los permisos de ' || new.nombre || ': ' || privado.dice_acceso(new) end;
  perform privado.anotar(new.local_id, null, 'equipo', t); return new;
end $$;

create policy maneja_ve on public.equipo for select to authenticated using (privado.maneja_acceso(auth.uid(), equipo));
create policy maneja_edita on public.equipo for update to authenticated using (user_id <> auth.uid() and privado.maneja_acceso(auth.uid(), equipo)) with check (privado.maneja_acceso(auth.uid(), equipo));

-- Las tres que usa el servidor, ya con la persona que llama identificada. Nadie más las puede ejecutar.
create function public.inscribir_persona(p_quien uuid, p_local uuid, p_user uuid, p_nombre text, p_rol text, p_permisos text[], p_noches uuid[], p_hasta timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.equipo;
begin
  e.id := gen_random_uuid(); e.local_id := p_local; e.user_id := p_user; e.nombre := trim(p_nombre); e.rol := p_rol; e.permisos := coalesce(p_permisos, '{}'); e.activo := true; e.noches := p_noches; e.hasta := p_hasta;
  if p_hasta <= now() then raise exception 'La fecha de término ya pasó.'; end if;
  perform privado.revisar_acceso(p_quien, null, e);
  insert into public.equipo (id, local_id, user_id, nombre, rol, permisos, noches, hasta) values (e.id, e.local_id, e.user_id, e.nombre, e.rol, e.permisos, e.noches, e.hasta) returning * into e;
  insert into public.registro (local_id, quien, clase, que, motivo) values (p_local, p_quien, 'equipo', left('Sumó a ' || e.nombre || ' como ' || privado.dice_acceso(e), 300), '');
  return e.id;
end $$;
-- Si quien llama puede manejar esta cuenta en todos los lugares donde trabaja. Devuelve el motivo cuando no puede.
create function public.puede_reiniciar(p_quien uuid, p_equipo uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid; x public.equipo; n int := 0;
begin
  select e.user_id into u from public.equipo e where e.id = p_equipo and privado.maneja_acceso(p_quien, e);
  if u is null then return jsonb_build_object('error', 'Tu rol no permite hacer esto.'); end if;
  if exists (select 1 from public.central_equipo where user_id = u) then return jsonb_build_object('error', 'Esa cuenta no se cambia desde aquí.'); end if;
  if exists (select 1 from public.equipo where user_id = u and titular) then return jsonb_build_object('error', 'Es titular de la cuenta. Solo esa persona puede cambiar su clave, en Mi acceso.'); end if;
  for x in select * from public.equipo where user_id = u loop
    begin if not privado.maneja_acceso(p_quien, x) then return jsonb_build_object('error', 'Esta persona también trabaja en otro local. Pídele que cambie su clave en Mi acceso.'); end if;
      x.activo := false; perform privado.revisar_acceso(p_quien, x, x); exception when raise_exception then return jsonb_build_object('error', sqlerrm); end;
  end loop;
  return jsonb_build_object('user', u);
end $$;
create function public.equipo_que_maneja(p_quien uuid, p_local uuid) returns table (id uuid, user_id uuid)
language sql stable security definer set search_path = '' as $$ select e.id, e.user_id from public.equipo e where e.local_id = p_local and privado.maneja_acceso(p_quien, e) $$;
revoke execute on function public.inscribir_persona(uuid,uuid,uuid,text,text,text[],uuid[],timestamptz), public.puede_reiniciar(uuid,uuid), public.equipo_que_maneja(uuid,uuid) from public, anon, authenticated;
grant execute on function public.inscribir_persona(uuid,uuid,uuid,text,text,text[],uuid[],timestamptz), public.puede_reiniciar(uuid,uuid), public.equipo_que_maneja(uuid,uuid) to service_role;

-- Los datos de cada evento, para quien está a cargo de ese evento.
alter policy equipo_ve on public.noches using (privado.rol_en(local_id, id, 'admin', 'recepcion', 'barra', 'caja', 'seguridad', 'totem', 'oficina'));
alter policy admin_edita on public.noches using (privado.rol_en(local_id, id, 'admin', 'eventos') and cerrada_en is null);
alter policy admin on public.codigos using (privado.tiene_rol(local_id, 'admin', 'cortesias') or (tipo = 'enlace' and privado.tiene_rol(local_id, 'instagram')) or (noche_id is not null and privado.rol_en(local_id, noche_id, 'cortesias')))
  with check ((privado.tiene_rol(local_id, 'admin', 'cortesias') or (tipo = 'enlace' and privado.tiene_rol(local_id, 'instagram')) or (noche_id is not null and privado.rol_en(local_id, noche_id, 'cortesias')))
    and (noche_id is null or exists (select 1 from public.noches n where n.id = codigos.noche_id and n.local_id = codigos.local_id)));
alter policy admin on public.invitados using (exists (select 1 from public.noches n where n.id = invitados.noche_id and privado.rol_en(n.local_id, n.id, 'admin', 'cortesias'))) with check (exists (select 1 from public.noches n where n.id = invitados.noche_id and privado.rol_en(n.local_id, n.id, 'admin', 'cortesias')));
do $$ declare t text; begin foreach t in array array['planes','plan_tarjetas','plan_horas'] loop
  execute format('alter policy equipo on public.%I using (privado.rol_en(local_id, noche_id, ''admin'', ''planificar'')) with check (privado.rol_en(local_id, noche_id, ''admin'', ''planificar''))', t); end loop; end $$;
create policy del_evento_ve on public.mesas for select to authenticated using (activa and privado.es_del_equipo(local_id));
create function privado.sube_evento(p_ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and privado.vale(e) and e.noches is not null and e.local_id::text = split_part(p_ruta, '/', 1) and split_part(p_ruta, '/', 2) = 'eventos' and 'eventos' = any(e.permisos)) $$;
create policy "subir la foto de su evento" on storage.objects for insert to authenticated with check (bucket_id = 'publico' and privado.sube_evento(name));

do $$ declare d text; o text; r record; begin
  for r in select * from (values
    ('public.caja_noche(uuid)', 'exigir_rol(n.local_id,', 'exigir_rol_en(n.local_id, n.id,'),
    ('public.crear_plan(uuid,text,jsonb,jsonb,jsonb)', 'exigir_rol(n.local_id,', 'exigir_rol_en(n.local_id, n.id,'),
    ('public.reservar_en_local(uuid,uuid,text,text,integer,text,text,integer,text)', 'exigir_rol(n.local_id,', 'exigir_rol_en(n.local_id, n.id,'),
    ('public.responder_acceso(uuid,boolean)', 'exigir_rol(n.local_id,', 'exigir_rol_en(n.local_id, n.id,'),
    ('public.quitar_plan(uuid)', 'exigir_rol(p.local_id,', 'exigir_rol_en(p.local_id, p.noche_id,'),
    ('public.abonar_reserva(uuid,integer,text)', 'exigir_rol(r.local_id,', 'exigir_rol_en(r.local_id, r.noche_id,'),
    ('public.cancelar_reserva(uuid,boolean)', 'exigir_rol(r.local_id,', 'exigir_rol_en(r.local_id, r.noche_id,'),
    ('public.marcar_reserva(uuid,text)', 'exigir_rol(r.local_id,', 'exigir_rol_en(r.local_id, r.noche_id,'),
    ('public.exportar_ventas(uuid)', 'exigir_rol((select local_id from public.noches where id = p_noche),', 'exigir_rol_en((select local_id from public.noches where id = p_noche), p_noche,'),
    ('public.guardar_otra_caja(uuid,integer)', 'exigir_rol((select local_id from public.noches where id = p_noche),', 'exigir_rol_en((select local_id from public.noches where id = p_noche), p_noche,'),
    ('public.reservas_noche(uuid)', 'exigir_rol(l,', 'exigir_rol_en(l, p_noche,'),
    ('public.reservas_noche(uuid)', 'privado.tiene_rol(l,', 'privado.rol_en(l, p_noche,'),
    ('public.plan_noche(uuid)', 'exigir_rol(n.local_id,', 'exigir_rol_en(n.local_id, n.id,'),
    ('public.plan_noche(uuid)', 'numeros := privado.tiene_rol(n.local_id,', 'numeros := privado.rol_en(n.local_id, n.id,'),
    ('public.plan_noche(uuid)', 'if numeros then select', 'if privado.tiene_rol(n.local_id, ''admin'', ''numeros'') then select'),
    ('public.preventa(uuid)', 'exigir_rol(', 'exigir_algo('),
    ('public.preventa(uuid)', 'case when plata then', 'case when plata or privado.rol_en(p_local, n.id, ''numeros'') then'),
    ('public.preventa(uuid)', 'where n.local_id = p_local and n.cerrada_en is null', 'where n.local_id = p_local and privado.rol_en(p_local, n.id, ''admin'', ''eventos'', ''numeros'') and n.cerrada_en is null'),
    ('public.solicitudes_local(uuid)', 'exigir_rol(', 'exigir_algo('),
    ('public.solicitudes_local(uuid)', 'where n.local_id = p_local and n.cerrada_en is null', 'where n.local_id = p_local and privado.rol_en(p_local, n.id, ''admin'', ''eventos'', ''cortesias'') and n.cerrada_en is null'),
    ('public.codigos_local(uuid)', 'exigir_rol(', 'exigir_algo('),
    ('public.codigos_local(uuid)', '(c.tipo = ''enlace'' or privado.tiene_rol(p_local, ''admin'', ''cortesias''))', '(c.tipo = ''enlace'' and privado.tiene_rol(p_local, ''instagram'') or privado.tiene_rol(p_local, ''admin'', ''cortesias'') or c.noche_id is not null and privado.rol_en(p_local, c.noche_id, ''cortesias''))'),
    ('public.cumplimiento(uuid)', 'exigir_rol(', 'exigir_algo('),
    ('public.cumplimiento(uuid)', 'x.aplica = ''evento'' and privado.tiene_rol(p_local, ''planificar'', ''eventos'')', 'x.aplica = ''evento'' and privado.rol_en(p_local, x.ref, ''planificar'', ''eventos'')'),
    ('public.normas(uuid)', 'exigir_rol(', 'exigir_algo('),
    ('public.normas(uuid)', 'where privado.tiene_rol(p_local, ''admin'', privado.permiso_area(e.area), case when e.aplica = ''evento'' then ''planificar'' end)', 'where privado.tiene_rol(p_local, ''admin'', privado.permiso_area(e.area)) or e.aplica = ''evento'' and privado.rol_en(p_local, e.ref, ''planificar'')'),
    ('public.mi_cuenta(uuid)', 'user_id = privado.yo() and activo;', 'user_id = privado.yo() and privado.vale(equipo);'),
    ('public.mis_locales()', 'yo.user_id = auth.uid() and yo.activo', 'yo.user_id = auth.uid() and privado.vale(yo)'),
    ('privado.administra_carpeta(text)', 'e.activo', 'privado.vale(e) and e.noches is null'),
    ('privado.sube_documentos(text)', 'e.activo', 'privado.vale(e)'),
    ('public.crear_local(uuid,jsonb,text[])', 'where local_id = b.id and activo and rol <> ''totem''', 'where local_id = b.id and privado.vale(equipo) and noches is null and hasta is null and rol <> ''totem'''),
    ('public.sumar_al_local(uuid,uuid,text,text[])', 'where id = p_equipo and activo', 'where id = p_equipo and privado.vale(equipo)'),
    ('privado.ia_gestion(uuid)', '''admin'', privado.tiene_rol(p_local, ''admin''));', '''admin'', privado.tiene_rol(p_local, ''admin''), ''equipo'', privado.tiene_rol(p_local, ''admin'', ''equipo''));
  if (p->>''equipo'')::boolean then
    r := r || jsonb_build_object(''accesos'', (select coalesce(jsonb_agg(jsonb_build_object(''id'', e.id, ''nombre'', e.nombre, ''rol'', e.rol, ''permisos'', e.permisos, ''eventos'', e.noches, ''hasta'', e.hasta, ''activo'', privado.vale(e), ''titular'', e.titular, ''yo'', e.user_id = auth.uid()) order by e.nombre), ''[]'') from (select * from public.equipo where local_id = p_local and rol <> ''totem'' order by activo desc, nombre limit 150) e),
      ''mis_permisos'', (select e.permisos || e.rol from public.equipo e where e.local_id = p_local and e.user_id = auth.uid()),
      ''otros_lugares'', (select coalesce(jsonb_agg(jsonb_build_object(''id'', l.id, ''nombre'', l.nombre)), ''[]'') from public.equipo y join public.locales l on l.id = y.local_id where y.user_id = auth.uid() and privado.vale(y) and y.rol = ''admin'' and l.id <> p_local and not l.archivado));
  end if;')
  ) v(f, de, a) loop
    d := pg_get_functiondef(r.f::regprocedure); o := d; d := replace(d, r.de, r.a); if d = o then raise exception 'No se pudo ajustar %: %', r.f, r.de; end if; execute d;
  end loop;
end $$;

revoke execute on function privado.vale(public.equipo), privado.rol_en(uuid,uuid,text[]), privado.exigir_rol_en(uuid,uuid,text[]), privado.exigir_algo(uuid,text[]), privado.maneja_acceso(uuid,public.equipo), privado.revisar_acceso(uuid,public.equipo,public.equipo), privado.dice_acceso(public.equipo), privado.sube_evento(text) from public, anon;
grant execute on function privado.vale(public.equipo), privado.rol_en(uuid,uuid,text[]), privado.maneja_acceso(uuid,public.equipo), privado.sube_evento(text) to authenticated;
