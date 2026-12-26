-- 19. Ayuda con inteligencia artificial en el planificador. Solo para administración.
-- Aquí se junta lo que la IA puede leer y se cuenta cada pregunta. Nunca escribe en el plan: propone, y una persona aplica con sus propios permisos.

alter table public.locales add column ia_tope int not null default 300 check (ia_tope between 0 and 100000); -- preguntas por mes. Cuestan plata, así que no se cambia desde el portal
create table public.ia_usos ( -- no guarda lo que se preguntó ni lo que respondió
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid references auth.users on delete set null,
  entrada int not null default 0, salida int not null default 0, -- medida que usa el servicio para cobrar
  creado timestamptz not null default now()
);
create index on public.ia_usos (local_id, creado);
alter table public.ia_usos enable row level security;
revoke all on public.ia_usos from anon, authenticated; grant all on public.ia_usos to service_role;

-- Cuándo se tocó cada tarjeta por última vez, para responder qué cambió. Moverla de lugar dentro de su zona no cuenta.
alter table public.plan_tarjetas add column cambiada timestamptz not null default now();
create function privado.marcar_cambio() returns trigger language plpgsql set search_path = '' as $$ begin new.cambiada := now(); return new; end $$;
create trigger marcar_cambio before update of zona, titulo, detalle, a_cargo, para, estado, cantidad, costo on public.plan_tarjetas for each row execute function privado.marcar_cambio();

create function public.ia_abrir(p_noche uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches; tope int; van int; uso uuid;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  if not exists (select 1 from public.planes where noche_id = n.id) then raise exception 'Este evento todavía no tiene un plan.'; end if;
  select ia_tope into tope from public.locales where id = n.local_id for update; -- en fila: dos preguntas a la vez no pasan el tope
  select count(*) into van from public.ia_usos where local_id = n.local_id and creado >= date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago';
  if van >= tope then raise exception 'Ya se usaron las % preguntas de este mes. Se renuevan el día 1.', tope; end if;
  insert into public.ia_usos (local_id, user_id) values (n.local_id, auth.uid()) returning id into uso;
  return jsonb_build_object('uso', uso, 'usadas', van + 1, 'tope', tope, 'datos', public.plan_noche(n.id) || jsonb_build_object(
    'equipo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', e.nombre, 'cargo', e.rol) order by e.nombre), '[]') from public.equipo e where e.local_id = n.local_id and e.activo and e.rol <> 'totem'),
    'insumos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', i.nombre, 'queda', i.stock, 'unidad', i.unidad, 'minimo', i.minimo) order by i.nombre), '[]') from (select * from public.insumos where local_id = n.local_id order by nombre limit 120) i)));
end $$;
revoke execute on function privado.marcar_cambio() from public, anon, authenticated;
revoke execute on function public.ia_abrir(uuid) from public, anon; grant execute on function public.ia_abrir(uuid) to authenticated;
