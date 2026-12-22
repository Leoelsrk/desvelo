-- Desvelo · lo necesario para funcionar publicado.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- El perfil de asistente exige un teléfono confirmado. Sin esto, con un correo cualquiera se podrían
-- crear cuentas sin límite y saltarse un bloqueo o una suspensión.
create function privado.exigir_telefono() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users where id = new.user_id and phone_confirmed_at is not null) then
    raise exception 'Primero confirma tu teléfono.';
  end if;
  return new;
end $$;
create trigger exigir_telefono before insert on public.perfiles for each row execute function privado.exigir_telefono();

-- Cada 10 minutos: cierra las noches vencidas aquí mismo y pide al portal que borre los archivos de fotos.
-- Sin dirección configurada (desarrollo) solo hace lo primero.
create function privado.tarea_periodica() returns void
language plpgsql security definer set search_path = '' as $$
declare url text; secreto text; pedido bigint;
begin
  perform public.tarea_cerrar_vencidas();
  delete from cron.job_run_details where end_time < now() - interval '7 days';
  select valor into url from privado.config where clave = 'portal_url';
  select valor into secreto from privado.config where clave = 'cron_secreto';
  if url is null or secreto is null then return; end if;
  pedido := net.http_get(url := url || '/api/tareas', headers := jsonb_build_object('Authorization', 'Bearer ' || secreto), timeout_milliseconds := 30000);
  insert into privado.config values ('tarea_pedido', pedido::text) on conflict (clave) do update set valor = excluded.valor;
end $$;

-- Las usa scripts/publicar.mjs con la clave secreta. Nadie más puede llamarlas.
create function public.configurar_publicacion(p_portal text, p_secreto text, p_pagos_simulados boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_portal !~ '^https?://[^/]+$' or length(p_secreto) < 24 then raise exception 'Dirección o secreto no válidos.'; end if;
  insert into privado.config values ('portal_url', p_portal), ('cron_secreto', p_secreto), ('pagos_simulados', case when p_pagos_simulados then 'si' else 'no' end)
    on conflict (clave) do update set valor = excluded.valor;
  perform privado.tarea_periodica();
end $$;
create function public.estado_publicacion() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pagos_simulados', (select valor = 'si' from privado.config where clave = 'pagos_simulados'),
    'portal', (select valor from privado.config where clave = 'portal_url'),
    'programada', exists (select 1 from cron.job where jobname = 'desvelo-tareas' and active),
    'respuesta', (select r.status_code from net._http_response r join privado.config c on c.clave = 'tarea_pedido' and c.valor = r.id::text),
    'cuentas_demo', (select count(*) from auth.users where email like '%@clubdemo.test' or phone ~ '^569000000[0-9]{2}$'));
$$;
revoke execute on function privado.exigir_telefono(), privado.tarea_periodica(), public.configurar_publicacion(text, text, boolean), public.estado_publicacion() from public, anon, authenticated;
grant execute on function public.configurar_publicacion(text, text, boolean), public.estado_publicacion() to service_role;

select cron.schedule('desvelo-tareas', '*/10 * * * *', 'select privado.tarea_periodica()');
