-- Eventos privados: solicitud y aprobación, socios, entrada para dos, lugar que se revela a la hora elegida y modo discreto.
-- El local decide quién entra. La base cuida que quien no tiene acceso no vea ni el nombre real, ni el lugar, ni a las personas.

create or replace function privado.modulos() returns text[] language sql immutable set search_path = '' as $$
  select array['match','espejo','mesas','cortesias','privados','promos','instagram','inventario','personal','proveedores','artistas','papeles','planificar','asistente','conexiones','varios'] $$;
update public.clientes set modulos = array_append(modulos, 'privados') where 'privados' <> all (modulos);

alter table public.noches
  add column acceso text not null default 'abierto' check (acceso in ('abierto','solicitud','invitacion')), -- solicitud: se ve y se pide. invitacion: no aparece en la app
  add column nombre_publico text not null default '' check (length(nombre_publico) <= 80), -- lo que ve quien todavía no tiene acceso
  add column lugar text not null default '' check (length(lugar) <= 160), -- vacío: la dirección del local
  add column lugar_zona text not null default '' check (length(lugar_zona) <= 80),
  add column lugar_desde timestamptz, -- vacío: la dirección se ve siempre
  add column precio_dos int check (precio_dos >= 0), -- el total de las dos personas. vacío: no se ofrece
  add column discreta boolean not null default false,
  add constraint noches_dos_check check (precio_dos is null or precio_dos >= precio_entrada);
grant insert (acceso, nombre_publico, lugar, lugar_zona, lugar_desde, precio_dos, discreta), update (acceso, nombre_publico, lugar, lugar_zona, lugar_desde, precio_dos, discreta) on public.noches to authenticated;
create function privado.noche_privada() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.acceso <> 'abierto' or new.discreta or new.precio_dos is not null or new.lugar_desde is not null) and (tg_op = 'INSERT' or (new.acceso, new.discreta, new.precio_dos, new.lugar_desde) is distinct from (old.acceso, old.discreta, old.precio_dos, old.lugar_desde))
    then perform privado.exigir_modulo(new.local_id, 'privados'); end if;
  return new;
end $$;
create trigger noche_privada before insert or update on public.noches for each row execute function privado.noche_privada();

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(), noche_id uuid not null references public.noches on delete cascade, user_id uuid not null references auth.users on delete cascade,
  mensaje text not null default '' check (length(mensaje) <= 300), estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  resuelta_por uuid references auth.users on delete set null, resuelta_en timestamptz, creado timestamptz not null default now(), unique (noche_id, user_id));
create index on public.solicitudes (user_id);
create table public.socios (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, nombre text not null check (length(trim(nombre)) between 1 and 80), telefono text not null check (telefono ~ '^[0-9]{8,15}$'),
  descuento_pct int not null default 0 check (descuento_pct between 0 and 100), vence date, activo boolean not null default true, nota text not null default '' check (length(nota) <= 200), creado timestamptz not null default now(), unique (local_id, telefono));
create index on public.socios (telefono);
alter table public.solicitudes enable row level security; alter table public.socios enable row level security;
revoke all on public.solicitudes, public.socios from anon, authenticated; grant all on public.solicitudes, public.socios to service_role;
grant select, delete, insert (local_id, nombre, telefono, descuento_pct, vence, nota), update (nombre, telefono, descuento_pct, vence, activo, nota) on public.socios to authenticated;
create policy equipo on public.socios for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'eventos', 'cortesias')) with check (privado.tiene_rol(local_id, 'admin', 'eventos', 'cortesias'));

alter table public.entradas add column para_dos boolean not null default false, add column codigo_dos uuid references public.codigos on delete set null,
  add column muestra text not null default 'nada' check (muestra in ('nada','perfil','fotos')), -- solo cuenta en una noche discreta
  drop constraint entradas_tipo_check, add constraint entradas_tipo_check check (tipo in ('General','Lista','Cortesía','Para dos','Miembro'));
create index on public.entradas (codigo_dos) where codigo_dos is not null;

create function privado.codigo_nuevo() returns text language plpgsql volatile security definer set search_path = '' as $$
declare letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; cod text;
begin
  loop
    b := extensions.gen_random_bytes(10); select string_agg(substr(letras, 1 + get_byte(b, i) % length(letras), 1), '') into cod from generate_series(0, 9) i;
    if not exists (select 1 from public.codigos where codigo = cod) then return cod; end if;
  end loop;
end $$;
/** Cuando la entrada para dos queda pagada, nace el código para la otra persona. */
create function privado.entrada_dos() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.para_dos and new.codigo_dos is null and new.estado = 'vigente' then
    insert into public.codigos (local_id, noche_id, codigo, nombre, tipo, cupo, de_mesa) select n.local_id, n.id, privado.codigo_nuevo(), 'Entrada para dos', 'cortesia', 1, true from public.noches n where n.id = new.noche_id returning id into new.codigo_dos;
  end if; return new;
end $$;
create trigger entrada_dos before insert or update on public.entradas for each row execute function privado.entrada_dos();

create function privado.socio(p_local uuid, p_user uuid) returns public.socios language sql stable security definer set search_path = '' as $$
  select s.* from public.socios s join auth.users u on u.phone = s.telefono join public.locales l on l.id = p_local where s.local_id = p_local and u.id = p_user and s.activo and (s.vence is null or s.vence >= (now() at time zone l.zona_horaria)::date) and privado.con_modulo(p_local, 'privados') $$;
/** ¿Puede sacar entrada? Abierto: cualquiera. Privado: aprobadas, socias, en la lista, con invitación a su nombre o que ya la tienen. */
create function privado.entra(n public.noches, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select n.acceso = 'abierto' or u is not null and (exists (select 1 from public.solicitudes s where s.noche_id = n.id and s.user_id = u and s.estado = 'aprobada') or (privado.socio(n.local_id, u)).id is not null
    or exists (select 1 from public.invitados i join auth.users a on a.phone = i.telefono where i.noche_id = n.id and a.id = u)
    or exists (select 1 from public.codigo_usos s join public.codigos c on c.id = s.codigo_id where s.user_id = u and c.noche_id = n.id and c.tipo = 'cortesia')
    or exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = u and e.estado <> 'pendiente_pago')) $$;
/** ¿La ve en la app? La que es solo con invitación aparece recién cuando llega con un código o enlace de esa noche. */
create function privado.la_ve(n public.noches, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select n.acceso <> 'invitacion' or privado.entra(n, u) or exists (select 1 from public.solicitudes s where s.noche_id = n.id and s.user_id = u) or exists (select 1 from public.codigo_usos s join public.codigos c on c.id = s.codigo_id where s.user_id = u and c.noche_id = n.id) $$;
/** Cómo se presenta el evento a esta persona. */
create function privado.cara(n public.noches, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when n.nombre_publico = '' or privado.entra(n, u) then jsonb_build_object('nombre', n.nombre, 'imagen', n.imagen, 'descripcion', n.descripcion) else jsonb_build_object('nombre', n.nombre_publico, 'imagen', null, 'descripcion', '') end $$;
create function privado.lugar_de(n public.noches, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('direccion', case when not o.oculto then coalesce(nullif(n.lugar, ''), l.direccion) end, 'zona', nullif(n.lugar_zona, ''), 'oculto', o.oculto, 'desde', case when o.oculto then n.lugar_desde end)
  from public.locales l cross join lateral (select not privado.entra(n, u) or n.lugar_desde is not null and (now() < n.lugar_desde or not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = u and e.estado <> 'pendiente_pago')) as oculto) o where l.id = n.local_id $$;

-- Quien es socio tiene su rebaja sin código.
create or replace function privado.beneficio_entrada(p_user uuid, n public.noches) returns public.codigos language sql stable security definer set search_path = '' as $$
  select c.* from (
    select k.* from public.codigo_usos s join public.codigos k on k.id = s.codigo_id left join public.entradas e on e.id = s.entrada_id
      where s.user_id = p_user and k.local_id = n.local_id and k.aplica = 'entrada' and k.tipo <> 'enlace' and (k.noche_id is null or k.noche_id = n.id) and (s.entrada_id is null or e.noche_id = n.id) and privado.codigo_vale(k)
    union all select (jsonb_populate_record(null::public.codigos, jsonb_build_object('tipo', case s.descuento_pct when 100 then 'cortesia' else 'descuento' end, 'descuento_pct', s.descuento_pct))).* from privado.socio(n.local_id, p_user) s where s.descuento_pct > 0) c
  order by c.tipo = 'cortesia' desc, c.descuento_pct desc, c.id nulls first limit 1 $$;

/** El total para dos. Con cortesía o lista se paga solo la otra persona. */
create function privado.precio_para_dos(n public.noches, b public.codigos, p_lista boolean) returns int language sql immutable set search_path = '' as $$
  select case when p_lista or b.tipo = 'cortesia' then greatest(n.precio_dos - n.precio_entrada, 0) else privado.precio_con(b, n.precio_dos) end where n.precio_dos is not null $$;
create or replace function public.noches_disponibles() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(c.cara || jsonb_build_object(
      'id', n.id, 'local', l.nombre, 'local_id', l.id, 'local_codigo', l.codigo, 'direccion', g.lugar->'direccion', 'lugar', g.lugar, 'formato', privado.formato(l), 'instagram', l.instagram, 'sin_grabar', l.pista_sin_grabar or n.discreta,
      'abre', n.abre, 'cierra', n.cierra, 'precio_lista', n.precio_entrada, 'acceso', n.acceso, 'puede', c.puede, 'discreta', n.discreta, 'socio', (privado.socio(l.id, au.id)).id is not null,
      'solicitud', (select s.estado from public.solicitudes s where s.noche_id = n.id and s.user_id = au.id),
      'precio', case when inv.id is not null then 0 else privado.precio_con(b, n.precio_entrada) end, 'precio_dos', privado.precio_para_dos(n, b, inv.id is not null),
      'en_lista', inv.id is not null, 'cortesia', inv.id is null and coalesce((b).tipo = 'cortesia' and (b).id is not null, false),
      'descuento_pct', case when inv.id is null then coalesce((b).descuento_pct, 0) else 0 end) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  cross join lateral (select privado.beneficio_entrada(au.id, n) as b) x
  cross join lateral (select privado.cara(n, au.id) as cara, privado.entra(n, au.id) as puede) c
  cross join lateral (select privado.lugar_de(n, au.id) as lugar) g
  where n.cerrada_en is null and n.cierra > now() and n.publicada and privado.vende(l.id) and privado.la_ve(n, au.id)
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago') $$;
drop function public.obtener_entrada(uuid);
create function public.obtener_entrada(p_noche uuid, p_dos boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; e public.entradas; lista boolean; precio int; pago uuid; c public.codigos; t text; dos boolean := coalesce(p_dos, false);
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada and privado.vende(local_id);
  if n.id is null or not privado.la_ve(n, u) then raise exception 'Esa noche ya no está disponible.'; end if;
  if not privado.entra(n, u) then raise exception 'Para este evento primero pide acceso.'; end if;
  if dos and n.precio_dos is null then raise exception 'Este evento no tiene entrada para dos.'; end if;
  lista := exists (select 1 from public.invitados i join auth.users au on au.phone = i.telefono where i.noche_id = n.id and au.id = u);
  c := privado.beneficio_entrada(u, n); if lista then c := null; end if;
  precio := case when dos then privado.precio_para_dos(n, c, lista) when lista then 0 else privado.precio_con(c, n.precio_entrada) end;
  t := case when lista then 'Lista' when c.id is not null and exists (select 1 from public.entradas x where x.codigo_dos = c.id) or dos then 'Para dos' when c.tipo = 'cortesia' and c.id is null then 'Miembro' when c.tipo = 'cortesia' then 'Cortesía' else 'General' end;
  insert into public.entradas (noche_id, user_id, tipo, para_dos, estado)
    values (n.id, u, t, dos, case when precio = 0 then 'vigente' else 'pendiente_pago' end) on conflict (noche_id, user_id) do nothing;
  select * into e from public.entradas where noche_id = n.id and user_id = u for update;
  -- Queda anotado qué código la trajo: el que rebajó el precio y los enlaces de difusión.
  update public.codigo_usos s set entrada_id = e.id from public.codigos k
    where k.id = s.codigo_id and s.user_id = u and s.entrada_id is null and k.local_id = n.local_id and k.aplica = 'entrada'
      and (k.id = c.id or (k.tipo = 'enlace' and (k.noche_id is null or k.noche_id = n.id))) and e.estado <> 'usada';
  if e.estado <> 'pendiente_pago' then return jsonb_build_object('entrada_id', e.id); end if;
  if precio = 0 then -- recibió una cortesía después de intentar pagar
    update public.entradas set estado = 'vigente', tipo = t, para_dos = dos where id = e.id;
    return jsonb_build_object('entrada_id', e.id);
  end if;
  update public.entradas set tipo = t, para_dos = dos where id = e.id and (tipo, para_dos) is distinct from (t, dos); -- cambió entre una y dos
  select id into pago from public.pagos where entrada_id = e.id and estado = 'pendiente' for update;
  if pago is null then
    insert into public.pagos (local_id, user_id, entrada_id, monto) values (n.local_id, u, e.id, precio) returning id into pago;
  else update public.pagos set monto = precio where id = pago; end if; -- el precio pudo cambiar desde el intento anterior
  return jsonb_build_object('entrada_id', e.id, 'pago_id', pago, 'monto', precio);
end $$;

create or replace function public.local_por_codigo(p_codigo text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion, 'formato', privado.formato(l), 'instagram', l.instagram,
    'noches', (select coalesce(jsonb_agg(privado.cara(n, auth.uid()) || jsonb_build_object('id', n.id, 'abre', n.abre, 'cierra', n.cierra, 'precio', n.precio_entrada, 'acceso', n.acceso, 'zona', nullif(n.lugar_zona, '')) order by n.abre), '[]')
      from (select * from public.noches where local_id = l.id and cerrada_en is null and cierra > now() and publicada and acceso <> 'invitacion' and privado.vende(l.id) order by abre limit 6) n))
  from public.locales l where l.codigo = lower(trim(p_codigo)) $$;

-- Pedir acceso, responder y ver quién espera.
create function public.pedir_acceso(p_noche uuid, p_mensaje text default '') returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; s public.solicitudes;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada and privado.vende(local_id);
  if n.id is null or not privado.la_ve(n, u) then raise exception 'Esa noche ya no está disponible.'; end if;
  if privado.entra(n, u) then return 'aprobada'; end if;
  insert into public.solicitudes (noche_id, user_id, mensaje) values (n.id, u, left(trim(coalesce(p_mensaje, '')), 300)) on conflict (noche_id, user_id) do update set mensaje = case when public.solicitudes.estado = 'pendiente' then excluded.mensaje else public.solicitudes.mensaje end returning * into s;
  return s.estado;
end $$;
create function public.solicitudes_local(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'eventos', 'cortesias'); perform privado.exigir_modulo(p_local, 'privados');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'estado', s.estado, 'mensaje', s.mensaje, 'creado', s.creado, 'resuelta_en', s.resuelta_en, 'por', (select q.nombre from public.equipo q where q.local_id = p_local and q.user_id = s.resuelta_por), 'nombre', p.nombre, 'edad', privado.edad(p.nacimiento),
      'noche_id', n.id, 'noche', n.nombre, 'abre', n.abre, 'visitas', (select count(*) from public.entradas e join public.noches x on x.id = e.noche_id where x.local_id = p_local and e.user_id = s.user_id and e.estado = 'usada'), 'suspendido', privado.suspendido(p_local, s.user_id),
      'enlace', (select k.nombre from public.codigo_usos o join public.codigos k on k.id = o.codigo_id where o.user_id = s.user_id and k.local_id = p_local and k.tipo = 'enlace' and (k.noche_id is null or k.noche_id = n.id) order by o.creado desc limit 1),
      'entrada', (select e.estado from public.entradas e where e.noche_id = n.id and e.user_id = s.user_id)) order by s.estado = 'pendiente' desc, s.creado), '[]')
    from public.solicitudes s join public.noches n on n.id = s.noche_id join public.perfiles p on p.user_id = s.user_id where n.local_id = p_local and n.cerrada_en is null and n.cierra > now());
end $$;
create function public.responder_acceso(p_id uuid, p_aprobar boolean) returns void language plpgsql security definer set search_path = '' as $$
declare s public.solicitudes; n public.noches;
begin
  select * into s from public.solicitudes where id = p_id for update; select * into n from public.noches where id = s.noche_id;
  perform privado.exigir_rol(n.local_id, 'admin', 'eventos', 'cortesias'); perform privado.exigir_modulo(n.local_id, 'privados');
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya terminó.'; end if;
  if not p_aprobar and exists (select 1 from public.entradas where noche_id = n.id and user_id = s.user_id and estado <> 'pendiente_pago') then raise exception 'Esa persona ya tiene su entrada.'; end if;
  update public.solicitudes set estado = case when p_aprobar then 'aprobada' else 'rechazada' end, resuelta_por = auth.uid(), resuelta_en = now() where id = s.id;
end $$;

-- Modo discreto: nadie aparece hasta que lo elige, y puede aparecer sin fotos hasta el match.
create function privado.tapada(p_noche uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.noches n join public.entradas e on e.noche_id = n.id and e.user_id = p_user where n.id = p_noche and n.discreta and e.muestra <> 'fotos') $$;
create or replace function privado.falta_espejo(p_noche uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select not privado.con_modulo(l.id, 'match') or case when n.discreta then not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = p_user and e.muestra <> 'nada')
    else l.match_con_espejo and privado.con_modulo(l.id, 'espejo') and not exists (select 1 from public.fotos f where f.user_id = p_user and f.noche_id = p_noche and f.tipo = 'espejo' and f.retirada_en is null) end
  from public.noches n join public.locales l on l.id = n.local_id where n.id = p_noche $$;
create function public.aparecer(p_como text) returns void language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro();
begin
  if not exists (select 1 from public.noches where id = e.noche_id and discreta) then raise exception 'Esta noche no es discreta.'; end if;
  if p_como is null or p_como not in ('nada','perfil','fotos') then raise exception 'Elige cómo quieres aparecer.'; end if;
  update public.entradas set muestra = p_como where id = e.id;
end $$;

do $$ declare x text[]; d text; begin
  foreach x slice 1 in array array[
    ['privado.fotos_visibles(uuid,uuid,boolean)', 'and f.retirada_en is null', 'and f.retirada_en is null and (p_match or not privado.tapada(p_noche, p_dueno))'],
    ['privado.puede_ver_foto(text)', 'and privado.visible((privado.adentro(auth.uid())).noche_id, auth.uid(), f.user_id)', 'and privado.visible((privado.adentro(auth.uid())).noche_id, auth.uid(), f.user_id) and not privado.tapada((privado.adentro(auth.uid())).noche_id, f.user_id)'],
    ['privado.tarjeta(uuid,uuid,boolean)', 'from public.perfiles p where', 'from public.perfiles p cross join lateral (select coalesce((select n.discreta from public.noches n where n.id = p_noche), false) as discreta) x where'],
    ['privado.tarjeta(uuid,uuid,boolean)', '''ciudad'', p.ciudad, ''trabajo'', p.trabajo', '''ciudad'', case when p_match or not x.discreta then p.ciudad end, ''trabajo'', case when p_match or not x.discreta then p.trabajo end'],
    ['public.espejo_iniciar(text)', 'if e.estado <> ''usada''', 'if n.discreta then raise exception ''Esta noche es discreta: el espejo no se usa.''; end if; if e.estado <> ''usada'''],
    ['public.reservar_mesa(uuid,uuid,integer,text,text)', 'if n.id is null then', 'if n.id is null or not privado.entra(n, u) then'],
    ['public.mis_mesas()', 'where n.publicada and', 'where privado.entra(n, privado.yo()) and n.publicada and'],
    ['public.mesas_noche(uuid)', 'where n.id = p_noche and', 'where n.id = p_noche and privado.entra(n, privado.yo()) and'],
    ['public.cartel_noche(uuid)', 'and n.publicada', 'and n.publicada and (n.nombre_publico = '''' or privado.entra(n, auth.uid()))'],
    ['privado.ver_codigo_base(text)', '''direccion'', l.direccion', '''direccion'', (select case when x.id is null then l.direccion else privado.lugar_de(x, auth.uid())->>''direccion'' end from (select 1) z left join public.noches x on x.id = c.noche_id)'],
    ['privado.ver_codigo_base(text)', 'jsonb_build_object(''nombre'', n.nombre, ''abre'', n.abre, ''cierra'', n.cierra, ''imagen'', n.imagen, ''descripcion'', n.descripcion)', '(case when c.tipo = ''cortesia'' then jsonb_build_object(''nombre'', n.nombre, ''imagen'', n.imagen, ''descripcion'', n.descripcion) else privado.cara(n, auth.uid()) end) || jsonb_build_object(''id'', n.id, ''abre'', n.abre, ''cierra'', n.cierra, ''acceso'', n.acceso, ''zona'', nullif(n.lugar_zona, ''''))'],
    ['privado.ver_codigo_base(text)', '''mesa'', (select', '''dos'', (select p.nombre from public.entradas e join public.perfiles p on p.user_id = e.user_id where e.codigo_dos = c.id), ''mesa'', (select'],
    ['public.ver_codigo(text)', '''direccion'', l.direccion', '''direccion'', privado.lugar_de(n, auth.uid())->''direccion'''],
    ['public.mi_noche()', 'from (select privado.mi_noche_base() as b) x', 'from (select y.b, e.muestra, (select jsonb_build_object(''codigo'', k.codigo, ''nombre'', (select p.nombre from public.codigo_usos s join public.perfiles p on p.user_id = s.user_id where s.codigo_id = k.id limit 1)) from public.codigos k where k.id = e.codigo_dos) as dos from (select privado.mi_noche_base() as b) y left join public.entradas e on e.id = (y.b->>''entrada_id'')::uuid) x'],
    ['public.mi_noche()', '''instagram'', l.instagram', '''lugar'', case when n.id is not null then privado.lugar_de(n, auth.uid()) end, ''discreta'', coalesce(n.discreta, false), ''muestra'', x.muestra, ''dos'', x.dos, ''instagram'', l.instagram'],
    ['public.mi_noche()', 'l.match_con_espejo and privado.con_modulo(l.id, ''espejo'')', 'l.match_con_espejo and not n.discreta and privado.con_modulo(l.id, ''espejo'')'],
    ['public.mi_noche()', '''con_espejo'', l.id is null or privado.con_modulo(l.id, ''espejo'')', '''con_espejo'', l.id is null or not n.discreta and privado.con_modulo(l.id, ''espejo'')'],
    ['public.mi_noche()', '''sin_grabar'', coalesce(l.pista_sin_grabar, false)', '''sin_grabar'', coalesce(l.pista_sin_grabar or n.discreta, false)'],
    ['public.codigos_local(uuid)', '''noche'', n.nombre', '''noche'', n.nombre, ''noche_publica'', coalesce(nullif(n.nombre_publico, ''''), n.nombre)'],
    ['public.tarea_cerrar_vencidas()', 'delete from privado.espejo_sesiones', 'delete from public.solicitudes s using public.noches x where x.id = s.noche_id and x.cierra < now() - interval ''30 days''; delete from privado.espejo_sesiones'],
    ['public.vigilancia(uuid)', '    union all select ''planificar'',', '    union all select ''eventos'', 1, case count(*) when 1 then ''1 persona espera respuesta: '' else count(*) || '' personas esperan respuesta: '' end || n.nombre, ''Pidieron acceso al evento'', ''accesos'', n.id, (min(n.abre) at time zone privado.zona(p_local))::date
      from public.solicitudes s join public.noches n on n.id = s.noche_id where n.local_id = p_local and s.estado = ''pendiente'' and n.cerrada_en is null and n.cierra > now() and privado.con_modulo(p_local, ''privados'') group by n.id
    union all select ''planificar'',']] loop
    d := pg_get_functiondef(x[1]::regprocedure);
    if position(x[2] in d) = 0 then raise exception 'No se pudo ajustar %: %', x[1], left(x[2], 60); end if;
    execute replace(d, x[2], x[3]);
  end loop;
end $$;

revoke execute on function privado.noche_privada(), privado.codigo_nuevo(), privado.entrada_dos(), privado.socio(uuid, uuid), privado.entra(public.noches, uuid), privado.la_ve(public.noches, uuid), privado.cara(public.noches, uuid), privado.lugar_de(public.noches, uuid), privado.precio_para_dos(public.noches, public.codigos, boolean), privado.tapada(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.obtener_entrada(uuid, boolean), public.pedir_acceso(uuid, text), public.solicitudes_local(uuid), public.responder_acceso(uuid, boolean), public.aparecer(text) from public, anon;
grant execute on function public.obtener_entrada(uuid, boolean), public.pedir_acceso(uuid, text), public.solicitudes_local(uuid), public.responder_acceso(uuid, boolean), public.aparecer(text) to authenticated;
