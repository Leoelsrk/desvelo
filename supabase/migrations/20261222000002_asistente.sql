-- Desvelo · funciones internas y API de la app del asistente.
-- Los clientes no escriben tablas de negocio: llaman a estas funciones.

-- ───────────── Internas ─────────────
create function privado.yo() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión para continuar.'; end if;
  return auth.uid();
end $$;

create function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e
    where e.local_id = p_local and e.user_id = auth.uid() and e.activo and e.rol = any(p_roles));
$$;

create function privado.exigir_rol(p_local uuid, variadic p_roles text[]) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_local is null or not privado.tiene_rol(p_local, variadic p_roles) then
    raise exception 'Tu rol no permite hacer esto.';
  end if;
end $$;

create function privado.firmar(p_texto text) returns text
language sql stable security definer set search_path = '' as $$
  select left(encode(extensions.hmac(p_texto, (select valor from privado.config where clave = 'qr_secreto'), 'sha256'), 'hex'), 32);
$$;

create function privado.vigente(n public.noches) returns boolean
language sql stable set search_path = '' as $$
  select n.cerrada_en is null and now() >= n.abre and now() < n.cierra;
$$;

create function privado.noche_vigente(p_local uuid) returns public.noches
language sql stable security definer set search_path = '' as $$
  select n.* from public.noches n where n.local_id = p_local and privado.vigente(n) order by n.abre desc limit 1;
$$;

-- El chat sigue abierto hasta el mediodía siguiente al cierre.
create function privado.chat_hasta(n public.noches) returns timestamptz
language sql stable set search_path = '' as $$
  select (case when (n.cierra at time zone l.zona_horaria)::time < '12:00'
      then date_trunc('day', n.cierra at time zone l.zona_horaria) + interval '12 hours'
      else date_trunc('day', n.cierra at time zone l.zona_horaria) + interval '36 hours' end) at time zone l.zona_horaria
  from public.locales l where l.id = n.local_id;
$$;

create function privado.suspendido(p_local uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.suspensiones s where s.local_id = p_local and s.user_id = p_user);
$$;

-- Entrada con la que la persona está adentro ahora mismo.
create function privado.adentro(p_user uuid) returns public.entradas
language sql stable security definer set search_path = '' as $$
  select e.* from public.entradas e join public.noches n on n.id = e.noche_id
  where e.user_id = p_user and e.estado = 'usada' and privado.vigente(n)
  order by e.ingreso_en desc limit 1;
$$;

create function privado.exigir_adentro() returns public.entradas
language plpgsql stable security definer set search_path = '' as $$
declare e public.entradas;
begin
  e := privado.adentro(privado.yo());
  if e.id is null then raise exception 'El modo noche se activa cuando recepción confirma tu entrada.'; end if;
  return e;
end $$;

create function privado.saldo(p_noche uuid, p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(cantidad), 0)::int from public.likes_movimientos where noche_id = p_noche and user_id = p_user;
$$;

create function privado.edad(p date) returns int language sql stable set search_path = '' as $$
  select extract(year from age((now() at time zone 'America/Santiago')::date, p))::int;
$$;

create function privado.quiere_ver(p_mostrar text, p_rango text, p_genero text, p_edad int) returns boolean
language sql immutable set search_path = '' as $$
  select (coalesce(p_mostrar, 'Todos') = 'Todos'
      or (p_mostrar = 'Mujeres' and p_genero = 'Mujer')
      or (p_mostrar = 'Hombres' and p_genero = 'Hombre')) is true
    and case p_rango when '18 a 25' then p_edad between 18 and 25
                     when '22 a 32' then p_edad between 22 and 32
                     when '28 a 40' then p_edad between 28 and 40 else true end;
$$;

create function privado.hay_bloqueo(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bloqueos b where (b.de = x and b.a = y) or (b.de = y and b.a = x));
$$;

-- ¿p_mira puede ver a p_otro en Explorar esta noche?
create function privado.visible(p_noche uuid, p_mira uuid, p_otro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.entradas eo
    join public.noches n on n.id = eo.noche_id
    join public.entradas em on em.noche_id = eo.noche_id and em.user_id = p_mira and em.estado = 'usada'
    join public.perfiles o on o.user_id = eo.user_id
    join public.perfiles m on m.user_id = p_mira
    where eo.noche_id = p_noche and eo.user_id = p_otro and eo.estado = 'usada'
      and p_mira <> p_otro and privado.vigente(n)
      and not o.invisible
      and not privado.suspendido(n.local_id, p_otro) and not privado.suspendido(n.local_id, p_mira)
      and not privado.hay_bloqueo(p_mira, p_otro)
      and privado.quiere_ver(m.mostrar, m.rango, o.genero, privado.edad(o.nacimiento))
      and privado.quiere_ver(o.mostrar, o.rango, m.genero, privado.edad(m.nacimiento)));
$$;

-- Match con chat todavía abierto y sin bloqueos.
create function privado.match_vivo(p_match uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.matches m join public.noches n on n.id = m.noche_id
    where m.id = p_match and p_user in (m.a, m.b)
      and now() < privado.chat_hasta(n)
      and not privado.suspendido(n.local_id, m.a) and not privado.suspendido(n.local_id, m.b)
      and not privado.hay_bloqueo(m.a, m.b));
$$;

create function privado.es_match(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches m
    where m.a = least(x, y) and m.b = greatest(x, y) and privado.match_vivo(m.id, x));
$$;

-- Acceso a los archivos de fotos. Lo usan las políticas de Storage.
create function privado.puede_ver_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.fotos f left join public.noches n on n.id = f.noche_id
    where f.ruta = p_ruta and (
      -- la propia
      (f.user_id = auth.uid() and f.retirada_en is null and (f.tipo = 'galeria' or privado.vigente(n)))
      -- la de alguien que puedo ver esta noche o con quien hice match
      or (f.retirada_en is null and f.estado = 'aprobada'
          and (f.tipo = 'galeria' or privado.vigente(n))
          and (privado.es_match(auth.uid(), f.user_id)
               or (f.visibilidad = 'todos'
                   and privado.visible((privado.adentro(auth.uid())).noche_id, auth.uid(), f.user_id))))
      -- administración: solo fotos por moderar o de perfiles con denuncia abierta
      or (f.tipo = 'galeria' and f.estado = 'pendiente' and f.retirada_en is null and exists (
            select 1 from public.entradas e join public.noches ne on ne.id = e.noche_id
            where e.user_id = f.user_id and privado.tiene_rol(ne.local_id, 'admin')))
      or exists (select 1 from public.denuncias d where d.sobre = f.user_id and d.estado = 'abierta'
            and privado.tiene_rol(d.local_id, 'admin')
            and (f.tipo = 'galeria' or d.noche_id = f.noche_id))));
$$;

create function privado.fotos_visibles(p_dueno uuid, p_noche uuid, p_match boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('ruta', f.ruta, 'tipo', f.tipo)
      order by (f.tipo = 'espejo') desc, f.creado), '[]')
  from public.fotos f left join public.noches n on n.id = f.noche_id
  where f.user_id = p_dueno and f.estado = 'aprobada' and f.retirada_en is null
    and (f.tipo = 'galeria' or (f.noche_id = p_noche and privado.vigente(n)
         and (f.visibilidad = 'todos' or p_match)));
$$;

create function privado.tarjeta(p_user uuid, p_noche uuid, p_match boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', p.user_id, 'nombre', p.nombre, 'edad', privado.edad(p.nacimiento),
    'ciudad', p.ciudad, 'trabajo', p.trabajo, 'frase', p.frase,
    'disponibilidad', p.disponibilidad, 'invitar', p.invitar, 'busco', p.busco, 'vengo', p.vengo,
    'situacion', p.situacion, 'intereses', p.intereses, 'musica', p.musica,
    'ingreso_en', (select e.ingreso_en from public.entradas e where e.noche_id = p_noche and e.user_id = p.user_id),
    'fotos', privado.fotos_visibles(p.user_id, p_noche, p_match))
  from public.perfiles p where p.user_id = p_user;
$$;

create function privado.texto_consentimiento(p_tipo text) returns text
language sql immutable set search_path = '' as $$
  select case p_tipo
    when 'sensibles' then 'Acepto de forma expresa que Desvelo use mi género, a quién quiero ver y mi situación sentimental para ordenar y mostrar perfiles esta noche dentro del local. Son datos sensibles, son opcionales y puedo borrarlos cuando quiera desde mi perfil.'
    when 'espejo' then 'Acepto que el espejo me tome una foto de cuerpo entero y que se publique como mi primera foto en Desvelo, visible para quienes yo elija. Es opcional y no condiciona mi entrada. No se usa reconocimiento facial. Se borra al cierre del local, salvo que haya una denuncia abierta sobre mi perfil: en ese caso se guarda hasta 7 días para revisarla. Puedo quitarla cuando quiera.'
  end;
$$;

-- ───────────── Perfil ─────────────
create function public.texto_consentimiento(p_tipo text) returns text
language sql immutable security definer set search_path = '' as $$ select privado.texto_consentimiento(p_tipo) $$;

create function public.guardar_perfil(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); actual public.perfiles; nac date;
begin
  select * into actual from public.perfiles where user_id = u;
  nac := coalesce(actual.nacimiento, (p->>'nacimiento')::date); -- la fecha no se cambia después de creada
  if nac is null then raise exception 'Falta tu fecha de nacimiento.'; end if;
  if privado.edad(nac) < 18 then raise exception 'Desvelo es solo para mayores de 18 años.'; end if;
  if privado.edad(nac) > 110 then raise exception 'Revisa tu fecha de nacimiento.'; end if;
  if actual.user_id is null then
    insert into public.perfiles (user_id, nombre, nacimiento) values (u, trim(p->>'nombre'), nac);
  end if;
  update public.perfiles set
    nombre = coalesce(trim(p->>'nombre'), nombre),
    ciudad = case when p ? 'ciudad' then nullif(trim(p->>'ciudad'), '') else ciudad end,
    trabajo = case when p ? 'trabajo' then nullif(trim(p->>'trabajo'), '') else trabajo end,
    frase = case when p ? 'frase' then nullif(trim(p->>'frase'), '') else frase end,
    disponibilidad = coalesce(p->>'disponibilidad', disponibilidad),
    busco = case when p ? 'busco' then p->>'busco' else busco end,
    vengo = case when p ? 'vengo' then p->>'vengo' else vengo end,
    rango = coalesce(p->>'rango', rango),
    invitar = case when p ? 'invitar' then array(select jsonb_array_elements_text(p->'invitar')) else invitar end,
    intereses = case when p ? 'intereses' then array(select jsonb_array_elements_text(p->'intereses')) else intereses end,
    musica = case when p ? 'musica' then array(select jsonb_array_elements_text(p->'musica')) else musica end,
    invisible = coalesce((p->>'invisible')::boolean, invisible)
  where user_id = u;
end $$;

create function public.guardar_sensibles(p_situacion text, p_genero text, p_mostrar text, p_acepto boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not exists (select 1 from public.consentimientos where user_id = u and tipo = 'sensibles' and revocado_en is null) then
    if p_acepto is not true then raise exception 'Necesitamos tu consentimiento expreso para guardar estos datos.'; end if;
    insert into public.consentimientos (user_id, tipo, texto) values (u, 'sensibles', privado.texto_consentimiento('sensibles'));
  end if;
  update public.perfiles set situacion = p_situacion, genero = p_genero, mostrar = p_mostrar where user_id = u;
  if not found then raise exception 'Primero crea tu perfil.'; end if;
end $$;

create function public.borrar_sensibles() returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  update public.perfiles set situacion = null, genero = null, mostrar = null where user_id = u;
  update public.consentimientos set revocado_en = now() where user_id = u and tipo = 'sensibles' and revocado_en is null;
end $$;

create function public.agregar_foto(p_ruta text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); v uuid;
begin
  if p_ruta not like 'galeria/' || u::text || '/%' then raise exception 'Ruta de foto no válida.'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'fotos' and name = p_ruta) then
    raise exception 'La foto no terminó de subir. Intenta de nuevo.';
  end if;
  perform 1 from public.perfiles where user_id = u for update;
  if (select count(*) from public.fotos where user_id = u and tipo = 'galeria' and retirada_en is null and estado <> 'rechazada') >= 4 then
    raise exception 'Puedes tener hasta 4 fotos de galería.';
  end if;
  insert into public.fotos (user_id, tipo, ruta) values (u, 'galeria', p_ruta) returning id into v;
  return v;
end $$;

create function public.quitar_foto(p_foto uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); f public.fotos;
begin
  update public.fotos set retirada_en = now() where id = p_foto and user_id = u and retirada_en is null returning * into f;
  if f.id is null then raise exception 'No encontramos esa foto.'; end if;
  if f.tipo = 'espejo' then -- quitar la foto revoca el consentimiento; los likes no se descuentan
    update public.consentimientos set revocado_en = now() where user_id = u and tipo = 'espejo' and revocado_en is null;
  end if;
end $$;

create function public.visibilidad_espejo(p_visibilidad text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.fotos set visibilidad = p_visibilidad
  where user_id = privado.yo() and tipo = 'espejo' and retirada_en is null;
end $$;

create function public.eliminar_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if exists (select 1 from public.equipo where user_id = u and activo) then
    raise exception 'Esta cuenta es del equipo de un local. Pide a administración que la elimine.';
  end if;
  update public.fotos set retirada_en = coalesce(retirada_en, now()) where user_id = u;
  delete from auth.users where id = u; -- borra perfil, likes, matches y mensajes; las ventas quedan anónimas
end $$;

-- ───────────── Entradas ─────────────
create function public.noches_disponibles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', n.id, 'nombre', n.nombre, 'local', l.nombre, 'direccion', l.direccion,
      'abre', n.abre, 'cierra', n.cierra,
      'precio', case when inv.id is not null then 0 else n.precio_entrada end,
      'en_lista', inv.id is not null) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  where n.cerrada_en is null and n.cierra > now()
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago');
$$;

create function public.obtener_entrada(p_noche uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; e public.entradas; lista boolean; precio int; pago uuid;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now();
  if n.id is null then raise exception 'Esa noche ya no está disponible.'; end if;
  lista := exists (select 1 from public.invitados i join auth.users au on au.phone = i.telefono where i.noche_id = n.id and au.id = u);
  precio := case when lista then 0 else n.precio_entrada end;
  insert into public.entradas (noche_id, user_id, tipo, estado)
    values (n.id, u, case when lista then 'Lista' else 'General' end, case when precio = 0 then 'vigente' else 'pendiente_pago' end)
    on conflict (noche_id, user_id) do nothing;
  select * into e from public.entradas where noche_id = n.id and user_id = u for update;
  if e.estado <> 'pendiente_pago' then return jsonb_build_object('entrada_id', e.id); end if;
  if precio = 0 then -- lo agregaron a la lista después de intentar pagar
    update public.entradas set estado = 'vigente', tipo = 'Lista' where id = e.id;
    return jsonb_build_object('entrada_id', e.id);
  end if;
  select id into pago from public.pagos where entrada_id = e.id and estado = 'pendiente';
  if pago is null then
    insert into public.pagos (local_id, user_id, entrada_id, monto) values (n.local_id, u, e.id, precio) returning id into pago;
  end if;
  return jsonb_build_object('entrada_id', e.id, 'pago_id', pago, 'monto', precio);
end $$;

-- QR de entrada: firmado y con una ventana de 30 segundos.
create function public.qr_entrada(p_entrada uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e public.entradas; v bigint := floor(extract(epoch from now()) / 30); t text;
begin
  select * into e from public.entradas where id = p_entrada and user_id = privado.yo() and estado <> 'pendiente_pago';
  if e.id is null then raise exception 'No encontramos esa entrada.'; end if;
  t := 'DE1.' || e.id || '.' || v;
  return jsonb_build_object('qr', t || '.' || privado.firmar(t), 'segundos', 30 - (floor(extract(epoch from now()))::bigint % 30));
end $$;

-- Estado completo de la noche para la app.
create function public.mi_noche() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := privado.yo(); e public.entradas; n public.noches; l public.locales; r public.reglas_likes; adentro boolean;
begin
  select ent.* into e from public.entradas ent join public.noches no on no.id = ent.noche_id
    where ent.user_id = u and ent.estado <> 'pendiente_pago' and no.cerrada_en is null and no.cierra > now()
    order by (ent.estado = 'usada') desc, no.abre limit 1;
  if e.id is null then return null; end if;
  select * into n from public.noches where id = e.noche_id;
  select * into l from public.locales where id = n.local_id;
  select * into r from public.reglas_likes where local_id = l.id;
  adentro := e.estado = 'usada' and privado.vigente(n);
  return jsonb_build_object(
    'entrada_id', e.id, 'tipo', e.tipo, 'adentro', adentro, 'ingreso_en', e.ingreso_en,
    'noche_id', n.id, 'noche', n.nombre, 'abre', n.abre, 'cierra', n.cierra,
    'local_id', l.id, 'local', l.nombre, 'contacto', l.contacto,
    'suspendido', privado.suspendido(l.id, u), 'alcohol_bloqueado', e.alcohol_bloqueado,
    'likes', case when adentro then privado.saldo(n.id, u) else 0 end,
    'extra_ganados', (select coalesce(sum(cantidad), 0) from public.likes_movimientos where noche_id = n.id and user_id = u and tipo = 'pedido'),
    'reglas', jsonb_build_object('ingreso', r.ingreso, 'espejo', r.espejo, 'pedido', r.pedido, 'tope', r.tope),
    'espejo', (select jsonb_build_object('id', f.id, 'ruta', f.ruta, 'visibilidad', f.visibilidad)
      from public.fotos f where f.user_id = u and f.noche_id = n.id and f.tipo = 'espejo' and f.retirada_en is null),
    'espejo_likes_dados', exists (select 1 from public.likes_movimientos where noche_id = n.id and user_id = u and tipo = 'espejo'),
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'nombre', z.nombre) order by z.nombre), '[]')
      from public.zonas z where z.local_id = l.id and z.activa));
end $$;

-- ───────────── Explorar, likes y match ─────────────
create function public.explorar(p_limite int default 20) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); u uuid := auth.uid(); yo public.perfiles;
begin
  select * into yo from public.perfiles where user_id = u;
  return (select coalesce(jsonb_agg(privado.tarjeta(c.user_id, e.noche_id, false) order by c.orden, c.user_id), '[]') from (
    select x.user_id, row_number() over (order by
        (p.disponibilidad = 'No disponible por ahora'),
        ((p.busco is not distinct from yo.busco)::int
          + cardinality(array(select unnest(p.musica) intersect select unnest(yo.musica)))
          + cardinality(array(select unnest(p.intereses) intersect select unnest(yo.intereses)))) desc,
        x.ingreso_en desc) as orden
    from public.entradas x join public.perfiles p on p.user_id = x.user_id
    where x.noche_id = e.noche_id and x.estado = 'usada' and privado.visible(e.noche_id, u, x.user_id)
      and not exists (select 1 from public.likes k where k.noche_id = e.noche_id and k.de = u and k.a = x.user_id)
      and not exists (select 1 from public.pases k where k.noche_id = e.noche_id and k.de = u and k.a = x.user_id)
    order by orden limit least(greatest(p_limite, 1), 50)) c);
end $$;

create function public.pasar(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro();
begin
  insert into public.pases values (e.noche_id, auth.uid(), p_user) on conflict do nothing;
end $$;

create function public.reiniciar_pases() returns void
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro();
begin
  delete from public.pases where noche_id = e.noche_id and de = auth.uid();
end $$;

create function public.dar_like(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); u uuid := auth.uid(); m uuid;
begin
  -- Bloquea ambas entradas en orden fijo: evita gastar de más y que dos likes cruzados pierdan el match.
  perform 1 from public.entradas where noche_id = e.noche_id and user_id in (u, p_user) order by id for update;
  if (select invisible from public.perfiles where user_id = u) then raise exception 'Estás invisible. Vuelve a mostrarte para dar likes.'; end if;
  if not privado.visible(e.noche_id, u, p_user) then raise exception 'Esa persona ya no está disponible.'; end if;
  if exists (select 1 from public.likes where noche_id = e.noche_id and de = u and a = p_user) then
    raise exception 'Ya le diste like.';
  end if;
  if privado.saldo(e.noche_id, u) < 1 then raise exception 'Te quedaste sin likes. Retira un pedido en la barra para sumar.'; end if;
  insert into public.likes (noche_id, de, a) values (e.noche_id, u, p_user);
  insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad, ref) values (e.noche_id, u, 'gasto', -1, p_user);
  if exists (select 1 from public.likes where noche_id = e.noche_id and de = p_user and a = u) then
    insert into public.matches (noche_id, a, b) values (e.noche_id, least(u, p_user), greatest(u, p_user)) returning id into m;
  end if;
  return jsonb_build_object('likes', privado.saldo(e.noche_id, u), 'match_id', m);
end $$;

create function public.mis_matches() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'creado', m.creado, 'noche_id', m.noche_id,
      'noche_vigente', privado.vigente(n), 'chat_hasta', privado.chat_hasta(n),
      'mi_zona', (select nombre from public.zonas where id = case when m.a = yo.id then m.zona_a else m.zona_b end),
      'su_zona', (select nombre from public.zonas where id = case when m.a = yo.id then m.zona_b else m.zona_a end),
      'persona', privado.tarjeta(case when m.a = yo.id then m.b else m.a end, m.noche_id, true),
      'ultimo', (select jsonb_build_object('texto', x.texto, 'mio', x.de = yo.id, 'creado', x.creado)
        from public.mensajes x where x.match_id = m.id order by x.id desc limit 1)) order by m.creado desc), '[]')
  from (select privado.yo() as id) yo
  join public.matches m on yo.id in (m.a, m.b)
  join public.noches n on n.id = m.noche_id
  where privado.match_vivo(m.id, yo.id);
$$;

create function public.enviar_mensaje(p_match uuid, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not privado.match_vivo(p_match, u) then raise exception 'Este chat ya no está disponible.'; end if;
  if length(trim(coalesce(p_texto, ''))) not between 1 and 500 then raise exception 'El mensaje debe tener entre 1 y 500 letras.'; end if;
  if (select count(*) from public.mensajes where match_id = p_match and de = u and creado > now() - interval '1 minute') >= 20 then
    raise exception 'Vas muy rápido. Espera un momento.';
  end if;
  insert into public.mensajes (match_id, de, texto) values (p_match, u, trim(p_texto));
end $$;

create function public.elegir_zona(p_match uuid, p_zona uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not privado.match_vivo(p_match, u) then raise exception 'Este match ya no está disponible.'; end if;
  if p_zona is not null and not exists (select 1 from public.zonas z join public.noches n on n.local_id = z.local_id
      join public.matches m on m.noche_id = n.id where m.id = p_match and z.id = p_zona) then
    raise exception 'Zona no válida.';
  end if;
  update public.matches set zona_a = case when a = u then p_zona else zona_a end,
                            zona_b = case when b = u then p_zona else zona_b end where id = p_match;
end $$;

-- ───────────── Seguridad ─────────────
create function public.bloquear(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.bloqueos (de, a) values (privado.yo(), p_user) on conflict do nothing;
end $$;

create function public.mis_bloqueos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('user_id', b.a, 'nombre', p.nombre) order by b.creado desc), '[]')
  from public.bloqueos b join public.perfiles p on p.user_id = b.a where b.de = privado.yo();
$$;

create function public.desbloquear(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.bloqueos where de = privado.yo() and a = p_user;
$$;

create function public.denunciar(p_user uuid, p_motivo text, p_detalle text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; msj jsonb;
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
  insert into public.denuncias (local_id, noche_id, de, sobre, motivo, detalle, mensajes)
    values (n.local_id, n.id, u, p_user, p_motivo, nullif(trim(p_detalle), ''), msj);
  insert into public.bloqueos (de, a) values (u, p_user) on conflict do nothing;
end $$;

create function public.pedir_ayuda(p_zona uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); l uuid; v uuid; z text;
begin
  select local_id into l from public.noches where id = e.noche_id;
  select nombre into z from public.zonas where id = p_zona and local_id = l;
  select id into v from public.ayudas where user_id = auth.uid() and noche_id = e.noche_id and estado = 'abierta';
  if v is not null then
    update public.ayudas set zona = coalesce(z, zona) where id = v;
  else
    insert into public.ayudas (local_id, noche_id, user_id, zona) values (l, e.noche_id, auth.uid(), z) returning id into v;
  end if;
  return v;
end $$;

-- ───────────── Carta, pedidos y pago ─────────────
create function privado.promo_aplica(pr public.promociones, pd public.productos) returns boolean
language sql immutable set search_path = '' as $$
  select pr.local_id = pd.local_id and (pr.producto_id is null or pr.producto_id = pd.id)
     and (pr.categoria is null or pr.categoria = pd.categoria);
$$;

create function privado.descuento(pd public.productos) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(max(pr.descuento_pct), 0) from public.promociones pr
  where pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta and pr.descuento_pct > 0 and privado.promo_aplica(pr, pd);
$$;

create function privado.precio_final(pd public.productos) returns int
language sql stable security definer set search_path = '' as $$
  select round(pd.precio * (100 - privado.descuento(pd)) / 100.0)::int;
$$;

-- Cuántas unidades se pueden preparar con el stock que no está comprometido en pedidos abiertos.
create function privado.unidades(p_producto uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(min(floor(greatest(i.stock - coalesce((
      select sum(it.cantidad * r2.cantidad) from public.pedido_items it
      join public.pedidos pe on pe.id = it.pedido_id and pe.estado in ('invitacion','pagado','preparando','listo')
      join public.recetas r2 on r2.producto_id = it.producto_id and r2.insumo_id = i.id), 0), 0) / r.cantidad)), 999)::int
  from public.recetas r join public.insumos i on i.id = r.insumo_id where r.producto_id = p_producto;
$$;

create function public.carta(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'productos', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'nombre', p.nombre, 'descripcion', p.descripcion, 'categoria', p.categoria, 'con_alcohol', p.con_alcohol,
        'precio_lista', p.precio, 'precio', privado.precio_final(p),
        'disponible', not p.pausado and privado.unidades(p.id) > 0) order by p.categoria = 'Comida', p.categoria = 'Sin alcohol', p.categoria desc, p.nombre), '[]')
      from public.productos p where p.local_id = p_local and p.activo),
    'promociones', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', pr.id, 'tipo', pr.tipo, 'titulo', pr.titulo, 'descripcion', pr.descripcion, 'marca', pr.marca,
        'hasta', pr.hasta, 'descuento_pct', pr.descuento_pct, 'likes_bono', pr.likes_bono, 'promueve_alcohol', pr.promueve_alcohol) order by pr.hasta), '[]')
      from public.promociones pr where pr.local_id = p_local and pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta))
  where privado.yo() is not null;
$$;

create function privado.confirmar_pago(p_pago uuid, p_proveedor text, p_referencia text) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.pagos; pe public.pedidos; n public.noches;
begin
  select * into g from public.pagos where id = p_pago for update;
  if g.id is null then raise exception 'Pago no encontrado.'; end if;
  if g.estado <> 'pendiente' then return; end if; -- la pasarela puede avisar dos veces
  update public.pagos set estado = 'pagado', proveedor = p_proveedor, referencia = p_referencia where id = g.id;
  if g.entrada_id is not null then
    update public.entradas set estado = 'vigente' where id = g.entrada_id and estado = 'pendiente_pago';
  elsif g.pedido_id is not null then
    select * into pe from public.pedidos where id = g.pedido_id for update;
    select * into n from public.noches where id = pe.noche_id;
    if pe.estado = 'pendiente_pago' and privado.vigente(n) then
      update public.pedidos set estado = case when es_invitacion then 'invitacion' else 'pagado' end, pagado_en = now() where id = pe.id;
    else -- pagó cuando el pedido ya no se puede atender
      update public.pagos set estado = 'por_reembolsar' where id = g.id;
    end if;
  end if;
end $$;

-- Punto de entrada del webhook de la pasarela (Webpay, Mercado Pago). Solo service_role.
create function public.confirmar_pago(p_pago uuid, p_proveedor text, p_referencia text) returns void
language sql security definer set search_path = '' as $$ select privado.confirmar_pago(p_pago, p_proveedor, p_referencia) $$;

create function public.pagar_simulado(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select valor from privado.config where clave = 'pagos_simulados') is distinct from 'si' then
    raise exception 'El pago aún no está habilitado en este local.';
  end if;
  if not exists (select 1 from public.pagos where id = p_pago and user_id = privado.yo()) then raise exception 'Pago no encontrado.'; end if;
  perform privado.confirmar_pago(p_pago, 'simulado', 'demo-' || p_pago);
end $$;

-- p_items: [{"producto_id": "...", "cantidad": 2}]
create function public.crear_pedido(p_items jsonb, p_match uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); u uuid := auth.uid(); n public.noches; est uuid;
  pd public.productos; it record; v_total int := 0; unidades int := 0; bono int := 0; ped uuid; cod int; pago uuid; otro uuid; op public.perfiles;
begin
  select * into n from public.noches where id = e.noche_id;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Agrega algo para pagar.'; end if;
  if p_match is not null then
    if not privado.match_vivo(p_match, u) then raise exception 'Este match ya no está disponible.'; end if;
    select case when a = u then b else a end into otro from public.matches where id = p_match and noche_id = e.noche_id;
    if otro is null or (privado.adentro(otro)).noche_id is distinct from e.noche_id then raise exception 'Esa persona ya no está en el local.'; end if;
    select * into op from public.perfiles where user_id = otro;
    if op.disponibilidad = 'No disponible por ahora' or 'Hoy no, gracias' = any(op.invitar) then
      raise exception '% no está recibiendo invitaciones por ahora.', op.nombre;
    end if;
  end if;
  select s.id into est from public.estaciones s where s.local_id = n.local_id and s.activa
    order by (select count(*) from public.pedidos q where q.estacion_id = s.id and q.noche_id = n.id and q.estado in ('pagado','preparando')), s.nombre limit 1;
  if est is null then raise exception 'La barra no está recibiendo pedidos ahora.'; end if;

  update public.noches set ultimo_codigo = ultimo_codigo + 1 where id = n.id returning ultimo_codigo into cod;
  insert into public.pedidos (codigo, local_id, noche_id, estacion_id, comprador, retira, match_id, es_invitacion, estado, total)
    values (cod, n.local_id, n.id, est, u, coalesce(otro, u), p_match, p_match is not null, 'pendiente_pago', 0) returning id into ped;

  for it in select (x->>'producto_id')::uuid as producto_id, sum((x->>'cantidad')::int)::int as cantidad
            from jsonb_array_elements(p_items) x group by 1 loop
    if it.cantidad is null or it.cantidad not between 1 and 10 then raise exception 'Puedes pedir entre 1 y 10 de cada producto.'; end if;
    select * into pd from public.productos where id = it.producto_id and local_id = n.local_id and activo;
    if pd.id is null then raise exception 'Uno de los productos ya no está en la carta.'; end if;
    if pd.pausado or privado.unidades(pd.id) < it.cantidad then raise exception 'No queda suficiente % por ahora.', pd.nombre; end if;
    if pd.con_alcohol and e.alcohol_bloqueado then raise exception 'La barra pausó la venta de alcohol para ti esta noche. Puedes pedir agua o algo sin alcohol.'; end if;
    if otro is not null and cardinality(op.invitar) > 0 and not ('Un trago' = any(op.invitar) or (not pd.con_alcohol and 'Algo sin alcohol' = any(op.invitar))) then
      raise exception '% prefiere otro tipo de invitación.', op.nombre;
    end if;
    insert into public.pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio)
      values (ped, pd.id, pd.nombre, pd.con_alcohol, it.cantidad, pd.precio, privado.precio_final(pd));
    v_total := v_total + it.cantidad * privado.precio_final(pd);
    unidades := unidades + it.cantidad;
    -- Un solo bono por pedido, el mejor. Nunca por un producto con alcohol.
    if not pd.con_alcohol then
      bono := greatest(bono, coalesce((select max(pr.likes_bono) from public.promociones pr
        where pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta and privado.promo_aplica(pr, pd)), 0));
    end if;
  end loop;
  -- Todas las recetas juntas pueden pedir más de un insumo que cada producto por separado.
  if exists (select 1 from (select r.insumo_id, sum(i.cantidad * r.cantidad) as pide from public.pedido_items i
        join public.recetas r on r.producto_id = i.producto_id where i.pedido_id = ped group by 1) q
      join public.insumos s on s.id = q.insumo_id
      where s.stock - coalesce((select sum(i2.cantidad * r2.cantidad) from public.pedido_items i2
        join public.pedidos p2 on p2.id = i2.pedido_id and p2.estado in ('invitacion','pagado','preparando','listo')
        join public.recetas r2 on r2.producto_id = i2.producto_id and r2.insumo_id = s.id), 0) < q.pide) then
    raise exception 'No queda stock para todo el pedido. Prueba con menos unidades.';
  end if;
  if p_match is not null and unidades <> 1 then raise exception 'Una invitación es de un solo producto.'; end if;

  update public.pedidos p set total = v_total, likes_bono = bono where p.id = ped;
  insert into public.pagos (local_id, user_id, pedido_id, monto) values (n.local_id, u, ped, v_total) returning id into pago;
  if v_total = 0 then perform privado.confirmar_pago(pago, 'sin_costo', null); end if;
  return jsonb_build_object('pedido_id', ped, 'pago_id', pago, 'monto', v_total);
end $$;

create function public.responder_invitacion(p_pedido uuid, p_acepta boolean, p_producto uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); pe public.pedidos; pd public.productos; it public.pedido_items;
begin
  select * into pe from public.pedidos where id = p_pedido and retira = auth.uid() and es_invitacion and estado = 'invitacion' for update;
  if pe.id is null then raise exception 'Esa invitación ya no está disponible.'; end if;
  if not p_acepta then
    update public.pedidos set estado = 'anulado', motivo = 'Invitación no aceptada' where id = pe.id;
    update public.pagos set estado = 'por_reembolsar' where pedido_id = pe.id and estado = 'pagado';
    return;
  end if;
  select * into it from public.pedido_items where pedido_id = pe.id;
  if p_producto is not null and p_producto is distinct from it.producto_id then
    select * into pd from public.productos where id = p_producto and local_id = pe.local_id and activo and not pausado;
    if pd.id is null or privado.unidades(pd.id) < 1 then raise exception 'Ese producto no está disponible.'; end if;
    if privado.precio_final(pd) > pe.total then raise exception 'Elige algo de hasta el valor de la invitación.'; end if;
    update public.pedido_items set producto_id = pd.id, nombre = pd.nombre, con_alcohol = pd.con_alcohol, precio_lista = pd.precio, precio = pe.total where id = it.id
      returning * into it;
    update public.pedidos set likes_bono = 0 where id = pe.id;
  end if;
  if it.con_alcohol and e.alcohol_bloqueado then raise exception 'La barra pausó la venta de alcohol para ti esta noche. Elige algo sin alcohol.'; end if;
  update public.pedidos set estado = 'pagado' where id = pe.id;
end $$;

create function public.mis_pedidos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'codigo', p.codigo, 'estado', p.estado, 'total', p.total, 'es_invitacion', p.es_invitacion,
      'soy_quien_retira', p.retira = yo.id, 'comprador', c.nombre, 'invitado', r.nombre,
      'estacion', s.nombre, 'likes_dados', case when p.retira = yo.id then p.likes_dados end, 'motivo', p.motivo,
      'reembolso', case when p.comprador = yo.id then (select g.estado from public.pagos g where g.pedido_id = p.id and g.estado in ('por_reembolsar','reembolsado') limit 1) end,
      'creado', p.creado,
      'items', (select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio)) from public.pedido_items i where i.pedido_id = p.id)
    ) order by p.creado desc), '[]')
  from (select privado.yo() as id) yo
  join public.pedidos p on yo.id in (p.comprador, p.retira)
  left join public.perfiles c on c.user_id = p.comprador
  left join public.perfiles r on r.user_id = p.retira
  left join public.estaciones s on s.id = p.estacion_id
  where p.estado <> 'pendiente_pago' and p.creado > now() - interval '36 hours';
$$;

-- QR de retiro: firmado, solo cuando está listo, y sirve una sola vez (el pedido cambia de estado al leerlo).
create function public.qr_retiro(p_pedido uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare p public.pedidos; t text;
begin
  select * into p from public.pedidos where id = p_pedido and retira = privado.yo() and estado = 'listo';
  if p.id is null then raise exception 'El código aparece cuando el pedido está listo.'; end if;
  t := 'DP1.' || p.id || '.' || p.retiro_nonce;
  return t || '.' || privado.firmar(t);
end $$;
