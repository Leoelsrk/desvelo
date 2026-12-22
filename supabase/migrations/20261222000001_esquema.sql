-- Desvelo · esquema base. Todo se separa por local.
create extension if not exists pgcrypto with schema extensions;

create schema if not exists privado; -- no se expone por la API
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated, service_role;

create table privado.config (
  clave text primary key,
  valor text not null
);
insert into privado.config values
  ('qr_secreto', encode(extensions.gen_random_bytes(32), 'hex')),
  ('pagos_simulados', 'no'); -- solo la semilla de desarrollo lo pone en 'si'

-- ───────────── Local y equipo ─────────────
create table public.locales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(nombre) between 1 and 80),
  direccion text,
  contacto text, -- contacto publicado para denuncias (regla 1.2 de Apple)
  zona_horaria text not null default 'America/Santiago',
  aforo int not null default 450 check (aforo > 0),
  creado timestamptz not null default now()
);

create table public.estaciones (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 40),
  activa boolean not null default true
);

create table public.zonas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 40),
  activa boolean not null default true
);

create table public.equipo (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  nombre text not null check (length(nombre) between 1 and 80),
  rol text not null check (rol in ('admin','recepcion','barra','seguridad','totem')),
  estacion_id uuid references public.estaciones on delete set null,
  activo boolean not null default true,
  unique (local_id, user_id)
);
create index on public.equipo (user_id);

create table public.reglas_likes (
  local_id uuid primary key references public.locales on delete cascade,
  ingreso int not null default 10 check (ingreso between 0 and 30),
  espejo  int not null default 5  check (espejo between 0 and 10),
  pedido  int not null default 3  check (pedido between 1 and 10),
  tope    int not null default 15 check (tope between 0 and 40)
);

create table public.noches (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 80),
  abre timestamptz not null,
  cierra timestamptz not null,
  precio_entrada int not null default 0 check (precio_entrada >= 0),
  cerrada_en timestamptz,
  ultimo_codigo int not null default 1000,
  check (cierra > abre and cierra <= abre + interval '14 hours')
);
create index on public.noches (local_id, abre);

create table public.invitados (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null references public.noches on delete cascade,
  telefono text not null check (telefono ~ '^[0-9]{8,15}$'), -- con código de país, sin +
  nombre text not null check (length(nombre) between 1 and 80),
  unique (noche_id, telefono)
);

-- ───────────── Asistentes ─────────────
create table public.perfiles (
  user_id uuid primary key references auth.users on delete cascade,
  nombre text not null check (length(trim(nombre)) between 2 and 30),
  nacimiento date not null,
  ciudad text check (length(ciudad) <= 40),
  trabajo text check (length(trabajo) <= 40),
  frase text check (length(frase) <= 80),
  disponibilidad text not null default 'Disponible'
    check (disponibilidad in ('Disponible','Bailando','En la barra','Con mis amigos','No disponible por ahora')),
  invitar text[] not null default '{}'
    check (invitar <@ array['Bailar','Un trago','Algo sin alcohol','Conversar','Su grupo','Hoy no, gracias']
      and (not 'Hoy no, gracias' = any(invitar) or cardinality(invitar) = 1)),
  busco text check (busco in ('Amistad','Bailar y pasarlo bien','Conocer a alguien','Algo serio','Ver qué pasa')),
  vengo text check (vengo in ('Solo/a','Con una amistad','En grupo')),
  intereses text[] not null default '{}'
    check (cardinality(intereses) <= 5 and intereses <@ array['Música en vivo','Fútbol','Viajes','Cine y series','Videojuegos','Mascotas','Comida','Moda','Arte','Naturaleza','Tecnología']),
  musica text[] not null default '{}'
    check (musica <@ array['Reggaetón','Cumbia','Electrónica','Pop','Rock','Urbano chileno']),
  rango text not null default 'Todas' check (rango in ('18 a 25','22 a 32','28 a 40','Todas')),
  invisible boolean not null default false,
  -- Datos sensibles (Ley 21.719): solo con consentimiento expreso, ver guardar_sensibles()
  situacion text check (situacion in ('Soltero/a','En una relación','Relación abierta','Es complicado','Prefiero no decirlo')),
  genero text check (genero in ('Mujer','Hombre','Otro')),
  mostrar text check (mostrar in ('Mujeres','Hombres','Todos')),
  creado timestamptz not null default now()
);

create table public.consentimientos (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete set null,
  tipo text not null check (tipo in ('sensibles','espejo')),
  texto text not null,
  aceptado_en timestamptz not null default now(),
  revocado_en timestamptz
);
create index on public.consentimientos (user_id);

create table public.entradas (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null references public.noches on delete cascade,
  user_id uuid references auth.users on delete set null,
  tipo text not null default 'General' check (tipo in ('General','Lista')),
  estado text not null check (estado in ('pendiente_pago','vigente','usada')),
  escaneada_en timestamptz,
  ingreso_en timestamptz,
  ingreso_por uuid references auth.users on delete set null,
  alcohol_bloqueado boolean not null default false,
  creado timestamptz not null default now(),
  unique (noche_id, user_id)
);
create index on public.entradas (user_id);

create table public.rechazos_puerta (
  id bigint generated always as identity primary key,
  entrada_id uuid not null references public.entradas on delete cascade,
  motivo text not null check (length(motivo) between 1 and 200),
  por uuid references auth.users on delete set null,
  creado timestamptz not null default now()
);

create table public.suspensiones (
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  creado timestamptz not null default now(),
  primary key (local_id, user_id)
);

create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  tipo text not null check (tipo in ('espejo','galeria')),
  noche_id uuid references public.noches on delete set null,
  ruta text not null unique,
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  visibilidad text not null default 'todos' check (visibilidad in ('todos','matches')),
  retirada_en timestamptz,
  creado timestamptz not null default now()
);
create index on public.fotos (user_id);
create unique index una_foto_espejo_viva on public.fotos (user_id, noche_id) where tipo = 'espejo' and retirada_en is null;

create table privado.espejo_sesiones (
  id uuid primary key default gen_random_uuid(),
  entrada_id uuid not null references public.entradas on delete cascade,
  creado timestamptz not null default now(),
  usada boolean not null default false
);

-- ───────────── Likes y match ─────────────
create table public.likes_movimientos (
  id bigint generated always as identity primary key,
  noche_id uuid not null references public.noches on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  tipo text not null check (tipo in ('ingreso','espejo','pedido','gasto')),
  cantidad int not null,
  ref uuid,
  creado timestamptz not null default now()
);
create index on public.likes_movimientos (noche_id, user_id);
create unique index likes_una_vez on public.likes_movimientos (noche_id, user_id, tipo) where tipo in ('ingreso','espejo');
create unique index likes_por_pedido on public.likes_movimientos (ref) where tipo = 'pedido';

create table public.likes (
  noche_id uuid not null references public.noches on delete cascade,
  de uuid not null references auth.users on delete cascade,
  a uuid not null references auth.users on delete cascade,
  creado timestamptz not null default now(),
  primary key (noche_id, de, a),
  check (de <> a)
);

create table public.pases (
  noche_id uuid not null references public.noches on delete cascade,
  de uuid not null references auth.users on delete cascade,
  a uuid not null references auth.users on delete cascade,
  primary key (noche_id, de, a)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null references public.noches on delete cascade,
  a uuid not null references auth.users on delete cascade,
  b uuid not null references auth.users on delete cascade,
  zona_a uuid references public.zonas on delete set null,
  zona_b uuid references public.zonas on delete set null,
  creado timestamptz not null default now(),
  unique (noche_id, a, b),
  check (a < b)
);
create index on public.matches (a);
create index on public.matches (b);

create table public.mensajes (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches on delete cascade,
  de uuid not null references auth.users on delete cascade,
  texto text not null check (length(trim(texto)) between 1 and 500),
  creado timestamptz not null default now()
);
create index on public.mensajes (match_id, id);

-- ───────────── Seguridad ─────────────
create table public.bloqueos (
  de uuid not null references auth.users on delete cascade,
  a uuid not null references auth.users on delete cascade,
  creado timestamptz not null default now(),
  primary key (de, a)
);

create table public.denuncias (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  de uuid references auth.users on delete set null,
  sobre uuid references auth.users on delete set null,
  motivo text not null check (motivo in ('Mensajes insistentes o agresivos','La foto no es de esa persona','Contenido inapropiado','Me hizo sentir inseguro/a','Parece menor de edad','Otro')),
  detalle text check (length(detalle) <= 500),
  mensajes jsonb not null default '[]', -- copia del chat denunciado
  estado text not null default 'abierta' check (estado in ('abierta','suspendida','descartada')),
  resuelta_por uuid references auth.users on delete set null,
  creado timestamptz not null default now()
);
create index on public.denuncias (local_id, estado);

create table public.ayudas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  user_id uuid references auth.users on delete set null,
  zona text,
  estado text not null default 'abierta' check (estado in ('abierta','atendida')),
  atendida_por uuid references auth.users on delete set null,
  creado timestamptz not null default now()
);

-- ───────────── Carta, inventario y promociones ─────────────
create table public.productos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 60),
  descripcion text not null default '' check (length(descripcion) <= 120),
  categoria text not null check (categoria in ('Tragos','Cervezas','Sin alcohol','Comida')),
  precio int not null check (precio > 0),
  con_alcohol boolean not null,
  activo boolean not null default true,
  pausado boolean not null default false,
  check (not (categoria in ('Sin alcohol','Comida') and con_alcohol))
);
create index on public.productos (local_id);

create table public.insumos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 60),
  unidad text not null check (unidad in ('ml','g','unidad')),
  stock numeric not null default 0,
  minimo numeric not null default 0 check (minimo >= 0)
);
create index on public.insumos (local_id);

create table public.recetas (
  producto_id uuid not null references public.productos on delete cascade,
  insumo_id uuid not null references public.insumos on delete cascade,
  cantidad numeric not null check (cantidad > 0),
  primary key (producto_id, insumo_id)
);

create table public.inventario_movimientos (
  id bigint generated always as identity primary key,
  insumo_id uuid not null references public.insumos on delete cascade,
  noche_id uuid references public.noches on delete set null,
  motivo text not null check (motivo in ('venta','compra','merma','ajuste')),
  delta numeric not null,
  nota text,
  pedido_id uuid,
  por uuid references auth.users on delete set null,
  creado timestamptz not null default now()
);
create index on public.inventario_movimientos (insumo_id, creado);

create table public.promociones (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  tipo text not null check (tipo in ('promocion','especial','descuento','campana')),
  titulo text not null check (length(titulo) between 1 and 80),
  descripcion text not null default '' check (length(descripcion) <= 240),
  marca text check (length(marca) <= 60),
  desde timestamptz not null,
  hasta timestamptz not null,
  producto_id uuid references public.productos on delete cascade,
  categoria text check (categoria in ('Tragos','Cervezas','Sin alcohol','Comida')),
  descuento_pct int not null default 0 check (descuento_pct between 0 and 100),
  likes_bono int not null default 0 check (likes_bono between 0 and 10),
  promueve_alcohol boolean not null default false,
  revision_legal boolean not null default false,
  estado text not null default 'borrador' check (estado in ('borrador','revision','activa','pausada')),
  creado timestamptz not null default now(),
  check (hasta > desde),
  check (tipo <> 'campana' or marca is not null),
  -- Una campaña de marca no se publica sin revisión legal.
  check (tipo <> 'campana' or estado <> 'activa' or revision_legal),
  -- Fijo en la plataforma: el alcohol nunca se premia con likes extra.
  check (likes_bono = 0 or not promueve_alcohol)
);
create index on public.promociones (local_id, estado);

-- ───────────── Pedidos y pagos ─────────────
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  codigo int not null,
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  estacion_id uuid references public.estaciones on delete set null,
  comprador uuid references auth.users on delete set null,
  retira uuid references auth.users on delete set null, -- quien retira y recibe los likes
  match_id uuid references public.matches on delete set null,
  es_invitacion boolean not null default false,
  estado text not null check (estado in ('pendiente_pago','invitacion','pagado','preparando','listo','entregado','rechazado','anulado')),
  total int not null check (total >= 0),
  likes_bono int not null default 0,
  likes_dados int,
  motivo text,
  retiro_nonce text not null default encode(extensions.gen_random_bytes(8), 'hex'),
  creado timestamptz not null default now(),
  pagado_en timestamptz,
  listo_en timestamptz,
  entregado_en timestamptz,
  entregado_por uuid references auth.users on delete set null,
  unique (noche_id, codigo)
);
create index on public.pedidos (local_id, estado);
create index on public.pedidos (comprador);
create index on public.pedidos (retira);

create table public.pedido_items (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos on delete cascade,
  producto_id uuid references public.productos on delete set null,
  nombre text not null,
  con_alcohol boolean not null,
  cantidad int not null check (cantidad between 1 and 10),
  precio_lista int not null,
  precio int not null -- unitario, con descuento aplicado
);
create index on public.pedido_items (pedido_id);

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid references auth.users on delete set null,
  entrada_id uuid references public.entradas on delete set null,
  pedido_id uuid references public.pedidos on delete set null,
  monto int not null check (monto >= 0),
  proveedor text,   -- 'simulado', 'webpay', 'mercadopago'…
  referencia text,  -- id de la transacción en la pasarela
  boleta_folio text, -- lo completa el proveedor de boleta electrónica
  estado text not null default 'pendiente' check (estado in ('pendiente','pagado','por_reembolsar','reembolsado')),
  creado timestamptz not null default now()
);
create index on public.pagos (local_id, estado);
create index on public.pagos (pedido_id);
