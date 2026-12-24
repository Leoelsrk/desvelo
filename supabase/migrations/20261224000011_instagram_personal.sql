-- Desvelo · Instagram personal, opcional. No se muestra en el perfil: cada quien decide con cuál match lo comparte, y puede retirarlo.
-- Tiene sentido porque el chat vence: compartirlo es la forma de seguir hablando después de la noche. El local no lo ve.
alter table public.perfiles add column instagram text check (instagram ~ '^[a-z0-9._]{1,30}$');
create table public.instagram_compartido (
  match_id uuid not null references public.matches on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  creado timestamptz not null default now(),
  primary key (match_id, user_id)
);
create index on public.instagram_compartido (user_id);
alter table public.instagram_compartido enable row level security; -- solo se toca con las funciones de abajo
revoke all on public.instagram_compartido from anon, authenticated;
grant all on public.instagram_compartido to service_role;

create function public.guardar_instagram(p_usuario text) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); i text := nullif(regexp_replace(lower(trim(coalesce(p_usuario, ''))), '^(https?://)?(www\.)?(instagram\.com/)?@?|[/?].*$', '', 'g'), '');
begin
  if i is not null and i !~ '^[a-z0-9._]{1,30}$' then raise exception 'Revisa tu usuario de Instagram, por ejemplo @tunombre.'; end if;
  -- Otra cuenta es otro dato: lo compartido antes no la revela.
  delete from public.instagram_compartido s using public.perfiles p where s.user_id = u and p.user_id = u and p.instagram is distinct from i;
  update public.perfiles set instagram = i where user_id = u;
end $$;
create function public.compartir_instagram(p_match uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not p_si then delete from public.instagram_compartido where match_id = p_match and user_id = u; return; end if;
  if not privado.match_vivo(p_match, u) then raise exception 'Este match ya no está disponible.'; end if;
  if not exists (select 1 from public.perfiles where user_id = u and instagram is not null) then raise exception 'Primero agrega tu Instagram.'; end if;
  insert into public.instagram_compartido (match_id, user_id) values (p_match, u) on conflict do nothing;
end $$;
alter function public.mis_matches() rename to mis_matches_base;
alter function public.mis_matches_base() set schema privado;
create function public.mis_matches() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(m || jsonb_build_object(
      'mi_instagram', exists (select 1 from public.instagram_compartido s where s.match_id = (m->>'id')::uuid and s.user_id = privado.yo()),
      'su_instagram', (select p.instagram from public.instagram_compartido s join public.perfiles p on p.user_id = s.user_id where s.match_id = (m->>'id')::uuid and s.user_id = (m->'persona'->>'user_id')::uuid)) order by n), '[]')
  from jsonb_array_elements(privado.mis_matches_base()) with ordinality x(m, n);
$$;
revoke execute on function privado.mis_matches_base(), public.mis_matches(), public.guardar_instagram(text), public.compartir_instagram(uuid, boolean) from public, anon, authenticated;
grant execute on function public.mis_matches(), public.guardar_instagram(text), public.compartir_instagram(uuid, boolean) to authenticated;
