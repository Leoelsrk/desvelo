-- La central con muchos clientes: todos los cobros en una pantalla, quién es titular de cada cuenta y un asistente que prepara cambios.
-- El asistente ve lo mismo que la central: cuentas, módulos, cobros y lugares. No ve ventas, asistentes ni nada de la gente de cada local.

create table public.central_usos ( -- no guarda lo que se preguntó ni lo que respondió
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  entrada int, salida int, creado timestamptz not null default now());
create index on public.central_usos (creado);
alter table public.central_usos enable row level security;
revoke all on public.central_usos from anon, authenticated; grant all on public.central_usos to service_role;

/** Cobros de todos los clientes: lo pendiente, y lo pagado o anulado en los últimos tres meses. */
create function public.central_cobros() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central();
  return (select coalesce(jsonb_agg(to_jsonb(k) || jsonb_build_object('cliente', c.nombre, 'contacto', c.contacto, 'correo', c.correo, 'telefono', c.telefono, 'cuenta', c.estado) order by k.vence, c.nombre), '[]')
    from public.cobros k join public.clientes c on c.id = k.cliente_id where k.estado = 'pendiente' or coalesce(k.pagado, k.vence) > current_date - 92);
end $$;

/** Deja a una persona como titular en todos los locales del cliente donde es administradora general. */
create function public.central_titular(p_cliente uuid, p_correo text) returns int language plpgsql security definer set search_path = '' as $$
declare e record; n int := 0; quien text;
begin perform privado.exigir_central();
  for e in select q.id, q.nombre from public.equipo q join public.locales l on l.id = q.local_id join auth.users u on u.id = q.user_id where l.grupo = p_cliente and lower(u.email) = lower(trim(p_correo)) and q.rol = 'admin' and q.activo order by q.id loop
    perform public.pasar_titular(e.id); n := n + 1; quien := e.nombre; end loop;
  if n = 0 then raise exception 'Esa persona no administra ningún local de este cliente.'; end if;
  perform privado.anotar_central('Dejó como titular a ' || quien, p_cliente); return n;
end $$;

/** Quita un cliente recién creado por error. Si alguien ya lo usó, no se borra: se cierra. */
create function public.central_descartar_cliente(p_cliente uuid) returns void language plpgsql security definer set search_path = '' as $$
declare c public.clientes;
begin perform privado.exigir_central(); select * into c from public.clientes where id = p_cliente for update; if c.id is null then return; end if;
  if c.creado < now() - interval '1 day' or exists (select 1 from public.cobros where cliente_id = c.id) or exists (select 1 from public.locales l where l.grupo = c.id and (exists (select 1 from public.equipo where local_id = l.id) or exists (select 1 from public.noches where local_id = l.id) or exists (select 1 from public.productos where local_id = l.id))) then
    raise exception '% ya se empezó a usar. En vez de quitarlo, cierra su cuenta.', c.nombre; end if;
  delete from public.locales where grupo = c.id; delete from public.clientes where id = c.id; perform privado.anotar_central('Quitó el cliente ' || c.nombre || ', recién creado');
end $$;

-- Deshacer un cambio de estado deja la cuenta como estaba, también si había sido limitada sola por un pago.
drop function public.central_estado(uuid, text, text);
create function public.central_estado(p_cliente uuid, p_estado text, p_mensaje text default '', p_por_pago boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare n text;
begin perform privado.exigir_central(); update public.clientes set estado = p_estado, por_pago = coalesce(p_por_pago, false) and p_estado in ('limitado','suspendido'), mensaje = coalesce(trim(p_mensaje), '') where id = p_cliente returning nombre into n; if n is null then raise exception 'Ese cliente ya no existe.'; end if;
  perform privado.anotar_central('Dejó la cuenta de ' || n || ' como ' || p_estado || coalesce('. ' || nullif(trim(p_mensaje), ''), ''), p_cliente); end $$;

create or replace function public.central_ubicar(p_local uuid, p_territorio uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_central();
  if p_territorio is null then update public.locales set territorio_id = null where id = p_local; else perform privado.ubicar(p_local, p_territorio); end if;
  perform privado.anotar_central('Dejó ' || l.nombre || coalesce(' en ' || privado.camino(p_territorio), ' sin lugar'), l.grupo, p_territorio) from public.locales l where l.id = p_local; end $$;

/** Todo lo que puede leer el asistente de la central. Los correos y teléfonos no van: solo si existen. */
create function public.central_ia_abrir() returns jsonb language plpgsql security definer set search_path = '' as $$
declare van int; uso uuid; tope constant int := 1000;
begin
  perform privado.exigir_central(); perform pg_advisory_xact_lock(hashtext('central_ia'));
  select count(*) into van from public.central_usos where creado >= date_trunc('month', now());
  if van >= tope then raise exception 'Ya se usaron las % preguntas de este mes. Se renuevan el día 1.', tope; end if;
  insert into public.central_usos (user_id) values (auth.uid()) returning id into uso;
  return jsonb_build_object('uso', uso, 'usadas', van + 1, 'tope', tope, 'datos', jsonb_build_object(
    'clientes', (select coalesce(jsonb_agg((to_jsonb(c) - array['correo','telefono','marca','creado']) || jsonb_build_object('desde', c.creado::date, 'tiene_correo', c.correo <> '', 'tiene_telefono', c.telefono <> '',
        'debe', (select coalesce(sum(monto), 0) from public.cobros where cliente_id = c.id and estado = 'pendiente'), 'vencido', (select coalesce(sum(monto), 0) from public.cobros where cliente_id = c.id and estado = 'pendiente' and vence < current_date),
        'preguntas_del_mes', (select count(*) from public.ia_usos u join public.locales l on l.id = u.local_id where l.grupo = c.id and u.creado > date_trunc('month', now())), 'tope_preguntas', (select max(ia_tope) from public.locales where grupo = c.id), 'ia_propia', exists (select 1 from public.ia_llaves where grupo = c.id),
        'ultimo_ingreso', (select max(au.last_sign_in_at)::date from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = c.id),
        'eventos_ultimos_30_dias', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and n.abre between now() - interval '30 days' and now()), 'eventos_por_venir', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and n.cerrada_en is null and n.abre > now())) order by c.nombre), '[]') from public.clientes c),
    'locales', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'cliente', l.grupo, 'nombre', l.nombre, 'tipo', l.tipo, 'aforo', l.aforo, 'territorio', l.territorio_id, 'lugar', privado.camino(l.territorio_id), 'permisos_con_fecha_cerca', (select count(*) from privado.exigencias(l.id) e where e.estado in ('falta','renovar') and e.limite <= current_date + 30)) order by l.nombre), '[]') from (select * from public.locales where not archivado order by nombre limit 300) l),
    'cobros', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'cliente', k.cliente_id, 'concepto', k.concepto, 'periodo', k.periodo, 'monto', k.monto, 'moneda', k.moneda, 'decimales', k.decimales, 'vence', k.vence, 'estado', k.estado, 'pagado', k.pagado, 'medio', k.medio) order by k.vence), '[]') from public.cobros k where k.estado = 'pendiente' or k.pagado > current_date - 62),
    'territorios', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'pais', t.pais, 'lugar', privado.camino(t.id), 'moneda', (select (array_agg(x.moneda order by a.nivel) filter (where x.moneda is not null))[1] from privado.linaje(t.id) a join public.territorios x on x.id = a.id), 'reglas_en_uso', (select count(*) from public.reglas where territorio_id = t.id and estado = 'activa'), 'por_revisar', (select count(*) from public.reglas where territorio_id = t.id and estado = 'borrador')) order by privado.camino(t.id)), '[]') from public.territorios t),
    'avisos', (select coalesce(jsonb_agg(jsonb_build_object('titulo', a.titulo, 'tipo', a.tipo, 'desde', a.desde::date, 'vistos', (select count(*) from public.avisos_vistos where aviso_id = a.id)) order by a.desde desc), '[]') from (select * from public.avisos_plataforma order by desde desc limit 12) a)));
end $$;

do $$ declare r record; f text; a text; begin
  for r in select * from (values
    ('public.central_cliente(uuid)', $a$'jefatura', (select coalesce(jsonb_agg(distinct jsonb_build_object('nombre', e.nombre, 'correo', au.email, 'ultimo', au.last_sign_in_at)), '[]') from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = p_cliente and e.rol = 'admin' and e.activo)$a$,
      $a$'jefatura', (select coalesce(jsonb_agg(to_jsonb(j) order by j.titular desc, j.nombre), '[]') from (select min(e.nombre) as nombre, au.email as correo, max(au.last_sign_in_at) as ultimo, bool_or(e.titular) as titular, count(*) as locales from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = p_cliente and not l.archivado and e.rol = 'admin' and e.activo group by au.email) j)$a$),
    ('public.central_clientes()', $a$'ia_propia', exists$a$, $a$'nombres', (select coalesce(jsonb_agg(nombre order by nombre), '[]') from public.locales where grupo = c.id and not archivado), 'ia_propia', exists$a$)
  ) v(fn, de, por) loop
    f := pg_get_functiondef(r.fn::regprocedure); a := replace(f, r.de, r.por); if a = f then raise exception 'No se pudo ajustar %', r.fn; end if; execute a;
  end loop;
end $$;

revoke all on function public.central_cobros(), public.central_titular(uuid, text), public.central_descartar_cliente(uuid), public.central_estado(uuid, text, text, boolean), public.central_ia_abrir() from public, anon;
grant execute on function public.central_cobros(), public.central_titular(uuid, text), public.central_descartar_cliente(uuid), public.central_estado(uuid, text, text, boolean), public.central_ia_abrir() to authenticated;
