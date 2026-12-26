-- Lo que faltaba en la app de quienes salen: retirar una solicitud y dar una seña para que seguridad te encuentre.
alter table public.ayudas add column sena text check (length(sena) <= 120);

/** Quien pidió acceso a un evento privado puede arrepentirse mientras el local no responde. */
create function public.retirar_acceso(p_noche uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.solicitudes where noche_id = p_noche and user_id = privado.yo() and estado = 'pendiente';
  if not found then raise exception 'Tu solicitud ya fue respondida. Actualiza la página para verla.'; end if;
end $$;

/** Cómo reconocer a quien pide ayuda, en sus palabras. Se borra cuando seguridad cierra el aviso. */
create function public.ayuda_sena(p_sena text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.ayudas set sena = nullif(left(trim(coalesce(p_sena, '')), 120), '') where user_id = privado.yo() and privado.ayuda_activa(estado);
  if not found then raise exception 'Tu aviso ya se cerró. Si necesitas ayuda, pide otra vez.'; end if;
end $$;
create function privado.borrar_sena() returns trigger language plpgsql set search_path = '' as $$ begin if not privado.ayuda_activa(new.estado) then new.sena := null; end if; return new; end $$;
create trigger ayudas_sena before update of estado on public.ayudas for each row execute function privado.borrar_sena();

do $$
declare f record; d text;
begin
  for f in select * from (values ('public.ayudas_local(uuid)', '''motivo'', a.motivo,', '''motivo'', a.motivo, ''sena'', a.sena,'), ('public.mi_ayuda()', '''motivo'', a.motivo,', '''motivo'', a.motivo, ''sena'', a.sena,')) x(fn, a, b) loop
    d := pg_get_functiondef(f.fn::regprocedure); if position(f.a in d) = 0 then raise exception 'No se pudo ajustar %', f.fn; end if; execute replace(d, f.a, f.b);
  end loop;
end $$;
revoke all on function public.retirar_acceso(uuid), public.ayuda_sena(text) from public, anon; revoke all on function privado.borrar_sena() from public, anon, authenticated;
grant execute on function public.retirar_acceso(uuid), public.ayuda_sena(text) to authenticated;
