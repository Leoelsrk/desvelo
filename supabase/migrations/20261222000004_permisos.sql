-- Desvelo · permisos. Por defecto nadie lee ni escribe nada; aquí está todo lo que sí.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;
revoke all on all tables in schema privado from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant execute on function privado.tiene_rol(uuid, text[]), privado.match_vivo(uuid, uuid), privado.puede_ver_foto(text), privado.sesion_espejo_abierta(text) to authenticated;

grant execute on function
  public.texto_consentimiento(text), public.guardar_perfil(jsonb), public.guardar_sensibles(text, text, text, boolean), public.borrar_sensibles(),
  public.agregar_foto(text), public.quitar_foto(uuid), public.visibilidad_espejo(text), public.eliminar_cuenta(),
  public.noches_disponibles(), public.obtener_entrada(uuid), public.qr_entrada(uuid), public.mi_noche(),
  public.explorar(int), public.pasar(uuid), public.reiniciar_pases(), public.dar_like(uuid), public.mis_matches(), public.enviar_mensaje(uuid, text), public.elegir_zona(uuid, uuid),
  public.bloquear(uuid), public.mis_bloqueos(), public.desbloquear(uuid), public.denunciar(uuid, text, text), public.pedir_ayuda(uuid),
  public.carta(uuid), public.pagar_simulado(uuid), public.crear_pedido(jsonb, uuid), public.responder_invitacion(uuid, boolean, uuid), public.mis_pedidos(), public.qr_retiro(uuid),
  public.puerta_escanear(text), public.puerta_confirmar(uuid), public.puerta_rechazar(uuid, text), public.puerta_estado(uuid),
  public.espejo_iniciar(text), public.espejo_publicar(uuid, text, text, boolean),
  public.barra_cola(uuid), public.barra_avanzar(uuid), public.barra_entregar(text), public.barra_rechazar(uuid, text, boolean), public.pausar_producto(uuid, boolean),
  public.mover_insumo(uuid, text, numeric, text), public.inventario(uuid),
  public.ayudas_local(uuid), public.atender_ayuda(uuid), public.moderacion(uuid), public.resolver_denuncia(uuid, boolean), public.levantar_suspension(uuid), public.moderar_foto(uuid, boolean),
  public.resumen_noche(uuid), public.reembolsos(uuid), public.marcar_reembolsado(uuid), public.cerrar_noche(uuid)
to authenticated;
grant execute on function public.confirmar_pago(uuid, text, text), public.tarea_cerrar_vencidas(), public.tarea_fotos_por_borrar() to service_role;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

-- ── Asistente: solo lo propio ──
grant select on public.perfiles, public.fotos, public.consentimientos, public.entradas, public.matches, public.mensajes, public.pedidos, public.ayudas to authenticated;
create policy propio on public.perfiles for select to authenticated using (user_id = auth.uid());
create policy propias on public.fotos for select to authenticated using (user_id = auth.uid());
create policy propios on public.consentimientos for select to authenticated using (user_id = auth.uid());
create policy propias on public.entradas for select to authenticated using (user_id = auth.uid());
create policy participo on public.matches for select to authenticated using (auth.uid() in (a, b) and privado.match_vivo(id, auth.uid()));
create policy participo on public.mensajes for select to authenticated using (privado.match_vivo(match_id, auth.uid()));
create policy mios on public.pedidos for select to authenticated using (auth.uid() in (comprador, retira));

-- ── Equipo del local ──
create policy barra on public.pedidos for select to authenticated using (privado.tiene_rol(local_id, 'barra', 'admin'));
create policy seguridad on public.ayudas for select to authenticated using (privado.tiene_rol(local_id, 'seguridad', 'admin'));

grant select on public.equipo, public.locales, public.estaciones, public.zonas, public.reglas_likes, public.noches, public.invitados,
  public.productos, public.recetas, public.insumos, public.promociones to authenticated;
create policy yo on public.equipo for select to authenticated using (user_id = auth.uid());
create policy admin_ve on public.equipo for select to authenticated using (privado.tiene_rol(local_id, 'admin'));
grant update (nombre, rol, estacion_id, activo) on public.equipo to authenticated;
create policy admin_edita on public.equipo for update to authenticated -- nadie se quita su propio acceso
  using (privado.tiene_rol(local_id, 'admin') and user_id <> auth.uid()) with check (privado.tiene_rol(local_id, 'admin'));

create policy equipo_ve on public.locales for select to authenticated using (privado.tiene_rol(id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem'));
grant update (nombre, direccion, contacto, aforo) on public.locales to authenticated;
create policy admin_edita on public.locales for update to authenticated using (privado.tiene_rol(id, 'admin'));

create policy equipo_ve on public.noches for select to authenticated using (privado.tiene_rol(local_id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem'));
grant insert (local_id, nombre, abre, cierra, precio_entrada), update (nombre, abre, cierra, precio_entrada) on public.noches to authenticated;
create policy admin_crea on public.noches for insert to authenticated with check (privado.tiene_rol(local_id, 'admin'));
create policy admin_edita on public.noches for update to authenticated using (privado.tiene_rol(local_id, 'admin') and cerrada_en is null);

create policy equipo_ve on public.reglas_likes for select to authenticated using (privado.tiene_rol(local_id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem'));
grant update (ingreso, espejo, pedido, tope) on public.reglas_likes to authenticated;
create policy admin_edita on public.reglas_likes for update to authenticated using (privado.tiene_rol(local_id, 'admin'));

grant insert, update, delete on public.estaciones, public.zonas, public.productos, public.promociones to authenticated;
create policy equipo_ve on public.estaciones for select to authenticated using (privado.tiene_rol(local_id, 'admin', 'barra'));
create policy admin on public.estaciones for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));
create policy admin on public.zonas for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));
create policy equipo_ve on public.productos for select to authenticated using (privado.tiene_rol(local_id, 'admin', 'barra'));
create policy admin on public.productos for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));
create policy admin on public.promociones for all to authenticated using (privado.tiene_rol(local_id, 'admin'))
  with check (privado.tiene_rol(local_id, 'admin')
    and (producto_id is null or exists (select 1 from public.productos p where p.id = producto_id and p.local_id = promociones.local_id)));

grant insert, delete on public.invitados to authenticated;
create policy admin on public.invitados for all to authenticated
  using (exists (select 1 from public.noches n where n.id = noche_id and privado.tiene_rol(n.local_id, 'admin')))
  with check (exists (select 1 from public.noches n where n.id = noche_id and privado.tiene_rol(n.local_id, 'admin')));

-- El stock solo cambia con mover_insumo() o al entregar un pedido, así queda registro.
grant insert (local_id, nombre, unidad, minimo), update (nombre, minimo), delete on public.insumos to authenticated;
create policy equipo_ve on public.insumos for select to authenticated using (privado.tiene_rol(local_id, 'admin', 'barra'));
create policy admin on public.insumos for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));

grant insert, update, delete on public.recetas to authenticated;
create policy admin on public.recetas for all to authenticated
  using (exists (select 1 from public.productos p where p.id = producto_id and privado.tiene_rol(p.local_id, 'admin')))
  with check (exists (select 1 from public.productos p join public.insumos i on i.local_id = p.local_id
    where p.id = producto_id and i.id = insumo_id and privado.tiene_rol(p.local_id, 'admin')));

-- ── Archivos: bucket privado, siempre con URL firmada de corta duración ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
create policy "fotos: ver" on storage.objects for select to authenticated using (bucket_id = 'fotos' and privado.puede_ver_foto(name));
create policy "fotos: subir galería propia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'galeria' and (storage.foldername(name))[2] = auth.uid()::text);
create policy "fotos: subir desde el espejo" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and privado.sesion_espejo_abierta(name));

-- ── Tiempo real ──
alter publication supabase_realtime add table public.entradas, public.matches, public.mensajes, public.pedidos, public.ayudas;
