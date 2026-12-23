-- Desvelo · tablero de jefatura: la noche de punta a punta en una sola consulta.
create function public.tablero(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  perform privado.exigir_rol(p_local, 'admin');
  select * into n from public.noches where local_id = p_local and abre <= now() order by abre desc limit 1;
  if n.id is null then return null; end if;
  return public.resumen_noche(n.id) || jsonb_build_object(
    'cierra', n.cierra, 'cerrada_en', n.cerrada_en,
    -- Tramos de media hora desde que abre hasta que cierra. Los que aún no llegan van sin valor.
    'tramos', (select jsonb_agg(jsonb_build_object('desde', t,
        'ingresos', case when t <= now() then (select count(*) from public.entradas e where e.noche_id = n.id and e.estado = 'usada' and e.ingreso_en >= t and e.ingreso_en < t + interval '30 minutes')
          + (select coalesce(sum(c.delta), 0) from public.conteo_puerta c where c.noche_id = n.id and c.creado >= t and c.creado < t + interval '30 minutes') end,
        'barra', case when t <= now() then (select coalesce(sum(g.monto), 0) from public.pagos g join public.pedidos p on p.id = g.pedido_id
          where p.noche_id = n.id and g.estado = 'pagado' and p.pagado_en >= t and p.pagado_en < t + interval '30 minutes') end) order by t)
      from generate_series(n.abre, n.cierra - interval '1 second', interval '30 minutes') t),
    'cola', (select jsonb_build_object('nuevos', count(*) filter (where estado = 'pagado'), 'preparando', count(*) filter (where estado = 'preparando'), 'listos', count(*) filter (where estado = 'listo'),
        'mas_antiguo', min(pagado_en) filter (where estado in ('pagado', 'preparando'))) from public.pedidos where noche_id = n.id and estado in ('pagado','preparando','listo')),
    'bajo_minimo', (select coalesce(jsonb_agg(i.nombre order by i.nombre), '[]') from public.insumos i where i.local_id = p_local and i.stock < i.minimo),
    'ayuda', (select jsonb_build_object('nombre', f.nombre, 'zona', a.zona, 'creado', a.creado) from public.ayudas a left join public.perfiles f on f.user_id = a.user_id
      where a.local_id = p_local and a.estado = 'abierta' order by a.creado limit 1));
end $$;
revoke execute on function public.tablero(uuid) from public, anon;
grant execute on function public.tablero(uuid) to authenticated;
