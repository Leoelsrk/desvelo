-- La central de quien vende la plataforma: clientes con todos sus locales y eventos, módulos, marca, mensualidad, suspensión y avisos.
-- La central nunca ve a los asistentes: ni perfiles, ni fotos, ni mensajes, ni denuncias. De cada cliente ve cuánto usa la plataforma, no cuánto vende.

create function privado.modulos() returns text[] language sql immutable set search_path = '' as $$
  select array['match','espejo','mesas','cortesias','promos','instagram','inventario','personal','proveedores','artistas','papeles','planificar','asistente','conexiones','varios'] $$;
create table public.clientes ( -- el id es el `grupo` de sus locales
  id uuid primary key default gen_random_uuid(), nombre text not null check (length(trim(nombre)) between 1 and 80), razon_social text not null default '' check (length(razon_social) <= 120), id_tributario text not null default '' check (length(id_tributario) <= 40),
  contacto text not null default '' check (length(contacto) <= 80), correo text not null default '' check (length(correo) <= 120), telefono text not null default '' check (length(telefono) <= 20), pais char(2) not null default 'CL' check (pais ~ '^[A-Z]{2}$'),
  estado text not null default 'activo' check (estado in ('prueba','activo','limitado','suspendido','cerrado')), por_pago boolean not null default false, -- lo cambió la mora, y vuelve solo cuando paga
  mensaje text not null default '' check (length(mensaje) <= 300), prueba_hasta date,
  modulos text[] not null default privado.modulos() check (modulos <@ privado.modulos()),
  marca jsonb not null default '{}' check (jsonb_typeof(marca) = 'object' and (not marca ? 'color' or marca->>'color' ~ '^#[0-9A-Fa-f]{6}$') and (not marca ? 'logo' or marca->>'logo' ~ '^data:image/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$') and length(marca::text) <= 90000),
  mensualidad int not null default 0 check (mensualidad between 0 and 1000000000), moneda char(3) not null default 'CLP' check (moneda ~ '^[A-Z]{3}$'), decimales smallint not null default 0 check (decimales between 0 and 3), dia_cobro smallint not null default 5 check (dia_cobro between 1 and 28),
  gracia_dias smallint not null default 10 check (gracia_dias between 0 and 90), suspende_solo boolean not null default false,
  nota text not null default '' check (length(nota) <= 1000), creado timestamptz not null default now()
);
insert into public.clientes (id, nombre, pais, creado) select grupo, (array_agg(nombre order by creado))[1], (array_agg(pais order by creado))[1], min(creado) from public.locales group by grupo;
create function privado.con_cliente() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.clientes (id, nombre, pais) values (new.grupo, new.nombre, new.pais) on conflict do nothing; return new; end $$;
create trigger con_cliente before insert on public.locales for each row execute function privado.con_cliente();
alter table public.locales add foreign key (grupo) references public.clientes (id) on delete restrict;

create table public.cobros (
  id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes on delete cascade, periodo text not null check (length(periodo) between 4 and 40), concepto text not null default 'Mensualidad' check (length(concepto) between 1 and 120),
  monto int not null check (monto > 0), moneda char(3) not null, decimales smallint not null default 0, vence date not null, estado text not null default 'pendiente' check (estado in ('pendiente','pagado','anulado')),
  pagado date, medio text not null default '' check (length(medio) <= 40), nota text not null default '' check (length(nota) <= 300), creado timestamptz not null default now()
);
create unique index on public.cobros (cliente_id, periodo) where concepto = 'Mensualidad'; create index on public.cobros (cliente_id, vence);
create table public.avisos_plataforma (
  id uuid primary key default gen_random_uuid(), tipo text not null default 'novedad' check (tipo in ('novedad','mantencion','cobro','importante')), titulo text not null check (length(trim(titulo)) between 3 and 100), texto text not null check (length(trim(texto)) between 3 and 1000),
  clientes uuid[], pais char(2), solo_admin boolean not null default true, desde timestamptz not null default now(), hasta timestamptz, creado timestamptz not null default now()
);
create table public.avisos_vistos (aviso_id uuid not null references public.avisos_plataforma on delete cascade, user_id uuid not null references auth.users on delete cascade, en timestamptz not null default now(), primary key (aviso_id, user_id));

-- ───────────── Módulos y estado de la cuenta, en la misma puerta por donde pasa todo permiso ─────────────
/** Un módulo apagado cierra lo que es solo de ese módulo. Lo que también es de otro puesto o de otro módulo prendido, sigue. */
create function privado.modulo_ok(p_modulos text[], p_roles text[]) returns boolean language sql immutable set search_path = '' as $$
  select not p_roles && privado.modulos() or p_roles && p_modulos or exists (select 1 from unnest(p_roles) r where r <> 'admin' and r <> all (privado.modulos())) $$;
/** Una cuenta suspendida se cierra, pero nunca a mitad de una noche: la gente ya está adentro y las entradas vendidas valen. */
create function privado.cuenta_abierta(l public.locales, c public.clientes) returns boolean language sql stable security definer set search_path = '' as $$
  select c.estado not in ('suspendido','cerrado') or exists (select 1 from public.noches n where n.local_id = l.id and privado.vigente(n)) $$;
create or replace function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e join public.locales l on l.id = e.local_id join public.clientes c on c.id = l.grupo
    where e.local_id = p_local and e.user_id = auth.uid() and e.activo and (e.rol = any(p_roles) or e.permisos && p_roles) and privado.modulo_ok(c.modulos, p_roles) and privado.cuenta_abierta(l, c)) $$;
create function privado.con_modulo(p_local uuid, p_modulo text) returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((select p_modulo = any(c.modulos) from public.locales l join public.clientes c on c.id = l.grupo where l.id = p_local), false) $$;
create function privado.exigir_modulo(p_local uuid, p_modulo text) returns void language plpgsql stable security definer set search_path = '' as $$ begin if not privado.con_modulo(p_local, p_modulo) then raise exception 'Este módulo no está en tu plan. Pídelo a Desvelo.'; end if; end $$;
/** Un local de una cuenta suspendida no aparece en la app ni vende. Lo ya vendido sigue valiendo. */
create function privado.vende(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.locales l join public.clientes c on c.id = l.grupo where l.id = p_local and privado.cuenta_abierta(l, c)) $$;
create function privado.es_del_equipo(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.equipo where local_id = p_local and user_id = auth.uid() and activo) $$;
alter policy equipo_ve on public.locales using (privado.es_del_equipo(id)); -- el nombre y la moneda se ven igual con la cuenta suspendida, para poder explicarlo

create function privado.cuenta_limitada() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.publicada and (tg_op = 'INSERT' or not old.publicada) and auth.uid() is not null and exists (select 1 from public.locales l join public.clientes c on c.id = l.grupo where l.id = new.local_id and c.estado in ('limitado','suspendido','cerrado')) then
    raise exception 'La cuenta tiene un pago pendiente y no puede publicar eventos nuevos. Déjalo como borrador y escribe a Desvelo.'; end if;
  return new;
end $$;
create trigger cuenta_limitada before insert or update of publicada on public.noches for each row execute function privado.cuenta_limitada();

create or replace function privado.falta_espejo(p_noche uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select not privado.con_modulo(l.id, 'match') or l.match_con_espejo and privado.con_modulo(l.id, 'espejo') and not exists (select 1 from public.fotos f where f.user_id = p_user and f.noche_id = p_noche and f.tipo = 'espejo' and f.retirada_en is null)
  from public.noches n join public.locales l on l.id = n.local_id where n.id = p_noche $$;
do $$
declare x record; d text;
begin
  for x in select * from (values
    ('public.mi_noche()', 'coalesce(l.match_con_espejo, true)', 'coalesce(l.match_con_espejo and privado.con_modulo(l.id, ''espejo''), true), ''con_match'', l.id is null or privado.con_modulo(l.id, ''match''), ''con_espejo'', l.id is null or privado.con_modulo(l.id, ''espejo'')'),
    ('public.mis_locales()', 'jsonb_array_length(public.vigilancia(l.id))', 'case when privado.tiene_rol(l.id, ''admin'') then jsonb_array_length(public.vigilancia(l.id)) else 0 end'),
    ('public.noches_disponibles()', 'and n.cierra > now() and n.publicada', 'and n.cierra > now() and n.publicada and privado.vende(l.id)'),
    ('public.local_por_codigo(text)', 'and cierra > now() and publicada', 'and cierra > now() and publicada and privado.vende(l.id)'),
    ('public.obtener_entrada(uuid)', 'and cierra > now() and publicada', 'and cierra > now() and publicada and privado.vende(local_id)'),
    ('public.mesas_noche(uuid)', 'and n.cierra > now()', 'and n.cierra > now() and privado.vende(l.id) and privado.con_modulo(l.id, ''mesas'')'),
    ('public.reservar_mesa(uuid,uuid,integer,text,text)', 'and cierra > now() and publicada', 'and cierra > now() and publicada and privado.vende(local_id) and privado.con_modulo(local_id, ''mesas'')'),
    ('public.espejo_iniciar(text)', '  if e.estado <> ''usada''', '  perform privado.exigir_modulo(n.local_id, ''espejo'');
  if e.estado <> ''usada'''),
    ('public.crear_llave(uuid,text,text[])', '  if (select count(*) from public.llaves_api', '  perform privado.exigir_modulo(p_local, ''conexiones'');
  if (select count(*) from public.llaves_api'),
    ('public.api_local(text,text,jsonb)', '  permiso := case p_accion', '  if not privado.vende(k.local_id) or not privado.con_modulo(k.local_id, ''conexiones'') then raise exception ''La cuenta del local no tiene conexiones activas. Avisa a su administración.'' using errcode = ''42501''; end if;
  permiso := case p_accion'),
    ('public.crear_local(uuid,jsonb,text[])', '  select * into b from public.locales where id = p_desde for update;', '  perform privado.exigir_modulo(p_desde, ''varios'');
  select * into b from public.locales where id = p_desde for update;')) v(fn, a, b)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); if position(x.a in d) = 0 then raise exception 'No se pudo ajustar %', x.fn; end if; execute replace(d, x.a, x.b);
  end loop;
end $$;

-- ───────────── Mensualidades ─────────────
/** Cada día: crea la mensualidad que toca y, si el cliente lo tiene así, limita o suspende por mora. Nunca borra nada. */
create function privado.tarea_cobros(p_cliente uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare c public.clientes; hoy date := (now() at time zone 'UTC')::date; mora int; nuevo text;
begin
  for c in select * from public.clientes where estado <> 'cerrado' and (p_cliente is null or id = p_cliente) order by id for update loop
    if c.estado <> 'prueba' and c.mensualidad > 0 and extract(day from hoy) >= c.dia_cobro and (date_trunc('month', hoy) >= date_trunc('month', c.creado) and (date_trunc('month', hoy) + make_interval(days => c.dia_cobro - 1)) >= c.creado::date) then
      insert into public.cobros (cliente_id, periodo, monto, moneda, decimales, vence) values (c.id, to_char(hoy, 'YYYY-MM'), c.mensualidad, c.moneda, c.decimales, (date_trunc('month', hoy) + make_interval(days => c.dia_cobro - 1))::date + c.gracia_dias) on conflict do nothing;
    end if;
    select max(hoy - vence) into mora from public.cobros where cliente_id = c.id and estado = 'pendiente';
    nuevo := case when coalesce(mora, 0) > 15 then 'suspendido' when coalesce(mora, 0) > 0 then 'limitado' else 'activo' end;
    if c.suspende_solo and c.estado in ('activo','limitado','suspendido') and (c.por_pago or c.estado = 'activo') and nuevo <> c.estado then
      update public.clientes set estado = nuevo, por_pago = nuevo <> 'activo', mensaje = case when nuevo = 'activo' then '' else 'Hay una mensualidad vencida.' end where id = c.id;
      perform privado.anotar_central('La cuenta de ' || c.nombre || ' pasó a ' || nuevo || ' por sus pagos', c.id);
    end if;
  end loop;
end $$;
select cron.schedule('desvelo-cobros', '20 9 * * *', 'select privado.tarea_cobros()');

-- ───────────── Lo que ve cada local de su propia cuenta ─────────────
create function public.mi_cuenta(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e public.equipo; l public.locales; c public.clientes; jefe boolean;
begin
  select * into e from public.equipo where local_id = p_local and user_id = privado.yo() and activo; if e.id is null then raise exception 'Tu rol no permite hacer esto.'; end if;
  select * into l from public.locales where id = p_local; select * into c from public.clientes where id = l.grupo; jefe := e.rol = 'admin';
  return jsonb_build_object('estado', c.estado, 'abierta', privado.cuenta_abierta(l, c), 'mensaje', c.mensaje, 'modulos', c.modulos, 'marca', c.marca, 'avisos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'tipo', a.tipo, 'titulo', a.titulo, 'texto', a.texto, 'desde', a.desde) order by a.tipo = 'importante' desc, a.desde desc), '[]') from public.avisos_plataforma a
      where a.desde <= now() and (a.hasta is null or a.hasta > now()) and (a.clientes is null or c.id = any(a.clientes)) and (a.pais is null or a.pais = l.pais) and (jefe or not a.solo_admin) and not exists (select 1 from public.avisos_vistos v where v.aviso_id = a.id and v.user_id = e.user_id)))
    || case when jefe then jsonb_build_object('cliente', c.nombre, 'prueba_hasta', c.prueba_hasta, 'mensualidad', c.mensualidad, 'moneda', c.moneda, 'decimales', c.decimales, 'dia_cobro', c.dia_cobro,
      'cobros', (select coalesce(jsonb_agg(to_jsonb(x) - 'cliente_id' - 'nota' order by x.vence desc), '[]') from (select * from public.cobros where cliente_id = c.id and estado <> 'anulado' order by vence desc limit 12) x)) else '{}' end;
end $$;
create function public.aviso_visto(p_aviso uuid) returns void language sql security definer set search_path = '' as $$ insert into public.avisos_vistos (aviso_id, user_id) select p_aviso, privado.yo() where exists (select 1 from public.avisos_plataforma where id = p_aviso) and exists (select 1 from public.equipo where user_id = privado.yo()) on conflict do nothing $$;

-- ───────────── Lo que hace la central ─────────────
create function public.soy_central() returns boolean language sql stable security definer set search_path = '' as $$ select privado.es_central() $$;
create function public.central_clientes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('locales', x.locales, 'eventos', x.eventos, 'sin_lugar', x.sin_lugar, 'abiertos', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and privado.vigente(n)),
      'eventos_30', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and n.abre between now() - interval '30 days' and now()), 'por_venir', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and n.cerrada_en is null and n.abre > now()),
      'debe', (select coalesce(sum(monto), 0) from public.cobros where cliente_id = c.id and estado = 'pendiente'), 'vencido', (select coalesce(sum(monto), 0) from public.cobros where cliente_id = c.id and estado = 'pendiente' and vence < current_date),
      'preguntas', (select count(*) from public.ia_usos u join public.locales l on l.id = u.local_id where l.grupo = c.id and u.creado > date_trunc('month', now())), 'tope', (select max(ia_tope) from public.locales where grupo = c.id), 'ia_propia', exists (select 1 from public.ia_llaves where grupo = c.id),
      'ultimo_ingreso', (select max(au.last_sign_in_at) from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = c.id)) order by c.nombre), '[]')
    from public.clientes c cross join lateral (select count(*) filter (where tipo = 'local') as locales, count(*) filter (where tipo = 'evento') as eventos, count(*) filter (where territorio_id is null) as sin_lugar from public.locales where grupo = c.id and not archivado) x);
end $$;
create function public.central_cliente(p_cliente uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return jsonb_build_object('lugares', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'tipo', l.tipo, 'direccion', l.direccion, 'archivado', l.archivado, 'aforo', l.aforo, 'territorio_id', l.territorio_id, 'lugar', privado.camino(l.territorio_id), 'moneda', l.moneda, 'zona', l.zona_horaria, 'pais', l.pais,
        'equipo', (select count(*) from public.equipo where local_id = l.id and activo and rol <> 'totem'), 'proximo', (select jsonb_build_object('nombre', n.nombre, 'abre', n.abre) from public.noches n where n.local_id = l.id and n.cerrada_en is null and n.cierra > now() order by n.abre limit 1),
        'faltan', (select count(*) from privado.exigencias(l.id) e where e.estado in ('falta','renovar') and e.limite <= current_date + 30)) order by l.archivado, l.tipo desc, l.nombre), '[]') from public.locales l where l.grupo = p_cliente),
    'cobros', (select coalesce(jsonb_agg(to_jsonb(x) order by x.vence desc), '[]') from (select * from public.cobros where cliente_id = p_cliente order by vence desc limit 36) x),
    'jefatura', (select coalesce(jsonb_agg(distinct jsonb_build_object('nombre', e.nombre, 'correo', au.email, 'ultimo', au.last_sign_in_at)), '[]') from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = p_cliente and e.rol = 'admin' and e.activo),
    'historia', (select coalesce(jsonb_agg(jsonb_build_object('en', r.creado, 'que', r.que, 'quien', (select nombre from public.central_equipo where user_id = r.quien)) order by r.id desc), '[]') from (select * from public.central_registro where cliente = p_cliente order by id desc limit 30) r));
end $$;
/** Datos, plan, módulos y marca. Solo cambia lo que viene. */
create function public.central_guardar_cliente(p_cliente uuid, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v public.clientes; n public.clientes; que text;
begin
  perform privado.exigir_central(); select * into v from public.clientes where id = p_cliente for update; if v.id is null then raise exception 'Ese cliente ya no existe.'; end if;
  if p ?| array['id','estado','por_pago','creado'] then raise exception 'Eso no se cambia desde aquí.'; end if;
  n := jsonb_populate_record(v, p);
  update public.clientes set nombre = trim(n.nombre), razon_social = n.razon_social, id_tributario = n.id_tributario, contacto = n.contacto, correo = n.correo, telefono = n.telefono, pais = n.pais, mensaje = n.mensaje, prueba_hasta = n.prueba_hasta, modulos = n.modulos, marca = n.marca, mensualidad = n.mensualidad, moneda = n.moneda, decimales = n.decimales, dia_cobro = n.dia_cobro, gracia_dias = n.gracia_dias, suspende_solo = n.suspende_solo, nota = n.nota where id = v.id;
  if p ? 'ia_tope' then update public.locales set ia_tope = (p->>'ia_tope')::int where grupo = v.id; end if;
  que := concat_ws(', ', case when n.modulos is distinct from v.modulos then 'módulos: ' || coalesce(nullif(concat_ws(', ', (select 'prendió ' || string_agg(m, ' ') from unnest(n.modulos) m where m <> all (v.modulos)), (select 'apagó ' || string_agg(m, ' ') from unnest(v.modulos) m where m <> all (n.modulos))), ''), 'orden') end,
    case when (n.mensualidad, n.moneda, n.dia_cobro, n.gracia_dias, n.suspende_solo) is distinct from (v.mensualidad, v.moneda, v.dia_cobro, v.gracia_dias, v.suspende_solo) then 'cobro' end, case when n.marca is distinct from v.marca then 'marca' end, case when p ? 'ia_tope' then 'preguntas del asistente: ' || (p->>'ia_tope') end);
  perform privado.anotar_central('Cambió ' || coalesce(nullif(que, ''), 'los datos') || ' de ' || trim(n.nombre), v.id);
end $$;
create function public.central_estado(p_cliente uuid, p_estado text, p_mensaje text default '') returns void language plpgsql security definer set search_path = '' as $$
declare n text;
begin perform privado.exigir_central(); update public.clientes set estado = p_estado, por_pago = false, mensaje = coalesce(trim(p_mensaje), '') where id = p_cliente returning nombre into n; if n is null then raise exception 'Ese cliente ya no existe.'; end if;
  perform privado.anotar_central('Dejó la cuenta de ' || n || ' como ' || p_estado || coalesce('. ' || nullif(trim(p_mensaje), ''), ''), p_cliente); end $$;
create function public.central_cobrar(p_cliente uuid, p_concepto text, p_monto int, p_vence date) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.clientes; i uuid;
begin perform privado.exigir_central(); select * into c from public.clientes where id = p_cliente; if lower(trim(p_concepto)) = 'mensualidad' then raise exception 'La mensualidad se crea sola cada mes. Ponle otro nombre a este cobro.'; end if;
  insert into public.cobros (cliente_id, periodo, concepto, monto, moneda, decimales, vence) values (c.id, to_char(now(), 'YYYY-MM'), trim(p_concepto), p_monto, c.moneda, c.decimales, p_vence) returning id into i; perform privado.anotar_central('Agregó un cobro a ' || c.nombre || ': ' || trim(p_concepto), c.id); return i; end $$;
create function public.central_cobro(p_cobro uuid, p_estado text, p_medio text default '', p_pagado date default null) returns void language plpgsql security definer set search_path = '' as $$
declare k public.cobros;
begin perform privado.exigir_central(); update public.cobros set estado = p_estado, medio = case when p_estado = 'pagado' then coalesce(p_medio, '') else '' end, pagado = case when p_estado = 'pagado' then coalesce(p_pagado, current_date) end where id = p_cobro returning * into k; if k.id is null then raise exception 'Ese cobro ya no existe.'; end if;
  perform privado.anotar_central(case p_estado when 'pagado' then 'Anotó el pago de ' when 'anulado' then 'Anuló ' else 'Dejó pendiente ' end || lower(k.concepto) || ' ' || k.periodo, k.cliente_id); perform privado.tarea_cobros(k.cliente_id); end $$;
create function public.central_revisar_cobros() returns void language plpgsql security definer set search_path = '' as $$ begin perform privado.exigir_central(); perform privado.tarea_cobros(); end $$;
create function public.central_ubicar(p_local uuid, p_territorio uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_central(); perform privado.ubicar(p_local, p_territorio); perform privado.anotar_central('Dejó ' || l.nombre || ' en ' || privado.camino(p_territorio), l.grupo, p_territorio) from public.locales l where l.id = p_local; end $$;
/** Un cliente nuevo con su primer local listo para trabajar. La cuenta de quien lo administra se agrega aparte, con su enlace de inscripción. */
create function public.central_crear_cliente(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c uuid; l uuid;
begin
  perform privado.exigir_central();
  insert into public.clientes (nombre, contacto, correo, telefono, pais, estado, prueba_hasta, mensualidad, moneda, decimales) values (trim(p->>'nombre'), coalesce(p->>'contacto', ''), coalesce(p->>'correo', ''), coalesce(p->>'telefono', ''), coalesce(p->>'pais', 'CL'), coalesce(p->>'estado', 'prueba'), (p->>'prueba_hasta')::date, coalesce((p->>'mensualidad')::int, 0), coalesce(p->>'moneda', 'CLP'), coalesce((p->>'decimales')::int, 0)) returning id into c;
  insert into public.locales (nombre, tipo, direccion, aforo, grupo) values (trim(p->>'local'), coalesce(p->>'tipo', 'local'), nullif(trim(p->>'direccion'), ''), coalesce((p->>'aforo')::int, 300), c) returning id into l;
  insert into public.reglas_likes (local_id) values (l); insert into public.estaciones (local_id, nombre) values (l, 'Barra 1'); insert into public.zonas (local_id, nombre) select l, unnest(array['Entrada', 'Barra', 'Pista']);
  if p->>'territorio_id' is not null then perform privado.ubicar(l, (p->>'territorio_id')::uuid); end if;
  perform privado.anotar_central('Creó el cliente ' || trim(p->>'nombre'), c); return jsonb_build_object('cliente', c, 'local', l);
end $$;
create function public.central_avisos() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central(); return (select coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object('vistos', (select count(*) from public.avisos_vistos where aviso_id = a.id)) order by a.desde desc), '[]') from (select * from public.avisos_plataforma order by desde desc limit 60) a); end $$;
create function public.central_avisar(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin perform privado.exigir_central(); insert into public.avisos_plataforma (tipo, titulo, texto, clientes, pais, solo_admin, desde, hasta) values (coalesce(p->>'tipo', 'novedad'), trim(p->>'titulo'), trim(p->>'texto'), case when jsonb_array_length(coalesce(p->'clientes', '[]')) > 0 then array(select jsonb_array_elements_text(p->'clientes')::uuid) end, nullif(p->>'pais', ''), coalesce((p->>'solo_admin')::boolean, true), coalesce((p->>'desde')::timestamptz, now()), (p->>'hasta')::timestamptz) returning id into i;
  perform privado.anotar_central('Envió el aviso "' || trim(p->>'titulo') || '"'); return i; end $$;
create function public.central_quitar_aviso(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$ begin perform privado.exigir_central(); update public.avisos_plataforma set hasta = now() where id = p_id; end $$;
create function public.central_historia() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central(); return jsonb_build_object('equipo', (select jsonb_agg(jsonb_build_object('nombre', e.nombre, 'correo', u.email, 'ultimo', u.last_sign_in_at) order by e.creado) from public.central_equipo e join auth.users u on u.id = e.user_id),
  'historia', (select coalesce(jsonb_agg(jsonb_build_object('en', r.creado, 'que', r.que, 'quien', (select nombre from public.central_equipo where user_id = r.quien)) order by r.id desc), '[]') from (select * from public.central_registro order by id desc limit 100) r)); end $$;

alter table public.clientes enable row level security; alter table public.cobros enable row level security; alter table public.avisos_plataforma enable row level security; alter table public.avisos_vistos enable row level security;
revoke all on public.clientes, public.cobros, public.avisos_plataforma, public.avisos_vistos from anon, authenticated; grant all on public.clientes, public.cobros, public.avisos_plataforma, public.avisos_vistos to service_role;
revoke execute on function privado.modulos(), privado.con_cliente(), privado.modulo_ok(text[], text[]), privado.cuenta_abierta(public.locales, public.clientes), privado.con_modulo(uuid, text), privado.exigir_modulo(uuid, text), privado.vende(uuid), privado.es_del_equipo(uuid), privado.cuenta_limitada(), privado.tarea_cobros(uuid) from public, anon, authenticated;
grant execute on function privado.es_del_equipo(uuid) to authenticated;
revoke execute on function public.mi_cuenta(uuid), public.aviso_visto(uuid), public.soy_central(), public.central_clientes(), public.central_cliente(uuid), public.central_guardar_cliente(uuid, jsonb), public.central_estado(uuid, text, text), public.central_cobrar(uuid, text, int, date), public.central_cobro(uuid, text, text, date), public.central_revisar_cobros(), public.central_ubicar(uuid, uuid), public.central_crear_cliente(jsonb), public.central_avisos(), public.central_avisar(jsonb), public.central_quitar_aviso(uuid), public.central_historia() from public, anon;
grant execute on function public.mi_cuenta(uuid), public.aviso_visto(uuid), public.soy_central(), public.central_clientes(), public.central_cliente(uuid), public.central_guardar_cliente(uuid, jsonb), public.central_estado(uuid, text, text), public.central_cobrar(uuid, text, int, date), public.central_cobro(uuid, text, text, date), public.central_revisar_cobros(), public.central_ubicar(uuid, uuid), public.central_crear_cliente(jsonb), public.central_avisos(), public.central_avisar(jsonb), public.central_quitar_aviso(uuid), public.central_historia() to authenticated;
