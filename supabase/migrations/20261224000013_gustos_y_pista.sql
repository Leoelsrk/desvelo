-- Desvelo · más géneros de música y aviso de pista sin grabar.

alter table public.perfiles drop constraint perfiles_musica_check, add constraint perfiles_musica_check
  check (musica <@ array['Reggaetón','Reggaetón antiguo','Urbano chileno','Corridos','Cumbia','Salsa y bachata','Pop','Rock','Electrónica','Techno','House']);

-- El local decide si pide no grabar ni sacar fotos en la pista. La app lo avisa antes de comprar y al entrar.
alter table public.locales add column pista_sin_grabar boolean not null default false;
grant update (pista_sin_grabar) on public.locales to authenticated;

create or replace function public.mi_noche() returns jsonb
language sql stable security definer set search_path = '' as $$
  select b || jsonb_build_object('imagen', n.imagen, 'descripcion', n.descripcion, 'sin_grabar', coalesce(l.pista_sin_grabar, false))
  from (select privado.mi_noche_base() as b) x left join public.noches n on n.id = (b->>'noche_id')::uuid left join public.locales l on l.id = n.local_id;
$$;
do $$ declare d text := pg_get_functiondef('public.noches_disponibles()'::regprocedure); de text := '''instagram'', l.instagram,'; begin
  if position(de in d) = 0 then raise exception 'No se pudo ajustar noches_disponibles'; end if;
  execute replace(d, de, de || ' ''sin_grabar'', l.pista_sin_grabar,');
end $$;
