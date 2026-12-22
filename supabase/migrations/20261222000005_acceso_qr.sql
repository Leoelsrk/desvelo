-- Desvelo · acceso web por QR. Cada local tiene un código público y corto para su afiche: <app>/l/<código>.
-- El código solo muestra las noches publicadas. No da entrada ni modo noche: eso sigue siendo de la puerta.
create function privado.codigo_local() returns text
language plpgsql volatile set search_path = '' as $$
declare letras constant text := 'abcdefghjkmnpqrstuvwxyz23456789'; -- sin caracteres que se confundan (i, l, o, 0, 1)
  b bytea; r text;
begin
  loop
    b := extensions.gen_random_bytes(7);
    select string_agg(substr(letras, 1 + get_byte(b, i) % length(letras), 1), '') into r from generate_series(0, 6) i;
    exit when not exists (select 1 from public.locales where codigo = r);
  end loop;
  return r;
end $$;
revoke execute on function privado.codigo_local() from public, anon, authenticated;
grant execute on function privado.codigo_local() to service_role;

alter table public.locales add column codigo text unique check (codigo ~ '^[a-z0-9]{5,20}$');
update public.locales set codigo = privado.codigo_local();
alter table public.locales alter column codigo set default privado.codigo_local(), alter column codigo set not null;

-- Lo único que se puede consultar sin sesión.
create function public.local_por_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion,
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'precio', n.precio_entrada) order by n.abre), '[]')
      from (select * from public.noches where local_id = l.id and cerrada_en is null and cierra > now() order by abre limit 3) n))
  from public.locales l where l.codigo = lower(trim(p_codigo));
$$;
revoke execute on function public.local_por_codigo(text) from public;
grant execute on function public.local_por_codigo(text) to anon, authenticated;

-- Igual que antes, más el código del local para mostrar primero las noches del QR escaneado.
create or replace function public.noches_disponibles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', n.id, 'nombre', n.nombre, 'local', l.nombre, 'local_codigo', l.codigo, 'direccion', l.direccion,
      'abre', n.abre, 'cierra', n.cierra,
      'precio', case when inv.id is not null then 0 else n.precio_entrada end,
      'en_lista', inv.id is not null) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  where n.cerrada_en is null and n.cierra > now()
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago');
$$;
