-- El asistente al centro del portal: sabe cómo va la noche ahora y tiene a la vista los demás lugares de la persona. Todo sale de funciones que ya revisan permisos.
create function privado.ia_ahora(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t jsonb; otros jsonb;
begin
  if not privado.tiene_rol(p_local, 'admin') then return '{}'; end if;
  t := public.tablero(p_local);
  select coalesce(jsonb_agg(jsonb_build_object('id', x->'id', 'nombre', x->'nombre', 'tipo', x->'tipo', 'moneda', x->'formato'->'moneda', 'ventas_30_dias', x->'ventas', 'por_revisar', x->'papeles',
    'abierto_ahora', case when jsonb_typeof(x->'ahora') = 'object' then jsonb_build_object('evento', x->'ahora'->'nombre', 'adentro', x->'ahora'->'adentro', 'aforo', x->'aforo', 'vendido', (x->'ahora'->>'entradas')::bigint + (x->'ahora'->>'barra')::bigint + (x->'ahora'->>'mesas')::bigint) end,
    'proximo', case when jsonb_typeof(x->'proximo') = 'object' then jsonb_build_object('evento', x->'proximo'->'nombre', 'abre', x->'proximo'->'abre', 'vendidas', x->'proximo'->'vendidas') end)), '[]') into otros
  from jsonb_array_elements(public.mis_locales()) x where x->>'id' <> p_local::text and not (x->>'archivado')::boolean;
  -- Sin likes, coincidencias, denuncias ni avisos de ayuda: el asistente no ve nada de los clientes.
  return jsonb_build_object('otros_lugares', otros, 'ahora', case when jsonb_typeof(t) = 'object' and not (t->>'cerrada')::boolean then jsonb_build_object('evento', t->'nombre', 'adentro', t->'adentro', 'aforo', t->'aforo', 'entraron', t->'ingresados', 'venta_barra', t->'ventas_barra', 'venta_entradas', t->'ventas_entradas', 'venta_mesas', t->'ventas_mesas',
    'pedidos_en_barra', t->'cola', 'espera_promedio_min', t->'espera_min', 'por_cobrar_en_caja', t->'por_cobrar', 'lo_mas_vendido', t->'top') end);
end $$;
revoke all on function privado.ia_ahora(uuid) from public;

do $$ declare d text := pg_get_functiondef('privado.ia_datos(uuid)'::regprocedure); n text;
begin
  n := replace(d, 'return r || privado.ia_gestion(p_local) ||', 'return r || privado.ia_gestion(p_local) || privado.ia_ahora(p_local) ||'); if n = d then raise exception 'No se pudo ajustar ia_datos'; end if; execute n;
end $$;
