-- Desvelo · Instagram del local: mensajes y comentarios por responder, y cuánto vendió cada publicación.
create table public.insta_cuentas ( -- la llave va cifrada: solo la abre el servidor
  local_id uuid primary key references public.locales on delete cascade, ig_id text not null unique, usuario text not null check (length(usuario) between 1 and 60), llave text not null,
  vence timestamptz not null, conectada timestamptz not null default now(), medido timestamptz, aviso text not null default '' check (length(aviso) <= 200));
create table public.insta_publicaciones (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, ref text, -- vacía si se anotó a mano
  tipo text not null check (tipo in ('historia','publicacion','video')), texto text not null default '' check (length(texto) <= 2200), enlace text check (enlace ~ '^https://(www\.)?instagram\.com/'),
  creada timestamptz not null default now(), codigo_id uuid unique references public.codigos on delete set null, -- un enlace mide una sola publicación
  vistas int, alcance int, likes int, comentarios int, compartidas int, guardadas int, medida timestamptz, unique (local_id, ref));
create table public.insta_mensajes ( -- una tarjeta por persona que espera, aunque haya escrito varias veces
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, refs text[] not null, tipo text not null check (tipo in ('mensaje','comentario')),
  de_id text not null, de text not null default '' check (length(de) <= 60), texto text not null check (length(texto) between 1 and 4000), publicacion_id uuid references public.insta_publicaciones on delete set null,
  creado timestamptz not null default now(), ultimo timestamptz not null default now(),
  clase text not null default 'dudoso' check (clase in ('grave','compra','duda','reclamo','celebra','dudoso')), tema text not null default 'otro' check (tema in ('entrada','horario','mesas','musica','ambiente','precios','trato','fila','lugar','edad','otro')),
  favor smallint not null default 0 check (favor between -1 and 1), lectura text not null default 'reglas' check (lectura in ('reglas','ia','persona')), propuesta text not null default '' check (length(propuesta) <= 900),
  estado text not null default 'pendiente' check (estado in ('pendiente','enviando','respondido','archivado')), respuesta text check (length(respuesta) <= 900), por uuid references auth.users on delete set null, resuelto_en timestamptz);
create index on public.insta_mensajes (local_id, estado, ultimo); create index on public.insta_mensajes using gin (refs); create index on public.insta_mensajes (publicacion_id); create index on public.insta_publicaciones (local_id, creada desc);
alter table public.insta_cuentas enable row level security; alter table public.insta_publicaciones enable row level security; alter table public.insta_mensajes enable row level security; -- sin reglas: todo pasa por las funciones
revoke all on public.insta_cuentas, public.insta_publicaciones, public.insta_mensajes from anon, authenticated;
grant all on public.insta_cuentas, public.insta_publicaciones, public.insta_mensajes to service_role;

create function privado.exigir_insta(p_local uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_rol(p_local, 'admin', 'instagram'); perform privado.exigir_modulo(p_local, 'instagram'); end $$;

-- Lo que llega de Instagram. Lo llama el servidor después de comprobar la firma. Repetir un aviso no duplica nada.
create function public.insta_recibir(p_ig text, p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.insta_cuentas; m public.insta_mensajes; v_ref text := p->>'ref'; v_texto text := left(trim(coalesce(p->>'texto', '')), 2000); v_cuando timestamptz := least(coalesce((p->>'creado')::timestamptz, now()), now());
begin
  select * into c from public.insta_cuentas where ig_id = p_ig for update; -- en fila: dos avisos juntos no abren dos tarjetas
  if c.local_id is null or not privado.con_modulo(c.local_id, 'instagram') or v_texto = '' or coalesce(v_ref, '') = '' or p->>'de_id' = p_ig then return null; end if;
  if exists (select 1 from public.insta_mensajes where local_id = c.local_id and refs @> array[v_ref]) then return null; end if;
  if p->>'tipo' = 'mensaje' then select * into m from public.insta_mensajes where local_id = c.local_id and tipo = 'mensaje' and de_id = p->>'de_id' and estado = 'pendiente' limit 1; end if;
  if m.id is not null then
    update public.insta_mensajes set refs = refs || v_ref, texto = right(texto || E'\n' || v_texto, 4000), ultimo = greatest(ultimo, v_cuando), propuesta = '',
      clase = case when m.clase = 'grave' then 'grave' when p->>'clase' = 'dudoso' or lectura = 'persona' and p->>'clase' <> 'grave' then clase else p->>'clase' end, tema = case when p->>'tema' = 'otro' then tema else p->>'tema' end,
      lectura = case when lectura = 'ia' then 'reglas' else lectura end where id = m.id;
    return m.id;
  end if;
  insert into public.insta_mensajes (local_id, refs, tipo, de_id, de, texto, publicacion_id, creado, ultimo, clase, tema, favor)
    values (c.local_id, array[v_ref], p->>'tipo', p->>'de_id', left(coalesce(p->>'de', ''), 60), v_texto, (select id from public.insta_publicaciones where local_id = c.local_id and ref = p->>'publicacion'), v_cuando, v_cuando, coalesce(p->>'clase', 'dudoso'), coalesce(p->>'tema', 'otro'), coalesce((p->>'favor')::smallint, 0)) returning id into m.id;
  return m.id;
end $$;
-- El local contestó desde la app de Instagram, o la persona borró su mensaje.
create function public.insta_eco(p_ig text, p_de text, p_texto text) returns void language sql security definer set search_path = '' as $$
  update public.insta_mensajes m set estado = 'respondido', respuesta = left(coalesce(nullif(trim(p_texto), ''), 'Respondido en Instagram'), 900), resuelto_en = now() from public.insta_cuentas c where c.ig_id = p_ig and m.local_id = c.local_id and m.tipo = 'mensaje' and m.de_id = p_de and m.estado in ('pendiente','enviando') $$;
create function public.insta_borrar(p_ig text, p_ref text) returns void language sql security definer set search_path = '' as $$
  delete from public.insta_mensajes m using public.insta_cuentas c where c.ig_id = p_ig and m.local_id = c.local_id and m.refs @> array[p_ref] $$;

-- Lo grave lo contesta solo administración. Un mensaje se puede contestar hasta 24 horas después; un comentario, siempre.
create function public.insta_tomar(p_id uuid, p_texto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.insta_mensajes; t text := trim(coalesce(p_texto, ''));
begin
  select * into m from public.insta_mensajes where id = p_id for update; if m.id is null then raise exception 'Ese mensaje ya no está.'; end if;
  perform privado.exigir_insta(m.local_id);
  if m.clase = 'grave' then perform privado.exigir_rol(m.local_id, 'admin'); end if;
  if m.estado <> 'pendiente' then raise exception 'Alguien ya respondió este mensaje.'; end if;
  if length(t) not between 1 and 900 then raise exception 'Escribe una respuesta de hasta 900 letras.'; end if;
  if m.tipo = 'mensaje' and m.ultimo < now() - interval '24 hours' then raise exception 'Pasaron más de 24 horas. Instagram pide contestar desde su app.'; end if;
  update public.insta_mensajes set estado = 'enviando', respuesta = t, por = auth.uid(), resuelto_en = now() where id = m.id;
  return jsonb_build_object('local', m.local_id, 'tipo', m.tipo, 'de', m.de_id, 'ref', m.refs[array_upper(m.refs, 1)]);
end $$;
create function public.insta_cerrar(p_id uuid, p_bien boolean) returns void language sql security definer set search_path = '' as $$
  update public.insta_mensajes set estado = case when p_bien then 'respondido' else 'pendiente' end, por = case when p_bien then por end, resuelto_en = case when p_bien then now() end, respuesta = case when p_bien then respuesta end where id = p_id and estado = 'enviando' $$;
create function public.insta_cambiar(p_id uuid, p_clase text default null, p_archivar boolean default null) returns void language plpgsql security definer set search_path = '' as $$
declare m public.insta_mensajes;
begin
  select * into m from public.insta_mensajes where id = p_id for update; if m.id is null then raise exception 'Ese mensaje ya no está.'; end if;
  perform privado.exigir_insta(m.local_id);
  if m.clase = 'grave' then perform privado.exigir_rol(m.local_id, 'admin'); end if; -- quitarle lo grave a un aviso lo decide administración
  if p_clase is not null then update public.insta_mensajes set clase = p_clase, lectura = 'persona', propuesta = '' where id = m.id; end if;
  if p_archivar and m.estado = 'pendiente' then update public.insta_mensajes set estado = 'archivado', por = auth.uid(), resuelto_en = now() where id = m.id;
  elsif p_archivar is false and m.estado = 'archivado' then update public.insta_mensajes set estado = 'pendiente', por = null, resuelto_en = null where id = m.id; end if;
end $$;

-- Una publicación anotada a mano, con su propio enlace. Sirve aunque el local no conecte su cuenta.
create function public.insta_anotar(p_local uuid, p_tipo text, p_texto text, p_noche uuid) returns text language plpgsql security definer set search_path = '' as $$
declare k public.codigos; n public.noches;
begin
  perform privado.exigir_insta(p_local); select * into n from public.noches where id = p_noche and local_id = p_local; if n.id is null then raise exception 'Elige un evento de este local.'; end if;
  if length(trim(coalesce(p_texto, ''))) not between 1 and 200 then raise exception 'Ponle un nombre corto, para reconocerla.'; end if;
  insert into public.codigos (local_id, noche_id, codigo, nombre, tipo, cupo) values (p_local, p_noche, privado.codigo_nuevo(), left('Instagram: ' || trim(p_texto), 60), 'enlace', 5000) returning * into k;
  insert into public.insta_publicaciones (local_id, tipo, texto, codigo_id) values (p_local, p_tipo, trim(p_texto), k.id); return k.codigo;
end $$;
create function public.insta_medir(p_id uuid, p_codigo uuid default null, p_borrar boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare p public.insta_publicaciones;
begin
  select * into p from public.insta_publicaciones where id = p_id for update; if p.id is null then raise exception 'Esa publicación ya no está.'; end if; perform privado.exigir_insta(p.local_id);
  if p_borrar then if p.ref is not null then raise exception 'Las que vienen de Instagram se borran en Instagram.'; end if; delete from public.insta_publicaciones where id = p.id; return; end if;
  if p_codigo is not null and not exists (select 1 from public.codigos where id = p_codigo and local_id = p.local_id and tipo = 'enlace') then raise exception 'Ese enlace no es de este local.'; end if;
  update public.insta_publicaciones set codigo_id = null where codigo_id = p_codigo and id <> p.id and ref is null and texto <> ''; -- si se había anotado a mano, el enlace pasa a la verdadera
  update public.insta_publicaciones set codigo_id = p_codigo where id = p.id;
exception when unique_violation then raise exception 'Ese enlace ya mide otra publicación.';
end $$;

create function public.redes_local(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare jefe boolean := privado.tiene_rol(p_local, 'admin'); plata boolean := privado.tiene_rol(p_local, 'admin', 'numeros');
begin
  perform privado.exigir_insta(p_local);
  return jsonb_build_object('jefe', jefe,
    'cuenta', (select jsonb_build_object('usuario', usuario, 'medido', medido, 'aviso', aviso, 'vence', vence) from public.insta_cuentas where local_id = p_local),
    'mensajes', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'de', m.de, 'texto', m.texto, 'creado', m.creado, 'ultimo', m.ultimo, 'clase', m.clase, 'tema', m.tema, 'favor', m.favor, 'lectura', m.lectura, 'propuesta', m.propuesta, 'estado', m.estado, 'respuesta', m.respuesta, 'resuelto', m.resuelto_en,
        'por', (select e.nombre from public.equipo e where e.user_id = m.por and e.local_id = p_local limit 1), 'publicacion', (select left(p.texto, 80) from public.insta_publicaciones p where p.id = m.publicacion_id)) order by m.clase <> 'grave', m.creado), '[]')
      from (select * from public.insta_mensajes x where x.local_id = p_local and (x.estado in ('pendiente','enviando') or x.id in (select y.id from public.insta_mensajes y where y.local_id = p_local and y.estado in ('respondido','archivado') order by y.resuelto_en desc limit 40)) order by x.creado desc limit 300) m),
    'publicaciones', (select coalesce(jsonb_agg(to_jsonb(p) - 'local_id' || jsonb_build_object('codigo', c.codigo, 'evento', n.nombre, 'usos', v.usos, 'entradas', v.entradas, 'entraron', v.entraron, 'venta', v.venta, 'barra', case when plata then v.barra end) order by p.creada desc), '[]')
      from (select * from public.insta_publicaciones where local_id = p_local order by creada desc limit 60) p left join public.codigos c on c.id = p.codigo_id left join public.noches n on n.id = c.noche_id
      left join lateral (select count(*) as usos, count(*) filter (where e.estado in ('vigente','usada')) as entradas, count(*) filter (where e.estado = 'usada') as entraron,
          coalesce(sum((select sum(g.monto) from public.pagos g where g.entrada_id = e.id and g.estado = 'pagado')), 0) as venta,
          coalesce(sum((select sum(g.monto) from public.pagos g join public.pedidos o on o.id = g.pedido_id where e.estado = 'usada' and o.noche_id = e.noche_id and o.comprador = e.user_id and g.estado = 'pagado')), 0) as barra
        from public.codigo_usos s left join public.entradas e on e.id = s.entrada_id where s.codigo_id = c.id) v on c.id is not null),
    'enlaces', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'codigo', c.codigo, 'nombre', c.nombre, 'evento', n.nombre) order by c.creado desc), '[]') from public.codigos c left join public.noches n on n.id = c.noche_id where c.local_id = p_local and c.tipo = 'enlace' and not c.de_mesa),
    'temas', case when jefe then (select coalesce(jsonb_agg(jsonb_build_object('tema', t.tema, 'bien', t.bien, 'mal', t.mal, 'total', t.total) order by t.mal desc, t.total desc), '[]') from
      (select tema, count(*) filter (where favor > 0) as bien, count(*) filter (where favor < 0) as mal, count(*) as total from public.insta_mensajes where local_id = p_local and creado > now() - interval '30 days' and tema <> 'otro' group by tema) t) end,
    'tiempos', (select jsonb_build_object('respondidos', count(*), 'horas', round((extract(epoch from percentile_cont(0.5) within group (order by resuelto_en - creado)) / 3600)::numeric, 1)) from public.insta_mensajes where local_id = p_local and estado = 'respondido' and creado > now() - interval '30 days'));
end $$;
-- Los mensajes de un tema, para leer lo que hay detrás de cada número. Solo administración.
create function public.insta_tema(p_local uuid, p_tema text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_insta(p_local); perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'de', de, 'texto', texto, 'creado', creado, 'clase', clase, 'favor', favor) order by creado desc), '[]') from (select * from public.insta_mensajes where local_id = p_local and tema = p_tema and creado > now() - interval '30 days' order by creado desc limit 60) x);
end $$;
-- El asistente lee de una vez todo lo que espera: cuenta como una sola consulta. Sin que nadie lo pida, solo con la cuenta de inteligencia artificial del propio local.
create function public.insta_por_leer(p_local uuid, p_user uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb; l jsonb;
begin
  if not privado.con_modulo(p_local, 'asistente') or not privado.con_modulo(p_local, 'instagram') then return jsonb_build_object('puede', false); end if;
  perform 1 from public.locales where grupo = (select grupo from public.locales where id = p_local) order by id for update; c := privado.ia_cupo(p_local);
  if not (c->>'propia')::boolean and (p_user is null or (c->>'usadas')::int >= (c->>'tope')::int) then return jsonb_build_object('puede', false); end if;
  select jsonb_agg(jsonb_build_object('id', x.id, 'tipo', x.tipo, 'texto', left(x.texto, 1200))) into l from (select * from public.insta_mensajes where local_id = p_local and estado = 'pendiente' and lectura = 'reglas' order by ultimo desc limit 30) x;
  if l is null then return jsonb_build_object('puede', false, 'nada', true); end if;
  insert into public.ia_usos (local_id, user_id) values (p_local, p_user); return jsonb_build_object('puede', true, 'grupo', c->>'grupo', 'propia', c->'propia', 'mensajes', l);
end $$;
-- La lectura del asistente no pisa lo que corrigió una persona ni baja algo que ya se marcó grave.
create function public.insta_leidos(p_local uuid, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.insta_mensajes m set clase = case when m.clase = 'grave' then 'grave' else x.clase end, tema = x.tema, favor = x.favor, propuesta = case when m.clase = 'grave' or x.clase = 'grave' then '' else left(x.propuesta, 900) end, lectura = 'ia'
    from jsonb_to_recordset(p) as x(id uuid, clase text, tema text, favor smallint, propuesta text) where m.id = x.id and m.local_id = p_local and m.lectura = 'reglas' and m.estado = 'pendiente';
  get diagnostics n = row_count; return n;
end $$;
create function public.insta_desconectar(p_local uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_rol(p_local, 'admin'); delete from public.insta_mensajes where local_id = p_local; delete from public.insta_cuentas where local_id = p_local; end $$;
create function public.con_instagram(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$ select privado.con_modulo(p_local, 'instagram') $$;
-- Cada hora: qué cuentas toca medir. Los mensajes resueltos se borran a los 90 días y los olvidados a los 180.
create function public.tarea_instagram() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from public.insta_mensajes where estado in ('respondido','archivado') and resuelto_en < now() - interval '90 days' or creado < now() - interval '180 days';
  update public.insta_mensajes set estado = 'pendiente', por = null, respuesta = null, resuelto_en = null where estado = 'enviando' and resuelto_en < now() - interval '10 minutes';
  return (select coalesce(jsonb_agg(jsonb_build_object('local', x.local_id, 'ig', x.ig_id, 'llave', x.llave, 'renovar', x.vence < now() + interval '20 days' and x.conectada < now() - interval '1 day')), '[]')
    from (select * from public.insta_cuentas where vence > now() and (medido is null or medido < now() - interval '1 hour') and privado.con_modulo(local_id, 'instagram') order by medido nulls first limit 10) x);
end $$;

-- «Por revisar» avisa lo grave a administración, y lo que lleva horas esperando a quien contesta.
do $$ declare d text := pg_get_functiondef('public.vigilancia(uuid)'::regprocedure); r text[];
begin
  foreach r slice 1 in array array[
    ['''artistas'', ''planificar'', ''inventario'') then raise', '''artistas'', ''planificar'', ''inventario'', ''eventos'', ''instagram'') then raise'],
    ['    union all select ''planificar'', case when min(n.abre)', '    union all select case when m.clase = ''grave'' then ''admin'' else ''instagram'' end, case when m.clase = ''grave'' then 1 else 2 end, case when m.clase = ''grave'' then case count(*) when 1 then ''1 mensaje grave en Instagram'' else count(*) || '' mensajes graves en Instagram'' end when count(*) = 1 then ''1 mensaje de Instagram espera respuesta'' else count(*) || '' mensajes de Instagram esperan respuesta'' end,
        case when m.clase = ''grave'' then ''Léelo y contesta tú'' else ''El más antiguo lleva '' || floor(extract(epoch from now() - min(m.creado)) / 3600) || '' horas'' end, ''instagram'', null, null
      from (select creado, case when clase = ''grave'' then clase end as clase from public.insta_mensajes where local_id = p_local and estado = ''pendiente'' and (clase = ''grave'' or clase <> ''celebra'' and creado < now() - interval ''6 hours'')) m where privado.con_modulo(p_local, ''instagram'') group by m.clase
    union all select ''planificar'', case when min(n.abre)']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]);
  end loop; execute d;
end $$;

revoke execute on function privado.exigir_insta(uuid), public.insta_recibir(text, jsonb), public.insta_eco(text, text, text), public.insta_borrar(text, text), public.insta_tomar(uuid, text), public.insta_cerrar(uuid, boolean), public.insta_cambiar(uuid, text, boolean), public.insta_anotar(uuid, text, text, uuid), public.insta_medir(uuid, uuid, boolean),
  public.redes_local(uuid), public.insta_tema(uuid, text), public.insta_por_leer(uuid, uuid), public.insta_leidos(uuid, jsonb), public.insta_desconectar(uuid), public.con_instagram(uuid), public.tarea_instagram() from public, anon, authenticated;
grant execute on function public.insta_tomar(uuid, text), public.insta_cambiar(uuid, text, boolean), public.insta_anotar(uuid, text, text, uuid), public.insta_medir(uuid, uuid, boolean), public.redes_local(uuid), public.insta_tema(uuid, text), public.insta_desconectar(uuid) to authenticated;
grant execute on function public.insta_recibir(text, jsonb), public.insta_eco(text, text, text), public.insta_borrar(text, text), public.insta_cerrar(uuid, boolean), public.insta_por_leer(uuid, uuid), public.insta_leidos(uuid, jsonb), public.con_instagram(uuid), public.tarea_instagram() to service_role;
