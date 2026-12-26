-- Desvelo · los datos con que se calculó lo que necesita un evento. El cálculo vive en apps/portal/lib/dimension.ts.
alter table public.planes add column medidas jsonb not null default '{}' check (jsonb_typeof(medidas) = 'object' and length(medidas::text) < 2000);
grant update (medidas) on public.planes to authenticated;

do $$ declare d text; o text; par text[]; begin
  d := pg_get_functiondef('public.crear_plan(uuid,text,jsonb,jsonb,jsonb)'::regprocedure);
  foreach par slice 1 in array array[['precio, gasto, mesas, auspicio)', 'precio, gasto, mesas, auspicio, medidas)'], ['coalesce(x.auspicio, 0) from', 'coalesce(x.auspicio, 0), coalesce(x.medidas, ''{}'') from'], ['mesas int, auspicio int)', 'mesas int, auspicio int, medidas jsonb)']] loop
    o := d; d := replace(d, par[1], par[2]); if d = o then raise exception 'No se pudo ajustar crear_plan: %', par[1]; end if;
  end loop; execute d;
end $$;

-- Deshacer un plan recién creado. Si ya hay trabajo hecho en él, se queda.
create function public.quitar_plan(p_noche uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.planes;
begin
  select * into p from public.planes where noche_id = p_noche for update;
  perform privado.exigir_rol(p.local_id, 'admin', 'planificar');
  if p.creado < now() - interval '1 day' or exists (select 1 from public.plan_tarjetas where noche_id = p_noche and (estado > 0 or a_cargo <> '')) or exists (select 1 from public.plan_horas where noche_id = p_noche and hecho) then raise exception 'Este plan ya tiene trabajo hecho. Cambia lo que quieras desde el planificador.'; end if;
  delete from public.planes where noche_id = p_noche;
end $$;
revoke execute on function public.quitar_plan(uuid) from public, anon;
grant execute on function public.quitar_plan(uuid) to authenticated;
