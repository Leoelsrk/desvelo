-- Desvelo · seguridad. Un aviso de ayuda deja de ser una fila y pasa a tener recorrido: enviado, visto, va alguien en camino, llegó, cerrado.
-- La persona ve cada paso en su teléfono, el guardia sabe a quién buscar y administración sabe cuánto se demoran.

-- ───────────── Avisos ─────────────
alter table public.ayudas drop constraint ayudas_estado_check;
alter table public.ayudas
  add constraint ayudas_estado_check check (estado in ('abierta','en_camino','llego','atendida','anulada')),
  add column motivo text check (length(motivo) <= 60),
  add column sobre uuid references auth.users on delete set null,       -- quién le molesta, solo si quiso decirlo
  add column pedida_por uuid references auth.users on delete set null,  -- cuando el aviso lo da alguien del equipo
  add column puesto text,                                               -- desde dónde lo dio: Puerta, Barra…
  add column avisos int not null default 1,
  add column avisado_en timestamptz not null default now(),             -- cambia al insistir: la pantalla vuelve a sonar
  add column visto_en timestamptz,
  add column va uuid references auth.users on delete set null,
  add column en_camino_en timestamptz,
  add column llego_en timestamptz,
  add column cerrada_en timestamptz,
  add column resultado text check (resultado in ('Se conversó y quedó bien','Se acompañó a la persona','Se retiró a alguien del local','Atención de salud','Se llamó a Carabineros','Falsa alarma')),
  add column nota text check (length(nota) <= 300);
create index on public.ayudas (local_id, creado desc);

-- Quién de seguridad está de turno con la pantalla abierta.
create table public.turnos_seguridad (
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  zona text, desde timestamptz not null default now(), visto timestamptz not null default now(),
  primary key (local_id, user_id)
);
alter table public.turnos_seguridad enable row level security;
revoke all on public.turnos_seguridad from anon, authenticated;
grant all on public.turnos_seguridad to service_role;

create function privado.ayuda_activa(p_estado text) returns boolean
language sql immutable set search_path = '' as $$ select p_estado in ('abierta','en_camino','llego') $$;

create function privado.nombre_equipo(p_local uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select nombre from public.equipo where local_id = p_local and user_id = p_user limit 1;
$$;

-- La entrada con que se puede pedir ayuda: adentro, y también durante la hora siguiente al cierre.
create function privado.entrada_ayuda(p_user uuid) returns public.entradas
language sql stable security definer set search_path = '' as $$
  select e.* from public.entradas e join public.noches n on n.id = e.noche_id
  where e.user_id = p_user and e.estado = 'usada' and n.abre <= now() and least(coalesce(n.cerrada_en, n.cierra), n.cierra) > now() - interval '1 hour'
  order by e.ingreso_en desc limit 1;
$$;

drop function public.pedir_ayuda(uuid);
create function public.pedir_ayuda(p_zona uuid default null, p_motivo text default null, p_sobre uuid default null, p_insistir boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); e public.entradas := privado.entrada_ayuda(u); l uuid; v uuid; z text;
begin
  if e.id is null then raise exception 'El aviso a seguridad funciona cuando estás dentro del local. Si estás en peligro, llama al 133.'; end if;
  select local_id into l from public.noches where id = e.noche_id;
  select nombre into z from public.zonas where id = p_zona and local_id = l;
  if p_sobre is not null and (p_sobre = u or not exists (select 1 from public.entradas where noche_id = e.noche_id and user_id = p_sobre and estado = 'usada')) then
    raise exception 'Esa persona no está en esta noche.';
  end if;
  perform 1 from public.entradas where id = e.id for update; -- dos toques seguidos no crean dos avisos
  select id into v from public.ayudas where user_id = u and noche_id = e.noche_id and privado.ayuda_activa(estado);
  if v is null then
    insert into public.ayudas (local_id, noche_id, user_id, zona, motivo, sobre) values (l, e.noche_id, u, z, nullif(trim(p_motivo), ''), p_sobre) returning id into v;
  else
    update public.ayudas set zona = coalesce(z, zona), motivo = coalesce(nullif(trim(p_motivo), ''), motivo), sobre = coalesce(p_sobre, sobre),
      avisos = avisos + p_insistir::int, avisado_en = case when p_insistir then now() else avisado_en end where id = v;
  end if;
  return v;
end $$;

create function public.anular_ayuda() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ayudas set estado = 'anulada', cerrada_en = now() where user_id = privado.yo() and privado.ayuda_activa(estado);
end $$;

-- Lo que ve quien pidió ayuda. Un aviso cerrado se sigue mostrando un rato, por si necesita pedir otra vez.
create function public.mi_ayuda() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := privado.yo(); e public.entradas := privado.entrada_ayuda(u); l uuid;
begin
  if e.id is null then return jsonb_build_object('puede', false, 'zonas', '[]'::jsonb, 'ayuda', null); end if;
  select local_id into l from public.noches where id = e.noche_id;
  return jsonb_build_object('puede', true,
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre) order by nombre), '[]') from public.zonas where local_id = l and activa),
    'ayuda', (select jsonb_build_object('id', a.id, 'estado', a.estado, 'zona', a.zona, 'motivo', a.motivo, 'sobre', a.sobre, 'creado', a.creado, 'avisado_en', a.avisado_en,
        'visto', a.visto_en is not null, 'va', privado.nombre_equipo(l, a.va))
      from public.ayudas a where a.user_id = u and a.noche_id = e.noche_id
        and (privado.ayuda_activa(a.estado) or (a.estado = 'atendida' and a.cerrada_en > now() - interval '10 minutes')) order by a.creado desc limit 1));
end $$;

-- La foto con que el guardia reconoce a la persona: la de esta noche o, si no hay, una de su galería.
create function privado.foto_reconocer(p_user uuid, p_noche uuid) returns text
language sql stable security definer set search_path = '' as $$
  select f.ruta from public.fotos f where f.user_id = p_user and f.estado = 'aprobada' and f.retirada_en is null and (f.tipo = 'galeria' or f.noche_id = p_noche)
  order by (f.tipo = 'espejo') desc, f.creado limit 1;
$$;

create or replace function public.ayudas_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nombre', p.nombre, 'zona', a.zona, 'estado', a.estado, 'creado', a.creado, 'motivo', a.motivo,
      'avisos', a.avisos, 'avisado_en', a.avisado_en, 'visto', a.visto_en is not null, 'puesto', a.puesto, 'pedida_por', privado.nombre_equipo(p_local, a.pedida_por),
      'va', privado.nombre_equipo(p_local, a.va), 'voy_yo', coalesce(a.va = auth.uid(), false), 'en_camino_en', a.en_camino_en, 'llego_en', a.llego_en, 'cerrada_en', a.cerrada_en,
      'cerro', privado.nombre_equipo(p_local, a.atendida_por), 'resultado', a.resultado, 'nota', a.nota,
      -- Las fotos se muestran solo mientras el aviso está abierto.
      'foto', case when privado.ayuda_activa(a.estado) then privado.foto_reconocer(a.user_id, a.noche_id) end,
      'sobre', case when a.sobre is not null then jsonb_build_object('nombre', s.nombre, 'suspendido', privado.suspendido(p_local, a.sobre),
        'foto', case when privado.ayuda_activa(a.estado) then privado.foto_reconocer(a.sobre, a.noche_id) end) end)
      order by privado.ayuda_activa(a.estado) desc, (a.estado = 'abierta') desc, case when privado.ayuda_activa(a.estado) then a.creado end, a.creado desc), '[]')
    from public.ayudas a left join public.perfiles p on p.user_id = a.user_id left join public.perfiles s on s.user_id = a.sobre
    where a.local_id = p_local and (privado.ayuda_activa(a.estado) or a.creado > now() - interval '12 hours'));
end $$;

-- «Lo vio seguridad» se marca solo cuando una pantalla de seguridad lo está mostrando.
create function public.ayudas_vistas(p_local uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  update public.ayudas set visto_en = now() where local_id = p_local and visto_en is null and privado.ayuda_activa(estado);
end $$;

create function public.turno_seguridad(p_local uuid, p_activo boolean, p_zona text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  if not p_activo then delete from public.turnos_seguridad where local_id = p_local and user_id = auth.uid(); return; end if;
  insert into public.turnos_seguridad (local_id, user_id, zona) values (p_local, auth.uid(), left(p_zona, 40))
    on conflict (local_id, user_id) do update set zona = excluded.zona, visto = now(),
      desde = case when public.turnos_seguridad.visto < now() - interval '10 minutes' then now() else public.turnos_seguridad.desde end;
end $$;

-- Lo que ve todo el equipo en cualquier puesto: que hay un aviso, dónde y hace cuánto. Sin nombre, foto ni motivo.
create function public.ayudas_alerta(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'barra', 'seguridad', 'admin');
  return jsonb_build_object(
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre) order by nombre), '[]') from public.zonas where local_id = p_local and activa),
    'avisos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'zona', a.zona, 'estado', a.estado, 'creado', a.creado, 'avisado_en', a.avisado_en, 'puesto', a.puesto,
        'mio', coalesce(a.pedida_por = auth.uid(), false), 'va', privado.nombre_equipo(p_local, a.va), 'voy_yo', coalesce(a.va = auth.uid(), false),
        'nombre', case when a.va = auth.uid() then p.nombre end) order by a.creado), '[]')
      from public.ayudas a left join public.perfiles p on p.user_id = a.user_id where a.local_id = p_local and privado.ayuda_activa(a.estado)));
end $$;

-- Puerta, barra o administración llaman a seguridad.
create function public.pedir_seguridad(p_local uuid, p_zona uuid default null, p_motivo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare n uuid := (privado.noche_vigente(p_local)).id; z text; v uuid; r text;
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'barra', 'seguridad', 'admin');
  if n is null then select id into n from public.noches where local_id = p_local and abre <= now() order by abre desc limit 1; end if;
  if n is null then raise exception 'Todavía no hay una noche abierta.'; end if;
  select nombre into z from public.zonas where id = p_zona and local_id = p_local;
  select case rol when 'recepcion' then 'Puerta' when 'barra' then 'Barra' when 'seguridad' then 'Seguridad' when 'admin' then 'Administración' else 'Equipo' end into r
    from public.equipo where local_id = p_local and user_id = auth.uid();
  select id into v from public.ayudas where local_id = p_local and pedida_por = auth.uid() and estado = 'abierta' for update;
  if v is not null then
    update public.ayudas set zona = coalesce(z, zona), motivo = coalesce(nullif(trim(p_motivo), ''), motivo), avisos = avisos + 1, avisado_en = now() where id = v;
  else
    insert into public.ayudas (local_id, noche_id, zona, motivo, pedida_por, puesto) values (p_local, n, z, nullif(trim(p_motivo), ''), auth.uid(), r) returning id into v;
  end if;
  return v;
end $$;

-- Pasos: voy, llegue, soltar (ya no puedo ir) y cerrar. Puerta y barra pueden ir si no hay nadie más cerca.
drop function public.atender_ayuda(uuid);
create function public.atender_ayuda(p_ayuda uuid, p_paso text default 'cerrar', p_resultado text default null, p_nota text default null, p_suspender boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.ayudas; u uuid := auth.uid(); jefe boolean;
begin
  select * into a from public.ayudas where id = p_ayuda for update;
  jefe := coalesce(privado.tiene_rol(a.local_id, 'seguridad', 'admin'), false);
  perform privado.exigir_rol(a.local_id, 'recepcion', 'barra', 'seguridad', 'admin');
  if not privado.ayuda_activa(a.estado) then raise exception '%', case when a.estado = 'anulada' then 'La persona avisó que está bien.' else 'Ese aviso ya está cerrado.' end; end if;
  if p_paso = 'voy' then
    if a.va is not null and a.va <> u then raise exception 'Ya va %.', coalesce(privado.nombre_equipo(a.local_id, a.va), 'otra persona del equipo'); end if;
    update public.ayudas set estado = 'en_camino', va = u, en_camino_en = coalesce(en_camino_en, now()), visto_en = coalesce(visto_en, now()) where id = a.id;
    return;
  end if;
  if not jefe and a.va is distinct from u then raise exception 'Este aviso lo lleva seguridad.'; end if;
  if p_paso = 'llegue' then
    update public.ayudas set estado = 'llego', va = coalesce(va, u), visto_en = coalesce(visto_en, now()), en_camino_en = coalesce(en_camino_en, now()), llego_en = coalesce(llego_en, now()) where id = a.id;
  elsif p_paso = 'soltar' then
    update public.ayudas set estado = 'abierta', va = null, en_camino_en = null, llego_en = null, avisado_en = now() where id = a.id;
  elsif p_paso = 'cerrar' then
    update public.ayudas set estado = 'atendida', atendida_por = u, visto_en = coalesce(visto_en, now()), cerrada_en = now(), resultado = p_resultado, nota = nullif(trim(p_nota), '') where id = a.id;
    if p_suspender and a.sobre is not null then
      if not jefe then raise exception 'Solo seguridad o administración puede suspender un perfil.'; end if;
      -- Queda en Moderación, desde donde administración la puede levantar.
      insert into public.denuncias (local_id, noche_id, de, sobre, motivo, detalle, estado, resuelta_por)
        values (a.local_id, a.noche_id, a.user_id, a.sobre, 'Me hizo sentir inseguro/a', 'Suspensión registrada por seguridad al atender un aviso de ayuda.', 'suspendida', u);
      insert into public.suspensiones (local_id, user_id) values (a.local_id, a.sobre) on conflict do nothing;
    end if;
  else raise exception 'Paso no válido.';
  end if;
end $$;

create function public.seguridad_resumen(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  select * into n from public.noches where local_id = p_local and abre <= now() order by abre desc limit 1;
  return jsonb_build_object(
    'turno', (select coalesce(jsonb_agg(jsonb_build_object('nombre', privado.nombre_equipo(p_local, t.user_id), 'zona', t.zona, 'desde', t.desde, 'yo', t.user_id = auth.uid(),
        'ocupado', exists (select 1 from public.ayudas a where a.local_id = p_local and a.va = t.user_id and privado.ayuda_activa(a.estado))) order by t.desde), '[]')
      from public.turnos_seguridad t where t.local_id = p_local and t.visto > now() - interval '90 seconds'),
    'urgentes', (select count(*) from public.denuncias where local_id = p_local and estado = 'abierta' and motivo in ('Me hizo sentir inseguro/a','Parece menor de edad')),
    'noche', (select jsonb_build_object('nombre', n.nombre, 'total', count(*) filter (where estado <> 'anulada'), 'falsas', count(*) filter (where estado = 'anulada' or resultado = 'Falsa alarma'),
        'seg_camino', round(avg(extract(epoch from en_camino_en - creado))), 'seg_llegada', round(avg(extract(epoch from llego_en - creado)))) from public.ayudas where noche_id = n.id),
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('zona', z, 'n', c) order by c desc, z), '[]') from (select coalesce(zona, 'Sin zona') as z, count(*) as c from public.ayudas where noche_id = n.id and estado <> 'anulada' group by 1) q),
    'historial', case when privado.tiene_rol(p_local, 'admin') then (select coalesce(jsonb_agg(h order by h->>'abre' desc), '[]') from (
        select jsonb_build_object('noche', x.nombre, 'abre', x.abre, 'total', count(*), 'seg_llegada', round(avg(extract(epoch from a.llego_en - a.creado))),
          'retirados', count(*) filter (where a.resultado = 'Se retiró a alguien del local')) as h
        from public.noches x join public.ayudas a on a.noche_id = x.id and a.estado <> 'anulada' where x.local_id = p_local group by x.id order by x.abre desc limit 8) q) else '[]'::jsonb end);
end $$;

-- ───────────── Chats: despedirse bien, invitar a bailar ─────────────
alter table public.mensajes add column tipo text not null default 'texto' check (tipo in ('texto','baile','baile_si','baile_no'));
alter table public.matches add column terminado_por uuid references auth.users on delete set null, add column despedida boolean not null default false;

-- Quien termina deja de ver el chat. La otra persona lo ve cerrado solo si hubo despedida.
create or replace function privado.match_vivo(p_match uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.matches m join public.noches n on n.id = m.noche_id
    where m.id = p_match and p_user in (m.a, m.b)
      and (m.terminado_por is null or (m.despedida and m.terminado_por <> p_user))
      and now() < privado.chat_hasta(n)
      and not privado.suspendido(n.local_id, m.a) and not privado.suspendido(n.local_id, m.b)
      and not privado.hay_bloqueo(m.a, m.b));
$$;
create function privado.match_abierto(p_match uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.match_vivo(p_match, p_user) and exists (select 1 from public.matches where id = p_match and terminado_por is null);
$$;
create or replace function privado.es_match(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches m where m.a = least(x, y) and m.b = greatest(x, y) and privado.match_abierto(m.id, x));
$$;

create function privado.recibe_invitaciones(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p.disponibilidad <> 'No disponible por ahora' and not ('Hoy no, gracias' = any(p.invitar)) from public.perfiles p where p.user_id = p_user;
$$;

-- Al bloquear, denunciar o terminar un chat, las invitaciones sin responder se anulan y se devuelve lo pagado.
create function privado.cortar_invitaciones(x uuid, y uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  for k in update public.pedidos set estado = 'anulado', motivo = 'Invitación no aceptada' where es_invitacion and estado = 'invitacion'
      and ((comprador = x and retira = y) or (comprador = y and retira = x)) returning id loop
    update public.pagos set estado = 'por_reembolsar' where pedido_id = k and estado = 'pagado';
  end loop;
end $$;
create function privado.al_bloquear() returns trigger
language plpgsql security definer set search_path = '' as $$ begin perform privado.cortar_invitaciones(new.de, new.a); return null; end $$;
create trigger cortar_invitaciones after insert on public.bloqueos for each row execute function privado.al_bloquear();

create function public.terminar_chat(p_match uuid, p_despedida text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); m public.matches; t text := nullif(trim(p_despedida), '');
begin
  if not privado.match_abierto(p_match, u) then raise exception 'Este chat ya no está disponible.'; end if;
  if t is not null then insert into public.mensajes (match_id, de, texto) values (p_match, u, left(t, 200)); end if;
  update public.matches set terminado_por = u, despedida = t is not null where id = p_match returning * into m;
  perform privado.cortar_invitaciones(m.a, m.b);
end $$;

-- «¿Bailamos?» sin gastar nada. Una pregunta a la vez, y un «ahora no» vale por toda la noche.
create function public.bailar(p_match uuid, p_respuesta boolean default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); m public.matches; otro uuid; ult public.mensajes; z text;
begin
  if not privado.match_abierto(p_match, u) then raise exception 'Este chat ya no está disponible.'; end if;
  select * into m from public.matches where id = p_match for update;
  otro := case when m.a = u then m.b else m.a end;
  select * into ult from public.mensajes where match_id = p_match and tipo <> 'texto' order by id desc limit 1;
  if p_respuesta is not null then
    if ult.tipo is distinct from 'baile' or ult.de = u then raise exception 'Esa invitación ya fue respondida.'; end if;
    insert into public.mensajes (match_id, de, tipo, texto) values (p_match, u, case when p_respuesta then 'baile_si' else 'baile_no' end, case when p_respuesta then '¡Vamos!' else 'Ahora no, gracias. ¡Que disfrutes la noche!' end);
    return;
  end if;
  if (privado.adentro(u)).noche_id is distinct from m.noche_id or (privado.adentro(otro)).noche_id is distinct from m.noche_id then raise exception 'Para invitar a bailar, los dos tienen que estar en el local.'; end if;
  if not privado.recibe_invitaciones(otro) then raise exception 'No está recibiendo invitaciones por ahora.'; end if;
  if ult.tipo = 'baile' then raise exception '%', case when ult.de = u then 'Ya le preguntaste. Espera su respuesta.' else 'Te lo preguntó primero. Respóndele en el chat.' end; end if;
  if exists (select 1 from public.mensajes where match_id = p_match and de = otro and tipo = 'baile_no') then raise exception 'Ya te respondió por esta noche. Si cambia de idea, te lo dirá.'; end if;
  select nombre into z from public.zonas where id = case when m.a = u then m.zona_a else m.zona_b end;
  insert into public.mensajes (match_id, de, tipo, texto) values (p_match, u, 'baile', '¿Bailamos?' || coalesce(' Te espero en ' || z || '.', ''));
end $$;

create or replace function public.mis_matches() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(b.m || jsonb_build_object(
      'mi_instagram', exists (select 1 from public.instagram_compartido s where s.match_id = x.id and s.user_id = privado.yo()),
      'su_instagram', (select p.instagram from public.instagram_compartido s join public.perfiles p on p.user_id = s.user_id where s.match_id = x.id and s.user_id = (b.m->'persona'->>'user_id')::uuid),
      'terminado', x.terminado_por is not null)
    || case when x.terminado_por is not null then jsonb_build_object('persona', (b.m->'persona') || '{"fotos": []}') else '{}' end order by b.n), '[]')
  from jsonb_array_elements(privado.mis_matches_base()) with ordinality b(m, n) join public.matches x on x.id = (b.m->>'id')::uuid;
$$;

-- Antes del match no se muestra con quién vino ni a qué hora llegó: dice demasiado de alguien que está solo.
create or replace function privado.tarjeta(p_user uuid, p_noche uuid, p_match boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', p.user_id, 'nombre', p.nombre, 'edad', privado.edad(p.nacimiento),
    'ciudad', p.ciudad, 'trabajo', p.trabajo, 'frase', p.frase,
    'disponibilidad', p.disponibilidad, 'invitar', p.invitar, 'busco', p.busco, 'vengo', case when p_match then p.vengo end,
    'situacion', p.situacion, 'intereses', p.intereses, 'musica', p.musica,
    'ingreso_en', case when p_match then (select e.ingreso_en from public.entradas e where e.noche_id = p_noche and e.user_id = p.user_id) end,
    'fotos', privado.fotos_visibles(p.user_id, p_noche, p_match))
  from public.perfiles p where p.user_id = p_user;
$$;

-- Una persona tiene una sola denuncia abierta sobre otra por noche: si insiste, se actualiza la misma.
create or replace function public.denunciar(p_user uuid, p_motivo text, p_detalle text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; msj jsonb; d uuid; t text := nullif(trim(p_detalle), '');
begin
  -- La última noche que compartieron. Se puede denunciar también al día siguiente.
  select no.* into n from public.noches no
    join public.entradas x on x.noche_id = no.id and x.user_id = u and x.estado = 'usada'
    join public.entradas y on y.noche_id = no.id and y.user_id = p_user and y.estado = 'usada'
    where u <> p_user order by no.abre desc limit 1;
  if n.id is null then raise exception 'Solo puedes denunciar a personas de tu misma noche.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('mio', q.de = u, 'texto', q.texto, 'creado', q.creado) order by q.id), '[]') into msj from (
    select x.* from public.mensajes x join public.matches m on m.id = x.match_id
    where m.noche_id = n.id and m.a = least(u, p_user) and m.b = greatest(u, p_user) order by x.id desc limit 30) q;
  select id into d from public.denuncias where noche_id = n.id and de = u and sobre = p_user and estado = 'abierta' for update;
  if d is null then
    insert into public.denuncias (local_id, noche_id, de, sobre, motivo, detalle, mensajes) values (n.local_id, n.id, u, p_user, p_motivo, t, msj);
  else
    update public.denuncias set motivo = p_motivo, detalle = coalesce(t, detalle), mensajes = msj where id = d;
  end if;
  insert into public.bloqueos (de, a) values (u, p_user) on conflict do nothing;
end $$;

-- ───────────── Ajustes a funciones que ya existían ─────────────
do $$ declare f regprocedure; de text; a text; d text; begin
  for f, de, a in values
    ('public.enviar_mensaje(uuid, text)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.elegir_zona(uuid, uuid)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.compartir_instagram(uuid, boolean)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.crear_pedido(jsonb, uuid)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.crear_pedido(jsonb, uuid)'::regprocedure, '    select * into op from public.perfiles where user_id = otro;', '    select * into op from public.perfiles where user_id = otro;
    if exists (select 1 from public.pedidos q where q.noche_id = e.noche_id and q.comprador = u and q.retira = otro and q.es_invitacion
        and (q.estado = ''invitacion'' or (q.estado = ''pendiente_pago'' and q.creado > now() - interval ''5 minutes''))) then raise exception ''Ya le enviaste una invitación. Espera su respuesta.''; end if;
    if exists (select 1 from public.pedidos q where q.noche_id = e.noche_id and q.comprador = u and q.retira = otro and q.es_invitacion and q.estado = ''anulado'' and q.motivo = ''Invitación no aceptada'') then
      raise exception ''% ya te respondió por esta noche. Si quiere algo, te escribirá.'', op.nombre; end if;
    if (select count(*) from public.pedidos q where q.noche_id = e.noche_id and q.comprador = u and q.retira = otro and q.es_invitacion and q.estado in (''pagado'',''preparando'',''listo'',''entregado'')) >= 3 then
      raise exception ''Llegaste al máximo de 3 invitaciones a la misma persona por noche.''; end if;'),
    ('privado.puede_ver_foto(text)'::regprocedure, '      or exists (select 1 from public.denuncias d where d.sobre = f.user_id', '      -- seguridad: quien pidió ayuda y por quién la pidió, solo mientras el aviso está abierto
      or (f.retirada_en is null and f.estado = ''aprobada'' and exists (select 1 from public.ayudas y where f.user_id in (y.user_id, y.sobre) and privado.ayuda_activa(y.estado)
            and privado.tiene_rol(y.local_id, ''seguridad'', ''admin'') and (f.tipo = ''galeria'' or y.noche_id = f.noche_id)))
      or exists (select 1 from public.denuncias d where d.sobre = f.user_id'),
    ('public.moderacion(uuid)'::regprocedure, '''estado'', d.estado, ''creado''', '''estado'', d.estado, ''urgente'', d.estado = ''abierta'' and d.motivo in (''Me hizo sentir inseguro/a'',''Parece menor de edad''),
        ''personas'', (select count(distinct k.de) from public.denuncias k where k.local_id = p_local and k.sobre = d.sobre and k.estado <> ''descartada''), ''creado'''),
    ('public.moderacion(uuid)'::regprocedure, 'order by d.estado = ''abierta'' desc,', 'order by d.estado = ''abierta'' desc, d.motivo in (''Me hizo sentir inseguro/a'',''Parece menor de edad'') desc,'),
    -- El aforo se registra y se avisa en las pantallas. Decidir si entra alguien más es del local, no de Desvelo.
    ('privado.puerta_confirmar_base(uuid)'::regprocedure, '  if dentro >= l.aforo then raise exception ''El local llegó a su aforo máximo.''; end if;', ''),
    ('public.puerta_sin_app(uuid, boolean)'::regprocedure, '  if not p_corregir and privado.con_app(n.id) + privado.sin_app(n.id) >= (select aforo from public.locales where id = p_local) then
    raise exception ''El local llegó a su aforo máximo.'';
  end if;', ''),
    ('public.tablero(uuid)'::regprocedure, '    ''ayuda'', (', '    ''de_turno'', (select count(*) from public.turnos_seguridad t where t.local_id = p_local and t.visto > now() - interval ''90 seconds''),
    ''avisos_ayuda'', (select coalesce(jsonb_agg(jsonb_build_object(''nombre'', f.nombre, ''zona'', a.zona, ''creado'', a.creado, ''estado'', a.estado, ''puesto'', a.puesto, ''va'', privado.nombre_equipo(p_local, a.va)) order by a.creado), ''[]'')
      from public.ayudas a left join public.perfiles f on f.user_id = a.user_id where a.local_id = p_local and privado.ayuda_activa(a.estado)),
    ''ayuda'', (')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
    execute replace(d, de, a);
  end loop;
end $$;

-- ───────────── Permisos ─────────────
revoke execute on function privado.ayuda_activa(text), privado.nombre_equipo(uuid, uuid), privado.entrada_ayuda(uuid), privado.foto_reconocer(uuid, uuid), privado.match_abierto(uuid, uuid),
  privado.recibe_invitaciones(uuid), privado.cortar_invitaciones(uuid, uuid), privado.al_bloquear() from public, anon, authenticated;
revoke execute on function public.pedir_ayuda(uuid, text, uuid, boolean), public.anular_ayuda(), public.mi_ayuda(), public.ayudas_vistas(uuid), public.turno_seguridad(uuid, boolean, text), public.ayudas_alerta(uuid),
  public.pedir_seguridad(uuid, uuid, text), public.atender_ayuda(uuid, text, text, text, boolean), public.seguridad_resumen(uuid), public.terminar_chat(uuid, text), public.bailar(uuid, boolean) from public, anon;
grant execute on function public.pedir_ayuda(uuid, text, uuid, boolean), public.anular_ayuda(), public.mi_ayuda(), public.ayudas_vistas(uuid), public.turno_seguridad(uuid, boolean, text), public.ayudas_alerta(uuid),
  public.pedir_seguridad(uuid, uuid, text), public.atender_ayuda(uuid, text, text, text, boolean), public.seguridad_resumen(uuid), public.terminar_chat(uuid, text), public.bailar(uuid, boolean) to authenticated;
