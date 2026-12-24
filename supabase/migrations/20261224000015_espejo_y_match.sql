-- Desvelo · la foto del espejo activa el match. Cada local puede apagar la exigencia.

alter table public.locales add column match_con_espejo boolean not null default true;
grant update (match_con_espejo) on public.locales to authenticated;

-- ¿Le falta la foto de esta noche para usar el match? Quitarla lo pausa; tomarse otra lo reactiva. Los chats ya abiertos siguen.
create function privado.falta_espejo(p_noche uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select l.match_con_espejo and not exists (
    select 1 from public.fotos f where f.user_id = p_user and f.noche_id = p_noche and f.tipo = 'espejo' and f.retirada_en is null)
  from public.noches n join public.locales l on l.id = n.local_id where n.id = p_noche;
$$;
revoke execute on function privado.falta_espejo(uuid, uuid) from public, anon, authenticated;

-- Se ven entre sí solo quienes tienen el match activo. De aquí dependen Explorar, los likes y el acceso a las fotos.
create or replace function privado.visible(p_noche uuid, p_mira uuid, p_otro uuid) returns boolean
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
      and not privado.falta_espejo(p_noche, p_mira) and not privado.falta_espejo(p_noche, p_otro)
      and not privado.suspendido(n.local_id, p_otro) and not privado.suspendido(n.local_id, p_mira)
      and not privado.hay_bloqueo(p_mira, p_otro)
      and privado.quiere_ver(m.mostrar, m.rango, o.genero, privado.edad(o.nacimiento))
      and privado.quiere_ver(o.mostrar, o.rango, m.genero, privado.edad(m.nacimiento)));
$$;

create or replace function public.mi_noche() returns jsonb
language sql stable security definer set search_path = '' as $$
  select b || jsonb_build_object('imagen', n.imagen, 'descripcion', n.descripcion, 'sin_grabar', coalesce(l.pista_sin_grabar, false),
    'instagram', l.instagram, 'match_con_espejo', coalesce(l.match_con_espejo, true), 'match_activo', not coalesce(privado.falta_espejo(n.id, auth.uid()), true))
  from (select privado.mi_noche_base() as b) x left join public.noches n on n.id = (b->>'noche_id')::uuid left join public.locales l on l.id = n.local_id;
$$;

do $$ declare f regprocedure; d text; de text; a text; begin
  for f, de, a in values
    ('public.dar_like(uuid)'::regprocedure, '  if not privado.visible(', '  if privado.falta_espejo(e.noche_id, u) then raise exception ''Activa el match con tu foto del espejo mágico.''; end if;' || chr(10) || '  if not privado.visible('),
    ('privado.texto_consentimiento(text)'::regprocedure, 'Es opcional y no condiciona mi entrada.', 'Es opcional: sin ella entro igual y uso la barra y las mesas, pero no el match, si el local lo pide así.')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
    execute replace(d, de, a);
  end loop;
end $$;
