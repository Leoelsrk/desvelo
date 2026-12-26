var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// packages/comun/src/index.ts
var src_exports = {};
__export(src_exports, {
  CATEGORIAS: () => CATEGORIAS,
  CHILE: () => CHILE,
  MOTIVOS_DENUNCIA: () => MOTIVOS_DENUNCIA,
  OPCIONES: () => OPCIONES,
  advertenciaAlcohol: () => advertenciaAlcohol,
  cifra: () => cifra,
  clp: () => clp,
  desdeLocal: () => desdeLocal,
  enComun: () => enComun,
  enLocal: () => enLocal,
  fecha: () => fecha,
  formato: () => formato,
  formatoDe: () => formatoDe,
  hace: () => hace,
  hora: () => hora,
  palabra: () => palabra,
  rompehielos: () => rompehielos,
  simbolo: () => simbolo,
  usar: () => usar
});
function clp(n2, f = F) {
  if (f.moneda === "CLP") {
    const t = Math.round(Math.abs(n2)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${n2 < 0 && t !== "0" ? "-" : ""}$${t}`;
  }
  const k = f.idioma + f.moneda + f.dec;
  let i = monedas.get(k);
  if (!i) monedas.set(k, i = new Intl.NumberFormat(f.idioma, { style: "currency", currency: f.moneda, minimumFractionDigits: f.dec, maximumFractionDigits: f.dec, trailingZeroDisplay: "stripIfInteger" }));
  return i.format(Math.round(n2) / 10 ** f.dec);
}
function desdeLocal(texto, f = F) {
  const t = Date.parse(`${texto.slice(0, 16)}:00Z`), corre = (ms) => Date.parse(`${enLocal(ms, f)}:00Z`) - ms;
  return new Date(t - corre(t - corre(t)));
}
function hace(iso, ahora = Date.now()) {
  const m = Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 6e4));
  return m < 1 ? "reci\xE9n" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
}
function enComun(yo, otro) {
  const c = [];
  if (yo.busco && yo.busco === otro.busco) c.push(yo.busco);
  if (yo.invitar.includes("Bailar") && otro.invitar.includes("Bailar")) c.push("Vienen a bailar");
  if (yo.vengo === "En grupo" && otro.vengo === "En grupo") c.push("Vienen en grupo");
  return [...c, ...yo.musica.filter((x) => otro.musica.includes(x)), ...yo.intereses.filter((x) => otro.intereses.includes(x))];
}
function rompehielos(yo, otro) {
  const musica = yo.musica.find((x) => otro.musica.includes(x));
  const interes = yo.intereses.find((x) => otro.intereses.includes(x));
  const bailan = (y) => y.busco === "Bailar y pasarlo bien" || y.invitar.includes("Bailar");
  if (bailan(yo) && bailan(otro))
    return `Los dos vienen a bailar. Reto: encu\xE9ntrense en la pista en el pr\xF3ximo tema${musica ? ` de ${musica.toLowerCase()}` : ""} y cada uno elige un paso.`;
  if (yo.vengo === "En grupo" && otro.vengo === "En grupo") return "Los dos vienen en grupo. \xBFY si juntan los grupos en una zona del local?";
  if (musica) return `Les gusta la misma m\xFAsica: ${musica.toLowerCase()}. Pregunta para partir: \xBFcu\xE1l es el mejor tema para cerrar la noche?`;
  if (interes) return `Tienen un tema en com\xFAn: ${interes.toLowerCase()}. Pregunta para partir: \xBFqu\xE9 fue lo \xFAltimo que te sorprendi\xF3 de eso?`;
  return "Pregunta para partir: \xBFqu\xE9 tendr\xEDa que pasar para que esta noche sea memorable?";
}
var OPCIONES, MOTIVOS_DENUNCIA, CATEGORIAS, advertenciaAlcohol, CHILE, F, usar, formato, formatoDe, PALABRAS, palabra, monedas, simbolo, cifra, hora, fecha, enLocal;
var init_src = __esm({
  "packages/comun/src/index.ts"() {
    OPCIONES = {
      disponibilidad: ["Disponible", "Bailando", "En la barra", "Con mis amigos", "No disponible por ahora"],
      invitar: ["Bailar", "Un trago", "Algo sin alcohol", "Conversar", "Su grupo", "Hoy no, gracias"],
      busco: ["Amistad", "Bailar y pasarlo bien", "Conocer a alguien", "Algo serio", "Ver qu\xE9 pasa"],
      vengo: ["Solo/a", "Con una amistad", "En grupo"],
      intereses: ["M\xFAsica en vivo", "F\xFAtbol", "Viajes", "Cine y series", "Videojuegos", "Mascotas", "Comida", "Moda", "Arte", "Naturaleza", "Tecnolog\xEDa"],
      musica: ["Trap", "Reggaet\xF3n", "Electr\xF3nica", "Pachanga", "Corridos", "Urbano chileno", "Reggaet\xF3n antiguo", "Techno", "House", "Cumbia", "Salsa y bachata", "Pop", "Rock"],
      rango: ["18 a 25", "22 a 32", "28 a 40", "Todas"],
      situacion: ["Soltero/a", "En una relaci\xF3n", "Relaci\xF3n abierta", "Es complicado", "Prefiero no decirlo"],
      genero: ["Mujer", "Hombre", "Otro"],
      mostrar: ["Mujeres", "Hombres", "Todos"]
    };
    MOTIVOS_DENUNCIA = ["Mensajes insistentes o agresivos", "La foto no es de esa persona", "Contenido inapropiado", "Me hizo sentir inseguro/a", "Parece menor de edad", "Otro"];
    CATEGORIAS = ["Tragos", "Cervezas", "Sin alcohol", "Comida"];
    advertenciaAlcohol = (f = formato()) => `Beber en exceso da\xF1a tu salud. Venta solo a mayores de ${f.alcohol} a\xF1os.`;
    CHILE = { moneda: "CLP", dec: 0, idioma: "es-CL", zona: "America/Santiago", edad: 18, alcohol: 18, palabras: {} };
    F = CHILE;
    usar = (f) => {
      F = f ? { ...CHILE, ...f } : CHILE;
    };
    formato = () => F;
    formatoDe = (l) => l?.moneda ? { moneda: l.moneda, dec: l.decimales ?? 0, idioma: l.idioma ?? "es-CL", zona: l.zona_horaria ?? "America/Santiago", edad: l.edad_entrada ?? 18, alcohol: l.edad_alcohol ?? 18, palabras: l.palabras ?? {} } : CHILE;
    PALABRAS = { documento: "c\xE9dula", honorarios: "boleta de honorarios", retencion: "Retenci\xF3n", impuesto: "IVA", tributario: "RUT", autoridad: "municipio" };
    palabra = (k, f = F) => f.palabras[k] || PALABRAS[k] || k;
    monedas = /* @__PURE__ */ new Map();
    simbolo = (f = F) => f.moneda === "CLP" ? "$" : new Intl.NumberFormat(f.idioma, { style: "currency", currency: f.moneda }).formatToParts(0).find((x) => x.type === "currency")?.value ?? f.moneda;
    cifra = (n2, dec = 0) => Number(n2).toLocaleString("es-CL", { maximumFractionDigits: dec });
    hora = (iso, f = F) => new Date(iso).toLocaleTimeString("es-CL", { timeZone: f.zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    fecha = (iso, f = F) => new Date(iso).toLocaleDateString("es-CL", { timeZone: f.zona, weekday: "short", day: "numeric", month: "short" });
    enLocal = (d, f = F) => new Date(d).toLocaleString("sv-SE", { timeZone: f.zona }).slice(0, 16).replace(" ", "T");
  }
});

// pruebas/noche.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";

// f:@supabase/supabase-js
import { PGlite as PGlite2 } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

// demo/src/base.ts
import { PGlite } from "@electric-sql/pglite";

// f:virtual:sql
var virtual_sql_default = `-- Desvelo \xB7 esquema base. Todo se separa por local.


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

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Local y equipo \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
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
  telefono text not null check (telefono ~ '^[0-9]{8,15}$'), -- con c\xF3digo de pa\xEDs, sin +
  nombre text not null check (length(nombre) between 1 and 80),
  unique (noche_id, telefono)
);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Asistentes \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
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
  busco text check (busco in ('Amistad','Bailar y pasarlo bien','Conocer a alguien','Algo serio','Ver qu\xE9 pasa')),
  vengo text check (vengo in ('Solo/a','Con una amistad','En grupo')),
  intereses text[] not null default '{}'
    check (cardinality(intereses) <= 5 and intereses <@ array['M\xFAsica en vivo','F\xFAtbol','Viajes','Cine y series','Videojuegos','Mascotas','Comida','Moda','Arte','Naturaleza','Tecnolog\xEDa']),
  musica text[] not null default '{}'
    check (musica <@ array['Reggaet\xF3n','Cumbia','Electr\xF3nica','Pop','Rock','Urbano chileno']),
  rango text not null default 'Todas' check (rango in ('18 a 25','22 a 32','28 a 40','Todas')),
  invisible boolean not null default false,
  -- Datos sensibles (Ley 21.719): solo con consentimiento expreso, ver guardar_sensibles()
  situacion text check (situacion in ('Soltero/a','En una relaci\xF3n','Relaci\xF3n abierta','Es complicado','Prefiero no decirlo')),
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

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Likes y match \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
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

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Seguridad \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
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

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Carta, inventario y promociones \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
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
  -- Una campa\xF1a de marca no se publica sin revisi\xF3n legal.
  check (tipo <> 'campana' or estado <> 'activa' or revision_legal),
  -- Fijo en la plataforma: el alcohol nunca se premia con likes extra.
  check (likes_bono = 0 or not promueve_alcohol)
);
create index on public.promociones (local_id, estado);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Pedidos y pagos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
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
  proveedor text,   -- 'simulado', 'webpay', 'mercadopago'\u2026
  referencia text,  -- id de la transacci\xF3n en la pasarela
  boleta_folio text, -- lo completa el proveedor de boleta electr\xF3nica
  estado text not null default 'pendiente' check (estado in ('pendiente','pagado','por_reembolsar','reembolsado')),
  creado timestamptz not null default now()
);
create index on public.pagos (local_id, estado);
create index on public.pagos (pedido_id);

-- Desvelo \xB7 funciones internas y API de la app del asistente.
-- Los clientes no escriben tablas de negocio: llaman a estas funciones.

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Internas \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function privado.yo() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesi\xF3n para continuar.'; end if;
  return auth.uid();
end $$;

create function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e
    where e.local_id = p_local and e.user_id = auth.uid() and e.activo and e.rol = any(p_roles));
$$;

create function privado.exigir_rol(p_local uuid, variadic p_roles text[]) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_local is null or not privado.tiene_rol(p_local, variadic p_roles) then
    raise exception 'Tu rol no permite hacer esto.';
  end if;
end $$;

create function privado.firmar(p_texto text) returns text
language sql stable security definer set search_path = '' as $$
  select left(encode(extensions.hmac(p_texto, (select valor from privado.config where clave = 'qr_secreto'), 'sha256'), 'hex'), 32);
$$;

create function privado.vigente(n public.noches) returns boolean
language sql stable set search_path = '' as $$
  select n.cerrada_en is null and now() >= n.abre and now() < n.cierra;
$$;

create function privado.noche_vigente(p_local uuid) returns public.noches
language sql stable security definer set search_path = '' as $$
  select n.* from public.noches n where n.local_id = p_local and privado.vigente(n) order by n.abre desc limit 1;
$$;

-- El chat sigue abierto hasta el mediod\xEDa siguiente al cierre.
create function privado.chat_hasta(n public.noches) returns timestamptz
language sql stable set search_path = '' as $$
  select (case when (n.cierra at time zone l.zona_horaria)::time < '12:00'
      then date_trunc('day', n.cierra at time zone l.zona_horaria) + interval '12 hours'
      else date_trunc('day', n.cierra at time zone l.zona_horaria) + interval '36 hours' end) at time zone l.zona_horaria
  from public.locales l where l.id = n.local_id;
$$;

create function privado.suspendido(p_local uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.suspensiones s where s.local_id = p_local and s.user_id = p_user);
$$;

-- Entrada con la que la persona est\xE1 adentro ahora mismo.
create function privado.adentro(p_user uuid) returns public.entradas
language sql stable security definer set search_path = '' as $$
  select e.* from public.entradas e join public.noches n on n.id = e.noche_id
  where e.user_id = p_user and e.estado = 'usada' and privado.vigente(n)
  order by e.ingreso_en desc limit 1;
$$;

create function privado.exigir_adentro() returns public.entradas
language plpgsql stable security definer set search_path = '' as $$
declare e public.entradas;
begin
  e := privado.adentro(privado.yo());
  if e.id is null then raise exception 'El modo noche se activa cuando recepci\xF3n confirma tu entrada.'; end if;
  return e;
end $$;

create function privado.saldo(p_noche uuid, p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(cantidad), 0)::int from public.likes_movimientos where noche_id = p_noche and user_id = p_user;
$$;

create function privado.edad(p date) returns int language sql stable set search_path = '' as $$
  select extract(year from age((now() at time zone 'America/Santiago')::date, p))::int;
$$;

create function privado.quiere_ver(p_mostrar text, p_rango text, p_genero text, p_edad int) returns boolean
language sql immutable set search_path = '' as $$
  select (coalesce(p_mostrar, 'Todos') = 'Todos'
      or (p_mostrar = 'Mujeres' and p_genero = 'Mujer')
      or (p_mostrar = 'Hombres' and p_genero = 'Hombre')) is true
    and case p_rango when '18 a 25' then p_edad between 18 and 25
                     when '22 a 32' then p_edad between 22 and 32
                     when '28 a 40' then p_edad between 28 and 40 else true end;
$$;

create function privado.hay_bloqueo(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bloqueos b where (b.de = x and b.a = y) or (b.de = y and b.a = x));
$$;

-- \xBFp_mira puede ver a p_otro en Explorar esta noche?
create function privado.visible(p_noche uuid, p_mira uuid, p_otro uuid) returns boolean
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
      and not privado.suspendido(n.local_id, p_otro) and not privado.suspendido(n.local_id, p_mira)
      and not privado.hay_bloqueo(p_mira, p_otro)
      and privado.quiere_ver(m.mostrar, m.rango, o.genero, privado.edad(o.nacimiento))
      and privado.quiere_ver(o.mostrar, o.rango, m.genero, privado.edad(m.nacimiento)));
$$;

-- Match con chat todav\xEDa abierto y sin bloqueos.
create function privado.match_vivo(p_match uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.matches m join public.noches n on n.id = m.noche_id
    where m.id = p_match and p_user in (m.a, m.b)
      and now() < privado.chat_hasta(n)
      and not privado.suspendido(n.local_id, m.a) and not privado.suspendido(n.local_id, m.b)
      and not privado.hay_bloqueo(m.a, m.b));
$$;

create function privado.es_match(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches m
    where m.a = least(x, y) and m.b = greatest(x, y) and privado.match_vivo(m.id, x));
$$;

-- Acceso a los archivos de fotos. Lo usan las pol\xEDticas de Storage.
create function privado.puede_ver_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.fotos f left join public.noches n on n.id = f.noche_id
    where f.ruta = p_ruta and (
      -- la propia
      (f.user_id = auth.uid() and f.retirada_en is null and (f.tipo = 'galeria' or privado.vigente(n)))
      -- la de alguien que puedo ver esta noche o con quien hice match
      or (f.retirada_en is null and f.estado = 'aprobada'
          and (f.tipo = 'galeria' or privado.vigente(n))
          and (privado.es_match(auth.uid(), f.user_id)
               or (f.visibilidad = 'todos'
                   and privado.visible((privado.adentro(auth.uid())).noche_id, auth.uid(), f.user_id))))
      -- administraci\xF3n: solo fotos por moderar o de perfiles con denuncia abierta
      or (f.tipo = 'galeria' and f.estado = 'pendiente' and f.retirada_en is null and exists (
            select 1 from public.entradas e join public.noches ne on ne.id = e.noche_id
            where e.user_id = f.user_id and privado.tiene_rol(ne.local_id, 'admin')))
      or exists (select 1 from public.denuncias d where d.sobre = f.user_id and d.estado = 'abierta'
            and privado.tiene_rol(d.local_id, 'admin')
            and (f.tipo = 'galeria' or d.noche_id = f.noche_id))));
$$;

create function privado.fotos_visibles(p_dueno uuid, p_noche uuid, p_match boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('ruta', f.ruta, 'tipo', f.tipo)
      order by (f.tipo = 'espejo') desc, f.creado), '[]')
  from public.fotos f left join public.noches n on n.id = f.noche_id
  where f.user_id = p_dueno and f.estado = 'aprobada' and f.retirada_en is null
    and (f.tipo = 'galeria' or (f.noche_id = p_noche and privado.vigente(n)
         and (f.visibilidad = 'todos' or p_match)));
$$;

create function privado.tarjeta(p_user uuid, p_noche uuid, p_match boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', p.user_id, 'nombre', p.nombre, 'edad', privado.edad(p.nacimiento),
    'ciudad', p.ciudad, 'trabajo', p.trabajo, 'frase', p.frase,
    'disponibilidad', p.disponibilidad, 'invitar', p.invitar, 'busco', p.busco, 'vengo', p.vengo,
    'situacion', p.situacion, 'intereses', p.intereses, 'musica', p.musica,
    'ingreso_en', (select e.ingreso_en from public.entradas e where e.noche_id = p_noche and e.user_id = p.user_id),
    'fotos', privado.fotos_visibles(p.user_id, p_noche, p_match))
  from public.perfiles p where p.user_id = p_user;
$$;

create function privado.texto_consentimiento(p_tipo text) returns text
language sql immutable set search_path = '' as $$
  select case p_tipo
    when 'sensibles' then 'Acepto de forma expresa que Desvelo use mi g\xE9nero, a qui\xE9n quiero ver y mi situaci\xF3n sentimental para ordenar y mostrar perfiles esta noche dentro del local. Son datos sensibles, son opcionales y puedo borrarlos cuando quiera desde mi perfil.'
    when 'espejo' then 'Acepto que el espejo me tome una foto de cuerpo entero y que se publique como mi primera foto en Desvelo, visible para quienes yo elija. Es opcional y no condiciona mi entrada. No se usa reconocimiento facial. Se borra al cierre del local, salvo que haya una denuncia abierta sobre mi perfil: en ese caso se guarda hasta 7 d\xEDas para revisarla. Puedo quitarla cuando quiera.'
  end;
$$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Perfil \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.texto_consentimiento(p_tipo text) returns text
language sql immutable security definer set search_path = '' as $$ select privado.texto_consentimiento(p_tipo) $$;

create function public.guardar_perfil(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); actual public.perfiles; nac date;
begin
  select * into actual from public.perfiles where user_id = u;
  nac := coalesce(actual.nacimiento, (p->>'nacimiento')::date); -- la fecha no se cambia despu\xE9s de creada
  if nac is null then raise exception 'Falta tu fecha de nacimiento.'; end if;
  if privado.edad(nac) < 18 then raise exception 'Desvelo es solo para mayores de 18 a\xF1os.'; end if;
  if privado.edad(nac) > 110 then raise exception 'Revisa tu fecha de nacimiento.'; end if;
  if actual.user_id is null then
    insert into public.perfiles (user_id, nombre, nacimiento) values (u, trim(p->>'nombre'), nac);
  end if;
  update public.perfiles set
    nombre = coalesce(trim(p->>'nombre'), nombre),
    ciudad = case when p ? 'ciudad' then nullif(trim(p->>'ciudad'), '') else ciudad end,
    trabajo = case when p ? 'trabajo' then nullif(trim(p->>'trabajo'), '') else trabajo end,
    frase = case when p ? 'frase' then nullif(trim(p->>'frase'), '') else frase end,
    disponibilidad = coalesce(p->>'disponibilidad', disponibilidad),
    busco = case when p ? 'busco' then p->>'busco' else busco end,
    vengo = case when p ? 'vengo' then p->>'vengo' else vengo end,
    rango = coalesce(p->>'rango', rango),
    invitar = case when p ? 'invitar' then array(select jsonb_array_elements_text(p->'invitar')) else invitar end,
    intereses = case when p ? 'intereses' then array(select jsonb_array_elements_text(p->'intereses')) else intereses end,
    musica = case when p ? 'musica' then array(select jsonb_array_elements_text(p->'musica')) else musica end,
    invisible = coalesce((p->>'invisible')::boolean, invisible)
  where user_id = u;
end $$;

create function public.guardar_sensibles(p_situacion text, p_genero text, p_mostrar text, p_acepto boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not exists (select 1 from public.consentimientos where user_id = u and tipo = 'sensibles' and revocado_en is null) then
    if p_acepto is not true then raise exception 'Necesitamos tu consentimiento expreso para guardar estos datos.'; end if;
    insert into public.consentimientos (user_id, tipo, texto) values (u, 'sensibles', privado.texto_consentimiento('sensibles'));
  end if;
  update public.perfiles set situacion = p_situacion, genero = p_genero, mostrar = p_mostrar where user_id = u;
  if not found then raise exception 'Primero crea tu perfil.'; end if;
end $$;

create function public.borrar_sensibles() returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  update public.perfiles set situacion = null, genero = null, mostrar = null where user_id = u;
  update public.consentimientos set revocado_en = now() where user_id = u and tipo = 'sensibles' and revocado_en is null;
end $$;

create function public.agregar_foto(p_ruta text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); v uuid;
begin
  if p_ruta not like 'galeria/' || u::text || '/%' then raise exception 'Ruta de foto no v\xE1lida.'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'fotos' and name = p_ruta) then
    raise exception 'La foto no termin\xF3 de subir. Intenta de nuevo.';
  end if;
  perform 1 from public.perfiles where user_id = u for update;
  if (select count(*) from public.fotos where user_id = u and tipo = 'galeria' and retirada_en is null and estado <> 'rechazada') >= 4 then
    raise exception 'Puedes tener hasta 4 fotos de galer\xEDa.';
  end if;
  insert into public.fotos (user_id, tipo, ruta) values (u, 'galeria', p_ruta) returning id into v;
  return v;
end $$;

create function public.quitar_foto(p_foto uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); f public.fotos;
begin
  update public.fotos set retirada_en = now() where id = p_foto and user_id = u and retirada_en is null returning * into f;
  if f.id is null then raise exception 'No encontramos esa foto.'; end if;
  if f.tipo = 'espejo' then -- quitar la foto revoca el consentimiento; los likes no se descuentan
    update public.consentimientos set revocado_en = now() where user_id = u and tipo = 'espejo' and revocado_en is null;
  end if;
end $$;

create function public.visibilidad_espejo(p_visibilidad text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.fotos set visibilidad = p_visibilidad
  where user_id = privado.yo() and tipo = 'espejo' and retirada_en is null;
end $$;

create function public.eliminar_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if exists (select 1 from public.equipo where user_id = u and activo) then
    raise exception 'Esta cuenta es del equipo de un local. Pide a administraci\xF3n que la elimine.';
  end if;
  update public.fotos set retirada_en = coalesce(retirada_en, now()) where user_id = u;
  delete from auth.users where id = u; -- borra perfil, likes, matches y mensajes; las ventas quedan an\xF3nimas
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Entradas \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.noches_disponibles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', n.id, 'nombre', n.nombre, 'local', l.nombre, 'direccion', l.direccion,
      'abre', n.abre, 'cierra', n.cierra,
      'precio', case when inv.id is not null then 0 else n.precio_entrada end,
      'en_lista', inv.id is not null) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  where n.cerrada_en is null and n.cierra > now()
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago');
$$;

create function public.obtener_entrada(p_noche uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; e public.entradas; lista boolean; precio int; pago uuid;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now();
  if n.id is null then raise exception 'Esa noche ya no est\xE1 disponible.'; end if;
  lista := exists (select 1 from public.invitados i join auth.users au on au.phone = i.telefono where i.noche_id = n.id and au.id = u);
  precio := case when lista then 0 else n.precio_entrada end;
  insert into public.entradas (noche_id, user_id, tipo, estado)
    values (n.id, u, case when lista then 'Lista' else 'General' end, case when precio = 0 then 'vigente' else 'pendiente_pago' end)
    on conflict (noche_id, user_id) do nothing;
  select * into e from public.entradas where noche_id = n.id and user_id = u for update;
  if e.estado <> 'pendiente_pago' then return jsonb_build_object('entrada_id', e.id); end if;
  if precio = 0 then -- lo agregaron a la lista despu\xE9s de intentar pagar
    update public.entradas set estado = 'vigente', tipo = 'Lista' where id = e.id;
    return jsonb_build_object('entrada_id', e.id);
  end if;
  select id into pago from public.pagos where entrada_id = e.id and estado = 'pendiente';
  if pago is null then
    insert into public.pagos (local_id, user_id, entrada_id, monto) values (n.local_id, u, e.id, precio) returning id into pago;
  end if;
  return jsonb_build_object('entrada_id', e.id, 'pago_id', pago, 'monto', precio);
end $$;

-- QR de entrada: firmado y con una ventana de 30 segundos.
create function public.qr_entrada(p_entrada uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e public.entradas; v bigint := floor(extract(epoch from now()) / 30); t text;
begin
  select * into e from public.entradas where id = p_entrada and user_id = privado.yo() and estado <> 'pendiente_pago';
  if e.id is null then raise exception 'No encontramos esa entrada.'; end if;
  t := 'DE1.' || e.id || '.' || v;
  return jsonb_build_object('qr', t || '.' || privado.firmar(t), 'segundos', 30 - (floor(extract(epoch from now()))::bigint % 30));
end $$;

-- Estado completo de la noche para la app.
create function public.mi_noche() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := privado.yo(); e public.entradas; n public.noches; l public.locales; r public.reglas_likes; adentro boolean;
begin
  select ent.* into e from public.entradas ent join public.noches no on no.id = ent.noche_id
    where ent.user_id = u and ent.estado <> 'pendiente_pago' and no.cerrada_en is null and no.cierra > now()
    order by (ent.estado = 'usada') desc, no.abre limit 1;
  if e.id is null then return null; end if;
  select * into n from public.noches where id = e.noche_id;
  select * into l from public.locales where id = n.local_id;
  select * into r from public.reglas_likes where local_id = l.id;
  adentro := e.estado = 'usada' and privado.vigente(n);
  return jsonb_build_object(
    'entrada_id', e.id, 'tipo', e.tipo, 'adentro', adentro, 'ingreso_en', e.ingreso_en,
    'noche_id', n.id, 'noche', n.nombre, 'abre', n.abre, 'cierra', n.cierra,
    'local_id', l.id, 'local', l.nombre, 'contacto', l.contacto,
    'suspendido', privado.suspendido(l.id, u), 'alcohol_bloqueado', e.alcohol_bloqueado,
    'likes', case when adentro then privado.saldo(n.id, u) else 0 end,
    'extra_ganados', (select coalesce(sum(cantidad), 0) from public.likes_movimientos where noche_id = n.id and user_id = u and tipo = 'pedido'),
    'reglas', jsonb_build_object('ingreso', r.ingreso, 'espejo', r.espejo, 'pedido', r.pedido, 'tope', r.tope),
    'espejo', (select jsonb_build_object('id', f.id, 'ruta', f.ruta, 'visibilidad', f.visibilidad)
      from public.fotos f where f.user_id = u and f.noche_id = n.id and f.tipo = 'espejo' and f.retirada_en is null),
    'espejo_likes_dados', exists (select 1 from public.likes_movimientos where noche_id = n.id and user_id = u and tipo = 'espejo'),
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'nombre', z.nombre) order by z.nombre), '[]')
      from public.zonas z where z.local_id = l.id and z.activa));
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Explorar, likes y match \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.explorar(p_limite int default 20) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); u uuid := auth.uid(); yo public.perfiles;
begin
  select * into yo from public.perfiles where user_id = u;
  return (select coalesce(jsonb_agg(privado.tarjeta(c.user_id, e.noche_id, false) order by c.orden, c.user_id), '[]') from (
    select x.user_id, row_number() over (order by
        (p.disponibilidad = 'No disponible por ahora'),
        ((p.busco is not distinct from yo.busco)::int
          + cardinality(array(select unnest(p.musica) intersect select unnest(yo.musica)))
          + cardinality(array(select unnest(p.intereses) intersect select unnest(yo.intereses)))) desc,
        x.ingreso_en desc) as orden
    from public.entradas x join public.perfiles p on p.user_id = x.user_id
    where x.noche_id = e.noche_id and x.estado = 'usada' and privado.visible(e.noche_id, u, x.user_id)
      and not exists (select 1 from public.likes k where k.noche_id = e.noche_id and k.de = u and k.a = x.user_id)
      and not exists (select 1 from public.pases k where k.noche_id = e.noche_id and k.de = u and k.a = x.user_id)
    order by orden limit least(greatest(p_limite, 1), 50)) c);
end $$;

create function public.pasar(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro();
begin
  insert into public.pases values (e.noche_id, auth.uid(), p_user) on conflict do nothing;
end $$;

create function public.reiniciar_pases() returns void
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro();
begin
  delete from public.pases where noche_id = e.noche_id and de = auth.uid();
end $$;

create function public.dar_like(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); u uuid := auth.uid(); m uuid;
begin
  -- Bloquea ambas entradas en orden fijo: evita gastar de m\xE1s y que dos likes cruzados pierdan el match.
  perform 1 from public.entradas where noche_id = e.noche_id and user_id in (u, p_user) order by id for update;
  if (select invisible from public.perfiles where user_id = u) then raise exception 'Est\xE1s invisible. Vuelve a mostrarte para dar likes.'; end if;
  if not privado.visible(e.noche_id, u, p_user) then raise exception 'Esa persona ya no est\xE1 disponible.'; end if;
  if exists (select 1 from public.likes where noche_id = e.noche_id and de = u and a = p_user) then
    raise exception 'Ya le diste like.';
  end if;
  if privado.saldo(e.noche_id, u) < 1 then raise exception 'Te quedaste sin likes. Retira un pedido en la barra para sumar.'; end if;
  insert into public.likes (noche_id, de, a) values (e.noche_id, u, p_user);
  insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad, ref) values (e.noche_id, u, 'gasto', -1, p_user);
  if exists (select 1 from public.likes where noche_id = e.noche_id and de = p_user and a = u) then
    insert into public.matches (noche_id, a, b) values (e.noche_id, least(u, p_user), greatest(u, p_user)) returning id into m;
  end if;
  return jsonb_build_object('likes', privado.saldo(e.noche_id, u), 'match_id', m);
end $$;

create function public.mis_matches() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'creado', m.creado, 'noche_id', m.noche_id,
      'noche_vigente', privado.vigente(n), 'chat_hasta', privado.chat_hasta(n),
      'mi_zona', (select nombre from public.zonas where id = case when m.a = yo.id then m.zona_a else m.zona_b end),
      'su_zona', (select nombre from public.zonas where id = case when m.a = yo.id then m.zona_b else m.zona_a end),
      'persona', privado.tarjeta(case when m.a = yo.id then m.b else m.a end, m.noche_id, true),
      'ultimo', (select jsonb_build_object('texto', x.texto, 'mio', x.de = yo.id, 'creado', x.creado)
        from public.mensajes x where x.match_id = m.id order by x.id desc limit 1)) order by m.creado desc), '[]')
  from (select privado.yo() as id) yo
  join public.matches m on yo.id in (m.a, m.b)
  join public.noches n on n.id = m.noche_id
  where privado.match_vivo(m.id, yo.id);
$$;

create function public.enviar_mensaje(p_match uuid, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not privado.match_vivo(p_match, u) then raise exception 'Este chat ya no est\xE1 disponible.'; end if;
  if length(trim(coalesce(p_texto, ''))) not between 1 and 500 then raise exception 'El mensaje debe tener entre 1 y 500 letras.'; end if;
  if (select count(*) from public.mensajes where match_id = p_match and de = u and creado > now() - interval '1 minute') >= 20 then
    raise exception 'Vas muy r\xE1pido. Espera un momento.';
  end if;
  insert into public.mensajes (match_id, de, texto) values (p_match, u, trim(p_texto));
end $$;

create function public.elegir_zona(p_match uuid, p_zona uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if not privado.match_vivo(p_match, u) then raise exception 'Este match ya no est\xE1 disponible.'; end if;
  if p_zona is not null and not exists (select 1 from public.zonas z join public.noches n on n.local_id = z.local_id
      join public.matches m on m.noche_id = n.id where m.id = p_match and z.id = p_zona) then
    raise exception 'Zona no v\xE1lida.';
  end if;
  update public.matches set zona_a = case when a = u then p_zona else zona_a end,
                            zona_b = case when b = u then p_zona else zona_b end where id = p_match;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Seguridad \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.bloquear(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.bloqueos (de, a) values (privado.yo(), p_user) on conflict do nothing;
end $$;

create function public.mis_bloqueos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('user_id', b.a, 'nombre', p.nombre) order by b.creado desc), '[]')
  from public.bloqueos b join public.perfiles p on p.user_id = b.a where b.de = privado.yo();
$$;

create function public.desbloquear(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.bloqueos where de = privado.yo() and a = p_user;
$$;

create function public.denunciar(p_user uuid, p_motivo text, p_detalle text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; msj jsonb;
begin
  -- La \xFAltima noche que compartieron. Se puede denunciar tambi\xE9n al d\xEDa siguiente.
  select no.* into n from public.noches no
    join public.entradas x on x.noche_id = no.id and x.user_id = u and x.estado = 'usada'
    join public.entradas y on y.noche_id = no.id and y.user_id = p_user and y.estado = 'usada'
    where u <> p_user order by no.abre desc limit 1;
  if n.id is null then raise exception 'Solo puedes denunciar a personas de tu misma noche.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('mio', q.de = u, 'texto', q.texto, 'creado', q.creado) order by q.id), '[]') into msj from (
    select x.* from public.mensajes x join public.matches m on m.id = x.match_id
    where m.noche_id = n.id and m.a = least(u, p_user) and m.b = greatest(u, p_user) order by x.id desc limit 30) q;
  insert into public.denuncias (local_id, noche_id, de, sobre, motivo, detalle, mensajes)
    values (n.local_id, n.id, u, p_user, p_motivo, nullif(trim(p_detalle), ''), msj);
  insert into public.bloqueos (de, a) values (u, p_user) on conflict do nothing;
end $$;

create function public.pedir_ayuda(p_zona uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); l uuid; v uuid; z text;
begin
  select local_id into l from public.noches where id = e.noche_id;
  select nombre into z from public.zonas where id = p_zona and local_id = l;
  select id into v from public.ayudas where user_id = auth.uid() and noche_id = e.noche_id and estado = 'abierta';
  if v is not null then
    update public.ayudas set zona = coalesce(z, zona) where id = v;
  else
    insert into public.ayudas (local_id, noche_id, user_id, zona) values (l, e.noche_id, auth.uid(), z) returning id into v;
  end if;
  return v;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Carta, pedidos y pago \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function privado.promo_aplica(pr public.promociones, pd public.productos) returns boolean
language sql immutable set search_path = '' as $$
  select pr.local_id = pd.local_id and (pr.producto_id is null or pr.producto_id = pd.id)
     and (pr.categoria is null or pr.categoria = pd.categoria);
$$;

create function privado.descuento(pd public.productos) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(max(pr.descuento_pct), 0) from public.promociones pr
  where pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta and pr.descuento_pct > 0 and privado.promo_aplica(pr, pd);
$$;

create function privado.precio_final(pd public.productos) returns int
language sql stable security definer set search_path = '' as $$
  select round(pd.precio * (100 - privado.descuento(pd)) / 100.0)::int;
$$;

-- Cu\xE1ntas unidades se pueden preparar con el stock que no est\xE1 comprometido en pedidos abiertos.
create function privado.unidades(p_producto uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(min(floor(greatest(i.stock - coalesce((
      select sum(it.cantidad * r2.cantidad) from public.pedido_items it
      join public.pedidos pe on pe.id = it.pedido_id and pe.estado in ('invitacion','pagado','preparando','listo')
      join public.recetas r2 on r2.producto_id = it.producto_id and r2.insumo_id = i.id), 0), 0) / r.cantidad)), 999)::int
  from public.recetas r join public.insumos i on i.id = r.insumo_id where r.producto_id = p_producto;
$$;

create function public.carta(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'productos', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'nombre', p.nombre, 'descripcion', p.descripcion, 'categoria', p.categoria, 'con_alcohol', p.con_alcohol,
        'precio_lista', p.precio, 'precio', privado.precio_final(p),
        'disponible', not p.pausado and privado.unidades(p.id) > 0) order by p.categoria = 'Comida', p.categoria = 'Sin alcohol', p.categoria desc, p.nombre), '[]')
      from public.productos p where p.local_id = p_local and p.activo),
    'promociones', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', pr.id, 'tipo', pr.tipo, 'titulo', pr.titulo, 'descripcion', pr.descripcion, 'marca', pr.marca,
        'hasta', pr.hasta, 'descuento_pct', pr.descuento_pct, 'likes_bono', pr.likes_bono, 'promueve_alcohol', pr.promueve_alcohol) order by pr.hasta), '[]')
      from public.promociones pr where pr.local_id = p_local and pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta))
  where privado.yo() is not null;
$$;

create function privado.confirmar_pago(p_pago uuid, p_proveedor text, p_referencia text) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.pagos; pe public.pedidos; n public.noches;
begin
  select * into g from public.pagos where id = p_pago for update;
  if g.id is null then raise exception 'Pago no encontrado.'; end if;
  if g.estado <> 'pendiente' then return; end if; -- la pasarela puede avisar dos veces
  update public.pagos set estado = 'pagado', proveedor = p_proveedor, referencia = p_referencia where id = g.id;
  if g.entrada_id is not null then
    update public.entradas set estado = 'vigente' where id = g.entrada_id and estado = 'pendiente_pago';
  elsif g.pedido_id is not null then
    select * into pe from public.pedidos where id = g.pedido_id for update;
    select * into n from public.noches where id = pe.noche_id;
    if pe.estado = 'pendiente_pago' and privado.vigente(n) then
      update public.pedidos set estado = case when es_invitacion then 'invitacion' else 'pagado' end, pagado_en = now() where id = pe.id;
    else -- pag\xF3 cuando el pedido ya no se puede atender
      update public.pagos set estado = 'por_reembolsar' where id = g.id;
    end if;
  end if;
end $$;

-- Punto de entrada del webhook de la pasarela (Webpay, Mercado Pago). Solo service_role.
create function public.confirmar_pago(p_pago uuid, p_proveedor text, p_referencia text) returns void
language sql security definer set search_path = '' as $$ select privado.confirmar_pago(p_pago, p_proveedor, p_referencia) $$;

create function public.pagar_simulado(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select valor from privado.config where clave = 'pagos_simulados') is distinct from 'si' then
    raise exception 'El pago a\xFAn no est\xE1 habilitado en este local.';
  end if;
  if not exists (select 1 from public.pagos where id = p_pago and user_id = privado.yo()) then raise exception 'Pago no encontrado.'; end if;
  perform privado.confirmar_pago(p_pago, 'simulado', 'demo-' || p_pago);
end $$;

-- p_items: [{"producto_id": "...", "cantidad": 2}]
create function public.crear_pedido(p_items jsonb, p_match uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); u uuid := auth.uid(); n public.noches; est uuid;
  pd public.productos; it record; v_total int := 0; unidades int := 0; bono int := 0; ped uuid; cod int; pago uuid; otro uuid; op public.perfiles;
begin
  select * into n from public.noches where id = e.noche_id;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Agrega algo para pagar.'; end if;
  if p_match is not null then
    if not privado.match_vivo(p_match, u) then raise exception 'Este match ya no est\xE1 disponible.'; end if;
    select case when a = u then b else a end into otro from public.matches where id = p_match and noche_id = e.noche_id;
    if otro is null or (privado.adentro(otro)).noche_id is distinct from e.noche_id then raise exception 'Esa persona ya no est\xE1 en el local.'; end if;
    select * into op from public.perfiles where user_id = otro;
    if op.disponibilidad = 'No disponible por ahora' or 'Hoy no, gracias' = any(op.invitar) then
      raise exception '% no est\xE1 recibiendo invitaciones por ahora.', op.nombre;
    end if;
  end if;
  select s.id into est from public.estaciones s where s.local_id = n.local_id and s.activa
    order by (select count(*) from public.pedidos q where q.estacion_id = s.id and q.noche_id = n.id and q.estado in ('pagado','preparando')), s.nombre limit 1;
  if est is null then raise exception 'La barra no est\xE1 recibiendo pedidos ahora.'; end if;

  update public.noches set ultimo_codigo = ultimo_codigo + 1 where id = n.id returning ultimo_codigo into cod;
  insert into public.pedidos (codigo, local_id, noche_id, estacion_id, comprador, retira, match_id, es_invitacion, estado, total)
    values (cod, n.local_id, n.id, est, u, coalesce(otro, u), p_match, p_match is not null, 'pendiente_pago', 0) returning id into ped;

  for it in select (x->>'producto_id')::uuid as producto_id, sum((x->>'cantidad')::int)::int as cantidad
            from jsonb_array_elements(p_items) x group by 1 loop
    if it.cantidad is null or it.cantidad not between 1 and 10 then raise exception 'Puedes pedir entre 1 y 10 de cada producto.'; end if;
    select * into pd from public.productos where id = it.producto_id and local_id = n.local_id and activo;
    if pd.id is null then raise exception 'Uno de los productos ya no est\xE1 en la carta.'; end if;
    if pd.pausado or privado.unidades(pd.id) < it.cantidad then raise exception 'No queda suficiente % por ahora.', pd.nombre; end if;
    if pd.con_alcohol and e.alcohol_bloqueado then raise exception 'La barra paus\xF3 la venta de alcohol para ti esta noche. Puedes pedir agua o algo sin alcohol.'; end if;
    if otro is not null and cardinality(op.invitar) > 0 and not ('Un trago' = any(op.invitar) or (not pd.con_alcohol and 'Algo sin alcohol' = any(op.invitar))) then
      raise exception '% prefiere otro tipo de invitaci\xF3n.', op.nombre;
    end if;
    insert into public.pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio)
      values (ped, pd.id, pd.nombre, pd.con_alcohol, it.cantidad, pd.precio, privado.precio_final(pd));
    v_total := v_total + it.cantidad * privado.precio_final(pd);
    unidades := unidades + it.cantidad;
    -- Un solo bono por pedido, el mejor. Nunca por un producto con alcohol.
    if not pd.con_alcohol then
      bono := greatest(bono, coalesce((select max(pr.likes_bono) from public.promociones pr
        where pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta and privado.promo_aplica(pr, pd)), 0));
    end if;
  end loop;
  -- Todas las recetas juntas pueden pedir m\xE1s de un insumo que cada producto por separado.
  if exists (select 1 from (select r.insumo_id, sum(i.cantidad * r.cantidad) as pide from public.pedido_items i
        join public.recetas r on r.producto_id = i.producto_id where i.pedido_id = ped group by 1) q
      join public.insumos s on s.id = q.insumo_id
      where s.stock - coalesce((select sum(i2.cantidad * r2.cantidad) from public.pedido_items i2
        join public.pedidos p2 on p2.id = i2.pedido_id and p2.estado in ('invitacion','pagado','preparando','listo')
        join public.recetas r2 on r2.producto_id = i2.producto_id and r2.insumo_id = s.id), 0) < q.pide) then
    raise exception 'No queda stock para todo el pedido. Prueba con menos unidades.';
  end if;
  if p_match is not null and unidades <> 1 then raise exception 'Una invitaci\xF3n es de un solo producto.'; end if;

  update public.pedidos p set total = v_total, likes_bono = bono where p.id = ped;
  insert into public.pagos (local_id, user_id, pedido_id, monto) values (n.local_id, u, ped, v_total) returning id into pago;
  if v_total = 0 then perform privado.confirmar_pago(pago, 'sin_costo', null); end if;
  return jsonb_build_object('pedido_id', ped, 'pago_id', pago, 'monto', v_total);
end $$;

create function public.responder_invitacion(p_pedido uuid, p_acepta boolean, p_producto uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro(); pe public.pedidos; pd public.productos; it public.pedido_items;
begin
  select * into pe from public.pedidos where id = p_pedido and retira = auth.uid() and es_invitacion and estado = 'invitacion' for update;
  if pe.id is null then raise exception 'Esa invitaci\xF3n ya no est\xE1 disponible.'; end if;
  if not p_acepta then
    update public.pedidos set estado = 'anulado', motivo = 'Invitaci\xF3n no aceptada' where id = pe.id;
    update public.pagos set estado = 'por_reembolsar' where pedido_id = pe.id and estado = 'pagado';
    return;
  end if;
  select * into it from public.pedido_items where pedido_id = pe.id;
  if p_producto is not null and p_producto is distinct from it.producto_id then
    select * into pd from public.productos where id = p_producto and local_id = pe.local_id and activo and not pausado;
    if pd.id is null or privado.unidades(pd.id) < 1 then raise exception 'Ese producto no est\xE1 disponible.'; end if;
    if privado.precio_final(pd) > pe.total then raise exception 'Elige algo de hasta el valor de la invitaci\xF3n.'; end if;
    update public.pedido_items set producto_id = pd.id, nombre = pd.nombre, con_alcohol = pd.con_alcohol, precio_lista = pd.precio, precio = pe.total where id = it.id
      returning * into it;
    update public.pedidos set likes_bono = 0 where id = pe.id;
  end if;
  if it.con_alcohol and e.alcohol_bloqueado then raise exception 'La barra paus\xF3 la venta de alcohol para ti esta noche. Elige algo sin alcohol.'; end if;
  update public.pedidos set estado = 'pagado' where id = pe.id;
end $$;

create function public.mis_pedidos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'codigo', p.codigo, 'estado', p.estado, 'total', p.total, 'es_invitacion', p.es_invitacion,
      'soy_quien_retira', p.retira = yo.id, 'comprador', c.nombre, 'invitado', r.nombre,
      'estacion', s.nombre, 'likes_dados', case when p.retira = yo.id then p.likes_dados end, 'motivo', p.motivo,
      'reembolso', case when p.comprador = yo.id then (select g.estado from public.pagos g where g.pedido_id = p.id and g.estado in ('por_reembolsar','reembolsado') limit 1) end,
      'creado', p.creado,
      'items', (select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio)) from public.pedido_items i where i.pedido_id = p.id)
    ) order by p.creado desc), '[]')
  from (select privado.yo() as id) yo
  join public.pedidos p on yo.id in (p.comprador, p.retira)
  left join public.perfiles c on c.user_id = p.comprador
  left join public.perfiles r on r.user_id = p.retira
  left join public.estaciones s on s.id = p.estacion_id
  where p.estado <> 'pendiente_pago' and p.creado > now() - interval '36 hours';
$$;

-- QR de retiro: firmado, solo cuando est\xE1 listo, y sirve una sola vez (el pedido cambia de estado al leerlo).
create function public.qr_retiro(p_pedido uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare p public.pedidos; t text;
begin
  select * into p from public.pedidos where id = p_pedido and retira = privado.yo() and estado = 'listo';
  if p.id is null then raise exception 'El c\xF3digo aparece cuando el pedido est\xE1 listo.'; end if;
  t := 'DP1.' || p.id || '.' || p.retiro_nonce;
  return t || '.' || privado.firmar(t);
end $$;

-- Desvelo \xB7 API del portal: puerta, espejo, barra, inventario, moderaci\xF3n y cierre.

create extension if not exists btree_gist with schema extensions;
alter table public.noches add constraint noches_sin_traslape
  exclude using gist (local_id extensions.gist_uuid_ops with =, tstzrange(abre, cierra) with &&) where (cerrada_en is null);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Puerta \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function privado.leer_qr_entrada(p_qr text) returns public.entradas
language plpgsql stable security definer set search_path = '' as $$
declare p text[] := string_to_array(trim(coalesce(p_qr, '')), '.'); e public.entradas; ahora bigint := floor(extract(epoch from now()) / 30);
begin
  if cardinality(p) <> 4 or p[1] <> 'DE1' or p[2] !~ '^[0-9a-f-]{36}$' or p[3] !~ '^[0-9]{1,12}$'
     or p[4] <> privado.firmar(p[1] || '.' || p[2] || '.' || p[3]) then
    raise exception 'Este c\xF3digo no es una entrada de Desvelo.';
  end if;
  if ahora - p[3]::bigint not between 0 and 1 then
    raise exception 'El c\xF3digo venci\xF3. Pide que lo muestre en la app, no en una captura.';
  end if;
  select * into e from public.entradas where id = p[2]::uuid;
  if e.id is null or e.user_id is null then raise exception 'La entrada ya no existe.'; end if;
  return e;
end $$;

create function public.puerta_escanear(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.leer_qr_entrada(p_qr); n public.noches; pf public.perfiles; l public.locales;
begin
  select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La entrada es para otra noche: %.', n.nombre; end if;
  if e.estado = 'usada' then
    raise exception 'Esta entrada ya se us\xF3 a las %.', to_char(e.ingreso_en at time zone 'America/Santiago', 'HH24:MI');
  end if;
  if e.estado <> 'vigente' then raise exception 'La entrada no est\xE1 pagada.'; end if;
  update public.entradas set escaneada_en = now() where id = e.id;
  select * into pf from public.perfiles where user_id = e.user_id;
  select * into l from public.locales where id = n.local_id;
  return jsonb_build_object('entrada_id', e.id, 'nombre', pf.nombre, 'tipo', e.tipo, 'nacimiento', pf.nacimiento,
    'nacido_hasta', ((now() at time zone l.zona_horaria)::date - interval '18 years')::date,
    'suspendido', privado.suspendido(n.local_id, e.user_id));
end $$;

create function public.puerta_confirmar(p_entrada uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas; n public.noches; l public.locales; dentro int; k int;
begin
  select * into e from public.entradas where id = p_entrada for update;
  select * into n from public.noches where id = e.noche_id for update; -- serializa el aforo
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no est\xE1 abierta.'; end if;
  if e.estado <> 'vigente' then raise exception 'Esta entrada ya se us\xF3.'; end if;
  if e.escaneada_en is null or e.escaneada_en < now() - interval '10 minutes' then raise exception 'Vuelve a escanear la entrada.'; end if;
  select * into l from public.locales where id = n.local_id;
  select count(*) into dentro from public.entradas where noche_id = n.id and estado = 'usada';
  if dentro >= l.aforo then raise exception 'El local lleg\xF3 a su aforo m\xE1ximo.'; end if;
  update public.entradas set estado = 'usada', ingreso_en = now(), ingreso_por = auth.uid() where id = e.id;
  select ingreso into k from public.reglas_likes where local_id = n.local_id;
  insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad) values (n.id, e.user_id, 'ingreso', k);
  return jsonb_build_object('nombre', (select nombre from public.perfiles where user_id = e.user_id), 'likes', k, 'ingresados', dentro + 1);
end $$;

create function public.puerta_rechazar(p_entrada uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare l uuid;
begin
  select n.local_id into l from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada;
  perform privado.exigir_rol(l, 'recepcion', 'admin');
  insert into public.rechazos_puerta (entrada_id, motivo, por) values (p_entrada, p_motivo, auth.uid());
  update public.entradas set escaneada_en = null where id = p_entrada;
end $$;

create function public.puerta_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  return jsonb_build_object('noche', n.nombre, 'cierra', n.cierra,
    'aforo', (select aforo from public.locales where id = p_local),
    'ingresados', (select count(*) from public.entradas where noche_id = n.id and estado = 'usada'),
    'por_llegar', (select count(*) from public.entradas where noche_id = n.id and estado = 'vigente'),
    'con_espejo', (select count(*) from public.fotos where noche_id = n.id and tipo = 'espejo' and retirada_en is null));
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Espejo (t\xF3tem) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.espejo_iniciar(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.leer_qr_entrada(p_qr); n public.noches; s uuid; r public.reglas_likes;
begin
  select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'totem', 'admin');
  if e.estado <> 'usada' or not privado.vigente(n) then raise exception 'Primero pasa por recepci\xF3n.'; end if;
  select * into r from public.reglas_likes where local_id = n.local_id;
  insert into privado.espejo_sesiones (entrada_id) values (e.id) returning id into s;
  return jsonb_build_object('sesion', s, 'carpeta', 'espejo/' || n.id || '/' || s,
    'nombre', (select nombre from public.perfiles where user_id = e.user_id),
    'texto', privado.texto_consentimiento('espejo'),
    'likes', case when exists (select 1 from public.likes_movimientos where noche_id = n.id and user_id = e.user_id and tipo = 'espejo') then 0 else r.espejo end);
end $$;

create function privado.sesion_espejo_abierta(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.espejo_sesiones s join public.entradas e on e.id = s.entrada_id join public.noches n on n.id = e.noche_id
    where p_ruta like 'espejo/' || n.id || '/' || s.id || '/%' and not s.usada and s.creado > now() - interval '10 minutes'
      and privado.tiene_rol(n.local_id, 'totem', 'admin'));
$$;

create function public.espejo_publicar(p_sesion uuid, p_ruta text, p_visibilidad text, p_acepto boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s privado.espejo_sesiones; e public.entradas; n public.noches; k int := 0;
begin
  select * into s from privado.espejo_sesiones where id = p_sesion for update;
  select * into e from public.entradas where id = s.entrada_id for update;
  select * into n from public.noches where id = e.noche_id;
  perform privado.exigir_rol(n.local_id, 'totem', 'admin');
  if s.usada or not privado.sesion_espejo_abierta(p_ruta) or not privado.vigente(n) then raise exception 'La sesi\xF3n venci\xF3. Escanea tu entrada otra vez.'; end if;
  if p_acepto is not true then raise exception 'Falta tu consentimiento para publicar la foto.'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'fotos' and name = p_ruta) then raise exception 'La foto no termin\xF3 de subir.'; end if;
  update privado.espejo_sesiones set usada = true where id = s.id;
  update public.consentimientos set revocado_en = now() where user_id = e.user_id and tipo = 'espejo' and revocado_en is null;
  insert into public.consentimientos (user_id, tipo, texto) values (e.user_id, 'espejo', privado.texto_consentimiento('espejo'));
  update public.fotos set retirada_en = now() where user_id = e.user_id and noche_id = n.id and tipo = 'espejo' and retirada_en is null;
  -- Se toma en el t\xF3tem, con el staff al lado: queda aprobada y como primera foto.
  insert into public.fotos (user_id, tipo, noche_id, ruta, estado, visibilidad) values (e.user_id, 'espejo', n.id, p_ruta, 'aprobada', p_visibilidad);
  if not exists (select 1 from public.likes_movimientos where noche_id = n.id and user_id = e.user_id and tipo = 'espejo') then
    select espejo into k from public.reglas_likes where local_id = n.local_id;
    insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad) values (n.id, e.user_id, 'espejo', k);
  end if;
  return jsonb_build_object('likes', k);
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Barra \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.barra_cola(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'barra', 'admin');
  return jsonb_build_object('noche', n.nombre,
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'codigo', p.codigo, 'estado', p.estado, 'estacion_id', p.estacion_id, 'cliente', c.nombre,
        'desde', coalesce(p.pagado_en, p.creado), 'con_alcohol', (select bool_or(con_alcohol) from public.pedido_items where pedido_id = p.id),
        'items', (select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad) order by i.id) from public.pedido_items i where i.pedido_id = p.id)
      ) order by p.pagado_en), '[]')
      from public.pedidos p left join public.perfiles c on c.user_id = p.retira
      where p.noche_id = n.id and p.estado in ('pagado','preparando','listo')),
    'bajo_minimo', (select coalesce(jsonb_agg(i.nombre order by i.nombre), '[]') from public.insumos i where i.local_id = p_local and i.stock < i.minimo));
end $$;

create function public.barra_avanzar(p_pedido uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado = 'pagado' then
    update public.pedidos set estado = 'preparando' where id = p.id; return 'preparando';
  elsif p.estado = 'preparando' then
    update public.pedidos set estado = 'listo', listo_en = now() where id = p.id; return 'listo';
  end if;
  raise exception 'Este pedido no se puede avanzar. Para entregarlo, escanea el QR de retiro.';
end $$;

-- Un escaneo hace todo: valida a la persona, entrega, da los likes y descuenta inventario.
create function public.barra_entregar(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q text[] := string_to_array(trim(coalesce(p_qr, '')), '.'); p public.pedidos; r public.reglas_likes; ganados int; k int := 0; con_receta record;
begin
  if cardinality(q) <> 4 or q[1] <> 'DP1' or q[2] !~ '^[0-9a-f-]{36}$' or q[4] <> privado.firmar(q[1] || '.' || q[2] || '.' || q[3]) then
    raise exception 'Este c\xF3digo no es de un pedido de Desvelo.';
  end if;
  select * into p from public.pedidos where id = q[2]::uuid for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.retiro_nonce <> q[3] then raise exception 'Este c\xF3digo ya no es v\xE1lido.'; end if;
  if p.estado = 'entregado' then
    raise exception 'El pedido #% ya se entreg\xF3 a las %.', p.codigo, to_char(p.entregado_en at time zone 'America/Santiago', 'HH24:MI');
  end if;
  if p.estado <> 'listo' then raise exception 'El pedido #% no est\xE1 listo para retirar.', p.codigo; end if;

  if p.retira is not null then
    perform 1 from public.entradas where noche_id = p.noche_id and user_id = p.retira for update;
    select * into r from public.reglas_likes where local_id = p.local_id;
    select coalesce(sum(cantidad), 0) into ganados from public.likes_movimientos where noche_id = p.noche_id and user_id = p.retira and tipo = 'pedido';
    k := greatest(least(r.pedido + p.likes_bono, r.tope - ganados), 0); -- por pedido, nunca por unidad ni por alcohol
    insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad, ref) values (p.noche_id, p.retira, 'pedido', k, p.id);
  end if;

  for con_receta in select rc.insumo_id, sum(i.cantidad * rc.cantidad) as usa from public.pedido_items i
      join public.recetas rc on rc.producto_id = i.producto_id where i.pedido_id = p.id group by 1 order by 1 loop
    update public.insumos set stock = stock - con_receta.usa where id = con_receta.insumo_id;
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, pedido_id, por)
      values (con_receta.insumo_id, p.noche_id, 'venta', -con_receta.usa, p.id, auth.uid());
  end loop;

  update public.pedidos set estado = 'entregado', entregado_en = now(), entregado_por = auth.uid(), likes_dados = k where id = p.id;
  return jsonb_build_object('codigo', p.codigo, 'cliente', (select nombre from public.perfiles where user_id = p.retira), 'likes', k,
    'items', (select jsonb_agg(jsonb_build_object('nombre', nombre, 'cantidad', cantidad)) from public.pedido_items where pedido_id = p.id));
end $$;

create function public.barra_rechazar(p_pedido uuid, p_motivo text, p_bloquear_alcohol boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado not in ('pagado','preparando','listo') then raise exception 'Este pedido ya est\xE1 cerrado.'; end if;
  if length(trim(coalesce(p_motivo, ''))) = 0 then raise exception 'Indica el motivo.'; end if;
  update public.pedidos set estado = 'rechazado', motivo = trim(p_motivo) where id = p.id;
  update public.pagos set estado = 'por_reembolsar' where pedido_id = p.id and estado = 'pagado' and monto > 0;
  if p_bloquear_alcohol then -- Ley 19.925, art. 41. No pierde los likes que ya tiene.
    update public.entradas set alcohol_bloqueado = true where noche_id = p.noche_id and user_id = p.retira;
  end if;
end $$;

create function public.pausar_producto(p_producto uuid, p_pausado boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.productos where id = p_producto), 'barra', 'admin');
  update public.productos set pausado = p_pausado where id = p_producto;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Inventario \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.mover_insumo(p_insumo uuid, p_motivo text, p_delta numeric, p_nota text default null) returns numeric
language plpgsql security definer set search_path = '' as $$
declare i public.insumos;
begin
  select * into i from public.insumos where id = p_insumo for update;
  perform privado.exigir_rol(i.local_id, 'admin');
  if p_motivo not in ('compra','merma','ajuste') then raise exception 'Motivo no v\xE1lido.'; end if;
  if p_delta is null or p_delta = 0 or (p_motivo = 'compra' and p_delta < 0) or (p_motivo = 'merma' and p_delta > 0) then
    raise exception 'La cantidad no corresponde al motivo.';
  end if;
  insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por)
    values (i.id, (privado.noche_vigente(i.local_id)).id, p_motivo, p_delta, nullif(trim(p_nota), ''), auth.uid());
  update public.insumos set stock = stock + p_delta where id = i.id returning stock into i.stock;
  return i.stock;
end $$;

create function public.inventario(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := (privado.noche_vigente(p_local)).id;
begin
  perform privado.exigir_rol(p_local, 'admin', 'barra');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'nombre', i.nombre, 'unidad', i.unidad, 'stock', i.stock, 'minimo', i.minimo,
      'usado', coalesce((select -sum(m.delta) from public.inventario_movimientos m where m.insumo_id = i.id and m.noche_id = n and m.motivo = 'venta'), 0)) order by i.nombre), '[]')
    from public.insumos i where i.local_id = p_local);
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Seguridad y moderaci\xF3n \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.ayudas_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nombre', p.nombre, 'zona', a.zona, 'estado', a.estado, 'creado', a.creado)
      order by a.estado, a.creado desc), '[]')
    from public.ayudas a left join public.perfiles p on p.user_id = a.user_id
    where a.local_id = p_local and (a.estado = 'abierta' or a.creado > now() - interval '12 hours'));
end $$;

create function public.atender_ayuda(p_ayuda uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.ayudas where id = p_ayuda), 'seguridad', 'admin');
  update public.ayudas set estado = 'atendida', atendida_por = auth.uid() where id = p_ayuda;
end $$;

create function public.moderacion(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return jsonb_build_object(
    'denuncias', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'motivo', d.motivo, 'detalle', d.detalle, 'mensajes', d.mensajes,
        'estado', d.estado, 'creado', d.creado, 'noche', n.nombre, 'de', de.nombre, 'sobre', so.nombre,
        'suspendido', d.sobre is not null and privado.suspendido(p_local, d.sobre),
        'fotos', case when d.estado = 'abierta' then (select coalesce(jsonb_agg(f.ruta), '[]') from public.fotos f where f.user_id = d.sobre
            and (f.tipo = 'galeria' or f.noche_id = d.noche_id)) else '[]' end)
        order by d.estado = 'abierta' desc, d.creado desc), '[]')
      from public.denuncias d join public.noches n on n.id = d.noche_id
      left join public.perfiles de on de.user_id = d.de left join public.perfiles so on so.user_id = d.sobre
      where d.local_id = p_local and (d.estado = 'abierta' or d.creado > now() - interval '30 days')),
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'ruta', f.ruta, 'nombre', p.nombre) order by f.creado), '[]')
      from public.fotos f join public.perfiles p on p.user_id = f.user_id
      where f.tipo = 'galeria' and f.estado = 'pendiente' and f.retirada_en is null
        and exists (select 1 from public.entradas e join public.noches n on n.id = e.noche_id where e.user_id = f.user_id and n.local_id = p_local)));
end $$;

create function public.resolver_denuncia(p_denuncia uuid, p_suspender boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia for update;
  perform privado.exigir_rol(d.local_id, 'admin');
  update public.denuncias set estado = case when p_suspender then 'suspendida' else 'descartada' end, resuelta_por = auth.uid() where id = d.id;
  if p_suspender and d.sobre is not null then
    insert into public.suspensiones (local_id, user_id) values (d.local_id, d.sobre) on conflict do nothing;
  end if;
end $$;

create function public.levantar_suspension(p_denuncia uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia;
  perform privado.exigir_rol(d.local_id, 'admin');
  delete from public.suspensiones where local_id = d.local_id and user_id = d.sobre;
end $$;

create function public.moderar_foto(p_foto uuid, p_aprobar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.fotos;
begin
  select * into f from public.fotos where id = p_foto for update;
  if not exists (select 1 from public.entradas e join public.noches n on n.id = e.noche_id where e.user_id = f.user_id and privado.tiene_rol(n.local_id, 'admin')) then
    raise exception 'Tu rol no permite hacer esto.';
  end if;
  update public.fotos set estado = case when p_aprobar then 'aprobada' else 'rechazada' end where id = f.id and estado = 'pendiente' and tipo = 'galeria';
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Resumen, reembolsos y cierre \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.resumen_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  return jsonb_build_object(
    'ingresados', (select count(*) from public.entradas where noche_id = n.id and estado = 'usada'),
    'aforo', (select aforo from public.locales where id = n.local_id),
    'ventas_barra', (select coalesce(sum(g.monto), 0) from public.pagos g join public.pedidos p on p.id = g.pedido_id where p.noche_id = n.id and g.estado = 'pagado'),
    'ventas_entradas', (select coalesce(sum(g.monto), 0) from public.pagos g join public.entradas e on e.id = g.entrada_id where e.noche_id = n.id and g.estado = 'pagado'),
    'pedidos', (select count(*) from public.pedidos where noche_id = n.id and estado = 'entregado'),
    'espera_min', (select round((avg(extract(epoch from listo_en - pagado_en)) / 60)::numeric, 1) from public.pedidos where noche_id = n.id and listo_en is not null),
    'matches', (select count(*) from public.matches where noche_id = n.id),
    'likes', (select count(*) from public.likes where noche_id = n.id),
    'con_espejo', (select count(*) from public.likes_movimientos where noche_id = n.id and tipo = 'espejo'),
    'denuncias', (select count(*) from public.denuncias where local_id = n.local_id and estado = 'abierta'),
    'ayudas', (select count(*) from public.ayudas where local_id = n.local_id and estado = 'abierta'),
    'fotos_pendientes', jsonb_array_length(public.moderacion(n.local_id)->'fotos'),
    'top', (select coalesce(jsonb_agg(t), '[]') from (select i.nombre, sum(i.cantidad)::int as unidades, sum(i.cantidad * i.precio)::int as venta
        from public.pedido_items i join public.pedidos p on p.id = i.pedido_id where p.noche_id = n.id and p.estado = 'entregado'
        group by i.nombre order by 2 desc, 1 limit 6) t));
end $$;

create function public.reembolsos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'monto', g.monto, 'estado', g.estado, 'proveedor', g.proveedor, 'referencia', g.referencia,
      'codigo', p.codigo, 'motivo', p.motivo, 'nombre', pf.nombre, 'creado', g.creado) order by g.estado, g.creado desc), '[]')
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.perfiles pf on pf.user_id = g.user_id
    where g.local_id = p_local and (g.estado = 'por_reembolsar' or (g.estado = 'reembolsado' and g.creado > now() - interval '30 days')));
end $$;

create function public.marcar_reembolsado(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.pagos where id = p_pago), 'admin');
  update public.pagos set estado = 'reembolsado' where id = p_pago and estado = 'por_reembolsar';
end $$;

create function privado.cerrar(p_noche uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.noches set cerrada_en = now() where id = p_noche and cerrada_en is null;
  if not found then return; end if;
  update public.pagos g set estado = 'por_reembolsar' from public.pedidos p
    where g.pedido_id = p.id and p.noche_id = p_noche and p.estado in ('invitacion','pagado','preparando','listo') and g.estado = 'pagado' and g.monto > 0;
  update public.pedidos set estado = 'anulado', motivo = 'El local cerr\xF3 antes del retiro'
    where noche_id = p_noche and estado in ('pendiente_pago','invitacion','pagado','preparando','listo');
end $$;

create function public.cerrar_noche(p_noche uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin');
  perform privado.cerrar(p_noche);
end $$;

-- Tareas programadas (service_role): cerrar noches vencidas y borrar archivos.
create function public.tarea_cerrar_vencidas() returns int
language plpgsql security definer set search_path = '' as $$
declare n uuid; k int := 0;
begin
  for n in select id from public.noches where cerrada_en is null and cierra <= now() loop
    perform privado.cerrar(n); k := k + 1;
  end loop;
  delete from privado.espejo_sesiones where creado < now() - interval '1 day';
  return k;
end $$;

-- Fotos del espejo de noches cerradas, retiradas o rechazadas. Con denuncia abierta se guardan hasta 7 d\xEDas.
create function public.tarea_fotos_por_borrar() returns setof public.fotos
language sql stable security definer set search_path = '' as $$
  select f.* from public.fotos f left join public.noches n on n.id = f.noche_id
  where (f.retirada_en is not null or f.estado = 'rechazada'
         or (f.tipo = 'espejo' and (n.id is null or n.cerrada_en is not null or n.cierra <= now())))
    and not exists (select 1 from public.denuncias d where d.sobre = f.user_id and d.estado = 'abierta' and d.creado > now() - interval '7 days'
      and (f.tipo = 'galeria' or d.noche_id = f.noche_id))
  limit 500;
$$;

-- Desvelo \xB7 permisos. Por defecto nadie lee ni escribe nada; aqu\xED est\xE1 todo lo que s\xED.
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

-- \u2500\u2500 Asistente: solo lo propio \u2500\u2500
grant select on public.perfiles, public.fotos, public.consentimientos, public.entradas, public.matches, public.mensajes, public.pedidos, public.ayudas to authenticated;
create policy propio on public.perfiles for select to authenticated using (user_id = auth.uid());
create policy propias on public.fotos for select to authenticated using (user_id = auth.uid());
create policy propios on public.consentimientos for select to authenticated using (user_id = auth.uid());
create policy propias on public.entradas for select to authenticated using (user_id = auth.uid());
create policy participo on public.matches for select to authenticated using (auth.uid() in (a, b) and privado.match_vivo(id, auth.uid()));
create policy participo on public.mensajes for select to authenticated using (privado.match_vivo(match_id, auth.uid()));
create policy mios on public.pedidos for select to authenticated using (auth.uid() in (comprador, retira));

-- \u2500\u2500 Equipo del local \u2500\u2500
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

-- El stock solo cambia con mover_insumo() o al entregar un pedido, as\xED queda registro.
grant insert (local_id, nombre, unidad, minimo), update (nombre, minimo), delete on public.insumos to authenticated;
create policy equipo_ve on public.insumos for select to authenticated using (privado.tiene_rol(local_id, 'admin', 'barra'));
create policy admin on public.insumos for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));

grant insert, update, delete on public.recetas to authenticated;
create policy admin on public.recetas for all to authenticated
  using (exists (select 1 from public.productos p where p.id = producto_id and privado.tiene_rol(p.local_id, 'admin')))
  with check (exists (select 1 from public.productos p join public.insumos i on i.local_id = p.local_id
    where p.id = producto_id and i.id = insumo_id and privado.tiene_rol(p.local_id, 'admin')));

-- \u2500\u2500 Archivos: bucket privado, siempre con URL firmada de corta duraci\xF3n \u2500\u2500
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
create policy "fotos: ver" on storage.objects for select to authenticated using (bucket_id = 'fotos' and privado.puede_ver_foto(name));
create policy "fotos: subir galer\xEDa propia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'galeria' and (storage.foldername(name))[2] = auth.uid()::text);
create policy "fotos: subir desde el espejo" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and privado.sesion_espejo_abierta(name));

-- \u2500\u2500 Tiempo real \u2500\u2500
alter publication supabase_realtime add table public.entradas, public.matches, public.mensajes, public.pedidos, public.ayudas;

-- Desvelo \xB7 acceso web por QR. Cada local tiene un c\xF3digo p\xFAblico y corto para su afiche: <app>/l/<c\xF3digo>.
-- El c\xF3digo solo muestra las noches publicadas. No da entrada ni modo noche: eso sigue siendo de la puerta.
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

-- Lo \xFAnico que se puede consultar sin sesi\xF3n.
create function public.local_por_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion,
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'precio', n.precio_entrada) order by n.abre), '[]')
      from (select * from public.noches where local_id = l.id and cerrada_en is null and cierra > now() order by abre limit 3) n))
  from public.locales l where l.codigo = lower(trim(p_codigo));
$$;
revoke execute on function public.local_por_codigo(text) from public;
grant execute on function public.local_por_codigo(text) to anon, authenticated;

-- Igual que antes, m\xE1s el c\xF3digo del local para mostrar primero las noches del QR escaneado.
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

-- Desvelo \xB7 lo necesario para funcionar publicado.



-- El perfil de asistente exige un tel\xE9fono confirmado. Sin esto, con un correo cualquiera se podr\xEDan
-- crear cuentas sin l\xEDmite y saltarse un bloqueo o una suspensi\xF3n.
create function privado.exigir_telefono() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users where id = new.user_id and phone_confirmed_at is not null) then
    raise exception 'Primero confirma tu tel\xE9fono.';
  end if;
  return new;
end $$;
create trigger exigir_telefono before insert on public.perfiles for each row execute function privado.exigir_telefono();

-- Cada 10 minutos: cierra las noches vencidas aqu\xED mismo y pide al portal que borre los archivos de fotos.
-- Sin direcci\xF3n configurada (desarrollo) solo hace lo primero.
create function privado.tarea_periodica() returns void
language plpgsql security definer set search_path = '' as $$
declare url text; secreto text; pedido bigint;
begin
  perform public.tarea_cerrar_vencidas();
  delete from cron.job_run_details where end_time < now() - interval '7 days';
  select valor into url from privado.config where clave = 'portal_url';
  select valor into secreto from privado.config where clave = 'cron_secreto';
  if url is null or secreto is null then return; end if;
  pedido := net.http_get(url := url || '/api/tareas', headers := jsonb_build_object('Authorization', 'Bearer ' || secreto), timeout_milliseconds := 30000);
  insert into privado.config values ('tarea_pedido', pedido::text) on conflict (clave) do update set valor = excluded.valor;
end $$;

-- Las usa scripts/publicar.mjs con la clave secreta. Nadie m\xE1s puede llamarlas.
create function public.configurar_publicacion(p_portal text, p_secreto text, p_pagos_simulados boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_portal !~ '^https?://[^/]+$' or length(p_secreto) < 24 then raise exception 'Direcci\xF3n o secreto no v\xE1lidos.'; end if;
  insert into privado.config values ('portal_url', p_portal), ('cron_secreto', p_secreto), ('pagos_simulados', case when p_pagos_simulados then 'si' else 'no' end)
    on conflict (clave) do update set valor = excluded.valor;
  perform privado.tarea_periodica();
end $$;
create function public.estado_publicacion() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pagos_simulados', (select valor = 'si' from privado.config where clave = 'pagos_simulados'),
    'portal', (select valor from privado.config where clave = 'portal_url'),
    'programada', exists (select 1 from cron.job where jobname = 'desvelo-tareas' and active),
    'respuesta', (select r.status_code from net._http_response r join privado.config c on c.clave = 'tarea_pedido' and c.valor = r.id::text),
    'cuentas_demo', (select count(*) from auth.users where email like '%@clubdemo.test' or phone ~ '^569000000[0-9]{2}$'));
$$;
revoke execute on function privado.exigir_telefono(), privado.tarea_periodica(), public.configurar_publicacion(text, text, boolean), public.estado_publicacion() from public, anon, authenticated;
grant execute on function public.configurar_publicacion(text, text, boolean), public.estado_publicacion() to service_role;

select cron.schedule('desvelo-tareas', '*/10 * * * *', 'select privado.tarea_periodica()');

-- Desvelo \xB7 noche de prueba: personas sin la app, venta manual, resultados y caja.

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Personas que entran sin la app \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.conteo_puerta (
  id bigint generated always as identity primary key,
  noche_id uuid not null references public.noches on delete cascade,
  delta int not null check (delta in (1, -1)), -- -1 corrige un toque de m\xE1s
  por uuid references auth.users on delete set null,
  creado timestamptz not null default now()
);
create index on public.conteo_puerta (noche_id);
alter table public.conteo_puerta enable row level security; -- solo se toca con puerta_sin_app()

create function privado.sin_app(p_noche uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(delta), 0)::int from public.conteo_puerta where noche_id = p_noche;
$$;
create function privado.con_app(p_noche uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.entradas where noche_id = p_noche and estado = 'usada';
$$;

create function public.puerta_sin_app(p_local uuid, p_corregir boolean default false) returns int
language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  perform 1 from public.noches where id = n.id for update; -- serializa el aforo
  if p_corregir and privado.sin_app(n.id) < 1 then raise exception 'No hay personas sin la app para descontar.'; end if;
  if not p_corregir and privado.con_app(n.id) + privado.sin_app(n.id) >= (select aforo from public.locales where id = p_local) then
    raise exception 'El local lleg\xF3 a su aforo m\xE1ximo.';
  end if;
  insert into public.conteo_puerta (noche_id, delta, por) values (n.id, case when p_corregir then -1 else 1 end, auth.uid());
  return privado.sin_app(n.id);
end $$;

-- Igual que antes, pero el aforo suma a quienes entraron sin la app.
create or replace function public.puerta_confirmar(p_entrada uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entradas; n public.noches; l public.locales; dentro int; k int;
begin
  select * into e from public.entradas where id = p_entrada for update;
  select * into n from public.noches where id = e.noche_id for update; -- serializa el aforo
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no est\xE1 abierta.'; end if;
  if e.estado <> 'vigente' then raise exception 'Esta entrada ya se us\xF3.'; end if;
  if e.escaneada_en is null or e.escaneada_en < now() - interval '10 minutes' then raise exception 'Vuelve a escanear la entrada.'; end if;
  select * into l from public.locales where id = n.local_id;
  dentro := privado.con_app(n.id) + privado.sin_app(n.id);
  if dentro >= l.aforo then raise exception 'El local lleg\xF3 a su aforo m\xE1ximo.'; end if;
  update public.entradas set estado = 'usada', ingreso_en = now(), ingreso_por = auth.uid() where id = e.id;
  select ingreso into k from public.reglas_likes where local_id = n.local_id;
  insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad) values (n.id, e.user_id, 'ingreso', k);
  return jsonb_build_object('nombre', (select nombre from public.perfiles where user_id = e.user_id), 'likes', k, 'ingresados', dentro + 1);
end $$;

create or replace function public.puerta_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  return jsonb_build_object('noche', n.nombre, 'cierra', n.cierra,
    'aforo', (select aforo from public.locales where id = p_local),
    'ingresados', privado.con_app(n.id) + privado.sin_app(n.id), 'sin_app', privado.sin_app(n.id),
    'por_llegar', (select count(*) from public.entradas where noche_id = n.id and estado = 'vigente'),
    'con_espejo', (select count(*) from public.fotos where noche_id = n.id and tipo = 'espejo' and retirada_en is null));
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Venta manual en barra \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
alter table public.pedidos add column canal text not null default 'app' check (canal in ('app','manual'));
alter table public.pedidos add column clave_venta uuid unique; -- repetir el env\xEDo no cobra dos veces

create function public.barra_manual(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local);
begin
  perform privado.exigir_rol(p_local, 'barra', 'admin');
  return jsonb_build_object(
    'productos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre, 'categoria', p.categoria, 'precio', privado.precio_final(p)) order by p.categoria, p.nombre), '[]')
      from public.productos p where p.local_id = p_local and p.activo and not p.pausado),
    'ventas', (select coalesce(jsonb_agg(to_jsonb(v) order by v.creado desc), '[]') from (
      select p.id, p.codigo, p.total, p.creado, g.proveedor as medio,
        (select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad) order by i.id) from public.pedido_items i where i.pedido_id = p.id) as items
      from public.pedidos p join public.pagos g on g.pedido_id = p.id
      where p.noche_id = n.id and p.canal = 'manual' and p.estado = 'entregado' order by p.creado desc limit 5) v));
end $$;

-- Registra algo que la barra ya cobr\xF3 y entreg\xF3. No bloquea por stock: anota lo que de verdad sali\xF3. No da likes.
create function public.venta_manual(p_local uuid, p_items jsonb, p_medio text, p_clave uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); p public.pedidos; pd public.productos; it record; v_total int := 0; cod int;
begin
  perform privado.exigir_rol(p_local, 'barra', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige c\xF3mo pag\xF3.'; end if;
  if p_clave is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Agrega algo para vender.'; end if;
  update public.noches set ultimo_codigo = ultimo_codigo where id = n.id; -- una venta a la vez por noche
  select * into p from public.pedidos where clave_venta = p_clave and local_id = p_local;
  if p.id is not null then return jsonb_build_object('pedido_id', p.id, 'codigo', p.codigo, 'total', p.total); end if;

  update public.noches set ultimo_codigo = ultimo_codigo + 1 where id = n.id returning ultimo_codigo into cod;
  insert into public.pedidos (codigo, local_id, noche_id, estado, total, canal, clave_venta, pagado_en, entregado_en, entregado_por)
    values (cod, p_local, n.id, 'entregado', 0, 'manual', p_clave, now(), now(), auth.uid()) returning * into p;
  for it in select (x->>'producto_id')::uuid as producto_id, sum((x->>'cantidad')::int)::int as cantidad from jsonb_array_elements(p_items) x group by 1 loop
    if it.cantidad is null or it.cantidad not between 1 and 10 then raise exception 'Puedes vender entre 1 y 10 de cada producto.'; end if;
    select * into pd from public.productos where id = it.producto_id and local_id = p_local and activo and not pausado;
    if pd.id is null then raise exception 'Uno de los productos no est\xE1 a la venta.'; end if;
    insert into public.pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio)
      values (p.id, pd.id, pd.nombre, pd.con_alcohol, it.cantidad, pd.precio, privado.precio_final(pd));
    v_total := v_total + it.cantidad * privado.precio_final(pd);
  end loop;
  update public.pedidos set total = v_total where id = p.id;
  insert into public.pagos (local_id, pedido_id, monto, proveedor, estado) values (p_local, p.id, v_total, p_medio, 'pagado');
  perform privado.mover_receta(p.id, -1);
  return jsonb_build_object('pedido_id', p.id, 'codigo', cod, 'total', v_total);
end $$;

create function privado.mover_receta(p_pedido uuid, p_signo int) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select rc.insumo_id, p.noche_id, sum(i.cantidad * rc.cantidad) as usa from public.pedido_items i join public.pedidos p on p.id = i.pedido_id
      join public.recetas rc on rc.producto_id = i.producto_id where i.pedido_id = p_pedido group by 1, 2 order by 1 loop
    update public.insumos set stock = stock + p_signo * r.usa where id = r.insumo_id;
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, pedido_id, por, nota)
      values (r.insumo_id, r.noche_id, 'venta', p_signo * r.usa, p_pedido, auth.uid(), case when p_signo > 0 then 'Venta manual anulada' end);
  end loop;
end $$;

-- Para errores al anotar. La barra tiene 10 minutos; administraci\xF3n, mientras la noche siga abierta.
create function public.anular_venta_manual(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado <> 'entregado' then raise exception 'Esta venta ya est\xE1 anulada.'; end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerr\xF3.'; end if;
  if p.creado < now() - interval '10 minutes' and not privado.tiene_rol(p.local_id, 'admin') then raise exception 'Pasaron m\xE1s de 10 minutos. Pide a administraci\xF3n que la anule.'; end if;
  update public.pedidos set estado = 'anulado', motivo = 'Venta manual anulada' where id = p.id;
  update public.pagos set estado = 'reembolsado' where pedido_id = p.id;
  perform privado.mover_receta(p.id, 1);
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Resultados \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
-- Lo que la barra vendi\xF3 en otra caja. Sin esto, el gasto por persona queda por debajo del real.
alter table public.noches add column otra_caja int check (otra_caja >= 0);

create table public.noches_base ( -- noches parecidas, sin la app, para comparar
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(nombre) between 1 and 80),
  fecha date not null,
  asistentes int not null check (asistentes > 0),
  ventas_barra int not null check (ventas_barra >= 0),
  creado timestamptz not null default now()
);
create index on public.noches_base (local_id);
alter table public.noches_base enable row level security;
revoke all on public.noches_base, public.conteo_puerta from anon, authenticated;
grant select, insert, delete on public.noches_base to authenticated;
create policy admin on public.noches_base for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));
grant all on public.noches_base, public.conteo_puerta to service_role;

create function privado.metricas(n public.noches) returns jsonb
language sql stable security definer set search_path = '' as $$
  with b as (
    select coalesce(sum(g.monto) filter (where p.canal = 'app'), 0)::int as app, coalesce(sum(g.monto) filter (where p.canal = 'manual'), 0)::int as manual
    from public.pagos g join public.pedidos p on p.id = g.pedido_id where p.noche_id = n.id and g.estado = 'pagado')
  select jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cerrada', n.cerrada_en is not null or n.cierra <= now(),
    'con_app', privado.con_app(n.id), 'sin_app', privado.sin_app(n.id), 'ingresados', privado.con_app(n.id) + privado.sin_app(n.id),
    'con_match', (select count(distinct e.user_id) from public.entradas e join public.matches m on m.noche_id = n.id and e.user_id in (m.a, m.b) where e.noche_id = n.id and e.estado = 'usada'),
    'barra_app', b.app, 'barra_manual', b.manual, 'otra_caja', n.otra_caja, 'barra_total', b.app + b.manual + coalesce(n.otra_caja, 0),
    'entrega_min', (select round((avg(extract(epoch from entregado_en - pagado_en)) / 60)::numeric, 1) from public.pedidos where noche_id = n.id and canal = 'app' and estado = 'entregado'),
    -- De quienes entraron con la app, cu\xE1ntos volvieron a este local en los 30 d\xEDas siguientes. Se sabe del todo cuando pasan los 30 d\xEDas.
    'volvieron', (select count(*) from public.entradas e where e.noche_id = n.id and e.estado = 'usada' and exists (
        select 1 from public.entradas e2 join public.noches n2 on n2.id = e2.noche_id where e2.user_id = e.user_id and e2.estado = 'usada'
          and n2.local_id = n.local_id and n2.abre > n.abre and n2.abre <= n.abre + interval '30 days')),
    'retorno_final', n.abre + interval '30 days' <= now())
  from b;
$$;

create function public.resultados(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return jsonb_build_object(
    'noches', (select coalesce(jsonb_agg(privado.metricas(n) order by n.abre desc), '[]') from (select * from public.noches where local_id = p_local and abre <= now() order by abre desc limit 12) n),
    'base', (select coalesce(jsonb_agg(to_jsonb(x) order by x.fecha desc), '[]') from public.noches_base x where x.local_id = p_local));
end $$;

create or replace function public.resumen_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  return privado.metricas(n) || jsonb_build_object(
    'aforo', (select aforo from public.locales where id = n.local_id),
    'ventas_barra', (select coalesce(sum(g.monto), 0) from public.pagos g join public.pedidos p on p.id = g.pedido_id where p.noche_id = n.id and g.estado = 'pagado'),
    'ventas_entradas', (select coalesce(sum(g.monto), 0) from public.pagos g join public.entradas e on e.id = g.entrada_id where e.noche_id = n.id and g.estado = 'pagado'),
    'pedidos', (select count(*) from public.pedidos where noche_id = n.id and estado = 'entregado'),
    'espera_min', (select round((avg(extract(epoch from listo_en - pagado_en)) / 60)::numeric, 1) from public.pedidos where noche_id = n.id and listo_en is not null),
    'matches', (select count(*) from public.matches where noche_id = n.id),
    'likes', (select count(*) from public.likes where noche_id = n.id),
    'con_espejo', (select count(*) from public.likes_movimientos where noche_id = n.id and tipo = 'espejo'),
    'denuncias', (select count(*) from public.denuncias where local_id = n.local_id and estado = 'abierta'),
    'ayudas', (select count(*) from public.ayudas where local_id = n.local_id and estado = 'abierta'),
    'fotos_pendientes', jsonb_array_length(public.moderacion(n.local_id)->'fotos'),
    'top', (select coalesce(jsonb_agg(t), '[]') from (select i.nombre, sum(i.cantidad)::int as unidades, sum(i.cantidad * i.precio)::int as venta
        from public.pedido_items i join public.pedidos p on p.id = i.pedido_id where p.noche_id = n.id and p.estado = 'entregado'
        group by i.nombre order by 2 desc, 1 limit 6) t));
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Caja \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.caja_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  return (with m as (
      select g.creado, case when g.entrada_id is not null then 'Entrada' else 'Barra' end as concepto, p.codigo, coalesce(p.canal, 'app') as canal, p.estado as pedido,
        (select string_agg(i.cantidad || ' ' || i.nombre, ', ' order by i.id) from public.pedido_items i where i.pedido_id = p.id) as detalle,
        coalesce(g.proveedor, 'sin dato') as medio, g.monto, g.estado, g.referencia, g.boleta_folio
      from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id
      where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = n.id or e.noche_id = n.id))
    select jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cerrada', n.cerrada_en is not null, 'otra_caja', n.otra_caja,
      'medios', (select coalesce(jsonb_agg(to_jsonb(x) order by x.medio, x.concepto), '[]') from (select medio, concepto, count(*)::int as cantidad, sum(monto)::int as cobrado,
          coalesce(sum(monto) filter (where estado = 'reembolsado'), 0)::int as reembolsado, coalesce(sum(monto) filter (where estado = 'por_reembolsar'), 0)::int as por_reembolsar,
          coalesce(sum(monto) filter (where estado = 'pagado'), 0)::int as neto from m group by 1, 2) x),
      'movimientos', (select coalesce(jsonb_agg(to_jsonb(m) order by m.creado), '[]') from m)));
end $$;

create function public.guardar_otra_caja(p_noche uuid, p_monto int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin');
  if p_monto < 0 then raise exception 'El monto no puede ser negativo.'; end if;
  update public.noches set otra_caja = p_monto where id = p_noche;
end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.sin_app(uuid), privado.con_app(uuid), privado.mover_receta(uuid, int), privado.metricas(public.noches) from authenticated;
revoke execute on function public.puerta_sin_app(uuid, boolean), public.barra_manual(uuid), public.venta_manual(uuid, jsonb, text, uuid), public.anular_venta_manual(uuid),
  public.resultados(uuid), public.caja_noche(uuid), public.guardar_otra_caja(uuid, int) from public, anon;
grant execute on function public.puerta_sin_app(uuid, boolean), public.barra_manual(uuid), public.venta_manual(uuid, jsonb, text, uuid), public.anular_venta_manual(uuid),
  public.resultados(uuid), public.caja_noche(uuid), public.guardar_otra_caja(uuid, int) to authenticated;

-- Desvelo \xB7 tablero de jefatura: la noche de punta a punta en una sola consulta.
create function public.tablero(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  perform privado.exigir_rol(p_local, 'admin');
  select * into n from public.noches where local_id = p_local and abre <= now() order by abre desc limit 1;
  if n.id is null then return null; end if;
  return public.resumen_noche(n.id) || jsonb_build_object(
    'cierra', n.cierra, 'cerrada_en', n.cerrada_en,
    -- Tramos de media hora desde que abre hasta que cierra. Los que a\xFAn no llegan van sin valor.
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

-- Desvelo \xB7 mantenedor del local: fotos de la carta, eventos con afiche, cortes\xEDas, c\xF3digos de descuento y enlaces medibles.

-- \u2500\u2500 Permisos por persona. El rol da lo b\xE1sico y administraci\xF3n suma lo que esa persona necesite. \u2500\u2500
-- Los de puesto (recepcion, barra, seguridad) abren esa pantalla; los dem\xE1s abren un mantenedor. Ser administraci\xF3n solo se da por rol.
alter table public.equipo add column permisos text[] not null default '{}',
  drop constraint equipo_rol_check, add constraint equipo_rol_check check (rol in ('admin','recepcion','barra','seguridad','totem','oficina')),
  add constraint equipo_permisos_check check (array_position(permisos, null) is null
    and permisos <@ array['recepcion','barra','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros'] and (rol <> 'totem' or permisos = '{}'));
grant update (permisos) on public.equipo to authenticated;
create or replace function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e
    where e.local_id = p_local and e.user_id = auth.uid() and e.activo and (e.rol = any(p_roles) or e.permisos && p_roles));
$$;
do $$ declare f regprocedure; p text; d text; begin -- las mismas funciones de antes, que ahora tambi\xE9n aceptan el permiso
  for f, p in values ('public.mover_insumo(uuid,text,numeric,text)'::regprocedure, 'inventario'), ('public.resultados(uuid)', 'numeros'), ('public.caja_noche(uuid)', 'numeros'), ('public.guardar_otra_caja(uuid,integer)', 'numeros') loop
    d := replace(pg_get_functiondef(f), ', ''admin'');', ', ''admin'', ''' || p || ''');');
    if position(', ''admin'', ''' || p in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
    execute d;
  end loop; end $$;
alter policy equipo_ve on public.locales using (privado.tiene_rol(id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem', 'oficina'));
alter policy equipo_ve on public.noches using (privado.tiene_rol(local_id, 'admin', 'recepcion', 'barra', 'seguridad', 'totem', 'oficina'));
alter policy admin_crea on public.noches with check (privado.tiene_rol(local_id, 'admin', 'eventos'));
alter policy admin_edita on public.noches using (privado.tiene_rol(local_id, 'admin', 'eventos') and cerrada_en is null);
alter policy equipo_ve on public.productos using (privado.tiene_rol(local_id, 'admin', 'barra', 'carta', 'promos'));
alter policy admin on public.productos using (privado.tiene_rol(local_id, 'admin', 'carta')) with check (privado.tiene_rol(local_id, 'admin', 'carta'));
alter policy equipo_ve on public.insumos using (privado.tiene_rol(local_id, 'admin', 'barra', 'carta', 'inventario'));
alter policy admin on public.insumos using (privado.tiene_rol(local_id, 'admin', 'inventario')) with check (privado.tiene_rol(local_id, 'admin', 'inventario'));
alter policy admin on public.recetas using (exists (select 1 from public.productos p where p.id = producto_id and privado.tiene_rol(p.local_id, 'admin', 'carta')))
  with check (exists (select 1 from public.productos p join public.insumos i on i.local_id = p.local_id where p.id = producto_id and i.id = insumo_id and privado.tiene_rol(p.local_id, 'admin', 'carta')));
alter policy admin on public.promociones using (privado.tiene_rol(local_id, 'admin', 'promos'))
  with check (privado.tiene_rol(local_id, 'admin', 'promos') and (producto_id is null or exists (select 1 from public.productos p where p.id = producto_id and p.local_id = promociones.local_id)));
alter policy admin on public.invitados using (exists (select 1 from public.noches n where n.id = noche_id and privado.tiene_rol(n.local_id, 'admin', 'cortesias')))
  with check (exists (select 1 from public.noches n where n.id = noche_id and privado.tiene_rol(n.local_id, 'admin', 'cortesias')));

-- \u2500\u2500 Im\xE1genes p\xFAblicas del local (carta y afiches). Nunca fotos de personas: esas siguen en el bucket privado. \u2500\u2500
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('publico', 'publico', true, 3145728, array['image/jpeg']) on conflict (id) do nothing;
create function privado.administra_carpeta(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and e.activo and e.local_id::text = split_part(p_ruta, '/', 1)
    and (e.rol = 'admin' or split_part(p_ruta, '/', 2) in ('carta', 'eventos') and split_part(p_ruta, '/', 2) = any(e.permisos)));
$$;
revoke execute on function privado.administra_carpeta(text) from public, anon;
grant execute on function privado.administra_carpeta(text) to authenticated;
create policy "publico: ver lo propio" on storage.objects for select to authenticated using (bucket_id = 'publico' and privado.administra_carpeta(name));
create policy "publico: subir" on storage.objects for insert to authenticated with check (bucket_id = 'publico' and privado.administra_carpeta(name));
create policy "publico: borrar" on storage.objects for delete to authenticated using (bucket_id = 'publico' and privado.administra_carpeta(name));

alter table public.productos add column imagen text check (length(imagen) <= 200 and imagen like local_id::text || '/%');
alter table public.noches add column imagen text check (length(imagen) <= 200 and imagen like local_id::text || '/%'),
  add column descripcion text not null default '' check (length(descripcion) <= 600),
  add column publicada boolean not null default true; -- sin publicar no se ve en la app ni entrega entradas
grant insert (imagen, descripcion, publicada), update (imagen, descripcion, publicada) on public.noches to authenticated;
alter table public.locales add column instagram text check (instagram ~ '^[a-z0-9._]{1,30}$');
grant update (instagram) on public.locales to authenticated;
-- Minutos sin uso tras los que el portal cierra la sesi\xF3n y vuelve a pedir huella, rostro o clave.
alter table public.locales add column bloqueo_min int not null default 10 check (bloqueo_min between 1 and 240);
grant update (bloqueo_min) on public.locales to authenticated;
alter table public.entradas drop constraint entradas_tipo_check, add constraint entradas_tipo_check check (tipo in ('General','Lista','Cortes\xEDa'));

-- \u2500\u2500 C\xF3digos: se comparten como QR o enlace <app>/c/<c\xF3digo> \u2500\u2500
create table public.codigos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid references public.noches on delete cascade, -- vac\xEDo: cualquier noche
  codigo text not null unique check (codigo ~ '^[A-Z0-9]{4,20}$'),
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  tipo text not null check (tipo in ('cortesia','descuento','enlace')), -- 'enlace' no rebaja nada: mide qui\xE9n trajo a qui\xE9n
  aplica text not null default 'entrada' check (aplica in ('entrada','barra','barra_sin_alcohol')),
  descuento_pct int not null default 0,
  cupo int not null check (cupo between 1 and 5000), -- personas distintas
  vence timestamptz,
  activo boolean not null default true,
  creado timestamptz not null default now(),
  check (case when tipo = 'descuento' then descuento_pct between 1 and 99 else descuento_pct = 0 and aplica = 'entrada' end),
  check (noche_id is not null or (tipo <> 'cortesia' and aplica = 'entrada'))
);
create index on public.codigos (local_id);
create index on public.codigos (noche_id);
create table public.codigo_usos (
  id bigint generated always as identity primary key,
  codigo_id uuid not null references public.codigos on delete cascade,
  user_id uuid references auth.users on delete set null,
  entrada_id uuid references public.entradas on delete set null, -- la entrada que se obtuvo con el c\xF3digo
  creado timestamptz not null default now(),
  unique (codigo_id, user_id)
);
create index on public.codigo_usos (user_id);
create index on public.codigo_usos (entrada_id);
alter table public.codigos enable row level security;
alter table public.codigo_usos enable row level security;
revoke all on public.codigos, public.codigo_usos from anon, authenticated;
grant all on public.codigos, public.codigo_usos to service_role;
-- Lo que ya se reparti\xF3 no cambia de valor: se pausa y se crea otro.
grant select, insert (local_id, noche_id, codigo, nombre, tipo, aplica, descuento_pct, cupo, vence), update (nombre, cupo, vence, activo) on public.codigos to authenticated;
create policy admin on public.codigos for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'cortesias') or (tipo = 'enlace' and privado.tiene_rol(local_id, 'instagram')))
  with check ((privado.tiene_rol(local_id, 'admin', 'cortesias') or (tipo = 'enlace' and privado.tiene_rol(local_id, 'instagram'))) and (noche_id is null or exists (select 1 from public.noches n where n.id = noche_id and n.local_id = codigos.local_id)));

create function privado.codigo_vale(c public.codigos) returns boolean
language sql stable security definer set search_path = '' as $$
  select c.activo and (c.vence is null or c.vence > now())
    and (c.noche_id is null or exists (select 1 from public.noches n where n.id = c.noche_id and n.cerrada_en is null and n.cierra > now()));
$$;

-- Se ve sin sesi\xF3n, igual que el QR del local. No entrega nada por s\xED sola.
create function public.ver_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', c.codigo, 'tipo', c.tipo, 'aplica', c.aplica, 'descuento_pct', c.descuento_pct,
    'estado', case when not privado.codigo_vale(c) then 'vencido' when (select count(*) from public.codigo_usos s where s.codigo_id = c.id) >= c.cupo then 'agotado' else 'ok' end,
    'local', jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion),
    'noche', (select jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'descripcion', n.descripcion) from public.noches n where n.id = c.noche_id))
  from public.codigos c join public.locales l on l.id = c.local_id where c.codigo = upper(trim(p_codigo));
$$;

create function public.canjear_codigo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); c public.codigos;
begin
  if u is null or not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into c from public.codigos where codigo = upper(trim(p_codigo)) for update; -- de a uno, para no pasar el cupo
  if c.id is null then raise exception 'Ese c\xF3digo no existe. Revisa que est\xE9 bien escrito.'; end if;
  if exists (select 1 from public.codigo_usos where codigo_id = c.id and user_id = u) then return public.ver_codigo(c.codigo); end if;
  if not privado.codigo_vale(c) then raise exception 'Ese c\xF3digo ya venci\xF3.'; end if;
  if (select count(*) from public.codigo_usos where codigo_id = c.id) >= c.cupo then raise exception 'Ese c\xF3digo ya se us\xF3 todas las veces disponibles.'; end if;
  if c.aplica = 'entrada' and c.noche_id is not null and exists (select 1 from public.entradas where noche_id = c.noche_id and user_id = u and estado <> 'pendiente_pago') then
    if c.tipo = 'enlace' then return public.ver_codigo(c.codigo); end if;
    raise exception 'Ya tienes tu entrada para esa noche.';
  end if;
  insert into public.codigo_usos (codigo_id, user_id) values (c.id, u);
  return public.ver_codigo(c.codigo);
end $$;

-- El mejor beneficio de una persona para una noche. Cada c\xF3digo sirve para una sola entrada.
create function privado.beneficio_entrada(p_user uuid, n public.noches) returns public.codigos
language sql stable security definer set search_path = '' as $$
  select c.* from public.codigo_usos s join public.codigos c on c.id = s.codigo_id left join public.entradas e on e.id = s.entrada_id
  where s.user_id = p_user and c.local_id = n.local_id and c.aplica = 'entrada' and c.tipo <> 'enlace' and (c.noche_id is null or c.noche_id = n.id)
    and (s.entrada_id is null or e.noche_id = n.id) and privado.codigo_vale(c)
  order by c.tipo = 'cortesia' desc, c.descuento_pct desc limit 1;
$$;
create function privado.precio_con(c public.codigos, p_precio int) returns int
language sql immutable set search_path = '' as $$
  select case when c.tipo = 'cortesia' then 0 when c.tipo = 'descuento' then round(p_precio * (100 - c.descuento_pct) / 100.0)::int else p_precio end;
$$;

create or replace function public.obtener_entrada(p_noche uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; e public.entradas; lista boolean; precio int; pago uuid; c public.codigos; t text;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada;
  if n.id is null then raise exception 'Esa noche ya no est\xE1 disponible.'; end if;
  lista := exists (select 1 from public.invitados i join auth.users au on au.phone = i.telefono where i.noche_id = n.id and au.id = u);
  if not lista then c := privado.beneficio_entrada(u, n); end if;
  precio := case when lista then 0 else privado.precio_con(c, n.precio_entrada) end;
  t := case when lista then 'Lista' when c.tipo = 'cortesia' then 'Cortes\xEDa' else 'General' end;
  insert into public.entradas (noche_id, user_id, tipo, estado)
    values (n.id, u, t, case when precio = 0 then 'vigente' else 'pendiente_pago' end) on conflict (noche_id, user_id) do nothing;
  select * into e from public.entradas where noche_id = n.id and user_id = u for update;
  -- Queda anotado qu\xE9 c\xF3digo la trajo: el que rebaj\xF3 el precio y los enlaces de difusi\xF3n.
  update public.codigo_usos s set entrada_id = e.id from public.codigos k
    where k.id = s.codigo_id and s.user_id = u and s.entrada_id is null and k.local_id = n.local_id and k.aplica = 'entrada'
      and (k.id = c.id or (k.tipo = 'enlace' and (k.noche_id is null or k.noche_id = n.id))) and e.estado <> 'usada';
  if e.estado <> 'pendiente_pago' then return jsonb_build_object('entrada_id', e.id); end if;
  if precio = 0 then -- recibi\xF3 una cortes\xEDa despu\xE9s de intentar pagar
    update public.entradas set estado = 'vigente', tipo = t where id = e.id;
    return jsonb_build_object('entrada_id', e.id);
  end if;
  select id into pago from public.pagos where entrada_id = e.id and estado = 'pendiente' for update;
  if pago is null then
    insert into public.pagos (local_id, user_id, entrada_id, monto) values (n.local_id, u, e.id, precio) returning id into pago;
  else update public.pagos set monto = precio where id = pago; end if; -- el precio pudo cambiar desde el intento anterior
  return jsonb_build_object('entrada_id', e.id, 'pago_id', pago, 'monto', precio);
end $$;

create or replace function public.noches_disponibles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', n.id, 'nombre', n.nombre, 'local', l.nombre, 'local_codigo', l.codigo, 'direccion', l.direccion, 'instagram', l.instagram,
      'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'descripcion', n.descripcion, 'precio_lista', n.precio_entrada,
      'precio', case when inv.id is not null then 0 else privado.precio_con(b, n.precio_entrada) end,
      'en_lista', inv.id is not null, 'cortesia', inv.id is null and coalesce((b).tipo = 'cortesia', false),
      'descuento_pct', case when inv.id is null then coalesce((b).descuento_pct, 0) else 0 end) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  cross join lateral (select privado.beneficio_entrada(au.id, n) as b) x
  where n.cerrada_en is null and n.cierra > now() and n.publicada
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago');
$$;

create or replace function public.local_por_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion, 'instagram', l.instagram,
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'precio', n.precio_entrada, 'imagen', n.imagen, 'descripcion', n.descripcion) order by n.abre), '[]')
      from (select * from public.noches where local_id = l.id and cerrada_en is null and cierra > now() and publicada order by abre limit 6) n))
  from public.locales l where l.codigo = lower(trim(p_codigo));
$$;

alter function public.mi_noche() rename to mi_noche_base;
alter function public.mi_noche_base() set schema privado;
revoke execute on function privado.mi_noche_base() from public, anon, authenticated;
create function public.mi_noche() returns jsonb
language sql stable security definer set search_path = '' as $$
  select b || jsonb_build_object('imagen', n.imagen, 'descripcion', n.descripcion)
  from (select privado.mi_noche_base() as b) x left join public.noches n on n.id = (b->>'noche_id')::uuid;
$$;

-- Descuento de barra por c\xF3digo: vale toda esa noche para quien lo canje\xF3. No se suma a las promociones, gana el mayor.
create function privado.codigo_barra(p_local uuid, p_alcohol boolean) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(max(c.descuento_pct), 0) from public.codigo_usos s join public.codigos c on c.id = s.codigo_id join public.noches n on n.id = c.noche_id
  where s.user_id = auth.uid() and c.local_id = p_local and privado.codigo_vale(c) and n.abre <= now()
    and (c.aplica = 'barra' or (c.aplica = 'barra_sin_alcohol' and not p_alcohol));
$$;
create or replace function privado.descuento(pd public.productos) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(privado.codigo_barra(pd.local_id, pd.con_alcohol), (select coalesce(max(pr.descuento_pct), 0) from public.promociones pr
    where pr.estado = 'activa' and now() >= pr.desde and now() < pr.hasta and pr.descuento_pct > 0 and privado.promo_aplica(pr, pd)));
$$;
alter function public.carta(uuid) rename to carta_base;
alter function public.carta_base(uuid) set schema privado;
revoke execute on function privado.carta_base(uuid) from public, anon, authenticated;
create function public.carta(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select b || jsonb_build_object('imagenes', (select coalesce(jsonb_object_agg(p.id, p.imagen), '{}') from public.productos p where p.local_id = p_local and p.activo and p.imagen is not null),
    'codigo_pct', privado.codigo_barra(p_local, true), 'codigo_pct_sin_alcohol', privado.codigo_barra(p_local, false))
  from (select privado.carta_base(p_local) as b) x where b is not null;
$$;

-- Cu\xE1nta gente trajo cada c\xF3digo. Cuenta a quienes entraron de verdad, no solo a quienes lo abrieron.
create function public.codigos_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'cortesias', 'instagram');
  return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('noche', n.nombre, 'abre', n.abre, 'vale', privado.codigo_vale(c), 'usos', x.usos, 'entradas', x.entradas, 'entraron', x.entraron, 'venta', x.venta) order by c.creado desc, c.codigo), '[]')
    from public.codigos c left join public.noches n on n.id = c.noche_id
    cross join lateral (select count(*) as usos, count(*) filter (where e.estado in ('vigente','usada')) as entradas, count(*) filter (where e.estado = 'usada') as entraron,
        coalesce(sum((select sum(g.monto) from public.pagos g where g.entrada_id = e.id and g.estado = 'pagado')), 0) as venta
      from public.codigo_usos s left join public.entradas e on e.id = s.entrada_id where s.codigo_id = c.id) x
    where c.local_id = p_local and (c.tipo = 'enlace' or privado.tiene_rol(p_local, 'admin', 'cortesias')));
end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function public.ver_codigo(text), public.canjear_codigo(text), public.codigos_local(uuid), public.mi_noche(), public.carta(uuid) from public, anon;
grant execute on function public.ver_codigo(text) to anon;
grant execute on function public.ver_codigo(text), public.canjear_codigo(text), public.codigos_local(uuid), public.mi_noche(), public.carta(uuid) to authenticated;
revoke execute on function privado.codigo_vale(public.codigos), privado.beneficio_entrada(uuid, public.noches), privado.precio_con(public.codigos, int), privado.codigo_barra(uuid, boolean) from authenticated;

-- Desvelo \xB7 conexi\xF3n con el sistema que el local ya usa (caja, ticketera, contabilidad). El local no tiene que desecharlo.
-- Su sistema consulta a Desvelo con una llave. Desvelo no entrega nombres, tel\xE9fonos ni nada de los perfiles.
alter table public.productos add column sku text check (length(trim(sku)) between 1 and 40); -- el c\xF3digo del producto en el otro sistema
create unique index on public.productos (local_id, sku);

create table public.llaves_api (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  hash text not null unique, -- la llave completa se muestra una vez y no se guarda
  final text not null,
  permisos text[] not null check (permisos <@ array['leer','carta','invitados'] and cardinality(permisos) > 0),
  activa boolean not null default true,
  usada_en timestamptz,
  creado timestamptz not null default now()
);
create index on public.llaves_api (local_id);
alter table public.llaves_api enable row level security;
revoke all on public.llaves_api from anon, authenticated;
grant all on public.llaves_api to service_role;
grant select (id, local_id, nombre, final, permisos, activa, usada_en, creado), update (nombre, activa) on public.llaves_api to authenticated;
create policy admin on public.llaves_api for all to authenticated using (privado.tiene_rol(local_id, 'admin')) with check (privado.tiene_rol(local_id, 'admin'));

create function public.crear_llave(p_local uuid, p_nombre text, p_permisos text[]) returns text
language plpgsql security definer set search_path = '' as $$
declare k text := 'dvl_' || encode(extensions.gen_random_bytes(24), 'hex');
begin
  perform privado.exigir_rol(p_local, 'admin');
  if (select count(*) from public.llaves_api where local_id = p_local and activa) >= 10 then raise exception 'Ya hay 10 llaves activas. Anula una que no uses.'; end if;
  insert into public.llaves_api (local_id, nombre, hash, final, permisos) values (p_local, trim(p_nombre), encode(sha256(k::bytea), 'hex'), right(k, 4), p_permisos);
  return k;
end $$;

create function privado.ventas_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'fecha', g.creado, 'tipo', case when g.entrada_id is not null then 'entrada' else 'barra' end, 'pedido', p.codigo, 'canal', coalesce(p.canal, 'app'),
      'medio', coalesce(g.proveedor, 'sin dato'), 'monto', g.monto, 'estado', g.estado, 'boleta', g.boleta_folio,
      'productos', (select coalesce(jsonb_agg(jsonb_build_object('sku', d.sku, 'nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio) order by i.id), '[]') from public.pedido_items i left join public.productos d on d.id = i.producto_id where i.pedido_id = p.id)) order by g.creado, g.id), '[]')
  from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id
  where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = p_noche or e.noche_id = p_noche);
$$;
create function public.exportar_ventas(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.noches where id = p_noche), 'admin', 'numeros');
  return privado.ventas_noche(p_noche);
end $$;

-- Puerta \xFAnica de la conexi\xF3n. Solo la llama el servidor del portal, con el hash de la llave recibida.
create function public.api_local(p_hash text, p_accion text, p_datos jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.llaves_api; n public.noches; x jsonb; hechos int := 0; permiso text;
begin
  select * into k from public.llaves_api where hash = p_hash and activa;
  if k.id is null then raise exception 'Llave no v\xE1lida o anulada.' using errcode = '28000'; end if;
  permiso := case p_accion when 'GET eventos' then 'leer' when 'GET ventas' then 'leer' when 'GET carta' then 'leer' when 'PUT carta' then 'carta' when 'POST invitados' then 'invitados' end;
  if permiso is null then raise exception 'Esa consulta no existe.' using errcode = '42883'; end if;
  if not permiso = any(k.permisos) then raise exception 'Esta llave no tiene permiso para eso.' using errcode = '42501'; end if;
  if k.usada_en is null or k.usada_en < now() - interval '1 minute' then update public.llaves_api set usada_en = now() where id = k.id; end if;

  if p_accion = 'GET eventos' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'abre', m.abre, 'cierra', m.cierra, 'cerrado', m.cerrada_en is not null, 'precio_entrada', m.precio_entrada,
        'entradas', (select count(*) from public.entradas e where e.noche_id = m.id and e.estado <> 'pendiente_pago'), 'ingresaron', (select count(*) from public.entradas e where e.noche_id = m.id and e.estado = 'usada')) order by m.abre desc), '[]')
      from (select * from public.noches where local_id = k.local_id order by abre desc limit 100) m);
  elsif p_accion = 'GET carta' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'sku', p.sku, 'nombre', p.nombre, 'descripcion', p.descripcion, 'categoria', p.categoria, 'precio', p.precio, 'con_alcohol', p.con_alcohol, 'disponible', p.activo and not p.pausado) order by p.categoria, p.nombre), '[]')
      from public.productos p where p.local_id = k.local_id);
  elsif p_accion = 'PUT carta' then
    if jsonb_typeof(p_datos->'productos') is distinct from 'array' or jsonb_array_length(p_datos->'productos') not between 1 and 500 then raise exception 'Env\xEDa entre 1 y 500 productos en "productos".'; end if;
    for x in select value from jsonb_array_elements(p_datos->'productos') loop
      if coalesce(trim(x->>'sku'), '') = '' then raise exception 'Cada producto necesita su "sku".'; end if;
      begin -- lo que no viene en el env\xEDo no cambia; las fotos y recetas quedan como est\xE1n
        update public.productos set nombre = coalesce(x->>'nombre', nombre), descripcion = coalesce(x->>'descripcion', descripcion), categoria = coalesce(x->>'categoria', categoria),
          precio = coalesce((x->>'precio')::int, precio), con_alcohol = coalesce((x->>'con_alcohol')::boolean, con_alcohol), activo = coalesce((x->>'disponible')::boolean, activo)
          where local_id = k.local_id and sku = trim(x->>'sku');
        if not found then insert into public.productos (local_id, sku, nombre, descripcion, categoria, precio, con_alcohol, activo)
          values (k.local_id, trim(x->>'sku'), x->>'nombre', coalesce(x->>'descripcion', ''), x->>'categoria', (x->>'precio')::int, coalesce((x->>'con_alcohol')::boolean, x->>'categoria' in ('Tragos','Cervezas')), coalesce((x->>'disponible')::boolean, true)); end if;
      exception when check_violation or not_null_violation or data_exception then raise exception 'Revisa el producto con sku "%": nombre, categor\xEDa (Tragos, Cervezas, Sin alcohol o Comida) y precio entero mayor que cero.', left(x->>'sku', 40);
      end;
      hechos := hechos + 1;
    end loop;
    return jsonb_build_object('guardados', hechos);
  end if;

  begin select * into n from public.noches where id = (p_datos->>'evento')::uuid and local_id = k.local_id; exception when invalid_text_representation then null; end;
  if n.id is null then raise exception 'Indica un "evento" de este local. Los encuentras en /eventos.'; end if;
  if p_accion = 'GET ventas' then return privado.ventas_noche(n.id); end if;

  -- Entradas ya vendidas en otra ticketera: esas personas ingresan a la app con su tel\xE9fono y no vuelven a pagar.
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya termin\xF3.'; end if;
  if jsonb_typeof(p_datos->'personas') is distinct from 'array' or jsonb_array_length(p_datos->'personas') not between 1 and 1000 then raise exception 'Env\xEDa entre 1 y 1000 personas en "personas".'; end if;
  for x in select value from jsonb_array_elements(p_datos->'personas') loop
    begin insert into public.invitados (noche_id, nombre, telefono) values (n.id, x->>'nombre', regexp_replace(coalesce(x->>'telefono', ''), '\\D', '', 'g')); hechos := hechos + 1;
    exception when unique_violation then null; -- ya estaba: repetir el env\xEDo no duplica
      when check_violation or not_null_violation then raise exception 'Revisa a "%": falta el nombre o el tel\xE9fono con c\xF3digo de pa\xEDs, por ejemplo 56912345678.', left(coalesce(x->>'nombre', ''), 40);
    end;
  end loop;
  return jsonb_build_object('agregados', hechos);
end $$;

revoke execute on function privado.ventas_noche(uuid), public.crear_llave(uuid, text, text[]), public.exportar_ventas(uuid), public.api_local(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.crear_llave(uuid, text, text[]), public.exportar_ventas(uuid) to authenticated;
grant execute on function public.api_local(text, text, jsonb) to service_role;

-- Desvelo \xB7 Instagram personal, opcional. No se muestra en el perfil: cada quien decide con cu\xE1l match lo comparte, y puede retirarlo.
-- Tiene sentido porque el chat vence: compartirlo es la forma de seguir hablando despu\xE9s de la noche. El local no lo ve.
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
declare u uuid := privado.yo(); i text := nullif(regexp_replace(lower(trim(coalesce(p_usuario, ''))), '^(https?://)?(www\\.)?(instagram\\.com/)?@?|[/?].*$', '', 'g'), '');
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
  if not privado.match_vivo(p_match, u) then raise exception 'Este match ya no est\xE1 disponible.'; end if;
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

-- Desvelo \xB7 mesas: el local las define una vez, y se reservan por evento desde la app (con abono) o las anota el equipo.
-- El abono es un adelanto del consumo: queda en caja como "Mesa" y en el local se descuenta de la cuenta.

create table public.mesas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 30),
  sector text not null default 'Mesas' check (length(trim(sector)) between 1 and 30),
  capacidad int not null check (capacidad between 1 and 60),
  abono int not null default 0 check (abono between 0 and 5000000),
  minimo int not null default 0 check (minimo between 0 and 20000000), -- consumo m\xEDnimo, incluye el abono
  entradas int not null default 0, -- entradas incluidas para el grupo
  descripcion text not null default '' check (length(descripcion) <= 200),
  en_app boolean not null default true, -- si no, solo la asigna el equipo
  activa boolean not null default true,
  creado timestamptz not null default now(),
  check (entradas between 0 and capacidad), check (minimo = 0 or minimo >= abono)
);
create unique index mesas_nombre on public.mesas (local_id, lower(trim(nombre))) where activa;
alter table public.mesas enable row level security;
revoke all on public.mesas from anon, authenticated;
grant all on public.mesas to service_role;
grant select, insert (local_id, nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app), update (nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app, activa) on public.mesas to authenticated;
create policy equipo on public.mesas for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'mesas')) with check (privado.tiene_rol(local_id, 'admin', 'mesas'));

alter table public.equipo drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
  and permisos <@ array['recepcion','barra','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas'] and (rol <> 'totem' or permisos = '{}'));
-- Hasta cu\xE1ntas horas antes se puede cancelar desde la app y recuperar el abono.
alter table public.locales add column mesas_cancela_h int not null default 24 check (mesas_cancela_h between 0 and 168);
grant update (mesas_cancela_h) on public.locales to authenticated;

create table public.reservas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  mesa_id uuid not null references public.mesas on delete cascade,
  user_id uuid references auth.users on delete set null, -- vac\xEDo: la anot\xF3 el equipo
  origen text not null check (origen in ('app','local')),
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  telefono text check (telefono ~ '^[0-9]{8,15}$'),
  personas int not null check (personas between 1 and 60),
  motivo text not null default 'Salida con amistades' check (motivo in ('Salida con amistades','Cumplea\xF1os','Celebraci\xF3n','Empresa','Otro')),
  nota text not null default '' check (length(nota) <= 200),
  estado text not null check (estado in ('pendiente_pago','confirmada','llego','no_llego','cancelada')),
  -- Condiciones de cuando reserv\xF3: si la mesa cambia de precio, esta reserva no.
  abono int not null, minimo int not null, entradas int not null,
  devuelve_hasta timestamptz,
  codigo_id uuid references public.codigos on delete set null, -- entradas del grupo, para compartir
  vence timestamptz, -- mientras paga, la mesa queda apartada hasta aqu\xED
  llego_en timestamptz,
  creado timestamptz not null default now()
);
create unique index reservas_mesa_ocupada on public.reservas (noche_id, mesa_id) where estado in ('pendiente_pago','confirmada','llego');
create unique index reservas_una_por_persona on public.reservas (noche_id, user_id) where estado in ('pendiente_pago','confirmada','llego');
create index on public.reservas (user_id);
create index on public.reservas (codigo_id);
create index on public.reservas (local_id);
alter table public.reservas enable row level security; -- tiene tel\xE9fonos: solo se toca con las funciones de abajo
revoke all on public.reservas from anon, authenticated;
grant all on public.reservas to service_role;
alter table public.pagos add column reserva_id uuid references public.reservas on delete set null;
create index on public.pagos (reserva_id);
alter table public.codigos add column de_mesa boolean not null default false; -- sin permiso de escritura: lo pone solo la reserva

-- \u2500\u2500 Piezas internas \u2500\u2500
create function privado.soltar_vencidas(p_noche uuid) returns void
language sql security definer set search_path = '' as $$
  update public.reservas set estado = 'cancelada' where noche_id = p_noche and estado = 'pendiente_pago' and vence <= now();
$$;
create function privado.confirmar_reserva(p_reserva uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas; k uuid; letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; cod text;
begin
  select * into r from public.reservas where id = p_reserva for update;
  if r.entradas > 0 then
    loop
      b := extensions.gen_random_bytes(10); select string_agg(substr(letras, 1 + get_byte(b, i) % length(letras), 1), '') into cod from generate_series(0, 9) i;
      exit when not exists (select 1 from public.codigos where codigo = cod);
    end loop;
    insert into public.codigos (local_id, noche_id, codigo, nombre, tipo, cupo, de_mesa) values (r.local_id, r.noche_id, cod, 'Reserva de mesa', 'cortesia', least(r.entradas, r.personas), true) returning id into k;
    -- Quien reserva usa una de las entradas del grupo, salvo que ya tenga la suya.
    if r.user_id is not null and not exists (select 1 from public.entradas where noche_id = r.noche_id and user_id = r.user_id and estado <> 'pendiente_pago') then
      insert into public.codigo_usos (codigo_id, user_id) values (k, r.user_id);
    end if;
  end if;
  update public.reservas set estado = 'confirmada', vence = null, codigo_id = k where id = r.id;
end $$;
-- Al soltar la mesa, las entradas que regalaba y nadie ha usado dejan de servir.
create function privado.soltar_reserva(p_reserva uuid, p_devolver boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas;
begin
  update public.reservas set estado = 'cancelada' where id = p_reserva returning * into r;
  if r.codigo_id is not null then
    delete from public.entradas e using public.codigo_usos s where s.codigo_id = r.codigo_id and s.entrada_id = e.id and e.estado = 'vigente' and e.tipo = 'Cortes\xEDa';
    update public.codigos set activo = false where id = r.codigo_id;
  end if;
  if p_devolver then update public.pagos set estado = 'por_reembolsar' where reserva_id = r.id and estado = 'pagado' and monto > 0; end if;
end $$;
-- Reserva a la que pertenece una entrada: la de quien reserv\xF3 o la de quien us\xF3 una entrada del grupo.
create function privado.reserva_de(p_noche uuid, p_user uuid) returns public.reservas
language sql stable security definer set search_path = '' as $$
  select r.* from public.reservas r where r.noche_id = p_noche and r.estado in ('confirmada','llego')
    and (r.user_id = p_user or exists (select 1 from public.codigo_usos s where s.codigo_id = r.codigo_id and s.user_id = p_user))
  order by r.user_id = p_user desc nulls last limit 1;
$$;

-- \u2500\u2500 App \u2500\u2500
create function public.mesas_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('noche_id', n.id, 'noche', n.nombre, 'local', l.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen,
    'devuelve_hasta', n.abre - make_interval(hours => l.mesas_cancela_h),
    'mesas', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'sector', m.sector, 'capacidad', m.capacidad, 'abono', m.abono, 'minimo', m.minimo, 'entradas', m.entradas, 'descripcion', m.descripcion,
        'libre', not exists (select 1 from public.reservas r where r.noche_id = n.id and r.mesa_id = m.id and r.user_id is distinct from privado.yo() and (r.estado in ('confirmada','llego') or (r.estado = 'pendiente_pago' and r.vence > now()))))
        order by m.sector, length(m.nombre), m.nombre), '[]') from public.mesas m where m.local_id = l.id and m.activa and m.en_app))
  from public.noches n join public.locales l on l.id = n.local_id
  where n.id = p_noche and n.publicada and n.cerrada_en is null and n.cierra > now() and privado.yo() is not null;
$$;

create function public.reservar_mesa(p_noche uuid, p_mesa uuid, p_personas int, p_motivo text, p_nota text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; m public.mesas; r public.reservas; pago uuid;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada;
  if n.id is null then raise exception 'Esa noche ya no est\xE1 disponible.'; end if;
  select * into m from public.mesas where id = p_mesa and local_id = n.local_id and activa and en_app for update; -- de a una persona por mesa
  if m.id is null then raise exception 'Esa mesa ya no est\xE1 disponible.'; end if;
  if p_personas is null or p_personas < 1 or p_personas > m.capacidad then raise exception 'Esta mesa es para % personas como m\xE1ximo.', m.capacidad; end if;
  perform privado.soltar_vencidas(n.id);
  if exists (select 1 from public.reservas where noche_id = n.id and user_id = u and estado in ('confirmada','llego')) then raise exception 'Ya tienes una mesa para esa noche.'; end if;
  update public.reservas set estado = 'cancelada' where noche_id = n.id and user_id = u and estado = 'pendiente_pago'; -- empez\xF3 con otra y cambi\xF3 de idea
  if exists (select 1 from public.reservas where noche_id = n.id and mesa_id = m.id and estado in ('pendiente_pago','confirmada','llego')) then raise exception 'Alguien acaba de tomar esa mesa. Elige otra.'; end if;
  insert into public.reservas (local_id, noche_id, mesa_id, user_id, origen, nombre, telefono, personas, motivo, nota, estado, abono, minimo, entradas, devuelve_hasta, vence)
    select n.local_id, n.id, m.id, u, 'app', p.nombre, au.phone, p_personas, coalesce(p_motivo, 'Salida con amistades'), trim(coalesce(p_nota, '')), 'pendiente_pago', m.abono, m.minimo, m.entradas,
      n.abre - make_interval(hours => l.mesas_cancela_h), now() + interval '10 minutes'
    from public.perfiles p join auth.users au on au.id = p.user_id join public.locales l on l.id = n.local_id where p.user_id = u returning * into r;
  if m.abono = 0 then perform privado.confirmar_reserva(r.id); return jsonb_build_object('reserva_id', r.id); end if;
  insert into public.pagos (local_id, user_id, reserva_id, monto) values (n.local_id, u, r.id, m.abono) returning id into pago;
  return jsonb_build_object('reserva_id', r.id, 'pago_id', pago, 'monto', m.abono);
end $$;

-- Lo que la portada de la app necesita: mis mesas y en qu\xE9 noches quedan.
create function public.mis_mesas() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reservas', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'noche_id', n.id, 'noche', n.nombre, 'local', l.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'mesa', m.nombre, 'sector', m.sector,
        'personas', r.personas, 'motivo', r.motivo, 'abono', r.abono, 'minimo', r.minimo, 'entradas', least(r.entradas, r.personas), 'estado', r.estado, 'devuelve_hasta', r.devuelve_hasta,
        'codigo', k.codigo, 'usadas', (select count(*) from public.codigo_usos s where s.codigo_id = k.id)) order by n.abre), '[]')
      from public.reservas r join public.noches n on n.id = r.noche_id join public.locales l on l.id = r.local_id join public.mesas m on m.id = r.mesa_id left join public.codigos k on k.id = r.codigo_id
      where r.user_id = privado.yo() and r.estado in ('confirmada','llego') and n.cerrada_en is null and n.cierra > now()),
    'noches', (select coalesce(jsonb_object_agg(n.id, x.libres), '{}') from public.noches n
      cross join lateral (select count(*) as libres from public.mesas m where m.local_id = n.local_id and m.activa and m.en_app
        and not exists (select 1 from public.reservas r where r.noche_id = n.id and r.mesa_id = m.id and (r.estado in ('confirmada','llego') or (r.estado = 'pendiente_pago' and r.vence > now())))) x
      where n.publicada and n.cerrada_en is null and n.cierra > now() and x.libres > 0));
$$;

create function public.cancelar_mi_reserva(p_reserva uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.reservas; dev boolean;
begin
  select * into r from public.reservas where id = p_reserva and user_id = privado.yo() for update;
  if r.id is null or r.estado not in ('pendiente_pago','confirmada') then raise exception 'Esa reserva ya no se puede cancelar.'; end if;
  dev := now() <= r.devuelve_hasta;
  perform privado.soltar_reserva(r.id, dev);
  return jsonb_build_object('devuelve', dev and exists (select 1 from public.pagos where reserva_id = r.id and estado = 'por_reembolsar'));
end $$;

-- \u2500\u2500 Portal. Recepci\xF3n ve qui\xE9n viene y marca la llegada; los tel\xE9fonos y la plata son de quien lleva las mesas. \u2500\u2500
create function public.reservas_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l uuid := (select local_id from public.noches where id = p_noche); lleva boolean;
begin
  perform privado.exigir_rol(l, 'admin', 'mesas', 'recepcion'); lleva := privado.tiene_rol(l, 'admin', 'mesas');
  return (with r as (
      select r.mesa_id, r.estado, jsonb_build_object('id', r.id, 'mesa', m.nombre, 'sector', m.sector, 'nombre', r.nombre, 'personas', r.personas, 'motivo', r.motivo, 'nota', r.nota, 'estado', r.estado, 'origen', r.origen, 'llego_en', r.llego_en, 'vence', r.vence, 'creado', r.creado,
          'entradas', least(r.entradas, r.personas), 'entraron', (select count(*) from public.codigo_usos s join public.entradas e on e.id = s.entrada_id where s.codigo_id = r.codigo_id and e.estado = 'usada'))
        || case when lleva then jsonb_build_object('telefono', r.telefono, 'abono', r.abono, 'minimo', r.minimo, 'codigo', k.codigo, 'usadas', (select count(*) from public.codigo_usos s where s.codigo_id = r.codigo_id),
          'pagado', (select coalesce(sum(g.monto), 0) from public.pagos g where g.reserva_id = r.id and g.estado = 'pagado'), 'por_devolver', (select coalesce(sum(g.monto), 0) from public.pagos g where g.reserva_id = r.id and g.estado = 'por_reembolsar')) else '{}' end as j, r.creado
      from public.reservas r join public.mesas m on m.id = r.mesa_id left join public.codigos k on k.id = r.codigo_id
      where r.noche_id = p_noche and not (r.estado = 'pendiente_pago' and r.vence <= now()))
    select jsonb_build_object(
      'mesas', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre, 'sector', m.sector, 'capacidad', m.capacidad, 'abono', m.abono, 'minimo', m.minimo, 'entradas', m.entradas, 'en_app', m.en_app, 'reserva', a.j) order by m.sector, length(m.nombre), m.nombre), '[]')
        from public.mesas m left join r a on a.mesa_id = m.id and a.estado in ('pendiente_pago','confirmada','llego') where m.local_id = l and (m.activa or a.mesa_id is not null)),
      'otras', (select coalesce(jsonb_agg(r.j order by r.creado desc), '[]') from r where r.estado = 'no_llego' or (r.estado = 'cancelada' and lleva and (coalesce((r.j->>'pagado')::int, 0) + coalesce((r.j->>'por_devolver')::int, 0) > 0 or r.j->>'origen' = 'local')))));
end $$;

create function privado.anotar_abono(r public.reservas, p_monto int, p_medio text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige c\xF3mo pag\xF3.'; end if;
  if p_monto is null or p_monto not between 1 and 5000000 then raise exception 'Revisa el monto del abono.'; end if;
  insert into public.pagos (local_id, reserva_id, monto, proveedor, estado) values (r.local_id, r.id, p_monto, p_medio, 'pagado');
end $$;
create function public.reservar_en_local(p_noche uuid, p_mesa uuid, p_nombre text, p_telefono text, p_personas int, p_motivo text, p_nota text, p_abono int default 0, p_medio text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare n public.noches; m public.mesas; r public.reservas;
begin
  select * into n from public.noches where id = p_noche; perform privado.exigir_rol(n.local_id, 'admin', 'mesas');
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya termin\xF3.'; end if;
  select * into m from public.mesas where id = p_mesa and local_id = n.local_id and activa for update;
  if m.id is null then raise exception 'Esa mesa ya no existe.'; end if;
  if p_personas is null or p_personas < 1 or p_personas > m.capacidad then raise exception 'Esta mesa es para % personas como m\xE1ximo.', m.capacidad; end if;
  if coalesce(trim(p_nombre), '') = '' then raise exception 'Escribe a nombre de qui\xE9n queda.'; end if;
  perform privado.soltar_vencidas(n.id);
  if exists (select 1 from public.reservas where noche_id = n.id and mesa_id = m.id and estado in ('pendiente_pago','confirmada','llego')) then raise exception 'Alguien acaba de tomar esa mesa. Elige otra.'; end if;
  insert into public.reservas (local_id, noche_id, mesa_id, origen, nombre, telefono, personas, motivo, nota, estado, abono, minimo, entradas)
    values (n.local_id, n.id, m.id, 'local', trim(p_nombre), nullif(regexp_replace(coalesce(p_telefono, ''), '\\D', '', 'g'), ''), p_personas, coalesce(p_motivo, 'Salida con amistades'), trim(coalesce(p_nota, '')), 'confirmada', m.abono, m.minimo, m.entradas) returning * into r;
  perform privado.confirmar_reserva(r.id);
  if coalesce(p_abono, 0) <> 0 then perform privado.anotar_abono(r, p_abono, p_medio); end if;
  return r.id;
end $$;
create function public.abonar_reserva(p_reserva uuid, p_monto int, p_medio text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas;
begin
  select * into r from public.reservas where id = p_reserva for update; perform privado.exigir_rol(r.local_id, 'admin', 'mesas');
  if r.estado not in ('confirmada','llego') then raise exception 'Esa reserva ya no est\xE1 activa.'; end if;
  if exists (select 1 from public.pagos where reserva_id = r.id and estado = 'pagado') then raise exception 'Esa reserva ya tiene su abono.'; end if;
  perform privado.anotar_abono(r, p_monto, p_medio);
end $$;
create function public.marcar_reserva(p_reserva uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas; n public.noches;
begin
  select * into r from public.reservas where id = p_reserva for update;
  if p_estado = 'no_llego' then perform privado.exigir_rol(r.local_id, 'admin', 'mesas'); else perform privado.exigir_rol(r.local_id, 'admin', 'mesas', 'recepcion'); end if;
  select * into n from public.noches where id = r.noche_id;
  if n.abre > now() then raise exception 'La llegada se marca cuando el evento est\xE1 abierto.'; end if;
  if not ((p_estado = 'llego' and r.estado in ('confirmada','llego')) or (p_estado = 'confirmada' and r.estado in ('llego','no_llego')) or (p_estado = 'no_llego' and r.estado = 'confirmada')) then raise exception 'La reserva cambi\xF3. Actualiza la pantalla.'; end if;
  begin update public.reservas set estado = p_estado, llego_en = case when p_estado = 'llego' then coalesce(llego_en, now()) end where id = r.id;
  exception when unique_violation then raise exception 'Esa mesa ya la tom\xF3 otra persona. Anota la reserva en otra mesa.'; end;
end $$;
create function public.cancelar_reserva(p_reserva uuid, p_devolver boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reservas;
begin
  select * into r from public.reservas where id = p_reserva for update; perform privado.exigir_rol(r.local_id, 'admin', 'mesas');
  if r.estado not in ('pendiente_pago','confirmada','no_llego') then raise exception 'Esa reserva ya no se puede cancelar.'; end if;
  perform privado.soltar_reserva(r.id, coalesce(p_devolver, true));
end $$;

-- \u2500\u2500 Lo que ya exist\xEDa y ahora tambi\xE9n conoce las mesas \u2500\u2500
create or replace function privado.confirmar_pago(p_pago uuid, p_proveedor text, p_referencia text) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.pagos; pe public.pedidos; n public.noches; r public.reservas;
begin
  select * into g from public.pagos where id = p_pago for update;
  if g.id is null then raise exception 'Pago no encontrado.'; end if;
  if g.estado <> 'pendiente' then return; end if; -- la pasarela puede avisar dos veces
  update public.pagos set estado = 'pagado', proveedor = p_proveedor, referencia = p_referencia where id = g.id;
  if g.entrada_id is not null then
    update public.entradas set estado = 'vigente' where id = g.entrada_id and estado = 'pendiente_pago';
  elsif g.reserva_id is not null then
    select * into r from public.reservas where id = g.reserva_id for update;
    select * into n from public.noches where id = r.noche_id;
    if r.estado = 'pendiente_pago' and n.cerrada_en is null and n.cierra > now() then perform privado.confirmar_reserva(r.id);
    else update public.pagos set estado = 'por_reembolsar' where id = g.id; end if; -- pag\xF3 tarde y la mesa ya se solt\xF3
  elsif g.pedido_id is not null then
    select * into pe from public.pedidos where id = g.pedido_id for update;
    select * into n from public.noches where id = pe.noche_id;
    if pe.estado = 'pendiente_pago' and privado.vigente(n) then
      update public.pedidos set estado = case when es_invitacion then 'invitacion' else 'pagado' end, pagado_en = now() where id = pe.id;
    else -- pag\xF3 cuando el pedido ya no se puede atender
      update public.pagos set estado = 'por_reembolsar' where id = g.id;
    end if;
  end if;
end $$;

create or replace function public.caja_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'numeros');
  return (with m as (
      select g.creado, case when g.entrada_id is not null then 'Entrada' when g.reserva_id is not null then 'Mesa' else 'Barra' end as concepto, p.codigo, case when rv.origen = 'local' then 'manual' else coalesce(p.canal, 'app') end as canal, p.estado as pedido,
        case when rv.id is not null then 'Abono, ' || (select nombre from public.mesas where id = rv.mesa_id) else (select string_agg(i.cantidad || ' ' || i.nombre, ', ' order by i.id) from public.pedido_items i where i.pedido_id = p.id) end as detalle,
        coalesce(g.proveedor, 'sin dato') as medio, g.monto, g.estado, g.referencia, g.boleta_folio
      from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas rv on rv.id = g.reserva_id
      where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = n.id or e.noche_id = n.id or rv.noche_id = n.id))
    select jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cerrada', n.cerrada_en is not null, 'otra_caja', n.otra_caja,
      'medios', (select coalesce(jsonb_agg(to_jsonb(x) order by x.medio, x.concepto), '[]') from (select medio, concepto, count(*)::int as cantidad, sum(monto)::int as cobrado,
          coalesce(sum(monto) filter (where estado = 'reembolsado'), 0)::int as reembolsado, coalesce(sum(monto) filter (where estado = 'por_reembolsar'), 0)::int as por_reembolsar,
          coalesce(sum(monto) filter (where estado = 'pagado'), 0)::int as neto from m group by 1, 2) x),
      'movimientos', (select coalesce(jsonb_agg(to_jsonb(m) order by m.creado), '[]') from m)));
end $$;
create or replace function privado.ventas_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'fecha', g.creado, 'tipo', case when g.entrada_id is not null then 'entrada' when g.reserva_id is not null then 'mesa' else 'barra' end, 'pedido', p.codigo, 'canal', case when rv.origen = 'local' then 'manual' else coalesce(p.canal, 'app') end,
      'medio', coalesce(g.proveedor, 'sin dato'), 'monto', g.monto, 'estado', g.estado, 'boleta', g.boleta_folio,
      'productos', (select coalesce(jsonb_agg(jsonb_build_object('sku', d.sku, 'nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio) order by i.id), '[]') from public.pedido_items i left join public.productos d on d.id = i.producto_id where i.pedido_id = p.id)) order by g.creado, g.id), '[]')
  from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas rv on rv.id = g.reserva_id
  where g.estado <> 'pendiente' and g.monto > 0 and (p.noche_id = p_noche or e.noche_id = p_noche or rv.noche_id = p_noche);
$$;
create or replace function public.reembolsos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'monto', g.monto, 'estado', g.estado, 'proveedor', g.proveedor, 'referencia', g.referencia, 'codigo', p.codigo,
      'mesa', m.nombre, 'motivo', case when rv.id is not null then 'Reserva de mesa cancelada' else p.motivo end, 'nombre', coalesce(rv.nombre, pf.nombre), 'creado', g.creado) order by g.estado, g.creado desc), '[]')
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.perfiles pf on pf.user_id = g.user_id left join public.reservas rv on rv.id = g.reserva_id left join public.mesas m on m.id = rv.mesa_id
    where g.local_id = p_local and (g.estado = 'por_reembolsar' or (g.estado = 'reembolsado' and g.creado > now() - interval '30 days')));
end $$;

do $$ declare x record; d text; begin -- cambios de una l\xEDnea en funciones que se conservan
  for x in select * from (values
    ('public.resumen_noche(uuid)'::regprocedure, '    ''pedidos'', (select', '    ''ventas_mesas'', (select coalesce(sum(g.monto), 0) from public.pagos g join public.reservas r on r.id = g.reserva_id where r.noche_id = n.id and g.estado = ''pagado''),
    ''mesas'', (select jsonb_build_object(''reservadas'', count(*), ''llegaron'', count(*) filter (where estado = ''llego''), ''personas'', coalesce(sum(personas), 0)) from public.reservas where noche_id = n.id and estado in (''confirmada'',''llego'')),
    ''pedidos'', (select'),
    ('public.codigos_local(uuid)', 'where c.local_id = p_local and (', 'where c.local_id = p_local and not c.de_mesa and ('),
    ('public.ver_codigo(text)', '''estado'', case', '''mesa'', (select m.nombre from public.reservas r join public.mesas m on m.id = r.mesa_id where r.codigo_id = c.id), ''estado'', case'),
    -- Los tel\xE9fonos y notas de una reserva no se guardan m\xE1s de 30 d\xEDas.
    ('public.tarea_cerrar_vencidas()', '  delete from privado.espejo_sesiones', '  update public.reservas r set telefono = null, nota = '''' from public.noches x where x.id = r.noche_id and x.cierra < now() - interval ''30 days'' and (r.telefono is not null or r.nota <> '''');
  delete from privado.espejo_sesiones'),
    ('public.eliminar_cuenta()', '  delete from auth.users', '  perform privado.soltar_reserva(r.id, now() <= r.devuelve_hasta) from public.reservas r join public.noches n on n.id = r.noche_id where r.user_id = u and r.estado in (''pendiente_pago'',''confirmada'') and n.cerrada_en is null and n.cierra > now();
  update public.reservas set nombre = ''Cuenta eliminada'', telefono = null, nota = '''' where user_id = u;
  delete from auth.users')) v(f, de, a) loop
    d := pg_get_functiondef(x.f); if position(x.de in d) = 0 then raise exception 'No se pudo ajustar %', x.f; end if;
    execute replace(d, x.de, x.a);
  end loop; end $$;

-- Puerta: al escanear se ve la mesa, y la primera persona del grupo que entra marca su llegada.
alter function public.puerta_escanear(text) rename to puerta_escanear_base; alter function public.puerta_escanear_base(text) set schema privado;
alter function public.puerta_confirmar(uuid) rename to puerta_confirmar_base; alter function public.puerta_confirmar_base(uuid) set schema privado;
create function privado.mesa_de_entrada(p_entrada uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', m.nombre, 'sector', m.sector, 'reserva', r.nombre, 'personas', r.personas, 'motivo', r.motivo)
  from public.entradas e cross join lateral privado.reserva_de(e.noche_id, e.user_id) r join public.mesas m on m.id = r.mesa_id where e.id = p_entrada;
$$;
create function public.puerta_escanear(p_qr text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d jsonb := privado.puerta_escanear_base(p_qr);
begin return d || jsonb_build_object('mesa', privado.mesa_de_entrada((d->>'entrada_id')::uuid)); end $$;
create function public.puerta_confirmar(p_entrada uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d jsonb := privado.puerta_confirmar_base(p_entrada);
begin
  update public.reservas r set estado = 'llego', llego_en = now() from public.entradas e where e.id = p_entrada and r.id = (privado.reserva_de(e.noche_id, e.user_id)).id and r.estado = 'confirmada';
  return d || jsonb_build_object('mesa', privado.mesa_de_entrada(p_entrada));
end $$;
alter function public.puerta_estado(uuid) rename to puerta_estado_base; alter function public.puerta_estado_base(uuid) set schema privado;
create function public.puerta_estado(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select privado.puerta_estado_base(p_local) || jsonb_build_object('noche_id', (privado.noche_vigente(p_local)).id);
$$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.soltar_vencidas(uuid), privado.confirmar_reserva(uuid), privado.soltar_reserva(uuid, boolean), privado.reserva_de(uuid, uuid), privado.anotar_abono(public.reservas, int, text), privado.mesa_de_entrada(uuid),
  privado.puerta_escanear_base(text), privado.puerta_confirmar_base(uuid), privado.puerta_estado_base(uuid) from authenticated;
revoke execute on function public.mesas_noche(uuid), public.reservar_mesa(uuid, uuid, int, text, text), public.mis_mesas(), public.cancelar_mi_reserva(uuid), public.reservas_noche(uuid),
  public.reservar_en_local(uuid, uuid, text, text, int, text, text, int, text), public.abonar_reserva(uuid, int, text), public.marcar_reserva(uuid, text), public.cancelar_reserva(uuid, boolean),
  public.puerta_escanear(text), public.puerta_confirmar(uuid), public.puerta_estado(uuid) from public, anon;
grant execute on function public.mesas_noche(uuid), public.reservar_mesa(uuid, uuid, int, text, text), public.mis_mesas(), public.cancelar_mi_reserva(uuid), public.reservas_noche(uuid),
  public.reservar_en_local(uuid, uuid, text, text, int, text, text, int, text), public.abonar_reserva(uuid, int, text), public.marcar_reserva(uuid, text), public.cancelar_reserva(uuid, boolean),
  public.puerta_escanear(text), public.puerta_confirmar(uuid), public.puerta_estado(uuid) to authenticated;

-- Desvelo \xB7 m\xE1s g\xE9neros de m\xFAsica y aviso de pista sin grabar.

alter table public.perfiles drop constraint perfiles_musica_check, add constraint perfiles_musica_check
  check (musica <@ array['Reggaet\xF3n','Reggaet\xF3n antiguo','Urbano chileno','Corridos','Cumbia','Salsa y bachata','Pop','Rock','Electr\xF3nica','Techno','House']);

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

-- Desvelo \xB7 suma trap y pachanga a los g\xE9neros de m\xFAsica.
alter table public.perfiles drop constraint perfiles_musica_check, add constraint perfiles_musica_check
  check (musica <@ array['Trap','Reggaet\xF3n','Electr\xF3nica','Pachanga','Corridos','Urbano chileno','Reggaet\xF3n antiguo','Techno','House','Cumbia','Salsa y bachata','Pop','Rock']);

-- Desvelo \xB7 la foto del espejo activa el match. Cada local puede apagar la exigencia.

alter table public.locales add column match_con_espejo boolean not null default true;
grant update (match_con_espejo) on public.locales to authenticated;

-- \xBFLe falta la foto de esta noche para usar el match? Quitarla lo pausa; tomarse otra lo reactiva. Los chats ya abiertos siguen.
create function privado.falta_espejo(p_noche uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select l.match_con_espejo and not exists (
    select 1 from public.fotos f where f.user_id = p_user and f.noche_id = p_noche and f.tipo = 'espejo' and f.retirada_en is null)
  from public.noches n join public.locales l on l.id = n.local_id where n.id = p_noche;
$$;
revoke execute on function privado.falta_espejo(uuid, uuid) from public, anon, authenticated;

-- Se ven entre s\xED solo quienes tienen el match activo. De aqu\xED dependen Explorar, los likes y el acceso a las fotos.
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
    ('public.dar_like(uuid)'::regprocedure, '  if not privado.visible(', '  if privado.falta_espejo(e.noche_id, u) then raise exception ''Activa el match con tu foto del espejo m\xE1gico.''; end if;' || chr(10) || '  if not privado.visible('),
    ('privado.texto_consentimiento(text)'::regprocedure, 'Es opcional y no condiciona mi entrada.', 'Es opcional: sin ella entro igual y uso la barra y las mesas, pero no el match, si el local lo pide as\xED.')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
    execute replace(d, de, a);
  end loop;
end $$;

-- Desvelo \xB7 seguridad. Un aviso de ayuda deja de ser una fila y pasa a tener recorrido: enviado, visto, va alguien en camino, lleg\xF3, cerrado.
-- La persona ve cada paso en su tel\xE9fono, el guardia sabe a qui\xE9n buscar y administraci\xF3n sabe cu\xE1nto se demoran.

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Avisos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
alter table public.ayudas drop constraint ayudas_estado_check;
alter table public.ayudas
  add constraint ayudas_estado_check check (estado in ('abierta','en_camino','llego','atendida','anulada')),
  add column motivo text check (length(motivo) <= 60),
  add column sobre uuid references auth.users on delete set null,       -- qui\xE9n le molesta, solo si quiso decirlo
  add column pedida_por uuid references auth.users on delete set null,  -- cuando el aviso lo da alguien del equipo
  add column puesto text,                                               -- desde d\xF3nde lo dio: Puerta, Barra\u2026
  add column avisos int not null default 1,
  add column avisado_en timestamptz not null default now(),             -- cambia al insistir: la pantalla vuelve a sonar
  add column visto_en timestamptz,
  add column va uuid references auth.users on delete set null,
  add column en_camino_en timestamptz,
  add column llego_en timestamptz,
  add column cerrada_en timestamptz,
  add column resultado text check (resultado in ('Se convers\xF3 y qued\xF3 bien','Se acompa\xF1\xF3 a la persona','Se retir\xF3 a alguien del local','Atenci\xF3n de salud','Se llam\xF3 a Carabineros','Falsa alarma')),
  add column nota text check (length(nota) <= 300);
create index on public.ayudas (local_id, creado desc);

-- Qui\xE9n de seguridad est\xE1 de turno con la pantalla abierta.
create table public.turnos_seguridad (
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  zona text, desde timestamptz not null default now(), visto timestamptz not null default now(),
  primary key (local_id, user_id)
);
alter table public.turnos_seguridad enable row level security;
revoke all on public.turnos_seguridad from anon, authenticated;
grant all on public.turnos_seguridad to service_role;

create function privado.ayuda_activa(p_estado text) returns boolean
language sql immutable set search_path = '' as $$ select p_estado in ('abierta','en_camino','llego') $$;

create function privado.nombre_equipo(p_local uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select nombre from public.equipo where local_id = p_local and user_id = p_user limit 1;
$$;

-- La entrada con que se puede pedir ayuda: adentro, y tambi\xE9n durante la hora siguiente al cierre.
create function privado.entrada_ayuda(p_user uuid) returns public.entradas
language sql stable security definer set search_path = '' as $$
  select e.* from public.entradas e join public.noches n on n.id = e.noche_id
  where e.user_id = p_user and e.estado = 'usada' and n.abre <= now() and least(coalesce(n.cerrada_en, n.cierra), n.cierra) > now() - interval '1 hour'
  order by e.ingreso_en desc limit 1;
$$;

drop function public.pedir_ayuda(uuid);
create function public.pedir_ayuda(p_zona uuid default null, p_motivo text default null, p_sobre uuid default null, p_insistir boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); e public.entradas := privado.entrada_ayuda(u); l uuid; v uuid; z text;
begin
  if e.id is null then raise exception 'El aviso a seguridad funciona cuando est\xE1s dentro del local. Si est\xE1s en peligro, llama al 133.'; end if;
  select local_id into l from public.noches where id = e.noche_id;
  select nombre into z from public.zonas where id = p_zona and local_id = l;
  if p_sobre is not null and (p_sobre = u or not exists (select 1 from public.entradas where noche_id = e.noche_id and user_id = p_sobre and estado = 'usada')) then
    raise exception 'Esa persona no est\xE1 en esta noche.';
  end if;
  perform 1 from public.entradas where id = e.id for update; -- dos toques seguidos no crean dos avisos
  select id into v from public.ayudas where user_id = u and noche_id = e.noche_id and privado.ayuda_activa(estado);
  if v is null then
    insert into public.ayudas (local_id, noche_id, user_id, zona, motivo, sobre) values (l, e.noche_id, u, z, nullif(trim(p_motivo), ''), p_sobre) returning id into v;
  else
    update public.ayudas set zona = coalesce(z, zona), motivo = coalesce(nullif(trim(p_motivo), ''), motivo), sobre = coalesce(p_sobre, sobre),
      avisos = avisos + p_insistir::int, avisado_en = case when p_insistir then now() else avisado_en end where id = v;
  end if;
  return v;
end $$;

create function public.anular_ayuda() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ayudas set estado = 'anulada', cerrada_en = now() where user_id = privado.yo() and privado.ayuda_activa(estado);
end $$;

-- Lo que ve quien pidi\xF3 ayuda. Un aviso cerrado se sigue mostrando un rato, por si necesita pedir otra vez.
create function public.mi_ayuda() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := privado.yo(); e public.entradas := privado.entrada_ayuda(u); l uuid;
begin
  if e.id is null then return jsonb_build_object('puede', false, 'zonas', '[]'::jsonb, 'ayuda', null); end if;
  select local_id into l from public.noches where id = e.noche_id;
  return jsonb_build_object('puede', true,
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre) order by nombre), '[]') from public.zonas where local_id = l and activa),
    'ayuda', (select jsonb_build_object('id', a.id, 'estado', a.estado, 'zona', a.zona, 'motivo', a.motivo, 'sobre', a.sobre, 'creado', a.creado, 'avisado_en', a.avisado_en,
        'visto', a.visto_en is not null, 'va', privado.nombre_equipo(l, a.va))
      from public.ayudas a where a.user_id = u and a.noche_id = e.noche_id
        and (privado.ayuda_activa(a.estado) or (a.estado = 'atendida' and a.cerrada_en > now() - interval '10 minutes')) order by a.creado desc limit 1));
end $$;

-- La foto con que el guardia reconoce a la persona: la de esta noche o, si no hay, una de su galer\xEDa.
create function privado.foto_reconocer(p_user uuid, p_noche uuid) returns text
language sql stable security definer set search_path = '' as $$
  select f.ruta from public.fotos f where f.user_id = p_user and f.estado = 'aprobada' and f.retirada_en is null and (f.tipo = 'galeria' or f.noche_id = p_noche)
  order by (f.tipo = 'espejo') desc, f.creado limit 1;
$$;

create or replace function public.ayudas_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nombre', p.nombre, 'zona', a.zona, 'estado', a.estado, 'creado', a.creado, 'motivo', a.motivo,
      'avisos', a.avisos, 'avisado_en', a.avisado_en, 'visto', a.visto_en is not null, 'puesto', a.puesto, 'pedida_por', privado.nombre_equipo(p_local, a.pedida_por),
      'va', privado.nombre_equipo(p_local, a.va), 'voy_yo', coalesce(a.va = auth.uid(), false), 'en_camino_en', a.en_camino_en, 'llego_en', a.llego_en, 'cerrada_en', a.cerrada_en,
      'cerro', privado.nombre_equipo(p_local, a.atendida_por), 'resultado', a.resultado, 'nota', a.nota,
      -- Las fotos se muestran solo mientras el aviso est\xE1 abierto.
      'foto', case when privado.ayuda_activa(a.estado) then privado.foto_reconocer(a.user_id, a.noche_id) end,
      'sobre', case when a.sobre is not null then jsonb_build_object('nombre', s.nombre, 'suspendido', privado.suspendido(p_local, a.sobre),
        'foto', case when privado.ayuda_activa(a.estado) then privado.foto_reconocer(a.sobre, a.noche_id) end) end)
      order by privado.ayuda_activa(a.estado) desc, (a.estado = 'abierta') desc, case when privado.ayuda_activa(a.estado) then a.creado end, a.creado desc), '[]')
    from public.ayudas a left join public.perfiles p on p.user_id = a.user_id left join public.perfiles s on s.user_id = a.sobre
    where a.local_id = p_local and (privado.ayuda_activa(a.estado) or a.creado > now() - interval '12 hours'));
end $$;

-- \xABLo vio seguridad\xBB se marca solo cuando una pantalla de seguridad lo est\xE1 mostrando.
create function public.ayudas_vistas(p_local uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  update public.ayudas set visto_en = now() where local_id = p_local and visto_en is null and privado.ayuda_activa(estado);
end $$;

create function public.turno_seguridad(p_local uuid, p_activo boolean, p_zona text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  if not p_activo then delete from public.turnos_seguridad where local_id = p_local and user_id = auth.uid(); return; end if;
  insert into public.turnos_seguridad (local_id, user_id, zona) values (p_local, auth.uid(), left(p_zona, 40))
    on conflict (local_id, user_id) do update set zona = excluded.zona, visto = now(),
      desde = case when public.turnos_seguridad.visto < now() - interval '10 minutes' then now() else public.turnos_seguridad.desde end;
end $$;

-- Lo que ve todo el equipo en cualquier puesto: que hay un aviso, d\xF3nde y hace cu\xE1nto. Sin nombre, foto ni motivo.
create function public.ayudas_alerta(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'barra', 'seguridad', 'admin');
  return jsonb_build_object(
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre) order by nombre), '[]') from public.zonas where local_id = p_local and activa),
    'avisos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'zona', a.zona, 'estado', a.estado, 'creado', a.creado, 'avisado_en', a.avisado_en, 'puesto', a.puesto,
        'mio', coalesce(a.pedida_por = auth.uid(), false), 'va', privado.nombre_equipo(p_local, a.va), 'voy_yo', coalesce(a.va = auth.uid(), false),
        'nombre', case when a.va = auth.uid() then p.nombre end) order by a.creado), '[]')
      from public.ayudas a left join public.perfiles p on p.user_id = a.user_id where a.local_id = p_local and privado.ayuda_activa(a.estado)));
end $$;

-- Puerta, barra o administraci\xF3n llaman a seguridad.
create function public.pedir_seguridad(p_local uuid, p_zona uuid default null, p_motivo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare n uuid := (privado.noche_vigente(p_local)).id; z text; v uuid; r text;
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'barra', 'seguridad', 'admin');
  if n is null then select id into n from public.noches where local_id = p_local and abre <= now() order by abre desc limit 1; end if;
  if n is null then raise exception 'Todav\xEDa no hay una noche abierta.'; end if;
  select nombre into z from public.zonas where id = p_zona and local_id = p_local;
  select case rol when 'recepcion' then 'Puerta' when 'barra' then 'Barra' when 'seguridad' then 'Seguridad' when 'admin' then 'Administraci\xF3n' else 'Equipo' end into r
    from public.equipo where local_id = p_local and user_id = auth.uid();
  select id into v from public.ayudas where local_id = p_local and pedida_por = auth.uid() and estado = 'abierta' for update;
  if v is not null then
    update public.ayudas set zona = coalesce(z, zona), motivo = coalesce(nullif(trim(p_motivo), ''), motivo), avisos = avisos + 1, avisado_en = now() where id = v;
  else
    insert into public.ayudas (local_id, noche_id, zona, motivo, pedida_por, puesto) values (p_local, n, z, nullif(trim(p_motivo), ''), auth.uid(), r) returning id into v;
  end if;
  return v;
end $$;

-- Pasos: voy, llegue, soltar (ya no puedo ir) y cerrar. Puerta y barra pueden ir si no hay nadie m\xE1s cerca.
drop function public.atender_ayuda(uuid);
create function public.atender_ayuda(p_ayuda uuid, p_paso text default 'cerrar', p_resultado text default null, p_nota text default null, p_suspender boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.ayudas; u uuid := auth.uid(); jefe boolean;
begin
  select * into a from public.ayudas where id = p_ayuda for update;
  jefe := coalesce(privado.tiene_rol(a.local_id, 'seguridad', 'admin'), false);
  perform privado.exigir_rol(a.local_id, 'recepcion', 'barra', 'seguridad', 'admin');
  if not privado.ayuda_activa(a.estado) then raise exception '%', case when a.estado = 'anulada' then 'La persona avis\xF3 que est\xE1 bien.' else 'Ese aviso ya est\xE1 cerrado.' end; end if;
  if p_paso = 'voy' then
    if a.va is not null and a.va <> u then raise exception 'Ya va %.', coalesce(privado.nombre_equipo(a.local_id, a.va), 'otra persona del equipo'); end if;
    update public.ayudas set estado = 'en_camino', va = u, en_camino_en = coalesce(en_camino_en, now()), visto_en = coalesce(visto_en, now()) where id = a.id;
    return;
  end if;
  if not jefe and a.va is distinct from u then raise exception 'Este aviso lo lleva seguridad.'; end if;
  if p_paso = 'llegue' then
    update public.ayudas set estado = 'llego', va = coalesce(va, u), visto_en = coalesce(visto_en, now()), en_camino_en = coalesce(en_camino_en, now()), llego_en = coalesce(llego_en, now()) where id = a.id;
  elsif p_paso = 'soltar' then
    update public.ayudas set estado = 'abierta', va = null, en_camino_en = null, llego_en = null, avisado_en = now() where id = a.id;
  elsif p_paso = 'cerrar' then
    update public.ayudas set estado = 'atendida', atendida_por = u, visto_en = coalesce(visto_en, now()), cerrada_en = now(), resultado = p_resultado, nota = nullif(trim(p_nota), '') where id = a.id;
    if p_suspender and a.sobre is not null then
      if not jefe then raise exception 'Solo seguridad o administraci\xF3n puede suspender un perfil.'; end if;
      -- Queda en Moderaci\xF3n, desde donde administraci\xF3n la puede levantar.
      insert into public.denuncias (local_id, noche_id, de, sobre, motivo, detalle, estado, resuelta_por)
        values (a.local_id, a.noche_id, a.user_id, a.sobre, 'Me hizo sentir inseguro/a', 'Suspensi\xF3n registrada por seguridad al atender un aviso de ayuda.', 'suspendida', u);
      insert into public.suspensiones (local_id, user_id) values (a.local_id, a.sobre) on conflict do nothing;
    end if;
  else raise exception 'Paso no v\xE1lido.';
  end if;
end $$;

create function public.seguridad_resumen(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  perform privado.exigir_rol(p_local, 'seguridad', 'admin');
  select * into n from public.noches where local_id = p_local and abre <= now() order by abre desc limit 1;
  return jsonb_build_object(
    'turno', (select coalesce(jsonb_agg(jsonb_build_object('nombre', privado.nombre_equipo(p_local, t.user_id), 'zona', t.zona, 'desde', t.desde, 'yo', t.user_id = auth.uid(),
        'ocupado', exists (select 1 from public.ayudas a where a.local_id = p_local and a.va = t.user_id and privado.ayuda_activa(a.estado))) order by t.desde), '[]')
      from public.turnos_seguridad t where t.local_id = p_local and t.visto > now() - interval '90 seconds'),
    'urgentes', (select count(*) from public.denuncias where local_id = p_local and estado = 'abierta' and motivo in ('Me hizo sentir inseguro/a','Parece menor de edad')),
    'noche', (select jsonb_build_object('nombre', n.nombre, 'total', count(*) filter (where estado <> 'anulada'), 'falsas', count(*) filter (where estado = 'anulada' or resultado = 'Falsa alarma'),
        'seg_camino', round(avg(extract(epoch from en_camino_en - creado))), 'seg_llegada', round(avg(extract(epoch from llego_en - creado)))) from public.ayudas where noche_id = n.id),
    'zonas', (select coalesce(jsonb_agg(jsonb_build_object('zona', z, 'n', c) order by c desc, z), '[]') from (select coalesce(zona, 'Sin zona') as z, count(*) as c from public.ayudas where noche_id = n.id and estado <> 'anulada' group by 1) q),
    'historial', case when privado.tiene_rol(p_local, 'admin') then (select coalesce(jsonb_agg(h order by h->>'abre' desc), '[]') from (
        select jsonb_build_object('noche', x.nombre, 'abre', x.abre, 'total', count(*), 'seg_llegada', round(avg(extract(epoch from a.llego_en - a.creado))),
          'retirados', count(*) filter (where a.resultado = 'Se retir\xF3 a alguien del local')) as h
        from public.noches x join public.ayudas a on a.noche_id = x.id and a.estado <> 'anulada' where x.local_id = p_local group by x.id order by x.abre desc limit 8) q) else '[]'::jsonb end);
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Chats: despedirse bien, invitar a bailar \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
alter table public.mensajes add column tipo text not null default 'texto' check (tipo in ('texto','baile','baile_si','baile_no'));
alter table public.matches add column terminado_por uuid references auth.users on delete set null, add column despedida boolean not null default false;

-- Quien termina deja de ver el chat. La otra persona lo ve cerrado solo si hubo despedida.
create or replace function privado.match_vivo(p_match uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.matches m join public.noches n on n.id = m.noche_id
    where m.id = p_match and p_user in (m.a, m.b)
      and (m.terminado_por is null or (m.despedida and m.terminado_por <> p_user))
      and now() < privado.chat_hasta(n)
      and not privado.suspendido(n.local_id, m.a) and not privado.suspendido(n.local_id, m.b)
      and not privado.hay_bloqueo(m.a, m.b));
$$;
create function privado.match_abierto(p_match uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.match_vivo(p_match, p_user) and exists (select 1 from public.matches where id = p_match and terminado_por is null);
$$;
create or replace function privado.es_match(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches m where m.a = least(x, y) and m.b = greatest(x, y) and privado.match_abierto(m.id, x));
$$;

create function privado.recibe_invitaciones(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p.disponibilidad <> 'No disponible por ahora' and not ('Hoy no, gracias' = any(p.invitar)) from public.perfiles p where p.user_id = p_user;
$$;

-- Al bloquear, denunciar o terminar un chat, las invitaciones sin responder se anulan y se devuelve lo pagado.
create function privado.cortar_invitaciones(x uuid, y uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  for k in update public.pedidos set estado = 'anulado', motivo = 'Invitaci\xF3n no aceptada' where es_invitacion and estado = 'invitacion'
      and ((comprador = x and retira = y) or (comprador = y and retira = x)) returning id loop
    update public.pagos set estado = 'por_reembolsar' where pedido_id = k and estado = 'pagado';
  end loop;
end $$;
create function privado.al_bloquear() returns trigger
language plpgsql security definer set search_path = '' as $$ begin perform privado.cortar_invitaciones(new.de, new.a); return null; end $$;
create trigger cortar_invitaciones after insert on public.bloqueos for each row execute function privado.al_bloquear();

create function public.terminar_chat(p_match uuid, p_despedida text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); m public.matches; t text := nullif(trim(p_despedida), '');
begin
  if not privado.match_abierto(p_match, u) then raise exception 'Este chat ya no est\xE1 disponible.'; end if;
  if t is not null then insert into public.mensajes (match_id, de, texto) values (p_match, u, left(t, 200)); end if;
  update public.matches set terminado_por = u, despedida = t is not null where id = p_match returning * into m;
  perform privado.cortar_invitaciones(m.a, m.b);
end $$;

-- \xAB\xBFBailamos?\xBB sin gastar nada. Una pregunta a la vez, y un \xABahora no\xBB vale por toda la noche.
create function public.bailar(p_match uuid, p_respuesta boolean default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); m public.matches; otro uuid; ult public.mensajes; z text;
begin
  if not privado.match_abierto(p_match, u) then raise exception 'Este chat ya no est\xE1 disponible.'; end if;
  select * into m from public.matches where id = p_match for update;
  otro := case when m.a = u then m.b else m.a end;
  select * into ult from public.mensajes where match_id = p_match and tipo <> 'texto' order by id desc limit 1;
  if p_respuesta is not null then
    if ult.tipo is distinct from 'baile' or ult.de = u then raise exception 'Esa invitaci\xF3n ya fue respondida.'; end if;
    insert into public.mensajes (match_id, de, tipo, texto) values (p_match, u, case when p_respuesta then 'baile_si' else 'baile_no' end, case when p_respuesta then '\xA1Vamos!' else 'Ahora no, gracias. \xA1Que disfrutes la noche!' end);
    return;
  end if;
  if (privado.adentro(u)).noche_id is distinct from m.noche_id or (privado.adentro(otro)).noche_id is distinct from m.noche_id then raise exception 'Para invitar a bailar, los dos tienen que estar en el local.'; end if;
  if not privado.recibe_invitaciones(otro) then raise exception 'No est\xE1 recibiendo invitaciones por ahora.'; end if;
  if ult.tipo = 'baile' then raise exception '%', case when ult.de = u then 'Ya le preguntaste. Espera su respuesta.' else 'Te lo pregunt\xF3 primero. Resp\xF3ndele en el chat.' end; end if;
  if exists (select 1 from public.mensajes where match_id = p_match and de = otro and tipo = 'baile_no') then raise exception 'Ya te respondi\xF3 por esta noche. Si cambia de idea, te lo dir\xE1.'; end if;
  select nombre into z from public.zonas where id = case when m.a = u then m.zona_a else m.zona_b end;
  insert into public.mensajes (match_id, de, tipo, texto) values (p_match, u, 'baile', '\xBFBailamos?' || coalesce(' Te espero en ' || z || '.', ''));
end $$;

create or replace function public.mis_matches() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(b.m || jsonb_build_object(
      'mi_instagram', exists (select 1 from public.instagram_compartido s where s.match_id = x.id and s.user_id = privado.yo()),
      'su_instagram', (select p.instagram from public.instagram_compartido s join public.perfiles p on p.user_id = s.user_id where s.match_id = x.id and s.user_id = (b.m->'persona'->>'user_id')::uuid),
      'terminado', x.terminado_por is not null)
    || case when x.terminado_por is not null then jsonb_build_object('persona', (b.m->'persona') || '{"fotos": []}') else '{}' end order by b.n), '[]')
  from jsonb_array_elements(privado.mis_matches_base()) with ordinality b(m, n) join public.matches x on x.id = (b.m->>'id')::uuid;
$$;

-- Antes del match no se muestra con qui\xE9n vino ni a qu\xE9 hora lleg\xF3: dice demasiado de alguien que est\xE1 solo.
create or replace function privado.tarjeta(p_user uuid, p_noche uuid, p_match boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', p.user_id, 'nombre', p.nombre, 'edad', privado.edad(p.nacimiento),
    'ciudad', p.ciudad, 'trabajo', p.trabajo, 'frase', p.frase,
    'disponibilidad', p.disponibilidad, 'invitar', p.invitar, 'busco', p.busco, 'vengo', case when p_match then p.vengo end,
    'situacion', p.situacion, 'intereses', p.intereses, 'musica', p.musica,
    'ingreso_en', case when p_match then (select e.ingreso_en from public.entradas e where e.noche_id = p_noche and e.user_id = p.user_id) end,
    'fotos', privado.fotos_visibles(p.user_id, p_noche, p_match))
  from public.perfiles p where p.user_id = p_user;
$$;

-- Una persona tiene una sola denuncia abierta sobre otra por noche: si insiste, se actualiza la misma.
create or replace function public.denunciar(p_user uuid, p_motivo text, p_detalle text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; msj jsonb; d uuid; t text := nullif(trim(p_detalle), '');
begin
  -- La \xFAltima noche que compartieron. Se puede denunciar tambi\xE9n al d\xEDa siguiente.
  select no.* into n from public.noches no
    join public.entradas x on x.noche_id = no.id and x.user_id = u and x.estado = 'usada'
    join public.entradas y on y.noche_id = no.id and y.user_id = p_user and y.estado = 'usada'
    where u <> p_user order by no.abre desc limit 1;
  if n.id is null then raise exception 'Solo puedes denunciar a personas de tu misma noche.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('mio', q.de = u, 'texto', q.texto, 'creado', q.creado) order by q.id), '[]') into msj from (
    select x.* from public.mensajes x join public.matches m on m.id = x.match_id
    where m.noche_id = n.id and m.a = least(u, p_user) and m.b = greatest(u, p_user) order by x.id desc limit 30) q;
  select id into d from public.denuncias where noche_id = n.id and de = u and sobre = p_user and estado = 'abierta' for update;
  if d is null then
    insert into public.denuncias (local_id, noche_id, de, sobre, motivo, detalle, mensajes) values (n.local_id, n.id, u, p_user, p_motivo, t, msj);
  else
    update public.denuncias set motivo = p_motivo, detalle = coalesce(t, detalle), mensajes = msj where id = d;
  end if;
  insert into public.bloqueos (de, a) values (u, p_user) on conflict do nothing;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Ajustes a funciones que ya exist\xEDan \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
do $$ declare f regprocedure; de text; a text; d text; begin
  for f, de, a in values
    ('public.enviar_mensaje(uuid, text)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.elegir_zona(uuid, uuid)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.compartir_instagram(uuid, boolean)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.crear_pedido(jsonb, uuid)'::regprocedure, 'privado.match_vivo(', 'privado.match_abierto('),
    ('public.crear_pedido(jsonb, uuid)'::regprocedure, '    select * into op from public.perfiles where user_id = otro;', '    select * into op from public.perfiles where user_id = otro;
    if exists (select 1 from public.pedidos q where q.noche_id = e.noche_id and q.comprador = u and q.retira = otro and q.es_invitacion
        and (q.estado = ''invitacion'' or (q.estado = ''pendiente_pago'' and q.creado > now() - interval ''5 minutes''))) then raise exception ''Ya le enviaste una invitaci\xF3n. Espera su respuesta.''; end if;
    if exists (select 1 from public.pedidos q where q.noche_id = e.noche_id and q.comprador = u and q.retira = otro and q.es_invitacion and q.estado = ''anulado'' and q.motivo = ''Invitaci\xF3n no aceptada'') then
      raise exception ''% ya te respondi\xF3 por esta noche. Si quiere algo, te escribir\xE1.'', op.nombre; end if;
    if (select count(*) from public.pedidos q where q.noche_id = e.noche_id and q.comprador = u and q.retira = otro and q.es_invitacion and q.estado in (''pagado'',''preparando'',''listo'',''entregado'')) >= 3 then
      raise exception ''Llegaste al m\xE1ximo de 3 invitaciones a la misma persona por noche.''; end if;'),
    ('privado.puede_ver_foto(text)'::regprocedure, '      or exists (select 1 from public.denuncias d where d.sobre = f.user_id', '      -- seguridad: quien pidi\xF3 ayuda y por qui\xE9n la pidi\xF3, solo mientras el aviso est\xE1 abierto
      or (f.retirada_en is null and f.estado = ''aprobada'' and exists (select 1 from public.ayudas y where f.user_id in (y.user_id, y.sobre) and privado.ayuda_activa(y.estado)
            and privado.tiene_rol(y.local_id, ''seguridad'', ''admin'') and (f.tipo = ''galeria'' or y.noche_id = f.noche_id)))
      or exists (select 1 from public.denuncias d where d.sobre = f.user_id'),
    ('public.moderacion(uuid)'::regprocedure, '''estado'', d.estado, ''creado''', '''estado'', d.estado, ''urgente'', d.estado = ''abierta'' and d.motivo in (''Me hizo sentir inseguro/a'',''Parece menor de edad''),
        ''personas'', (select count(distinct k.de) from public.denuncias k where k.local_id = p_local and k.sobre = d.sobre and k.estado <> ''descartada''), ''creado'''),
    ('public.moderacion(uuid)'::regprocedure, 'order by d.estado = ''abierta'' desc,', 'order by d.estado = ''abierta'' desc, d.motivo in (''Me hizo sentir inseguro/a'',''Parece menor de edad'') desc,'),
    -- El aforo se registra y se avisa en las pantallas. Decidir si entra alguien m\xE1s es del local, no de Desvelo.
    ('privado.puerta_confirmar_base(uuid)'::regprocedure, '  if dentro >= l.aforo then raise exception ''El local lleg\xF3 a su aforo m\xE1ximo.''; end if;', ''),
    ('public.puerta_sin_app(uuid, boolean)'::regprocedure, '  if not p_corregir and privado.con_app(n.id) + privado.sin_app(n.id) >= (select aforo from public.locales where id = p_local) then
    raise exception ''El local lleg\xF3 a su aforo m\xE1ximo.'';
  end if;', ''),
    ('public.tablero(uuid)'::regprocedure, '    ''ayuda'', (', '    ''de_turno'', (select count(*) from public.turnos_seguridad t where t.local_id = p_local and t.visto > now() - interval ''90 seconds''),
    ''avisos_ayuda'', (select coalesce(jsonb_agg(jsonb_build_object(''nombre'', f.nombre, ''zona'', a.zona, ''creado'', a.creado, ''estado'', a.estado, ''puesto'', a.puesto, ''va'', privado.nombre_equipo(p_local, a.va)) order by a.creado), ''[]'')
      from public.ayudas a left join public.perfiles f on f.user_id = a.user_id where a.local_id = p_local and privado.ayuda_activa(a.estado)),
    ''ayuda'', (')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
    execute replace(d, de, a);
  end loop;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Permisos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
revoke execute on function privado.ayuda_activa(text), privado.nombre_equipo(uuid, uuid), privado.entrada_ayuda(uuid), privado.foto_reconocer(uuid, uuid), privado.match_abierto(uuid, uuid),
  privado.recibe_invitaciones(uuid), privado.cortar_invitaciones(uuid, uuid), privado.al_bloquear() from public, anon, authenticated;
revoke execute on function public.pedir_ayuda(uuid, text, uuid, boolean), public.anular_ayuda(), public.mi_ayuda(), public.ayudas_vistas(uuid), public.turno_seguridad(uuid, boolean, text), public.ayudas_alerta(uuid),
  public.pedir_seguridad(uuid, uuid, text), public.atender_ayuda(uuid, text, text, text, boolean), public.seguridad_resumen(uuid), public.terminar_chat(uuid, text), public.bailar(uuid, boolean) from public, anon;
grant execute on function public.pedir_ayuda(uuid, text, uuid, boolean), public.anular_ayuda(), public.mi_ayuda(), public.ayudas_vistas(uuid), public.turno_seguridad(uuid, boolean, text), public.ayudas_alerta(uuid),
  public.pedir_seguridad(uuid, uuid, text), public.atender_ayuda(uuid, text, text, text, boolean), public.seguridad_resumen(uuid), public.terminar_chat(uuid, text), public.bailar(uuid, boolean) to authenticated;

-- Desvelo \xB7 caja y ventanilla: lo que se vende y se cobra en el local tambi\xE9n queda registrado,
-- venga de la app, de la ventanilla o del sistema que el local ya usa.
alter table public.equipo drop constraint equipo_rol_check, add constraint equipo_rol_check check (rol in ('admin','recepcion','barra','caja','seguridad','totem','oficina')),
  drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
    and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas'] and (rol <> 'totem' or permisos = '{}'));
alter policy equipo_ve on public.locales using (privado.tiene_rol(id, 'admin', 'recepcion', 'barra', 'caja', 'seguridad', 'totem', 'oficina'));
alter policy equipo_ve on public.noches using (privado.tiene_rol(local_id, 'admin', 'recepcion', 'barra', 'caja', 'seguridad', 'totem', 'oficina'));
alter table public.llaves_api drop constraint llaves_api_permisos_check, add constraint llaves_api_permisos_check check (permisos <@ array['leer','carta','invitados','cobros'] and cardinality(permisos) > 0);

-- Con qu\xE9 se puede pagar. El local quita lo que no tenga contratado.
alter table public.locales add column medios_pago text[] not null default '{apple_pay,google_pay,webpay,onepay,caja}'
  check (array_position(medios_pago, null) is null and medios_pago <@ array['apple_pay','google_pay','webpay','onepay','caja'] and cardinality(medios_pago) > 0);
grant update (medios_pago) on public.locales to authenticated;
create function public.medios_de_pago(p_local uuid) returns text[]
language sql stable security definer set search_path = '' as $$ select medios_pago from public.locales where id = p_local; $$;
drop function public.pagar_simulado(uuid);
create function public.pagar_simulado(p_pago uuid, p_medio text default 'simulado') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select valor from privado.config where clave = 'pagos_simulados') is distinct from 'si' then raise exception 'El pago a\xFAn no est\xE1 habilitado en este local.'; end if;
  if p_medio is null or p_medio not in ('simulado','apple_pay','google_pay','webpay','onepay') then raise exception 'Elige c\xF3mo pagar.'; end if;
  if not exists (select 1 from public.pagos where id = p_pago and user_id = privado.yo()) then raise exception 'Pago no encontrado.'; end if;
  perform privado.confirmar_pago(p_pago, p_medio, 'demo-' || p_pago);
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Entradas de papel: ventanilla y otras ticketeras \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.ventas_entrada (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  origen text not null check (origen in ('ventanilla','externo')),
  tipo text not null default 'General' check (length(trim(tipo)) between 1 and 40),
  cantidad int not null check (cantidad between 1 and 50),
  precio int not null check (precio between 0 and 10000000),
  clave uuid unique, -- repetir el env\xEDo no vende dos veces
  por uuid references auth.users on delete set null,
  anulada_en timestamptz,
  creado timestamptz not null default now()
);
create index on public.ventas_entrada (noche_id, creado);
create index on public.ventas_entrada (local_id);
create table public.boletos (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid not null references public.ventas_entrada on delete cascade,
  noche_id uuid not null references public.noches on delete cascade,
  codigo text not null unique,  -- al azar: es el que permite pasar la entrada a la app
  externo text check (length(externo) between 1 and 80), -- el que imprime el otro sistema: solo sirve en la puerta
  usado_en timestamptz,
  usado_por uuid references auth.users on delete set null,
  anulado boolean not null default false,
  entrada_id uuid unique references public.entradas on delete set null,
  unique (noche_id, externo)
);
create index on public.boletos (venta_id);
alter table public.ventas_entrada enable row level security; alter table public.boletos enable row level security; -- solo se tocan con las funciones de abajo
revoke all on public.ventas_entrada, public.boletos from anon, authenticated;
grant all on public.ventas_entrada, public.boletos to service_role;
alter table public.pagos add column venta_entrada_id uuid references public.ventas_entrada on delete set null, add column cobrado_por uuid references auth.users on delete set null;
create index on public.pagos (venta_entrada_id);

create function privado.codigo_boleto() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare t text; b bytea; abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  loop
    b := extensions.gen_random_bytes(10); t := '';
    for i in 0..9 loop t := t || substr(abc, 1 + get_byte(b, i) % 31, 1); end loop;
    exit when not exists (select 1 from public.boletos where codigo = t) and not exists (select 1 from public.codigos where codigo = t);
  end loop;
  return t;
end $$;

-- Quien entr\xF3 con boleto de papel cuenta como persona sin la app, hasta que lo pasa a su tel\xE9fono.
create or replace function privado.sin_app(p_noche uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select coalesce(sum(delta), 0) from public.conteo_puerta where noche_id = p_noche)::int
    + (select count(*) from public.boletos b left join public.entradas e on e.id = b.entrada_id where b.noche_id = p_noche and b.usado_en is not null and not b.anulado and e.estado is distinct from 'usada')::int;
$$;

create function privado.vender_entradas(n public.noches, p_origen text, p_cantidad int, p_precio int, p_tipo text, p_medio text, p_ref text, p_clave uuid) returns public.ventas_entrada
language plpgsql security definer set search_path = '' as $$
declare v public.ventas_entrada;
begin
  insert into public.ventas_entrada (local_id, noche_id, origen, tipo, cantidad, precio, clave, por) values (n.local_id, n.id, p_origen, coalesce(nullif(trim(p_tipo), ''), 'General'), p_cantidad, p_precio, p_clave, auth.uid()) returning * into v;
  if p_cantidad * p_precio > 0 then insert into public.pagos (local_id, venta_entrada_id, monto, proveedor, referencia, estado, cobrado_por) values (n.local_id, v.id, p_cantidad * p_precio, p_medio, p_ref, 'pagado', auth.uid()); end if;
  return v;
end $$;
create function privado.anular_entradas(p_venta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.boletos b join public.entradas e on e.id = b.entrada_id where b.venta_id = p_venta and e.estado = 'usada') then raise exception 'Alguien ya entr\xF3 con una de estas entradas en la app. No se puede anular.'; end if;
  delete from public.entradas e using public.boletos b where b.venta_id = p_venta and e.id = b.entrada_id;
  update public.boletos set anulado = true where venta_id = p_venta;
  update public.ventas_entrada set anulada_en = now() where id = p_venta;
  update public.pagos set estado = 'reembolsado' where venta_entrada_id = p_venta;
end $$;

create function public.ventanilla_vender(p_local uuid, p_noche uuid, p_cantidad int, p_precio int, p_medio text, p_clave uuid, p_entran boolean default false, p_tipo text default 'General') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches; v public.ventas_entrada;
begin
  perform privado.exigir_rol(p_local, 'caja', 'admin');
  select * into n from public.noches where id = p_noche and local_id = p_local for update;
  if n.id is null or n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya termin\xF3.'; end if;
  if p_cantidad is null or p_cantidad not between 1 and 50 then raise exception 'Vende entre 1 y 50 entradas a la vez.'; end if;
  if p_precio is null or p_precio not between 0 and 10000000 then raise exception 'Revisa el precio.'; end if;
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige c\xF3mo pag\xF3.'; end if;
  if p_entran and not privado.vigente(n) then raise exception 'La noche todav\xEDa no abre. Entrega las entradas con su c\xF3digo.'; end if;
  select * into v from public.ventas_entrada where clave = p_clave and local_id = p_local;
  if v.id is null then
    v := privado.vender_entradas(n, 'ventanilla', p_cantidad, p_precio, p_tipo, p_medio, null, p_clave);
    insert into public.boletos (venta_id, noche_id, codigo, usado_en, usado_por) select v.id, n.id, privado.codigo_boleto(), case when p_entran then now() end, case when p_entran then auth.uid() end from generate_series(1, p_cantidad);
  end if;
  return jsonb_build_object('venta_id', v.id, 'total', v.cantidad * v.precio, 'codigos', (select jsonb_agg(codigo order by codigo) from public.boletos where venta_id = v.id), 'ingresados', privado.con_app(n.id) + privado.sin_app(n.id));
end $$;
create function public.ventanilla_anular(p_venta uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.ventas_entrada;
begin
  select * into v from public.ventas_entrada where id = p_venta and origen = 'ventanilla' for update;
  perform privado.exigir_rol(v.local_id, 'caja', 'admin');
  if v.anulada_en is not null then raise exception 'Esta venta ya est\xE1 anulada.'; end if;
  if v.creado < now() - interval '10 minutes' and not privado.tiene_rol(v.local_id, 'admin') then raise exception 'Pasaron m\xE1s de 10 minutos. Pide a administraci\xF3n que la anule.'; end if;
  perform privado.anular_entradas(v.id);
end $$;
create function public.ventanilla_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'caja', 'admin');
  return jsonb_build_object('aforo', (select aforo from public.locales where id = p_local),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'precio', n.precio_entrada, 'abierta', privado.vigente(n),
        'ingresados', case when privado.vigente(n) then privado.con_app(n.id) + privado.sin_app(n.id) end,
        'ventanilla', (select count(*) from public.boletos b join public.ventas_entrada v on v.id = b.venta_id where b.noche_id = n.id and v.origen = 'ventanilla' and not b.anulado),
        'externas', (select count(*) from public.boletos b join public.ventas_entrada v on v.id = b.venta_id where b.noche_id = n.id and v.origen = 'externo' and not b.anulado)) order by n.abre), '[]')
      from public.noches n where n.local_id = p_local and n.cerrada_en is null and n.cierra > now()),
    'ventas', (select coalesce(jsonb_agg(to_jsonb(x) order by x.creado desc), '[]') from (select v.id, v.tipo, v.cantidad, v.cantidad * v.precio as total, v.creado, n.nombre as noche, (select proveedor from public.pagos g where g.venta_entrada_id = v.id) as medio,
        (select jsonb_agg(b.codigo order by b.codigo) from public.boletos b where b.venta_id = v.id) as codigos
      from public.ventas_entrada v join public.noches n on n.id = v.noche_id where v.local_id = p_local and v.origen = 'ventanilla' and v.anulada_en is null and n.cierra > now() order by v.creado desc limit 6) x));
end $$;

-- En la puerta: el c\xF3digo de la ventanilla o el que imprimi\xF3 el otro sistema.
create function public.puerta_boleto(p_local uuid, p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); b public.boletos; t text := trim(coalesce(p_codigo, '')); otra text;
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  select x.* into b from public.boletos x where x.noche_id = n.id and (x.codigo = upper(t) or x.externo = t) limit 1;
  if b.id is null then
    select m.nombre into otra from public.boletos x join public.noches m on m.id = x.noche_id where m.local_id = p_local and (x.codigo = upper(t) or x.externo = t) limit 1;
    if otra is not null then raise exception 'La entrada es para otra noche: %.', otra; end if;
    raise exception 'Este c\xF3digo no es una entrada de este local.';
  end if;
  if b.anulado then raise exception 'Esta entrada est\xE1 anulada.'; end if;
  if b.usado_en is not null then raise exception 'Esta entrada ya se us\xF3 a las %.', to_char(b.usado_en at time zone 'America/Santiago', 'HH24:MI'); end if;
  return (select jsonb_build_object('boleto_id', b.id, 'tipo', v.tipo, 'origen', v.origen, 'nombre', f.nombre,
      'nacido_hasta', ((now() at time zone l.zona_horaria)::date - interval '18 years')::date)
    from public.ventas_entrada v join public.locales l on l.id = v.local_id left join public.entradas e on e.id = b.entrada_id left join public.perfiles f on f.user_id = e.user_id where v.id = b.venta_id);
end $$;
create function public.puerta_boleto_entra(p_boleto uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare b public.boletos; n public.noches;
begin
  select * into b from public.boletos where id = p_boleto for update; select * into n from public.noches where id = b.noche_id;
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no est\xE1 abierta.'; end if;
  if b.anulado then raise exception 'Esta entrada est\xE1 anulada.'; end if;
  if b.usado_en is not null then raise exception 'Esta entrada ya se us\xF3.'; end if;
  update public.boletos set usado_en = now(), usado_por = auth.uid() where id = b.id;
  return privado.con_app(n.id) + privado.sin_app(n.id);
end $$;

-- En la app: el c\xF3digo del boleto se convierte en la entrada de esa persona, sin volver a pagar.
alter function public.ver_codigo(text) rename to ver_codigo_base; alter function public.ver_codigo_base(text) set schema privado;
create function public.ver_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(privado.ver_codigo_base(p_codigo), (select jsonb_build_object('codigo', b.codigo, 'tipo', 'boleto', 'aplica', 'entrada', 'descuento_pct', 0, 'mesa', null,
    'estado', case when b.anulado or n.cerrada_en is not null or n.cierra <= now() then 'vencido' when b.entrada_id is not null and (select e.user_id from public.entradas e where e.id = b.entrada_id) is distinct from auth.uid() then 'agotado' else 'ok' end,
    'local', jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion),
    'noche', jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'imagen', n.imagen, 'descripcion', n.descripcion))
    from public.boletos b join public.noches n on n.id = b.noche_id join public.locales l on l.id = n.local_id where b.codigo = upper(trim(p_codigo))));
$$;
alter function public.canjear_codigo(text) rename to canjear_codigo_base; alter function public.canjear_codigo_base(text) set schema privado;
create function public.canjear_codigo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); b public.boletos; n public.noches; e public.entradas;
begin
  select * into b from public.boletos where codigo = upper(trim(p_codigo)) for update;
  if b.id is null then return privado.canjear_codigo_base(p_codigo); end if;
  if u is null or not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = b.noche_id;
  if b.anulado or n.cerrada_en is not null or n.cierra <= now() then raise exception 'Esa entrada ya no es v\xE1lida.'; end if;
  if b.entrada_id is not null then
    if (select user_id from public.entradas where id = b.entrada_id) = u then return public.ver_codigo(b.codigo); end if;
    raise exception 'Otra persona ya pas\xF3 esa entrada a su tel\xE9fono.';
  end if;
  select * into e from public.entradas where noche_id = n.id and user_id = u;
  if e.estado in ('vigente','usada') then raise exception 'Ya tienes tu entrada para esa noche.'; end if;
  if e.id is not null then update public.entradas set estado = 'vigente' where id = e.id returning * into e; -- hab\xEDa dejado un pago a medias
  else insert into public.entradas (noche_id, user_id, estado) values (n.id, u, 'vigente') returning * into e; end if;
  update public.boletos set entrada_id = e.id where id = b.id;
  return public.ver_codigo(b.codigo);
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Pedidos de la app que se pagan en la caja \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
alter table public.pedidos add column en_caja boolean not null default false;
alter table public.pedidos drop constraint pedidos_canal_check, add constraint pedidos_canal_check check (canal in ('app','manual','otro_sistema'));
create index on public.pedidos (local_id) where en_caja and estado = 'pendiente_pago';

create function public.pagar_en_caja(p_pago uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); p public.pedidos;
begin
  select x.* into p from public.pagos g join public.pedidos x on x.id = g.pedido_id where g.id = p_pago and g.user_id = u and g.estado = 'pendiente' for update of x;
  if p.id is null or p.estado <> 'pendiente_pago' then raise exception 'Pago no encontrado.'; end if;
  if not 'caja' = any(public.medios_de_pago(p.local_id)) then raise exception 'Este local no recibe el pago en la caja. Elige otra forma.'; end if;
  if (select count(*) from public.pedidos where comprador = u and noche_id = p.noche_id and en_caja and estado = 'pendiente_pago') >= 3 then raise exception 'Ya tienes 3 pedidos por pagar en la caja. Paga o cancela uno primero.'; end if;
  if p.es_invitacion and exists (select 1 from public.pedidos where match_id = p.match_id and comprador = u and en_caja and estado = 'pendiente_pago') then raise exception 'Ya tienes una invitaci\xF3n por pagar para esa persona.'; end if;
  update public.pedidos set en_caja = true where id = p.id;
  return p.codigo;
end $$;
create function public.cancelar_en_caja(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.pedidos set estado = 'anulado', motivo = 'Lo cancelaste antes de pagar' where id = p_pedido and comprador = privado.yo() and en_caja and estado = 'pendiente_pago';
  if not found then raise exception 'Ese pedido ya no se puede cancelar.'; end if;
end $$;

create function privado.cobrar(p_pedido uuid, p_medio text, p_ref text, p_boleta text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos; n public.noches; g uuid; it record;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  if p.estado <> 'pendiente_pago' then raise exception 'El pedido #% ya no est\xE1 por cobrar.', p.codigo; end if;
  select * into n from public.noches where id = p.noche_id;
  if not privado.vigente(n) then raise exception 'La noche ya cerr\xF3.'; end if;
  for it in select i.nombre, i.cantidad, i.con_alcohol, i.producto_id from public.pedido_items i where i.pedido_id = p.id loop
    if privado.unidades(it.producto_id) < it.cantidad then raise exception 'No cobres: ya no queda suficiente %.', it.nombre; end if;
    if it.con_alcohol and exists (select 1 from public.entradas where noche_id = p.noche_id and user_id = p.comprador and alcohol_bloqueado) then raise exception 'No cobres: la barra paus\xF3 la venta de alcohol para esta persona.'; end if;
  end loop;
  if p.es_invitacion and (not privado.match_abierto(p.match_id, p.comprador) or exists (select 1 from public.pedidos where match_id = p.match_id and comprador = p.comprador and estado = 'invitacion')) then raise exception 'No cobres: esa invitaci\xF3n ya no se puede enviar.'; end if;
  select id into g from public.pagos where pedido_id = p.id and estado = 'pendiente';
  update public.pagos set cobrado_por = auth.uid(), boleta_folio = coalesce(nullif(trim(p_boleta), ''), boleta_folio), creado = now() where id = g;
  perform privado.confirmar_pago(g, p_medio, p_ref);
  return jsonb_build_object('codigo', p.codigo, 'total', p.total, 'es_invitacion', p.es_invitacion, 'cliente', (select nombre from public.perfiles where user_id = p.comprador));
end $$;
create function public.cobrar_pedido(p_pedido uuid, p_medio text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.pedidos where id = p_pedido and en_caja), 'caja', 'barra', 'admin');
  if p_medio is null or p_medio not in ('efectivo','tarjeta','transferencia') then raise exception 'Elige c\xF3mo pag\xF3.'; end if;
  return privado.cobrar(p_pedido, p_medio, null, null);
end $$;
create function public.descartar_por_cobrar(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select local_id from public.pedidos where id = p_pedido and en_caja), 'caja', 'barra', 'admin');
  update public.pedidos set estado = 'anulado', motivo = 'No se pag\xF3 en la caja' where id = p_pedido and estado = 'pendiente_pago';
  if not found then raise exception 'Ese pedido ya no est\xE1 por cobrar.'; end if;
end $$;
create function privado.por_cobrar(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'codigo', p.codigo, 'total', p.total, 'creado', p.creado, 'cliente', f.nombre, 'es_invitacion', p.es_invitacion,
      'items', (select jsonb_agg(jsonb_build_object('sku', d.sku, 'nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio) order by i.id) from public.pedido_items i left join public.productos d on d.id = i.producto_id where i.pedido_id = p.id)) order by p.creado), '[]')
  from public.pedidos p left join public.perfiles f on f.user_id = p.comprador where p.noche_id = p_noche and p.en_caja and p.estado = 'pendiente_pago';
$$;
create function public.pedidos_por_cobrar(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'caja', 'barra', 'admin');
  return jsonb_build_object('noche', (privado.noche_vigente(p_local)).nombre, 'pedidos', privado.por_cobrar((privado.noche_vigente(p_local)).id));
end $$;

-- Quien paga en la caja sin usar la app se lleva un n\xFAmero y retira en la barra.
create function public.barra_entregar_vale(p_pedido uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado <> 'listo' then raise exception 'El pedido #% no est\xE1 listo para retirar.', p.codigo; end if;
  update public.pedidos set estado = 'entregado', entregado_en = now(), entregado_por = auth.uid() where id = p.id;
  perform privado.mover_receta(p.id, -1);
  return p.codigo;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Lo que registra el sistema del local \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function privado.api_caja(n public.noches, p_accion text, p_datos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x jsonb; it jsonb; v public.ventas_entrada; b public.boletos; p public.pedidos; pd public.productos; hechos int := 0; otros int := 0; sal jsonb := '[]'; k uuid; cod int; tot int; med text; lista text := case p_accion when 'POST entradas' then 'entradas' when 'POST ventas' then 'ventas' else 'pagos' end;
begin
  if p_accion = 'GET pedidos' then return (select coalesce(jsonb_agg(jsonb_build_object('pedido', pc->'codigo', 'total', pc->'total', 'creado', pc->'creado', 'productos', pc->'items') order by pc->>'creado'), '[]') from jsonb_array_elements(privado.por_cobrar(n.id)) pc); end if;
  if p_accion = 'GET entradas' then
    return (select coalesce(jsonb_agg(jsonb_build_object('codigo', bo.externo, 'codigo_desvelo', bo.codigo, 'origen', ve.origen, 'tipo', ve.tipo, 'precio', ve.precio, 'estado', case when bo.anulado then 'anulada' when bo.usado_en is not null then 'usada' else 'vigente' end, 'ingreso', bo.usado_en) order by ve.creado, bo.codigo), '[]')
      from public.boletos bo join public.ventas_entrada ve on ve.id = bo.venta_id where bo.noche_id = n.id);
  end if;
  if jsonb_typeof(p_datos->lista) is distinct from 'array' or jsonb_array_length(p_datos->lista) not between 1 and 500 then raise exception 'Env\xEDa entre 1 y 500 elementos en "%".', lista; end if;
  if p_accion <> 'POST ventas' and (n.cerrada_en is not null or n.cierra <= now()) then raise exception 'Ese evento ya termin\xF3.'; end if;
  for x in select value from jsonb_array_elements(p_datos->lista) loop
    med := case when x->>'medio' in ('efectivo','tarjeta','transferencia') then x->>'medio' else 'otro_sistema' end;
    if p_accion = 'POST entradas' then
      if coalesce(trim(x->>'codigo'), '') = '' then raise exception 'Cada entrada necesita su "codigo".'; end if;
      select * into b from public.boletos where noche_id = n.id and externo = trim(x->>'codigo') for update;
      if x->>'estado' = 'anulada' then
        if b.id is not null and not b.anulado then
          if b.usado_en is not null then raise exception 'La entrada "%" ya se us\xF3 y no se puede anular.', b.externo; end if;
          perform privado.anular_entradas(b.venta_id); otros := otros + 1;
        end if; continue;
      end if;
      if b.id is null then
        begin
          v := privado.vender_entradas(n, 'externo', 1, coalesce((x->>'precio')::int, 0), x->>'tipo', med, left(x->>'referencia', 80), null);
          insert into public.boletos (venta_id, noche_id, codigo, externo) values (v.id, n.id, privado.codigo_boleto(), trim(x->>'codigo')) returning * into b;
        exception when check_violation or data_exception then raise exception 'Revisa la entrada "%": c\xF3digo de hasta 80 letras y precio entero.', left(x->>'codigo', 40);
        end;
        hechos := hechos + 1;
      end if;
      sal := sal || jsonb_build_object('codigo', b.externo, 'codigo_desvelo', b.codigo);
    elsif p_accion = 'POST pagos' then
      select * into p from public.pedidos where noche_id = n.id and codigo::text = x->>'pedido' and en_caja;
      if p.id is null then raise exception 'El pedido "%" no est\xE1 por cobrar.', left(coalesce(x->>'pedido', ''), 20); end if;
      if exists (select 1 from public.pagos where pedido_id = p.id and estado = 'pagado') then continue; end if; -- repetir el env\xEDo no cobra dos veces
      perform privado.cobrar(p.id, med, left(x->>'referencia', 80), left(x->>'boleta', 40)); hechos := hechos + 1;
    else
      if coalesce(trim(x->>'referencia'), '') = '' then raise exception 'Cada venta necesita su "referencia".'; end if;
      if jsonb_typeof(x->'productos') is distinct from 'array' or jsonb_array_length(x->'productos') = 0 then raise exception 'La venta "%" no trae productos.', left(x->>'referencia', 40); end if;
      k := md5(n.local_id::text || ':' || trim(x->>'referencia'))::uuid;
      if exists (select 1 from public.pedidos where clave_venta = k) then continue; end if;
      update public.noches set ultimo_codigo = ultimo_codigo + 1 where id = n.id returning ultimo_codigo into cod; tot := 0;
      insert into public.pedidos (codigo, local_id, noche_id, estado, total, canal, clave_venta, pagado_en, entregado_en) values (cod, n.local_id, n.id, 'entregado', 0, 'otro_sistema', k, now(), now()) returning * into p;
      begin
        for it in select value from jsonb_array_elements(x->'productos') loop
          select * into pd from public.productos where local_id = n.local_id and sku = trim(it->>'sku');
          if pd.id is null and coalesce(trim(it->>'nombre'), '') = '' then raise exception 'La venta "%" trae el producto "%", que no est\xE1 en la carta. Env\xEDa tambi\xE9n su "nombre".', left(x->>'referencia', 40), left(coalesce(it->>'sku', ''), 40) using errcode = 'P0001'; end if;
          insert into public.pedido_items (pedido_id, producto_id, nombre, con_alcohol, cantidad, precio_lista, precio) values (p.id, pd.id, coalesce(pd.nombre, left(it->>'nombre', 80)), coalesce(pd.con_alcohol, false), (it->>'cantidad')::int, coalesce((it->>'precio')::int, pd.precio), coalesce((it->>'precio')::int, pd.precio));
          tot := tot + (it->>'cantidad')::int * coalesce((it->>'precio')::int, pd.precio);
        end loop;
      exception when check_violation or not_null_violation or data_exception then raise exception 'Revisa la venta "%": cantidad y precio deben ser n\xFAmeros enteros.', left(x->>'referencia', 40);
      end;
      update public.pedidos set total = tot where id = p.id;
      insert into public.pagos (local_id, pedido_id, monto, proveedor, referencia, boleta_folio, estado) values (n.local_id, p.id, tot, med, left(x->>'referencia', 80), left(x->>'boleta', 40), 'pagado');
      perform privado.mover_receta(p.id, -1); hechos := hechos + 1;
    end if;
  end loop;
  return case p_accion when 'POST entradas' then jsonb_build_object('agregadas', hechos, 'anuladas', otros, 'entradas', sal) when 'POST ventas' then jsonb_build_object('registradas', hechos) else jsonb_build_object('cobrados', hechos) end;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Lo que ya exist\xEDa y ahora tambi\xE9n conoce la caja \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
do $$ declare x record; d text; begin
  for x in select * from (values
    (1, 'public.puerta_sin_app(uuid, boolean)'::regprocedure, 'privado.sin_app(n.id) < 1', '(select coalesce(sum(delta), 0) from public.conteo_puerta where noche_id = n.id) < 1'),
    (2, 'privado.puerta_confirmar_base(uuid)', '  select ingreso into k', '  update public.boletos set usado_en = coalesce(usado_en, now()), usado_por = coalesce(usado_por, auth.uid()) where entrada_id = e.id;
  select ingreso into k'),
    (3, 'privado.puerta_confirmar_base(uuid)', '''ingresados'', dentro + 1', '''ingresados'', privado.con_app(n.id) + privado.sin_app(n.id)'),
    (4, 'privado.puerta_escanear_base(text)', '''suspendido'', ', '''ya_entro'', (select usado_en from public.boletos where entrada_id = e.id), ''suspendido'', '),
    (5, 'privado.puerta_estado_base(uuid)', '''por_llegar'', (select count(*) from public.entradas where noche_id = n.id and estado = ''vigente'')', '''por_llegar'', (select count(*) from public.entradas e where e.noche_id = n.id and e.estado = ''vigente'' and not exists (select 1 from public.boletos b where b.entrada_id = e.id and b.usado_en is not null)) + (select count(*) from public.boletos b where b.noche_id = n.id and b.usado_en is null and not b.anulado and b.entrada_id is null)'),
    (6, 'public.mis_pedidos()', '''creado'', p.creado,', '''creado'', p.creado, ''en_caja'', p.en_caja,'),
    (7, 'public.mis_pedidos()', 'p.estado <> ''pendiente_pago''', '(p.estado <> ''pendiente_pago'' or p.en_caja) and (p.pagado_en is not null or (p.comprador = yo.id and p.en_caja))'),
    (8, 'privado.cerrar(uuid)', '  update public.pedidos set estado = ''anulado''', '  update public.pedidos set estado = ''anulado'', motivo = ''No se pag\xF3 en la caja'' where noche_id = p_noche and en_caja and estado = ''pendiente_pago'';
  update public.pedidos set estado = ''anulado'''),
    (9, 'public.barra_cola(uuid)', '''codigo'', p.codigo,', '''codigo'', p.codigo, ''vale'', p.canal = ''manual'','),
    (10, 'public.barra_manual(uuid)', '''barra'', ''admin''', '''barra'', ''caja'', ''admin'''),
    (11, 'public.barra_manual(uuid)', 'p.estado = ''entregado''', 'p.estado in (''entregado'',''pagado'',''preparando'',''listo'')'),
    (12, 'public.anular_venta_manual(uuid)', '''barra'', ''admin''', '''barra'', ''caja'', ''admin'''),
    (13, 'public.anular_venta_manual(uuid)', 'p.estado <> ''entregado''', 'p.estado not in (''entregado'',''pagado'',''preparando'',''listo'')'),
    (14, 'public.anular_venta_manual(uuid)', '  perform privado.mover_receta(p.id, 1);', '  if p.estado = ''entregado'' then perform privado.mover_receta(p.id, 1); end if;'),
    (15, 'privado.metricas(public.noches)', 'p.canal = ''manual''', 'p.canal <> ''app'''),
    (16, 'public.resumen_noche(uuid)', 'join public.entradas e on e.id = g.entrada_id where e.noche_id = n.id', 'left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id where n.id in (e.noche_id, ve.noche_id)'),
    (17, 'public.resumen_noche(uuid)', '    ''ventas_mesas'',', '    ''por_cobrar'', (select jsonb_build_object(''cantidad'', count(*), ''monto'', coalesce(sum(total), 0)) from public.pedidos where noche_id = n.id and en_caja and estado = ''pendiente_pago''),
    ''papel'', (select jsonb_build_object(''ventanilla'', count(*) filter (where v.origen = ''ventanilla''), ''externas'', count(*) filter (where v.origen = ''externo''), ''entraron'', count(*) filter (where b.usado_en is not null)) from public.boletos b join public.ventas_entrada v on v.id = b.venta_id where b.noche_id = n.id and not b.anulado),
    ''ventas_mesas'','),
    (18, 'public.tablero(uuid)', '          + (select coalesce(sum(c.delta), 0)', '          + (select count(*) from public.boletos b left join public.entradas e on e.id = b.entrada_id where b.noche_id = n.id and not b.anulado and e.estado is distinct from ''usada'' and b.usado_en >= t and b.usado_en < t + interval ''30 minutes'')
          + (select coalesce(sum(c.delta), 0)'),
    (19, 'public.caja_noche(uuid)', 'when g.entrada_id is not null then ''Entrada''', 'when g.entrada_id is not null or ve.id is not null then ''Entrada'''),
    (20, 'public.caja_noche(uuid)', 'case when rv.origen = ''local'' then', 'case when ve.origen = ''externo'' then ''otro_sistema'' when ve.id is not null then ''ventanilla'' when p.en_caja then ''caja'' when rv.origen = ''local'' then'),
    (21, 'public.caja_noche(uuid)', 'where id = rv.mesa_id) else (', 'where id = rv.mesa_id) when ve.id is not null then ve.cantidad || '' '' || ve.tipo else ('),
    (22, 'public.caja_noche(uuid)', 'left join public.reservas rv on rv.id = g.reserva_id', 'left join public.reservas rv on rv.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id'),
    (23, 'public.caja_noche(uuid)', 'or rv.noche_id = n.id)', 'or rv.noche_id = n.id or ve.noche_id = n.id)'),
    (24, 'privado.ventas_noche(uuid)', 'left join public.reservas rv on rv.id = g.reserva_id', 'left join public.reservas rv on rv.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id'),
    (31, 'public.noches_disponibles()', '''local'', l.nombre,', '''local'', l.nombre, ''local_id'', l.id,'),
    (32, 'public.mesas_noche(uuid)', '''local'', l.nombre,', '''local'', l.nombre, ''local_id'', l.id,'),
    (25, 'privado.ventas_noche(uuid)', 'when g.entrada_id is not null then ''entrada''', 'when g.entrada_id is not null or ve.id is not null then ''entrada'''),
    (26, 'privado.ventas_noche(uuid)', 'case when rv.origen = ''local'' then', 'case when ve.origen = ''externo'' then ''otro_sistema'' when ve.id is not null then ''ventanilla'' when p.en_caja then ''caja'' when rv.origen = ''local'' then'),
    (27, 'privado.ventas_noche(uuid)', 'or rv.noche_id = p_noche)', 'or rv.noche_id = p_noche or ve.noche_id = p_noche)'),
    (28, 'public.reembolsos(uuid)', 'else p.motivo end', 'when g.venta_entrada_id is not null then ''Venta de ventanilla anulada'' else p.motivo end'),
    (29, 'public.api_local(text, text, jsonb)', 'when ''POST invitados'' then ''invitados''', 'when ''POST invitados'' then ''invitados'' when ''POST entradas'' then ''invitados'' when ''GET entradas'' then ''leer'' when ''GET pedidos'' then ''cobros'' when ''POST pagos'' then ''cobros'' when ''POST ventas'' then ''cobros'''),
    (30, 'public.api_local(text, text, jsonb)', 'then return privado.ventas_noche(n.id); end if;', 'then return privado.ventas_noche(n.id); end if;
  if p_accion in (''POST entradas'',''GET entradas'',''GET pedidos'',''POST pagos'',''POST ventas'') then return privado.api_caja(n, p_accion, p_datos); end if;')
  ) v(i, f, de, a) order by v.i loop
    d := pg_get_functiondef(x.f); if position(x.de in d) = 0 then raise exception 'No se pudo ajustar % (%)', x.f, x.i; end if;
    execute replace(d, x.de, x.a);
  end loop; end $$;
do $$ declare d text := pg_get_functiondef('public.venta_manual(uuid, jsonb, text, uuid)'::regprocedure); x text[]; begin -- cambia de firma: va aparte
  foreach x slice 1 in array array[['p_clave uuid)', 'p_clave uuid, p_a_barra boolean default false)'], ['''barra'', ''admin''', '''barra'', ''caja'', ''admin'''],
    ['  perform privado.mover_receta(p.id, -1);', '  if p_a_barra then -- sigue el camino de un pedido de la app: el inventario baja al entregar
    update public.pedidos set estado = ''pagado'', entregado_en = null, entregado_por = null, estacion_id = (select s.id from public.estaciones s where s.local_id = p_local and s.activa
      order by (select count(*) from public.pedidos q where q.estacion_id = s.id and q.noche_id = n.id and q.estado in (''pagado'',''preparando'')), s.nombre limit 1) where id = p.id;
  else perform privado.mover_receta(p.id, -1); end if;']] loop
    if position(x[1] in d) = 0 then raise exception 'No se pudo ajustar venta_manual: %', x[1]; end if; d := replace(d, x[1], x[2]);
  end loop;
  drop function public.venta_manual(uuid, jsonb, text, uuid); execute d;
end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.codigo_boleto(), privado.sin_app(uuid), privado.vender_entradas(public.noches, text, int, int, text, text, text, uuid), privado.anular_entradas(uuid), privado.ver_codigo_base(text), privado.canjear_codigo_base(text),
  privado.cobrar(uuid, text, text, text), privado.por_cobrar(uuid), privado.api_caja(public.noches, text, jsonb) from authenticated;
revoke execute on function public.medios_de_pago(uuid), public.pagar_simulado(uuid, text), public.ventanilla_vender(uuid, uuid, int, int, text, uuid, boolean, text), public.ventanilla_anular(uuid), public.ventanilla_estado(uuid), public.puerta_boleto(uuid, text), public.puerta_boleto_entra(uuid),
  public.ver_codigo(text), public.canjear_codigo(text), public.pagar_en_caja(uuid), public.cancelar_en_caja(uuid), public.cobrar_pedido(uuid, text), public.descartar_por_cobrar(uuid), public.pedidos_por_cobrar(uuid), public.barra_entregar_vale(uuid), public.venta_manual(uuid, jsonb, text, uuid, boolean) from public, anon;
grant execute on function public.medios_de_pago(uuid), public.pagar_simulado(uuid, text), public.ventanilla_vender(uuid, uuid, int, int, text, uuid, boolean, text), public.ventanilla_anular(uuid), public.ventanilla_estado(uuid), public.puerta_boleto(uuid, text), public.puerta_boleto_entra(uuid),
  public.ver_codigo(text), public.canjear_codigo(text), public.pagar_en_caja(uuid), public.cancelar_en_caja(uuid), public.cobrar_pedido(uuid, text), public.descartar_por_cobrar(uuid), public.pedidos_por_cobrar(uuid), public.barra_entregar_vale(uuid), public.venta_manual(uuid, jsonb, text, uuid, boolean) to authenticated;
grant execute on function public.ver_codigo(text) to anon;

-- Desvelo \xB7 papeles del local y planificador de eventos.
-- Todo esto registra y avisa. Nada de aqu\xED impide abrir, vender ni publicar: esa decisi\xF3n es del local.
alter table public.equipo drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
  and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas','papeles','planificar'] and (rol <> 'totem' or permisos = '{}'));

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Papeles: patente, resoluci\xF3n sanitaria, seguros, fotos de extintores \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.papeles (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  detalle text not null default '' check (length(detalle) <= 400),
  a_cargo text not null default '' check (length(a_cargo) <= 40),
  estado text not null default 'falta' check (estado in ('falta','tramite','listo')),
  vence date, -- vac\xEDo: no vence
  avisar_dias int not null default 30 check (avisar_dias between 1 and 180),
  archivo text check (length(archivo) <= 200 and archivo like local_id::text || '/%'),
  archivo_en timestamptz, -- cu\xE1ndo se subi\xF3 la foto o el PDF que se ve
  creado timestamptz not null default now()
);
create index on public.papeles (local_id, vence);
create function privado.fechar_archivo() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.archivo is distinct from old.archivo then new.archivo_en := case when new.archivo is not null then now() end; end if;
  return new;
end $$;
create trigger fechar_archivo before insert or update on public.papeles for each row execute function privado.fechar_archivo();
alter table public.papeles enable row level security;
revoke all on public.papeles from anon, authenticated; grant all on public.papeles to service_role;
grant select, delete, insert (local_id, nombre, detalle, a_cargo, estado, vence, avisar_dias, archivo), update (nombre, detalle, a_cargo, estado, vence, avisar_dias, archivo) on public.papeles to authenticated;
create policy equipo on public.papeles for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'papeles')) with check (privado.tiene_rol(local_id, 'admin', 'papeles'));

-- Los archivos son privados: se abren con un enlace que dura un minuto y solo para quien administra los papeles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('papeles', 'papeles', false, 10485760, array['image/jpeg','application/pdf']) on conflict (id) do nothing;
create function privado.ve_papeles(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and e.activo and e.local_id::text = split_part(p_ruta, '/', 1) and (e.rol = 'admin' or 'papeles' = any(e.permisos)));
$$;
create policy "papeles: ver" on storage.objects for select to authenticated using (bucket_id = 'papeles' and privado.ve_papeles(name));
create policy "papeles: subir" on storage.objects for insert to authenticated with check (bucket_id = 'papeles' and privado.ve_papeles(name));
create policy "papeles: borrar" on storage.objects for delete to authenticated using (bucket_id = 'papeles' and privado.ve_papeles(name));

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Un plan por evento \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.planes (
  noche_id uuid primary key references public.noches on delete cascade,
  local_id uuid not null,
  tipo text not null check (tipo in ('club','festival','privado','copia')),
  personas int not null default 0 check (personas between 0 and 200000),
  precio int not null default 0 check (precio between 0 and 5000000),
  gasto int not null default 0 check (gasto between 0 and 5000000), -- lo que gasta cada persona en la barra
  mesas int not null default 0 check (mesas between 0 and 1000000000),
  auspicio int not null default 0 check (auspicio between 0 and 1000000000),
  creado timestamptz not null default now(),
  unique (noche_id, local_id)
);
create table public.plan_tarjetas (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null, local_id uuid not null,
  zona text not null check (zona in ('permisos','artistas','personal','proveedores','difusion','publico')),
  titulo text not null check (length(trim(titulo)) between 1 and 80),
  detalle text not null default '' check (length(detalle) <= 400),
  a_cargo text not null default '' check (length(a_cargo) <= 40),
  para date not null,
  estado int not null default 0 check (estado between 0 and 2), -- por hacer, en curso, lista
  cantidad int not null default 1 check (cantidad between 1 and 100000),
  costo int not null default 0 check (costo between 0 and 1000000000), -- de cada uno
  orden double precision not null default 0,
  foreign key (noche_id, local_id) references public.planes (noche_id, local_id) on delete cascade
);
create index on public.plan_tarjetas (noche_id); create index on public.plan_tarjetas (local_id, para) where estado < 2;
create table public.plan_horas (
  id uuid primary key default gen_random_uuid(),
  noche_id uuid not null, local_id uuid not null,
  hora text not null check (hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  que text not null check (length(trim(que)) between 1 and 80),
  a_cargo text not null default '' check (length(a_cargo) <= 40),
  hecho boolean not null default false,
  foreign key (noche_id, local_id) references public.planes (noche_id, local_id) on delete cascade
);
create index on public.plan_horas (noche_id);
do $$ declare t text; begin
  foreach t in array array['planes','plan_tarjetas','plan_horas'] loop
    execute format('alter table public.%1$I enable row level security; revoke all on public.%1$I from anon, authenticated; grant all on public.%1$I to service_role; grant select on public.%1$I to authenticated;
      create policy equipo on public.%1$I for all to authenticated using (privado.tiene_rol(local_id, ''admin'', ''planificar'')) with check (privado.tiene_rol(local_id, ''admin'', ''planificar''))', t);
  end loop; end $$;
grant update (personas, precio, gasto, mesas, auspicio) on public.planes to authenticated; -- el plan nace con crear_plan
grant insert, delete, update (zona, titulo, detalle, a_cargo, para, estado, cantidad, costo, orden) on public.plan_tarjetas to authenticated;
grant insert, delete, update (hora, que, a_cargo, hecho) on public.plan_horas to authenticated;

create function public.crear_plan(p_noche uuid, p_tipo text, p_plata jsonb, p_tarjetas jsonb, p_horas jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'planificar');
  if exists (select 1 from public.planes where noche_id = n.id) then raise exception 'Este evento ya tiene un plan.'; end if;
  if jsonb_array_length(p_tarjetas) > 300 or jsonb_array_length(p_horas) > 200 then raise exception 'El plan es demasiado largo.'; end if;
  insert into public.planes (noche_id, local_id, tipo, personas, precio, gasto, mesas, auspicio)
    select n.id, n.local_id, p_tipo, coalesce(x.personas, 0), coalesce(x.precio, n.precio_entrada), coalesce(x.gasto, 0), coalesce(x.mesas, 0), coalesce(x.auspicio, 0) from jsonb_to_record(p_plata) x(personas int, precio int, gasto int, mesas int, auspicio int);
  insert into public.plan_tarjetas (noche_id, local_id, zona, titulo, detalle, a_cargo, para, cantidad, costo, orden)
    select n.id, n.local_id, x.d->>'zona', x.d->>'titulo', coalesce(x.d->>'detalle', ''), coalesce(x.d->>'a_cargo', ''), (x.d->>'para')::date, coalesce((x.d->>'cantidad')::int, 1), coalesce((x.d->>'costo')::int, 0), x.i from jsonb_array_elements(p_tarjetas) with ordinality x(d, i);
  insert into public.plan_horas (noche_id, local_id, hora, que, a_cargo) select n.id, n.local_id, x->>'hora', x->>'que', coalesce(x->>'a_cargo', '') from jsonb_array_elements(p_horas) x;
end $$;

-- Lo que pas\xF3 de verdad en la caja. Suma lo mismo que Caja de la noche.
create function privado.plan_real(n public.noches) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('personas', privado.con_app(n.id) + privado.sin_app(n.id), 'otra_caja', coalesce(n.otra_caja, 0)) || coalesce((select jsonb_object_agg(lower(c), m) from (
    select x->>'concepto' as c, sum((x->>'neto')::int) as m from jsonb_array_elements(public.caja_noche(n.id)->'medios') x group by 1) s), '{}');
$$;
create function public.plan_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches; numeros boolean; hist int;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'planificar');
  numeros := privado.tiene_rol(n.local_id, 'admin', 'numeros'); -- las ventas reales siguen siendo de quien ve los n\xFAmeros
  if numeros then select round(avg(g.b / g.p)) into hist from (select coalesce((r->>'barra')::numeric, 0) + (r->>'otra_caja')::numeric as b, (r->>'personas')::numeric as p
    from (select privado.plan_real(x) as r from public.noches x where x.local_id = n.local_id and x.id <> n.id and x.cerrada_en is not null order by x.abre desc limit 4) y) g where g.p > 0 and g.b > 0; end if;
  return jsonb_build_object('noche', jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'publicada', n.publicada, 'precio', n.precio_entrada, 'cerrada', n.cerrada_en is not null),
    'plan', (select to_jsonb(p) from public.planes p where p.noche_id = n.id),
    'tarjetas', (select coalesce(jsonb_agg(to_jsonb(t) order by t.orden, t.id), '[]') from public.plan_tarjetas t where t.noche_id = n.id),
    'horas', (select coalesce(jsonb_agg(to_jsonb(h) order by h.hora, h.id), '[]') from public.plan_horas h where h.noche_id = n.id),
    'papeles', (select coalesce(jsonb_agg(jsonb_build_object('nombre', p.nombre, 'estado', p.estado, 'vence', p.vence) order by p.vence nulls first, p.nombre), '[]') from public.papeles p where p.local_id = n.local_id and (p.estado <> 'listo' or p.vence < (n.cierra at time zone 'America/Santiago')::date)),
    'gasto_habitual', hist, 'real', case when numeros and n.abre <= now() then privado.plan_real(n) end);
end $$;

-- Lo pendiente de aqu\xED a 7 d\xEDas, para el resumen de jefatura.
create function public.avisos_plan(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'America/Santiago')::date;
begin
  perform privado.exigir_rol(p_local, 'admin');
  return jsonb_build_object(
    'papeles', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'estado', estado, 'vence', vence) order by vence nulls last, nombre), '[]') from public.papeles where local_id = p_local and (estado <> 'listo' or vence <= hoy + avisar_dias)),
    'eventos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.abre), '[]') from (select n.id, n.nombre, n.abre, count(*)::int as atrasadas from public.plan_tarjetas t join public.noches n on n.id = t.noche_id
      where t.local_id = p_local and t.estado < 2 and t.para < hoy and n.cerrada_en is null and n.cierra > now() group by n.id) x));
end $$;

revoke execute on function privado.fechar_archivo(), privado.ve_papeles(text), privado.plan_real(public.noches) from public, anon, authenticated;
grant execute on function privado.ve_papeles(text) to authenticated;
revoke execute on function public.crear_plan(uuid, text, jsonb, jsonb, jsonb), public.plan_noche(uuid), public.avisos_plan(uuid) from public, anon;
grant execute on function public.crear_plan(uuid, text, jsonb, jsonb, jsonb), public.plan_noche(uuid), public.avisos_plan(uuid) to authenticated;

-- 19. Ayuda con inteligencia artificial en el planificador. Solo para administraci\xF3n.
-- Aqu\xED se junta lo que la IA puede leer y se cuenta cada pregunta. Nunca escribe en el plan: propone, y una persona aplica con sus propios permisos.

alter table public.locales add column ia_tope int not null default 300 check (ia_tope between 0 and 100000); -- preguntas por mes. Cuestan plata, as\xED que no se cambia desde el portal
create table public.ia_usos ( -- no guarda lo que se pregunt\xF3 ni lo que respondi\xF3
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  user_id uuid references auth.users on delete set null,
  entrada int not null default 0, salida int not null default 0, -- medida que usa el servicio para cobrar
  creado timestamptz not null default now()
);
create index on public.ia_usos (local_id, creado);
alter table public.ia_usos enable row level security;
revoke all on public.ia_usos from anon, authenticated; grant all on public.ia_usos to service_role;

-- Cu\xE1ndo se toc\xF3 cada tarjeta por \xFAltima vez, para responder qu\xE9 cambi\xF3. Moverla de lugar dentro de su zona no cuenta.
alter table public.plan_tarjetas add column cambiada timestamptz not null default now();
create function privado.marcar_cambio() returns trigger language plpgsql set search_path = '' as $$ begin new.cambiada := now(); return new; end $$;
create trigger marcar_cambio before update of zona, titulo, detalle, a_cargo, para, estado, cantidad, costo on public.plan_tarjetas for each row execute function privado.marcar_cambio();

create function public.ia_abrir(p_noche uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.noches; tope int; van int; uso uuid;
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin');
  if not exists (select 1 from public.planes where noche_id = n.id) then raise exception 'Este evento todav\xEDa no tiene un plan.'; end if;
  select ia_tope into tope from public.locales where id = n.local_id for update; -- en fila: dos preguntas a la vez no pasan el tope
  select count(*) into van from public.ia_usos where local_id = n.local_id and creado >= date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago';
  if van >= tope then raise exception 'Ya se usaron las % preguntas de este mes. Se renuevan el d\xEDa 1.', tope; end if;
  insert into public.ia_usos (local_id, user_id) values (n.local_id, auth.uid()) returning id into uso;
  return jsonb_build_object('uso', uso, 'usadas', van + 1, 'tope', tope, 'datos', public.plan_noche(n.id) || jsonb_build_object(
    'equipo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', e.nombre, 'cargo', e.rol) order by e.nombre), '[]') from public.equipo e where e.local_id = n.local_id and e.activo and e.rol <> 'totem'),
    'insumos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', i.nombre, 'queda', i.stock, 'unidad', i.unidad, 'minimo', i.minimo) order by i.nombre), '[]') from (select * from public.insumos where local_id = n.local_id order by nombre limit 120) i)));
end $$;
revoke execute on function privado.marcar_cambio() from public, anon, authenticated;
revoke execute on function public.ia_abrir(uuid) from public, anon; grant execute on function public.ia_abrir(uuid) to authenticated;

-- 20. Varios locales en una misma cuenta, y eventos especiales en otro lugar.
-- Un evento especial es un lugar propio: tiene su puerta, barra, equipo y caja, as\xED que puede correr la misma noche que el local. Nada se mezcla.

alter table public.locales
  add column tipo text not null default 'local' check (tipo in ('local', 'evento')),
  add column archivado boolean not null default false,
  add column grupo uuid not null default gen_random_uuid(); -- los lugares de una misma empresa. Comparten las preguntas del asistente
create index on public.locales (grupo);

-- Crea otro lugar a partir de uno que ya administro. Quien lo crea queda como administraci\xF3n.
create function public.crear_local(p_desde uuid, p_datos jsonb, p_copiar text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare b public.locales; nuevo uuid;
begin
  perform privado.exigir_rol(p_desde, 'admin');
  select * into b from public.locales where id = p_desde for update; -- en fila: un doble toque no crea dos veces
  if exists (select 1 from public.locales where grupo = b.grupo and not archivado and lower(trim(nombre)) = lower(trim(p_datos->>'nombre'))) then raise exception 'Ya tienes un lugar con ese nombre.'; end if;
  if (select count(*) from public.locales where grupo = b.grupo and not archivado) >= 60 then raise exception 'Llegaste a 60 lugares activos. Archiva los que ya no uses.'; end if;
  insert into public.locales (nombre, tipo, direccion, contacto, aforo, instagram, zona_horaria, bloqueo_min, mesas_cancela_h, pista_sin_grabar, match_con_espejo, medios_pago, grupo, ia_tope)
    values (trim(p_datos->>'nombre'), coalesce(p_datos->>'tipo', 'local'), nullif(trim(p_datos->>'direccion'), ''), coalesce(nullif(trim(p_datos->>'contacto'), ''), b.contacto), coalesce((p_datos->>'aforo')::int, b.aforo), b.instagram, b.zona_horaria, b.bloqueo_min, b.mesas_cancela_h, b.pista_sin_grabar, b.match_con_espejo, b.medios_pago, b.grupo, b.ia_tope) returning id into nuevo;
  insert into public.reglas_likes (local_id, ingreso, espejo, pedido, tope) select nuevo, ingreso, espejo, pedido, tope from public.reglas_likes where local_id = b.id;
  insert into public.reglas_likes (local_id) values (nuevo) on conflict do nothing;
  insert into public.estaciones (local_id, nombre) values (nuevo, 'Barra 1');
  insert into public.zonas (local_id, nombre) select nuevo, unnest(array['Entrada', 'Barra', 'Pista']);
  insert into public.equipo (local_id, user_id, nombre, rol) select nuevo, user_id, nombre, 'admin' from public.equipo where local_id = b.id and user_id = auth.uid();
  if 'equipo' = any(p_copiar) then
    insert into public.equipo (local_id, user_id, nombre, rol, permisos) select nuevo, user_id, nombre, rol, permisos from public.equipo where local_id = b.id and activo and rol <> 'totem' on conflict do nothing;
  end if;
  if 'mesas' = any(p_copiar) then
    insert into public.mesas (local_id, nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app) select nuevo, nombre, sector, capacidad, abono, minimo, entradas, descripcion, en_app from public.mesas where local_id = b.id and activa;
  end if;
  if 'carta' = any(p_copiar) then -- con recetas, y el inventario en cero: cada lugar cuenta lo suyo
    with i as materialized (select id as viejo, gen_random_uuid() as id, nombre, unidad, minimo from public.insumos where local_id = b.id),
      p as materialized (select id as viejo, gen_random_uuid() as id, nombre, descripcion, categoria, precio, con_alcohol, imagen, sku from public.productos where local_id = b.id and activo),
      a as (insert into public.insumos (id, local_id, nombre, unidad, stock, minimo) select id, nuevo, nombre, unidad, 0, minimo from i),
      c as (insert into public.productos (id, local_id, nombre, descripcion, categoria, precio, con_alcohol, imagen, sku) select id, nuevo, nombre, descripcion, categoria, precio, con_alcohol, imagen, sku from p)
    insert into public.recetas (producto_id, insumo_id, cantidad) select p.id, i.id, r.cantidad from public.recetas r join p on p.viejo = r.producto_id join i on i.viejo = r.insumo_id;
  end if;
  return nuevo;
end $$;

create function public.archivar_local(p_local uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin');
  if p_si and exists (select 1 from public.noches where local_id = p_local and cerrada_en is null and cierra > now()) then raise exception 'Todav\xEDa tiene un evento abierto o por venir. Ci\xE9rralo o c\xE1mbialo de fecha antes de archivar.'; end if;
  update public.locales set archivado = p_si where id = p_local;
end $$;

-- Un vistazo a todos los lugares que administro.
create function public.mis_locales() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'tipo', l.tipo, 'direccion', l.direccion, 'archivado', l.archivado, 'aforo', l.aforo,
    'ahora', case when h.id is not null then jsonb_build_object('id', h.id, 'nombre', h.nombre, 'cierra', h.cierra, 'adentro', privado.con_app(h.id) + privado.sin_app(h.id),
      'entradas', v.entradas, 'barra', v.barra + coalesce(h.otra_caja, 0), 'mesas', v.mesas, 'ayudas', (select count(*) from public.ayudas a where a.local_id = l.id and privado.ayuda_activa(a.estado))) end,
    'proximo', case when s.id is not null then jsonb_build_object('id', s.id, 'nombre', s.nombre, 'abre', s.abre, 'publicada', s.publicada,
      'vendidas', (select count(*) from public.entradas e where e.noche_id = s.id and e.estado in ('vigente', 'usada')) + (select count(*) from public.boletos b where b.noche_id = s.id and not b.anulado and b.entrada_id is null),
      'atrasadas', (select count(*) from public.plan_tarjetas t where t.noche_id = s.id and t.estado < 2 and t.para < (now() at time zone 'America/Santiago')::date)) end,
    'ventas', m.van + m.otra, 'antes', m.antes + m.otra_antes,
    'papeles', (select count(*) from public.papeles x where x.local_id = l.id and (x.estado <> 'listo' or x.vence <= (now() at time zone 'America/Santiago')::date + x.avisar_dias)),
    'insumos', (select count(*) from public.insumos i where i.local_id = l.id and i.stock < i.minimo),
    'personas', (select count(*) from public.equipo q where q.local_id = l.id and q.activo and q.rol <> 'totem')) order by l.archivado, l.tipo = 'evento', l.creado, l.nombre), '[]')
  from public.equipo yo join public.locales l on l.id = yo.local_id
  left join lateral (select * from privado.noche_vigente(l.id) x where x.id is not null) h on true
  left join lateral (select * from public.noches n where n.local_id = l.id and n.cerrada_en is null and n.abre > now() order by n.abre limit 1) s on true
  left join lateral (select coalesce(sum(g.monto) filter (where p.id is not null), 0)::int as barra, coalesce(sum(g.monto) filter (where rv.id is not null), 0)::int as mesas, coalesce(sum(g.monto) filter (where p.id is null and rv.id is null), 0)::int as entradas
    from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas rv on rv.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id
    where h.id is not null and g.local_id = l.id and g.estado = 'pagado' and h.id in (p.noche_id, e.noche_id, rv.noche_id, ve.noche_id)) v on true
  cross join lateral (select coalesce(sum(g.monto) filter (where g.creado > now() - interval '30 days'), 0)::bigint as van, coalesce(sum(g.monto) filter (where g.creado <= now() - interval '30 days'), 0)::bigint as antes,
      (select coalesce(sum(n.otra_caja), 0) from public.noches n where n.local_id = l.id and n.abre > now() - interval '30 days' and n.abre <= now()) as otra,
      (select coalesce(sum(n.otra_caja), 0) from public.noches n where n.local_id = l.id and n.abre > now() - interval '60 days' and n.abre <= now() - interval '30 days') as otra_antes
    from public.pagos g where g.local_id = l.id and g.estado = 'pagado' and g.creado > now() - interval '60 days') m
  where yo.user_id = auth.uid() and yo.activo and yo.rol = 'admin';
$$;

-- Suma a otro lugar a alguien que ya trabaja en uno de los m\xEDos. Entra con la misma clave o huella.
create function public.sumar_al_local(p_equipo uuid, p_local uuid, p_rol text, p_permisos text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.equipo; r uuid;
begin
  select * into e from public.equipo where id = p_equipo and activo and rol <> 'totem';
  perform privado.exigir_rol(e.local_id, 'admin'); perform privado.exigir_rol(p_local, 'admin');
  if exists (select 1 from public.equipo where local_id = p_local and user_id = e.user_id) then raise exception 'Esa persona ya est\xE1 en este lugar.'; end if;
  insert into public.equipo (local_id, user_id, nombre, rol, permisos) values (p_local, e.user_id, e.nombre, p_rol, p_permisos) returning id into r;
  return r;
end $$;

-- Lleva insumos de un lugar a otro: baja aqu\xED y sube all\xE1, con el detalle en los dos inventarios.
create function public.traspasar_insumo(p_insumo uuid, p_local uuid, p_cantidad numeric) returns numeric
language plpgsql security definer set search_path = '' as $$
declare i public.insumos; d uuid; de text; a text;
begin
  select * into i from public.insumos where id = p_insumo;
  perform privado.exigir_rol(i.local_id, 'admin', 'inventario'); perform privado.exigir_rol(p_local, 'admin', 'inventario');
  if p_local = i.local_id then raise exception 'Elige otro lugar.'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'Escribe cu\xE1nto llevas.'; end if;
  perform 1 from public.locales where id in (i.local_id, p_local) order by id for update;
  select nombre into de from public.locales where id = i.local_id; select nombre into a from public.locales where id = p_local;
  select id into d from public.insumos where local_id = p_local and lower(trim(nombre)) = lower(trim(i.nombre)) and unidad = i.unidad limit 1;
  if d is null then insert into public.insumos (local_id, nombre, unidad, stock, minimo) values (p_local, i.nombre, i.unidad, 0, 0) returning id into d; end if;
  insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por) values (i.id, (privado.noche_vigente(i.local_id)).id, 'traspaso', -p_cantidad, 'A ' || a, auth.uid()), (d, (privado.noche_vigente(p_local)).id, 'traspaso', p_cantidad, 'Desde ' || de, auth.uid());
  update public.insumos set stock = stock + p_cantidad where id = d; update public.insumos set stock = stock - p_cantidad where id = i.id returning stock into i.stock;
  return i.stock;
end $$;
alter table public.inventario_movimientos drop constraint inventario_movimientos_motivo_check, add constraint inventario_movimientos_motivo_check check (motivo in ('venta','compra','merma','ajuste','traspaso'));

-- Las preguntas del asistente se cuentan por empresa: abrir otro lugar no suma cupo.
do $$ declare d text; f constant regprocedure := 'public.ia_abrir(uuid)'; de text; a text; begin
  for de, a in values
    ('select ia_tope into tope from public.locales where id = n.local_id for update;', 'perform 1 from public.locales where grupo = (select grupo from public.locales where id = n.local_id) order by id for update;
  select max(ia_tope) into tope from public.locales where grupo = (select grupo from public.locales where id = n.local_id);'),
    ('from public.ia_usos where local_id = n.local_id and creado', 'from public.ia_usos where local_id in (select id from public.locales where grupo = (select grupo from public.locales where id = n.local_id)) and creado')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if; execute replace(d, de, a);
  end loop;
end $$;

revoke execute on function public.crear_local(uuid, jsonb, text[]), public.archivar_local(uuid, boolean), public.mis_locales(), public.sumar_al_local(uuid, uuid, text, text[]), public.traspasar_insumo(uuid, uuid, numeric) from public, anon;
grant execute on function public.crear_local(uuid, jsonb, text[]), public.archivar_local(uuid, boolean), public.mis_locales(), public.sumar_al_local(uuid, uuid, text, text[]), public.traspasar_insumo(uuid, uuid, numeric) to authenticated;

-- 21. La operaci\xF3n completa: personal y turnos, proveedores y compras, artistas, documentos y lo que hay que pagar.
-- Desvelo registra y avisa. No paga, no contrata ni firma por nadie: aqu\xED se anota lo que el local decidi\xF3.
alter table public.equipo drop constraint equipo_permisos_check, add constraint equipo_permisos_check check (array_position(permisos, null) is null
  and permisos <@ array['recepcion','barra','caja','seguridad','carta','inventario','eventos','cortesias','instagram','promos','numeros','mesas','papeles','planificar','personal','proveedores','artistas','asistente'] and (rol <> 'totem' or permisos = '{}'));
-- Con estas llaves la base impide mezclar datos de dos locales.
alter table public.noches add unique (id, local_id); alter table public.equipo add unique (id, local_id); alter table public.insumos add unique (id, local_id);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Personal y turnos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.personas ( -- gente que trabaja en el local. No todas tienen cuenta en el portal. No se guarda RUT ni datos de salud
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  equipo_id uuid,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  cargo text not null check (length(trim(cargo)) between 1 and 40),
  trato text not null default 'por definir' check (trato in ('contrato','honorarios','empresa','por definir')),
  telefono text not null default '' check (length(telefono) <= 20), correo text not null default '' check (length(correo) <= 120),
  valor int not null default 0 check (valor between 0 and 100000000), -- por turno
  nota text not null default '' check (length(nota) <= 400),
  activo boolean not null default true, creado timestamptz not null default now(),
  unique (id, local_id), foreign key (equipo_id, local_id) references public.equipo (id, local_id) on delete set null (equipo_id)
);
create table public.turnos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null, noche_id uuid not null, persona_id uuid, -- sin persona: falta cubrirlo
  cargo text not null check (length(trim(cargo)) between 1 and 40),
  entra text not null check (entra ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), sale text not null check (sale ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  valor int not null default 0 check (valor between 0 and 100000000),
  estado text not null default 'abierto' check (estado in ('abierto','avisado','confirmado','no_puede','llego','falto')),
  llego_en timestamptz, salio_en timestamptz, nota text not null default '' check (length(nota) <= 400), creado timestamptz not null default now(),
  foreign key (noche_id, local_id) references public.noches (id, local_id) on delete cascade, foreign key (persona_id, local_id) references public.personas (id, local_id) on delete cascade
);
create index on public.turnos (noche_id); create index on public.turnos (persona_id);
create function privado.ordenar_turno() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.persona_id is null then new.estado := 'abierto'; elsif new.estado = 'abierto' or (tg_op = 'UPDATE' and new.persona_id is distinct from old.persona_id and new.estado = old.estado) then new.estado := 'avisado'; end if;
  if new.estado = 'llego' then new.llego_en := coalesce(new.llego_en, now()); else new.llego_en := null; new.salio_en := null; end if;
  return new;
end $$;
create trigger ordenar_turno before insert or update on public.turnos for each row execute function privado.ordenar_turno();

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Proveedores y compras \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.proveedores (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80), rubro text not null default '' check (length(rubro) <= 60), contacto text not null default '' check (length(contacto) <= 80),
  correo text not null default '' check (length(correo) <= 120), telefono text not null default '' check (length(telefono) <= 20),
  dias_pago int not null default 30 check (dias_pago between 0 and 365), nota text not null default '' check (length(nota) <= 400),
  activo boolean not null default true, creado timestamptz not null default now(), unique (id, local_id)
);
create table public.compras (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null, proveedor_id uuid not null, noche_id uuid,
  estado text not null default 'borrador' check (estado in ('borrador','enviada','recibida','anulada')),
  para date, nota text not null default '' check (length(nota) <= 400), total int not null default 0 check (total between 0 and 2000000000), vence date, -- hasta cu\xE1ndo se paga
  enviada_en timestamptz, recibida_en timestamptz, creado timestamptz not null default now(), unique (id, local_id),
  foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete cascade, foreign key (noche_id, local_id) references public.noches (id, local_id) on delete set null (noche_id)
);
create index on public.compras (local_id, creado);
create table public.compra_items (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null, local_id uuid not null, insumo_id uuid, -- sin insumo: no mueve el inventario
  nombre text not null check (length(trim(nombre)) between 1 and 80), cantidad numeric not null check (cantidad > 0 and cantidad <= 1000000), medida text not null default 'unidad' check (length(trim(medida)) between 1 and 20),
  rinde numeric not null default 1 check (rinde > 0 and rinde <= 1000000), -- cu\xE1nto suma cada una al inventario: una botella son 750 ml
  recibido numeric check (recibido >= 0), orden int not null default 0,
  foreign key (compra_id, local_id) references public.compras (id, local_id) on delete cascade, foreign key (insumo_id, local_id) references public.insumos (id, local_id) on delete set null (insumo_id)
);
create index on public.compra_items (compra_id);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Artistas \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.artistas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80), genero text not null default '' check (length(genero) <= 60), contacto text not null default '' check (length(contacto) <= 80),
  correo text not null default '' check (length(correo) <= 120), telefono text not null default '' check (length(telefono) <= 20), instagram text check (instagram ~ '^[a-z0-9._]{1,30}$'),
  valor int not null default 0 check (valor between 0 and 1000000000), pide text not null default '' check (length(pide) <= 1000), -- equipos, camar\xEDn, traslado
  nota text not null default '' check (length(nota) <= 400), activo boolean not null default true, creado timestamptz not null default now(), unique (id, local_id)
);
create table public.presentaciones (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null, noche_id uuid not null, artista_id uuid not null,
  llega text check (llega ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), hora text not null check (hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), termina text not null check (termina ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  monto int not null default 0 check (monto between 0 and 1000000000), estado text not null default 'conversando' check (estado in ('conversando','confirmado','cancelado')),
  equipos boolean not null default false, -- lo que pidi\xF3 ya est\xE1 resuelto
  en_app boolean not null default true, nota text not null default '' check (length(nota) <= 400), creado timestamptz not null default now(), unique (id, local_id),
  foreign key (noche_id, local_id) references public.noches (id, local_id) on delete cascade, foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete cascade
);
create index on public.presentaciones (noche_id);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Lo que el local paga: se anota, no se transfiere desde aqu\xED \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.egresos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  turno_id uuid references public.turnos on delete cascade, compra_id uuid references public.compras on delete cascade, presentacion_id uuid references public.presentaciones on delete cascade,
  monto int not null check (monto between 1 and 2000000000), medio text not null check (medio in ('efectivo','transferencia','tarjeta','cheque')), nota text not null default '' check (length(nota) <= 200),
  clave uuid not null unique, por uuid references auth.users on delete set null, creado timestamptz not null default now(), check (num_nonnulls(turno_id, compra_id, presentacion_id) = 1)
);
create index on public.egresos (turno_id); create index on public.egresos (compra_id); create index on public.egresos (presentacion_id); create index on public.egresos (local_id, creado);

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Documentos: los papeles del local, y ahora tambi\xE9n contratos, liquidaciones, boletas y facturas \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
alter table public.papeles
  add column tipo text not null default 'permiso' check (tipo in ('permiso','contrato','liquidacion','boleta','factura','otro')),
  add column persona_id uuid, add column proveedor_id uuid, add column artista_id uuid, add column compra_id uuid, add column noche_id uuid,
  add column monto int not null default 0 check (monto between 0 and 2000000000), add column pagado date,
  add column folio text not null default '' check (length(folio) <= 30), add column emisor text not null default '' check (length(emisor) <= 80), -- qui\xE9n la emiti\xF3, si no tiene ficha
  add column retencion int not null default 0 check (retencion between 0 and 2000000000), -- lo que se descuenta de la boleta de honorarios y se entrega al fisco
  add column origen text not null default 'manual' check (origen in ('manual','correo')),
  add check (retencion <= monto),
  add foreign key (persona_id, local_id) references public.personas (id, local_id) on delete cascade, add foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete cascade, add foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete cascade,
  add foreign key (compra_id, local_id) references public.compras (id, local_id) on delete set null (compra_id), add foreign key (noche_id, local_id) references public.noches (id, local_id) on delete set null (noche_id);
-- Un contrato o una liquidaci\xF3n la ve quien lleva al personal, no quien solo cuida las patentes.
create function privado.ve_documento(p_local uuid, p_tipo text, p_persona uuid, p_proveedor uuid, p_artista uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when p_persona is not null or p_tipo = 'liquidacion' then privado.tiene_rol(p_local, 'admin', 'personal') when p_artista is not null then privado.tiene_rol(p_local, 'admin', 'artistas')
    when p_proveedor is not null or p_tipo in ('boleta','factura') then privado.tiene_rol(p_local, 'admin', 'proveedores') else privado.tiene_rol(p_local, 'admin', 'papeles') end;
$$;
drop policy equipo on public.papeles;
create policy equipo on public.papeles for all to authenticated using (privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id)) with check (privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id));
grant insert (tipo, persona_id, proveedor_id, artista_id, compra_id, noche_id, monto, pagado, folio, emisor, retencion), update (tipo, persona_id, proveedor_id, artista_id, compra_id, noche_id, monto, pagado, folio, emisor, retencion) on public.papeles to authenticated;
create index on public.papeles (archivo);
-- El archivo sigue la misma regla que su ficha. Reci\xE9n subido, antes de tener ficha, solo lo ve quien puede subir.
create function privado.sube_documentos(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e where e.user_id = auth.uid() and e.activo and e.local_id::text = split_part(p_ruta, '/', 1) and (e.rol = 'admin' or e.permisos && array['papeles','personal','proveedores','artistas']));
$$;
create or replace function privado.ve_papeles(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.sube_documentos(p_ruta) and not exists (select 1 from public.papeles p where p.archivo = p_ruta and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id));
$$;
drop policy "papeles: subir" on storage.objects;
create policy "papeles: subir" on storage.objects for insert to authenticated with check (bucket_id = 'papeles' and privado.sube_documentos(name));

do $$ declare t text; r text; begin
  for t, r in values ('personas','personal'), ('turnos','personal'), ('proveedores','proveedores'), ('compras','proveedores'), ('compra_items','proveedores'), ('artistas','artistas'), ('presentaciones','artistas') loop
    execute format('alter table public.%1$I enable row level security; revoke all on public.%1$I from anon, authenticated; grant all on public.%1$I to service_role; grant select on public.%1$I to authenticated;
      create policy equipo on public.%1$I for all to authenticated using (privado.tiene_rol(local_id, ''admin'', %2$L)) with check (privado.tiene_rol(local_id, ''admin'', %2$L))', t, r);
  end loop; end $$;
alter table public.egresos enable row level security; revoke all on public.egresos from anon, authenticated; grant all on public.egresos to service_role;
grant insert (id, local_id, equipo_id, nombre, cargo, trato, telefono, correo, valor, nota), update (equipo_id, nombre, cargo, trato, telefono, correo, valor, nota, activo) on public.personas to authenticated;
grant delete, update (persona_id, cargo, entra, sale, valor, estado, salio_en, nota) on public.turnos to authenticated;
grant insert (id, local_id, nombre, rubro, contacto, correo, telefono, dias_pago, nota), update (nombre, rubro, contacto, correo, telefono, dias_pago, nota, activo) on public.proveedores to authenticated;
grant insert (id, local_id, nombre, genero, contacto, correo, telefono, instagram, valor, pide, nota), update (nombre, genero, contacto, correo, telefono, instagram, valor, pide, nota, activo) on public.artistas to authenticated;
grant insert (id, local_id, noche_id, artista_id, llega, hora, termina, monto, estado, equipos, en_app, nota), delete, update (llega, hora, termina, monto, estado, equipos, en_app, nota) on public.presentaciones to authenticated;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Turnos: pedir, cubrir, asistir \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.pedir_turnos(p_noche uuid, p_cargo text, p_cantidad int, p_entra text, p_sale text, p_valor int, p_personas uuid[] default '{}') returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare n public.noches; r uuid[];
begin
  select * into n from public.noches where id = p_noche;
  perform privado.exigir_rol(n.local_id, 'admin', 'personal');
  if p_cantidad is null or p_cantidad not between 1 and 200 then raise exception 'Pide entre 1 y 200 turnos.'; end if;
  if cardinality(p_personas) > p_cantidad then raise exception 'Elegiste m\xE1s personas que turnos.'; end if;
  with x as (insert into public.turnos (local_id, noche_id, persona_id, cargo, entra, sale, valor)
    select n.local_id, n.id, p_personas[i], trim(p_cargo), p_entra, p_sale, coalesce(nullif(p_valor, 0), (select valor from public.personas where id = p_personas[i]), 0) from generate_series(1, p_cantidad) i returning id) select array_agg(id) into r from x;
  return r;
end $$;
-- La misma persona a la misma hora en dos partes, tambi\xE9n si es en otro local de la misma empresa.
create function privado.choque_turno(t public.turnos) returns text
language sql stable security definer set search_path = '' as $$
  select l.nombre || ', ' || n2.nombre from public.turnos o join public.noches n2 on n2.id = o.noche_id join public.noches n1 on n1.id = t.noche_id join public.locales l on l.id = o.local_id
    join public.personas p on p.id = t.persona_id join public.personas q on q.id = o.persona_id left join public.equipo e on e.id = p.equipo_id left join public.equipo f on f.id = q.equipo_id
  where o.id <> t.id and (q.id = p.id or e.user_id = f.user_id) and l.grupo = (select grupo from public.locales where id = t.local_id) and tstzrange(n1.abre, n1.cierra) && tstzrange(n2.abre, n2.cierra) and o.noche_id <> t.noche_id and o.estado not in ('no_puede','falto') limit 1;
$$;
create function public.turnos_noche(p_noche uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n public.noches;
begin
  select * into n from public.noches where id = p_noche; perform privado.exigir_rol(n.local_id, 'admin', 'personal');
  return (select coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object('nombre', p.nombre, 'telefono', p.telefono, 'correo', p.correo, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where turno_id = t.id), 'choque', case when t.persona_id is not null then privado.choque_turno(t) end)
      order by t.cargo, t.persona_id is null, p.nombre, t.creado), '[]') from public.turnos t left join public.personas p on p.id = t.persona_id where t.noche_id = n.id);
end $$;
create function public.personal(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'personal');
  return jsonb_build_object('personas', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('con_cuenta', p.equipo_id is not null, 'contrato', exists (select 1 from public.papeles d where d.persona_id = p.id and d.tipo = 'contrato' and d.estado = 'listo'),
        'turnos', (select count(*) from public.turnos t where t.persona_id = p.id and t.estado = 'llego'), 'faltas', (select count(*) from public.turnos t where t.persona_id = p.id and t.estado = 'falto'),
        'debe', (select coalesce(sum(t.valor - coalesce((select sum(monto) from public.egresos where turno_id = t.id), 0)), 0) from public.turnos t where t.persona_id = p.id and t.estado = 'llego')) order by p.nombre), '[]') from public.personas p where p.local_id = p_local),
    'sin_ficha', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'nombre', e.nombre, 'rol', e.rol) order by e.nombre), '[]') from public.equipo e where e.local_id = p_local and e.activo and e.rol <> 'totem' and not exists (select 1 from public.personas p where p.equipo_id = e.id)),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'cerrada', n.cerrada_en is not null or n.cierra < now(), 'turnos', (select count(*) from public.turnos t where t.noche_id = n.id), 'faltan', (select count(*) from public.turnos t where t.noche_id = n.id and t.estado in ('abierto','no_puede'))) order by n.abre), '[]')
      from (select * from public.noches where local_id = p_local and abre > now() - interval '45 days' order by abre desc limit 40) n));
end $$;
-- Cada persona con cuenta ve sus turnos y responde desde su tel\xE9fono.
create function public.mis_turnos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'local', l.nombre, 'direccion', l.direccion, 'evento', n.nombre, 'abre', n.abre, 'cargo', t.cargo, 'entra', t.entra, 'sale', t.sale, 'valor', t.valor, 'estado', t.estado) order by n.abre, t.entra), '[]')
  from public.turnos t join public.personas p on p.id = t.persona_id join public.equipo e on e.id = p.equipo_id join public.noches n on n.id = t.noche_id join public.locales l on l.id = t.local_id
  where e.user_id = auth.uid() and e.activo and n.cerrada_en is null and n.cierra > now();
$$;
create function public.responder_turno(p_turno uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.turnos t set estado = case when p_si then 'confirmado' else 'no_puede' end from public.personas p join public.equipo e on e.id = p.equipo_id
    where t.id = p_turno and p.id = t.persona_id and e.user_id = auth.uid() and e.activo and t.estado in ('avisado','confirmado','no_puede');
  if not found then raise exception 'Este turno ya cambi\xF3. Habla con administraci\xF3n.'; end if;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Compras: pedir, recibir, sumar al inventario \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.guardar_compra(p_local uuid, p_datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.compras; v uuid := (p_datos->>'id')::uuid;
begin
  perform privado.exigir_rol(p_local, 'admin', 'proveedores');
  if jsonb_array_length(coalesce(p_datos->'items', '[]')) not between 1 and 100 then raise exception 'Agrega al menos un producto al pedido.'; end if;
  if v is null then insert into public.compras (local_id, proveedor_id) values (p_local, (p_datos->>'proveedor_id')::uuid) returning id into v; end if;
  update public.compras set proveedor_id = (p_datos->>'proveedor_id')::uuid, noche_id = (p_datos->>'noche_id')::uuid, para = (p_datos->>'para')::date, nota = coalesce(p_datos->>'nota', ''), total = coalesce((p_datos->>'total')::int, 0)
    where id = v and local_id = p_local and estado in ('borrador','enviada') returning * into c;
  if c.id is null then raise exception 'Este pedido ya se recibi\xF3 o se anul\xF3.'; end if;
  delete from public.compra_items where compra_id = c.id;
  insert into public.compra_items (compra_id, local_id, insumo_id, nombre, cantidad, medida, rinde, orden)
    select c.id, p_local, (x.d->>'insumo_id')::uuid, trim(x.d->>'nombre'), (x.d->>'cantidad')::numeric, coalesce(nullif(trim(x.d->>'medida'), ''), 'unidad'), coalesce((x.d->>'rinde')::numeric, 1), x.i from jsonb_array_elements(p_datos->'items') with ordinality x(d, i);
  return c.id;
end $$;
create function public.marcar_compra(p_compra uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.compras;
begin
  select * into c from public.compras where id = p_compra for update; perform privado.exigir_rol(c.local_id, 'admin', 'proveedores');
  if c.estado = 'recibida' then raise exception 'Este pedido ya se recibi\xF3. Si fue un error, deshaz la recepci\xF3n.'; end if;
  if p_estado not in ('borrador','enviada','anulada') then raise exception 'Estado no v\xE1lido.'; end if;
  update public.compras set estado = p_estado, enviada_en = case when p_estado = 'enviada' then coalesce(enviada_en, now()) end where id = c.id;
end $$;
-- p_items: [{id, recibido}]. Lo que no se nombra lleg\xF3 completo.
create function public.recibir_compra(p_compra uuid, p_items jsonb default '[]', p_total int default null, p_vence date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.compras; i record; n uuid; quien text; dias int;
begin
  select * into c from public.compras where id = p_compra for update; perform privado.exigir_rol(c.local_id, 'admin', 'proveedores');
  if c.estado not in ('borrador','enviada') then raise exception 'Este pedido ya se recibi\xF3 o se anul\xF3.'; end if;
  select nombre, dias_pago into quien, dias from public.proveedores where id = c.proveedor_id; n := (privado.noche_vigente(c.local_id)).id;
  update public.compra_items t set recibido = coalesce((select (x->>'recibido')::numeric from jsonb_array_elements(p_items) x where (x->>'id')::uuid = t.id), t.cantidad) where compra_id = c.id;
  for i in select * from public.compra_items where compra_id = c.id and insumo_id is not null and recibido > 0 order by insumo_id loop
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por) values (i.insumo_id, n, 'compra', i.recibido * i.rinde, 'De ' || quien, auth.uid());
    update public.insumos set stock = stock + i.recibido * i.rinde where id = i.insumo_id;
  end loop;
  update public.compras set estado = 'recibida', recibida_en = now(), total = coalesce(p_total, total), vence = coalesce(p_vence, (now() at time zone 'America/Santiago')::date + dias) where id = c.id;
end $$;
create function public.deshacer_recepcion(p_compra uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.compras; i record;
begin
  select * into c from public.compras where id = p_compra for update; perform privado.exigir_rol(c.local_id, 'admin', 'proveedores');
  if c.estado <> 'recibida' then raise exception 'Este pedido no se ha recibido.'; end if;
  if exists (select 1 from public.egresos where compra_id = c.id) then raise exception 'Ya tiene pagos anotados. Qu\xEDtalos primero.'; end if;
  for i in select * from public.compra_items where compra_id = c.id and insumo_id is not null and recibido > 0 order by insumo_id loop
    insert into public.inventario_movimientos (insumo_id, noche_id, motivo, delta, nota, por) values (i.insumo_id, (privado.noche_vigente(c.local_id)).id, 'ajuste', -i.recibido * i.rinde, 'Recepci\xF3n deshecha', auth.uid());
    update public.insumos set stock = stock - i.recibido * i.rinde where id = i.insumo_id;
  end loop;
  update public.compra_items set recibido = null where compra_id = c.id;
  update public.compras set estado = case when enviada_en is null then 'borrador' else 'enviada' end, recibida_en = null, vence = null where id = c.id;
end $$;
create function public.compras_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'proveedores');
  return jsonb_build_object('proveedores', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('compras', (select count(*) from public.compras c where c.proveedor_id = p.id and c.estado = 'recibida'),
        'debe', (select coalesce(sum(c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0)), 0) from public.compras c where c.proveedor_id = p.id and c.estado = 'recibida')) order by p.nombre), '[]') from public.proveedores p where p.local_id = p_local),
    'compras', (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('proveedor', p.nombre, 'correo', p.correo, 'telefono', p.telefono, 'evento', (select nombre from public.noches where id = c.noche_id),
        'pagado', (select coalesce(sum(monto), 0) from public.egresos where compra_id = c.id), 'factura', exists (select 1 from public.papeles d where d.compra_id = c.id),
        'items', (select jsonb_agg(to_jsonb(i) order by i.orden) from public.compra_items i where i.compra_id = c.id)) order by c.creado desc), '[]')
      from (select * from public.compras where local_id = p_local order by estado in ('borrador','enviada') desc, creado desc limit 120) c join public.proveedores p on p.id = c.proveedor_id),
    'insumos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'unidad', unidad, 'stock', stock, 'minimo', minimo) order by nombre), '[]') from public.insumos where local_id = p_local),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'abre', abre) order by abre), '[]') from public.noches where local_id = p_local and cerrada_en is null and cierra > now()));
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Artistas y pagos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.artistas_local(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'artistas');
  return jsonb_build_object('artistas', (select coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object('veces', (select count(*) from public.presentaciones s join public.noches n on n.id = s.noche_id where s.artista_id = a.id and s.estado = 'confirmado' and n.abre < now())) order by a.nombre), '[]') from public.artistas a where a.local_id = p_local),
    'presentaciones', (select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object('artista', a.nombre, 'pide', a.pide, 'telefono', a.telefono, 'correo', a.correo, 'evento', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where presentacion_id = s.id),
        'contrato', exists (select 1 from public.papeles d where d.artista_id = a.id and d.tipo = 'contrato' and d.estado = 'listo' and (d.noche_id is null or d.noche_id = n.id))) order by n.abre, s.hora), '[]')
      from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and n.abre > now() - interval '90 days'),
    'noches', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'abre', abre, 'cierra', cierra) order by abre), '[]') from public.noches where local_id = p_local and cerrada_en is null and cierra > now()));
end $$;
-- Qui\xE9n toca, para la gente que mira el evento en la app. Sin montos ni contactos.
create function public.cartel_noche(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nombre', a.nombre, 'genero', a.genero, 'instagram', a.instagram, 'hora', s.hora) order by (s.hora < '12:00'), s.hora), '[]')
  from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.noche_id = p_noche and s.estado = 'confirmado' and s.en_app and n.publicada;
$$;
create function public.anotar_pago(p_tipo text, p_id uuid, p_monto int, p_medio text, p_clave uuid, p_nota text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare l uuid; r uuid;
begin
  if p_tipo = 'turno' then select local_id into l from public.turnos where id = p_id; perform privado.exigir_rol(l, 'admin', 'personal');
  elsif p_tipo = 'compra' then select local_id into l from public.compras where id = p_id; perform privado.exigir_rol(l, 'admin', 'proveedores');
  elsif p_tipo = 'artista' then select local_id into l from public.presentaciones where id = p_id; perform privado.exigir_rol(l, 'admin', 'artistas');
  else raise exception 'No se sabe qu\xE9 pago es.'; end if;
  select id into r from public.egresos where clave = p_clave; if r is not null then return r; end if; -- doble toque
  insert into public.egresos (local_id, turno_id, compra_id, presentacion_id, monto, medio, nota, clave, por)
    values (l, case when p_tipo = 'turno' then p_id end, case when p_tipo = 'compra' then p_id end, case when p_tipo = 'artista' then p_id end, p_monto, p_medio, coalesce(p_nota, ''), p_clave, auth.uid()) returning id into r;
  return r;
end $$;
create function public.pagos_anotados(p_tipo text, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l uuid;
begin
  select case p_tipo when 'turno' then (select local_id from public.turnos where id = p_id) when 'compra' then (select local_id from public.compras where id = p_id) when 'artista' then (select local_id from public.presentaciones where id = p_id) end into l;
  perform privado.exigir_rol(l, 'admin', case p_tipo when 'turno' then 'personal' when 'compra' then 'proveedores' else 'artistas' end);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'monto', monto, 'medio', medio, 'nota', nota, 'creado', creado, 'por', privado.nombre_equipo(l, por)) order by creado), '[]') from public.egresos where p_id in (turno_id, compra_id, presentacion_id));
end $$;
create function public.quitar_pago(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.egresos;
begin
  select * into e from public.egresos where id = p_pago; perform privado.exigir_rol(e.local_id, 'admin', case when e.turno_id is not null then 'personal' when e.compra_id is not null then 'proveedores' else 'artistas' end);
  delete from public.egresos where id = e.id;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Vigilancia: lo que est\xE1 por vencer, falta o se debe. Cada persona ve solo lo de sus permisos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.vigilancia(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoy date := (now() at time zone 'America/Santiago')::date;
begin
  if not privado.tiene_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario') then raise exception 'Tu rol no permite hacer esto.'; end if;
  return (with a(area, nivel, que, detalle, ir, ref, dia) as (
    select case when d.persona_id is not null or d.tipo = 'liquidacion' then 'personal' when d.artista_id is not null then 'artistas' when d.proveedor_id is not null or d.tipo in ('boleta','factura') then 'proveedores' else 'papeles' end,
        case when d.vence < hoy then 1 else 2 end,
        case when d.tipo in ('liquidacion','boleta','factura') then case when d.vence < hoy then 'Pago atrasado: ' else 'Por pagar: ' end || d.nombre when d.vence < hoy then 'Venci\xF3: ' || d.nombre when d.estado <> 'listo' and d.tipo = 'contrato' then 'Contrato sin firmar: ' || d.nombre
          when d.estado = 'falta' then 'Falta: ' || d.nombre when d.estado = 'tramite' then 'En tr\xE1mite: ' || d.nombre else 'Por vencer: ' || d.nombre end,
        coalesce((select nombre from public.personas where id = d.persona_id), (select nombre from public.proveedores where id = d.proveedor_id), (select nombre from public.artistas where id = d.artista_id), nullif(d.emisor, ''), d.a_cargo), 'papeles', d.id, d.vence
      from public.papeles d where d.local_id = p_local and case when d.tipo in ('liquidacion','boleta','factura') then d.pagado is null and d.compra_id is null and (d.vence is null or d.vence <= hoy + d.avisar_dias) else d.estado <> 'listo' or d.vence <= hoy + d.avisar_dias end
    union all select 'personal', case when min(n.abre) < now() + interval '2 days' then 1 else 2 end, case count(*) when 1 then 'Falta 1 persona: ' else 'Faltan ' || count(*) || ' personas: ' end || t.cargo, n.nombre, 'personal', n.id, (min(n.abre) at time zone 'America/Santiago')::date
      from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado in ('abierto','no_puede') and n.cerrada_en is null and n.cierra > now() group by n.id, t.cargo
    union all select 'personal', 2, 'Sin confirmar: ' || string_agg(p.nombre, ', ' order by p.nombre), n.nombre, 'personal', n.id, (min(n.abre) at time zone 'America/Santiago')::date
      from public.turnos t join public.noches n on n.id = t.noche_id join public.personas p on p.id = t.persona_id where t.local_id = p_local and t.estado = 'avisado' and n.cerrada_en is null and n.abre between now() and now() + interval '3 days' group by n.id
    union all select 'personal', 2, 'Sin contrato guardado: ' || string_agg(distinct p.nombre, ', '), 'Tienen turnos por venir. Confirma con tu contador qu\xE9 corresponde', 'personal', null, null
      from public.personas p where p.local_id = p_local and p.trato <> 'empresa' and exists (select 1 from public.turnos t join public.noches n on n.id = t.noche_id where t.persona_id = p.id and n.cerrada_en is null and n.cierra > now()) and not exists (select 1 from public.papeles d where d.persona_id = p.id and d.tipo = 'contrato') having count(*) > 0
    union all select 'personal', 2, 'Turnos por pagar: ' || count(distinct x.persona_id) || ' personas', '$' || replace(to_char(sum(x.falta), 'FM999,999,999,999'), ',', '.'), 'personal', null, null
      from (select t.persona_id, t.valor - coalesce((select sum(monto) from public.egresos where turno_id = t.id), 0) as falta from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado = 'llego' and (n.cerrada_en is not null or n.cierra < now())) x where x.falta > 0 having count(*) > 0
    union all select 'proveedores', 1, 'No ha llegado el pedido a ' || p.nombre, 'Preg\xFAntale cu\xE1ndo llega', 'proveedores', c.id, c.para from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'enviada' and c.para < hoy
    union all select 'proveedores', 2, 'Pedido sin enviar a ' || p.nombre, 'Qued\xF3 escrito y falta mandarlo', 'proveedores', c.id, c.para from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'borrador' and (c.para <= hoy + 4 or c.creado < now() - interval '3 days')
    union all select 'proveedores', case when x.vence < hoy then 1 else 2 end, case when x.vence < hoy then 'Pago atrasado a ' else 'Por pagar a ' end || x.nombre, '$' || replace(to_char(x.falta, 'FM999,999,999,999'), ',', '.'), 'proveedores', x.id, x.vence
      from (select c.id, c.vence, p.nombre, c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0) as falta from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'recibida') x where x.falta > 0 and x.vence <= hoy + 7
    union all select 'inventario', 2, case count(*) when 1 then '1 insumo bajo el m\xEDnimo' else count(*) || ' insumos bajo el m\xEDnimo' end, string_agg(i.nombre, ', ' order by i.nombre), 'inventario', null, null from public.insumos i where i.local_id = p_local and i.stock < i.minimo having count(*) > 0
    union all select 'artistas', case when n.abre < now() + interval '4 days' then 1 else 2 end, case when s.estado = 'conversando' then 'Sin confirmar: ' else 'Falta contrato: ' end || a.nombre, n.nombre, 'artistas', s.id, (n.abre at time zone 'America/Santiago')::date
      from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and n.cerrada_en is null and n.abre between now() and now() + interval '21 days'
        and (s.estado = 'conversando' or s.estado = 'confirmado' and not exists (select 1 from public.papeles d where d.artista_id = a.id and d.tipo = 'contrato' and d.estado = 'listo' and (d.noche_id is null or d.noche_id = n.id)))
    union all select 'artistas', 2, 'Saldo por pagar: ' || x.nombre, '$' || replace(to_char(x.falta, 'FM999,999,999,999'), ',', '.'), 'artistas', x.id, x.dia
      from (select s.id, a.nombre, (n.abre at time zone 'America/Santiago')::date as dia, s.monto - coalesce((select sum(monto) from public.egresos where presentacion_id = s.id), 0) as falta from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and n.cierra < now()) x where x.falta > 0
    union all select 'planificar', case when min(n.abre) < now() + interval '3 days' then 1 else 2 end, case count(*) when 1 then '1 tarea atrasada' else count(*) || ' tareas atrasadas' end, n.nombre, 'planificar', n.id, (min(n.abre) at time zone 'America/Santiago')::date
      from public.plan_tarjetas t join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado < 2 and t.para < hoy and n.cerrada_en is null and n.cierra > now() group by n.id)
  select coalesce(jsonb_agg(to_jsonb(a) order by a.nivel, a.dia nulls last, a.que), '[]') from a where privado.tiene_rol(p_local, 'admin', a.area));
end $$;

-- Lo ya comprometido para un evento, con nombre y apellido: turnos, pedidos y artistas.
create function privado.comprometido(p_noche uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('personal', (select coalesce(sum(valor), 0) from public.turnos where noche_id = p_noche and estado not in ('no_puede','falto')), 'proveedores', (select coalesce(sum(total), 0) from public.compras where noche_id = p_noche and estado <> 'anulada'),
    'artistas', (select coalesce(sum(monto), 0) from public.presentaciones where noche_id = p_noche and estado <> 'cancelado'), 'pagado', (select coalesce(sum(e.monto), 0) from public.egresos e left join public.turnos t on t.id = e.turno_id left join public.compras c on c.id = e.compra_id left join public.presentaciones s on s.id = e.presentacion_id where p_noche in (t.noche_id, c.noche_id, s.noche_id)));
$$;
do $$ declare d text; f regprocedure; de text; a text; begin
  for f, de, a in values
    ('public.plan_noche(uuid)'::regprocedure, '''gasto_habitual'', hist,', '''comprometido'', case when privado.tiene_rol(n.local_id, ''admin'') then privado.comprometido(n.id) end, ''gasto_habitual'', hist,'),
    ('public.plan_noche(uuid)'::regprocedure, 'where p.local_id = n.local_id and (p.estado', 'where p.local_id = n.local_id and p.tipo = ''permiso'' and (p.estado'),
    ('public.avisos_plan(uuid)'::regprocedure, 'where local_id = p_local and (estado', 'where local_id = p_local and tipo = ''permiso'' and (estado'),
    ('public.mis_locales()'::regprocedure, '(select count(*) from public.papeles x where x.local_id = l.id and (x.estado <> ''listo'' or x.vence <= (now() at time zone ''America/Santiago'')::date + x.avisar_dias))', 'jsonb_array_length(public.vigilancia(l.id))')
  loop
    d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %: %', f, de; end if; execute replace(d, de, a);
  end loop; end $$;

revoke execute on function privado.ordenar_turno(), privado.choque_turno(public.turnos), privado.comprometido(uuid), privado.ve_documento(uuid, text, uuid, uuid, uuid), privado.sube_documentos(text) from public, anon, authenticated;
grant execute on function privado.ve_documento(uuid, text, uuid, uuid, uuid), privado.sube_documentos(text) to authenticated;
do $$ declare f regprocedure; begin
  foreach f in array array['public.pedir_turnos(uuid,text,int,text,text,int,uuid[])','public.turnos_noche(uuid)','public.personal(uuid)','public.mis_turnos()','public.responder_turno(uuid,boolean)','public.guardar_compra(uuid,jsonb)','public.marcar_compra(uuid,text)','public.recibir_compra(uuid,jsonb,int,date)','public.deshacer_recepcion(uuid)','public.compras_local(uuid)','public.artistas_local(uuid)','public.anotar_pago(text,uuid,int,text,uuid,text)','public.pagos_anotados(text,uuid)','public.quitar_pago(uuid)','public.vigilancia(uuid)','public.cartel_noche(uuid)']::regprocedure[] loop
    execute format('revoke execute on function %1$s from public, anon; grant execute on function %1$s to authenticated', f);
  end loop; end $$;

-- 22. El asistente sirve para toda la administraci\xF3n, los informes se guardan con sus cifras y cada empresa puede usar su propia cuenta de inteligencia artificial.
-- La regla sigue igual: la IA lee lo que puede ver quien pregunta y propone. Una persona aplica, con sus propios permisos.

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Informes \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.informes (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales on delete cascade,
  titulo text not null check (length(trim(titulo)) between 1 and 120),
  para text not null default '' check (length(para) <= 60),
  desde date not null, hasta date not null check (hasta >= desde),
  bloques text[] not null,
  texto text not null default '' check (length(texto) <= 8000),
  datos jsonb not null, -- las cifras de ese d\xEDa. No las escribe nadie: las calcula guardar_informe
  por uuid references auth.users on delete set null, creado timestamptz not null default now()
);
create index on public.informes (local_id, creado desc);
alter table public.informes enable row level security;
revoke all on public.informes from anon, authenticated; grant all on public.informes to service_role; grant select, delete on public.informes to authenticated;
create policy equipo on public.informes for all to authenticated using (privado.tiene_rol(local_id, 'admin') or por = auth.uid() and privado.tiene_rol(local_id, 'numeros'));

create function privado.ventas_entre(p_local uuid, p_desde date, p_hasta date) returns table (id uuid, nombre text, abre timestamptz, personas int, entradas int, mesas int, barra int)
language sql stable security definer set search_path = '' as $$
  select n.id, n.nombre, n.abre, (m.d->>'ingresados')::int,
    (select coalesce(sum(g.monto), 0)::int from public.pagos g left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id where n.id in (e.noche_id, ve.noche_id) and g.estado = 'pagado'),
    (select coalesce(sum(g.monto), 0)::int from public.pagos g join public.reservas r on r.id = g.reserva_id where r.noche_id = n.id and g.estado = 'pagado'),
    (m.d->>'barra_total')::int
  from public.noches n cross join lateral (select privado.metricas(n) as d) m
  where n.local_id = p_local and n.abre <= now() and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta
$$;

/* Todo lo que puede llevar un informe entre dos fechas. Cada parte sale solo si quien pregunta puede verla. */
create function privado.informe(p_local uuid, p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb := '{}'; largo int := p_hasta - p_desde + 1; hoy date := (now() at time zone 'America/Santiago')::date;
begin
  if p_hasta < p_desde or largo > 400 then raise exception 'Elige un periodo de hasta un a\xF1o.'; end if;
  if privado.tiene_rol(p_local, 'admin', 'numeros') then
    r := r || jsonb_build_object(
      'noches', (select coalesce(jsonb_agg(jsonb_build_object('nombre', v.nombre, 'abre', v.abre, 'personas', v.personas, 'entradas', v.entradas, 'mesas', v.mesas, 'barra', v.barra, 'total', v.entradas + v.mesas + v.barra) order by v.abre), '[]') from privado.ventas_entre(p_local, p_desde, p_hasta) v),
      'antes', (select jsonb_build_object('noches', count(*), 'personas', coalesce(sum(personas), 0), 'total', coalesce(sum(entradas + mesas + barra), 0)) from privado.ventas_entre(p_local, p_desde - largo, p_desde - 1)),
      'medios', (select coalesce(jsonb_agg(jsonb_build_object('medio', x.medio, 'monto', x.monto) order by x.monto desc), '[]') from (
        select coalesce(g.proveedor, 'sin dato') as medio, sum(g.monto)::int as monto from public.pagos g left join public.pedidos p on p.id = g.pedido_id left join public.entradas e on e.id = g.entrada_id left join public.reservas v on v.id = g.reserva_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id
          join public.noches n on n.id = coalesce(p.noche_id, e.noche_id, v.noche_id, ve.noche_id) where n.local_id = p_local and g.estado = 'pagado' and g.monto > 0 and n.abre <= now() and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta group by 1) x),
      'productos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.venta desc), '[]') from (select i.nombre, sum(i.cantidad)::int as unidades, sum(i.cantidad * i.precio)::int as venta from public.pedido_items i join public.pedidos p on p.id = i.pedido_id join public.noches n on n.id = p.noche_id
          where n.local_id = p_local and p.estado = 'entregado' and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta group by i.nombre order by 3 desc limit 10) x),
      'proximos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', n.nombre, 'abre', n.abre, 'publicada', n.publicada, 'entradas', (select count(*) from public.entradas e where e.noche_id = n.id and e.estado in ('vigente','usada')) + (select count(*) from public.boletos b where b.noche_id = n.id and not b.anulado and b.entrada_id is null), 'vendido', (select coalesce(sum(g.monto), 0) from public.pagos g left join public.entradas e on e.id = g.entrada_id left join public.ventas_entrada ve on ve.id = g.venta_entrada_id where n.id in (e.noche_id, ve.noche_id) and g.estado = 'pagado')) order by n.abre), '[]')
          from (select * from public.noches where local_id = p_local and abre > now() order by abre limit 6) n));
  end if;
  -- Lo que cost\xF3 el periodo. Un turno se cuenta por lo acordado; la boleta o la liquidaci\xF3n de esa persona no se suma otra vez.
  if privado.tiene_rol(p_local, 'admin', 'personal') then
    r := r || jsonb_build_object('personal', (select jsonb_build_object('turnos', count(*) filter (where t.estado = 'llego'), 'faltas', count(*) filter (where t.estado = 'falto'), 'costo', coalesce(sum(t.valor) filter (where t.estado = 'llego'), 0), 'pagado', coalesce(sum((select sum(monto) from public.egresos where turno_id = t.id)), 0),
        'puestos', (select coalesce(jsonb_agg(jsonb_build_object('puesto', y.cargo, 'turnos', y.n, 'faltas', y.f, 'costo', y.c) order by y.c desc), '[]') from (select t2.cargo, count(*) filter (where t2.estado = 'llego') as n, count(*) filter (where t2.estado = 'falto') as f, coalesce(sum(t2.valor) filter (where t2.estado = 'llego'), 0) as c
          from public.turnos t2 join public.noches n2 on n2.id = t2.noche_id where t2.local_id = p_local and t2.estado in ('llego','falto') and (n2.abre at time zone 'America/Santiago')::date between p_desde and p_hasta group by 1) y))
      from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and (n.abre at time zone 'America/Santiago')::date between p_desde and p_hasta));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'proveedores') then
    r := r || jsonb_build_object('proveedores', (select jsonb_build_object('compras', count(*), 'costo', coalesce(sum(c.total), 0), 'pagado', coalesce(sum((select sum(monto) from public.egresos where compra_id = c.id)), 0),
        'quienes', (select coalesce(jsonb_agg(jsonb_build_object('nombre', y.nombre, 'compras', y.n, 'costo', y.c) order by y.c desc), '[]') from (select p.nombre, count(*) as n, sum(c2.total) as c from public.compras c2 join public.proveedores p on p.id = c2.proveedor_id where c2.local_id = p_local and c2.estado = 'recibida' and (c2.recibida_en at time zone 'America/Santiago')::date between p_desde and p_hasta group by 1) y),
        'otros', (select coalesce(sum(d.monto), 0) from public.papeles d where d.local_id = p_local and d.tipo in ('boleta','factura') and d.compra_id is null and d.persona_id is null and d.artista_id is null and (coalesce(d.pagado, d.vence, (d.creado at time zone 'America/Santiago')::date)) between p_desde and p_hasta))
      from public.compras c where c.local_id = p_local and c.estado = 'recibida' and (c.recibida_en at time zone 'America/Santiago')::date between p_desde and p_hasta));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'artistas') then
    r := r || jsonb_build_object('artistas', (select jsonb_build_object('presentaciones', count(*), 'costo', coalesce(sum(s.monto), 0), 'pagado', coalesce(sum((select sum(monto) from public.egresos where presentacion_id = s.id)), 0), 'quienes', coalesce(jsonb_agg(jsonb_build_object('nombre', a.nombre, 'evento', n.nombre, 'costo', s.monto) order by n.abre), '[]'))
      from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and (n.abre at time zone 'America/Santiago')::date between p_desde and least(p_hasta, hoy)));
  end if;
  -- Lo que se debe hoy, venga de donde venga.
  r := r || jsonb_build_object('por_pagar', (select coalesce(jsonb_agg(to_jsonb(x) - 'area' order by x.vence nulls last, x.monto desc), '[]') from (
      select 'personal' as area, p.nombre as quien, 'Turnos' as por, null::date as vence, sum(t.valor - coalesce((select sum(monto) from public.egresos where turno_id = t.id), 0))::int as monto from public.turnos t join public.personas p on p.id = t.persona_id join public.noches n on n.id = t.noche_id where t.local_id = p_local and t.estado = 'llego' and n.abre <= now() group by p.id
      union all select 'proveedores', p.nombre, 'Compra', c.vence, c.total - coalesce((select sum(monto) from public.egresos where compra_id = c.id), 0)::int from public.compras c join public.proveedores p on p.id = c.proveedor_id where c.local_id = p_local and c.estado = 'recibida'
      union all select 'artistas', a.nombre, 'Presentaci\xF3n', (n.abre at time zone 'America/Santiago')::date, s.monto - coalesce((select sum(monto) from public.egresos where presentacion_id = s.id), 0)::int from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and s.estado = 'confirmado' and n.abre <= now()
      union all select case when d.persona_id is not null or d.tipo = 'liquidacion' then 'personal' when d.artista_id is not null then 'artistas' else 'proveedores' end, coalesce((select nombre from public.personas where id = d.persona_id), (select nombre from public.proveedores where id = d.proveedor_id), (select nombre from public.artistas where id = d.artista_id), nullif(d.emisor, ''), d.nombre), d.nombre, d.vence, d.monto - d.retencion
        from public.papeles d where d.local_id = p_local and d.tipo in ('liquidacion','boleta','factura') and d.pagado is null and d.compra_id is null) x where x.monto > 0 and privado.tiene_rol(p_local, 'admin', x.area)));
  if privado.tiene_rol(p_local, 'admin', 'inventario') then
    r := r || jsonb_build_object('bajo_minimo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'queda', stock, 'minimo', minimo, 'unidad', unidad) order by nombre), '[]') from public.insumos where local_id = p_local and stock < minimo),
      'mermas', (select coalesce(jsonb_agg(jsonb_build_object('nombre', x.nombre, 'cantidad', x.c, 'unidad', x.unidad) order by x.nombre), '[]') from (select i.nombre, i.unidad, -sum(m.delta) as c from public.inventario_movimientos m join public.insumos i on i.id = m.insumo_id where i.local_id = p_local and m.motivo = 'merma' and (m.creado at time zone 'America/Santiago')::date between p_desde and p_hasta group by i.id) x));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'papeles') then
    r := r || jsonb_build_object('permisos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'estado', case when vence < hoy then 'vencido' when estado = 'listo' then 'al d\xEDa' when estado = 'tramite' then 'en tr\xE1mite' else 'falta' end, 'vence', vence) order by vence nulls last, nombre), '[]') from public.papeles where local_id = p_local and tipo = 'permiso'));
  end if;
  return r;
end $$;
create function public.informe_datos(p_local uuid, p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$ begin perform privado.exigir_rol(p_local, 'admin', 'numeros'); return privado.informe(p_local, p_desde, p_hasta); end $$;
create function public.guardar_informe(p_local uuid, p_datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; d date := (p_datos->>'desde')::date; h date := (p_datos->>'hasta')::date;
begin
  perform privado.exigir_rol(p_local, 'admin', 'numeros');
  insert into public.informes (local_id, titulo, para, desde, hasta, bloques, texto, datos, por) values (p_local, trim(p_datos->>'titulo'), coalesce(p_datos->>'para', ''), d, h, array(select jsonb_array_elements_text(p_datos->'bloques')), coalesce(p_datos->>'texto', ''), privado.informe(p_local, d, h), auth.uid()) returning id into v;
  return v;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Lo que lee el asistente \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
-- Sin correos, tel\xE9fonos, notas internas ni archivos del personal. Nada de los clientes.
create function privado.ia_datos(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; hoy date := (now() at time zone 'America/Santiago')::date;
begin
  select jsonb_build_object('local', l.nombre, 'tipo', l.tipo, 'eventos', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nombre', n.nombre, 'abre', n.abre, 'cierra', n.cierra, 'publicada', n.publicada, 'cerrada', n.cerrada_en is not null or n.cierra < now(), 'con_plan', exists (select 1 from public.planes where noche_id = n.id)) order by n.abre), '[]')
      from (select * from public.noches where local_id = p_local and abre > now() - interval '30 days' order by abre desc limit 25) n)) into r from public.locales l where l.id = p_local;
  if privado.tiene_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario') then r := r || jsonb_build_object('por_revisar', public.vigilancia(p_local)); end if;
  if privado.tiene_rol(p_local, 'admin', 'numeros') then r := r || jsonb_build_object('ultimos_30_dias', privado.informe(p_local, hoy - 29, hoy)); end if;
  if privado.tiene_rol(p_local, 'admin', 'personal') then
    r := r || jsonb_build_object('personas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'cargo', cargo, 'trato', trato, 'valor', valor) order by nombre), '[]') from (select * from public.personas where local_id = p_local and activo order by nombre limit 150) p),
      'turnos', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'evento', n.id, 'cargo', t.cargo, 'persona', (select nombre from public.personas where id = t.persona_id), 'entra', t.entra, 'sale', t.sale, 'valor', t.valor, 'estado', t.estado, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where turno_id = t.id)) order by n.abre, t.cargo), '[]')
        from public.turnos t join public.noches n on n.id = t.noche_id where t.local_id = p_local and (n.cierra > now() or n.abre > now() - interval '30 days' and t.estado = 'llego' and t.valor > (select coalesce(sum(monto), 0) from public.egresos where turno_id = t.id))));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'proveedores') then
    r := r || jsonb_build_object('proveedores', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'rubro', rubro, 'dias_pago', dias_pago) order by nombre), '[]') from (select * from public.proveedores where local_id = p_local and activo order by nombre limit 100) p),
      'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'proveedor', p.nombre, 'estado', c.estado, 'para', c.para, 'evento', c.noche_id, 'total', c.total, 'vence', c.vence, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where compra_id = c.id), 'items', (select jsonb_agg(jsonb_build_object('id', i.id, 'insumo', i.insumo_id, 'nombre', i.nombre, 'cantidad', i.cantidad, 'medida', i.medida) order by i.orden) from public.compra_items i where i.compra_id = c.id)) order by c.creado desc), '[]')
        from (select * from public.compras where local_id = p_local and (estado in ('borrador','enviada') or estado = 'recibida' and recibida_en > now() - interval '60 days') order by creado desc limit 40) c join public.proveedores p on p.id = c.proveedor_id));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'inventario', 'proveedores') then
    r := r || jsonb_build_object('insumos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'queda', stock, 'unidad', unidad, 'minimo', minimo) order by nombre), '[]') from (select * from public.insumos where local_id = p_local order by nombre limit 200) i));
  end if;
  if privado.tiene_rol(p_local, 'admin', 'artistas') then
    r := r || jsonb_build_object('artistas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'genero', genero, 'valor', valor, 'pide', pide) order by nombre), '[]') from (select * from public.artistas where local_id = p_local and activo order by nombre limit 100) a),
      'presentaciones', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'evento', s.noche_id, 'artista', a.nombre, 'llega', s.llega, 'hora', s.hora, 'termina', s.termina, 'monto', s.monto, 'estado', s.estado, 'pagado', (select coalesce(sum(monto), 0) from public.egresos where presentacion_id = s.id)) order by n.abre, s.hora), '[]') from public.presentaciones s join public.artistas a on a.id = s.artista_id join public.noches n on n.id = s.noche_id where s.local_id = p_local and n.abre > now() - interval '30 days'));
  end if;
  return r || jsonb_build_object('documentos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', d.nombre, 'tipo', d.tipo, 'de', coalesce((select nombre from public.personas where id = d.persona_id), (select nombre from public.proveedores where id = d.proveedor_id), (select nombre from public.artistas where id = d.artista_id), nullif(d.emisor, '')), 'estado', d.estado, 'vence', d.vence, 'monto', d.monto, 'retencion', d.retencion, 'folio', d.folio, 'pagado', d.pagado, 'con_archivo', d.archivo is not null) order by d.vence nulls last), '[]')
    from (select * from public.papeles where local_id = p_local and privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id) and (pagado is null or pagado > hoy - 60) order by vence nulls last limit 150) d),
    'puede', jsonb_build_object('personal', privado.tiene_rol(p_local, 'admin', 'personal'), 'proveedores', privado.tiene_rol(p_local, 'admin', 'proveedores'), 'inventario', privado.tiene_rol(p_local, 'admin', 'inventario'), 'artistas', privado.tiene_rol(p_local, 'admin', 'artistas'), 'papeles', privado.tiene_rol(p_local, 'admin', 'papeles'), 'numeros', privado.tiene_rol(p_local, 'admin', 'numeros')));
end $$;

-- La llave de la empresa, cifrada. La lee solo el servidor, y nadie la vuelve a ver completa.
create table public.ia_llaves (grupo uuid primary key, cifrada text not null, pista text not null, por uuid references auth.users on delete set null, creada timestamptz not null default now());
alter table public.ia_llaves enable row level security; revoke all on public.ia_llaves from anon, authenticated; grant all on public.ia_llaves to service_role;

create function privado.ia_cupo(p_local uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('grupo', g.grupo, 'usadas', (select count(*) from public.ia_usos where local_id in (select id from public.locales where grupo = g.grupo) and creado >= date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago'),
    'tope', (select max(ia_tope) from public.locales where grupo = g.grupo), 'propia', exists (select 1 from public.ia_llaves where grupo = g.grupo)) from public.locales g where g.id = p_local
$$;
drop function public.ia_abrir(uuid);
create function public.ia_abrir(p_local uuid, p_noche uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb; uso uuid; plan jsonb;
begin
  perform privado.exigir_rol(p_local, 'admin', 'asistente');
  perform 1 from public.locales where grupo = (select grupo from public.locales where id = p_local) order by id for update; -- en fila: dos preguntas a la vez no pasan el tope
  c := privado.ia_cupo(p_local);
  if not (c->>'propia')::boolean and (c->>'usadas')::int >= (c->>'tope')::int then raise exception 'Ya se usaron las % preguntas de este mes. Se renuevan el d\xEDa 1.', c->>'tope'; end if;
  if p_noche is not null and privado.tiene_rol(p_local, 'admin', 'planificar') and exists (select 1 from public.planes p join public.noches n on n.id = p.noche_id where p.noche_id = p_noche and n.local_id = p_local) then
    plan := public.plan_noche(p_noche) || jsonb_build_object('equipo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', e.nombre, 'cargo', e.rol) order by e.nombre), '[]') from public.equipo e where e.local_id = p_local and e.activo and e.rol <> 'totem'));
  end if;
  insert into public.ia_usos (local_id, user_id) values (p_local, auth.uid()) returning id into uso;
  return c || jsonb_build_object('uso', uso, 'usadas', (c->>'usadas')::int + 1, 'datos', privado.ia_datos(p_local) || jsonb_build_object('plan', plan));
end $$;
create function public.ia_estado(p_local uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$ begin perform privado.exigir_rol(p_local, 'admin'); return (privado.ia_cupo(p_local) - 'grupo') || jsonb_build_object('pista', (select pista from public.ia_llaves where grupo = (select grupo from public.locales where id = p_local))); end $$;

revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.ventas_entre(uuid, date, date), privado.informe(uuid, date, date), privado.ia_datos(uuid), privado.ia_cupo(uuid) from authenticated;
do $$ declare f regprocedure; begin
  foreach f in array array['public.informe_datos(uuid,date,date)','public.guardar_informe(uuid,jsonb)','public.ia_abrir(uuid,uuid)','public.ia_estado(uuid)']::regprocedure[] loop execute format('revoke execute on function %1$s from public, anon; grant execute on function %1$s to authenticated', f); end loop;
end $$;

-- Base para cualquier pa\xEDs: cada lugar tiene su moneda, su hora, su idioma de formatos y sus edades.
-- Los territorios (pa\xEDs, regi\xF3n, comuna, Land, municipio) parten vac\xEDos: se cargan cuando se elige uno, no antes.

create table public.territorios (
  id uuid primary key default gen_random_uuid(),
  padre uuid references public.territorios on delete cascade,
  pais char(2) not null check (pais ~ '^[A-Z]{2}$'),
  tipo text not null default 'Pa\xEDs' check (length(trim(tipo)) between 1 and 40), -- como le digan en cada pa\xEDs
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  moneda char(3) check (moneda ~ '^[A-Z]{3}$'), decimales smallint check (decimales between 0 and 3), idioma text check (idioma ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'), zona text check (length(zona) <= 60), -- vac\xEDo: el de arriba
  edad_entrada smallint check (edad_entrada between 0 and 30), edad_alcohol smallint check (edad_alcohol between 0 and 30),
  palabras jsonb not null default '{}' check (jsonb_typeof(palabras) = 'object'), -- c\xF3mo se llaman ah\xED el documento, la boleta de honorarios, la retenci\xF3n
  cargado_en timestamptz, creado timestamptz not null default now(),
  check ((padre is null) = (tipo = 'Pa\xEDs')), check (padre is not null or (moneda is not null and decimales is not null and idioma is not null and zona is not null))
);
create unique index on public.territorios (pais) where padre is null;
create unique index on public.territorios (padre, lower(nombre)) where padre is not null;

/** De un territorio hacia arriba, hasta el pa\xEDs. El m\xE1s cercano primero. */
create function privado.linaje(p_territorio uuid) returns table (id uuid, nivel int) language sql stable security definer set search_path = '' as $$
  with recursive t as (select x.id, x.padre, 0 as nivel from public.territorios x where x.id = p_territorio union all select x.id, x.padre, t.nivel + 1 from public.territorios x join t on x.id = t.padre where t.nivel < 8)
  select id, nivel from t $$;
create function privado.territorio_ok() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.padre is not null then
    select pais into new.pais from public.territorios where id = new.padre;
    if new.id in (select id from privado.linaje(new.padre)) then raise exception 'Un lugar no puede quedar dentro de s\xED mismo.'; end if;
  end if;
  if new.zona is not null and not exists (select 1 from pg_catalog.pg_timezone_names where name = new.zona) then raise exception 'Esa zona horaria no existe: %.', new.zona; end if;
  return new;
end $$;
create trigger territorio_ok before insert or update on public.territorios for each row execute function privado.territorio_ok();

alter table public.locales
  add territorio_id uuid references public.territorios on delete restrict,
  add pais char(2) not null default 'CL' check (pais ~ '^[A-Z]{2}$'), add moneda char(3) not null default 'CLP' check (moneda ~ '^[A-Z]{3}$'), add decimales smallint not null default 0 check (decimales between 0 and 3),
  add idioma text not null default 'es-CL' check (idioma ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'), add edad_entrada smallint not null default 18 check (edad_entrada between 0 and 30), add edad_alcohol smallint not null default 18 check (edad_alcohol between 0 and 30),
  add palabras jsonb not null default '{}' check (jsonb_typeof(palabras) = 'object');
grant update (edad_entrada) on public.locales to authenticated; -- el local puede pedir m\xE1s edad; moneda, hora y pa\xEDs los pone la central
create index on public.locales (territorio_id);

/** Lo que un tel\xE9fono necesita para mostrar precios y horas de un lugar. */
create function privado.formato(l public.locales) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('moneda', l.moneda, 'dec', l.decimales, 'idioma', l.idioma, 'zona', l.zona_horaria, 'edad', l.edad_entrada, 'alcohol', l.edad_alcohol, 'palabras', l.palabras) $$;
create function privado.zona(p_local uuid) returns text language sql stable security definer set search_path = '' as $$ select coalesce((select zona_horaria from public.locales where id = p_local), 'UTC') $$;
create function privado.plata(p_local uuid, n numeric) returns text language sql stable security definer set search_path = '' as $$
  select case when l.moneda in ('CLP','ARS','COP','MXN','UYU','USD','AUD','CAD','NZD') then '$' || x.t else x.t || ' ' || l.moneda end from public.locales l
  cross join lateral (select translate(to_char(n / 10 ^ l.decimales, 'FM999,999,999,990' || case when l.decimales > 0 and n % (10 ^ l.decimales)::numeric <> 0 then '.' || repeat('0', l.decimales) else '' end), ',.', '.,') as t) x where l.id = p_local $$;

/** Deja un lugar en un territorio: toma de ah\xED, o de m\xE1s arriba, la moneda, la hora, el idioma y las edades. */
create function privado.ubicar(p_local uuid, p_territorio uuid) returns void language plpgsql security definer set search_path = '' as $$
declare l public.locales; t record; mudanza boolean;
begin
  select * into l from public.locales where id = p_local for update;
  select max(x.pais) as pais, (array_agg(x.moneda order by a.nivel) filter (where x.moneda is not null))[1] as moneda, (array_agg(x.decimales order by a.nivel) filter (where x.moneda is not null))[1] as decimales,
      (array_agg(x.idioma order by a.nivel) filter (where x.idioma is not null))[1] as idioma, (array_agg(x.zona order by a.nivel) filter (where x.zona is not null))[1] as zona,
      (array_agg(x.edad_entrada order by a.nivel) filter (where x.edad_entrada is not null))[1] as entrada, (array_agg(x.edad_alcohol order by a.nivel) filter (where x.edad_alcohol is not null))[1] as alcohol
    into t from privado.linaje(p_territorio) a join public.territorios x on x.id = a.id;
  if t.pais is null then raise exception 'Ese territorio no existe.'; end if;
  if (t.moneda, t.decimales) is distinct from (l.moneda, l.decimales) and (exists (select 1 from public.pagos where local_id = l.id) or exists (select 1 from public.egresos where local_id = l.id)) then
    raise exception '% ya tiene movimientos en %. Para usar otra moneda, crea un lugar nuevo.', l.nombre, l.moneda;
  end if;
  mudanza := l.territorio_id is distinct from p_territorio;
  update public.locales set territorio_id = p_territorio, pais = t.pais, moneda = t.moneda, decimales = coalesce(t.decimales, 0), idioma = t.idioma, zona_horaria = t.zona, edad_alcohol = coalesce(t.alcohol, 18),
    edad_entrada = case when mudanza then coalesce(t.entrada, 18) else greatest(edad_entrada, coalesce(t.entrada, 0)) end,
    palabras = (select coalesce(jsonb_object_agg(k, v), '{}') from (select distinct on (e.key) e.key as k, e.value as v from privado.linaje(p_territorio) a join public.territorios x on x.id = a.id, jsonb_each(x.palabras) e order by e.key, a.nivel) z) where id = l.id;
end $$;

-- La hora deja de ser la de Chile para todos: es la del lugar.
do $$
declare x record; f text; d text; antes text;
begin
  for x in select * from (values
    ('public.barra_entregar(text)', 'p.local_id'), ('public.puerta_boleto(uuid,text)', 'p_local'), ('public.plan_noche(uuid)', 'n.local_id'), ('public.avisos_plan(uuid)', 'p_local'), ('public.mis_locales()', 'l.id'), ('public.recibir_compra(uuid,jsonb,integer,date)', 'c.local_id'),
    ('public.vigilancia(uuid)', 'p_local'), ('privado.puerta_escanear_base(text)', 'n.local_id'), ('privado.ventas_entre(uuid,date,date)', 'p_local'), ('privado.informe(uuid,date,date)', 'p_local'), ('privado.ia_datos(uuid)', 'p_local'), ('privado.ia_cupo(uuid)', 'p_local')) v(fn, l)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); antes := d;
    d := replace(d, '''America/Santiago''', 'privado.zona(' || x.l || ')');
    d := replace(d, 'l.zona_horaria)::date - interval ''18 years''', 'l.zona_horaria)::date - make_interval(years => l.edad_entrada)');
    d := regexp_replace(d, '''\\$'' \\|\\| replace\\(to_char\\(((?:sum\\()?x\\.falta\\)?), ''FM999,999,999,999''\\), '','', ''\\.''\\)', 'privado.plata(p_local, \\1)', 'g');
    if d = antes or d ~ 'America/Santiago|FM999|18 years' then raise exception 'No se pudo ajustar %', x.fn; end if;
    execute d;
  end loop;
  for x in select * from (values
    ('public.mis_locales()', '''archivado'', l.archivado,', '''archivado'', l.archivado, ''formato'', privado.formato(l),'),
    ('public.noches_disponibles()', '''direccion'', l.direccion,', '''direccion'', l.direccion, ''formato'', privado.formato(l),'),
    ('public.mi_noche()', '''instagram'', l.instagram,', '''instagram'', l.instagram, ''formato'', case when l.id is not null then privado.formato(l) end,'),
    ('public.mis_mesas()', '''mesa'', m.nombre,', '''mesa'', m.nombre, ''formato'', privado.formato(l),'),
    ('privado.ver_codigo_base(text)', '''codigo'', c.codigo,', '''codigo'', c.codigo, ''formato'', privado.formato(l),'),
    ('public.local_por_codigo(text)', '''direccion'', l.direccion,', '''direccion'', l.direccion, ''formato'', privado.formato(l),'),
    ('privado.ia_datos(uuid)', '''tipo'', l.tipo,', '''tipo'', l.tipo, ''pais'', l.pais, ''moneda'', l.moneda, ''decimales'', l.decimales, ''zona'', l.zona_horaria, ''edad_entrada'', l.edad_entrada, ''palabras'', l.palabras,'),
    ('public.crear_local(uuid,jsonb,text[])', 'pago, grupo, ia_tope)
    values', 'pago, grupo, ia_tope, territorio_id, pais, moneda, decimales, idioma, edad_entrada, edad_alcohol, palabras)
    values'),
    ('public.crear_local(uuid,jsonb,text[])', 'b.grupo, b.ia_tope) returning', 'b.grupo, b.ia_tope, b.territorio_id, b.pais, b.moneda, b.decimales, b.idioma, b.edad_entrada, b.edad_alcohol, b.palabras) returning'),
    ('public.crear_local(uuid,jsonb,text[])', '  return nuevo;', '  if (p_datos->>''territorio_id'')::uuid is distinct from b.territorio_id and p_datos->>''territorio_id'' is not null then
    perform privado.ubicar(nuevo, (p_datos->>''territorio_id'')::uuid);
    if (select moneda from public.locales where id = nuevo) <> b.moneda then update public.productos set pausado = true where local_id = nuevo; end if; -- otros precios: se revisan antes de vender
  end if;
  return nuevo;')) v(fn, a, b)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); if position(x.a in d) = 0 then raise exception 'No se pudo ajustar %: %', x.fn, x.a; end if;
    execute replace(d, x.a, x.b);
  end loop;
end $$;
-- Sin saber en qu\xE9 pa\xEDs est\xE1 el tel\xE9fono, se cuenta con la fecha del \xFAltimo lugar del mundo donde a\xFAn no cambia el d\xEDa.
create or replace function privado.edad(p date) returns int language sql stable set search_path = '' as $$ select extract(year from age((now() at time zone 'UTC' - interval '12 hours')::date, p))::int $$;

/** Los territorios ya cargados, para elegir d\xF3nde queda un lugar nuevo. */
create function public.territorios_cargados() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.equipo where user_id = privado.yo() and activo and rol = 'admin') then raise exception 'Solo administraci\xF3n puede ver esto.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'padre', padre, 'pais', pais, 'tipo', tipo, 'nombre', nombre) order by padre nulls first, nombre), '[]') from public.territorios);
end $$;

alter table public.territorios enable row level security; revoke all on public.territorios from anon, authenticated; grant all on public.territorios to service_role;
revoke execute on all functions in schema privado from public, anon;
revoke execute on function privado.linaje(uuid), privado.territorio_ok(), privado.formato(public.locales), privado.zona(uuid), privado.plata(uuid, numeric), privado.ubicar(uuid, uuid) from authenticated;
revoke execute on function public.territorios_cargados() from public, anon; grant execute on function public.territorios_cargados() to authenticated;

-- Permisos y leyes de cada lugar. Las reglas cuelgan de un territorio (pa\xEDs, regi\xF3n, municipio) y se cargan cuando se elige, no antes.
-- Desvelo calcula a qu\xE9 evento, persona o artista toca cada una y hasta cu\xE1ndo hay plazo. Avisa, no bloquea.

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Quien administra la plataforma \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.central_equipo ( -- la primera persona se agrega por SQL, nunca desde una pantalla
  user_id uuid primary key references auth.users on delete cascade, nombre text not null check (length(trim(nombre)) between 1 and 80), creado timestamptz not null default now()
);
create function privado.es_central() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.central_equipo where user_id = auth.uid()) $$;
create function privado.exigir_central() returns void language plpgsql stable security definer set search_path = '' as $$ begin if not privado.es_central() then raise exception 'Esto es solo para la central de Desvelo.' using errcode = '42501'; end if; end $$;
create table public.central_registro (id bigint generated always as identity primary key, creado timestamptz not null default now(), quien uuid, que text not null check (length(que) <= 300), cliente uuid, territorio uuid);
create function privado.anotar_central(p_que text, p_cliente uuid default null, p_territorio uuid default null) returns void language sql security definer set search_path = '' as $$ insert into public.central_registro (quien, que, cliente, territorio) values (auth.uid(), left(p_que, 300), p_cliente, p_territorio) $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Reglas, tasas y feriados \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create table public.reglas (
  id uuid primary key default gen_random_uuid(), territorio_id uuid not null references public.territorios on delete cascade,
  clave text not null check (clave ~ '^[a-z0-9_]{2,60}$'), -- para reconocer la misma regla cuando se vuelve a cargar
  area text not null check (area in ('permisos','publico','personal','proveedores','artistas','impuestos')),
  titulo text not null check (length(trim(titulo)) between 3 and 120), detalle text not null default '' check (length(detalle) <= 1500), autoridad text not null default '' check (length(autoridad) <= 160),
  aplica text not null check (aplica in ('local','evento','persona','artista','mes','ano')),
  condiciones jsonb not null default '{}' check (jsonb_typeof(condiciones) = 'object'),
  dias int check (dias between 0 and 730), unidad text not null default 'corridos' check (unidad in ('corridos','habiles')), cuando text not null default 'antes' check (cuando in ('antes','despues')),
  multa text not null default '' check (length(multa) <= 300), enlace text not null default '' check (enlace = '' or enlace ~ '^https://[^\\s]+$' and length(enlace) <= 500),
  desde date, hasta date, estado text not null default 'borrador' check (estado in ('borrador','activa','retirada')), origen text not null default 'a mano' check (origen in ('a mano','archivo','ia')),
  revisada_en timestamptz, revisada_por uuid, creado timestamptz not null default now()
);
create unique index on public.reglas (territorio_id, clave, estado) where estado <> 'retirada';
create table public.tasas (
  id uuid primary key default gen_random_uuid(), territorio_id uuid not null references public.territorios on delete cascade,
  clave text not null check (clave ~ '^[a-z0-9_]{2,60}$'), nombre text not null check (length(trim(nombre)) between 2 and 100), sobre text not null check (sobre in ('venta','entrada','honorarios','artista_extranjero','sueldo','aporte')),
  pct numeric(6,3) not null check (pct between 0 and 100), desde date not null default '2000-01-01', hasta date, enlace text not null default '' check (enlace = '' or enlace ~ '^https://[^\\s]+$' and length(enlace) <= 500),
  estado text not null default 'borrador' check (estado in ('borrador','activa','retirada')), revisada_en timestamptz
);
create unique index on public.tasas (territorio_id, clave, desde, estado) where estado <> 'retirada';
create table public.feriados (
  territorio_id uuid not null references public.territorios on delete cascade, fecha date not null, nombre text not null check (length(trim(nombre)) between 2 and 80),
  habil boolean not null default false, restriccion text not null default '' check (length(restriccion) <= 300), -- por ejemplo, un d\xEDa en que no se permite bailar
  estado text not null default 'borrador' check (estado in ('borrador','activa')), primary key (territorio_id, fecha)
);
/** Lo que cada lugar ya resolvi\xF3. Sin fila: falta. */
create table public.cumplimientos (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, regla_id uuid not null references public.reglas on delete cascade,
  ref uuid, periodo text check (periodo ~ '^[0-9]{4}(-[0-9]{2})?$'), -- el evento, la persona o la presentaci\xF3n; o el mes o el a\xF1o
  estado text not null check (estado in ('tramite','listo','no_aplica')), nota text not null default '' check (length(nota) <= 400), vence date, papel_id uuid references public.papeles on delete set null,
  por uuid, en timestamptz not null default now(), unique nulls not distinct (local_id, regla_id, ref, periodo)
);
alter table public.artistas add pais char(2) check (pais ~ '^[A-Z]{2}$'); -- d\xF3nde vive: en muchos pa\xEDses cambia el impuesto

/** Un plazo contado hacia atr\xE1s o hacia adelante. Los d\xEDas h\xE1biles saltan fines de semana y feriados del lugar. */
create function privado.plazo(p_territorio uuid, p_fecha date, p_dias int, p_unidad text, p_cuando text) returns date language sql stable security definer set search_path = '' as $$
  select case when coalesce(p_dias, 0) = 0 then p_fecha when p_unidad = 'corridos' then p_fecha + case when p_cuando = 'antes' then -p_dias else p_dias end
    else (select d from (select x.d, row_number() over (order by x.i) as k from (select i, p_fecha + case when p_cuando = 'antes' then -i else i end as d from generate_series(1, p_dias * 2 + 60) i) x
      where extract(isodow from x.d) < 6 and not exists (select 1 from public.feriados f join privado.linaje(p_territorio) t on t.id = f.territorio_id where f.fecha = x.d and not f.habil and f.estado = 'activa')) y where k = p_dias) end $$;

/** Todo lo que se le pide hoy a un lugar: cada regla activa, a qu\xE9 le toca, hasta cu\xE1ndo y c\xF3mo va. */
create function privado.exigencias(p_local uuid) returns table (regla uuid, area text, titulo text, detalle text, aplica text, ref uuid, periodo text, de text, limite date, estado text, nota text, papel uuid) language sql stable security definer set search_path = '' as $$
  with l as (select x.*, (now() at time zone x.zona_horaria)::date as hoy, exists (select 1 from public.productos p where p.local_id = x.id and p.activo and p.con_alcohol) as alcohol from public.locales x where x.id = p_local and not x.archivado),
  r as (select r.*, r.condiciones as c from l, privado.linaje(l.territorio_id) t join public.reglas r on r.territorio_id = t.id where r.estado = 'activa' and (r.hasta is null or r.hasta >= l.hoy) and (not r.condiciones ? 'alcohol' or (r.condiciones->>'alcohol')::boolean = l.alcohol)
    and (not r.condiciones ? 'tipo' or r.condiciones->>'tipo' = l.tipo)),
  n as (select n.id, n.nombre, n.abre, (n.abre at time zone l.zona_horaria)::date as dia, n.precio_entrada, coalesce(nullif(p.personas, 0), l.aforo) as personas, (select count(*) from public.noches o where o.local_id = n.local_id and o.abre > n.abre - interval '1 year' and o.abre <= n.abre) as van
    from l join public.noches n on n.local_id = l.id left join public.planes p on p.noche_id = n.id where n.abre > now() - interval '60 days'),
  casos as (
    select r.id, null::uuid as ref, null::text as periodo, '' as de, case when r.desde > l.hoy then r.desde end as limite from l, r where r.aplica = 'local' and l.aforo between coalesce((c->>'personas_min')::int, 0) and coalesce((c->>'personas_max')::int, 2000000000)
    union all select r.id, n.id, null, n.nombre, privado.plazo(l.territorio_id, n.dia, r.dias, r.unidad, r.cuando) from l, r, n
      where r.aplica = 'evento' and (r.cuando = 'antes') = (n.abre > now()) and coalesce(r.desde, n.dia) <= n.dia and n.personas between coalesce((c->>'personas_min')::int, 0) and coalesce((c->>'personas_max')::int, 2000000000)
        and (not c ? 'entrada_pagada' or (c->>'entrada_pagada')::boolean = (n.precio_entrada > 0)) and n.van >= coalesce((c->>'eventos_ano_min')::int, 0)
    union all select r.id, p.id, null, p.nombre, privado.plazo(l.territorio_id, x.dia, r.dias, r.unidad, r.cuando) from l, r, public.personas p
      cross join lateral (select coalesce(min(n2.abre at time zone l.zona_horaria)::date, (p.creado at time zone l.zona_horaria)::date) as dia, coalesce(bool_or(n2.abre > now()), false) as viene from public.turnos t join public.noches n2 on n2.id = t.noche_id where t.persona_id = p.id and t.estado <> 'no_puede') x
      where r.aplica = 'persona' and p.local_id = l.id and p.activo and (x.viene or p.trato = 'contrato') and coalesce(r.desde, l.hoy) <= l.hoy and case when c ? 'trato' then c->'trato' ? p.trato else p.trato <> 'empresa' end
        and (not c ? 'cargo' or exists (select 1 from jsonb_array_elements_text(c->'cargo') k where lower(p.cargo) like '%' || lower(k) || '%'))
    union all select r.id, s.id, null, a.nombre || ', ' || n.nombre, privado.plazo(l.territorio_id, n.dia, r.dias, r.unidad, r.cuando) from l, r, n join public.presentaciones s on s.noche_id = n.id and s.estado <> 'cancelado' join public.artistas a on a.id = s.artista_id
      where r.aplica = 'artista' and (r.cuando = 'antes') = (n.abre > now()) and coalesce(r.desde, n.dia) <= n.dia and (not c ? 'artista_extranjero' or (c->>'artista_extranjero')::boolean = (a.pais is not null and a.pais <> l.pais))
    union all select r.id, null, to_char(l.hoy - interval '1 month', 'YYYY-MM'), to_char(l.hoy - interval '1 month', 'MM-YYYY'), (date_trunc('month', l.hoy) + make_interval(days => least(coalesce((c->>'dia')::int, 10), 28) - 1))::date from l, r
      where r.aplica = 'mes' and coalesce(r.desde, l.hoy) <= l.hoy and l.creado < date_trunc('month', l.hoy)
    union all select r.id, null, to_char(x.d, 'YYYY'), to_char(x.d, 'YYYY'), x.d from l, r cross join lateral (select min(d) as d from l l2, generate_series(0, 1) i cross join lateral (select make_date(extract(year from l2.hoy)::int + i, split_part(coalesce(c->>'fecha', '12-31'), '-', 1)::int, least(split_part(coalesce(c->>'fecha', '12-31'), '-', 2)::int, 28)) as d) y where d >= l2.hoy - 45) x
      where r.aplica = 'ano' and coalesce(r.desde, x.d) <= x.d)
  select r.id, r.area, r.titulo, r.detalle, r.aplica, k.ref, k.periodo, k.de, coalesce(v.vence, k.limite), case when c.estado = 'listo' and v.vence <= l.hoy + 30 then 'renovar' else coalesce(c.estado, 'falta') end, coalesce(c.nota, ''), c.papel_id
    from casos k join r on r.id = k.id cross join l left join public.cumplimientos c on c.local_id = l.id and c.regla_id = k.id and c.ref is not distinct from k.ref and c.periodo is not distinct from k.periodo
    left join public.papeles d on d.id = c.papel_id cross join lateral (select case when c.estado = 'listo' then coalesce(c.vence, d.vence) end as vence) v
  union all select null, 'permisos', 'Ese d\xEDa tiene restricciones: ' || f.nombre, f.restriccion, 'evento', n.id, null, n.nombre, n.dia, 'aviso', '', null
    from l cross join n join privado.linaje(l.territorio_id) t on true join public.feriados f on f.territorio_id = t.id and f.estado = 'activa' and f.restriccion <> '' and f.fecha in (n.dia, n.dia + 1) where n.abre > now() $$;
/** Qu\xE9 permiso del portal deja ver cada \xE1rea. */
create function privado.permiso_area(p_area text) returns text language sql immutable set search_path = '' as $$ select case when p_area in ('personal','artistas','proveedores') then p_area else 'papeles' end $$;

/** D\xF3nde queda, dicho completo: "Alemania, Baviera, M\xFAnich". */
create function privado.camino(p_territorio uuid) returns text language sql stable security definer set search_path = '' as $$ select string_agg(x.nombre, ', ' order by a.nivel desc) from privado.linaje(p_territorio) a join public.territorios x on x.id = a.id $$;
create function public.normas(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.locales;
begin
  perform privado.exigir_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar'); select * into l from public.locales where id = p_local;
  return jsonb_build_object('lugar', privado.camino(l.territorio_id), 'revisado', (select max(r.revisada_en) from public.reglas r join privado.linaje(l.territorio_id) t on t.id = r.territorio_id where r.estado = 'activa'),
    'exigencias', (select coalesce(jsonb_agg(to_jsonb(e) order by e.limite nulls last, e.titulo), '[]') from privado.exigencias(p_local) e where privado.tiene_rol(p_local, 'admin', privado.permiso_area(e.area), case when e.aplica = 'evento' then 'planificar' end)),
    'reglas', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'area', r.area, 'titulo', r.titulo, 'detalle', r.detalle, 'autoridad', r.autoridad, 'aplica', r.aplica, 'dias', r.dias, 'unidad', r.unidad, 'cuando', r.cuando, 'condiciones', r.condiciones, 'multa', r.multa, 'enlace', r.enlace, 'desde', r.desde, 'de', x.nombre) order by r.area, r.titulo), '[]')
      from public.reglas r join privado.linaje(l.territorio_id) t on t.id = r.territorio_id join public.territorios x on x.id = r.territorio_id where r.estado = 'activa' and (r.hasta is null or r.hasta >= current_date) and privado.tiene_rol(p_local, 'admin', privado.permiso_area(r.area), case when r.aplica = 'evento' then 'planificar' end)),
    'tasas', privado.tasas_de(p_local));
end $$;
create function privado.tasas_de(p_local uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nombre', s.nombre, 'sobre', s.sobre, 'pct', s.pct, 'hasta', s.hasta, 'enlace', s.enlace) order by s.nombre), '[]')
    from (select distinct on (s.clave) s.* from public.locales l, privado.linaje(l.territorio_id) t join public.tasas s on s.territorio_id = t.id where l.id = p_local and s.estado = 'activa' and s.desde <= current_date and (s.hasta is null or s.hasta >= current_date) order by s.clave, t.nivel, s.desde desc) s $$;
create function public.tasas_local(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin perform privado.exigir_rol(p_local, 'admin', 'papeles', 'personal', 'proveedores', 'artistas'); return privado.tasas_de(p_local); end $$;

/** Deja anotado c\xF3mo va algo que se exige. \`falta\` borra lo anotado. */
create function public.cumplir(p_local uuid, p_regla uuid, p_ref uuid, p_periodo text, p_estado text, p_nota text default '', p_vence date default null, p_papel uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  select e.area into a from privado.exigencias(p_local) e where e.regla = p_regla and e.ref is not distinct from p_ref and e.periodo is not distinct from p_periodo;
  if a is null then perform privado.exigir_rol(p_local, 'admin'); raise exception 'Eso ya no se exige aqu\xED. Recarga la p\xE1gina.'; end if;
  perform privado.exigir_rol(p_local, 'admin', privado.permiso_area(a));
  if p_papel is not null and not exists (select 1 from public.papeles where id = p_papel and local_id = p_local) then raise exception 'Ese documento no es de este local.'; end if;
  if p_estado = 'falta' then delete from public.cumplimientos where local_id = p_local and regla_id = p_regla and ref is not distinct from p_ref and periodo is not distinct from p_periodo; return; end if;
  insert into public.cumplimientos (local_id, regla_id, ref, periodo, estado, nota, vence, papel_id, por) values (p_local, p_regla, p_ref, p_periodo, p_estado, coalesce(trim(p_nota), ''), p_vence, p_papel, privado.yo())
    on conflict (local_id, regla_id, ref, periodo) do update set estado = excluded.estado, nota = excluded.nota, vence = excluded.vence, papel_id = excluded.papel_id, por = excluded.por, en = now();
end $$;

-- Lo que exige el lugar entra a "Por revisar" y a lo que sabe el asistente.
do $$
declare x record; d text;
begin
  for x in select * from (values
    ('public.vigilancia(uuid)', '  select coalesce(jsonb_agg(to_jsonb(a) order by a.nivel, a.dia nulls last, a.que), ''[]'') from a', '  select coalesce(jsonb_agg(to_jsonb(a) order by a.nivel, a.dia nulls last, a.que), ''[]'') from (select * from a
    union all select privado.permiso_area(e.area), case when min(e.limite) < hoy + 4 then 1 else 2 end, case when min(e.limite) < hoy and e.estado = ''renovar'' then ''Venci\xF3: '' when min(e.limite) < hoy then ''Se pas\xF3 el plazo: '' when e.estado = ''renovar'' then ''Hay que renovar: '' else '''' end || e.titulo, string_agg(nullif(e.de, ''''), '', '' order by e.de), ''normas'', null, min(e.limite)
      from privado.exigencias(p_local) e where e.estado in (''falta'',''tramite'',''renovar'',''aviso'') and e.limite <= hoy + 30 group by e.regla, e.area, e.titulo, e.estado, e.ref is not null and e.aplica = ''evento'', case when e.aplica = ''evento'' then e.ref end
    union all select privado.permiso_area(e.area), 2, case count(*) when 1 then ''1 exigencia del lugar sin revisar'' else count(*) || '' exigencias del lugar sin revisar'' end, ''Marca lo que ya tienes en Permisos y leyes'', ''normas'', null, null
      from privado.exigencias(p_local) e where e.estado in (''falta'',''tramite'') and e.limite is null group by privado.permiso_area(e.area)) a'),
    ('privado.ia_datos(uuid)', '    ''puede'', jsonb_build_object(', '    ''leyes'', (select jsonb_build_object(''lugar'', privado.camino(l.territorio_id), ''tasas'', privado.tasas_de(l.id), ''se_exige'', (select coalesce(jsonb_agg(jsonb_build_object(''que'', e.titulo, ''detalle'', left(e.detalle, 300), ''para'', e.de, ''hasta'', e.limite, ''estado'', e.estado)), ''[]'') from (select * from privado.exigencias(p_local) e where e.estado <> ''no_aplica'' and privado.tiene_rol(p_local, ''admin'', privado.permiso_area(e.area)) order by e.limite nulls last limit 60) e)) from public.locales l where l.id = p_local and l.territorio_id is not null),
    ''puede'', jsonb_build_object(')) v(fn, a, b)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); if position(x.a in d) = 0 then raise exception 'No se pudo ajustar %', x.fn; end if; execute replace(d, x.a, x.b);
  end loop;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Central: elegir un lugar y cargar sus reglas \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
/** Guarda un paquete de reglas como borrador. Si una regla ya exist\xEDa, la versi\xF3n nueva espera al lado de la que est\xE1 en uso. */
create function privado.cargar_paquete(p_territorio uuid, p_paquete jsonb, p_origen text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; nr int := 0; nt int := 0; nf int := 0; igual int := 0; t public.territorios;
begin
  select * into t from public.territorios where id = p_territorio; if t.id is null then raise exception 'Elige primero el territorio.'; end if;
  if jsonb_array_length(coalesce(p_paquete->'reglas', '[]')) > 200 or jsonb_array_length(coalesce(p_paquete->'feriados', '[]')) > 400 or jsonb_array_length(coalesce(p_paquete->'tasas', '[]')) > 60 then raise exception 'El archivo trae demasiadas reglas para un solo lugar.'; end if;
  for r in select * from jsonb_array_elements(coalesce(p_paquete->'reglas', '[]')) loop
    if exists (select 1 from public.reglas x where x.territorio_id = t.id and x.clave = r->>'clave' and x.estado = 'activa' and (x.titulo, x.detalle, x.aplica, x.condiciones, x.unidad, x.cuando) = (r->>'titulo', coalesce(r->>'detalle', ''), r->>'aplica', coalesce(r->'condiciones', '{}'), coalesce(r->>'unidad', 'corridos'), coalesce(r->>'cuando', 'antes')) and x.dias is not distinct from (r->>'dias')::int) then igual := igual + 1; continue; end if;
    delete from public.reglas where territorio_id = t.id and clave = r->>'clave' and estado = 'borrador';
    insert into public.reglas (territorio_id, clave, area, titulo, detalle, autoridad, aplica, condiciones, dias, unidad, cuando, multa, enlace, desde, hasta, origen)
      values (t.id, r->>'clave', r->>'area', r->>'titulo', coalesce(r->>'detalle', ''), coalesce(r->>'autoridad', ''), r->>'aplica', coalesce(r->'condiciones', '{}'), (r->>'dias')::int, coalesce(r->>'unidad', 'corridos'), coalesce(r->>'cuando', 'antes'), coalesce(r->>'multa', ''), coalesce(r->>'enlace', ''), (r->>'desde')::date, (r->>'hasta')::date, p_origen);
    nr := nr + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_paquete->'tasas', '[]')) loop
    if exists (select 1 from public.tasas x where x.territorio_id = t.id and x.clave = r->>'clave' and x.desde = coalesce((r->>'desde')::date, '2000-01-01') and x.pct = (r->>'pct')::numeric and x.estado = 'activa') then igual := igual + 1; continue; end if;
    delete from public.tasas where territorio_id = t.id and clave = r->>'clave' and desde = coalesce((r->>'desde')::date, '2000-01-01') and estado = 'borrador';
    insert into public.tasas (territorio_id, clave, nombre, sobre, pct, desde, hasta, enlace) values (t.id, r->>'clave', r->>'nombre', r->>'sobre', (r->>'pct')::numeric, coalesce((r->>'desde')::date, '2000-01-01'), (r->>'hasta')::date, coalesce(r->>'enlace', '')); nt := nt + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_paquete->'feriados', '[]')) loop
    insert into public.feriados (territorio_id, fecha, nombre, habil, restriccion) values (t.id, (r->>'fecha')::date, r->>'nombre', coalesce((r->>'habil')::boolean, false), coalesce(r->>'restriccion', ''))
      on conflict (territorio_id, fecha) do update set nombre = excluded.nombre, habil = excluded.habil, restriccion = excluded.restriccion, estado = 'borrador' where (public.feriados.nombre, public.feriados.habil, public.feriados.restriccion) is distinct from (excluded.nombre, excluded.habil, excluded.restriccion); nf := nf + 1;
  end loop;
  update public.territorios set cargado_en = now(), palabras = palabras || coalesce(p_paquete->'palabras', '{}'), edad_alcohol = coalesce(edad_alcohol, (p_paquete->>'edad_alcohol')::int), edad_entrada = coalesce(edad_entrada, (p_paquete->>'edad_entrada')::int) where id = t.id;
  return jsonb_build_object('reglas', nr, 'tasas', nt, 'feriados', nf, 'iguales', igual);
end $$;
/** Pone en uso los borradores revisados. Lo que cada local ya marc\xF3 en la versi\xF3n anterior se conserva. */
create function privado.activar_reglas(p_territorio uuid, p_ids uuid[]) returns int language plpgsql security definer set search_path = '' as $$
declare r public.reglas; s public.tasas; vieja uuid; n int := 0;
begin
  for r in select * from public.reglas where territorio_id = p_territorio and estado = 'borrador' and (p_ids is null or id = any(p_ids)) loop
    update public.reglas set estado = 'retirada' where territorio_id = p_territorio and clave = r.clave and estado = 'activa' returning id into vieja;
    if vieja is not null then update public.cumplimientos set regla_id = r.id where regla_id = vieja; end if;
    update public.reglas set estado = 'activa', revisada_en = now(), revisada_por = auth.uid() where id = r.id; n := n + 1; vieja := null;
  end loop;
  for s in select * from public.tasas where territorio_id = p_territorio and estado = 'borrador' and (p_ids is null or id = any(p_ids)) loop
    update public.tasas set estado = 'retirada' where territorio_id = p_territorio and clave = s.clave and desde = s.desde and estado = 'activa'; update public.tasas set estado = 'activa', revisada_en = now() where id = s.id; n := n + 1;
  end loop;
  if p_ids is null then update public.feriados set estado = 'activa' where territorio_id = p_territorio; end if;
  return n;
end $$;

create function public.central_territorios() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return (select coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object('activas', (select count(*) from public.reglas where territorio_id = t.id and estado = 'activa'), 'borradores', (select count(*) from public.reglas where territorio_id = t.id and estado = 'borrador') + (select count(*) from public.tasas where territorio_id = t.id and estado = 'borrador'),
    'locales', (select count(*) from public.locales where territorio_id = t.id and not archivado)) order by t.padre nulls first, t.nombre), '[]') from public.territorios t);
end $$;
create function public.central_guardar_territorio(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid := (p->>'id')::uuid; l uuid;
begin
  perform privado.exigir_central();
  if i is null then
    insert into public.territorios (padre, pais, tipo, nombre, moneda, decimales, idioma, zona, edad_entrada, edad_alcohol, palabras) values ((p->>'padre')::uuid, coalesce(p->>'pais', 'XX'), coalesce(nullif(trim(p->>'tipo'), ''), 'Pa\xEDs'), trim(p->>'nombre'), p->>'moneda', (p->>'decimales')::int, p->>'idioma', nullif(p->>'zona', ''), (p->>'edad_entrada')::int, (p->>'edad_alcohol')::int, coalesce(p->'palabras', '{}')) returning id into i;
    perform privado.anotar_central('Agreg\xF3 el lugar ' || privado.camino(i), null, i);
  else
    update public.territorios set nombre = coalesce(nullif(trim(p->>'nombre'), ''), nombre), tipo = case when padre is null then tipo else coalesce(nullif(trim(p->>'tipo'), ''), tipo) end, moneda = nullif(p->>'moneda', ''), decimales = case when nullif(p->>'moneda', '') is not null then coalesce((p->>'decimales')::int, 0) end, idioma = nullif(p->>'idioma', ''), zona = nullif(p->>'zona', ''),
      edad_entrada = (p->>'edad_entrada')::int, edad_alcohol = (p->>'edad_alcohol')::int, palabras = coalesce(p->'palabras', palabras) where id = i;
    if not found then raise exception 'Ese lugar ya no existe.'; end if;
    for l in select x.id from public.locales x where x.territorio_id is not null and i in (select id from privado.linaje(x.territorio_id)) loop perform privado.ubicar(l, (select territorio_id from public.locales where id = l)); end loop;
    perform privado.anotar_central('Cambi\xF3 los datos de ' || privado.camino(i), null, i);
  end if;
  return i;
end $$;
create function public.central_borrar_territorio(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n text := privado.camino(p_id);
begin
  perform privado.exigir_central();
  if exists (select 1 from public.locales x where x.territorio_id is not null and p_id in (select id from privado.linaje(x.territorio_id))) then raise exception 'Hay locales en ese lugar. Mu\xE9velos antes de quitarlo.'; end if;
  delete from public.territorios where id = p_id; perform privado.anotar_central('Quit\xF3 el lugar ' || coalesce(n, ''));
end $$;
create function public.central_reglas(p_territorio uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return jsonb_build_object('lugar', privado.camino(p_territorio), 'reglas', (select coalesce(jsonb_agg(to_jsonb(r) order by r.area, r.titulo), '[]') from public.reglas r where territorio_id = p_territorio and estado <> 'retirada'),
    'tasas', (select coalesce(jsonb_agg(to_jsonb(s) order by s.nombre, s.desde), '[]') from public.tasas s where territorio_id = p_territorio and estado <> 'retirada'), 'feriados', (select coalesce(jsonb_agg(to_jsonb(f) order by f.fecha), '[]') from public.feriados f where territorio_id = p_territorio),
    'heredadas', (select count(*) from privado.linaje(p_territorio) a join public.reglas r on r.territorio_id = a.id and r.estado = 'activa' where a.nivel > 0));
end $$;
create function public.central_cargar(p_territorio uuid, p_paquete jsonb, p_origen text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin perform privado.exigir_central(); r := privado.cargar_paquete(p_territorio, p_paquete, p_origen); perform privado.anotar_central('Carg\xF3 borradores para ' || privado.camino(p_territorio) || ': ' || (r->>'reglas') || ' reglas', null, p_territorio); return r; end $$;
create function public.central_activar(p_territorio uuid, p_ids uuid[] default null) returns int language plpgsql security definer set search_path = '' as $$
declare n int; l record;
begin perform privado.exigir_central(); n := privado.activar_reglas(p_territorio, p_ids);
  for l in select x.id, x.territorio_id from public.locales x where x.territorio_id is not null and p_territorio in (select id from privado.linaje(x.territorio_id)) loop perform privado.ubicar(l.id, l.territorio_id); end loop; -- edades y palabras que tra\xEDa el paquete
  perform privado.anotar_central('Puso en uso ' || n || ' reglas y tasas de ' || privado.camino(p_territorio), null, p_territorio); return n; end $$;
/** Quita una regla o una tasa. Un borrador se borra; lo que estaba en uso queda guardado como retirado. */
create function public.central_quitar_regla(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_central();
  delete from public.reglas where id = p_id and estado = 'borrador'; delete from public.tasas where id = p_id and estado = 'borrador'; update public.reglas set estado = 'retirada' where id = p_id; update public.tasas set estado = 'retirada' where id = p_id; end $$;

alter table public.central_equipo enable row level security; alter table public.central_registro enable row level security; alter table public.reglas enable row level security; alter table public.tasas enable row level security; alter table public.feriados enable row level security; alter table public.cumplimientos enable row level security;
revoke all on public.central_equipo, public.central_registro, public.reglas, public.tasas, public.feriados, public.cumplimientos from anon, authenticated; grant all on public.central_equipo, public.central_registro, public.reglas, public.tasas, public.feriados, public.cumplimientos to service_role;
revoke execute on function privado.es_central(), privado.exigir_central(), privado.anotar_central(text, uuid, uuid), privado.plazo(uuid, date, int, text, text), privado.exigencias(uuid), privado.permiso_area(text), privado.camino(uuid), privado.tasas_de(uuid), privado.cargar_paquete(uuid, jsonb, text), privado.activar_reglas(uuid, uuid[]) from public, anon, authenticated;
revoke execute on function public.normas(uuid), public.tasas_local(uuid), public.cumplir(uuid, uuid, uuid, text, text, text, date, uuid), public.central_territorios(), public.central_guardar_territorio(jsonb), public.central_borrar_territorio(uuid), public.central_reglas(uuid), public.central_cargar(uuid, jsonb, text), public.central_activar(uuid, uuid[]), public.central_quitar_regla(uuid) from public, anon;
grant execute on function public.normas(uuid), public.tasas_local(uuid), public.cumplir(uuid, uuid, uuid, text, text, text, date, uuid), public.central_territorios(), public.central_guardar_territorio(jsonb), public.central_borrar_territorio(uuid), public.central_reglas(uuid), public.central_cargar(uuid, jsonb, text), public.central_activar(uuid, uuid[]), public.central_quitar_regla(uuid) to authenticated;

-- La central de quien vende la plataforma: clientes con todos sus locales y eventos, m\xF3dulos, marca, mensualidad, suspensi\xF3n y avisos.
-- La central nunca ve a los asistentes: ni perfiles, ni fotos, ni mensajes, ni denuncias. De cada cliente ve cu\xE1nto usa la plataforma, no cu\xE1nto vende.

create function privado.modulos() returns text[] language sql immutable set search_path = '' as $$
  select array['match','espejo','mesas','cortesias','promos','instagram','inventario','personal','proveedores','artistas','papeles','planificar','asistente','conexiones','varios'] $$;
create table public.clientes ( -- el id es el \`grupo\` de sus locales
  id uuid primary key default gen_random_uuid(), nombre text not null check (length(trim(nombre)) between 1 and 80), razon_social text not null default '' check (length(razon_social) <= 120), id_tributario text not null default '' check (length(id_tributario) <= 40),
  contacto text not null default '' check (length(contacto) <= 80), correo text not null default '' check (length(correo) <= 120), telefono text not null default '' check (length(telefono) <= 20), pais char(2) not null default 'CL' check (pais ~ '^[A-Z]{2}$'),
  estado text not null default 'activo' check (estado in ('prueba','activo','limitado','suspendido','cerrado')), por_pago boolean not null default false, -- lo cambi\xF3 la mora, y vuelve solo cuando paga
  mensaje text not null default '' check (length(mensaje) <= 300), prueba_hasta date,
  modulos text[] not null default privado.modulos() check (modulos <@ privado.modulos()),
  marca jsonb not null default '{}' check (jsonb_typeof(marca) = 'object' and (not marca ? 'color' or marca->>'color' ~ '^#[0-9A-Fa-f]{6}$') and (not marca ? 'logo' or marca->>'logo' ~ '^data:image/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$') and length(marca::text) <= 90000),
  mensualidad int not null default 0 check (mensualidad between 0 and 1000000000), moneda char(3) not null default 'CLP' check (moneda ~ '^[A-Z]{3}$'), decimales smallint not null default 0 check (decimales between 0 and 3), dia_cobro smallint not null default 5 check (dia_cobro between 1 and 28),
  gracia_dias smallint not null default 10 check (gracia_dias between 0 and 90), suspende_solo boolean not null default false,
  nota text not null default '' check (length(nota) <= 1000), creado timestamptz not null default now()
);
insert into public.clientes (id, nombre, pais, creado) select grupo, (array_agg(nombre order by creado))[1], (array_agg(pais order by creado))[1], min(creado) from public.locales group by grupo;
create function privado.con_cliente() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.clientes (id, nombre, pais) values (new.grupo, new.nombre, new.pais) on conflict do nothing; return new; end $$;
create trigger con_cliente before insert on public.locales for each row execute function privado.con_cliente();
alter table public.locales add foreign key (grupo) references public.clientes (id) on delete restrict;

create table public.cobros (
  id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes on delete cascade, periodo text not null check (length(periodo) between 4 and 40), concepto text not null default 'Mensualidad' check (length(concepto) between 1 and 120),
  monto int not null check (monto > 0), moneda char(3) not null, decimales smallint not null default 0, vence date not null, estado text not null default 'pendiente' check (estado in ('pendiente','pagado','anulado')),
  pagado date, medio text not null default '' check (length(medio) <= 40), nota text not null default '' check (length(nota) <= 300), creado timestamptz not null default now()
);
create unique index on public.cobros (cliente_id, periodo) where concepto = 'Mensualidad'; create index on public.cobros (cliente_id, vence);
create table public.avisos_plataforma (
  id uuid primary key default gen_random_uuid(), tipo text not null default 'novedad' check (tipo in ('novedad','mantencion','cobro','importante')), titulo text not null check (length(trim(titulo)) between 3 and 100), texto text not null check (length(trim(texto)) between 3 and 1000),
  clientes uuid[], pais char(2), solo_admin boolean not null default true, desde timestamptz not null default now(), hasta timestamptz, creado timestamptz not null default now()
);
create table public.avisos_vistos (aviso_id uuid not null references public.avisos_plataforma on delete cascade, user_id uuid not null references auth.users on delete cascade, en timestamptz not null default now(), primary key (aviso_id, user_id));

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 M\xF3dulos y estado de la cuenta, en la misma puerta por donde pasa todo permiso \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
/** Un m\xF3dulo apagado cierra lo que es solo de ese m\xF3dulo. Lo que tambi\xE9n es de otro puesto o de otro m\xF3dulo prendido, sigue. */
create function privado.modulo_ok(p_modulos text[], p_roles text[]) returns boolean language sql immutable set search_path = '' as $$
  select not p_roles && privado.modulos() or p_roles && p_modulos or exists (select 1 from unnest(p_roles) r where r <> 'admin' and r <> all (privado.modulos())) $$;
/** Una cuenta suspendida se cierra, pero nunca a mitad de una noche: la gente ya est\xE1 adentro y las entradas vendidas valen. */
create function privado.cuenta_abierta(l public.locales, c public.clientes) returns boolean language sql stable security definer set search_path = '' as $$
  select c.estado not in ('suspendido','cerrado') or exists (select 1 from public.noches n where n.local_id = l.id and privado.vigente(n)) $$;
create or replace function privado.tiene_rol(p_local uuid, variadic p_roles text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo e join public.locales l on l.id = e.local_id join public.clientes c on c.id = l.grupo
    where e.local_id = p_local and e.user_id = auth.uid() and e.activo and (e.rol = any(p_roles) or e.permisos && p_roles) and privado.modulo_ok(c.modulos, p_roles) and privado.cuenta_abierta(l, c)) $$;
create function privado.con_modulo(p_local uuid, p_modulo text) returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((select p_modulo = any(c.modulos) from public.locales l join public.clientes c on c.id = l.grupo where l.id = p_local), false) $$;
create function privado.exigir_modulo(p_local uuid, p_modulo text) returns void language plpgsql stable security definer set search_path = '' as $$ begin if not privado.con_modulo(p_local, p_modulo) then raise exception 'Este m\xF3dulo no est\xE1 en tu plan. P\xEDdelo a Desvelo.'; end if; end $$;
/** Un local de una cuenta suspendida no aparece en la app ni vende. Lo ya vendido sigue valiendo. */
create function privado.vende(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.locales l join public.clientes c on c.id = l.grupo where l.id = p_local and privado.cuenta_abierta(l, c)) $$;
create function privado.es_del_equipo(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.equipo where local_id = p_local and user_id = auth.uid() and activo) $$;
alter policy equipo_ve on public.locales using (privado.es_del_equipo(id)); -- el nombre y la moneda se ven igual con la cuenta suspendida, para poder explicarlo

create function privado.cuenta_limitada() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.publicada and (tg_op = 'INSERT' or not old.publicada) and auth.uid() is not null and exists (select 1 from public.locales l join public.clientes c on c.id = l.grupo where l.id = new.local_id and c.estado in ('limitado','suspendido','cerrado')) then
    raise exception 'La cuenta tiene un pago pendiente y no puede publicar eventos nuevos. D\xE9jalo como borrador y escribe a Desvelo.'; end if;
  return new;
end $$;
create trigger cuenta_limitada before insert or update of publicada on public.noches for each row execute function privado.cuenta_limitada();

create or replace function privado.falta_espejo(p_noche uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select not privado.con_modulo(l.id, 'match') or l.match_con_espejo and privado.con_modulo(l.id, 'espejo') and not exists (select 1 from public.fotos f where f.user_id = p_user and f.noche_id = p_noche and f.tipo = 'espejo' and f.retirada_en is null)
  from public.noches n join public.locales l on l.id = n.local_id where n.id = p_noche $$;
do $$
declare x record; d text;
begin
  for x in select * from (values
    ('public.mi_noche()', 'coalesce(l.match_con_espejo, true)', 'coalesce(l.match_con_espejo and privado.con_modulo(l.id, ''espejo''), true), ''con_match'', l.id is null or privado.con_modulo(l.id, ''match''), ''con_espejo'', l.id is null or privado.con_modulo(l.id, ''espejo'')'),
    ('public.mis_locales()', 'jsonb_array_length(public.vigilancia(l.id))', 'case when privado.tiene_rol(l.id, ''admin'') then jsonb_array_length(public.vigilancia(l.id)) else 0 end'),
    ('public.noches_disponibles()', 'and n.cierra > now() and n.publicada', 'and n.cierra > now() and n.publicada and privado.vende(l.id)'),
    ('public.local_por_codigo(text)', 'and cierra > now() and publicada', 'and cierra > now() and publicada and privado.vende(l.id)'),
    ('public.obtener_entrada(uuid)', 'and cierra > now() and publicada', 'and cierra > now() and publicada and privado.vende(local_id)'),
    ('public.mesas_noche(uuid)', 'and n.cierra > now()', 'and n.cierra > now() and privado.vende(l.id) and privado.con_modulo(l.id, ''mesas'')'),
    ('public.reservar_mesa(uuid,uuid,integer,text,text)', 'and cierra > now() and publicada', 'and cierra > now() and publicada and privado.vende(local_id) and privado.con_modulo(local_id, ''mesas'')'),
    ('public.espejo_iniciar(text)', '  if e.estado <> ''usada''', '  perform privado.exigir_modulo(n.local_id, ''espejo'');
  if e.estado <> ''usada'''),
    ('public.crear_llave(uuid,text,text[])', '  if (select count(*) from public.llaves_api', '  perform privado.exigir_modulo(p_local, ''conexiones'');
  if (select count(*) from public.llaves_api'),
    ('public.api_local(text,text,jsonb)', '  permiso := case p_accion', '  if not privado.vende(k.local_id) or not privado.con_modulo(k.local_id, ''conexiones'') then raise exception ''La cuenta del local no tiene conexiones activas. Avisa a su administraci\xF3n.'' using errcode = ''42501''; end if;
  permiso := case p_accion'),
    ('public.crear_local(uuid,jsonb,text[])', '  select * into b from public.locales where id = p_desde for update;', '  perform privado.exigir_modulo(p_desde, ''varios'');
  select * into b from public.locales where id = p_desde for update;')) v(fn, a, b)
  loop
    d := pg_get_functiondef(x.fn::regprocedure); if position(x.a in d) = 0 then raise exception 'No se pudo ajustar %', x.fn; end if; execute replace(d, x.a, x.b);
  end loop;
end $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Mensualidades \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
/** Cada d\xEDa: crea la mensualidad que toca y, si el cliente lo tiene as\xED, limita o suspende por mora. Nunca borra nada. */
create function privado.tarea_cobros(p_cliente uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare c public.clientes; hoy date := (now() at time zone 'UTC')::date; mora int; nuevo text;
begin
  for c in select * from public.clientes where estado <> 'cerrado' and (p_cliente is null or id = p_cliente) order by id for update loop
    if c.estado <> 'prueba' and c.mensualidad > 0 and extract(day from hoy) >= c.dia_cobro and (date_trunc('month', hoy) >= date_trunc('month', c.creado) and (date_trunc('month', hoy) + make_interval(days => c.dia_cobro - 1)) >= c.creado::date) then
      insert into public.cobros (cliente_id, periodo, monto, moneda, decimales, vence) values (c.id, to_char(hoy, 'YYYY-MM'), c.mensualidad, c.moneda, c.decimales, (date_trunc('month', hoy) + make_interval(days => c.dia_cobro - 1))::date + c.gracia_dias) on conflict do nothing;
    end if;
    select max(hoy - vence) into mora from public.cobros where cliente_id = c.id and estado = 'pendiente';
    nuevo := case when coalesce(mora, 0) > 15 then 'suspendido' when coalesce(mora, 0) > 0 then 'limitado' else 'activo' end;
    if c.suspende_solo and c.estado in ('activo','limitado','suspendido') and (c.por_pago or c.estado = 'activo') and nuevo <> c.estado then
      update public.clientes set estado = nuevo, por_pago = nuevo <> 'activo', mensaje = case when nuevo = 'activo' then '' else 'Hay una mensualidad vencida.' end where id = c.id;
      perform privado.anotar_central('La cuenta de ' || c.nombre || ' pas\xF3 a ' || nuevo || ' por sus pagos', c.id);
    end if;
  end loop;
end $$;
select cron.schedule('desvelo-cobros', '20 9 * * *', 'select privado.tarea_cobros()');

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Lo que ve cada local de su propia cuenta \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.mi_cuenta(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare e public.equipo; l public.locales; c public.clientes; jefe boolean;
begin
  select * into e from public.equipo where local_id = p_local and user_id = privado.yo() and activo; if e.id is null then raise exception 'Tu rol no permite hacer esto.'; end if;
  select * into l from public.locales where id = p_local; select * into c from public.clientes where id = l.grupo; jefe := e.rol = 'admin';
  return jsonb_build_object('estado', c.estado, 'abierta', privado.cuenta_abierta(l, c), 'mensaje', c.mensaje, 'modulos', c.modulos, 'marca', c.marca, 'avisos', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'tipo', a.tipo, 'titulo', a.titulo, 'texto', a.texto, 'desde', a.desde) order by a.tipo = 'importante' desc, a.desde desc), '[]') from public.avisos_plataforma a
      where a.desde <= now() and (a.hasta is null or a.hasta > now()) and (a.clientes is null or c.id = any(a.clientes)) and (a.pais is null or a.pais = l.pais) and (jefe or not a.solo_admin) and not exists (select 1 from public.avisos_vistos v where v.aviso_id = a.id and v.user_id = e.user_id)))
    || case when jefe then jsonb_build_object('cliente', c.nombre, 'prueba_hasta', c.prueba_hasta, 'mensualidad', c.mensualidad, 'moneda', c.moneda, 'decimales', c.decimales, 'dia_cobro', c.dia_cobro,
      'cobros', (select coalesce(jsonb_agg(to_jsonb(x) - 'cliente_id' - 'nota' order by x.vence desc), '[]') from (select * from public.cobros where cliente_id = c.id and estado <> 'anulado' order by vence desc limit 12) x)) else '{}' end;
end $$;
create function public.aviso_visto(p_aviso uuid) returns void language sql security definer set search_path = '' as $$ insert into public.avisos_vistos (aviso_id, user_id) select p_aviso, privado.yo() where exists (select 1 from public.avisos_plataforma where id = p_aviso) and exists (select 1 from public.equipo where user_id = privado.yo()) on conflict do nothing $$;

-- \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Lo que hace la central \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
create function public.soy_central() returns boolean language sql stable security definer set search_path = '' as $$ select privado.es_central() $$;
create function public.central_clientes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('locales', x.locales, 'eventos', x.eventos, 'sin_lugar', x.sin_lugar, 'abiertos', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and privado.vigente(n)),
      'eventos_30', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and n.abre between now() - interval '30 days' and now()), 'por_venir', (select count(*) from public.noches n join public.locales l on l.id = n.local_id where l.grupo = c.id and n.cerrada_en is null and n.abre > now()),
      'debe', (select coalesce(sum(monto), 0) from public.cobros where cliente_id = c.id and estado = 'pendiente'), 'vencido', (select coalesce(sum(monto), 0) from public.cobros where cliente_id = c.id and estado = 'pendiente' and vence < current_date),
      'preguntas', (select count(*) from public.ia_usos u join public.locales l on l.id = u.local_id where l.grupo = c.id and u.creado > date_trunc('month', now())), 'tope', (select max(ia_tope) from public.locales where grupo = c.id), 'ia_propia', exists (select 1 from public.ia_llaves where grupo = c.id),
      'ultimo_ingreso', (select max(au.last_sign_in_at) from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = c.id)) order by c.nombre), '[]')
    from public.clientes c cross join lateral (select count(*) filter (where tipo = 'local') as locales, count(*) filter (where tipo = 'evento') as eventos, count(*) filter (where territorio_id is null) as sin_lugar from public.locales where grupo = c.id and not archivado) x);
end $$;
create function public.central_cliente(p_cliente uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_central();
  return jsonb_build_object('lugares', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'tipo', l.tipo, 'direccion', l.direccion, 'archivado', l.archivado, 'aforo', l.aforo, 'territorio_id', l.territorio_id, 'lugar', privado.camino(l.territorio_id), 'moneda', l.moneda, 'zona', l.zona_horaria, 'pais', l.pais,
        'equipo', (select count(*) from public.equipo where local_id = l.id and activo and rol <> 'totem'), 'proximo', (select jsonb_build_object('nombre', n.nombre, 'abre', n.abre) from public.noches n where n.local_id = l.id and n.cerrada_en is null and n.cierra > now() order by n.abre limit 1),
        'faltan', (select count(*) from privado.exigencias(l.id) e where e.estado in ('falta','renovar') and e.limite <= current_date + 30)) order by l.archivado, l.tipo desc, l.nombre), '[]') from public.locales l where l.grupo = p_cliente),
    'cobros', (select coalesce(jsonb_agg(to_jsonb(x) order by x.vence desc), '[]') from (select * from public.cobros where cliente_id = p_cliente order by vence desc limit 36) x),
    'jefatura', (select coalesce(jsonb_agg(distinct jsonb_build_object('nombre', e.nombre, 'correo', au.email, 'ultimo', au.last_sign_in_at)), '[]') from public.equipo e join public.locales l on l.id = e.local_id join auth.users au on au.id = e.user_id where l.grupo = p_cliente and e.rol = 'admin' and e.activo),
    'historia', (select coalesce(jsonb_agg(jsonb_build_object('en', r.creado, 'que', r.que, 'quien', (select nombre from public.central_equipo where user_id = r.quien)) order by r.id desc), '[]') from (select * from public.central_registro where cliente = p_cliente order by id desc limit 30) r));
end $$;
/** Datos, plan, m\xF3dulos y marca. Solo cambia lo que viene. */
create function public.central_guardar_cliente(p_cliente uuid, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v public.clientes; n public.clientes; que text;
begin
  perform privado.exigir_central(); select * into v from public.clientes where id = p_cliente for update; if v.id is null then raise exception 'Ese cliente ya no existe.'; end if;
  if p ?| array['id','estado','por_pago','creado'] then raise exception 'Eso no se cambia desde aqu\xED.'; end if;
  n := jsonb_populate_record(v, p);
  update public.clientes set nombre = trim(n.nombre), razon_social = n.razon_social, id_tributario = n.id_tributario, contacto = n.contacto, correo = n.correo, telefono = n.telefono, pais = n.pais, mensaje = n.mensaje, prueba_hasta = n.prueba_hasta, modulos = n.modulos, marca = n.marca, mensualidad = n.mensualidad, moneda = n.moneda, decimales = n.decimales, dia_cobro = n.dia_cobro, gracia_dias = n.gracia_dias, suspende_solo = n.suspende_solo, nota = n.nota where id = v.id;
  if p ? 'ia_tope' then update public.locales set ia_tope = (p->>'ia_tope')::int where grupo = v.id; end if;
  que := concat_ws(', ', case when n.modulos is distinct from v.modulos then 'm\xF3dulos: ' || coalesce(nullif(concat_ws(', ', (select 'prendi\xF3 ' || string_agg(m, ' ') from unnest(n.modulos) m where m <> all (v.modulos)), (select 'apag\xF3 ' || string_agg(m, ' ') from unnest(v.modulos) m where m <> all (n.modulos))), ''), 'orden') end,
    case when (n.mensualidad, n.moneda, n.dia_cobro, n.gracia_dias, n.suspende_solo) is distinct from (v.mensualidad, v.moneda, v.dia_cobro, v.gracia_dias, v.suspende_solo) then 'cobro' end, case when n.marca is distinct from v.marca then 'marca' end, case when p ? 'ia_tope' then 'preguntas del asistente: ' || (p->>'ia_tope') end);
  perform privado.anotar_central('Cambi\xF3 ' || coalesce(nullif(que, ''), 'los datos') || ' de ' || trim(n.nombre), v.id);
end $$;
create function public.central_estado(p_cliente uuid, p_estado text, p_mensaje text default '') returns void language plpgsql security definer set search_path = '' as $$
declare n text;
begin perform privado.exigir_central(); update public.clientes set estado = p_estado, por_pago = false, mensaje = coalesce(trim(p_mensaje), '') where id = p_cliente returning nombre into n; if n is null then raise exception 'Ese cliente ya no existe.'; end if;
  perform privado.anotar_central('Dej\xF3 la cuenta de ' || n || ' como ' || p_estado || coalesce('. ' || nullif(trim(p_mensaje), ''), ''), p_cliente); end $$;
create function public.central_cobrar(p_cliente uuid, p_concepto text, p_monto int, p_vence date) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.clientes; i uuid;
begin perform privado.exigir_central(); select * into c from public.clientes where id = p_cliente; if lower(trim(p_concepto)) = 'mensualidad' then raise exception 'La mensualidad se crea sola cada mes. Ponle otro nombre a este cobro.'; end if;
  insert into public.cobros (cliente_id, periodo, concepto, monto, moneda, decimales, vence) values (c.id, to_char(now(), 'YYYY-MM'), trim(p_concepto), p_monto, c.moneda, c.decimales, p_vence) returning id into i; perform privado.anotar_central('Agreg\xF3 un cobro a ' || c.nombre || ': ' || trim(p_concepto), c.id); return i; end $$;
create function public.central_cobro(p_cobro uuid, p_estado text, p_medio text default '', p_pagado date default null) returns void language plpgsql security definer set search_path = '' as $$
declare k public.cobros;
begin perform privado.exigir_central(); update public.cobros set estado = p_estado, medio = case when p_estado = 'pagado' then coalesce(p_medio, '') else '' end, pagado = case when p_estado = 'pagado' then coalesce(p_pagado, current_date) end where id = p_cobro returning * into k; if k.id is null then raise exception 'Ese cobro ya no existe.'; end if;
  perform privado.anotar_central(case p_estado when 'pagado' then 'Anot\xF3 el pago de ' when 'anulado' then 'Anul\xF3 ' else 'Dej\xF3 pendiente ' end || lower(k.concepto) || ' ' || k.periodo, k.cliente_id); perform privado.tarea_cobros(k.cliente_id); end $$;
create function public.central_revisar_cobros() returns void language plpgsql security definer set search_path = '' as $$ begin perform privado.exigir_central(); perform privado.tarea_cobros(); end $$;
create function public.central_ubicar(p_local uuid, p_territorio uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_central(); perform privado.ubicar(p_local, p_territorio); perform privado.anotar_central('Dej\xF3 ' || l.nombre || ' en ' || privado.camino(p_territorio), l.grupo, p_territorio) from public.locales l where l.id = p_local; end $$;
/** Un cliente nuevo con su primer local listo para trabajar. La cuenta de quien lo administra se agrega aparte, con su enlace de inscripci\xF3n. */
create function public.central_crear_cliente(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c uuid; l uuid;
begin
  perform privado.exigir_central();
  insert into public.clientes (nombre, contacto, correo, telefono, pais, estado, prueba_hasta, mensualidad, moneda, decimales) values (trim(p->>'nombre'), coalesce(p->>'contacto', ''), coalesce(p->>'correo', ''), coalesce(p->>'telefono', ''), coalesce(p->>'pais', 'CL'), coalesce(p->>'estado', 'prueba'), (p->>'prueba_hasta')::date, coalesce((p->>'mensualidad')::int, 0), coalesce(p->>'moneda', 'CLP'), coalesce((p->>'decimales')::int, 0)) returning id into c;
  insert into public.locales (nombre, tipo, direccion, aforo, grupo) values (trim(p->>'local'), coalesce(p->>'tipo', 'local'), nullif(trim(p->>'direccion'), ''), coalesce((p->>'aforo')::int, 300), c) returning id into l;
  insert into public.reglas_likes (local_id) values (l); insert into public.estaciones (local_id, nombre) values (l, 'Barra 1'); insert into public.zonas (local_id, nombre) select l, unnest(array['Entrada', 'Barra', 'Pista']);
  if p->>'territorio_id' is not null then perform privado.ubicar(l, (p->>'territorio_id')::uuid); end if;
  perform privado.anotar_central('Cre\xF3 el cliente ' || trim(p->>'nombre'), c); return jsonb_build_object('cliente', c, 'local', l);
end $$;
create function public.central_avisos() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central(); return (select coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object('vistos', (select count(*) from public.avisos_vistos where aviso_id = a.id)) order by a.desde desc), '[]') from (select * from public.avisos_plataforma order by desde desc limit 60) a); end $$;
create function public.central_avisar(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin perform privado.exigir_central(); insert into public.avisos_plataforma (tipo, titulo, texto, clientes, pais, solo_admin, desde, hasta) values (coalesce(p->>'tipo', 'novedad'), trim(p->>'titulo'), trim(p->>'texto'), case when jsonb_array_length(coalesce(p->'clientes', '[]')) > 0 then array(select jsonb_array_elements_text(p->'clientes')::uuid) end, nullif(p->>'pais', ''), coalesce((p->>'solo_admin')::boolean, true), coalesce((p->>'desde')::timestamptz, now()), (p->>'hasta')::timestamptz) returning id into i;
  perform privado.anotar_central('Envi\xF3 el aviso "' || trim(p->>'titulo') || '"'); return i; end $$;
create function public.central_quitar_aviso(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$ begin perform privado.exigir_central(); update public.avisos_plataforma set hasta = now() where id = p_id; end $$;
create function public.central_historia() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_central(); return jsonb_build_object('equipo', (select jsonb_agg(jsonb_build_object('nombre', e.nombre, 'correo', u.email, 'ultimo', u.last_sign_in_at) order by e.creado) from public.central_equipo e join auth.users u on u.id = e.user_id),
  'historia', (select coalesce(jsonb_agg(jsonb_build_object('en', r.creado, 'que', r.que, 'quien', (select nombre from public.central_equipo where user_id = r.quien)) order by r.id desc), '[]') from (select * from public.central_registro order by id desc limit 100) r)); end $$;

alter table public.clientes enable row level security; alter table public.cobros enable row level security; alter table public.avisos_plataforma enable row level security; alter table public.avisos_vistos enable row level security;
revoke all on public.clientes, public.cobros, public.avisos_plataforma, public.avisos_vistos from anon, authenticated; grant all on public.clientes, public.cobros, public.avisos_plataforma, public.avisos_vistos to service_role;
revoke execute on function privado.modulos(), privado.con_cliente(), privado.modulo_ok(text[], text[]), privado.cuenta_abierta(public.locales, public.clientes), privado.con_modulo(uuid, text), privado.exigir_modulo(uuid, text), privado.vende(uuid), privado.es_del_equipo(uuid), privado.cuenta_limitada(), privado.tarea_cobros(uuid) from public, anon, authenticated;
grant execute on function privado.es_del_equipo(uuid) to authenticated;
revoke execute on function public.mi_cuenta(uuid), public.aviso_visto(uuid), public.soy_central(), public.central_clientes(), public.central_cliente(uuid), public.central_guardar_cliente(uuid, jsonb), public.central_estado(uuid, text, text), public.central_cobrar(uuid, text, int, date), public.central_cobro(uuid, text, text, date), public.central_revisar_cobros(), public.central_ubicar(uuid, uuid), public.central_crear_cliente(jsonb), public.central_avisos(), public.central_avisar(jsonb), public.central_quitar_aviso(uuid), public.central_historia() from public, anon;
grant execute on function public.mi_cuenta(uuid), public.aviso_visto(uuid), public.soy_central(), public.central_clientes(), public.central_cliente(uuid), public.central_guardar_cliente(uuid, jsonb), public.central_estado(uuid, text, text), public.central_cobrar(uuid, text, int, date), public.central_cobro(uuid, text, text, date), public.central_revisar_cobros(), public.central_ubicar(uuid, uuid), public.central_crear_cliente(jsonb), public.central_avisos(), public.central_avisar(jsonb), public.central_quitar_aviso(uuid), public.central_historia() to authenticated;

-- Boletas y facturas que llegan por correo. Cada local tiene su buz\xF3n. Lo que calza con lo esperado se registra solo; lo dem\xE1s queda por revisar, con el motivo.
-- Registrar no es pagar: los pagos los anota siempre una persona.

create table public.buzones ( -- la clave va en la direcci\xF3n del local: boletas+clave@dominio
  local_id uuid primary key references public.locales on delete cascade, clave text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), ultimo timestamptz, creado timestamptz not null default now()
);
create table public.recibidos (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade,
  estado text not null default 'revisar' check (estado in ('revisar','registrado','descartado')), solo boolean not null default false, -- se registr\xF3 sin que nadie lo tocara
  tipo text not null default 'factura' check (tipo in ('boleta','factura','otro')), origen text not null default 'correo' check (origen in ('correo','subido')),
  de text not null default '' check (length(de) <= 120), asunto text not null default '' check (length(asunto) <= 200),
  emisor text not null default '' check (length(emisor) <= 80), emisor_huella text not null default '' check (length(emisor_huella) <= 64), -- el n\xFAmero tributario no se guarda: solo una huella para reconocerlo la pr\xF3xima vez
  folio text not null default '' check (length(folio) <= 30), fecha date, vence date, detalle text not null default '' check (length(detalle) <= 400),
  monto int not null default 0 check (monto between 0 and 2000000000), retencion int not null default 0 check (retencion between 0 and 2000000000), moneda text not null default '' check (moneda ~ '^([A-Z]{3})?$'),
  archivo text check (length(archivo) <= 200 and archivo like local_id::text || '/%'), nombre_archivo text not null default '' check (length(nombre_archivo) <= 120), huella text not null default '' check (length(huella) <= 64),
  lectura text not null default 'no' check (lectura in ('xml','ia','no')), motivos text[] not null default '{}',
  persona_id uuid, proveedor_id uuid, artista_id uuid, compra_id uuid, noche_id uuid, papel_id uuid references public.papeles on delete set null,
  por uuid references auth.users on delete set null, resuelto_en timestamptz, creado timestamptz not null default now(),
  check (retencion <= monto), check (num_nonnulls(persona_id, proveedor_id, artista_id) <= 1),
  foreign key (persona_id, local_id) references public.personas (id, local_id) on delete set null (persona_id), foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete set null (proveedor_id), foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete set null (artista_id),
  foreign key (compra_id, local_id) references public.compras (id, local_id) on delete set null (compra_id), foreign key (noche_id, local_id) references public.noches (id, local_id) on delete set null (noche_id)
);
create index on public.recibidos (local_id, estado, creado); create index on public.recibidos (archivo); create index on public.recibidos (papel_id);
create table public.emisores ( -- qui\xE9n es qui\xE9n, aprendido cuando una persona lo confirma
  local_id uuid not null references public.locales on delete cascade, huella text not null, persona_id uuid, proveedor_id uuid, artista_id uuid, primary key (local_id, huella),
  check (num_nonnulls(persona_id, proveedor_id, artista_id) = 1),
  foreign key (persona_id, local_id) references public.personas (id, local_id) on delete cascade, foreign key (proveedor_id, local_id) references public.proveedores (id, local_id) on delete cascade, foreign key (artista_id, local_id) references public.artistas (id, local_id) on delete cascade
);
do $$ declare t text; begin foreach t in array array['buzones','recibidos','emisores'] loop execute format('alter table public.%1$I enable row level security; revoke all on public.%1$I from anon, authenticated; grant all on public.%1$I to service_role', t); end loop; end $$;
grant select on public.recibidos to authenticated;
create policy equipo on public.recibidos for select to authenticated using (privado.ve_documento(local_id, tipo, persona_id, proveedor_id, artista_id));

update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','application/xml'] where id = 'papeles';
create or replace function privado.ve_papeles(p_ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.sube_documentos(p_ruta) and not exists (select 1 from public.papeles p where p.archivo = p_ruta and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id))
    and not exists (select 1 from public.recibidos p where p.archivo = p_ruta and p.papel_id is null and not privado.ve_documento(p.local_id, p.tipo, p.persona_id, p.proveedor_id, p.artista_id)) $$;

/** Para comparar nombres: sin tildes, signos ni el tipo de sociedad. */
create function privado.llano(p text) returns text language sql immutable set search_path = '' as $$
  select trim(regexp_replace(regexp_replace(' ' || regexp_replace(translate(lower(coalesce(p, '')), '\xE1\xE0\xE4\xE2\xE9\xE8\xEB\xEA\xED\xEC\xEF\xEE\xF3\xF2\xF6\xF4\xFA\xF9\xFC\xFB\xF1\xE7', 'aaaaeeeeiiiioooouuuunc'), '[.]', '', 'g') || ' ', '[^a-z0-9]+', ' ', 'g'), ' (spa|ltda|limitada|sa|eirl|gmbh|ug|kg|ag|sl|srl|sas|inc|llc|ltd) ', ' ', 'g')) $$;
create function public.mi_buzon(p_local uuid, p_nuevo boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare b public.buzones;
begin
  if p_nuevo then perform privado.exigir_rol(p_local, 'admin'); else perform privado.exigir_rol(p_local, 'admin', 'papeles', 'proveedores', 'personal', 'artistas'); end if;
  perform privado.exigir_modulo(p_local, 'papeles');
  insert into public.buzones (local_id) values (p_local) on conflict (local_id) do update set clave = case when p_nuevo then substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) else public.buzones.clave end returning * into b;
  return jsonb_build_object('clave', b.clave, 'ultimo', b.ultimo);
end $$;

/** El servidor pregunta de qu\xE9 local es un buz\xF3n. */
create function public.abrir_buzon(p_clave text) returns uuid language plpgsql security definer set search_path = '' as $$
declare l uuid;
begin
  update public.buzones b set ultimo = now() from public.locales x join public.clientes c on c.id = x.grupo where b.clave = lower(p_clave) and x.id = b.local_id and not x.archivado and c.estado <> 'cerrado' and 'papeles' = any(c.modulos) returning b.local_id into l;
  if (select count(*) from public.recibidos where local_id = l and creado > now() - interval '1 day') >= 200 then return null; end if; -- una avalancha no llena el local
  return l;
end $$;
/** \xBFSe puede gastar una lectura con inteligencia artificial en esto? Cuenta contra el mismo tope del asistente. Lo que manda un desconocido tiene adem\xE1s su propio tope por d\xEDa. */
create function public.leer_con_ia(p_local uuid, p_de text, p_user uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb; conocido boolean;
begin
  if not privado.con_modulo(p_local, 'asistente') then return jsonb_build_object('puede', false); end if;
  perform 1 from public.locales where grupo = (select grupo from public.locales where id = p_local) order by id for update;
  c := privado.ia_cupo(p_local);
  if not (c->>'propia')::boolean and (c->>'usadas')::int >= (c->>'tope')::int then return jsonb_build_object('puede', false); end if;
  conocido := p_user is not null or p_de <> '' and exists (select 1 from (select correo from public.proveedores where local_id = p_local and activo union all select correo from public.personas where local_id = p_local and activo union all select correo from public.artistas where local_id = p_local and activo) x where lower(x.correo) = lower(p_de));
  if not conocido and (select count(*) from public.recibidos where local_id = p_local and lectura = 'ia' and creado > now() - interval '1 day') >= 30 then return jsonb_build_object('puede', false); end if;
  insert into public.ia_usos (local_id, user_id) values (p_local, p_user);
  return jsonb_build_object('puede', true, 'grupo', c->>'grupo', 'propia', c->'propia');
end $$;

create function privado.anotar_papel(r public.recibidos) returns uuid language sql security definer set search_path = '' as $$
  insert into public.papeles (local_id, nombre, tipo, detalle, estado, vence, avisar_dias, archivo, persona_id, proveedor_id, artista_id, compra_id, noche_id, monto, retencion, folio, emisor, origen)
    values (r.local_id, left(case r.tipo when 'boleta' then 'Boleta' when 'factura' then 'Factura' else 'Documento' end || coalesce(' ' || nullif(r.folio, ''), '') || coalesce(' de ' || nullif(coalesce((select nombre from public.personas where id = r.persona_id), (select nombre from public.proveedores where id = r.proveedor_id), (select nombre from public.artistas where id = r.artista_id), r.emisor), ''), ''), 80),
      r.tipo, r.detalle, 'listo', case when r.tipo <> 'otro' then coalesce(r.vence, coalesce(r.fecha, r.creado::date) + coalesce((select dias_pago from public.proveedores where id = r.proveedor_id), 30)) end, 7, r.archivo, r.persona_id, r.proveedor_id, r.artista_id, r.compra_id, r.noche_id, r.monto, r.retencion, r.folio, case when num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 0 then r.emisor else '' end, case r.origen when 'correo' then 'correo' else 'manual' end)
  returning id $$;

/** \xBFHab\xEDa algo por este monto? Un pedido, un turno, una presentaci\xF3n o una cuenta que se repite. */
create function privado.calza(r public.recibidos, out ok boolean, out compra uuid, out noche uuid, out motivo text) language plpgsql stable security definer set search_path = '' as $$
declare dia date := coalesce(r.fecha, r.creado::date); iva numeric := coalesce((select (t->>'pct')::numeric from jsonb_array_elements(privado.tasas_de(r.local_id)) t where t->>'sobre' = 'venta' limit 1), 0); liquido int := r.monto - r.retencion; otro int; holgura numeric := greatest(r.monto * 0.01, 1); z text := privado.zona(r.local_id);
begin
  ok := false;
  if r.proveedor_id is not null then
    select c.id, c.noche_id into compra, noche from public.compras c where c.local_id = r.local_id and c.proveedor_id = r.proveedor_id and c.estado in ('enviada','recibida') and c.creado > now() - interval '120 days' and not exists (select 1 from public.papeles d where d.compra_id = c.id and d.tipo in ('factura','boleta'))
      and (abs(c.total - r.monto) <= holgura or abs(round(c.total * (1 + iva / 100)) - r.monto) <= holgura) order by abs(c.creado::date - dia) limit 1;
    ok := compra is not null; if ok then return; end if;
    select c.total into otro from public.compras c where c.local_id = r.local_id and c.proveedor_id = r.proveedor_id and c.estado in ('enviada','recibida') and c.creado > now() - interval '45 days' and not exists (select 1 from public.papeles d where d.compra_id = c.id and d.tipo in ('factura','boleta')) order by c.creado desc limit 1;
    if otro is not null then motivo := 'El pedido era por ' || privado.plata(r.local_id, otro) || ' y aqu\xED dice ' || privado.plata(r.local_id, r.monto) || '.'; return; end if;
    ok := exists (select 1 from (select d.monto from public.papeles d where d.local_id = r.local_id and d.proveedor_id = r.proveedor_id and d.tipo in ('factura','boleta') and d.monto > 0 order by d.creado desc limit 1) u where abs(u.monto - r.monto) <= u.monto * 0.1); -- una cuenta que se repite, como el internet
    if not ok then motivo := 'No hay un pedido por ese monto.'; end if;
  elsif r.persona_id is not null then
    select t.noche_id into noche from public.turnos t join public.noches n on n.id = t.noche_id where t.persona_id = r.persona_id and t.estado = 'llego' and (n.abre at time zone z)::date between dia - 60 and dia + 1 and (abs(t.valor - r.monto) <= holgura or abs(t.valor - liquido) <= holgura) order by n.abre desc limit 1;
    ok := noche is not null or exists (select 1 from public.turnos t join public.noches n on n.id = t.noche_id where t.persona_id = r.persona_id and t.estado = 'llego' and (n.abre at time zone z)::date between dia - 60 and dia + 1 group by date_trunc('month', n.abre at time zone z) having abs(sum(t.valor) - r.monto) <= holgura or abs(sum(t.valor) - liquido) <= holgura);
    if not ok then motivo := 'No calza con los turnos trabajados.'; end if;
  elsif r.artista_id is not null then
    select s.noche_id into noche from public.presentaciones s join public.noches n on n.id = s.noche_id where s.artista_id = r.artista_id and s.estado = 'confirmado' and (n.abre at time zone z)::date between dia - 90 and dia + 90 and (abs(s.monto - r.monto) <= holgura or abs(s.monto - liquido) <= holgura) order by abs((n.abre at time zone z)::date - dia) limit 1;
    ok := noche is not null; if not ok then motivo := 'No calza con lo acordado por su presentaci\xF3n.'; end if;
  end if;
end $$;
/** Lo que est\xE1 mal en el documento mismo, sin contar de d\xF3nde viene. */
create function privado.reparos(r public.recibidos) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare m text[] := '{}'; l public.locales; pct numeric; hoy date; afuera boolean;
begin
  select * into l from public.locales where id = r.local_id; hoy := (now() at time zone l.zona_horaria)::date;
  if r.tipo = 'otro' then return m; end if;
  if r.monto = 0 then return array['No se pudo leer el total.']; end if;
  if r.moneda not in ('', l.moneda) then m := m || format('Viene en %s y este local trabaja en %s.', r.moneda, l.moneda); end if;
  if r.fecha > hoy + 3 then m := m || 'Tiene fecha de m\xE1s adelante.'::text; elsif r.fecha < hoy - 120 then m := m || 'Es de hace m\xE1s de cuatro meses.'::text; end if;
  if r.folio <> '' and exists (select 1 from public.papeles d where d.local_id = r.local_id and d.tipo = r.tipo and lower(d.folio) = lower(r.folio) and d.id is distinct from r.papel_id and (d.persona_id, d.proveedor_id, d.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id) and (num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1 or privado.llano(d.emisor) = privado.llano(r.emisor))) then m := m || 'Ya hay una registrada con ese n\xFAmero.'::text;
  elsif num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1 and exists (select 1 from public.papeles d where d.local_id = r.local_id and d.tipo in ('boleta','factura') and d.monto = r.monto and d.id is distinct from r.papel_id and d.creado > now() - interval '15 days' and (d.persona_id, d.proveedor_id, d.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id)) then m := m || 'Hace poco lleg\xF3 otra por el mismo monto.'::text; end if;
  if r.tipo = 'boleta' then
    afuera := (select a.pais <> l.pais from public.artistas a where a.id = r.artista_id);
    select (t->>'pct')::numeric into pct from jsonb_array_elements(privado.tasas_de(r.local_id)) t where t->>'sobre' = case when afuera then 'artista_extranjero' else 'honorarios' end limit 1;
    if pct > 0 and r.retencion = 0 then m := m || format('No trae %s. La tasa vigente es %s%%.', lower(coalesce(l.palabras->>'retencion', 'retenci\xF3n')), replace(trim_scale(pct)::text, '.', ','));
    elsif pct > 0 and abs(r.retencion - r.monto * pct / 100) > greatest(r.monto * 0.005, 2) then m := m || format('Descuenta %s y la tasa vigente es %s%%.', privado.plata(r.local_id, r.retencion), replace(trim_scale(pct)::text, '.', ',')); end if;
  end if;
  return m;
end $$;

/** Entra un documento ya le\xEDdo. Solo el servidor puede llamarla. */
create function public.recibir_documento(p_local uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.recibidos; n int; seguro boolean := false; c record; confiable boolean := coalesce((p->>'verificado')::boolean, false);
begin
  perform pg_advisory_xact_lock(hashtextextended(p_local::text, 26));
  if coalesce(p->>'huella', '') <> '' then select * into r from public.recibidos where local_id = p_local and huella = p->>'huella' and estado <> 'descartado' limit 1; if r.id is not null then return jsonb_build_object('id', r.id, 'estado', r.estado, 'repetido', true); end if; end if;
  r.id := gen_random_uuid(); r.local_id := p_local; r.creado := now(); r.estado := 'revisar'; r.solo := false; r.motivos := '{}';
  r.tipo := case when p->>'tipo' in ('boleta','factura') then p->>'tipo' else 'otro' end; r.origen := case p->>'origen' when 'subido' then 'subido' else 'correo' end;
  r.de := left(lower(coalesce(p->>'de', '')), 120); r.asunto := left(coalesce(p->>'asunto', ''), 200); r.emisor := left(trim(coalesce(p->>'emisor', '')), 80); r.emisor_huella := left(coalesce(p->>'emisor_huella', ''), 64);
  r.folio := left(trim(coalesce(p->>'folio', '')), 30); r.fecha := (p->>'fecha')::date; r.vence := (p->>'vence')::date; r.detalle := left(coalesce(p->>'detalle', ''), 400);
  r.monto := least(greatest(coalesce((p->>'monto')::bigint, 0), 0), 2000000000); r.retencion := case when r.tipo = 'boleta' then least(greatest(coalesce((p->>'retencion')::bigint, 0), 0), r.monto) else 0 end; r.moneda := case when p->>'moneda' ~ '^[A-Z]{3}$' then p->>'moneda' else '' end;
  r.archivo := p->>'archivo'; r.nombre_archivo := left(coalesce(p->>'nombre_archivo', ''), 120); r.huella := left(coalesce(p->>'huella', ''), 64); r.lectura := coalesce(p->>'lectura', 'no');

  -- Qui\xE9n la emiti\xF3: por su n\xFAmero tributario ya confirmado, por su correo, o por el nombre
  if r.emisor_huella <> '' then select e.persona_id, e.proveedor_id, e.artista_id into r.persona_id, r.proveedor_id, r.artista_id from public.emisores e where e.local_id = p_local and e.huella = r.emisor_huella; seguro := num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1; end if;
  if not seguro then
    for c in select x.via, count(*) as cuantos, (array_agg(x.persona))[1] as persona, (array_agg(x.proveedor))[1] as proveedor, (array_agg(x.artista))[1] as artista from (
        select v.via, y.* from (select id as persona, null::uuid as proveedor, null::uuid as artista, nombre, correo from public.personas where local_id = p_local and activo union all select null, id, null, nombre, correo from public.proveedores where local_id = p_local and activo union all select null, null, id, nombre, correo from public.artistas where local_id = p_local and activo) y, (values (1), (2)) v(via)
        where case v.via when 1 then r.de <> '' and lower(trim(y.correo)) = r.de else r.emisor <> '' and privado.llano(y.nombre) <> '' and privado.llano(y.nombre) = privado.llano(r.emisor) end) x group by x.via order by x.via loop
      if c.cuantos = 1 then r.persona_id := c.persona; r.proveedor_id := c.proveedor; r.artista_id := c.artista; seguro := c.via = 1 and r.origen = 'correo'; exit; end if;
    end loop;
    if seguro and r.emisor_huella <> '' and exists (select 1 from public.emisores e where e.local_id = p_local and (e.persona_id, e.proveedor_id, e.artista_id) is not distinct from (r.persona_id, r.proveedor_id, r.artista_id)) then
      r.motivos := r.motivos || format('Viene del correo de siempre, pero con otro %s.', coalesce((select palabras->>'tributario' from public.locales where id = p_local), 'RUT')); end if;
  end if;
  n := num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id);

  if r.lectura = 'no' then r.motivos := r.motivos || 'No se pudo leer sola. Completa los datos mirando el archivo.'::text;
  elsif r.tipo = 'otro' then r.motivos := r.motivos || 'No parece una boleta ni una factura por pagar.'::text;
  else
    if coalesce((p->>'cambia_banco')::boolean, false) then r.motivos := r.motivos || 'Pide pagar en una cuenta de banco nueva. Es un enga\xF1o com\xFAn: llama al n\xFAmero que ya ten\xEDas antes de pagar.'::text; end if;
    if not confiable then r.motivos := r.motivos || 'No se pudo comprobar que el correo sea de quien dice.'::text; end if;
    if coalesce((p->>'ajena')::boolean, false) then r.motivos := r.motivos || 'Est\xE1 a nombre de otra empresa.'::text; end if;
    if n = 0 then r.motivos := r.motivos || case when r.emisor = '' then 'No se sabe qui\xE9n la env\xEDa.' else 'Es la primera vez que llega algo de ' || r.emisor || '.' end;
    elsif not seguro then r.motivos := r.motivos || 'Se reconoci\xF3 solo por el nombre. Confirma que es quien dice.'::text; end if;
    r.motivos := r.motivos || privado.reparos(r);
    if n = 1 and r.monto > 0 then select * into c from privado.calza(r); r.compra_id := c.compra; r.noche_id := c.noche; if not c.ok then r.motivos := r.motivos || c.motivo; end if; end if;
  end if;
  if r.motivos = '{}' then r.estado := 'registrado'; r.solo := true; r.resuelto_en := now(); r.papel_id := privado.anotar_papel(r); end if;
  insert into public.recibidos select r.*;
  if r.solo and r.emisor_huella <> '' then insert into public.emisores values (p_local, r.emisor_huella, r.persona_id, r.proveedor_id, r.artista_id) on conflict do nothing; end if;
  return jsonb_build_object('id', r.id, 'estado', r.estado, 'repetido', false);
end $$;

create function privado.mi_recibido(p_id uuid) returns public.recibidos language plpgsql security definer set search_path = '' as $$
declare r public.recibidos;
begin
  select * into r from public.recibidos where id = p_id for update;
  if r.id is null or not privado.ve_documento(r.local_id, r.tipo, r.persona_id, r.proveedor_id, r.artista_id) then raise exception 'Tu rol no permite hacer esto.' using errcode = '42501'; end if;
  return r;
end $$;
/** Una persona la revis\xF3 y la registra, con lo que haya corregido. \`de\` es 'proveedor_id:uuid', 'nuevo' para crear la ficha del proveedor, o vac\xEDo. */
create function public.registrar_recibido(p_id uuid, p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.recibidos := privado.mi_recibido(p_id); k text := split_part(coalesce(p->>'de', ''), ':', 1); v uuid := nullif(split_part(coalesce(p->>'de', ''), ':', 2), '')::uuid; c record;
begin
  if r.estado = 'registrado' then return r.papel_id; end if; -- doble toque
  r.tipo := coalesce(p->>'tipo', r.tipo); r.folio := trim(coalesce(p->>'folio', r.folio)); r.monto := coalesce((p->>'monto')::int, r.monto); r.retencion := case when r.tipo = 'boleta' then coalesce((p->>'retencion')::int, r.retencion) else 0 end;
  r.vence := nullif(p->>'vence', '')::date; r.emisor := left(trim(coalesce(p->>'emisor', r.emisor)), 80); r.moneda := '';
  if r.retencion > r.monto then raise exception 'La retenci\xF3n no puede ser mayor que el total.'; end if;
  if r.tipo <> 'otro' and r.monto <= 0 then raise exception 'Escribe el total.'; end if;
  r.persona_id := case when k = 'persona_id' then v end; r.proveedor_id := case when k = 'proveedor_id' then v end; r.artista_id := case when k = 'artista_id' then v end; r.compra_id := null; r.noche_id := null;
  if k = 'nuevo' then perform privado.exigir_rol(r.local_id, 'admin', 'proveedores'); if r.emisor = '' then raise exception 'Escribe el nombre de quien la env\xEDa.'; end if;
    insert into public.proveedores (local_id, nombre, correo) values (r.local_id, r.emisor, case when r.de ~ '^[^@\\s]+@[^@\\s]+$' then r.de else '' end) returning id into r.proveedor_id; end if;
  if not privado.ve_documento(r.local_id, r.tipo, r.persona_id, r.proveedor_id, r.artista_id) then raise exception 'Tu rol no permite hacer esto.' using errcode = '42501'; end if;
  if 'Ya hay una registrada con ese n\xFAmero.' = any(privado.reparos(r)) then raise exception 'Ya hay una registrada con ese n\xFAmero. Desc\xE1rtala, o corrige el n\xFAmero si es otra.'; end if;
  if num_nonnulls(r.persona_id, r.proveedor_id, r.artista_id) = 1 and r.tipo <> 'otro' then
    select * into c from privado.calza(r); r.compra_id := c.compra; r.noche_id := c.noche;
    if r.emisor_huella <> '' then insert into public.emisores values (r.local_id, r.emisor_huella, r.persona_id, r.proveedor_id, r.artista_id) on conflict (local_id, huella) do update set persona_id = excluded.persona_id, proveedor_id = excluded.proveedor_id, artista_id = excluded.artista_id; end if;
  end if;
  r.papel_id := privado.anotar_papel(r);
  update public.recibidos set estado = 'registrado', solo = false, por = auth.uid(), resuelto_en = now(), papel_id = r.papel_id, tipo = r.tipo, folio = r.folio, monto = r.monto, retencion = r.retencion, vence = r.vence, emisor = r.emisor, persona_id = r.persona_id, proveedor_id = r.proveedor_id, artista_id = r.artista_id, compra_id = r.compra_id, noche_id = r.noche_id where id = r.id;
  return r.papel_id;
end $$;
create function public.descartar_recibido(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.recibidos := privado.mi_recibido(p_id);
begin if r.estado = 'registrado' then raise exception 'Ya est\xE1 registrada. Primero devu\xE9lvela a revisar.'; end if; update public.recibidos set estado = 'descartado', por = auth.uid(), resuelto_en = now() where id = r.id; end $$;
/** Deshace: saca el documento que se hab\xEDa creado y la deja otra vez por revisar. */
create function public.volver_a_revisar(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.recibidos := privado.mi_recibido(p_id);
begin
  if exists (select 1 from public.papeles where id = r.papel_id and pagado is not null) then raise exception 'Ya figura como pagada. Si fue un error, quita la fecha de pago en Documentos.'; end if;
  update public.recibidos set estado = 'revisar', solo = false, papel_id = null, por = auth.uid(), resuelto_en = null, motivos = case when motivos = '{}' then array['Alguien pidi\xF3 revisarla otra vez.'] else motivos end where id = r.id;
  delete from public.papeles where id = r.papel_id;
end $$;
/** Los descartados se borran a los 90 d\xEDas, con su archivo. */
create function public.tarea_recibidos_por_borrar() returns text[] language sql volatile security definer set search_path = '' as $$
  with x as (delete from public.recibidos where estado = 'descartado' and resuelto_en < now() - interval '90 days' returning archivo) select coalesce(array_agg(archivo), '{}') from x where archivo is not null and not exists (select 1 from public.papeles p where p.archivo = x.archivo) $$;

-- Avisos: lo que qued\xF3 por revisar se junta con el resto.
do $$ declare d text; f regprocedure := 'public.vigilancia(uuid)'; de text := '    union all select ''planificar'','; begin
  d := pg_get_functiondef(f); if position(de in d) = 0 then raise exception 'No se pudo ajustar %', f; end if;
  execute replace(d, de, '    union all select x.area, 1, case count(*) when 1 then ''1 boleta o factura por revisar'' else count(*) || '' boletas y facturas por revisar'' end, string_agg(distinct nullif(x.emisor, ''''), '', ''), ''recibidos'', null, null
      from (select r.emisor, case when r.persona_id is not null then ''personal'' when r.artista_id is not null then ''artistas'' when r.proveedor_id is not null or r.tipo in (''boleta'',''factura'') then ''proveedores'' else ''papeles'' end as area from public.recibidos r where r.local_id = p_local and r.estado = ''revisar'') x group by x.area
' || de);
end $$;

revoke execute on function privado.llano(text), privado.anotar_papel(public.recibidos), privado.calza(public.recibidos), privado.reparos(public.recibidos), privado.mi_recibido(uuid) from public, anon, authenticated;
revoke execute on function public.mi_buzon(uuid, boolean), public.registrar_recibido(uuid, jsonb), public.descartar_recibido(uuid), public.volver_a_revisar(uuid), public.abrir_buzon(text), public.leer_con_ia(uuid, text, uuid), public.recibir_documento(uuid, jsonb), public.tarea_recibidos_por_borrar() from public, anon, authenticated;
grant execute on function public.mi_buzon(uuid, boolean), public.registrar_recibido(uuid, jsonb), public.descartar_recibido(uuid), public.volver_a_revisar(uuid) to authenticated;
grant execute on function public.abrir_buzon(text), public.leer_con_ia(uuid, text, uuid), public.recibir_documento(uuid, jsonb), public.tarea_recibidos_por_borrar() to service_role;

-- Eventos privados: solicitud y aprobaci\xF3n, socios, entrada para dos, lugar que se revela a la hora elegida y modo discreto.
-- El local decide qui\xE9n entra. La base cuida que quien no tiene acceso no vea ni el nombre real, ni el lugar, ni a las personas.

create or replace function privado.modulos() returns text[] language sql immutable set search_path = '' as $$
  select array['match','espejo','mesas','cortesias','privados','promos','instagram','inventario','personal','proveedores','artistas','papeles','planificar','asistente','conexiones','varios'] $$;
update public.clientes set modulos = array_append(modulos, 'privados') where 'privados' <> all (modulos);

alter table public.noches
  add column acceso text not null default 'abierto' check (acceso in ('abierto','solicitud','invitacion')), -- solicitud: se ve y se pide. invitacion: no aparece en la app
  add column nombre_publico text not null default '' check (length(nombre_publico) <= 80), -- lo que ve quien todav\xEDa no tiene acceso
  add column lugar text not null default '' check (length(lugar) <= 160), -- vac\xEDo: la direcci\xF3n del local
  add column lugar_zona text not null default '' check (length(lugar_zona) <= 80),
  add column lugar_desde timestamptz, -- vac\xEDo: la direcci\xF3n se ve siempre
  add column precio_dos int check (precio_dos >= 0), -- el total de las dos personas. vac\xEDo: no se ofrece
  add column discreta boolean not null default false,
  add constraint noches_dos_check check (precio_dos is null or precio_dos >= precio_entrada);
grant insert (acceso, nombre_publico, lugar, lugar_zona, lugar_desde, precio_dos, discreta), update (acceso, nombre_publico, lugar, lugar_zona, lugar_desde, precio_dos, discreta) on public.noches to authenticated;
create function privado.noche_privada() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.acceso <> 'abierto' or new.discreta or new.precio_dos is not null or new.lugar_desde is not null) and (tg_op = 'INSERT' or (new.acceso, new.discreta, new.precio_dos, new.lugar_desde) is distinct from (old.acceso, old.discreta, old.precio_dos, old.lugar_desde))
    then perform privado.exigir_modulo(new.local_id, 'privados'); end if;
  return new;
end $$;
create trigger noche_privada before insert or update on public.noches for each row execute function privado.noche_privada();

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(), noche_id uuid not null references public.noches on delete cascade, user_id uuid not null references auth.users on delete cascade,
  mensaje text not null default '' check (length(mensaje) <= 300), estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  resuelta_por uuid references auth.users on delete set null, resuelta_en timestamptz, creado timestamptz not null default now(), unique (noche_id, user_id));
create index on public.solicitudes (user_id);
create table public.socios (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, nombre text not null check (length(trim(nombre)) between 1 and 80), telefono text not null check (telefono ~ '^[0-9]{8,15}$'),
  descuento_pct int not null default 0 check (descuento_pct between 0 and 100), vence date, activo boolean not null default true, nota text not null default '' check (length(nota) <= 200), creado timestamptz not null default now(), unique (local_id, telefono));
create index on public.socios (telefono);
alter table public.solicitudes enable row level security; alter table public.socios enable row level security;
revoke all on public.solicitudes, public.socios from anon, authenticated; grant all on public.solicitudes, public.socios to service_role;
grant select, delete, insert (local_id, nombre, telefono, descuento_pct, vence, nota), update (nombre, telefono, descuento_pct, vence, activo, nota) on public.socios to authenticated;
create policy equipo on public.socios for all to authenticated using (privado.tiene_rol(local_id, 'admin', 'eventos', 'cortesias')) with check (privado.tiene_rol(local_id, 'admin', 'eventos', 'cortesias'));

alter table public.entradas add column para_dos boolean not null default false, add column codigo_dos uuid references public.codigos on delete set null,
  add column muestra text not null default 'nada' check (muestra in ('nada','perfil','fotos')), -- solo cuenta en una noche discreta
  drop constraint entradas_tipo_check, add constraint entradas_tipo_check check (tipo in ('General','Lista','Cortes\xEDa','Para dos','Miembro'));
create index on public.entradas (codigo_dos) where codigo_dos is not null;

create function privado.codigo_nuevo() returns text language plpgsql volatile security definer set search_path = '' as $$
declare letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; cod text;
begin
  loop
    b := extensions.gen_random_bytes(10); select string_agg(substr(letras, 1 + get_byte(b, i) % length(letras), 1), '') into cod from generate_series(0, 9) i;
    if not exists (select 1 from public.codigos where codigo = cod) then return cod; end if;
  end loop;
end $$;
/** Cuando la entrada para dos queda pagada, nace el c\xF3digo para la otra persona. */
create function privado.entrada_dos() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.para_dos and new.codigo_dos is null and new.estado = 'vigente' then
    insert into public.codigos (local_id, noche_id, codigo, nombre, tipo, cupo, de_mesa) select n.local_id, n.id, privado.codigo_nuevo(), 'Entrada para dos', 'cortesia', 1, true from public.noches n where n.id = new.noche_id returning id into new.codigo_dos;
  end if; return new;
end $$;
create trigger entrada_dos before insert or update on public.entradas for each row execute function privado.entrada_dos();

create function privado.socio(p_local uuid, p_user uuid) returns public.socios language sql stable security definer set search_path = '' as $$
  select s.* from public.socios s join auth.users u on u.phone = s.telefono join public.locales l on l.id = p_local where s.local_id = p_local and u.id = p_user and s.activo and (s.vence is null or s.vence >= (now() at time zone l.zona_horaria)::date) and privado.con_modulo(p_local, 'privados') $$;
/** \xBFPuede sacar entrada? Abierto: cualquiera. Privado: aprobadas, socias, en la lista, con invitaci\xF3n a su nombre o que ya la tienen. */
create function privado.entra(n public.noches, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select n.acceso = 'abierto' or u is not null and (exists (select 1 from public.solicitudes s where s.noche_id = n.id and s.user_id = u and s.estado = 'aprobada') or (privado.socio(n.local_id, u)).id is not null
    or exists (select 1 from public.invitados i join auth.users a on a.phone = i.telefono where i.noche_id = n.id and a.id = u)
    or exists (select 1 from public.codigo_usos s join public.codigos c on c.id = s.codigo_id where s.user_id = u and c.noche_id = n.id and c.tipo = 'cortesia')
    or exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = u and e.estado <> 'pendiente_pago')) $$;
/** \xBFLa ve en la app? La que es solo con invitaci\xF3n aparece reci\xE9n cuando llega con un c\xF3digo o enlace de esa noche. */
create function privado.la_ve(n public.noches, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select n.acceso <> 'invitacion' or privado.entra(n, u) or exists (select 1 from public.solicitudes s where s.noche_id = n.id and s.user_id = u) or exists (select 1 from public.codigo_usos s join public.codigos c on c.id = s.codigo_id where s.user_id = u and c.noche_id = n.id) $$;
/** C\xF3mo se presenta el evento a esta persona. */
create function privado.cara(n public.noches, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when n.nombre_publico = '' or privado.entra(n, u) then jsonb_build_object('nombre', n.nombre, 'imagen', n.imagen, 'descripcion', n.descripcion) else jsonb_build_object('nombre', n.nombre_publico, 'imagen', null, 'descripcion', '') end $$;
create function privado.lugar_de(n public.noches, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('direccion', case when not o.oculto then coalesce(nullif(n.lugar, ''), l.direccion) end, 'zona', nullif(n.lugar_zona, ''), 'oculto', o.oculto, 'desde', case when o.oculto then n.lugar_desde end)
  from public.locales l cross join lateral (select not privado.entra(n, u) or n.lugar_desde is not null and (now() < n.lugar_desde or not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = u and e.estado <> 'pendiente_pago')) as oculto) o where l.id = n.local_id $$;

-- Quien es socio tiene su rebaja sin c\xF3digo.
create or replace function privado.beneficio_entrada(p_user uuid, n public.noches) returns public.codigos language sql stable security definer set search_path = '' as $$
  select c.* from (
    select k.* from public.codigo_usos s join public.codigos k on k.id = s.codigo_id left join public.entradas e on e.id = s.entrada_id
      where s.user_id = p_user and k.local_id = n.local_id and k.aplica = 'entrada' and k.tipo <> 'enlace' and (k.noche_id is null or k.noche_id = n.id) and (s.entrada_id is null or e.noche_id = n.id) and privado.codigo_vale(k)
    union all select (jsonb_populate_record(null::public.codigos, jsonb_build_object('tipo', case s.descuento_pct when 100 then 'cortesia' else 'descuento' end, 'descuento_pct', s.descuento_pct))).* from privado.socio(n.local_id, p_user) s where s.descuento_pct > 0) c
  order by c.tipo = 'cortesia' desc, c.descuento_pct desc, c.id nulls first limit 1 $$;

/** El total para dos. Con cortes\xEDa o lista se paga solo la otra persona. */
create function privado.precio_para_dos(n public.noches, b public.codigos, p_lista boolean) returns int language sql immutable set search_path = '' as $$
  select case when p_lista or b.tipo = 'cortesia' then greatest(n.precio_dos - n.precio_entrada, 0) else privado.precio_con(b, n.precio_dos) end where n.precio_dos is not null $$;
create or replace function public.noches_disponibles() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(c.cara || jsonb_build_object(
      'id', n.id, 'local', l.nombre, 'local_id', l.id, 'local_codigo', l.codigo, 'direccion', g.lugar->'direccion', 'lugar', g.lugar, 'formato', privado.formato(l), 'instagram', l.instagram, 'sin_grabar', l.pista_sin_grabar or n.discreta,
      'abre', n.abre, 'cierra', n.cierra, 'precio_lista', n.precio_entrada, 'acceso', n.acceso, 'puede', c.puede, 'discreta', n.discreta, 'socio', (privado.socio(l.id, au.id)).id is not null,
      'solicitud', (select s.estado from public.solicitudes s where s.noche_id = n.id and s.user_id = au.id),
      'precio', case when inv.id is not null then 0 else privado.precio_con(b, n.precio_entrada) end, 'precio_dos', privado.precio_para_dos(n, b, inv.id is not null),
      'en_lista', inv.id is not null, 'cortesia', inv.id is null and coalesce((b).tipo = 'cortesia' and (b).id is not null, false),
      'descuento_pct', case when inv.id is null then coalesce((b).descuento_pct, 0) else 0 end) order by n.abre), '[]')
  from public.noches n join public.locales l on l.id = n.local_id
  left join auth.users au on au.id = privado.yo()
  left join public.invitados inv on inv.noche_id = n.id and inv.telefono = au.phone
  cross join lateral (select privado.beneficio_entrada(au.id, n) as b) x
  cross join lateral (select privado.cara(n, au.id) as cara, privado.entra(n, au.id) as puede) c
  cross join lateral (select privado.lugar_de(n, au.id) as lugar) g
  where n.cerrada_en is null and n.cierra > now() and n.publicada and privado.vende(l.id) and privado.la_ve(n, au.id)
    and not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = privado.yo() and e.estado <> 'pendiente_pago') $$;
drop function public.obtener_entrada(uuid);
create function public.obtener_entrada(p_noche uuid, p_dos boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; e public.entradas; lista boolean; precio int; pago uuid; c public.codigos; t text; dos boolean := coalesce(p_dos, false);
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada and privado.vende(local_id);
  if n.id is null or not privado.la_ve(n, u) then raise exception 'Esa noche ya no est\xE1 disponible.'; end if;
  if not privado.entra(n, u) then raise exception 'Para este evento primero pide acceso.'; end if;
  if dos and n.precio_dos is null then raise exception 'Este evento no tiene entrada para dos.'; end if;
  lista := exists (select 1 from public.invitados i join auth.users au on au.phone = i.telefono where i.noche_id = n.id and au.id = u);
  c := privado.beneficio_entrada(u, n); if lista then c := null; end if;
  precio := case when dos then privado.precio_para_dos(n, c, lista) when lista then 0 else privado.precio_con(c, n.precio_entrada) end;
  t := case when lista then 'Lista' when c.id is not null and exists (select 1 from public.entradas x where x.codigo_dos = c.id) or dos then 'Para dos' when c.tipo = 'cortesia' and c.id is null then 'Miembro' when c.tipo = 'cortesia' then 'Cortes\xEDa' else 'General' end;
  insert into public.entradas (noche_id, user_id, tipo, para_dos, estado)
    values (n.id, u, t, dos, case when precio = 0 then 'vigente' else 'pendiente_pago' end) on conflict (noche_id, user_id) do nothing;
  select * into e from public.entradas where noche_id = n.id and user_id = u for update;
  -- Queda anotado qu\xE9 c\xF3digo la trajo: el que rebaj\xF3 el precio y los enlaces de difusi\xF3n.
  update public.codigo_usos s set entrada_id = e.id from public.codigos k
    where k.id = s.codigo_id and s.user_id = u and s.entrada_id is null and k.local_id = n.local_id and k.aplica = 'entrada'
      and (k.id = c.id or (k.tipo = 'enlace' and (k.noche_id is null or k.noche_id = n.id))) and e.estado <> 'usada';
  if e.estado <> 'pendiente_pago' then return jsonb_build_object('entrada_id', e.id); end if;
  if precio = 0 then -- recibi\xF3 una cortes\xEDa despu\xE9s de intentar pagar
    update public.entradas set estado = 'vigente', tipo = t, para_dos = dos where id = e.id;
    return jsonb_build_object('entrada_id', e.id);
  end if;
  update public.entradas set tipo = t, para_dos = dos where id = e.id and (tipo, para_dos) is distinct from (t, dos); -- cambi\xF3 entre una y dos
  select id into pago from public.pagos where entrada_id = e.id and estado = 'pendiente' for update;
  if pago is null then
    insert into public.pagos (local_id, user_id, entrada_id, monto) values (n.local_id, u, e.id, precio) returning id into pago;
  else update public.pagos set monto = precio where id = pago; end if; -- el precio pudo cambiar desde el intento anterior
  return jsonb_build_object('entrada_id', e.id, 'pago_id', pago, 'monto', precio);
end $$;

create or replace function public.local_por_codigo(p_codigo text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('codigo', l.codigo, 'nombre', l.nombre, 'direccion', l.direccion, 'formato', privado.formato(l), 'instagram', l.instagram,
    'noches', (select coalesce(jsonb_agg(privado.cara(n, auth.uid()) || jsonb_build_object('id', n.id, 'abre', n.abre, 'cierra', n.cierra, 'precio', n.precio_entrada, 'acceso', n.acceso, 'zona', nullif(n.lugar_zona, '')) order by n.abre), '[]')
      from (select * from public.noches where local_id = l.id and cerrada_en is null and cierra > now() and publicada and acceso <> 'invitacion' and privado.vende(l.id) order by abre limit 6) n))
  from public.locales l where l.codigo = lower(trim(p_codigo)) $$;

-- Pedir acceso, responder y ver qui\xE9n espera.
create function public.pedir_acceso(p_noche uuid, p_mensaje text default '') returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); n public.noches; s public.solicitudes;
begin
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'Primero crea tu perfil.'; end if;
  select * into n from public.noches where id = p_noche and cerrada_en is null and cierra > now() and publicada and privado.vende(local_id);
  if n.id is null or not privado.la_ve(n, u) then raise exception 'Esa noche ya no est\xE1 disponible.'; end if;
  if privado.entra(n, u) then return 'aprobada'; end if;
  insert into public.solicitudes (noche_id, user_id, mensaje) values (n.id, u, left(trim(coalesce(p_mensaje, '')), 300)) on conflict (noche_id, user_id) do update set mensaje = case when public.solicitudes.estado = 'pendiente' then excluded.mensaje else public.solicitudes.mensaje end returning * into s;
  return s.estado;
end $$;
create function public.solicitudes_local(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_rol(p_local, 'admin', 'eventos', 'cortesias'); perform privado.exigir_modulo(p_local, 'privados');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'estado', s.estado, 'mensaje', s.mensaje, 'creado', s.creado, 'resuelta_en', s.resuelta_en, 'por', (select q.nombre from public.equipo q where q.local_id = p_local and q.user_id = s.resuelta_por), 'nombre', p.nombre, 'edad', privado.edad(p.nacimiento),
      'noche_id', n.id, 'noche', n.nombre, 'abre', n.abre, 'visitas', (select count(*) from public.entradas e join public.noches x on x.id = e.noche_id where x.local_id = p_local and e.user_id = s.user_id and e.estado = 'usada'), 'suspendido', privado.suspendido(p_local, s.user_id),
      'enlace', (select k.nombre from public.codigo_usos o join public.codigos k on k.id = o.codigo_id where o.user_id = s.user_id and k.local_id = p_local and k.tipo = 'enlace' and (k.noche_id is null or k.noche_id = n.id) order by o.creado desc limit 1),
      'entrada', (select e.estado from public.entradas e where e.noche_id = n.id and e.user_id = s.user_id)) order by s.estado = 'pendiente' desc, s.creado), '[]')
    from public.solicitudes s join public.noches n on n.id = s.noche_id join public.perfiles p on p.user_id = s.user_id where n.local_id = p_local and n.cerrada_en is null and n.cierra > now());
end $$;
create function public.responder_acceso(p_id uuid, p_aprobar boolean) returns void language plpgsql security definer set search_path = '' as $$
declare s public.solicitudes; n public.noches;
begin
  select * into s from public.solicitudes where id = p_id for update; select * into n from public.noches where id = s.noche_id;
  perform privado.exigir_rol(n.local_id, 'admin', 'eventos', 'cortesias'); perform privado.exigir_modulo(n.local_id, 'privados');
  if n.cerrada_en is not null or n.cierra <= now() then raise exception 'Ese evento ya termin\xF3.'; end if;
  if not p_aprobar and exists (select 1 from public.entradas where noche_id = n.id and user_id = s.user_id and estado <> 'pendiente_pago') then raise exception 'Esa persona ya tiene su entrada.'; end if;
  update public.solicitudes set estado = case when p_aprobar then 'aprobada' else 'rechazada' end, resuelta_por = auth.uid(), resuelta_en = now() where id = s.id;
end $$;

-- Modo discreto: nadie aparece hasta que lo elige, y puede aparecer sin fotos hasta el match.
create function privado.tapada(p_noche uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.noches n join public.entradas e on e.noche_id = n.id and e.user_id = p_user where n.id = p_noche and n.discreta and e.muestra <> 'fotos') $$;
create or replace function privado.falta_espejo(p_noche uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select not privado.con_modulo(l.id, 'match') or case when n.discreta then not exists (select 1 from public.entradas e where e.noche_id = n.id and e.user_id = p_user and e.muestra <> 'nada')
    else l.match_con_espejo and privado.con_modulo(l.id, 'espejo') and not exists (select 1 from public.fotos f where f.user_id = p_user and f.noche_id = p_noche and f.tipo = 'espejo' and f.retirada_en is null) end
  from public.noches n join public.locales l on l.id = n.local_id where n.id = p_noche $$;
create function public.aparecer(p_como text) returns void language plpgsql security definer set search_path = '' as $$
declare e public.entradas := privado.exigir_adentro();
begin
  if not exists (select 1 from public.noches where id = e.noche_id and discreta) then raise exception 'Esta noche no es discreta.'; end if;
  if p_como is null or p_como not in ('nada','perfil','fotos') then raise exception 'Elige c\xF3mo quieres aparecer.'; end if;
  update public.entradas set muestra = p_como where id = e.id;
end $$;

do $$ declare x text[]; d text; begin
  foreach x slice 1 in array array[
    ['privado.fotos_visibles(uuid,uuid,boolean)', 'and f.retirada_en is null', 'and f.retirada_en is null and (p_match or not privado.tapada(p_noche, p_dueno))'],
    ['privado.puede_ver_foto(text)', 'and privado.visible((privado.adentro(auth.uid())).noche_id, auth.uid(), f.user_id)', 'and privado.visible((privado.adentro(auth.uid())).noche_id, auth.uid(), f.user_id) and not privado.tapada((privado.adentro(auth.uid())).noche_id, f.user_id)'],
    ['privado.tarjeta(uuid,uuid,boolean)', 'from public.perfiles p where', 'from public.perfiles p cross join lateral (select coalesce((select n.discreta from public.noches n where n.id = p_noche), false) as discreta) x where'],
    ['privado.tarjeta(uuid,uuid,boolean)', '''ciudad'', p.ciudad, ''trabajo'', p.trabajo', '''ciudad'', case when p_match or not x.discreta then p.ciudad end, ''trabajo'', case when p_match or not x.discreta then p.trabajo end'],
    ['public.espejo_iniciar(text)', 'if e.estado <> ''usada''', 'if n.discreta then raise exception ''Esta noche es discreta: el espejo no se usa.''; end if; if e.estado <> ''usada'''],
    ['public.reservar_mesa(uuid,uuid,integer,text,text)', 'if n.id is null then', 'if n.id is null or not privado.entra(n, u) then'],
    ['public.mis_mesas()', 'where n.publicada and', 'where privado.entra(n, privado.yo()) and n.publicada and'],
    ['public.mesas_noche(uuid)', 'where n.id = p_noche and', 'where n.id = p_noche and privado.entra(n, privado.yo()) and'],
    ['public.cartel_noche(uuid)', 'and n.publicada', 'and n.publicada and (n.nombre_publico = '''' or privado.entra(n, auth.uid()))'],
    ['privado.ver_codigo_base(text)', '''direccion'', l.direccion', '''direccion'', (select case when x.id is null then l.direccion else privado.lugar_de(x, auth.uid())->>''direccion'' end from (select 1) z left join public.noches x on x.id = c.noche_id)'],
    ['privado.ver_codigo_base(text)', 'jsonb_build_object(''nombre'', n.nombre, ''abre'', n.abre, ''cierra'', n.cierra, ''imagen'', n.imagen, ''descripcion'', n.descripcion)', '(case when c.tipo = ''cortesia'' then jsonb_build_object(''nombre'', n.nombre, ''imagen'', n.imagen, ''descripcion'', n.descripcion) else privado.cara(n, auth.uid()) end) || jsonb_build_object(''id'', n.id, ''abre'', n.abre, ''cierra'', n.cierra, ''acceso'', n.acceso, ''zona'', nullif(n.lugar_zona, ''''))'],
    ['privado.ver_codigo_base(text)', '''mesa'', (select', '''dos'', (select p.nombre from public.entradas e join public.perfiles p on p.user_id = e.user_id where e.codigo_dos = c.id), ''mesa'', (select'],
    ['public.ver_codigo(text)', '''direccion'', l.direccion', '''direccion'', privado.lugar_de(n, auth.uid())->''direccion'''],
    ['public.mi_noche()', 'from (select privado.mi_noche_base() as b) x', 'from (select y.b, e.muestra, (select jsonb_build_object(''codigo'', k.codigo, ''nombre'', (select p.nombre from public.codigo_usos s join public.perfiles p on p.user_id = s.user_id where s.codigo_id = k.id limit 1)) from public.codigos k where k.id = e.codigo_dos) as dos from (select privado.mi_noche_base() as b) y left join public.entradas e on e.id = (y.b->>''entrada_id'')::uuid) x'],
    ['public.mi_noche()', '''instagram'', l.instagram', '''lugar'', case when n.id is not null then privado.lugar_de(n, auth.uid()) end, ''discreta'', coalesce(n.discreta, false), ''muestra'', x.muestra, ''dos'', x.dos, ''instagram'', l.instagram'],
    ['public.mi_noche()', 'l.match_con_espejo and privado.con_modulo(l.id, ''espejo'')', 'l.match_con_espejo and not n.discreta and privado.con_modulo(l.id, ''espejo'')'],
    ['public.mi_noche()', '''con_espejo'', l.id is null or privado.con_modulo(l.id, ''espejo'')', '''con_espejo'', l.id is null or not n.discreta and privado.con_modulo(l.id, ''espejo'')'],
    ['public.mi_noche()', '''sin_grabar'', coalesce(l.pista_sin_grabar, false)', '''sin_grabar'', coalesce(l.pista_sin_grabar or n.discreta, false)'],
    ['public.codigos_local(uuid)', '''noche'', n.nombre', '''noche'', n.nombre, ''noche_publica'', coalesce(nullif(n.nombre_publico, ''''), n.nombre)'],
    ['public.tarea_cerrar_vencidas()', 'delete from privado.espejo_sesiones', 'delete from public.solicitudes s using public.noches x where x.id = s.noche_id and x.cierra < now() - interval ''30 days''; delete from privado.espejo_sesiones'],
    ['public.vigilancia(uuid)', '    union all select ''planificar'',', '    union all select ''eventos'', 1, case count(*) when 1 then ''1 persona espera respuesta: '' else count(*) || '' personas esperan respuesta: '' end || n.nombre, ''Pidieron acceso al evento'', ''accesos'', n.id, (min(n.abre) at time zone privado.zona(p_local))::date
      from public.solicitudes s join public.noches n on n.id = s.noche_id where n.local_id = p_local and s.estado = ''pendiente'' and n.cerrada_en is null and n.cierra > now() and privado.con_modulo(p_local, ''privados'') group by n.id
    union all select ''planificar'',']] loop
    d := pg_get_functiondef(x[1]::regprocedure);
    if position(x[2] in d) = 0 then raise exception 'No se pudo ajustar %: %', x[1], left(x[2], 60); end if;
    execute replace(d, x[2], x[3]);
  end loop;
end $$;

revoke execute on function privado.noche_privada(), privado.codigo_nuevo(), privado.entrada_dos(), privado.socio(uuid, uuid), privado.entra(public.noches, uuid), privado.la_ve(public.noches, uuid), privado.cara(public.noches, uuid), privado.lugar_de(public.noches, uuid), privado.precio_para_dos(public.noches, public.codigos, boolean), privado.tapada(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.obtener_entrada(uuid, boolean), public.pedir_acceso(uuid, text), public.solicitudes_local(uuid), public.responder_acceso(uuid, boolean), public.aparecer(text) from public, anon;
grant execute on function public.obtener_entrada(uuid, boolean), public.pedir_acceso(uuid, text), public.solicitudes_local(uuid), public.responder_acceso(uuid, boolean), public.aparecer(text) to authenticated;

-- Desvelo \xB7 Instagram del local: mensajes y comentarios por responder, y cu\xE1nto vendi\xF3 cada publicaci\xF3n.
create table public.insta_cuentas ( -- la llave va cifrada: solo la abre el servidor
  local_id uuid primary key references public.locales on delete cascade, ig_id text not null unique, usuario text not null check (length(usuario) between 1 and 60), llave text not null,
  vence timestamptz not null, conectada timestamptz not null default now(), medido timestamptz, aviso text not null default '' check (length(aviso) <= 200));
create table public.insta_publicaciones (
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, ref text, -- vac\xEDa si se anot\xF3 a mano
  tipo text not null check (tipo in ('historia','publicacion','video')), texto text not null default '' check (length(texto) <= 2200), enlace text check (enlace ~ '^https://(www\\.)?instagram\\.com/'),
  creada timestamptz not null default now(), codigo_id uuid unique references public.codigos on delete set null, -- un enlace mide una sola publicaci\xF3n
  vistas int, alcance int, likes int, comentarios int, compartidas int, guardadas int, medida timestamptz, unique (local_id, ref));
create table public.insta_mensajes ( -- una tarjeta por persona que espera, aunque haya escrito varias veces
  id uuid primary key default gen_random_uuid(), local_id uuid not null references public.locales on delete cascade, refs text[] not null, tipo text not null check (tipo in ('mensaje','comentario')),
  de_id text not null, de text not null default '' check (length(de) <= 60), texto text not null check (length(texto) between 1 and 4000), publicacion_id uuid references public.insta_publicaciones on delete set null,
  creado timestamptz not null default now(), ultimo timestamptz not null default now(),
  clase text not null default 'dudoso' check (clase in ('grave','compra','duda','reclamo','celebra','dudoso')), tema text not null default 'otro' check (tema in ('entrada','horario','mesas','musica','ambiente','precios','trato','fila','lugar','edad','otro')),
  favor smallint not null default 0 check (favor between -1 and 1), lectura text not null default 'reglas' check (lectura in ('reglas','ia','persona')), propuesta text not null default '' check (length(propuesta) <= 900),
  estado text not null default 'pendiente' check (estado in ('pendiente','enviando','respondido','archivado')), respuesta text check (length(respuesta) <= 900), por uuid references auth.users on delete set null, resuelto_en timestamptz);
create index on public.insta_mensajes (local_id, estado, ultimo); create index on public.insta_mensajes using gin (refs); create index on public.insta_mensajes (publicacion_id); create index on public.insta_publicaciones (local_id, creada desc);
alter table public.insta_cuentas enable row level security; alter table public.insta_publicaciones enable row level security; alter table public.insta_mensajes enable row level security; -- sin reglas: todo pasa por las funciones
revoke all on public.insta_cuentas, public.insta_publicaciones, public.insta_mensajes from anon, authenticated;
grant all on public.insta_cuentas, public.insta_publicaciones, public.insta_mensajes to service_role;

create function privado.exigir_insta(p_local uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin perform privado.exigir_rol(p_local, 'admin', 'instagram'); perform privado.exigir_modulo(p_local, 'instagram'); end $$;

-- Lo que llega de Instagram. Lo llama el servidor despu\xE9s de comprobar la firma. Repetir un aviso no duplica nada.
create function public.insta_recibir(p_ig text, p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.insta_cuentas; m public.insta_mensajes; v_ref text := p->>'ref'; v_texto text := left(trim(coalesce(p->>'texto', '')), 2000); v_cuando timestamptz := least(coalesce((p->>'creado')::timestamptz, now()), now());
begin
  select * into c from public.insta_cuentas where ig_id = p_ig for update; -- en fila: dos avisos juntos no abren dos tarjetas
  if c.local_id is null or not privado.con_modulo(c.local_id, 'instagram') or v_texto = '' or coalesce(v_ref, '') = '' or p->>'de_id' = p_ig then return null; end if;
  if exists (select 1 from public.insta_mensajes where local_id = c.local_id and refs @> array[v_ref]) then return null; end if;
  if p->>'tipo' = 'mensaje' then select * into m from public.insta_mensajes where local_id = c.local_id and tipo = 'mensaje' and de_id = p->>'de_id' and estado = 'pendiente' limit 1; end if;
  if m.id is not null then
    update public.insta_mensajes set refs = refs || v_ref, texto = right(texto || E'\\n' || v_texto, 4000), ultimo = greatest(ultimo, v_cuando), propuesta = '',
      clase = case when m.clase = 'grave' then 'grave' when p->>'clase' = 'dudoso' or lectura = 'persona' and p->>'clase' <> 'grave' then clase else p->>'clase' end, tema = case when p->>'tema' = 'otro' then tema else p->>'tema' end,
      lectura = case when lectura = 'ia' then 'reglas' else lectura end where id = m.id;
    return m.id;
  end if;
  insert into public.insta_mensajes (local_id, refs, tipo, de_id, de, texto, publicacion_id, creado, ultimo, clase, tema, favor)
    values (c.local_id, array[v_ref], p->>'tipo', p->>'de_id', left(coalesce(p->>'de', ''), 60), v_texto, (select id from public.insta_publicaciones where local_id = c.local_id and ref = p->>'publicacion'), v_cuando, v_cuando, coalesce(p->>'clase', 'dudoso'), coalesce(p->>'tema', 'otro'), coalesce((p->>'favor')::smallint, 0)) returning id into m.id;
  return m.id;
end $$;
-- El local contest\xF3 desde la app de Instagram, o la persona borr\xF3 su mensaje.
create function public.insta_eco(p_ig text, p_de text, p_texto text) returns void language sql security definer set search_path = '' as $$
  update public.insta_mensajes m set estado = 'respondido', respuesta = left(coalesce(nullif(trim(p_texto), ''), 'Respondido en Instagram'), 900), resuelto_en = now() from public.insta_cuentas c where c.ig_id = p_ig and m.local_id = c.local_id and m.tipo = 'mensaje' and m.de_id = p_de and m.estado in ('pendiente','enviando') $$;
create function public.insta_borrar(p_ig text, p_ref text) returns void language sql security definer set search_path = '' as $$
  delete from public.insta_mensajes m using public.insta_cuentas c where c.ig_id = p_ig and m.local_id = c.local_id and m.refs @> array[p_ref] $$;

-- Lo grave lo contesta solo administraci\xF3n. Un mensaje se puede contestar hasta 24 horas despu\xE9s; un comentario, siempre.
create function public.insta_tomar(p_id uuid, p_texto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.insta_mensajes; t text := trim(coalesce(p_texto, ''));
begin
  select * into m from public.insta_mensajes where id = p_id for update; if m.id is null then raise exception 'Ese mensaje ya no est\xE1.'; end if;
  perform privado.exigir_insta(m.local_id);
  if m.clase = 'grave' then perform privado.exigir_rol(m.local_id, 'admin'); end if;
  if m.estado <> 'pendiente' then raise exception 'Alguien ya respondi\xF3 este mensaje.'; end if;
  if length(t) not between 1 and 900 then raise exception 'Escribe una respuesta de hasta 900 letras.'; end if;
  if m.tipo = 'mensaje' and m.ultimo < now() - interval '24 hours' then raise exception 'Pasaron m\xE1s de 24 horas. Instagram pide contestar desde su app.'; end if;
  update public.insta_mensajes set estado = 'enviando', respuesta = t, por = auth.uid(), resuelto_en = now() where id = m.id;
  return jsonb_build_object('local', m.local_id, 'tipo', m.tipo, 'de', m.de_id, 'ref', m.refs[array_upper(m.refs, 1)]);
end $$;
create function public.insta_cerrar(p_id uuid, p_bien boolean) returns void language sql security definer set search_path = '' as $$
  update public.insta_mensajes set estado = case when p_bien then 'respondido' else 'pendiente' end, por = case when p_bien then por end, resuelto_en = case when p_bien then now() end, respuesta = case when p_bien then respuesta end where id = p_id and estado = 'enviando' $$;
create function public.insta_cambiar(p_id uuid, p_clase text default null, p_archivar boolean default null) returns void language plpgsql security definer set search_path = '' as $$
declare m public.insta_mensajes;
begin
  select * into m from public.insta_mensajes where id = p_id for update; if m.id is null then raise exception 'Ese mensaje ya no est\xE1.'; end if;
  perform privado.exigir_insta(m.local_id);
  if m.clase = 'grave' then perform privado.exigir_rol(m.local_id, 'admin'); end if; -- quitarle lo grave a un aviso lo decide administraci\xF3n
  if p_clase is not null then update public.insta_mensajes set clase = p_clase, lectura = 'persona', propuesta = '' where id = m.id; end if;
  if p_archivar and m.estado = 'pendiente' then update public.insta_mensajes set estado = 'archivado', por = auth.uid(), resuelto_en = now() where id = m.id;
  elsif p_archivar is false and m.estado = 'archivado' then update public.insta_mensajes set estado = 'pendiente', por = null, resuelto_en = null where id = m.id; end if;
end $$;

-- Una publicaci\xF3n anotada a mano, con su propio enlace. Sirve aunque el local no conecte su cuenta.
create function public.insta_anotar(p_local uuid, p_tipo text, p_texto text, p_noche uuid) returns text language plpgsql security definer set search_path = '' as $$
declare k public.codigos; n public.noches;
begin
  perform privado.exigir_insta(p_local); select * into n from public.noches where id = p_noche and local_id = p_local; if n.id is null then raise exception 'Elige un evento de este local.'; end if;
  if length(trim(coalesce(p_texto, ''))) not between 1 and 200 then raise exception 'Ponle un nombre corto, para reconocerla.'; end if;
  insert into public.codigos (local_id, noche_id, codigo, nombre, tipo, cupo) values (p_local, p_noche, privado.codigo_nuevo(), left('Instagram: ' || trim(p_texto), 60), 'enlace', 5000) returning * into k;
  insert into public.insta_publicaciones (local_id, tipo, texto, codigo_id) values (p_local, p_tipo, trim(p_texto), k.id); return k.codigo;
end $$;
create function public.insta_medir(p_id uuid, p_codigo uuid default null, p_borrar boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare p public.insta_publicaciones;
begin
  select * into p from public.insta_publicaciones where id = p_id for update; if p.id is null then raise exception 'Esa publicaci\xF3n ya no est\xE1.'; end if; perform privado.exigir_insta(p.local_id);
  if p_borrar then if p.ref is not null then raise exception 'Las que vienen de Instagram se borran en Instagram.'; end if; delete from public.insta_publicaciones where id = p.id; return; end if;
  if p_codigo is not null and not exists (select 1 from public.codigos where id = p_codigo and local_id = p.local_id and tipo = 'enlace') then raise exception 'Ese enlace no es de este local.'; end if;
  update public.insta_publicaciones set codigo_id = null where codigo_id = p_codigo and id <> p.id and ref is null and texto <> ''; -- si se hab\xEDa anotado a mano, el enlace pasa a la verdadera
  update public.insta_publicaciones set codigo_id = p_codigo where id = p.id;
exception when unique_violation then raise exception 'Ese enlace ya mide otra publicaci\xF3n.';
end $$;

create function public.redes_local(p_local uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare jefe boolean := privado.tiene_rol(p_local, 'admin'); plata boolean := privado.tiene_rol(p_local, 'admin', 'numeros');
begin
  perform privado.exigir_insta(p_local);
  return jsonb_build_object('jefe', jefe,
    'cuenta', (select jsonb_build_object('usuario', usuario, 'medido', medido, 'aviso', aviso, 'vence', vence) from public.insta_cuentas where local_id = p_local),
    'mensajes', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'de', m.de, 'texto', m.texto, 'creado', m.creado, 'ultimo', m.ultimo, 'clase', m.clase, 'tema', m.tema, 'favor', m.favor, 'lectura', m.lectura, 'propuesta', m.propuesta, 'estado', m.estado, 'respuesta', m.respuesta, 'resuelto', m.resuelto_en,
        'por', (select e.nombre from public.equipo e where e.user_id = m.por and e.local_id = p_local limit 1), 'publicacion', (select left(p.texto, 80) from public.insta_publicaciones p where p.id = m.publicacion_id)) order by m.clase <> 'grave', m.creado), '[]')
      from (select * from public.insta_mensajes x where x.local_id = p_local and (x.estado in ('pendiente','enviando') or x.id in (select y.id from public.insta_mensajes y where y.local_id = p_local and y.estado in ('respondido','archivado') order by y.resuelto_en desc limit 40)) order by x.creado desc limit 300) m),
    'publicaciones', (select coalesce(jsonb_agg(to_jsonb(p) - 'local_id' || jsonb_build_object('codigo', c.codigo, 'evento', n.nombre, 'usos', v.usos, 'entradas', v.entradas, 'entraron', v.entraron, 'venta', v.venta, 'barra', case when plata then v.barra end) order by p.creada desc), '[]')
      from (select * from public.insta_publicaciones where local_id = p_local order by creada desc limit 60) p left join public.codigos c on c.id = p.codigo_id left join public.noches n on n.id = c.noche_id
      left join lateral (select count(*) as usos, count(*) filter (where e.estado in ('vigente','usada')) as entradas, count(*) filter (where e.estado = 'usada') as entraron,
          coalesce(sum((select sum(g.monto) from public.pagos g where g.entrada_id = e.id and g.estado = 'pagado')), 0) as venta,
          coalesce(sum((select sum(g.monto) from public.pagos g join public.pedidos o on o.id = g.pedido_id where e.estado = 'usada' and o.noche_id = e.noche_id and o.comprador = e.user_id and g.estado = 'pagado')), 0) as barra
        from public.codigo_usos s left join public.entradas e on e.id = s.entrada_id where s.codigo_id = c.id) v on c.id is not null),
    'enlaces', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'codigo', c.codigo, 'nombre', c.nombre, 'evento', n.nombre) order by c.creado desc), '[]') from public.codigos c left join public.noches n on n.id = c.noche_id where c.local_id = p_local and c.tipo = 'enlace' and not c.de_mesa),
    'temas', case when jefe then (select coalesce(jsonb_agg(jsonb_build_object('tema', t.tema, 'bien', t.bien, 'mal', t.mal, 'total', t.total) order by t.mal desc, t.total desc), '[]') from
      (select tema, count(*) filter (where favor > 0) as bien, count(*) filter (where favor < 0) as mal, count(*) as total from public.insta_mensajes where local_id = p_local and creado > now() - interval '30 days' and tema <> 'otro' group by tema) t) end,
    'tiempos', (select jsonb_build_object('respondidos', count(*), 'horas', round((extract(epoch from percentile_cont(0.5) within group (order by resuelto_en - creado)) / 3600)::numeric, 1)) from public.insta_mensajes where local_id = p_local and estado = 'respondido' and creado > now() - interval '30 days'));
end $$;
-- Los mensajes de un tema, para leer lo que hay detr\xE1s de cada n\xFAmero. Solo administraci\xF3n.
create function public.insta_tema(p_local uuid, p_tema text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_insta(p_local); perform privado.exigir_rol(p_local, 'admin');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'de', de, 'texto', texto, 'creado', creado, 'clase', clase, 'favor', favor) order by creado desc), '[]') from (select * from public.insta_mensajes where local_id = p_local and tema = p_tema and creado > now() - interval '30 days' order by creado desc limit 60) x);
end $$;
-- El asistente lee de una vez todo lo que espera: cuenta como una sola consulta. Sin que nadie lo pida, solo con la cuenta de inteligencia artificial del propio local.
create function public.insta_por_leer(p_local uuid, p_user uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb; l jsonb;
begin
  if not privado.con_modulo(p_local, 'asistente') or not privado.con_modulo(p_local, 'instagram') then return jsonb_build_object('puede', false); end if;
  perform 1 from public.locales where grupo = (select grupo from public.locales where id = p_local) order by id for update; c := privado.ia_cupo(p_local);
  if not (c->>'propia')::boolean and (p_user is null or (c->>'usadas')::int >= (c->>'tope')::int) then return jsonb_build_object('puede', false); end if;
  select jsonb_agg(jsonb_build_object('id', x.id, 'tipo', x.tipo, 'texto', left(x.texto, 1200))) into l from (select * from public.insta_mensajes where local_id = p_local and estado = 'pendiente' and lectura = 'reglas' order by ultimo desc limit 30) x;
  if l is null then return jsonb_build_object('puede', false, 'nada', true); end if;
  insert into public.ia_usos (local_id, user_id) values (p_local, p_user); return jsonb_build_object('puede', true, 'grupo', c->>'grupo', 'propia', c->'propia', 'mensajes', l);
end $$;
-- La lectura del asistente no pisa lo que corrigi\xF3 una persona ni baja algo que ya se marc\xF3 grave.
create function public.insta_leidos(p_local uuid, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.insta_mensajes m set clase = case when m.clase = 'grave' then 'grave' else x.clase end, tema = x.tema, favor = x.favor, propuesta = case when m.clase = 'grave' or x.clase = 'grave' then '' else left(x.propuesta, 900) end, lectura = 'ia'
    from jsonb_to_recordset(p) as x(id uuid, clase text, tema text, favor smallint, propuesta text) where m.id = x.id and m.local_id = p_local and m.lectura = 'reglas' and m.estado = 'pendiente';
  get diagnostics n = row_count; return n;
end $$;
create function public.insta_desconectar(p_local uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.exigir_rol(p_local, 'admin'); delete from public.insta_mensajes where local_id = p_local; delete from public.insta_cuentas where local_id = p_local; end $$;
create function public.con_instagram(p_local uuid) returns boolean language sql stable security definer set search_path = '' as $$ select privado.con_modulo(p_local, 'instagram') $$;
-- Cada hora: qu\xE9 cuentas toca medir. Los mensajes resueltos se borran a los 90 d\xEDas y los olvidados a los 180.
create function public.tarea_instagram() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from public.insta_mensajes where estado in ('respondido','archivado') and resuelto_en < now() - interval '90 days' or creado < now() - interval '180 days';
  update public.insta_mensajes set estado = 'pendiente', por = null, respuesta = null, resuelto_en = null where estado = 'enviando' and resuelto_en < now() - interval '10 minutes';
  return (select coalesce(jsonb_agg(jsonb_build_object('local', x.local_id, 'ig', x.ig_id, 'llave', x.llave, 'renovar', x.vence < now() + interval '20 days' and x.conectada < now() - interval '1 day')), '[]')
    from (select * from public.insta_cuentas where vence > now() and (medido is null or medido < now() - interval '1 hour') and privado.con_modulo(local_id, 'instagram') order by medido nulls first limit 10) x);
end $$;

-- \xABPor revisar\xBB avisa lo grave a administraci\xF3n, y lo que lleva horas esperando a quien contesta.
do $$ declare d text := pg_get_functiondef('public.vigilancia(uuid)'::regprocedure); r text[];
begin
  foreach r slice 1 in array array[
    ['''artistas'', ''planificar'', ''inventario'') then raise', '''artistas'', ''planificar'', ''inventario'', ''eventos'', ''instagram'') then raise'],
    ['    union all select ''planificar'', case when min(n.abre)', '    union all select case when m.clase = ''grave'' then ''admin'' else ''instagram'' end, case when m.clase = ''grave'' then 1 else 2 end, case when m.clase = ''grave'' then case count(*) when 1 then ''1 mensaje grave en Instagram'' else count(*) || '' mensajes graves en Instagram'' end when count(*) = 1 then ''1 mensaje de Instagram espera respuesta'' else count(*) || '' mensajes de Instagram esperan respuesta'' end,
        case when m.clase = ''grave'' then ''L\xE9elo y contesta t\xFA'' else ''El m\xE1s antiguo lleva '' || floor(extract(epoch from now() - min(m.creado)) / 3600) || '' horas'' end, ''instagram'', null, null
      from (select creado, case when clase = ''grave'' then clase end as clase from public.insta_mensajes where local_id = p_local and estado = ''pendiente'' and (clase = ''grave'' or clase <> ''celebra'' and creado < now() - interval ''6 hours'')) m where privado.con_modulo(p_local, ''instagram'') group by m.clase
    union all select ''planificar'', case when min(n.abre)']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]);
  end loop; execute d;
end $$;

revoke execute on function privado.exigir_insta(uuid), public.insta_recibir(text, jsonb), public.insta_eco(text, text, text), public.insta_borrar(text, text), public.insta_tomar(uuid, text), public.insta_cerrar(uuid, boolean), public.insta_cambiar(uuid, text, boolean), public.insta_anotar(uuid, text, text, uuid), public.insta_medir(uuid, uuid, boolean),
  public.redes_local(uuid), public.insta_tema(uuid, text), public.insta_por_leer(uuid, uuid), public.insta_leidos(uuid, jsonb), public.insta_desconectar(uuid), public.con_instagram(uuid), public.tarea_instagram() from public, anon, authenticated;
grant execute on function public.insta_tomar(uuid, text), public.insta_cambiar(uuid, text, boolean), public.insta_anotar(uuid, text, text, uuid), public.insta_medir(uuid, uuid, boolean), public.redes_local(uuid), public.insta_tema(uuid, text), public.insta_desconectar(uuid) to authenticated;
grant execute on function public.insta_recibir(text, jsonb), public.insta_eco(text, text, text), public.insta_borrar(text, text), public.insta_cerrar(uuid, boolean), public.insta_por_leer(uuid, uuid), public.insta_leidos(uuid, jsonb), public.con_instagram(uuid), public.tarea_instagram() to service_role;

-- Lo que pasa una noche con gente real: rechazos, salidas y regresos, retiros sin c\xF3digo, errores que se deshacen y datos que se borran a tiempo.

-- 1. Puerta: rechazos con memoria, salidas y regresos ---------------------------------------------
alter table public.entradas add column salio_en timestamptz, add column alcohol_en timestamptz, add column alcohol_por uuid references auth.users on delete set null;
alter table public.boletos add column salio_en timestamptz;
alter table public.rechazos_puerta alter column entrada_id drop not null, add column boleto_id uuid references public.boletos on delete cascade, add check (num_nonnulls(entrada_id, boleto_id) = 1);
create index on public.rechazos_puerta (boleto_id);
alter table public.conteo_puerta drop constraint conteo_puerta_delta_check, add constraint conteo_puerta_delta_check check (delta <> 0 and abs(delta) <= 50);
create table public.salidas_puerta (id bigint generated always as identity primary key, noche_id uuid not null references public.noches on delete cascade, delta int not null check (delta <> 0 and abs(delta) <= 50), por uuid references auth.users on delete set null, creado timestamptz not null default now());
create index on public.salidas_puerta (noche_id);
alter table public.salidas_puerta enable row level security; -- solo se toca con puerta_salidas()

create function privado.fuera(p_noche uuid) returns int language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.entradas where noche_id = p_noche and estado = 'usada' and salio_en is not null)::int
    + (select count(*) from public.boletos b left join public.entradas e on e.id = b.entrada_id where b.noche_id = p_noche and b.salio_en is not null and not b.anulado and e.estado is distinct from 'usada')::int
    + (select coalesce(sum(delta), 0) from public.salidas_puerta where noche_id = p_noche)::int;
$$;
/** Cu\xE1ntas personas hay ahora: las que entraron menos las que salieron. */
create function privado.dentro(p_noche uuid) returns int language sql stable security definer set search_path = '' as $$
  select greatest(privado.con_app(p_noche) + privado.sin_app(p_noche) - privado.fuera(p_noche), 0);
$$;
create function privado.rechazo_de(p_entrada uuid, p_boleto uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('motivo', r.motivo, 'cuando', r.creado) from public.rechazos_puerta r where r.entrada_id = p_entrada or r.boleto_id = p_boleto order by r.creado desc limit 1;
$$;

create or replace function privado.adentro(p_user uuid) returns public.entradas language sql stable security definer set search_path = '' as $$
  select e.* from public.entradas e join public.noches n on n.id = e.noche_id
  where e.user_id = p_user and e.estado = 'usada' and e.salio_en is null and privado.vigente(n)
  order by e.ingreso_en desc limit 1;
$$;

do $$ declare d text; r text[];
begin
  d := pg_get_functiondef('privado.visible(uuid,uuid,uuid)'::regprocedure);
  foreach r slice 1 in array array[['em.estado = ''usada''', 'em.estado = ''usada'' and em.salio_en is null'], ['eo.estado = ''usada''', 'eo.estado = ''usada'' and eo.salio_en is null']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.mi_noche_base()'::regprocedure);
  foreach r slice 1 in array array[['adentro := e.estado = ''usada'' and', 'adentro := e.estado = ''usada'' and e.salio_en is null and'], ['''adentro'', adentro,', '''adentro'', adentro, ''salio_en'', e.salio_en,']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.puerta_estado_base(uuid)'::regprocedure);
  foreach r slice 1 in array array[['''sin_app'', privado.sin_app(n.id),', '''sin_app'', privado.sin_app(n.id), ''adentro'', privado.dentro(n.id), ''fuera'', privado.fuera(n.id), ''fuera_sin_app'', (select coalesce(sum(delta), 0) from public.salidas_puerta where noche_id = n.id),']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.resumen_noche(uuid)'::regprocedure);
  foreach r slice 1 in array array[['return privado.metricas(n) || jsonb_build_object(', 'return privado.metricas(n) || jsonb_build_object(''adentro'', privado.dentro(n.id), ''fuera'', privado.fuera(n.id), ''rechazos'', (select coalesce(jsonb_agg(jsonb_build_object(''motivo'', x.motivo, ''n'', x.n) order by x.n desc, x.motivo), ''[]'') from (select q.motivo, count(*) as n from public.rechazos_puerta q left join public.entradas e on e.id = q.entrada_id left join public.boletos b on b.id = q.boleto_id where n.id in (e.noche_id, b.noche_id) group by 1) x),']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.mis_locales()'::regprocedure);
  foreach r slice 1 in array array[['''adentro'', privado.con_app(h.id) + privado.sin_app(h.id)', '''adentro'', privado.dentro(h.id)']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.ventanilla_estado(uuid)'::regprocedure);
  foreach r slice 1 in array array[['case when privado.vigente(n) then privado.con_app(n.id) + privado.sin_app(n.id) end', 'case when privado.vigente(n) then privado.dentro(n.id) end']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.ventanilla_vender(uuid,uuid,integer,integer,text,uuid,boolean,text)'::regprocedure);
  foreach r slice 1 in array array[['privado.con_app(n.id) + privado.sin_app(n.id))', 'privado.dentro(n.id))']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.mover_receta(uuid,integer)'::regprocedure);
  foreach r slice 1 in array array[['Venta manual anulada', 'Entrega o venta anulada']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  -- La edad se comprueba tambi\xE9n en la base: la pantalla sola no basta.
  d := pg_get_functiondef('privado.puerta_confirmar_base(uuid)'::regprocedure);
  foreach r slice 1 in array array[['  dentro := privado.con_app(n.id) + privado.sin_app(n.id);' || chr(10), '  if exists (select 1 from public.perfiles where user_id = e.user_id and nacimiento > (now() at time zone l.zona_horaria)::date - make_interval(years => l.edad_entrada)) then raise exception ''No cumple % a\xF1os. No puede entrar.'', l.edad_entrada; end if;' || chr(10)], ['dentro int; ', ''], ['''ingresados'', privado.con_app(n.id) + privado.sin_app(n.id)', '''ingresados'', privado.dentro(n.id)']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('privado.puerta_escanear_base(text)'::regprocedure);
  foreach r slice 1 in array array[['    raise exception ''Esta entrada ya se us\xF3 a las %.'', to_char(e.ingreso_en at time zone privado.zona(n.local_id), ''HH24:MI'');', '    return jsonb_build_object(''usada'', true, ''entrada_id'', e.id, ''ingreso_en'', e.ingreso_en, ''salio_en'', e.salio_en, ''nombre'', (select nombre from public.perfiles where user_id = e.user_id), ''nacimiento'', (select nacimiento from public.perfiles where user_id = e.user_id), ''suspendido'', privado.suspendido(n.local_id, e.user_id));'],
    ['''ya_entro'', (select', '''rechazo'', privado.rechazo_de(e.id, null), ''ya_entro'', (select']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.puerta_boleto(uuid,text)'::regprocedure);
  foreach r slice 1 in array array[['  if b.usado_en is not null then raise', '  if b.usado_en is not null and not exists (select 1 from public.entradas where id = b.entrada_id and estado = ''usada'') then return jsonb_build_object(''usada'', true, ''boleto_id'', b.id, ''ingreso_en'', b.usado_en, ''salio_en'', b.salio_en); end if;' || chr(10) || '  if b.usado_en is not null then raise'],
    ['''nombre'', f.nombre,', '''nombre'', f.nombre, ''rechazo'', privado.rechazo_de(null, b.id),']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
end $$;

-- Una entrada ya rechazada no pasa por descuido: hay que decir que se vuelve a revisar.
drop function public.puerta_confirmar(uuid);
create function public.puerta_confirmar(p_entrada uuid, p_pese boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare d jsonb; r jsonb := privado.rechazo_de(p_entrada, null);
begin
  if r is not null and p_pese is not true then
    perform privado.exigir_rol((select n.local_id from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada), 'recepcion', 'admin');
    raise exception 'La puerta ya rechaz\xF3 esta entrada: %.', lower(r->>'motivo');
  end if;
  d := privado.puerta_confirmar_base(p_entrada);
  update public.reservas r set estado = 'llego', llego_en = now() from public.entradas e where e.id = p_entrada and r.id = (privado.reserva_de(e.noche_id, e.user_id)).id and r.estado = 'confirmada';
  return d || jsonb_build_object('mesa', privado.mesa_de_entrada(p_entrada));
end $$;

drop function public.puerta_boleto_entra(uuid);
create function public.puerta_boleto_entra(p_boleto uuid, p_pese boolean default false) returns int language plpgsql security definer set search_path = '' as $$
declare b public.boletos; n public.noches; r jsonb := privado.rechazo_de(null, p_boleto);
begin
  select * into b from public.boletos where id = p_boleto for update; select * into n from public.noches where id = b.noche_id;
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no est\xE1 abierta.'; end if;
  if b.anulado then raise exception 'Esta entrada est\xE1 anulada.'; end if;
  if b.usado_en is not null then raise exception 'Esta entrada ya se us\xF3.'; end if;
  if r is not null and p_pese is not true then raise exception 'La puerta ya rechaz\xF3 esta entrada: %.', lower(r->>'motivo'); end if;
  update public.boletos set usado_en = now(), usado_por = auth.uid() where id = b.id;
  return privado.dentro(n.id);
end $$;

drop function public.puerta_rechazar(uuid, text);
create function public.puerta_rechazar(p_entrada uuid default null, p_motivo text default null, p_boleto uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare l uuid;
begin
  select n.local_id into l from public.noches n where n.id = coalesce((select noche_id from public.entradas where id = p_entrada), (select noche_id from public.boletos where id = p_boleto));
  perform privado.exigir_rol(l, 'recepcion', 'admin');
  if length(trim(coalesce(p_motivo, ''))) = 0 then raise exception 'Indica el motivo.'; end if;
  insert into public.rechazos_puerta (entrada_id, boleto_id, motivo, por) values (p_entrada, case when p_entrada is null then p_boleto end, trim(p_motivo), auth.uid());
  update public.entradas set escaneada_en = null where id = p_entrada;
end $$;

/** Alguien con entrada sale o vuelve. Mientras est\xE1 afuera no aparece en la app. */
create function public.puerta_paso(p_vuelve boolean, p_entrada uuid default null, p_boleto uuid default null) returns int language plpgsql security definer set search_path = '' as $$
declare n public.noches; k int;
begin
  select * into n from public.noches where id = coalesce((select noche_id from public.entradas where id = p_entrada), (select noche_id from public.boletos where id = p_boleto));
  perform privado.exigir_rol(n.local_id, 'recepcion', 'admin');
  if not privado.vigente(n) then raise exception 'La noche no est\xE1 abierta.'; end if;
  if p_entrada is not null then
    update public.entradas set salio_en = case when p_vuelve then null else now() end where id = p_entrada and estado = 'usada' and (salio_en is not null) = p_vuelve;
  else
    update public.boletos set salio_en = case when p_vuelve then null else now() end where id = p_boleto and usado_en is not null and (salio_en is not null) = p_vuelve;
  end if;
  get diagnostics k = row_count;
  if k = 0 then raise exception '%', case when p_vuelve then 'Esta persona ya figura adentro.' else 'Esta persona ya figura afuera.' end; end if;
  return privado.dentro(n.id);
end $$;

/** Salidas y regresos de quienes entraron sin la app. Se cuentan con un toque. */
create function public.puerta_salidas(p_local uuid, p_vuelve boolean default false, p_cantidad int default 1) returns int language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); k int := least(greatest(coalesce(p_cantidad, 1), 1), 50); van int;
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  perform 1 from public.noches where id = n.id for update;
  select coalesce(sum(delta), 0) into van from public.salidas_puerta where noche_id = n.id;
  if p_vuelve and van < k then raise exception 'No hay tantas personas afuera sin la app.'; end if;
  if not p_vuelve and van + k > privado.sin_app(n.id) then raise exception 'No hay tantas personas adentro sin la app.'; end if;
  insert into public.salidas_puerta (noche_id, delta, por) values (n.id, case when p_vuelve then -k else k end, auth.uid());
  return privado.dentro(n.id);
end $$;

drop function public.puerta_sin_app(uuid, boolean);
create function public.puerta_sin_app(p_local uuid, p_corregir boolean default false, p_cantidad int default 1) returns int language plpgsql security definer set search_path = '' as $$
declare n public.noches := privado.noche_vigente(p_local); k int := least(greatest(coalesce(p_cantidad, 1), 1), 50);
begin
  perform privado.exigir_rol(p_local, 'recepcion', 'admin');
  if n.id is null then raise exception 'No hay una noche abierta.'; end if;
  perform 1 from public.noches where id = n.id for update; -- los toques se suman de a uno
  if p_corregir and (select coalesce(sum(delta), 0) from public.conteo_puerta where noche_id = n.id) < k then raise exception 'No hay personas sin la app para descontar.'; end if;
  insert into public.conteo_puerta (noche_id, delta, por) values (n.id, case when p_corregir then -k else k end, auth.uid());
  return privado.sin_app(n.id);
end $$;

-- 2. Barra: un toque, un pedido; retiro sin c\xF3digo; deshacer; alcohol en pausa ---------------------
alter table public.pedidos add column entrega_como text check (entrega_como in ('codigo','clave','identidad','vale'));

/** Cuatro cifras que cambian con el c\xF3digo. Sirven cuando la c\xE1mara no lee. */
create function privado.clave_retiro(p public.pedidos, p_atras int default 0) returns text language sql stable security definer set search_path = '' as $$
  select lpad(((('x' || left(privado.firmar('clave.' || p.id || '.' || p.retiro_nonce || '.' || (floor(extract(epoch from now()) / 300)::bigint - p_atras)), 7))::bit(28)::int) % 10000)::text, 4, '0');
$$;

create or replace function public.qr_retiro(p_pedido uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare p public.pedidos; t text;
begin
  select * into p from public.pedidos where id = p_pedido and retira = privado.yo() and estado = 'listo';
  if p.id is null then raise exception 'El c\xF3digo aparece cuando el pedido est\xE1 listo.'; end if;
  t := 'DP2.' || p.id || '.' || p.retiro_nonce || '.' || floor(extract(epoch from now()) / 300)::bigint;
  return t || '.' || privado.firmar(t);
end $$;
create function public.retiro(p_pedido uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('qr', public.qr_retiro(p_pedido), 'clave', (select privado.clave_retiro(p) from public.pedidos p where p.id = p_pedido));
$$;

create function privado.sin_alcohol(p public.pedidos) returns boolean language sql stable security definer set search_path = '' as $$
  select p.retira is not null and exists (select 1 from public.entradas where noche_id = p.noche_id and user_id = p.retira and alcohol_bloqueado) and exists (select 1 from public.pedido_items where pedido_id = p.id and con_alcohol);
$$;

create function privado.entregar(p public.pedidos, p_como text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.reglas_likes; ganados int; k int := 0;
begin
  if p.estado = 'entregado' then raise exception 'El pedido #% ya se entreg\xF3 a las %.', p.codigo, to_char(p.entregado_en at time zone privado.zona(p.local_id), 'HH24:MI'); end if;
  if p.estado <> 'listo' then raise exception 'El pedido #% no est\xE1 listo para retirar.', p.codigo; end if;
  if privado.sin_alcohol(p) then raise exception 'El pedido #% lleva alcohol y esta persona lo tiene en pausa. Rech\xE1zalo para que se le devuelva, o quita la pausa.', p.codigo; end if;
  if p.retira is not null then
    perform 1 from public.entradas where noche_id = p.noche_id and user_id = p.retira for update;
    select * into r from public.reglas_likes where local_id = p.local_id;
    select coalesce(sum(cantidad), 0) into ganados from public.likes_movimientos where noche_id = p.noche_id and user_id = p.retira and tipo = 'pedido';
    k := greatest(least(r.pedido + p.likes_bono, r.tope - ganados), 0); -- por pedido, nunca por unidad ni por alcohol
    insert into public.likes_movimientos (noche_id, user_id, tipo, cantidad, ref) values (p.noche_id, p.retira, 'pedido', k, p.id);
  end if;
  perform privado.mover_receta(p.id, -1);
  update public.pedidos set estado = 'entregado', entregado_en = now(), entregado_por = auth.uid(), likes_dados = k, entrega_como = p_como where id = p.id;
  return jsonb_build_object('pedido_id', p.id, 'codigo', p.codigo, 'cliente', (select nombre from public.perfiles where user_id = p.retira), 'likes', k,
    'items', (select jsonb_agg(jsonb_build_object('nombre', nombre, 'cantidad', cantidad)) from public.pedido_items where pedido_id = p.id));
end $$;

create or replace function public.barra_entregar(p_qr text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare q text[] := string_to_array(trim(coalesce(p_qr, '')), '.'); p public.pedidos;
begin
  if cardinality(q) <> 5 or q[1] <> 'DP2' or q[2] !~ '^[0-9a-f-]{36}$' or q[4] !~ '^[0-9]{1,12}$' or q[5] <> privado.firmar(q[1] || '.' || q[2] || '.' || q[3] || '.' || q[4]) then
    raise exception 'Este c\xF3digo no es de un pedido de Desvelo.';
  end if;
  select * into p from public.pedidos where id = q[2]::uuid for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.retiro_nonce <> q[3] then raise exception 'Este c\xF3digo ya no es v\xE1lido.'; end if;
  -- Primero lo que ya pas\xF3 con el pedido: es m\xE1s \xFAtil que decir que el c\xF3digo venci\xF3.
  if p.estado = 'listo' and floor(extract(epoch from now()) / 300)::bigint - q[4]::bigint not between 0 and 1 then raise exception 'El c\xF3digo venci\xF3. Pide que lo muestre en la app, no en una captura.'; end if;
  return privado.entregar(p, 'codigo');
end $$;

/** Cuando la c\xE1mara no lee: con las 4 cifras de la app, o revisando el documento si no tiene tel\xE9fono. */
create function public.barra_entregar_mano(p_pedido uuid, p_clave text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.canal = 'manual' then raise exception 'Este pedido se entrega por su n\xFAmero.'; end if;
  if p_clave is not null and trim(p_clave) not in (privado.clave_retiro(p), privado.clave_retiro(p, 1)) then raise exception 'Esa clave no es del pedido #%.', p.codigo; end if;
  return privado.entregar(p, case when p_clave is null then 'identidad' else 'clave' end);
end $$;

/** Se entreg\xF3 el que no era. Vuelve a \xABListos\xBB, con su inventario y sus likes como estaban. */
create function public.barra_deshacer(p_pedido uuid) returns int language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p.estado <> 'entregado' or p.entrega_como is null then raise exception 'Este pedido no se puede volver atr\xE1s.'; end if;
  if p.entregado_en < now() - interval '10 minutes' then raise exception 'Pasaron m\xE1s de 10 minutos desde la entrega.'; end if;
  if p.noche_id is distinct from (privado.noche_vigente(p.local_id)).id then raise exception 'La noche ya cerr\xF3.'; end if;
  delete from public.likes_movimientos where noche_id = p.noche_id and tipo = 'pedido' and ref = p.id;
  perform privado.mover_receta(p.id, 1);
  update public.pedidos set estado = 'listo', entregado_en = null, entregado_por = null, entrega_como = null, likes_dados = 0 where id = p.id;
  return p.codigo;
end $$;

create or replace function public.barra_entregar_vale(p_pedido uuid) returns int language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido and canal = 'manual' for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  perform privado.entregar(p, 'vale'); return p.codigo;
end $$;

drop function public.barra_avanzar(uuid);
create function public.barra_avanzar(p_pedido uuid, p_desde text default null) returns text language plpgsql security definer set search_path = '' as $$
declare p public.pedidos;
begin
  select * into p from public.pedidos where id = p_pedido for update;
  perform privado.exigir_rol(p.local_id, 'barra', 'admin');
  if p_desde is not null and p.estado <> p_desde then return p.estado; end if; -- el segundo toque no avanza dos veces
  if p.estado in ('pagado','preparando') and privado.sin_alcohol(p) then raise exception 'El pedido #% lleva alcohol y esta persona lo tiene en pausa. Rech\xE1zalo para que se le devuelva, o quita la pausa.', p.codigo; end if;
  if p.estado = 'pagado' then
    update public.pedidos set estado = 'preparando' where id = p.id; return 'preparando';
  elsif p.estado = 'preparando' then
    update public.pedidos set estado = 'listo', listo_en = now() where id = p.id; return 'listo';
  end if;
  raise exception 'Este pedido no se puede avanzar. Para entregarlo, escanea el QR de retiro.';
end $$;

/** Pausar o devolver la venta de alcohol a una persona, por esta noche. */
create function public.barra_alcohol(p_entrada uuid, p_pausar boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_rol((select n.local_id from public.entradas e join public.noches n on n.id = e.noche_id where e.id = p_entrada), 'barra', 'admin');
  update public.entradas set alcohol_bloqueado = p_pausar, alcohol_en = case when p_pausar then now() end, alcohol_por = case when p_pausar then auth.uid() end where id = p_entrada and estado = 'usada';
end $$;

do $$ declare d text; r text[];
begin
  d := pg_get_functiondef('public.barra_rechazar(uuid,text,boolean)'::regprocedure);
  foreach r slice 1 in array array[['set alcohol_bloqueado = true where', 'set alcohol_bloqueado = true, alcohol_en = now(), alcohol_por = auth.uid() where']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.barra_cola(uuid)'::regprocedure);
  foreach r slice 1 in array array[['''con_alcohol'', (select', '''pausado'', privado.sin_alcohol(p), ''con_alcohol'', (select'],
    ['    ''bajo_minimo'', (select', '    ''pausados'', (select coalesce(jsonb_agg(jsonb_build_object(''entrada_id'', e.id, ''nombre'', f.nombre, ''desde'', e.alcohol_en, ''por'', privado.nombre_equipo(p_local, e.alcohol_por)) order by e.alcohol_en desc), ''[]'') from public.entradas e join public.perfiles f on f.user_id = e.user_id where e.noche_id = n.id and e.alcohol_bloqueado),
    ''entregados'', (select coalesce(jsonb_agg(to_jsonb(x) order by x.entregado_en desc), ''[]'') from (select p.id, p.codigo, p.entregado_en, p.entrega_como as como, coalesce(c.nombre, ''sin app'') as cliente, (select string_agg(i.cantidad || '' '' || i.nombre, '', '' order by i.id) from public.pedido_items i where i.pedido_id = p.id) as items
      from public.pedidos p left join public.perfiles c on c.user_id = p.retira where p.noche_id = n.id and p.estado = ''entregado'' and p.entrega_como is not null and p.entregado_en > now() - interval ''10 minutes'' order by p.entregado_en desc limit 6) x),
    ''bajo_minimo'', (select']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
end $$;

-- 3. Personas: suspensi\xF3n que no se borra con la cuenta, g\xE9nero, limpieza y copia de los datos -----
alter table public.denuncias add column huella text, add column sobre_nombre text, add column sobre_fotos text[] not null default '{}';
create table public.suspensiones_huella (local_id uuid not null references public.locales on delete cascade, huella text not null, creado timestamptz not null default now(), primary key (local_id, huella));
alter table public.suspensiones_huella enable row level security; -- no guarda el tel\xE9fono: solo una marca que no se puede leer
alter table public.perfiles add column genero_en timestamptz;

create function privado.huella(p_user uuid) returns text language sql stable security definer set search_path = '' as $$
  select privado.firmar('persona.' || coalesce(nullif(phone, ''), email)) from auth.users where id = p_user;
$$;
create function privado.volver_a_suspender() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.suspensiones (local_id, user_id) select h.local_id, new.user_id from public.suspensiones_huella h where h.huella = privado.huella(new.user_id) on conflict do nothing;
  return new;
end $$;
create trigger volver_a_suspender after insert on public.perfiles for each row execute function privado.volver_a_suspender();

create or replace function public.eliminar_cuenta() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo(); h text := privado.huella(u);
begin
  if exists (select 1 from public.equipo where user_id = u and activo) then
    raise exception 'Esta cuenta es del equipo de un local. Pide a administraci\xF3n que la elimine.';
  end if;
  insert into public.suspensiones_huella (local_id, huella) select local_id, h from public.suspensiones where user_id = u on conflict do nothing;
  update public.denuncias d set huella = h, sobre_nombre = (select nombre from public.perfiles where user_id = u),
      sobre_fotos = array(select f.ruta from public.fotos f where f.user_id = u and (f.tipo = 'galeria' or f.noche_id = d.noche_id)) where d.sobre = u and d.estado = 'abierta';
  update public.fotos set retirada_en = coalesce(retirada_en, now()) where user_id = u;
  perform privado.soltar_reserva(r.id, now() <= r.devuelve_hasta) from public.reservas r join public.noches n on n.id = r.noche_id where r.user_id = u and r.estado in ('pendiente_pago','confirmada') and n.cerrada_en is null and n.cierra > now();
  update public.reservas set nombre = 'Cuenta eliminada', telefono = null, nota = '' where user_id = u;
  delete from auth.users where id = u; -- borra perfil, likes, matches y mensajes; las ventas quedan an\xF3nimas
end $$;

create or replace function public.resolver_denuncia(p_denuncia uuid, p_suspender boolean) returns void language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia for update;
  perform privado.exigir_rol(d.local_id, 'admin');
  update public.denuncias set estado = case when p_suspender then 'suspendida' else 'descartada' end, resuelta_por = auth.uid(), sobre_fotos = '{}' where id = d.id;
  if p_suspender and d.sobre is not null then insert into public.suspensiones (local_id, user_id) values (d.local_id, d.sobre) on conflict do nothing;
  elsif p_suspender and d.huella is not null then
    insert into public.suspensiones_huella (local_id, huella) values (d.local_id, d.huella) on conflict do nothing;
    insert into public.suspensiones (local_id, user_id) select d.local_id, f.user_id from public.perfiles f where privado.huella(f.user_id) = d.huella on conflict do nothing;
  end if;
end $$;
create or replace function public.levantar_suspension(p_denuncia uuid) returns void language plpgsql security definer set search_path = '' as $$
declare d public.denuncias;
begin
  select * into d from public.denuncias where id = p_denuncia;
  perform privado.exigir_rol(d.local_id, 'admin');
  delete from public.suspensiones where local_id = d.local_id and user_id = d.sobre;
  delete from public.suspensiones_huella where local_id = d.local_id and huella = coalesce(d.huella, privado.huella(d.sobre));
end $$;

do $$ declare d text; r text[];
begin
  d := pg_get_functiondef('public.moderacion(uuid)'::regprocedure);
  foreach r slice 1 in array array[['''sobre'', so.nombre,', '''sobre'', coalesce(so.nombre, d.sobre_nombre), ''borrada'', d.sobre is null and d.huella is not null,'],
    ['d.sobre is not null and privado.suspendido(p_local, d.sobre)', '(d.sobre is not null and privado.suspendido(p_local, d.sobre) or exists (select 1 from public.suspensiones_huella h where h.local_id = p_local and h.huella = d.huella))'],
    ['case when d.estado = ''abierta'' then (select', 'case when cardinality(d.sobre_fotos) > 0 then to_jsonb(d.sobre_fotos) when d.estado = ''abierta'' then (select']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.tarea_fotos_por_borrar()'::regprocedure);
  foreach r slice 1 in array array[['where d.sobre = f.user_id and', 'where (d.sobre = f.user_id or f.ruta = any(d.sobre_fotos)) and'], ['(f.tipo = ''galeria'' or', '(f.ruta = any(d.sobre_fotos) or f.tipo = ''galeria'' or']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  -- Cambiar de g\xE9nero varias veces en una noche permite deducir a qui\xE9n quiere ver cada persona.
  d := pg_get_functiondef('public.guardar_sensibles(text,text,text,boolean)'::regprocedure);
  foreach r slice 1 in array array[['  update public.perfiles set situacion = p_situacion, genero = p_genero, mostrar = p_mostrar where',
    '  if p_genero is not null and exists (select 1 from public.perfiles f where f.user_id = u and f.genero is distinct from p_genero and f.genero_en > now() - interval ''12 hours'') and (privado.adentro(u)).id is not null then raise exception ''Ya elegiste tu g\xE9nero esta noche. Puedes cambiarlo cuando termine.''; end if;' || chr(10) || '  update public.perfiles set situacion = p_situacion, mostrar = p_mostrar, genero_en = case when p_genero is not null and genero is distinct from p_genero then now() else genero_en end, genero = p_genero where']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
  d := pg_get_functiondef('public.tarea_cerrar_vencidas()'::regprocedure);
  foreach r slice 1 in array array[['  return k;', '  perform privado.borrar_a_tiempo();' || chr(10) || '  return k;']] loop
    if position(r[1] in d) = 0 then raise exception 'No se pudo ajustar %', r[1]; end if; d := replace(d, r[1], r[2]); end loop; execute d;
end $$;

/** Los plazos que promete la pol\xEDtica de privacidad. Si cambian aqu\xED, cambian all\xE1. */
create function privado.borrar_a_tiempo() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mensajes q using public.matches m, public.noches n where m.id = q.match_id and n.id = m.noche_id and n.cierra < now() - interval '30 days';
  delete from public.pases p using public.noches n where n.id = p.noche_id and n.cierra < now() - interval '30 days';
  delete from public.likes k using public.noches n where n.id = k.noche_id and n.cierra < now() - interval '12 months';
  delete from public.matches m using public.noches n where n.id = m.noche_id and n.cierra < now() - interval '12 months';
  update public.denuncias set mensajes = '[]', detalle = null where creado < now() - interval '12 months' and (mensajes <> '[]' or detalle is not null);
  update public.denuncias set sobre_fotos = '{}' where cardinality(sobre_fotos) > 0 and creado < now() - interval '7 days';
  update public.ayudas set nota = null where creado < now() - interval '12 months' and nota is not null;
  delete from public.suspensiones_huella where creado < now() - interval '24 months';
end $$;

create function public.corregir_nacimiento(p_fecha date) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  if exists (select 1 from public.entradas where user_id = u and estado = 'usada') then raise exception 'La puerta ya revis\xF3 tu fecha con tu documento. Si est\xE1 mal, pide al local que lo vea contigo.'; end if;
  if p_fecha is null or privado.edad(p_fecha) > 110 then raise exception 'Revisa tu fecha de nacimiento.'; end if;
  if privado.edad(p_fecha) < 18 then raise exception 'Desvelo es solo para mayores de 18 a\xF1os.'; end if;
  update public.perfiles set nacimiento = p_fecha where user_id = u;
end $$;

/** Todo lo que guardamos de una persona, para que se lo lleve. */
create function public.mis_datos() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := privado.yo();
begin
  return jsonb_build_object('generado', now(), 'telefono', (select phone from auth.users where id = u),
    'perfil', (select to_jsonb(p) - 'user_id' from public.perfiles p where p.user_id = u),
    'consentimientos', (select coalesce(jsonb_agg(jsonb_build_object('tipo', c.tipo, 'aceptado', c.aceptado_en, 'retirado', c.revocado_en, 'texto', c.texto) order by c.aceptado_en), '[]') from public.consentimientos c where c.user_id = u),
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('tipo', f.tipo, 'subida', f.creado, 'retirada', f.retirada_en) order by f.creado), '[]') from public.fotos f where f.user_id = u),
    'entradas', (select coalesce(jsonb_agg(jsonb_build_object('noche', n.nombre, 'local', l.nombre, 'fecha', n.abre, 'tipo', e.tipo, 'ingreso', e.ingreso_en) order by n.abre), '[]') from public.entradas e join public.noches n on n.id = e.noche_id join public.locales l on l.id = n.local_id where e.user_id = u),
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('fecha', p.creado, 'total', p.total, 'estado', p.estado, 'productos', (select string_agg(i.cantidad || ' ' || i.nombre, ', ') from public.pedido_items i where i.pedido_id = p.id)) order by p.creado), '[]') from public.pedidos p where p.comprador = u),
    'reservas', (select coalesce(jsonb_agg(jsonb_build_object('fecha', r.creado, 'personas', r.personas, 'nombre', r.nombre, 'telefono', r.telefono, 'nota', r.nota, 'estado', r.estado) order by r.creado), '[]') from public.reservas r where r.user_id = u),
    'likes_dados', (select count(*) from public.likes k where k.de = u), 'matches', (select count(*) from public.matches m where u in (m.a, m.b)),
    'mensajes_enviados', (select coalesce(jsonb_agg(jsonb_build_object('fecha', q.creado, 'texto', q.texto) order by q.id), '[]') from public.mensajes q where q.de = u),
    'denuncias_hechas', (select coalesce(jsonb_agg(jsonb_build_object('fecha', d.creado, 'motivo', d.motivo, 'detalle', d.detalle, 'estado', d.estado) order by d.creado), '[]') from public.denuncias d where d.de = u),
    'pedidos_de_ayuda', (select coalesce(jsonb_agg(jsonb_build_object('fecha', a.creado, 'motivo', a.motivo) order by a.creado), '[]') from public.ayudas a where a.user_id = u));
end $$;

revoke execute on function privado.fuera(uuid), privado.dentro(uuid), privado.rechazo_de(uuid, uuid), privado.clave_retiro(public.pedidos, int), privado.sin_alcohol(public.pedidos), privado.entregar(public.pedidos, text), privado.huella(uuid), privado.volver_a_suspender(), privado.borrar_a_tiempo(),
  public.puerta_confirmar(uuid, boolean), public.puerta_boleto_entra(uuid, boolean), public.puerta_rechazar(uuid, text, uuid), public.puerta_paso(boolean, uuid, uuid), public.puerta_salidas(uuid, boolean, int), public.puerta_sin_app(uuid, boolean, int),
  public.retiro(uuid), public.barra_entregar_mano(uuid, text), public.barra_deshacer(uuid), public.barra_avanzar(uuid, text), public.barra_alcohol(uuid, boolean), public.mis_datos(), public.corregir_nacimiento(date) from public, anon, authenticated;
grant execute on function public.puerta_confirmar(uuid, boolean), public.puerta_boleto_entra(uuid, boolean), public.puerta_rechazar(uuid, text, uuid), public.puerta_paso(boolean, uuid, uuid), public.puerta_salidas(uuid, boolean, int), public.puerta_sin_app(uuid, boolean, int),
  public.retiro(uuid), public.barra_entregar_mano(uuid, text), public.barra_deshacer(uuid), public.barra_avanzar(uuid, text), public.barra_alcohol(uuid, boolean), public.mis_datos(), public.corregir_nacimiento(date) to authenticated;
`;

// demo/src/base.ts
var PREPARAR = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage; create schema extensions; create schema cron; create schema net;
grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, phone text unique, clave text, phone_confirmed_at timestamptz, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('demo.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
alter table storage.objects enable row level security; grant select, insert, delete on storage.objects to authenticated;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
create function extensions.gen_random_bytes(n int) returns bytea language sql volatile as $$ select substr(decode(string_agg(replace(gen_random_uuid()::text, '-', ''), ''), 'hex'), 1, n) from generate_series(1, n / 16 + 1) $$;
create function extensions.hmac(t text, k text, tipo text) returns bytea language plpgsql immutable as $$
declare c bytea := convert_to(k, 'UTF8'); i bytea := decode(repeat('36', 64), 'hex'); o bytea := decode(repeat('5c', 64), 'hex');
begin
  if length(c) > 64 then c := sha256(c); end if;
  for n in 0..length(c) - 1 loop i := set_byte(i, n, get_byte(c, n) # 54); o := set_byte(o, n, get_byte(c, n) # 92); end loop;
  return sha256(o || sha256(i || convert_to(t, 'UTF8')));
end $$;
create table cron.job (jobname text, schedule text, active boolean default true); create table cron.job_run_details (end_time timestamptz);
create function cron.schedule(n text, s text, c text) returns void language sql as $$ insert into cron.job values (n, s) $$;
create table net._http_response (id bigint, status_code int);
create function net.http_get(url text, headers jsonb, timeout_milliseconds int) returns bigint language sql as $$ select 0::bigint $$;
create publication supabase_realtime;`;
var pg;
var tipos = /* @__PURE__ */ new Map();
async function cargar(base2) {
  pg = base2;
  await pg.exec(PREPARAR);
  await pg.exec(virtual_sql_default);
  for (const f of await root(`select proname, provolatile = 'v' as escribe, coalesce(proargnames, '{}') as nombres, array(select format_type(t, null) from unnest(proargtypes) with ordinality x(t, n) order by n) as tipos from pg_proc where pronamespace = 'public'::regnamespace`))
    tipos.set(f.proname, { escribe: f.escribe, args: Object.fromEntries(f.tipos.map((t, n2) => [f.nombres[n2], t])) });
}
var root = async (t, v) => (await pg.query(t, v)).rows;
var como = (uid, t, v = []) => pg.transaction(async (tx) => {
  await tx.query(`select set_config('demo.uid', $1, true)`, [uid ?? ""]);
  await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
  return (await tx.query(t, v)).rows;
});
var oyentes = /* @__PURE__ */ new Set();
var turno;
var alCambiar = (f) => {
  oyentes.add(f);
  return () => {
    oyentes.delete(f);
  };
};
var cambio = () => {
  clearTimeout(turno);
  turno = setTimeout(() => oyentes.forEach((f) => f()), 60);
};
async function llamar(uid, f, args = {}) {
  const d = tipos.get(f);
  if (!d) throw new Error(`No existe ${f}`);
  const ks = Object.keys(args).filter((k) => args[k] !== void 0);
  const [r] = await como(uid, `select to_jsonb(public.${f}(${ks.map((k, i) => `${k} => $${i + 1}::${d.args[k]}`).join(", ")})) as r`, ks.map((k) => args[k]));
  if (d.escribe) cambio();
  return r?.r === "" ? null : r?.r ?? null;
}
var archivos = /* @__PURE__ */ new Map();

// demo/src/cliente.ts
var HACIA_UNO = { locales: "local_id", productos: "producto_id", insumos: "insumo_id" };
var TABLAS_HIJAS = { recetas: "producto_id" };
var q = (n2) => '"' + n2.replace(/"/g, "") + '"';
function columnas(t, padre) {
  const partes = [];
  let n2 = 0, desde = 0;
  for (let i = 0; i <= t.length; i++) {
    if (t[i] === "(") n2++;
    else if (t[i] === ")") n2--;
    if (i === t.length || t[i] === "," && !n2) {
      partes.push(t.slice(desde, i).trim());
      desde = i + 1;
    }
  }
  return partes.map((p) => {
    const m = p.match(/^(\w+)\((.*)\)$/s);
    if (!m) return p === "*" ? `${padre}.*` : `${padre}.${q(p)}`;
    const h = `${padre}_${m[1]}`, dentro = `select ${columnas(m[2], h)} from public.${q(m[1])} ${h} where`;
    return TABLAS_HIJAS[m[1]] ? `(select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (${dentro} ${h}.${TABLAS_HIJAS[m[1]]} = ${padre}.id) x) as ${q(m[1])}` : `(select to_jsonb(x) from (${dentro} ${h}.id = ${padre}.${HACIA_UNO[m[1]]}) x) as ${q(m[1])}`;
  }).join(", ");
}
var Consulta = class {
  constructor(uid, tabla) {
    this.uid = uid;
    this.tabla = tabla;
  }
  uid;
  tabla;
  v = [];
  donde = [];
  orden = [];
  cols = "";
  tope = "";
  uno = "";
  accion = "select";
  datos = {};
  choque = "";
  p(x) {
    this.v.push(x instanceof Date ? x.toISOString() : x);
    return `$${this.v.length}`;
  }
  cond(c, op, x) {
    this.donde.push(`t.${q(c)} ${op} ${this.p(x)}`);
    return this;
  }
  select(c = "*") {
    this.cols = c;
    return this;
  }
  insert(d) {
    this.accion = "insert";
    this.datos = d;
    return this;
  }
  upsert(d) {
    this.choque = "si";
    return this.insert(d);
  }
  update(d) {
    this.accion = "update";
    this.datos = d;
    return this;
  }
  delete() {
    this.accion = "delete";
    return this;
  }
  eq(c, x) {
    return this.cond(c, "=", x);
  }
  neq(c, x) {
    return this.cond(c, "<>", x);
  }
  lte(c, x) {
    return this.cond(c, "<=", x);
  }
  in(c, x) {
    this.donde.push(`t.${q(c)}::text = any(${this.p(x.map(String))}::text[])`);
    return this;
  }
  is(c, _) {
    this.donde.push(`t.${q(c)} is null`);
    return this;
  }
  order(c, o) {
    this.orden.push(`t.${q(c)}${o?.ascending === false ? " desc" : ""}`);
    return this;
  }
  limit(n2) {
    this.tope = ` limit ${Number(n2)}`;
    return this;
  }
  single() {
    this.uno = "si";
    return this;
  }
  maybeSingle() {
    this.uno = "quizas";
    return this;
  }
  async correr() {
    const tb = `public.${q(this.tabla)}`, w = this.donde.length ? ` where ${this.donde.join(" and ")}` : "", sel = this.cols && columnas(this.cols, "t");
    let t;
    const ks = Object.keys(this.datos).filter((k) => this.datos[k] !== void 0), lista = ks.map(q).join(", ");
    if (this.accion === "select") t = `select ${sel} from ${tb} t${w}${this.orden.length ? ` order by ${this.orden.join(", ")}` : ""}${this.tope}`;
    else {
      const fuente = () => `jsonb_populate_record(null::${tb}, ${this.p(JSON.stringify(this.datos))}::jsonb) d`;
      const llaves = this.tabla === "recetas" ? ["producto_id", "insumo_id"] : ["id"];
      const base2 = this.accion === "insert" ? `insert into ${tb} as t (${lista}) select ${ks.map((k) => "d." + q(k)).join(", ")} from ${fuente()}${this.choque && ` on conflict (${llaves.join(", ")}) do update set ${ks.filter((k) => !llaves.includes(k)).map((k) => `${q(k)} = excluded.${q(k)}`).join(", ")}`}` : this.accion === "update" ? `update ${tb} t set ${ks.map((k) => `${q(k)} = d.${q(k)}`).join(", ")} from ${fuente()}${w}` : `delete from ${tb} t${w}`;
      t = this.cols ? `${base2} returning ${sel}` : base2;
    }
    const f = this.cols ? (await como(this.uid() ?? null, this.accion === "select" ? `select to_jsonb(r) as r from (${t}) r` : `with r as (${t}) select to_jsonb(r) as r from r`, this.v)).map((x) => x.r) : (await como(this.uid() ?? null, t, this.v), null);
    if (this.accion !== "select") cambio();
    if (!f || !this.uno) return f;
    if (f.length > 1 || !f.length && this.uno === "si") throw new Error("No se encontr\xF3 el registro.");
    return f[0] ?? null;
  }
  then(si, no) {
    return envolver(() => this.correr()).then(si, no);
  }
};
var envolver = async (f) => {
  try {
    return { data: await f(), error: null };
  } catch (e) {
    return { data: null, error: { message: String(e.message ?? e), code: e.code } };
  }
};
var sesiones = {};
async function cuentaNueva(phone) {
  const [{ id: id2 }] = await root(`insert into auth.users (phone, phone_confirmed_at) values ($1, now()) returning id`, [phone]);
  await root(`with n as (select id from noches where cerrada_en is null and now() between abre and cierra limit 1), g as (insert into likes (noche_id, de, a) select n.id, p.user_id, $1 from n, perfiles p join auth.users u on u.id = p.user_id where u.phone in ('56900000002', '56900000004') returning noche_id, de) insert into likes_movimientos (noche_id, user_id, tipo, cantidad) select noche_id, de, 'gasto', -1 from g`, [id2]);
  return id2;
}
function createClient(quien) {
  let uid = null;
  const oyen = /* @__PURE__ */ new Set();
  const sesion2 = () => uid ? { user: { id: uid }, access_token: uid } : null;
  const entrar2 = (id2) => {
    uid = id2;
    s.uid = id2;
    oyen.forEach((f) => f(id2 ? "SIGNED_IN" : "SIGNED_OUT", sesion2()));
    cambio();
  };
  const s = { uid, entrar: entrar2 };
  sesiones[quien] = s;
  const mal = (message, code = "") => ({ data: null, error: { message, code } });
  return {
    from: (t) => new Consulta(() => uid, t),
    rpc: (f, a) => envolver(() => llamar(uid, f, a)),
    channel: () => {
      const fs = [];
      let fuera = () => {
      };
      const c = { on: (_, __, f) => {
        fs.push(f);
        return c;
      }, subscribe: () => {
        fuera = alCambiar(() => fs[0]?.());
        return c;
      }, cerrar: () => fuera() };
      return c;
    },
    removeChannel: (c) => c.cerrar(),
    auth: {
      onAuthStateChange: (f) => {
        oyen.add(f);
        queueMicrotask(() => f("INITIAL_SESSION", sesion2()));
        return { data: { subscription: { unsubscribe: () => oyen.delete(f) } } };
      },
      getUser: async () => ({ data: { user: uid ? (await root("select id, email from auth.users where id = $1", [uid]))[0] : null } }),
      updateUser: async ({ password }) => {
        await root("update auth.users set clave = $1 where id = $2", [password, uid]);
        return { data: {}, error: null };
      },
      getSession: async () => ({ data: { session: sesion2() } }),
      signOut: async (_) => {
        entrar2(null);
        return { error: null };
      },
      signInWithOtp: async (_) => ({ error: null }),
      verifyOtp: async ({ phone, token }) => {
        if (token !== "123456") return mal("Token has expired or is invalid");
        const tel = phone.replace(/\D/g, ""), [u] = await root("select id from auth.users where phone = $1", [tel]);
        entrar2(u?.id ?? await cuentaNueva(tel));
        return { data: {}, error: null };
      },
      signInWithPassword: async ({ email, password }) => {
        const [u] = await root("select id from auth.users where email = $1 and clave = $2", [email.trim().toLowerCase(), password]);
        if (!u) return mal("Invalid", "invalid_credentials");
        await root("update auth.users set last_sign_in_at = now() where id = $1", [u.id]);
        entrar2(u.id);
        return { data: {}, error: null };
      },
      admin: { createUser: (d) => envolver(async () => ({ user: (await root("insert into auth.users (email, phone, clave, phone_confirmed_at) values ($1, $2, $3, case when $4 then now() end) returning id", [d.email?.toLowerCase() ?? null, d.phone ?? null, d.password ?? null, !!d.phone_confirm]))[0] })) },
      startAutoRefresh() {
      },
      stopAutoRefresh() {
      }
    },
    storage: { from: (cubo) => ({
      getPublicUrl: (ruta) => ({ data: { publicUrl: archivos.get(ruta) ?? "" } }),
      remove: (rutas) => envolver(async () => {
        for (const r of rutas) {
          await como(uid, "delete from storage.objects where bucket_id = $1 and name = $2", [cubo, r]);
          archivos.delete(r);
        }
        return rutas;
      }),
      upload: (ruta, x, o) => envolver(async () => {
        await como(uid, `insert into storage.objects (bucket_id, name) values ($1, $2)`, [cubo, ruta]);
        archivos.set(ruta, URL.createObjectURL(new Blob([x], { type: o?.contentType ?? "image/jpeg" })));
        return { path: ruta };
      }),
      // La página no puede volver a pedir un archivo que guardó en memoria: se copia desde la imagen.
      download: (ruta) => envolver(async () => {
        const r = await como(uid, `select 1 from storage.objects where bucket_id = 'fotos' and name = $1`, [ruta]), i = new Image();
        if (!r.length || !archivos.has(ruta)) throw new Error("No encontrada");
        i.src = archivos.get(ruta);
        await i.decode();
        const c = document.createElement("canvas");
        c.width = i.naturalWidth;
        c.height = i.naturalHeight;
        c.getContext("2d").drawImage(i, 0, 0);
        return new Promise((si) => c.toBlob((b) => si(b), "image/jpeg", 0.92));
      }),
      createSignedUrl: (ruta, _) => envolver(async () => {
        const r = await como(uid, `select 1 from storage.objects where bucket_id = $1 and name = $2`, [cubo, ruta]);
        if (!r.length || !archivos.has(ruta)) throw new Error("No encontrada");
        return { signedUrl: archivos.get(ruta) };
      })
    }) }
  };
}

// f:@supabase/supabase-js
var base = await PGlite2.create({ extensions: { btree_gist } });
await cargar(base).catch((e) => {
  console.error("La migraci\xF3n no corre:", e.message, String(e.where ?? "").slice(-300));
  process.exit(1);
});
globalThis.lab = { base, root };
var con = async (f) => {
  try {
    return { data: await f(), error: null };
  } catch (e) {
    return { data: null, error: Object.assign(new Error(e.message), { code: e.code }) };
  }
};
var n = 0;
function createClient2(url, llave) {
  const c = createClient("p" + n++);
  const de = c.storage.from;
  c.storage.from = (cubo) => ({ ...de(cubo), remove: (rs) => con(async () => {
    const x = await como(c.quien(), "delete from storage.objects where bucket_id = $1 and name = any($2) returning name", [cubo, rs]);
    return x;
  }), list: (carpeta) => con(() => como(c.quien(), "select name from storage.objects where bucket_id = $1 and name like $2", [cubo, carpeta + "/%"])), getPublicUrl: (r) => ({ data: { publicUrl: "data:," + r } }) });
  let id2 = null;
  c.quien = () => id2;
  c.auth.onAuthStateChange((_, s) => {
    id2 = s?.user.id ?? null;
  });
  if (llave === "secreta") {
    c.rpc = (f, a = {}) => con(() => base.transaction(async (t) => {
      await t.exec("set local role service_role");
      const ks = Object.keys(a);
      if (f === "tarea_fotos_por_borrar") return (await t.query("select * from public." + f + "()")).rows;
      return (await t.query("select to_jsonb(public." + f + "(" + ks.map((k, i) => k + " => $" + (i + 1)).join(", ") + ")) as r", ks.map((k) => a[k]))).rows[0].r;
    }));
    c.from = (t) => ({ select: () => ({ then: (si) => con(() => root("select * from public." + t)).then(si) }) });
    c.auth.admin.deleteUser = (u) => con(() => root("delete from auth.users where id = $1", [u]));
  }
  return c;
}

// f:pg
var pg_default = { Client: class {
  connect() {
  }
  end() {
  }
  query(t, v) {
    return globalThis.lab.base.query(t, v);
  }
} };

// pruebas/noche.test.mjs
var { SUPABASE_URL: URL_, SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SECRET_KEY: SEC, SUPABASE_DB_URL: DB } = process.env;
assert.match(URL_ ?? "", /127\.0\.0\.1|localhost/, "Las pruebas solo corren en local");
var nuevo = (k) => createClient2(URL_, k, { auth: { persistSession: false, autoRefreshToken: false } });
var root2 = nuevo(SEC);
var db = new pg_default.Client(DB);
var q2 = async (t, v) => (await db.query(t, v)).rows;
var uno = async (t, v) => (await q2(t, v))[0];
var rpc = async (c, f, a) => {
  const { data, error } = await c.rpc(f, a);
  if (error) throw new Error(error.message);
  return data;
};
var falla = (p, re) => assert.rejects(p, (e) => {
  assert.match(e.message, re);
  return true;
});
var jpg = () => new Blob([new Uint8Array([255, 216, 255, 217])], { type: "image/jpeg" });
var run = randomUUID().slice(0, 8);
var S = {};
var id = {};
var numero = Math.floor(Math.random() * 9e6);
async function sesion(clave, conTelefono = true) {
  const email = `${clave}-${run}@prueba.test`, password = "prueba-segura-1";
  const { data, error } = await root2.auth.admin.createUser({ email, password, email_confirm: true, ...conTelefono && { phone: "5698" + String(numero++).padStart(7, "0"), phone_confirm: true } });
  if (error) throw error;
  id[clave] = data.user.id;
  S[clave] = nuevo(PUB);
  const r = await S[clave].auth.signInWithPassword({ email, password });
  if (r.error) throw r.error;
}
async function entrar(p) {
  const r = await rpc(S[p], "obtener_entrada", { p_noche: id.noche });
  if (r.pago_id) await rpc(S[p], "pagar_simulado", { p_pago: r.pago_id });
  id[`ent_${p}`] = r.entrada_id;
  const { qr } = await rpc(S[p], "qr_entrada", { p_entrada: r.entrada_id });
  await rpc(S.recepcion, "puerta_escanear", { p_qr: qr });
  return rpc(S.recepcion, "puerta_confirmar", { p_entrada: r.entrada_id });
}
var pedir = async (p, items, match = null) => {
  const r = await rpc(S[p], "crear_pedido", { p_items: items, p_match: match });
  if (r.monto > 0) await rpc(S[p], "pagar_simulado", { p_pago: r.pago_id });
  return r;
};
var alistar = async (ped) => {
  await rpc(S.barra, "barra_avanzar", { p_pedido: ped });
  await rpc(S.barra, "barra_avanzar", { p_pedido: ped });
};
var espejo = async (p) => {
  const s = await rpc(S.totem, "espejo_iniciar", { p_qr: (await rpc(S[p], "qr_entrada", { p_entrada: id[`ent_${p}`] })).qr }), ruta = `${s.carpeta}/foto.jpg`;
  assert.equal((await S.totem.storage.from("fotos").upload(ruta, jpg())).error, null);
  return rpc(S.totem, "espejo_publicar", { p_sesion: s.sesion, p_ruta: ruta, p_visibilidad: "todos", p_acepto: true });
};
var likes = async (p) => (await rpc(S[p], "mi_noche")).likes;
before(async () => {
  await db.connect();
  await q2(`update privado.config set valor = 'si' where clave = 'pagos_simulados'`);
  id.local = (await uno(`insert into locales (nombre, aforo) values ($1, 4) returning id`, ["Prueba " + run])).id;
  id.otro = (await uno(`insert into locales (nombre) values ('Otro local') returning id`)).id;
  await q2(`insert into reglas_likes (local_id) values ($1),($2)`, [id.local, id.otro]);
  await q2(`insert into estaciones (local_id, nombre) values ($1,'Barra 1')`, [id.local]);
  id.zona = (await uno(`insert into zonas (local_id, nombre) values ($1,'Pista') returning id`, [id.local])).id;
  id.noche = (await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1,'Noche', now()-interval '1 hour', now()+interval '3 hours', 8000) returning id`, [id.local])).id;
  id.pisco = (await uno(`insert into insumos (local_id,nombre,unidad,stock) values ($1,'Pisco','ml',900) returning id`, [id.local])).id;
  id.sour = (await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Pisco sour','Tragos',5500,true) returning id`, [id.local])).id;
  id.agua = (await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Agua','Sin alcohol',1500,false) returning id`, [id.local])).id;
  id.mock = (await uno(`insert into productos (local_id,nombre,categoria,precio,con_alcohol) values ($1,'Mocktail','Sin alcohol',4000,false) returning id`, [id.local])).id;
  await q2(`insert into recetas values ($1,$2,90)`, [id.sour, id.pisco]);
  const roles = ["admin", "recepcion", "barra", "seguridad", "totem"], gente = ["ana", "beto", "caro", "dani", "eva", "fito"];
  await Promise.all([...roles, "ajeno", ...gente].map(sesion));
  for (const r of roles) await q2(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,$3,$3)`, [id.local, id[r], r]);
  await q2(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,'ajeno','admin')`, [id.otro, id.ajeno]);
  for (const p of gente) await rpc(S[p], "guardar_perfil", { p: { nombre: p, nacimiento: "2000-05-05" } });
});
after(async () => {
  await q2(`delete from locales where id in ($1,$2)`, [id.local, id.otro]);
  await q2(`delete from auth.users where email like $1`, [`%-${run}@prueba.test`]);
  await db.end();
});
test("tel\xE9fono y c\xF3digo abren sesi\xF3n", async () => {
  const c = nuevo(PUB);
  const a = await c.auth.signInWithOtp({ phone: "+56900000099" });
  assert.equal(a.error, null);
  const b = await c.auth.verifyOtp({ phone: "+56900000099", token: "123456", type: "sms" });
  assert.equal(b.error, null);
  await falla(rpc(c, "guardar_perfil", { p: { nombre: "Menor", nacimiento: `${(/* @__PURE__ */ new Date()).getFullYear() - 17}-01-01` } }), /mayores de 18/);
});
test("sin tel\xE9fono confirmado no hay perfil de asistente", async () => {
  await sesion("correo", false);
  await falla(rpc(S.correo, "guardar_perfil", { p: { nombre: "Correo", nacimiento: "2000-05-05" } }), /confirma tu teléfono/);
});
test("publicaci\xF3n: solo la clave secreta la configura, y la tarea cierra noches vencidas", async () => {
  for (const f of ["configurar_publicacion", "estado_publicacion"]) for (const c of [nuevo(PUB), S.admin]) assert.ok((await c.rpc(f, f === "estado_publicacion" ? {} : { p_portal: "https://x.test", p_secreto: "x".repeat(30), p_pagos_simulados: true })).error, f);
  assert.equal((await rpc(root2, "estado_publicacion")).programada, true);
  const n2 = await uno(`insert into noches (local_id,nombre,abre,cierra) values ($1,'Vencida',now()-interval '9 hours',now()-interval '4 hours') returning id`, [id.otro]);
  await q2("select privado.tarea_periodica()");
  assert.ok((await uno("select cerrada_en from noches where id=$1", [n2.id])).cerrada_en);
});
test("sin sesi\xF3n no hay acceso, y las tablas no se escriben directo", async () => {
  const anon = nuevo(PUB);
  for (const t of ["perfiles", "pedidos", "likes", "matches", "mensajes", "pagos", "equipo"]) {
    const { data, error } = await anon.from(t).select("*");
    assert.ok(error || data.length === 0, t);
  }
  assert.ok((await anon.rpc("mi_noche")).error);
  assert.ok((await S.ana.from("likes_movimientos").insert({ noche_id: id.noche, user_id: id.ana, tipo: "pedido", cantidad: 99 })).error);
  assert.ok((await S.ana.rpc("confirmar_pago", { p_pago: randomUUID(), p_proveedor: "x", p_referencia: "x" })).error);
  assert.deepEqual((await S.ana.from("perfiles").select("user_id")).data, [{ user_id: id.ana }]);
});
test("QR del local: sin sesi\xF3n muestra solo sus noches vigentes, y nada m\xE1s", async () => {
  const anon = nuevo(PUB);
  const { codigo } = await uno("select codigo from locales where id=$1", [id.local]);
  const r = await rpc(anon, "local_por_codigo", { p_codigo: codigo.toUpperCase() });
  assert.deepEqual(Object.keys(r).sort(), ["codigo", "direccion", "formato", "instagram", "noches", "nombre"]);
  assert.deepEqual(r.noches.map((n2) => n2.id), [id.noche]);
  assert.deepEqual(Object.keys(r.noches[0]).sort(), ["abre", "acceso", "cierra", "descripcion", "id", "imagen", "nombre", "precio", "zona"]);
  assert.equal(await rpc(anon, "local_por_codigo", { p_codigo: "noexiste" }), null);
  assert.ok((await anon.rpc("noches_disponibles")).error);
  assert.ok((await anon.rpc("obtener_entrada", { p_noche: id.noche })).error);
  assert.ok((await anon.from("locales").select("codigo")).error);
  assert.ok((await S.admin.from("locales").update({ codigo: "otrocodigo" }).eq("id", id.local)).error, "el c\xF3digo no se cambia: los afiches ya est\xE1n impresos");
  assert.equal((await rpc(S.ana, "noches_disponibles")).find((n2) => n2.id === id.noche).local_codigo, codigo);
});
test("puerta: QR rotativo, roles, un solo uso y likes de ingreso", async () => {
  await falla(rpc(S.ana, "explorar"), /modo noche/);
  const r = await rpc(S.ana, "obtener_entrada", { p_noche: id.noche });
  assert.equal(r.monto, 8e3);
  await falla(rpc(S.ana, "qr_entrada", { p_entrada: r.entrada_id }), /No encontramos/);
  await falla(rpc(S.beto, "pagar_simulado", { p_pago: r.pago_id }), /no encontrado/);
  await rpc(S.ana, "pagar_simulado", { p_pago: r.pago_id });
  id.ent_ana = r.entrada_id;
  const { qr } = await rpc(S.ana, "qr_entrada", { p_entrada: r.entrada_id });
  const [a, e, w, f] = qr.split(".");
  await falla(rpc(S.recepcion, "puerta_escanear", { p_qr: [a, e, +w + 1, f].join(".") }), /no es una entrada/);
  const vieja = `DE1.${e}.${+w - 2}`;
  const { f: firma } = await uno(`select privado.firmar($1) f`, [vieja]);
  await falla(rpc(S.recepcion, "puerta_escanear", { p_qr: `${vieja}.${firma}` }), /venció/);
  await falla(rpc(S.barra, "puerta_escanear", { p_qr: qr }), /rol/);
  await falla(rpc(S.ajeno, "puerta_escanear", { p_qr: qr }), /rol/);
  await falla(rpc(S.recepcion, "puerta_confirmar", { p_entrada: r.entrada_id }), /escanear/);
  await falla(rpc(S.totem, "espejo_iniciar", { p_qr: qr }), /recepción/);
  assert.equal((await rpc(S.recepcion, "puerta_escanear", { p_qr: qr })).nombre, "ana");
  assert.equal((await rpc(S.recepcion, "puerta_confirmar", { p_entrada: r.entrada_id })).likes, 10);
  await falla(rpc(S.recepcion, "puerta_confirmar", { p_entrada: r.entrada_id }), /ya se usó/);
  assert.equal(await likes("ana"), 10);
  for (const p of ["beto", "caro", "dani", "eva"]) await entrar(p);
});
test("espejo: consentimiento, primera foto v\xE1lida y 5 likes una sola vez", async () => {
  const publicar = async (acepto, vis = "todos") => {
    const { qr } = await rpc(S.ana, "qr_entrada", { p_entrada: id.ent_ana });
    const s = await rpc(S.totem, "espejo_iniciar", { p_qr: qr });
    const ruta = `${s.carpeta}/foto.jpg`;
    assert.ok((await S.ana.storage.from("fotos").upload(ruta, jpg())).error, "el asistente no puede subir como espejo");
    assert.equal((await S.totem.storage.from("fotos").upload(ruta, jpg())).error, null);
    return { ruta, ...await rpc(S.totem, "espejo_publicar", { p_sesion: s.sesion, p_ruta: ruta, p_visibilidad: vis, p_acepto: acepto }) };
  };
  await falla(publicar(false), /consentimiento/);
  const p = await publicar(true);
  assert.equal(p.likes, 5);
  assert.equal(await likes("ana"), 15);
  assert.equal((await rpc(S.beto, "explorar")).length, 0, "sin foto propia no se ve a nadie");
  assert.equal((await rpc(S.beto, "mi_noche")).match_activo, false);
  await espejo("beto");
  assert.equal((await rpc(S.beto, "mi_noche")).match_activo, true);
  const cartas = await rpc(S.beto, "explorar");
  assert.deepEqual(cartas.map((x) => x.user_id), [id.ana], "solo aparece quien tiene foto de esta noche");
  const ana = cartas[0];
  assert.equal(ana.fotos[0].tipo, "espejo");
  assert.equal((await S.beto.storage.from("fotos").createSignedUrl(p.ruta, 60)).error, null);
  assert.ok((await S.fito.storage.from("fotos").createSignedUrl(p.ruta, 60)).error, "quien no entr\xF3 no la ve");
  assert.ok((await S.admin.storage.from("fotos").createSignedUrl(p.ruta, 60)).error, "administraci\xF3n no la ve sin denuncia");
  await rpc(S.ana, "visibilidad_espejo", { p_visibilidad: "matches" });
  assert.ok((await S.beto.storage.from("fotos").createSignedUrl(p.ruta, 60)).error, "solo matches");
  await rpc(S.ana, "quitar_foto", { p_foto: (await rpc(S.ana, "mi_noche")).espejo.id });
  assert.equal(await likes("ana"), 15, "quitar la foto no descuenta");
  assert.equal((await publicar(true)).likes, 0, "el bono es una vez por noche");
  assert.equal((await q2(`select 1 from consentimientos where user_id=$1 and tipo='espejo' and revocado_en is null`, [id.ana])).length, 1);
});
test("la foto del espejo activa el match, y el local puede apagar esa exigencia", async () => {
  await falla(rpc(S.caro, "dar_like", { p_user: id.ana }), /espejo mágico/);
  await falla(rpc(S.ana, "dar_like", { p_user: id.caro }), /ya no está disponible/);
  assert.equal((await S.admin.from("locales").update({ match_con_espejo: false }).eq("id", id.local).select()).data.length, 1);
  assert.equal((await rpc(S.caro, "mi_noche")).match_activo, true);
  assert.equal((await rpc(S.caro, "explorar")).length, 4);
  await S.recepcion.from("locales").update({ match_con_espejo: true }).eq("id", id.local);
  assert.equal((await rpc(S.caro, "mi_noche")).match_activo, true, "solo administraci\xF3n lo cambia");
  await S.admin.from("locales").update({ match_con_espejo: true }).eq("id", id.local);
  assert.equal((await rpc(S.caro, "explorar")).length, 0);
  for (const p of ["caro", "dani", "eva"]) await espejo(p);
  assert.equal((await rpc(S.caro, "explorar")).length, 4);
});
test("galer\xEDa: m\xE1ximo 4 y no se ve hasta que la aprueban", async () => {
  const subir = async (n2) => {
    const ruta = `galeria/${id.beto}/${n2}.jpg`;
    assert.equal((await S.beto.storage.from("fotos").upload(ruta, jpg())).error, null);
    return rpc(S.beto, "agregar_foto", { p_ruta: ruta });
  };
  assert.ok((await S.beto.storage.from("fotos").upload(`galeria/${id.ana}/x.jpg`, jpg())).error);
  const f = await subir(1);
  const ve = async () => (await rpc(S.ana, "explorar")).find((c) => c.user_id === id.beto).fotos.length;
  assert.equal(await ve(), 1, "solo la del espejo");
  await falla(rpc(S.ajeno, "moderar_foto", { p_foto: f, p_aprobar: true }), /rol/);
  await rpc(S.admin, "moderar_foto", { p_foto: f, p_aprobar: true });
  assert.equal(await ve(), 2);
  for (const n2 of [2, 3, 4]) await subir(n2);
  await falla(subir(5), /hasta 4/);
});
test("datos sensibles: exigen consentimiento, filtran en ambos sentidos y se borran", async () => {
  await falla(rpc(S.caro, "guardar_sensibles", { p_situacion: "Soltero/a", p_genero: "Mujer", p_mostrar: "Mujeres", p_acepto: false }), /consentimiento/);
  assert.match(await rpc(S.caro, "texto_consentimiento", { p_tipo: "sensibles" }), /datos sensibles/);
  await rpc(S.caro, "guardar_sensibles", { p_situacion: "Soltero/a", p_genero: "Mujer", p_mostrar: "Mujeres", p_acepto: true });
  assert.equal((await rpc(S.caro, "explorar")).length, 0);
  assert.ok(!(await rpc(S.ana, "explorar")).some((c) => c.user_id === id.caro));
  await rpc(S.caro, "borrar_sensibles");
  assert.ok((await rpc(S.ana, "explorar")).some((c) => c.user_id === id.caro));
});
test("likes y match, tambi\xE9n con likes cruzados al mismo tiempo", async () => {
  assert.equal((await rpc(S.ana, "dar_like", { p_user: id.beto })).match_id, null);
  await falla(rpc(S.ana, "dar_like", { p_user: id.beto }), /Ya le diste/);
  id.match = (await rpc(S.beto, "dar_like", { p_user: id.ana })).match_id;
  assert.ok(id.match);
  const r = await Promise.all([rpc(S.caro, "dar_like", { p_user: id.dani }), rpc(S.dani, "dar_like", { p_user: id.caro })]);
  assert.equal(r.filter((x) => x.match_id).length, 1);
  await q2(`insert into likes_movimientos (noche_id,user_id,tipo,cantidad) values ($1,$2,'gasto',-14)`, [id.noche, id.dani]);
  await falla(rpc(S.dani, "dar_like", { p_user: id.eva }), /sin likes/);
  await rpc(S.ana, "enviar_mensaje", { p_match: id.match, p_texto: "Hola" });
  assert.equal((await S.beto.from("mensajes").select("texto")).data[0].texto, "Hola");
  assert.equal((await S.caro.from("mensajes").select("texto").eq("match_id", id.match)).data.length, 0);
  await falla(rpc(S.caro, "enviar_mensaje", { p_match: id.match, p_texto: "x" }), /disponible/);
  await rpc(S.ana, "elegir_zona", { p_match: id.match, p_zona: id.zona });
  assert.equal((await rpc(S.beto, "mis_matches"))[0].su_zona, "Pista");
});
test("pedido: QR de retiro entrega, da likes por pedido y descuenta inventario, una vez", async () => {
  const antes = await likes("ana");
  const { pedido_id: p, monto } = await pedir("ana", [{ producto_id: id.sour, cantidad: 3 }]);
  assert.equal(monto, 16500);
  await falla(rpc(S.ana, "qr_retiro", { p_pedido: p }), /listo/);
  await alistar(p);
  await falla(rpc(S.beto, "qr_retiro", { p_pedido: p }), /listo/);
  const qr = await rpc(S.ana, "qr_retiro", { p_pedido: p });
  await falla(rpc(S.recepcion, "barra_entregar", { p_qr: qr }), /rol/);
  await falla(rpc(S.barra, "barra_entregar", { p_qr: qr.slice(0, -1) + (qr.endsWith("0") ? "1" : "0") }), /no es de un pedido/);
  const doble = await Promise.allSettled([rpc(S.barra, "barra_entregar", { p_qr: qr }), rpc(S.barra, "barra_entregar", { p_qr: qr })]);
  assert.equal(doble.filter((d) => d.status === "fulfilled").length, 1);
  assert.equal(await likes("ana"), antes + 3, "3 tragos dan lo mismo que 1 agua");
  assert.equal(Number((await uno(`select stock from insumos where id=$1`, [id.pisco])).stock), 630);
});
test("tope de likes, descuentos y bono de promoci\xF3n", async () => {
  const promo = { local_id: id.local, tipo: "promocion", titulo: "Mocktails", desde: new Date(Date.now() - 6e4), hasta: new Date(Date.now() + 36e5), estado: "activa" };
  assert.ok((await S.barra.from("promociones").insert({ ...promo, producto_id: id.mock })).error);
  assert.ok((await S.admin.from("promociones").insert({ ...promo, promueve_alcohol: true, likes_bono: 5 })).error, "no se premia alcohol");
  assert.ok((await S.admin.from("promociones").insert({ ...promo, tipo: "campana", marca: "X" })).error, "campa\xF1a sin revisi\xF3n legal");
  assert.equal((await S.admin.from("promociones").insert({ ...promo, producto_id: id.mock, descuento_pct: 25, likes_bono: 2 })).error, null);
  const entregar = async (items) => {
    const r = await pedir("ana", items);
    await alistar(r.pedido_id);
    return { ...r, ...await rpc(S.barra, "barra_entregar", { p_qr: await rpc(S.ana, "qr_retiro", { p_pedido: r.pedido_id }) }) };
  };
  const m = await entregar([{ producto_id: id.mock, cantidad: 1 }]);
  assert.equal(m.monto, 3e3);
  assert.equal(m.likes, 5);
  assert.equal((await entregar([{ producto_id: id.mock, cantidad: 1 }])).likes, 5);
  assert.equal((await entregar([{ producto_id: id.agua, cantidad: 1 }])).likes, 2, "llega al tope de 15");
  assert.equal((await entregar([{ producto_id: id.agua, cantidad: 1 }])).likes, 0);
});
test("stock comprometido y cantidades inv\xE1lidas", async () => {
  await falla(pedir("beto", [{ producto_id: id.sour, cantidad: 8 }]), /suficiente/);
  for (const c of [0, -1, 11]) await falla(pedir("beto", [{ producto_id: id.agua, cantidad: c }]), /entre 1 y 10/);
  await rpc(S.barra, "pausar_producto", { p_producto: id.mock, p_pausado: true });
  await falla(pedir("beto", [{ producto_id: id.mock, cantidad: 1 }]), /suficiente/);
  await rpc(S.barra, "pausar_producto", { p_producto: id.mock, p_pausado: false });
});
test("invitar: quien recibe elige y retira con su c\xF3digo", async () => {
  await rpc(S.beto, "guardar_perfil", { p: { invitar: ["Hoy no, gracias"] } });
  await falla(pedir("ana", [{ producto_id: id.sour, cantidad: 1 }], id.match), /invitaciones/);
  await rpc(S.beto, "guardar_perfil", { p: { invitar: ["Un trago"] } });
  await falla(pedir("ana", [{ producto_id: id.sour, cantidad: 2 }], id.match), /un solo producto/);
  const { pedido_id: p } = await pedir("ana", [{ producto_id: id.sour, cantidad: 1 }], id.match);
  await falla(rpc(S.barra, "barra_avanzar", { p_pedido: p }), /no se puede avanzar/);
  await falla(rpc(S.ana, "responder_invitacion", { p_pedido: p, p_acepta: true }), /disponible/);
  await rpc(S.beto, "responder_invitacion", { p_pedido: p, p_acepta: true, p_producto: id.agua });
  await alistar(p);
  await falla(rpc(S.ana, "qr_retiro", { p_pedido: p }), /listo/);
  const r = await rpc(S.barra, "barra_entregar", { p_qr: await rpc(S.beto, "qr_retiro", { p_pedido: p }) });
  assert.equal(r.cliente, "beto");
  assert.equal(r.items[0].nombre, "Agua");
});
test("barra rechaza por ebriedad: reembolso, sin m\xE1s alcohol, conserva likes", async () => {
  const antes = await likes("eva");
  const { pedido_id: p } = await pedir("eva", [{ producto_id: id.sour, cantidad: 1 }]);
  await rpc(S.barra, "barra_rechazar", { p_pedido: p, p_motivo: "Cuidado de la persona", p_bloquear_alcohol: true });
  await falla(pedir("eva", [{ producto_id: id.sour, cantidad: 1 }]), /alcohol/);
  await pedir("eva", [{ producto_id: id.agua, cantidad: 1 }]);
  assert.equal(await likes("eva"), antes);
  assert.equal((await rpc(S.admin, "reembolsos", { p_local: id.local })).filter((g) => g.estado === "por_reembolsar").length, 1);
});
test("ayuda, bloqueo, denuncia y suspensi\xF3n", async () => {
  await rpc(S.caro, "pedir_ayuda", { p_zona: id.zona });
  await rpc(S.caro, "pedir_ayuda", { p_motivo: "Alguien me molesta", p_sobre: id.beto, p_insistir: true });
  const [a, sobra] = await rpc(S.seguridad, "ayudas_local", { p_local: id.local });
  assert.equal(a.zona, "Pista");
  assert.equal(a.avisos, 2);
  assert.equal(a.sobre.nombre, "beto");
  assert.equal(sobra, void 0, "un solo aviso por persona");
  await falla(rpc(S.barra, "ayudas_local", { p_local: id.local }), /rol/);
  const al = (await rpc(S.barra, "ayudas_alerta", { p_local: id.local })).avisos[0];
  assert.equal(al.zona, "Pista");
  assert.equal(al.nombre, null, "la barra ve d\xF3nde, no qui\xE9n");
  await falla(rpc(S.ajeno, "ayudas_alerta", { p_local: id.local }), /rol/);
  await falla(rpc(S.ana, "atender_ayuda", { p_ayuda: a.id, p_paso: "voy" }), /rol/);
  assert.equal((await rpc(S.caro, "mi_ayuda")).ayuda.visto, false);
  await rpc(S.seguridad, "ayudas_vistas", { p_local: id.local });
  assert.equal((await rpc(S.caro, "mi_ayuda")).ayuda.visto, true);
  await falla(rpc(S.barra, "atender_ayuda", { p_ayuda: a.id }), /lleva seguridad/);
  await rpc(S.seguridad, "atender_ayuda", { p_ayuda: a.id, p_paso: "voy" });
  await falla(rpc(S.barra, "atender_ayuda", { p_ayuda: a.id, p_paso: "voy" }), /Ya va/);
  assert.equal((await rpc(S.caro, "mi_ayuda")).ayuda.estado, "en_camino");
  await rpc(S.seguridad, "atender_ayuda", { p_ayuda: a.id, p_paso: "llegue" });
  await rpc(S.seguridad, "atender_ayuda", { p_ayuda: a.id, p_resultado: "Se convers\xF3 y qued\xF3 bien" });
  await falla(rpc(S.seguridad, "atender_ayuda", { p_ayuda: a.id }), /cerrado/);
  await rpc(S.barra, "pedir_seguridad", { p_local: id.local, p_zona: id.zona });
  await falla(rpc(S.ajeno, "pedir_seguridad", { p_local: id.local }), /rol/);
  const [b] = await rpc(S.seguridad, "ayudas_local", { p_local: id.local });
  assert.equal(b.puesto, "Barra");
  await rpc(S.seguridad, "atender_ayuda", { p_ayuda: b.id });
  await rpc(S.beto, "denunciar", { p_user: id.ana, p_motivo: "Otro", p_detalle: "prueba" });
  assert.equal((await rpc(S.ana, "mis_matches")).length, 0, "denunciar tambi\xE9n bloquea");
  const m = await rpc(S.admin, "moderacion", { p_local: id.local });
  assert.equal(m.denuncias[0].mensajes[0].texto, "Hola");
  assert.equal((await S.admin.storage.from("fotos").createSignedUrl(m.denuncias[0].fotos.at(-1), 60)).error, null, "con denuncia abierta s\xED puede revisar");
  id.denuncia = m.denuncias[0].id;
  await falla(rpc(S.ajeno, "resolver_denuncia", { p_denuncia: id.denuncia, p_suspender: true }), /rol/);
});
test("portal: cada rol solo lo suyo, y otro local no ve nada", async () => {
  assert.equal((await S.admin.from("reglas_likes").update({ pedido: 5 }).eq("local_id", id.local).select()).data.length, 1);
  assert.ok((await S.admin.from("reglas_likes").update({ pedido: 11 }).eq("local_id", id.local)).error);
  assert.equal((await S.barra.from("reglas_likes").update({ pedido: 9 }).eq("local_id", id.local).select()).data.length, 0);
  assert.ok((await S.admin.from("insumos").update({ stock: 1 }).eq("id", id.pisco)).error, "el stock se mueve con registro");
  assert.equal(await rpc(S.admin, "mover_insumo", { p_insumo: id.pisco, p_motivo: "compra", p_delta: 750 }), 1380);
  await falla(rpc(S.barra, "mover_insumo", { p_insumo: id.pisco, p_motivo: "merma", p_delta: -1 }), /rol/);
  for (const t of ["productos", "insumos", "pedidos", "noches", "equipo"]) assert.equal((await S.ajeno.from(t).select("*").eq("local_id", id.local)).data.length, 0, t);
  await falla(rpc(S.ajeno, "resumen_noche", { p_noche: id.noche }), /rol/);
  const r = await rpc(S.admin, "resumen_noche", { p_noche: id.noche });
  assert.equal(r.ingresados, 5);
  assert.equal(r.matches, 2);
});
test("puerta: las personas sin la app cuentan para el aforo", async () => {
  await falla(rpc(S.barra, "puerta_sin_app", { p_local: id.local }), /rol/);
  await falla(rpc(S.ajeno, "puerta_sin_app", { p_local: id.local }), /rol/);
  await falla(rpc(S.recepcion, "puerta_sin_app", { p_local: id.local, p_corregir: true }), /descontar/);
  const r = await Promise.allSettled([1, 2, 3, 4].map(() => rpc(S.recepcion, "puerta_sin_app", { p_local: id.local })));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 4, "sobre el aforo se sigue registrando");
  assert.equal(await rpc(S.recepcion, "puerta_sin_app", { p_local: id.local, p_corregir: true }), 3);
  const e = await rpc(S.recepcion, "puerta_estado", { p_local: id.local });
  assert.equal(e.ingresados, 8);
  assert.equal(e.sin_app, 3);
  assert.equal(e.aforo, 4);
  assert.ok((await S.recepcion.from("conteo_puerta").select("*")).error, "el conteo no se toca directo");
});
test("noche real: rechazo con memoria, salida y regreso, retiro sin c\xF3digo y entrega deshecha", async () => {
  const est = () => rpc(S.recepcion, "puerta_estado", { p_local: id.local }), base2 = (await est()).adentro, antes = await likes("ana");
  const { qr } = await rpc(S.ana, "qr_entrada", { p_entrada: id.ent_ana }), leida = await rpc(S.recepcion, "puerta_escanear", { p_qr: qr });
  assert.equal(leida.usada, true);
  assert.equal(leida.salio_en, null);
  await falla(rpc(S.barra, "puerta_paso", { p_vuelve: false, p_entrada: id.ent_ana }), /rol/);
  assert.equal(await rpc(S.recepcion, "puerta_paso", { p_vuelve: false, p_entrada: id.ent_ana }), base2 - 1);
  await falla(rpc(S.recepcion, "puerta_paso", { p_vuelve: false, p_entrada: id.ent_ana }), /afuera/);
  await falla(rpc(S.ana, "explorar"), /modo noche/);
  assert.equal((await rpc(S.ana, "mi_noche")).adentro, false);
  assert.equal(await rpc(S.recepcion, "puerta_paso", { p_vuelve: true, p_entrada: id.ent_ana }), base2);
  assert.equal((await rpc(S.ana, "mi_noche")).adentro, true);
  assert.equal(await rpc(S.recepcion, "puerta_salidas", { p_local: id.local, p_cantidad: 2 }), base2 - 2);
  await falla(rpc(S.recepcion, "puerta_salidas", { p_local: id.local, p_cantidad: 9 }), /adentro sin la app/);
  assert.equal(await rpc(S.recepcion, "puerta_salidas", { p_local: id.local, p_cantidad: 2, p_vuelve: true }), base2);
  await falla(rpc(S.recepcion, "puerta_salidas", { p_local: id.local, p_vuelve: true }), /afuera/);
  const sin = (await est()).sin_app;
  assert.equal(await rpc(S.recepcion, "puerta_sin_app", { p_local: id.local, p_cantidad: 5 }), sin + 5);
  assert.equal(await rpc(S.recepcion, "puerta_sin_app", { p_local: id.local, p_cantidad: 5, p_corregir: true }), sin);
  await q2("update entradas set estado = 'vigente', ingreso_en = null where id = $1", [id.ent_ana]);
  const leer = async () => rpc(S.recepcion, "puerta_escanear", { p_qr: (await rpc(S.ana, "qr_entrada", { p_entrada: id.ent_ana })).qr });
  await leer();
  await rpc(S.recepcion, "puerta_rechazar", { p_entrada: id.ent_ana, p_motivo: "Estado de ebriedad" });
  assert.equal((await leer()).rechazo.motivo, "Estado de ebriedad");
  await falla(rpc(S.recepcion, "puerta_confirmar", { p_entrada: id.ent_ana }), /ya rechazó/);
  const nac = (await uno("select nacimiento::text n from perfiles where user_id = $1", [id.ana])).n;
  await q2("update perfiles set nacimiento = current_date - interval '16 years' where user_id = $1", [id.ana]);
  await falla(rpc(S.recepcion, "puerta_confirmar", { p_entrada: id.ent_ana, p_pese: true }), /No cumple/);
  await q2("update perfiles set nacimiento = $2 where user_id = $1", [id.ana, nac]);
  await q2("delete from likes_movimientos where user_id = $1 and tipo = 'ingreso'", [id.ana]);
  await rpc(S.recepcion, "puerta_confirmar", { p_entrada: id.ent_ana, p_pese: true });
  assert.equal(await likes("ana"), antes);
  assert.equal((await est()).adentro, base2);
  assert.equal((await rpc(S.admin, "resumen_noche", { p_noche: id.noche })).rechazos[0].motivo, "Estado de ebriedad");
  const stock = async () => Number((await uno("select stock from insumos where id = $1", [id.pisco])).stock), s0 = await stock();
  const p = (await pedir("ana", [{ producto_id: id.sour, cantidad: 1 }])).pedido_id;
  assert.equal(await rpc(S.barra, "barra_avanzar", { p_pedido: p, p_desde: "pagado" }), "preparando");
  assert.equal(await rpc(S.barra, "barra_avanzar", { p_pedido: p, p_desde: "pagado" }), "preparando");
  await rpc(S.barra, "barra_avanzar", { p_pedido: p, p_desde: "preparando" });
  const { clave } = await rpc(S.ana, "retiro", { p_pedido: p });
  assert.match(clave, /^\d{4}$/);
  await falla(rpc(S.beto, "retiro", { p_pedido: p }), /listo/);
  await falla(rpc(S.barra, "barra_entregar_mano", { p_pedido: p, p_clave: clave === "1111" ? "2222" : "1111" }), /no es del pedido/);
  await falla(rpc(S.recepcion, "barra_entregar_mano", { p_pedido: p }), /rol/);
  const l0 = await likes("ana"), en = await rpc(S.barra, "barra_entregar_mano", { p_pedido: p, p_clave: clave });
  assert.equal(await likes("ana"), l0 + en.likes);
  assert.equal(await stock(), s0 - 90);
  assert.equal((await rpc(S.barra, "barra_cola", { p_local: id.local })).entregados[0].id, p);
  await rpc(S.barra, "barra_deshacer", { p_pedido: p });
  assert.equal(await stock(), s0);
  assert.equal(await likes("ana"), l0);
  await falla(rpc(S.barra, "barra_deshacer", { p_pedido: p }), /volver atrás/);
  await rpc(S.barra, "barra_alcohol", { p_entrada: id.ent_ana, p_pausar: true });
  assert.equal((await rpc(S.barra, "barra_cola", { p_local: id.local })).pausados[0].nombre, "ana");
  await falla(rpc(S.barra, "barra_entregar_mano", { p_pedido: p }), /en pausa/);
  await rpc(S.barra, "barra_alcohol", { p_entrada: id.ent_ana, p_pausar: false });
  const vieja = await rpc(S.ana, "qr_retiro", { p_pedido: p }), [a, b, c, w] = vieja.split("."), t = [a, b, c, w - 2].join(".");
  await falla(rpc(S.barra, "barra_entregar", { p_qr: `${t}.${(await uno("select privado.firmar($1) f", [t])).f}` }), /captura/);
  await rpc(S.barra, "barra_rechazar", { p_pedido: p, p_motivo: "Otro" });
});
test("venta manual: cobra una vez, descuenta inventario, no da likes y se puede anular", async () => {
  const stock = async () => Number((await uno(`select stock from insumos where id=$1`, [id.pisco])).stock);
  const antes = await stock(), clave = randomUUID(), v = { p_local: id.local, p_items: [{ producto_id: id.sour, cantidad: 2 }], p_medio: "efectivo", p_clave: clave };
  await falla(rpc(S.recepcion, "venta_manual", v), /rol/);
  await falla(rpc(S.ajeno, "venta_manual", v), /rol/);
  await falla(rpc(S.ana, "venta_manual", v), /rol/);
  await falla(rpc(S.barra, "venta_manual", { ...v, p_medio: "cheque" }), /cómo pagó/);
  await falla(rpc(S.barra, "venta_manual", { ...v, p_items: [{ producto_id: id.sour, cantidad: -1 }] }), /entre 1 y 10/);
  const movs = (await uno(`select count(*)::int n from likes_movimientos where noche_id=$1`, [id.noche])).n;
  const r = await Promise.all([rpc(S.barra, "venta_manual", v), rpc(S.barra, "venta_manual", v)]);
  assert.equal(r[0].pedido_id, r[1].pedido_id, "repetir el env\xEDo no cobra dos veces");
  assert.equal(r[0].total, 11e3);
  assert.equal(await stock(), antes - 180);
  assert.equal((await uno(`select count(*)::int n from likes_movimientos where noche_id=$1`, [id.noche])).n, movs);
  const otra = await rpc(S.barra, "venta_manual", { ...v, p_items: [{ producto_id: id.agua, cantidad: 1 }], p_medio: "tarjeta", p_clave: randomUUID() });
  assert.equal((await rpc(S.barra, "barra_manual", { p_local: id.local })).ventas.length, 2);
  await falla(rpc(S.ajeno, "anular_venta_manual", { p_pedido: r[0].pedido_id }), /rol/);
  await q2(`update pedidos set creado = now() - interval '11 minutes' where id = $1`, [r[0].pedido_id]);
  await falla(rpc(S.barra, "anular_venta_manual", { p_pedido: r[0].pedido_id }), /10 minutos/);
  await rpc(S.admin, "anular_venta_manual", { p_pedido: r[0].pedido_id });
  await falla(rpc(S.admin, "anular_venta_manual", { p_pedido: r[0].pedido_id }), /ya está anulada/);
  assert.equal(await stock(), antes);
  assert.ok(otra.codigo > r[0].codigo);
});
test("resultados y caja: cuadran con los pagos y solo los ve administraci\xF3n", async () => {
  await falla(rpc(S.barra, "caja_noche", { p_noche: id.noche }), /rol/);
  await falla(rpc(S.ajeno, "resultados", { p_local: id.local }), /rol/);
  await falla(rpc(S.barra, "guardar_otra_caja", { p_noche: id.noche, p_monto: 1 }), /rol/);
  await rpc(S.admin, "guardar_otra_caja", { p_noche: id.noche, p_monto: 5e4 });
  const { noches: [n2] } = await rpc(S.admin, "resultados", { p_local: id.local });
  assert.equal(n2.con_app, 5);
  assert.equal(n2.ingresados, 8);
  assert.ok(n2.con_match >= 2 && n2.con_match <= 5);
  assert.equal(n2.barra_manual, 1500);
  assert.equal(n2.barra_total, n2.barra_app + 1500 + 5e4);
  const c = await rpc(S.admin, "caja_noche", { p_noche: id.noche }), suma = (k) => c.medios.reduce((s, m) => s + m[k], 0);
  const real = await uno(`select coalesce(sum(g.monto) filter (where g.estado='pagado'),0)::int neto, sum(g.monto)::int cobrado from pagos g where g.local_id=$1 and g.estado<>'pendiente'`, [id.local]);
  assert.equal(suma("neto"), real.neto);
  assert.equal(suma("cobrado"), real.cobrado);
  assert.equal(suma("cobrado"), suma("neto") + suma("reembolsado") + suma("por_reembolsar"));
  assert.equal(c.medios.find((m) => m.medio === "efectivo").neto, 0);
  assert.equal(c.movimientos.reduce((s, m) => s + m.monto, 0), real.cobrado);
  const base2 = { local_id: id.local, nombre: "Sin app", fecha: "2026-12-01", asistentes: 100, ventas_barra: 9e5 };
  assert.ok((await S.barra.from("noches_base").insert(base2)).error);
  assert.equal((await S.admin.from("noches_base").insert(base2)).error, null);
  assert.equal((await S.ajeno.from("noches_base").select("*")).data.length, 0);
  const vieja = (await uno(`insert into noches (local_id,nombre,abre,cierra,cerrada_en) values ($1,'Anterior',now()-interval '8 days',now()-interval '8 days'+interval '5 hours',now()-interval '7 days') returning id`, [id.local])).id;
  await q2(`insert into entradas (noche_id,user_id,estado,ingreso_en) values ($1,$2,'usada',now()-interval '8 days')`, [vieja, id.ana]);
  const ant = (await rpc(S.admin, "resultados", { p_local: id.local })).noches.find((x) => x.id === vieja);
  assert.equal(ant.volvieron, 1);
  assert.equal(ant.retorno_final, false);
  await q2(`delete from noches where id=$1`, [vieja]);
});
test("tablero: los tramos suman lo mismo que el resumen y solo lo ve administraci\xF3n", async () => {
  await falla(rpc(S.barra, "tablero", { p_local: id.local }), /rol/);
  await falla(rpc(S.ajeno, "tablero", { p_local: id.local }), /rol/);
  const t = await rpc(S.admin, "tablero", { p_local: id.local }), suma = (k) => t.tramos.reduce((s, x) => s + (x[k] ?? 0), 0);
  assert.equal(t.id, id.noche);
  assert.equal(suma("ingresos"), t.ingresados);
  assert.equal(suma("barra"), t.ventas_barra);
  assert.ok(t.tramos.every((x) => new Date(x.desde) > /* @__PURE__ */ new Date() === (x.ingresos === null)), "lo que a\xFAn no pasa va sin valor");
  const enCola = (await uno(`select count(*)::int n from pedidos where noche_id=$1 and estado in ('pagado','preparando','listo')`, [id.noche])).n;
  assert.equal(t.cola.nuevos + t.cola.preparando + t.cola.listos, enCola);
});
test("im\xE1genes del local: solo su administraci\xF3n sube, y el resto las ve sin sesi\xF3n", async () => {
  const ruta = `${id.local}/carta/${run}.jpg`;
  assert.ok((await S.barra.storage.from("publico").upload(ruta, jpg())).error);
  assert.ok((await S.ajeno.storage.from("publico").upload(ruta, jpg())).error);
  assert.ok((await S.ana.storage.from("publico").upload(ruta, jpg())).error);
  assert.equal((await S.admin.storage.from("publico").upload(ruta, jpg())).error, null);
  assert.equal((await fetch(S.admin.storage.from("publico").getPublicUrl(ruta).data.publicUrl)).status, 200);
  const poner = (c, imagen) => c.from("productos").update({ imagen }).eq("id", id.agua).select();
  assert.equal((await poner(S.admin, ruta)).data[0].imagen, ruta);
  assert.ok((await poner(S.admin, `${id.otro}/carta/x.jpg`)).error, "no puede apuntar a la carpeta de otro local");
  assert.equal((await poner(S.barra, ruta)).data?.length ?? 0, 0);
  assert.equal((await rpc(S.ana, "carta", { p_local: id.local })).imagenes[id.agua], ruta);
  await S.ajeno.storage.from("publico").remove([ruta]);
  assert.equal((await S.admin.storage.from("publico").list(`${id.local}/carta`)).data.length, 1, "otro local no la borra");
  assert.equal((await S.admin.storage.from("publico").remove([ruta])).data.length, 1);
  assert.equal((await poner(S.admin, null)).error, null);
});
test("eventos y c\xF3digos: borrador oculto, cortes\xEDa con cupo, descuento de una entrada y enlace que mide", async () => {
  const codigo = (await uno("select codigo from locales where id = $1", [id.local])).codigo, C = (x) => `${x}${run}`.toUpperCase().slice(0, 20);
  const evento = async (nombre, dias, extra = {}) => {
    const { data, error } = await S.admin.from("noches").insert({ local_id: id.local, nombre, abre: new Date(Date.now() + dias * 864e5), cierra: new Date(Date.now() + dias * 864e5 + 5 * 36e5), precio_entrada: 1e4, ...extra }).select().single();
    assert.equal(error, null);
    return data.id;
  };
  const n1 = await evento("Uno", 7, { descripcion: "Con banda en vivo" }), n2 = await evento("Dos", 14), oculta = await evento("Borrador", 21, { publicada: false });
  const publicas = (await rpc(nuevo(PUB), "local_por_codigo", { p_codigo: codigo })).noches.map((x) => x.nombre);
  assert.ok(publicas.includes("Uno") && !publicas.includes("Borrador"));
  assert.ok(!(await rpc(S.ana, "noches_disponibles")).some((x) => x.id === oculta));
  await falla(rpc(S.ana, "obtener_entrada", { p_noche: oculta }), /ya no está disponible/);
  const crear = (c, d) => c.from("codigos").insert({ local_id: id.local, nombre: "Prueba", cupo: 5, ...d });
  for (const r2 of ["barra", "ajeno", "ana"]) assert.ok((await crear(S[r2], { codigo: C("NO"), tipo: "enlace" })).error, r2);
  assert.ok((await crear(S.admin, { codigo: C("MAL"), tipo: "cortesia" })).error, "una cortes\xEDa es siempre de una noche");
  assert.ok((await crear(S.ajeno, { local_id: id.otro, codigo: C("MAL"), tipo: "enlace", noche_id: n1 })).error, "la noche es de otro local");
  for (const d of [{ codigo: C("CORT"), tipo: "cortesia", noche_id: n1, cupo: 1 }, { codigo: C("DESC"), tipo: "descuento", descuento_pct: 20 }, { codigo: C("LINK"), tipo: "enlace" }, { codigo: C("BARR"), tipo: "descuento", descuento_pct: 50, aplica: "barra_sin_alcohol", noche_id: id.noche }])
    assert.equal((await crear(S.admin, d)).error, null, d.codigo);
  assert.equal((await S.admin.from("codigos").update({ descuento_pct: 90 }).eq("codigo", C("DESC")).select()).data, null, "el valor repartido no cambia");
  assert.equal((await rpc(nuevo(PUB), "ver_codigo", { p_codigo: C("CORT").toLowerCase() })).noche.nombre, "Uno");
  assert.equal(await rpc(nuevo(PUB), "ver_codigo", { p_codigo: "NOEXISTE" }), null);
  await assert.rejects(rpc(nuevo(PUB), "canjear_codigo", { p_codigo: C("CORT") }));
  const a = await Promise.allSettled(["ana", "beto"].map((p) => rpc(S[p], "canjear_codigo", { p_codigo: C("CORT") })));
  assert.equal(a.filter((x) => x.status === "fulfilled").length, 1);
  const [con2, sin] = a[0].status === "fulfilled" ? ["ana", "beto"] : ["beto", "ana"];
  assert.equal((await rpc(S[con2], "noches_disponibles")).find((x) => x.id === n1).cortesia, true);
  const gratis = await rpc(S[con2], "obtener_entrada", { p_noche: n1 });
  assert.equal(gratis.pago_id, void 0);
  assert.equal((await uno("select tipo from entradas where id = $1", [gratis.entrada_id])).tipo, "Cortes\xEDa");
  assert.equal((await rpc(S[sin], "obtener_entrada", { p_noche: n1 })).monto, 1e4);
  await rpc(S[sin], "canjear_codigo", { p_codigo: C("LINK") });
  await rpc(S[sin], "canjear_codigo", { p_codigo: C("DESC") });
  await rpc(S[sin], "canjear_codigo", { p_codigo: C("DESC") });
  const r = await rpc(S[sin], "obtener_entrada", { p_noche: n1 });
  assert.equal(r.monto, 8e3);
  assert.equal((await uno("select count(*)::int n from pagos where entrada_id = $1", [r.entrada_id])).n, 1);
  await rpc(S[sin], "pagar_simulado", { p_pago: r.pago_id });
  assert.equal((await rpc(S[sin], "noches_disponibles")).find((x) => x.id === n2).precio, 1e4);
  const stats = Object.fromEntries((await rpc(S.admin, "codigos_local", { p_local: id.local })).map((x) => [x.codigo, x]));
  assert.deepEqual([stats[C("LINK")].entradas, stats[C("LINK")].venta, stats[C("DESC")].usos, stats[C("CORT")].entradas], [1, 8e3, 1, 1]);
  await falla(rpc(S.barra, "codigos_local", { p_local: id.local }), /rol/);
  const precio = async (p, x) => (await rpc(S[p], "carta", { p_local: id.local })).productos.find((y) => y.id === x).precio;
  await rpc(S.ana, "canjear_codigo", { p_codigo: C("BARR") });
  assert.deepEqual([await precio("ana", id.agua), await precio("ana", id.sour), await precio("beto", id.agua)], [750, 5500, 1500]);
  assert.equal((await S.admin.from("codigos").update({ activo: false }).eq("codigo", C("BARR")).select()).error, null);
  assert.equal(await precio("ana", id.agua), 1500);
  await falla(rpc(S.beto, "canjear_codigo", { p_codigo: C("BARR") }), /venció/);
  await q2("delete from noches where id in ($1,$2,$3)", [n1, n2, oculta]);
});
test("Instagram personal: solo lo ve el match con quien se comparte, y se puede retirar", async () => {
  const [mt] = await rpc(S.caro, "mis_matches"), otro = mt.persona.user_id, clave = Object.keys(id).find((k) => id[k] === otro && S[k]), ve = async () => (await rpc(S[clave], "mis_matches")).find((x) => x.id === mt.id);
  await falla(rpc(S.caro, "compartir_instagram", { p_match: mt.id, p_si: true }), /agrega/);
  await falla(rpc(S.caro, "guardar_instagram", { p_usuario: "no vale!" }), /Revisa/);
  await rpc(S.caro, "guardar_instagram", { p_usuario: "https://www.instagram.com/Caro.Prueba/?hl=es" });
  assert.equal((await S.caro.from("perfiles").select("instagram").single()).data.instagram, "caro.prueba");
  assert.equal((await ve()).su_instagram, null, "guardarlo no lo muestra");
  assert.doesNotMatch(JSON.stringify((await ve()).persona), /caro\.prueba/);
  assert.equal((await S[clave].from("perfiles").select("instagram").eq("user_id", id.caro)).data.length, 0);
  assert.equal((await S.admin.from("perfiles").select("instagram").eq("user_id", id.caro)).data.length, 0, "el local tampoco");
  await rpc(S.caro, "compartir_instagram", { p_match: mt.id, p_si: true });
  assert.equal((await ve()).su_instagram, "caro.prueba");
  assert.equal((await rpc(S.caro, "mis_matches")).find((x) => x.id === mt.id).mi_instagram, true);
  await rpc(S.caro, "guardar_instagram", { p_usuario: "@otra" });
  assert.equal((await ve()).su_instagram, null, "cambiarlo no revela el nuevo");
  await rpc(S.caro, "compartir_instagram", { p_match: mt.id, p_si: true });
  await rpc(S.caro, "compartir_instagram", { p_match: mt.id, p_si: false });
  assert.equal((await ve()).su_instagram, null);
  await falla(rpc(S.admin, "compartir_instagram", { p_match: mt.id, p_si: true }), /disponible/);
});
test("gustos nuevos y pista sin grabar: cada opci\xF3n de la app se puede guardar, y solo administraci\xF3n cambia el aviso", async () => {
  const { OPCIONES: OPCIONES2 } = await Promise.resolve().then(() => (init_src(), src_exports)), antes = (await S.caro.from("perfiles").select("musica").single()).data.musica;
  await rpc(S.caro, "guardar_perfil", { p: { musica: OPCIONES2.musica } });
  assert.deepEqual((await S.caro.from("perfiles").select("musica").single()).data.musica, OPCIONES2.musica);
  await assert.rejects(rpc(S.caro, "guardar_perfil", { p: { musica: ["Inventada"] } }));
  await rpc(S.caro, "guardar_perfil", { p: { musica: antes } });
  assert.equal((await rpc(S.caro, "mi_noche")).sin_grabar, false, "apagado hasta que el local lo pida");
  for (const s of ["caro", "barra", "recepcion"]) assert.equal((await S[s].from("locales").update({ pista_sin_grabar: true }).eq("id", id.local).select()).data?.length ?? 0, 0);
  assert.equal((await S.admin.from("locales").update({ pista_sin_grabar: true }).eq("id", id.local).select()).data.length, 1);
  assert.equal((await rpc(S.caro, "mi_noche")).sin_grabar, true);
  const otra = (await uno(`insert into noches (local_id, nombre, abre, cierra) values ($1,'Aviso', now()+interval '9 days', now()+interval '9 days 4 hours') returning id`, [id.local])).id;
  assert.equal((await rpc(S.caro, "noches_disponibles")).find((x) => x.id === otra).sin_grabar, true);
  await q2("delete from noches where id = $1", [otra]);
});
test("mesas: una sola persona por mesa, abono, entradas del grupo, llegada y reembolsos que cuadran", async () => {
  const l = (await uno(`insert into locales (nombre, mesas_cancela_h) values ('Mesas ${run}', 24) returning id`)).id;
  await q2("insert into reglas_likes (local_id) values ($1)", [l]);
  for (const r of ["admin", "recepcion", "barra"]) await q2("insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,$3,$3)", [l, id[r], r]);
  const ev = async (n2, abre) => (await uno(`insert into noches (local_id,nombre,abre,cierra,precio_entrada) values ($1,$2,now()+$3::interval,now()+$3::interval+interval '5 hours',8000) returning id`, [l, n2, abre])).id;
  const hoy = await ev("Hoy", "-1 hour"), prox = await ev("Pr\xF3xima", "7 days");
  const mesa = async (d) => {
    const { data, error } = await S.admin.from("mesas").insert({ local_id: l, sector: "VIP", ...d }).select().single();
    if (error) throw error;
    return data.id;
  };
  const vip = await mesa({ nombre: "VIP 1", capacidad: 6, abono: 6e4, minimo: 15e4, entradas: 3 }), alta = await mesa({ nombre: "Alta 1", capacidad: 4 }), interna = await mesa({ nombre: "Due\xF1os", capacidad: 8, en_app: false });
  assert.ok((await S.recepcion.from("mesas").insert({ local_id: l, nombre: "X", capacidad: 2 })).error);
  assert.ok((await S.ana.from("reservas").select("*")).error, "los tel\xE9fonos no se leen directo");
  const res = (p, m, n2 = prox, k = 4) => rpc(S[p], "reservar_mesa", { p_noche: n2, p_mesa: m, p_personas: k, p_motivo: "Cumplea\xF1os" });
  await falla(res("ana", vip, prox, 7), /6 personas/);
  await falla(res("ana", interna), /disponible/);
  assert.equal((await rpc(S.ana, "mesas_noche", { p_noche: prox })).mesas.length, 2);
  const dos = await Promise.allSettled([res("dani", vip), res("eva", vip)]);
  assert.equal(dos.filter((x) => x.status === "fulfilled").length, 1, "dos a la vez: gana una");
  const g = dos[0].status === "fulfilled" ? "dani" : "eva", otra = g === "dani" ? "eva" : "dani", r1 = dos.find((x) => x.status === "fulfilled").value;
  assert.equal(r1.monto, 6e4);
  assert.equal((await rpc(S[g], "mis_mesas")).reservas.length, 0, "sin pagar no hay reserva");
  assert.equal((await rpc(S[otra], "mesas_noche", { p_noche: prox })).mesas.find((m) => m.id === vip).libre, false);
  await q2(`update reservas set vence = now() - interval '1 minute' where id = $1`, [r1.reserva_id]);
  const r2 = await res(otra, vip);
  await rpc(S[g], "pagar_simulado", { p_pago: r1.pago_id });
  assert.equal((await uno("select estado from pagos where id=$1", [r1.pago_id])).estado, "por_reembolsar");
  await falla(rpc(S[g], "pagar_simulado", { p_pago: r2.pago_id }), /no encontrado/);
  await rpc(S[otra], "pagar_simulado", { p_pago: r2.pago_id });
  const mia = (await rpc(S[otra], "mis_mesas")).reservas[0];
  assert.equal(mia.estado, "confirmada");
  assert.equal(mia.entradas, 3);
  assert.equal(mia.usadas, 1, "quien reserva usa una entrada");
  await falla(res(otra, alta), /Ya tienes/);
  assert.equal((await rpc(nuevo(PUB), "ver_codigo", { p_codigo: mia.codigo })).mesa, "VIP 1");
  assert.ok(!(await rpc(S.admin, "codigos_local", { p_local: l })).length, "no se mezclan con las cortes\xEDas");
  await rpc(S.fito, "canjear_codigo", { p_codigo: mia.codigo });
  const inv = await rpc(S.fito, "obtener_entrada", { p_noche: prox });
  assert.equal(inv.pago_id, void 0, "invitada sin pagar");
  await falla(rpc(S.fito, "cancelar_mi_reserva", { p_reserva: mia.id }), /cancelar/);
  assert.equal((await rpc(S[otra], "cancelar_mi_reserva", { p_reserva: mia.id })).devuelve, true);
  assert.equal((await q2("select 1 from entradas where noche_id=$1", [prox])).length, 0);
  assert.equal((await rpc(S.admin, "reembolsos", { p_local: l })).filter((x) => x.mesa === "VIP 1" && x.estado === "por_reembolsar").length, 2);
  await falla(rpc(S.caro, "canjear_codigo", { p_codigo: mia.codigo }), /venció/);
  assert.equal((await rpc(S.caro, "mesas_noche", { p_noche: prox })).mesas.find((m) => m.id === vip).libre, true);
  const r3 = await res("caro", vip, hoy);
  await rpc(S.caro, "pagar_simulado", { p_pago: r3.pago_id });
  const nuevaRes = { p_noche: hoy, p_mesa: alta, p_nombre: "Marta", p_telefono: "+56 9 1234 5678", p_personas: 4, p_motivo: "Empresa", p_nota: "", p_abono: 2e4, p_medio: "transferencia" };
  await falla(rpc(S.recepcion, "reservar_en_local", nuevaRes), /rol/);
  await falla(rpc(S.admin, "reservar_en_local", { ...nuevaRes, p_medio: null }), /cómo pagó/);
  const r4 = await rpc(S.admin, "reservar_en_local", nuevaRes);
  await falla(rpc(S.admin, "reservar_en_local", nuevaRes), /acaba de tomar/);
  await falla(rpc(S.admin, "abonar_reserva", { p_reserva: r4, p_monto: 100, p_medio: "efectivo" }), /ya tiene/);
  const rec = await rpc(S.recepcion, "reservas_noche", { p_noche: hoy });
  assert.doesNotMatch(JSON.stringify(rec), /56912345678|telefono|pagado/);
  await falla(rpc(S.barra, "reservas_noche", { p_noche: hoy }), /rol/);
  await falla(rpc(S.ajeno, "reservas_noche", { p_noche: hoy }), /rol/);
  const e = await rpc(S.caro, "obtener_entrada", { p_noche: hoy });
  assert.equal(e.pago_id, void 0);
  const { qr } = await rpc(S.caro, "qr_entrada", { p_entrada: e.entrada_id });
  assert.equal((await rpc(S.recepcion, "puerta_escanear", { p_qr: qr })).mesa.nombre, "VIP 1");
  await rpc(S.recepcion, "puerta_confirmar", { p_entrada: e.entrada_id });
  assert.equal((await rpc(S.admin, "reservas_noche", { p_noche: hoy })).mesas.find((m) => m.id === vip).reserva.estado, "llego");
  await falla(rpc(S.caro, "cancelar_mi_reserva", { p_reserva: r3.reserva_id }), /cancelar/);
  await falla(rpc(S.recepcion, "marcar_reserva", { p_reserva: r4, p_estado: "no_llego" }), /rol/);
  await rpc(S.admin, "marcar_reserva", { p_reserva: r4, p_estado: "no_llego" });
  assert.equal((await rpc(S.beto, "mesas_noche", { p_noche: hoy })).mesas.find((m) => m.id === alta).libre, true, "si no lleg\xF3, la mesa se vuelve a ofrecer");
  const caja = await rpc(S.admin, "caja_noche", { p_noche: hoy }), venta = await rpc(S.admin, "exportar_ventas", { p_noche: hoy }), suma = (x, k) => x.reduce((t, y) => t + y[k], 0);
  assert.equal(suma(caja.medios.filter((x) => x.concepto === "Mesa"), "neto"), 8e4);
  assert.equal(suma(venta.filter((x) => x.tipo === "mesa"), "monto"), 8e4);
  assert.equal((await rpc(S.admin, "resumen_noche", { p_noche: hoy })).ventas_mesas, 8e4);
  await rpc(S.admin, "cancelar_reserva", { p_reserva: r4, p_devolver: true });
  assert.equal((await rpc(S.admin, "resumen_noche", { p_noche: hoy })).ventas_mesas, 6e4);
  await q2(`update noches set abre = now() - interval '40 days', cierra = now() - interval '40 days' + interval '5 hours' where id = $1`, [hoy]);
  await q2("select public.tarea_cerrar_vencidas()");
  assert.equal((await q2("select 1 from reservas where noche_id=$1 and telefono is not null", [hoy])).length, 0, "los tel\xE9fonos no se guardan para siempre");
  await q2("delete from locales where id = $1", [l]);
});
test("permisos: cada persona hace solo lo que le marcaron, y nadie se los da a s\xED mismo", async () => {
  await sesion("oficina", false);
  const of = S.oficina, { id: fila } = await uno(`insert into equipo (local_id, user_id, nombre, rol) values ($1,$2,'Oficina','oficina') returning id`, [id.local, id.oficina]);
  const dar = async (permisos) => {
    const { data, error } = await S.admin.from("equipo").update({ permisos }).eq("id", fila).select();
    assert.ok(!error && data.length === 1, error?.message);
  };
  const producto = () => of.from("productos").insert({ local_id: id.local, nombre: "Prueba", categoria: "Comida", precio: 1e3, con_alcohol: false }).select();
  assert.ok((await producto()).error);
  await falla(rpc(of, "barra_cola", { p_local: id.local }), /rol/);
  await falla(rpc(of, "puerta_estado", { p_local: id.local }), /rol/);
  await falla(rpc(of, "caja_noche", { p_noche: id.noche }), /rol/);
  await falla(rpc(of, "codigos_local", { p_local: id.local }), /rol/);
  for (const t of ["productos", "insumos", "pedidos", "codigos", "invitados", "promociones", "ayudas"]) assert.equal((await of.from(t).select("*")).data?.length ?? 0, 0, t);
  assert.equal((await of.from("equipo").update({ permisos: ["numeros"] }).eq("id", fila).select()).data?.length ?? 0, 0);
  assert.equal((await of.from("equipo").update({ rol: "admin" }).eq("id", fila).select()).data?.length ?? 0, 0);
  assert.equal((await S.recepcion.from("equipo").update({ permisos: ["barra"] }).eq("user_id", id.recepcion).select()).data?.length ?? 0, 0);
  assert.ok((await S.admin.from("equipo").update({ permisos: ["admin"] }).eq("id", fila)).error, "administraci\xF3n solo se da por rol");
  await dar(["carta"]);
  const p = (await producto()).data[0];
  assert.ok(p);
  assert.ok((await of.from("noches").insert({ local_id: id.local, nombre: "X", abre: new Date(Date.now() + 9e8), cierra: new Date(Date.now() + 9e8 + 36e5) })).error);
  assert.ok(!(await of.storage.from("publico").upload(`${id.local}/carta/${randomUUID()}.jpg`, jpg(), { contentType: "image/jpeg" })).error);
  assert.ok((await of.storage.from("publico").upload(`${id.local}/eventos/${randomUUID()}.jpg`, jpg(), { contentType: "image/jpeg" })).error);
  await of.from("productos").delete().eq("id", p.id);
  await dar(["instagram"]);
  const cod = (tipo, x) => of.from("codigos").insert({ local_id: id.local, noche_id: id.noche, codigo: randomUUID().slice(0, 8).toUpperCase(), nombre: "X", tipo, cupo: 5, ...x }).select();
  assert.ok(!(await cod("enlace")).error);
  assert.ok((await cod("cortesia")).error);
  assert.ok((await cod("descuento", { descuento_pct: 90 })).error);
  assert.ok((await rpc(of, "codigos_local", { p_local: id.local })).every((c) => c.tipo === "enlace"));
  await dar(["numeros", "recepcion", "inventario"]);
  await rpc(of, "caja_noche", { p_noche: id.noche });
  await rpc(of, "puerta_estado", { p_local: id.local });
  await rpc(of, "mover_insumo", { p_insumo: id.pisco, p_motivo: "ajuste", p_delta: 1 });
  await rpc(of, "mover_insumo", { p_insumo: id.pisco, p_motivo: "ajuste", p_delta: -1 });
  await falla(rpc(of, "barra_cola", { p_local: id.local }), /rol/);
  await falla(rpc(of, "cerrar_noche", { p_noche: id.noche }), /rol/);
  await falla(rpc(of, "moderacion", { p_local: id.local }), /rol/);
  await S.admin.from("equipo").update({ activo: false }).eq("id", fila);
  await falla(rpc(of, "caja_noche", { p_noche: id.noche }), /rol/);
  await falla(rpc(of, "puerta_estado", { p_local: id.local }), /rol/);
});
test("conexi\xF3n con el sistema del local: la llave manda, y no salen datos de personas", async () => {
  const k = await rpc(S.admin, "crear_llave", { p_local: id.local, p_nombre: "Caja", p_permisos: ["leer", "carta", "invitados"] }), hash = (t2) => createHash("sha256").update(t2).digest("hex");
  const api = (accion, datos = {}, l = k) => rpc(root2, "api_local", { p_hash: hash(l), p_accion: accion, p_datos: datos });
  await falla(rpc(S.barra, "crear_llave", { p_local: id.local, p_nombre: "X", p_permisos: ["leer"] }), /rol/);
  await falla(rpc(S.admin, "api_local", { p_hash: hash(k), p_accion: "GET carta" }), /permission|denied/);
  assert.ok((await S.admin.from("llaves_api").select("hash")).error, "ni administraci\xF3n puede leer el hash");
  assert.equal((await S.barra.from("llaves_api").select("id")).data.length, 0);
  await falla(api("GET carta", {}, k + "x"), /no válida/);
  await falla(api("DELETE carta"), /no existe/);
  assert.ok((await api("GET eventos")).some((n2) => n2.id === id.noche));
  const v = await api("GET ventas", { evento: id.noche });
  assert.ok(v.length);
  assert.doesNotMatch(JSON.stringify(v), /user|telefono|comprador|\b569\d{8}\b/);
  assert.deepEqual(v, await rpc(S.admin, "exportar_ventas", { p_noche: id.noche }));
  const ajena = (await uno(`insert into noches (local_id, nombre, abre, cierra) values ($1,'Ajena', now()+interval '9 days', now()+interval '9 days 3 hours') returning id`, [id.otro])).id;
  await falla(api("GET ventas", { evento: ajena }), /de este local/);
  await falla(api("POST invitados", { evento: ajena, personas: [{ nombre: "A", telefono: "56911112222" }] }), /de este local/);
  await falla(api("GET ventas", { evento: "x" }), /de este local/);
  await api("PUT carta", { productos: [{ sku: "T1", nombre: "Terremoto", categoria: "Tragos", precio: 4900 }] });
  await api("PUT carta", { productos: [{ sku: "T1", precio: 5200 }] });
  const t = (await api("GET carta")).filter((p) => p.sku === "T1");
  assert.equal(t.length, 1);
  assert.equal(t[0].precio, 5200);
  assert.equal(t[0].nombre, "Terremoto");
  assert.equal(t[0].con_alcohol, true);
  await falla(api("PUT carta", { productos: [{ sku: "T1", precio: 6e3 }, { sku: "T2", nombre: "Malo", categoria: "Otra", precio: 1 }] }), /T2/);
  assert.equal((await api("GET carta")).find((p) => p.sku === "T1").precio, 5200, "un env\xEDo con error no deja nada a medias");
  const personas = [{ nombre: "Compr\xF3 afuera", telefono: "+56 9 7777 1234" }];
  assert.equal((await api("POST invitados", { evento: id.noche, personas })).agregados, 1);
  assert.equal((await api("POST invitados", { evento: id.noche, personas })).agregados, 0);
  const solo = await rpc(S.admin, "crear_llave", { p_local: id.local, p_nombre: "Lectura", p_permisos: ["leer"] });
  await falla(api("PUT carta", { productos: [{ sku: "T1", precio: 1 }] }, solo), /permiso/);
  await S.admin.from("llaves_api").update({ activa: false }).eq("local_id", id.local);
  await falla(api("GET carta"), /anulada/);
  await q2(`delete from productos where local_id = $1 and sku = 'T1'`, [id.local]);
});
test("ventanilla: el boleto entra una vez, pasa a la app sin pagar y no cuenta doble", async () => {
  await Promise.all(["caja", "gina", "hugo"].map((p) => sesion(p)));
  await q2(`insert into equipo (local_id,user_id,nombre,rol) values ($1,$2,'Caja','caja')`, [id.local, id.caja]);
  for (const p of ["gina", "hugo"]) await rpc(S[p], "guardar_perfil", { p: { nombre: p, nacimiento: "1999-05-05" } });
  const van = async () => (await rpc(S.recepcion, "puerta_estado", { p_local: id.local })).ingresados, base2 = await van();
  const venta = { p_local: id.local, p_noche: id.noche, p_cantidad: 2, p_precio: 9e3, p_medio: "tarjeta", p_clave: randomUUID() };
  await falla(rpc(S.barra, "ventanilla_vender", venta), /rol/);
  await falla(rpc(S.ajeno, "ventanilla_vender", venta), /rol/);
  await falla(rpc(S.caja, "ventanilla_vender", { ...venta, p_medio: "cheque" }), /cómo pagó/);
  const v = await rpc(S.caja, "ventanilla_vender", venta), [uno_, dos] = v.codigos;
  assert.equal(v.total, 18e3);
  assert.deepEqual((await rpc(S.caja, "ventanilla_vender", venta)).codigos, v.codigos, "repetir el env\xEDo no vende de nuevo");
  assert.equal(await van(), base2);
  assert.ok((await S.caja.from("boletos").select("*")).error, "los c\xF3digos no se leen directo");
  await falla(rpc(S.caja, "puerta_boleto", { p_local: id.local, p_codigo: uno_ }), /rol/);
  const b = await rpc(S.recepcion, "puerta_boleto", { p_local: id.local, p_codigo: uno_ });
  assert.equal(await rpc(S.recepcion, "puerta_boleto_entra", { p_boleto: b.boleto_id }), base2 + 1);
  assert.equal((await rpc(S.recepcion, "puerta_boleto", { p_local: id.local, p_codigo: uno_ })).usada, true);
  await falla(rpc(S.recepcion, "puerta_boleto_entra", { p_boleto: b.boleto_id }), /ya se usó/);
  const pasar = async (p, codigo) => {
    await rpc(S[p], "canjear_codigo", { p_codigo: codigo.toLowerCase() });
    const n2 = await rpc(S[p], "mi_noche");
    return rpc(S.recepcion, "puerta_escanear", { p_qr: (await rpc(S[p], "qr_entrada", { p_entrada: n2.entrada_id })).qr });
  };
  const g = await pasar("gina", dos);
  assert.equal(g.ya_entro, null);
  await falla(rpc(S.hugo, "canjear_codigo", { p_codigo: dos }), /Otra persona/);
  assert.equal((await rpc(S.recepcion, "puerta_confirmar", { p_entrada: g.entrada_id })).ingresados, base2 + 2);
  await falla(rpc(S.recepcion, "puerta_boleto", { p_local: id.local, p_codigo: dos }), /ya se usó/);
  const h = await pasar("hugo", uno_);
  assert.ok(h.ya_entro, "la puerta ve que ese boleto ya entr\xF3");
  assert.equal((await rpc(S.recepcion, "puerta_confirmar", { p_entrada: h.entrada_id })).ingresados, base2 + 2, "activar la app no suma otra persona");
  await falla(rpc(S.caja, "ventanilla_anular", { p_venta: v.venta_id }), /ya entró/);
  const t = await rpc(S.caja, "ventanilla_vender", { ...venta, p_cantidad: 3, p_medio: "efectivo", p_clave: randomUUID(), p_entran: true });
  assert.equal(await van(), base2 + 5);
  await rpc(S.caja, "ventanilla_anular", { p_venta: t.venta_id });
  assert.equal(await van(), base2 + 2);
  await falla(rpc(S.caja, "ventanilla_anular", { p_venta: t.venta_id }), /ya está anulada/);
  assert.equal((await uno(`select estado from pagos where venta_entrada_id = $1`, [t.venta_id])).estado, "reembolsado");
});
test("caja: el pedido de la app se paga en el local, y lo vendido sin app llega a la barra", async () => {
  await falla(rpc(S.gina, "pagar_simulado", { p_pago: randomUUID(), p_medio: "oro" }), /cómo pagar/);
  const pide = async () => {
    const r = await rpc(S.gina, "crear_pedido", { p_items: [{ producto_id: id.agua, cantidad: 2 }] });
    return { ...r, codigo: await rpc(S.gina, "pagar_en_caja", { p_pago: r.pago_id }) };
  };
  const p = await pide(), mios = async () => rpc(S.gina, "mis_pedidos");
  assert.equal((await mios())[0].estado, "pendiente_pago");
  assert.equal((await mios())[0].en_caja, true);
  assert.ok(!(await rpc(S.barra, "barra_cola", { p_local: id.local })).pedidos.some((x2) => x2.id === p.pedido_id), "sin pagar no llega a la barra");
  const [c] = (await rpc(S.caja, "pedidos_por_cobrar", { p_local: id.local })).pedidos;
  assert.equal(c.codigo, p.codigo);
  assert.equal(c.cliente, "gina");
  await falla(rpc(S.recepcion, "cobrar_pedido", { p_pedido: p.pedido_id, p_medio: "efectivo" }), /rol/);
  await falla(rpc(S.hugo, "cancelar_en_caja", { p_pedido: p.pedido_id }), /no se puede/);
  assert.equal((await rpc(S.caja, "cobrar_pedido", { p_pedido: p.pedido_id, p_medio: "efectivo" })).total, 3e3);
  await falla(rpc(S.caja, "cobrar_pedido", { p_pedido: p.pedido_id, p_medio: "efectivo" }), /ya no está por cobrar/);
  assert.ok((await rpc(S.barra, "barra_cola", { p_local: id.local })).pedidos.some((x2) => x2.id === p.pedido_id));
  const g = await uno(`select proveedor, cobrado_por from pagos where id = $1`, [p.pago_id]);
  assert.equal(g.proveedor, "efectivo");
  assert.equal(g.cobrado_por, id.caja);
  const x = await pide();
  await rpc(S.gina, "cancelar_en_caja", { p_pedido: x.pedido_id });
  assert.equal((await mios())[0].estado, "anulado");
  await pide();
  await pide();
  await pide();
  await falla(pide(), /3 pedidos/);
  await q2(`update pedidos set estado = 'anulado' where estado = 'pendiente_pago' and comprador = $1`, [id.gina]);
  await S.admin.from("locales").update({ medios_pago: ["webpay"] }).eq("id", id.local);
  await falla(pide(), /no recibe el pago en la caja/);
  assert.ok((await S.admin.from("locales").update({ medios_pago: [] }).eq("id", id.local)).error);
  await S.admin.from("locales").update({ medios_pago: ["webpay", "caja"] }).eq("id", id.local);
  assert.deepEqual(await rpc(S.gina, "medios_de_pago", { p_local: id.local }), ["webpay", "caja"]);
  const stock = async () => Number((await uno("select stock from insumos where id=$1", [id.pisco])).stock), antes = await stock();
  const v = await rpc(S.caja, "venta_manual", { p_local: id.local, p_items: [{ producto_id: id.sour, cantidad: 1 }], p_medio: "tarjeta", p_clave: randomUUID(), p_a_barra: true });
  assert.equal((await rpc(S.barra, "barra_cola", { p_local: id.local })).pedidos.find((y) => y.id === v.pedido_id).vale, true);
  assert.equal(await stock(), antes);
  await falla(rpc(S.barra, "barra_entregar_vale", { p_pedido: v.pedido_id }), /no está listo/);
  await alistar(v.pedido_id);
  await falla(rpc(S.caja, "barra_entregar_vale", { p_pedido: v.pedido_id }), /rol/);
  assert.equal(await rpc(S.barra, "barra_entregar_vale", { p_pedido: v.pedido_id }), v.codigo);
  assert.equal(await stock(), antes - 90);
  await falla(rpc(S.barra, "barra_entregar_vale", { p_pedido: p.pedido_id }), /rol/, "un pedido de la app se entrega solo con su c\xF3digo");
});
test("conexi\xF3n: entradas, cobros y ventas del sistema del local quedan registradas una vez", async () => {
  const k = await rpc(S.admin, "crear_llave", { p_local: id.local, p_nombre: "Ticketera", p_permisos: ["leer", "invitados", "cobros"] }), solo = await rpc(S.admin, "crear_llave", { p_local: id.local, p_nombre: "Solo lee", p_permisos: ["leer"] });
  const api = (accion, datos = {}, l = k) => rpc(root2, "api_local", { p_hash: createHash("sha256").update(l).digest("hex"), p_accion: accion, p_datos: { evento: id.noche, ...datos } });
  const entradas = [{ codigo: "TK-1", precio: 7e3, medio: "efectivo" }, { codigo: "TK-2", precio: 7e3, tipo: "VIP" }];
  for (const a of ["POST ventas", "POST pagos", "GET pedidos", "POST entradas"]) await falla(api(a, {}, solo), /permiso/);
  const r = await api("POST entradas", { entradas });
  assert.equal(r.agregadas, 2);
  assert.deepEqual(await api("POST entradas", { entradas }), { ...r, agregadas: 0 });
  await falla(rpc(S.gina, "canjear_codigo", { p_codigo: "TK-1" }), /no existe/, "el c\xF3digo impreso por otro sistema se puede adivinar: no sirve en la app");
  const b = await rpc(S.recepcion, "puerta_boleto", { p_local: id.local, p_codigo: "TK-1" });
  assert.equal(b.origen, "externo");
  await rpc(S.recepcion, "puerta_boleto_entra", { p_boleto: b.boleto_id });
  await falla(api("POST entradas", { entradas: [{ codigo: "TK-1", estado: "anulada" }] }), /ya se usó/);
  assert.equal((await api("POST entradas", { entradas: [{ codigo: "TK-2", estado: "anulada" }] })).anuladas, 1);
  await falla(rpc(S.recepcion, "puerta_boleto", { p_local: id.local, p_codigo: "TK-2" }), /anulada/);
  assert.deepEqual((await api("GET entradas")).filter((x) => x.codigo).map((x) => [x.codigo, x.estado]).sort(), [["TK-1", "usada"], ["TK-2", "anulada"]]);
  const o = await rpc(S.gina, "crear_pedido", { p_items: [{ producto_id: id.agua, cantidad: 1 }] }), codigo = await rpc(S.gina, "pagar_en_caja", { p_pago: o.pago_id }), lista = await api("GET pedidos");
  assert.equal(lista[0].pedido, codigo);
  assert.doesNotMatch(JSON.stringify(lista), /gina|cliente/);
  assert.equal((await api("POST pagos", { pagos: [{ pedido: codigo, medio: "tarjeta", boleta: "B-9" }] })).cobrados, 1);
  assert.equal((await api("POST pagos", { pagos: [{ pedido: codigo }] })).cobrados, 0);
  assert.equal((await uno(`select estado from pedidos where id = $1`, [o.pedido_id])).estado, "pagado");
  const ventas = [{ referencia: "V-1", medio: "efectivo", productos: [{ nombre: "Piscola", cantidad: 2, precio: 4500 }] }];
  assert.equal((await api("POST ventas", { ventas })).registradas, 1);
  assert.equal((await api("POST ventas", { ventas })).registradas, 0);
  await falla(api("POST ventas", { ventas: [{ referencia: "V-2", productos: [{ sku: "NO", cantidad: 1, precio: 1 }] }] }), /no está en la carta/);
  const caja = await rpc(S.admin, "caja_noche", { p_noche: id.noche }), real = await uno(`select sum(g.monto)::int t from pagos g left join entradas e on e.id = g.entrada_id left join ventas_entrada ve on ve.id = g.venta_entrada_id left join reservas rv on rv.id = g.reserva_id left join pedidos p on p.id = g.pedido_id where $1 in (e.noche_id, ve.noche_id, rv.noche_id, p.noche_id) and g.estado <> 'pendiente' and g.monto > 0`, [id.noche]);
  assert.equal(caja.movimientos.reduce((s, m) => s + m.monto, 0), real.t);
  assert.deepEqual([...new Set(caja.movimientos.map((m) => m.canal))].sort(), ["app", "caja", "manual", "otro_sistema", "ventanilla"]);
  const n2 = await rpc(S.admin, "resumen_noche", { p_noche: id.noche });
  assert.equal(n2.ventas_entradas + n2.ventas_barra + n2.ventas_mesas, caja.medios.reduce((s, m) => s + m.neto, 0));
  assert.ok(n2.papel.ventanilla === 2 && n2.papel.externas === 1);
  const tb = await rpc(S.admin, "tablero", { p_local: id.local });
  assert.equal(tb.tramos.reduce((s, x) => s + (x.ingresos ?? 0), 0), tb.ingresados);
});
test("papeles: privados, con fecha de la foto, y solo de quien tiene el permiso", async () => {
  const L = { local_id: id.local }, { data: [p], error } = await S.admin.from("papeles").insert({ ...L, nombre: "Resoluci\xF3n sanitaria", estado: "listo", vence: "2020-01-01" }).select();
  assert.ok(!error, error?.message);
  const ruta = `${id.local}/${randomUUID()}.jpg`, sube = (c, r) => c.storage.from("papeles").upload(r, jpg(), { contentType: "image/jpeg" });
  assert.ok((await sube(S.barra, ruta)).error);
  assert.ok((await sube(S.ajeno, ruta)).error);
  assert.ok((await sube(S.admin, `${id.otro}/x.jpg`)).error, "no sube a la carpeta de otro local");
  assert.equal((await sube(S.admin, ruta)).error, null);
  const q1 = (await S.admin.from("papeles").update({ archivo: ruta }).eq("id", p.id).select()).data[0];
  assert.ok(q1.archivo_en, "queda la fecha de la foto");
  assert.ok((await S.admin.from("papeles").update({ archivo_en: "2020-01-01" }).eq("id", p.id)).error, "nadie cambia esa fecha a mano");
  assert.ok((await S.admin.from("papeles").update({ archivo: `${id.otro}/x.jpg` }).eq("id", p.id)).error);
  for (const x of ["barra", "recepcion", "ajeno", "ana"]) {
    assert.equal((await S[x].from("papeles").select("*")).data?.length ?? 0, 0, x);
    assert.ok((await S[x].storage.from("papeles").createSignedUrl(ruta, 60)).error, x);
  }
  await falla(rpc(S.barra, "avisos_plan", { p_local: id.local }), /rol/);
  assert.equal((await rpc(S.admin, "avisos_plan", { p_local: id.local })).papeles.length, 1);
  assert.equal((await S.admin.from("noches").update({ publicada: true }).eq("id", id.noche).select()).data.length, 1);
});
test("planificador: un plan por evento, permisos, plata real que cuadra con la caja y nada de otro local", async () => {
  const plan = { p_noche: id.noche, p_tipo: "club", p_plata: { personas: 100, gasto: 9e3 }, p_tarjetas: [{ zona: "permisos", titulo: "Permiso municipal", para: "2020-01-01" }, { zona: "personal", titulo: "Guardias", para: "2030-01-01", cantidad: 4, costo: 45e3 }], p_horas: [{ hora: "23:00", que: "Se abre la puerta" }] };
  for (const x of ["barra", "recepcion", "ajeno", "ana"]) await falla(rpc(S[x], "crear_plan", plan), /rol/);
  await rpc(S.admin, "crear_plan", plan);
  await falla(rpc(S.admin, "crear_plan", plan), /ya tiene un plan/);
  const d = await rpc(S.admin, "plan_noche", { p_noche: id.noche }), [a, b] = d.tarjetas;
  assert.deepEqual([d.plan.precio, a.titulo, b.cantidad, d.horas.length], [8e3, "Permiso municipal", 4, 1]);
  assert.equal(d.papeles[0].nombre, "Resoluci\xF3n sanitaria");
  const caja = (await rpc(S.admin, "caja_noche", { p_noche: id.noche })).medios, suma = (c) => caja.filter((m) => m.concepto === c).reduce((t, m) => t + m.neto, 0);
  assert.ok(suma("Barra") > 0);
  assert.deepEqual([d.real.entrada, d.real.barra], [suma("Entrada"), suma("Barra")]);
  assert.equal(d.real.personas, (await rpc(S.admin, "resumen_noche", { p_noche: id.noche })).ingresados);
  assert.equal((await rpc(S.admin, "avisos_plan", { p_local: id.local })).eventos[0].atrasadas, 1);
  await sesion("plan", false);
  const { id: fila } = await uno(`insert into equipo (local_id, user_id, nombre, rol, permisos) values ($1,$2,'Plan','oficina','{planificar}') returning id`, [id.local, id.plan]);
  const suyo = await rpc(S.plan, "plan_noche", { p_noche: id.noche });
  assert.equal(suyo.real, null);
  assert.equal(suyo.gasto_habitual, null);
  assert.equal((await S.plan.from("plan_tarjetas").update({ estado: 2 }).eq("id", a.id).select()).data[0].estado, 2);
  assert.equal((await S.plan.from("planes").update({ personas: 150 }).eq("noche_id", id.noche).select()).data[0].personas, 150);
  const base2 = { noche_id: id.noche, local_id: id.local, titulo: "X", para: "2030-01-01" };
  assert.equal((await S.plan.from("plan_tarjetas").insert({ ...base2, zona: "publico" }).select()).error, null);
  assert.ok((await S.plan.from("plan_tarjetas").insert({ ...base2, zona: "otra" })).error);
  assert.ok((await S.ajeno.from("plan_tarjetas").insert({ ...base2, local_id: id.otro, zona: "publico" })).error, "no cuelga tarjetas del evento de otro local");
  assert.equal((await S.plan.from("papeles").select("*")).data.length, 0);
  assert.ok((await S.plan.from("planes").insert({ noche_id: id.noche, local_id: id.local, tipo: "club" })).error);
  await S.admin.from("equipo").update({ permisos: [] }).eq("id", fila);
  await falla(rpc(S.plan, "plan_noche", { p_noche: id.noche }), /rol/);
  for (const t of ["planes", "plan_tarjetas", "plan_horas"]) for (const x of ["plan", "barra", "ajeno", "ana"]) assert.equal((await S[x].from(t).select("*")).data?.length ?? 0, 0, `${t} ${x}`);
});
test("asistente: administraci\xF3n o quien tenga el permiso, con tope por mes y sin datos de clientes ni contactos", async () => {
  await db.query(`update equipo set permisos = '{planificar,papeles,numeros}' where local_id = $1 and user_id = $2`, [id.local, id.plan]);
  for (const x of ["plan", "barra", "recepcion", "ajeno", "ana"]) await falla(rpc(S[x], "ia_abrir", { p_local: id.local, p_noche: id.noche }), /rol/);
  const usos = () => uno("select count(*)::int as n from ia_usos where local_id = $1", [id.local]);
  assert.equal((await usos()).n, 0, "lo rechazado no gasta");
  const a = await rpc(S.admin, "ia_abrir", { p_local: id.local, p_noche: id.noche }), t = JSON.stringify(a.datos);
  assert.deepEqual([a.usadas, a.tope], [1, 300]);
  assert.ok(a.datos.plan.tarjetas.length && a.datos.insumos.length && a.datos.plan.equipo.some((e) => e.cargo === "barra"));
  assert.equal((await rpc(S.admin, "ia_abrir", { p_local: id.local })).datos.plan, null);
  await db.query("delete from ia_usos where id <> $1", [a.uso]);
  assert.ok(!/"(telefono|correo|contacto|user_id|equipo_id|archivo|nota)"/.test(t), "no salen contactos ni archivos");
  await falla(rpc(S.admin, "ia_abrir", { p_local: id.otro }), /rol/);
  await db.query(`update equipo set permisos = '{asistente,proveedores}' where local_id = $1 and user_id = $2`, [id.local, id.plan]);
  const suyo = await rpc(S.plan, "ia_abrir", { p_local: id.local, p_noche: id.noche });
  assert.deepEqual(["proveedores", "insumos", "personas", "turnos", "artistas", "ultimos_30_dias", "plan"].map((k) => !!suyo.datos[k]), [true, true, false, false, false, false, false]);
  assert.ok(suyo.datos.documentos.every((x) => x.tipo !== "liquidacion" && x.tipo !== "permiso"));
  await falla(rpc(S.plan, "ia_estado", { p_local: id.local }), /rol/);
  await db.query("delete from ia_usos where id = $1", [suyo.uso]);
  const g = (await uno("select grupo from locales where id = $1", [id.local])).grupo;
  await db.query(`insert into ia_llaves (grupo, cifrada, pista) values ($1, 'secreta', 'abcd')`, [g]);
  await db.query("update locales set ia_tope = 0 where id = $1", [id.local]);
  assert.equal((await rpc(S.admin, "ia_abrir", { p_local: id.local })).propia, true);
  const st = await rpc(S.admin, "ia_estado", { p_local: id.local });
  assert.equal(st.pista, "abcd");
  assert.ok(!JSON.stringify(st).includes("secreta"));
  assert.ok((await S.admin.from("ia_llaves").select("*")).error);
  await db.query("delete from ia_llaves");
  await db.query("delete from ia_usos where id <> $1", [a.uso]);
  for (const x of ["ana", "beto"]) assert.ok(id[x] && !t.includes(id[x]), "no salen personas de la app");
  assert.ok(!/telefono|denuncia|mensaje|match/i.test(Object.keys(a.datos).join()));
  await db.query("update locales set ia_tope = 1 where id = $1", [id.local]);
  await falla(rpc(S.admin, "ia_abrir", { p_local: id.local, p_noche: id.noche }), /Ya se usaron las 1 preguntas/);
  await db.query(`update ia_usos set creado = now() - interval '40 days' where local_id = $1`, [id.local]);
  assert.equal((await rpc(S.admin, "ia_abrir", { p_local: id.local, p_noche: id.noche })).usadas, 1, "el mes nuevo parte de cero");
  assert.ok((await S.admin.from("locales").update({ ia_tope: 9999 }).eq("id", id.local).select()).error, "el tope no se cambia desde el portal");
  assert.ok((await S.admin.from("ia_usos").select("*")).error);
  const f = a.datos.plan.tarjetas[0];
  await db.query(`update plan_tarjetas set cambiada = now() - interval '9 days' where id = $1`, [f.id]);
  await S.admin.from("plan_tarjetas").update({ orden: 7 }).eq("id", f.id);
  const cuando = async () => (await uno(`select now() - cambiada < interval '1 minute' as recien from plan_tarjetas where id = $1`, [f.id])).recien;
  assert.equal(await cuando(), false, "moverla no es un cambio");
  await S.admin.from("plan_tarjetas").update({ detalle: "Otro" }).eq("id", f.id);
  assert.equal(await cuando(), true);
});
test("personal, proveedores y artistas: cada quien ve lo suyo, las cuentas cuadran y nada sale del local", async () => {
  const L = id.local, bien = async (p) => {
    const { data, error } = await p;
    assert.ok(!error, error?.message);
    return data;
  }, stock = async () => Number((await uno("select stock from insumos where id = $1", [id.pisco])).stock);
  const [pers] = await bien(S.admin.from("personas").insert({ local_id: L, nombre: "Guardia Uno", cargo: "Guardia", valor: 4e4, equipo_id: (await uno("select id from equipo where local_id = $1 and user_id = $2", [L, id.recepcion])).id }).select()), [otra] = await bien(S.admin.from("personas").insert({ local_id: L, nombre: "Guardia Dos", cargo: "Guardia" }).select());
  const ajena = await uno(`insert into personas (local_id, nombre, cargo) values ($1, 'De otra empresa', 'Guardia') returning id`, [id.otro]);
  for (const x of ["barra", "recepcion", "ajeno", "ana"]) {
    for (const t2 of ["personas", "turnos", "proveedores", "compras", "compra_items", "artistas", "presentaciones", "egresos"]) assert.equal((await S[x].from(t2).select("*").eq("local_id", L)).data?.length ?? 0, 0, `${x} no ve ${t2}`);
    for (const [f, a] of [["personal", { p_local: L }], ["compras_local", { p_local: L }], ["artistas_local", { p_local: L }], ["vigilancia", { p_local: L }], ["turnos_noche", { p_noche: id.noche }], ["pedir_turnos", { p_noche: id.noche, p_cargo: "Guardia", p_cantidad: 1, p_entra: "22:00", p_sale: "05:00", p_valor: 0 }], ["guardar_compra", { p_local: L, p_datos: {} }]]) await falla(rpc(S[x], f, a), /rol/);
  }
  const ids = await rpc(S.admin, "pedir_turnos", { p_noche: id.noche, p_cargo: "Guardia", p_cantidad: 5, p_entra: "22:00", p_sale: "05:00", p_valor: 0, p_personas: [pers.id, otra.id] });
  assert.equal(ids.length, 5);
  await falla(rpc(S.admin, "pedir_turnos", { p_noche: id.noche, p_cargo: "G", p_cantidad: 1, p_entra: "22:00", p_sale: "05:00", p_valor: 0, p_personas: [ajena.id] }), /foreign key|llave/i);
  const de = async () => Object.fromEntries((await rpc(S.admin, "turnos_noche", { p_noche: id.noche })).map((t2) => [t2.id, t2]));
  let t = await de();
  assert.deepEqual([t[ids[0]].estado, t[ids[0]].valor, t[ids[4]].estado], ["avisado", 4e4, "abierto"]);
  const mios = await rpc(S.recepcion, "mis_turnos");
  assert.equal(mios.length, 1);
  assert.deepEqual(await rpc(S.barra, "mis_turnos"), []);
  await falla(rpc(S.barra, "responder_turno", { p_turno: ids[0], p_si: true }), /cambió/);
  await rpc(S.recepcion, "responder_turno", { p_turno: ids[0], p_si: true });
  assert.equal((await de())[ids[0]].estado, "confirmado");
  await bien(S.admin.from("turnos").update({ estado: "llego" }).eq("id", ids[0]).select());
  t = await de();
  assert.ok(t[ids[0]].llego_en);
  await falla(rpc(S.recepcion, "responder_turno", { p_turno: ids[0], p_si: false }), /cambió/);
  const pago = { p_tipo: "turno", p_id: ids[0], p_monto: 15e3, p_medio: "efectivo", p_clave: randomUUID() };
  await falla(rpc(S.barra, "anotar_pago", pago), /rol/);
  const e1 = await rpc(S.admin, "anotar_pago", pago);
  assert.equal(await rpc(S.admin, "anotar_pago", pago), e1);
  assert.equal((await rpc(S.admin, "personal", { p_local: L })).personas.find((x) => x.id === pers.id).debe, 25e3);
  await falla(rpc(S.ajeno, "quitar_pago", { p_pago: e1 }), /rol/);
  await falla(rpc(S.recepcion, "pagos_anotados", { p_tipo: "turno", p_id: ids[0] }), /rol/);
  const [prov] = await bien(S.admin.from("proveedores").insert({ local_id: L, nombre: "Licores", dias_pago: 15 }).select()), antes = await stock(), item = (x = {}) => ({ insumo_id: id.pisco, nombre: "Pisco", cantidad: 12, medida: "botella", rinde: 750, ...x });
  await falla(rpc(S.admin, "guardar_compra", { p_local: L, p_datos: { proveedor_id: prov.id, items: [] } }), /al menos un producto/);
  const insAjeno = (await uno(`insert into insumos (local_id, nombre, unidad) values ($1, 'Ajeno', 'ml') returning id`, [id.otro])).id;
  await falla(rpc(S.admin, "guardar_compra", { p_local: L, p_datos: { proveedor_id: prov.id, items: [item({ insumo_id: insAjeno })] } }), /foreign key|llave/i);
  const c = await rpc(S.admin, "guardar_compra", { p_local: L, p_datos: { proveedor_id: prov.id, total: 9e4, items: [item(), { nombre: "Flete", cantidad: 1 }] } });
  await rpc(S.admin, "marcar_compra", { p_compra: c, p_estado: "enviada" });
  const suyo = (await rpc(S.admin, "compras_local", { p_local: L })).compras.find((x) => x.id === c).items[0];
  await rpc(S.admin, "recibir_compra", { p_compra: c, p_items: [{ id: suyo.id, recibido: 10 }] });
  assert.equal(await stock(), antes + 7500);
  await falla(rpc(S.admin, "recibir_compra", { p_compra: c }), /ya se recibió/);
  await falla(rpc(S.admin, "marcar_compra", { p_compra: c, p_estado: "anulada" }), /ya se recibió/);
  const e2 = await rpc(S.admin, "anotar_pago", { p_tipo: "compra", p_id: c, p_monto: 3e4, p_medio: "transferencia", p_clave: randomUUID() });
  assert.equal((await rpc(S.admin, "compras_local", { p_local: L })).proveedores[0].debe, 6e4);
  await falla(rpc(S.admin, "deshacer_recepcion", { p_compra: c }), /pagos anotados/);
  await rpc(S.admin, "quitar_pago", { p_pago: e2 });
  await rpc(S.admin, "deshacer_recepcion", { p_compra: c });
  assert.equal(await stock(), antes);
  const [art] = await bien(S.admin.from("artistas").insert({ local_id: L, nombre: "DJ Prueba", genero: "Trap" }).select()), [s] = await bien(S.admin.from("presentaciones").insert({ local_id: L, noche_id: id.noche, artista_id: art.id, hora: "00:30", termina: "02:00", monto: 3e5 }).select());
  assert.deepEqual(await rpc(S.ana, "cartel_noche", { p_noche: id.noche }), []);
  await bien(S.admin.from("presentaciones").update({ estado: "confirmado" }).eq("id", s.id).select());
  assert.deepEqual(await rpc(S.ana, "cartel_noche", { p_noche: id.noche }), [{ hora: "00:30", genero: "Trap", nombre: "DJ Prueba", instagram: null }]);
  const ruta = `${L}/${randomUUID()}.jpg`;
  assert.equal((await S.admin.storage.from("papeles").upload(ruta, jpg(), { contentType: "image/jpeg" })).error, null);
  await bien(S.admin.from("papeles").insert({ local_id: L, nombre: "Contrato", tipo: "contrato", estado: "tramite", persona_id: pers.id, archivo: ruta }).select());
  await bien(S.admin.from("papeles").insert({ local_id: L, nombre: "Boleta", tipo: "boleta", estado: "listo", persona_id: pers.id, monto: 1e5, retencion: 15e3, vence: "2020-01-01" }).select());
  const con2 = (permisos) => q2("update equipo set permisos = $3 where local_id = $1 and user_id = $2", [L, id.barra, permisos]), ve = async () => (await S.barra.from("papeles").select("tipo").eq("local_id", L)).data.map((x) => x.tipo).sort(), abre = async () => !(await S.barra.storage.from("papeles").createSignedUrl(ruta, 60)).error;
  await con2(["papeles"]);
  assert.ok(!(await ve()).some((x) => x !== "permiso"));
  assert.equal(await abre(), false);
  assert.ok((await S.barra.from("papeles").insert({ local_id: L, nombre: "x", tipo: "liquidacion" }).select()).error);
  await con2(["personal"]);
  assert.deepEqual(await ve(), ["boleta", "contrato"]);
  assert.equal(await abre(), true);
  const areas = async (x) => new Set((await rpc(S[x], "vigilancia", { p_local: L })).map((v) => v.area));
  assert.deepEqual([...await areas("barra")], ["personal"]);
  const todo = await rpc(S.admin, "vigilancia", { p_local: L });
  for (const r of [/^Faltan 3 personas: Guardia/, /^Contrato sin firmar/, /^Pago atrasado: Boleta/]) assert.ok(todo.some((v) => r.test(v.que)), String(r));
  assert.equal((await rpc(S.admin, "avisos_plan", { p_local: L })).papeles.length, (await q2(`select 1 from papeles where local_id = $1 and tipo = 'permiso' and (estado <> 'listo' or vence < now())`, [L])).length);
  await con2([]);
  await falla(rpc(S.barra, "vigilancia", { p_local: L }), /rol/);
  await q2("delete from turnos where local_id = $1", [L]);
});
test("informes: las cifras las pone la base, seg\xFAn los permisos, y quedan como estaban", async () => {
  const hoy = (await uno(`select (now() at time zone 'America/Santiago')::date::text as d`)).d, rango = { p_local: id.local, p_desde: (await uno(`select ((now() at time zone 'America/Santiago')::date - 20)::text as d`)).d, p_hasta: hoy };
  for (const x of ["barra", "recepcion", "ajeno", "ana"]) {
    await falla(rpc(S[x], "informe_datos", rango), /rol/);
    await falla(rpc(S[x], "guardar_informe", { p_local: id.local, p_datos: { titulo: "x", desde: hoy, hasta: hoy, bloques: ["noches"] } }), /rol/);
  }
  const d = await rpc(S.admin, "informe_datos", rango), caja = await rpc(S.admin, "caja_noche", { p_noche: id.noche }), n2 = d.noches.find((x) => x.nombre === caja.nombre), neto = (c) => caja.medios.filter((m) => m.concepto === c).reduce((s, m) => s + m.neto, 0);
  assert.deepEqual([n2.entradas, n2.mesas, n2.barra], [neto("Entrada"), neto("Mesa"), neto("Barra") + (caja.otra_caja ?? 0)], "cuadra con la caja");
  assert.equal(n2.total, n2.entradas + n2.mesas + n2.barra);
  assert.equal(d.medios.reduce((s, m) => s + m.monto, 0), d.noches.reduce((s, x) => s + x.total, 0) - (caja.otra_caja ?? 0));
  const v = await rpc(S.admin, "guardar_informe", { p_local: id.local, p_datos: { titulo: "Para socios", para: "Socios", desde: rango.p_desde, hasta: hoy, bloques: ["cuenta", "noches"], texto: "Bien", datos: { noches: [] } } });
  const [i] = (await S.admin.from("informes").select("*").eq("id", v)).data;
  assert.equal(i.datos.noches.length, d.noches.length, "nadie manda las cifras desde afuera");
  assert.ok((await S.admin.from("informes").update({ datos: {} }).eq("id", v)).error);
  await q2(`update equipo set permisos = '{numeros}' where local_id = $1 and user_id = $2`, [id.local, id.barra]);
  assert.equal((await S.barra.from("informes").select("*")).data.length, 0, "cada quien ve los suyos");
  const p = await rpc(S.barra, "informe_datos", rango);
  assert.deepEqual([!!p.noches, !!p.personal, !!p.proveedores, !!p.permisos], [true, false, false, false]);
  await q2(`update equipo set permisos = '{}' where local_id = $1 and user_id = $2`, [id.local, id.barra]);
  await falla(rpc(S.admin, "informe_datos", { ...rango, p_desde: "2020-01-01" }), /hasta un año/);
  assert.equal((await S.admin.from("informes").delete().eq("id", v).select()).data.length, 1);
});
test("varios locales: se crean copiando, corren la misma noche y nada se mezcla", async () => {
  const datos = { tipo: "evento", nombre: "Playa", direccion: "Dichato", aforo: 900 };
  for (const x of ["barra", "recepcion", "ajeno", "ana", "plan"]) await falla(rpc(S[x], "crear_local", { p_desde: id.local, p_datos: datos, p_copiar: [] }), /rol/);
  const playa = await rpc(S.admin, "crear_local", { p_desde: id.local, p_datos: datos, p_copiar: ["carta", "equipo", "mesas"] });
  await falla(rpc(S.admin, "crear_local", { p_desde: id.local, p_datos: datos, p_copiar: [] }), /ese nombre/);
  const cuenta = (t, l2, w = "true") => uno(`select count(*)::int as n from ${t} x where local_id = $1 and ${w}`, [l2]).then((r2) => r2.n);
  assert.equal(await cuenta("productos", playa), await cuenta("productos", id.local, "activo"));
  assert.equal(await cuenta("insumos", playa, "stock <> 0"), 0);
  assert.equal(await cuenta("mesas", playa), await cuenta("mesas", id.local, "activa"));
  assert.equal(await cuenta("equipo", playa), await cuenta("equipo", id.local, `activo and rol <> 'totem'`));
  const r = async (l2) => (await db.query(`select p.nombre, i.nombre as insumo, r.cantidad::float from recetas r join productos p on p.id = r.producto_id join insumos i on i.id = r.insumo_id where p.local_id = $1 and i.local_id = $1 and p.activo order by 1, 2`, [l2])).rows;
  assert.ok((await r(playa)).length);
  assert.deepEqual(await r(playa), await r(id.local));
  const { data: [n2], error } = await S.admin.from("noches").insert({ local_id: playa, nombre: "Fiesta", abre: new Date(Date.now() - 36e5), cierra: new Date(Date.now() + 36e5), precio_entrada: 5e3 }).select();
  assert.equal(error, null);
  const antes = (await rpc(S.recepcion, "puerta_estado", { p_local: id.local })).adentro;
  await rpc(S.recepcion, "puerta_sin_app", { p_local: playa });
  assert.equal((await rpc(S.recepcion, "puerta_estado", { p_local: id.local })).adentro, antes);
  await rpc(S.admin, "ventanilla_vender", { p_local: playa, p_noche: n2.id, p_cantidad: 2, p_precio: 5e3, p_medio: "efectivo", p_clave: crypto.randomUUID(), p_entran: true, p_tipo: "General" });
  const l = await rpc(S.admin, "mis_locales"), aqui = l.find((x) => x.id === id.local), alla = l.find((x) => x.id === playa);
  assert.equal(l.length, 2);
  assert.deepEqual([alla.ahora.adentro, alla.ahora.entradas, alla.ventas, alla.tipo], [3, 1e4, 1e4, "evento"]);
  const caja = (await rpc(S.admin, "caja_noche", { p_noche: id.noche })).medios, neto = (c) => caja.filter((m) => m.concepto === c).reduce((t, m) => t + m.neto, 0);
  assert.deepEqual([aqui.ahora.entradas, aqui.ahora.mesas], [neto("Entrada"), neto("Mesa")]);
  for (const x of ["barra", "plan", "ana"]) assert.deepEqual(await rpc(S[x], "mis_locales"), []);
  assert.ok(!(await rpc(S.ajeno, "mis_locales")).some((x) => [id.local, playa].includes(x.id)), "otra empresa no los ve");
  const ins = async (l2) => await uno("select id, stock::float from insumos where local_id = $1 order by nombre limit 1", [l2]), a1 = await ins(id.local);
  await falla(rpc(S.barra, "traspasar_insumo", { p_insumo: a1.id, p_local: playa, p_cantidad: 5 }), /rol/);
  await falla(rpc(S.admin, "traspasar_insumo", { p_insumo: a1.id, p_local: id.otro, p_cantidad: 5 }), /rol/);
  await falla(rpc(S.admin, "traspasar_insumo", { p_insumo: a1.id, p_local: playa, p_cantidad: -5 }), /cuánto/);
  await rpc(S.admin, "traspasar_insumo", { p_insumo: a1.id, p_local: playa, p_cantidad: 5 });
  assert.deepEqual([(await ins(id.local)).stock, (await ins(playa)).stock], [a1.stock - 5, 5]);
  const e = await uno(`select id from equipo where local_id = $1 and user_id = $2`, [id.local, id.barra]);
  await db.query("delete from equipo where local_id = $1 and user_id = $2", [playa, id.barra]);
  await falla(rpc(S.ajeno, "sumar_al_local", { p_equipo: e.id, p_local: id.otro, p_rol: "barra", p_permisos: [] }), /rol/);
  await falla(rpc(S.admin, "sumar_al_local", { p_equipo: e.id, p_local: id.otro, p_rol: "barra", p_permisos: [] }), /rol/);
  await rpc(S.admin, "sumar_al_local", { p_equipo: e.id, p_local: playa, p_rol: "barra", p_permisos: [] });
  await falla(rpc(S.admin, "sumar_al_local", { p_equipo: e.id, p_local: playa, p_rol: "barra", p_permisos: [] }), /ya está/);
  await falla(rpc(S.admin, "archivar_local", { p_local: playa, p_si: true }), /abierto o por venir/);
  await rpc(S.admin, "cerrar_noche", { p_noche: n2.id });
  await falla(rpc(S.barra, "archivar_local", { p_local: playa, p_si: true }), /rol/);
  await rpc(S.admin, "archivar_local", { p_local: playa, p_si: true });
  assert.equal((await rpc(S.admin, "mis_locales")).find((x) => x.id === playa).ventas, 1e4);
  assert.ok((await S.admin.from("locales").update({ grupo: id.otro }).eq("id", id.local).select()).error, "nadie cambia de empresa un local");
  await db.query("insert into ia_usos (local_id) values ($1)", [playa]);
  await db.query("update locales set ia_tope = 2 where grupo = (select grupo from locales where id = $1)", [id.local]);
  await falla(rpc(S.admin, "ia_abrir", { p_local: id.local, p_noche: id.noche }), /las 2 preguntas/);
});
test("pa\xEDses: un lugar toma la moneda, la hora y la edad de su territorio, y no cambia de moneda con ventas hechas", async () => {
  const terr = async (d) => (await uno(`insert into territorios (padre, pais, tipo, nombre, moneda, decimales, idioma, zona, edad_entrada, palabras) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`, d)).id;
  assert.deepEqual(await rpc(S.admin, "territorios_cargados"), [], "ning\xFAn pa\xEDs viene cargado de antes");
  const de = await terr([null, "DE", "Pa\xEDs", "Alemania", "EUR", 2, "de-DE", "Europe/Berlin", 18, { documento: "Ausweis" }]), ba = await terr([de, "XX", "Land", "Baviera", null, null, null, null, null, { retencion: "Steuer" }]), mu = await terr([ba, "DE", "Municipio", "M\xFAnich", null, null, null, null, 21, {}]);
  await falla(terr([de, "DE", "Land", "Sin hora", null, null, null, "Marte/Olimpo", null, {}]), /zona horaria/);
  await falla(db.query("update territorios set padre = $1, tipo = $2 where id = $3", [mu, "Land", ba]), /dentro de sí/);
  await falla(rpc(S.barra, "territorios_cargados"), /administración/);
  assert.ok((await S.admin.from("territorios").select("id")).error, "la tabla no se lee directo");
  assert.equal((await rpc(S.admin, "territorios_cargados")).length, 3);
  const nuevo2 = await rpc(S.admin, "crear_local", { p_desde: id.local, p_datos: { nombre: "Gira M\xFAnich", tipo: "evento", aforo: 500, territorio_id: mu }, p_copiar: ["carta"] });
  const f = (await rpc(S.admin, "mis_locales")).find((x) => x.id === nuevo2).formato;
  assert.deepEqual([f.moneda, f.dec, f.zona, f.edad, f.palabras], ["EUR", 2, "Europe/Berlin", 21, { documento: "Ausweis", retencion: "Steuer" }]);
  assert.equal((await q2("select 1 from productos where local_id = $1 and not pausado", [nuevo2])).length, 0, "los precios copiados en otra moneda esperan revisi\xF3n");
  const plata = async (l, n2) => (await uno("select privado.plata($1, $2) as t", [l, n2])).t;
  assert.deepEqual([await plata(nuevo2, 125050), await plata(nuevo2, 300), await plata(id.local, 125e4)], ["1.250,50 EUR", "3 EUR", "$1.250.000"]);
  await falla(db.query("select privado.ubicar($1, $2)", [id.local, de]), /ya tiene movimientos/);
  assert.ok((await S.admin.from("locales").update({ moneda: "USD" }).eq("id", id.local).select()).error, "la moneda no la cambia el local");
  assert.equal((await S.admin.from("locales").update({ edad_entrada: 25 }).eq("id", nuevo2).select("edad_entrada").single()).data.edad_entrada, 25);
  await rpc(S.admin, "archivar_local", { p_local: nuevo2, p_si: true });
  await db.query("update locales set territorio_id = null where id = $1", [nuevo2]);
  await db.query("delete from territorios where id = $1", [de]);
});
test("leyes de cada lugar: se cargan al elegirlo, se revisan antes de usarse y calculan plazos por evento, persona, artista y mes", async () => {
  const L = id.local;
  await q2(`insert into central_equipo (user_id, nombre) values ($1, 'Central') on conflict do nothing`, [id.ajeno]);
  const C = S.ajeno;
  for (const [f, a] of [["central_territorios", {}], ["central_guardar_territorio", { p: { pais: "CL", nombre: "Chile", moneda: "CLP", zona: "America/Santiago" } }], ["central_clientes", {}], ["central_avisos", {}], ["central_historia", {}]]) {
    await falla(rpc(S.admin, f, a), /central/);
    await falla(rpc(S.ana, f, a), /central/);
  }
  const cl = await rpc(C, "central_guardar_territorio", { p: { pais: "CL", tipo: "Pa\xEDs", nombre: "Chile", moneda: "CLP", decimales: 0, idioma: "es-CL", zona: "America/Santiago" } }), rm = await rpc(C, "central_guardar_territorio", { p: { padre: cl, tipo: "Regi\xF3n", nombre: "Metropolitana" } }), stgo = await rpc(C, "central_guardar_territorio", { p: { padre: rm, tipo: "Comuna", nombre: "Santiago" } });
  await rpc(C, "central_ubicar", { p_local: L, p_territorio: stgo });
  let n2 = await rpc(S.admin, "normas", { p_local: L });
  assert.equal(n2.lugar, "Chile, Metropolitana, Santiago");
  assert.deepEqual([n2.reglas, n2.exigencias], [[], []]);
  const dia = (d2) => new Date(Date.now() + d2 * 864e5), noche = (await uno(`insert into noches (local_id, nombre, abre, cierra, precio_entrada) values ($1, 'Aniversario', $2, $3, 5000) returning id`, [L, dia(20), new Date(+dia(20) + 5 * 36e5)])).id, pers = (await uno(`insert into personas (local_id, nombre, cargo, trato) values ($1, 'Con Contrato', 'Barra', 'contrato') returning id`, [L])).id;
  const art = (await uno(`insert into artistas (local_id, nombre, pais) values ($1, 'De Afuera', 'AR') returning id`, [L])).id, pres = (await uno(`insert into presentaciones (local_id, noche_id, artista_id, hora, termina, monto) values ($1,$2,$3,'01:00', '02:00', 1000) returning id`, [L, noche, art])).id;
  const r = (clave, area, aplica, x = {}) => ({ clave, area, titulo: "Regla " + clave, aplica, detalle: "Detalle", ...x }), paquete = {
    reglas: [r("patente", "permisos", "local"), r("aviso", "permisos", "evento", { dias: 10, unidad: "habiles" }), r("masivo", "permisos", "evento", { condiciones: { personas_min: 3001 }, dias: 90 }), r("contrato", "personal", "persona", { dias: 15, cuando: "despues", condiciones: { trato: ["contrato"] } }), r("retener", "artistas", "artista", { dias: 0, condiciones: { artista_extranjero: true } }), r("iva", "impuestos", "mes", { condiciones: { dia: 12 } })],
    tasas: [{ clave: "ret", nombre: "Retenci\xF3n", sobre: "honorarios", pct: 15.25, enlace: "https://www.sii.cl/" }],
    feriados: [],
    palabras: { tributario: "RUT" }
  };
  await falla(rpc(C, "central_cargar", { p_territorio: cl, p_paquete: { reglas: [r("mala", "permisos", "local", { enlace: "javascript:alert(1)" })] }, p_origen: "archivo" }), /check/);
  assert.deepEqual(await rpc(C, "central_cargar", { p_territorio: cl, p_paquete: paquete, p_origen: "archivo" }), { reglas: 6, tasas: 1, feriados: 0, iguales: 0 });
  assert.deepEqual((await rpc(S.admin, "normas", { p_local: L })).reglas, [], "un borrador no llega al local");
  assert.equal(await rpc(C, "central_activar", { p_territorio: cl, p_ids: null }), 7);
  n2 = await rpc(S.admin, "normas", { p_local: L });
  const de = (t, ref) => n2.exigencias.find((e) => e.titulo === "Regla " + t && (!ref || e.ref === ref));
  assert.equal(n2.reglas.length, 6);
  assert.equal(de("masivo"), void 0, "un evento chico no es masivo");
  assert.deepEqual([de("patente").estado, de("patente").limite], ["falta", null]);
  assert.equal(de("contrato", pers).de, "Con Contrato");
  assert.equal(de("retener", pres).estado, "falta");
  assert.equal(n2.tasas[0].pct, 15.25);
  let d = new Date(Date.parse((await uno(`select to_char(abre at time zone 'America/Santiago', 'YYYY-MM-DD') as d from noches where id = $1`, [noche])).d)), k = 10;
  while (k) {
    d = new Date(+d - 864e5);
    if (d.getUTCDay() % 6) k--;
  }
  assert.equal(de("aviso", noche).limite, d.toISOString().slice(0, 10), "diez d\xEDas h\xE1biles antes");
  await rpc(C, "central_cargar", { p_territorio: stgo, p_paquete: { feriados: [{ fecha: d.toISOString().slice(0, 10), nombre: "Feriado local" }] }, p_origen: "a mano" });
  await rpc(C, "central_activar", { p_territorio: stgo });
  do
    d = new Date(+d - 864e5);
  while (!(d.getUTCDay() % 6));
  n2 = await rpc(S.admin, "normas", { p_local: L });
  assert.equal(de("aviso", noche).limite, d.toISOString().slice(0, 10));
  const c = (x) => ({ p_local: L, p_regla: x.regla, p_ref: x.ref, p_periodo: x.periodo }), patente = de("patente");
  await falla(rpc(S.barra, "cumplir", { ...c(patente), p_estado: "listo" }), /rol/);
  await falla(rpc(S.barra, "normas", { p_local: L }), /rol/);
  await falla(rpc(S.admin, "cumplir", { ...c(patente), p_ref: randomUUID(), p_estado: "listo" }), /ya no se exige/);
  await q2(`update equipo set permisos = '{personal}' where local_id = $1 and user_id = $2`, [L, id.barra]);
  assert.deepEqual([...new Set((await rpc(S.barra, "normas", { p_local: L })).exigencias.map((e) => e.area))], ["personal"]);
  await rpc(S.barra, "cumplir", { ...c(de("contrato", pers)), p_estado: "listo" });
  await falla(rpc(S.barra, "cumplir", { ...c(patente), p_estado: "listo" }), /rol/);
  await q2(`update equipo set permisos = '{}' where local_id = $1 and user_id = $2`, [L, id.barra]);
  await rpc(S.admin, "cumplir", { ...c(patente), p_estado: "listo", p_vence: dia(200).toISOString().slice(0, 10) });
  n2 = await rpc(S.admin, "normas", { p_local: L });
  assert.equal(de("patente").estado, "listo");
  await rpc(S.admin, "cumplir", { ...c(patente), p_estado: "listo", p_vence: dia(5).toISOString().slice(0, 10) });
  n2 = await rpc(S.admin, "normas", { p_local: L });
  assert.equal(de("patente").estado, "renovar");
  assert.ok((await rpc(S.admin, "vigilancia", { p_local: L })).some((v) => v.ir === "normas" && /Hay que renovar: Regla patente/.test(v.que)));
  assert.deepEqual(await rpc(C, "central_cargar", { p_territorio: cl, p_paquete: { reglas: [{ ...paquete.reglas[0], detalle: "Cambi\xF3" }, paquete.reglas[1]] }, p_origen: "ia" }), { reglas: 1, tasas: 0, feriados: 0, iguales: 1 });
  await rpc(C, "central_activar", { p_territorio: cl });
  n2 = await rpc(S.admin, "normas", { p_local: L });
  assert.deepEqual([de("patente").detalle, de("patente").estado, n2.reglas.length], ["Cambi\xF3", "renovar", 6]);
  await rpc(S.admin, "cumplir", { ...c(de("patente")), p_estado: "falta" });
  n2 = await rpc(S.admin, "normas", { p_local: L });
  assert.equal(de("patente").estado, "falta");
  await falla(rpc(C, "central_borrar_territorio", { p_id: cl }), /Hay locales/);
  assert.equal((await rpc(C, "central_reglas", { p_territorio: stgo })).heredadas, 6);
  for (const t of ["reglas", "tasas", "feriados", "cumplimientos", "central_equipo", "central_registro", "clientes", "cobros", "avisos_plataforma"]) assert.ok((await S.admin.from(t).select("*")).error, t + " no se lee directo");
  await q2("delete from presentaciones where id = $1", [pres]);
  await q2("delete from artistas where id = $1", [art]);
  await q2("delete from personas where id = $1", [pers]);
  await q2("delete from noches where id = $1", [noche]);
  await q2("update locales set territorio_id = null where id = $1", [L]);
  await rpc(C, "central_borrar_territorio", { p_id: cl });
});
test("central: clientes, m\xF3dulos, mensualidad, suspensi\xF3n y avisos, sin cortar una noche ni borrar nada", async () => {
  const C = S.ajeno, otro = (await uno("select grupo from locales where id = $1", [id.otro])).grupo, mio = (await uno("select grupo from locales where id = $1", [id.local])).grupo, G = (p) => rpc(C, "central_guardar_cliente", { p_cliente: mio, p });
  await falla(rpc(S.admin, "central_guardar_cliente", { p_cliente: mio, p: { mensualidad: 0 } }), /central/);
  await falla(rpc(S.admin, "central_estado", { p_cliente: mio, p_estado: "activo" }), /central/);
  await falla(G({ estado: "activo" }), /no se cambia/);
  await falla(G({ modulos: ["inventado"] }), /check/);
  await falla(G({ marca: { color: "red;}" } }), /check/);
  const todos = (await uno("select modulos from clientes where id = $1", [mio])).modulos;
  await G({ modulos: todos.filter((m) => !["proveedores", "mesas", "varios", "match"].includes(m)) });
  await falla(rpc(S.admin, "compras_local", { p_local: id.local }), /rol|plan/);
  await rpc(S.admin, "personal", { p_local: id.local });
  await falla(rpc(S.admin, "crear_local", { p_desde: id.local, p_datos: { nombre: "Uno m\xE1s" }, p_copiar: [] }), /plan/);
  assert.equal((await rpc(S.ana, "mi_noche")).con_match, false);
  assert.equal((await S.admin.from("proveedores").select("id")).data.length, 0);
  assert.equal((await rpc(S.admin, "mi_cuenta", { p_local: id.local })).modulos.includes("mesas"), false);
  await G({ modulos: todos });
  assert.equal((await rpc(S.ana, "mi_noche")).con_match, true);
  await rpc(C, "central_estado", { p_cliente: mio, p_estado: "suspendido", p_mensaje: "Falta un pago" });
  await rpc(S.admin, "resumen_noche", { p_noche: id.noche }).catch((e) => assert.doesNotMatch(e.message, /rol/));
  await rpc(S.recepcion, "mi_cuenta", { p_local: id.local }).then((x) => {
    assert.equal(x.abierta, true);
    assert.equal("mensualidad" in x, false, "el equipo no ve los pagos");
  });
  await falla(rpc(S.admin, "crear_local", { p_desde: id.local, p_datos: { nombre: "Prueba " + run }, p_copiar: [] }), /nombre/);
  const borr = (await uno(`insert into noches (local_id, nombre, abre, cierra, publicada) values ($1, 'Por publicar', now() + interval '9 days', now() + interval '9 days 5 hours', false) returning id`, [id.local])).id;
  const pub = await S.admin.from("noches").update({ publicada: true }).eq("id", borr).select();
  assert.match(pub.error?.message ?? "", /pago pendiente/);
  await rpc(C, "central_estado", { p_cliente: mio, p_estado: "activo" });
  await rpc(C, "central_estado", { p_cliente: otro, p_estado: "suspendido", p_mensaje: "Falta un pago" });
  const v = await rpc(S.ajeno, "mi_cuenta", { p_local: id.otro });
  assert.deepEqual([v.estado, v.abierta, v.mensaje], ["suspendido", false, "Falta un pago"]);
  await falla(rpc(S.ajeno, "personal", { p_local: id.otro }), /rol/);
  assert.equal((await S.ajeno.from("locales").select("nombre").eq("id", id.otro)).data.length, 1, "el nombre se ve igual");
  await rpc(C, "central_estado", { p_cliente: otro, p_estado: "activo" });
  await rpc(S.ajeno, "personal", { p_local: id.otro });
  await rpc(C, "central_guardar_cliente", { p_cliente: otro, p: { mensualidad: 9e4, dia_cobro: 1, gracia_dias: 0, suspende_solo: true } });
  await q2(`update clientes set creado = now() - interval '3 months' where id = $1`, [otro]);
  await rpc(C, "central_revisar_cobros");
  await rpc(C, "central_revisar_cobros");
  const ks = await q2("select * from cobros where cliente_id = $1", [otro]);
  assert.equal(ks.length, 1);
  assert.equal(ks[0].monto, 9e4);
  const est = async () => (await uno("select estado from clientes where id = $1", [otro])).estado, vence = (dias) => q2("update cobros set vence = current_date - $2::int where id = $1", [ks[0].id, dias]);
  await vence(3);
  await rpc(C, "central_revisar_cobros");
  assert.equal(await est(), "limitado");
  await vence(20);
  await rpc(C, "central_revisar_cobros");
  assert.equal(await est(), "suspendido");
  await rpc(C, "central_cobro", { p_cobro: ks[0].id, p_estado: "pagado", p_medio: "transferencia" });
  assert.equal(await est(), "activo");
  await falla(rpc(C, "central_cobrar", { p_cliente: otro, p_concepto: "Mensualidad", p_monto: 1, p_vence: "2030-01-01" }), /se crea sola/);
  await rpc(C, "central_cobrar", { p_cliente: otro, p_concepto: "Capacitaci\xF3n", p_monto: 5e4, p_vence: "2030-01-01" });
  assert.equal((await rpc(S.ajeno, "mi_cuenta", { p_local: id.otro })).cobros.length, 2);
  const av = await rpc(C, "central_avisar", { p: { titulo: "Novedades", texto: "Hay un m\xF3dulo nuevo", clientes: [mio] } }), ve = async (x, l) => (await rpc(S[x], "mi_cuenta", { p_local: l })).avisos.length;
  assert.deepEqual([await ve("admin", id.local), await ve("barra", id.local), await ve("ajeno", id.otro)], [1, 0, 0]);
  await rpc(S.admin, "aviso_visto", { p_aviso: av });
  assert.equal(await ve("admin", id.local), 0);
  assert.equal((await rpc(C, "central_avisos"))[0].vistos, 1);
  const nv = await rpc(C, "central_crear_cliente", { p: { nombre: "Productora Nueva", local: "Sala Uno", aforo: 200 } });
  const todosC = await rpc(C, "central_clientes"), suyo = todosC.find((x) => x.id === nv.cliente);
  assert.deepEqual([suyo.locales, suyo.estado], [1, "prueba"]);
  assert.ok(!/venta|recaud|telefono_asist/.test(Object.keys(suyo).join()));
  assert.equal((await rpc(C, "central_cliente", { p_cliente: nv.cliente })).lugares.length, 1);
  await falla(rpc(S.admin, "central_cliente", { p_cliente: mio }), /central/);
  assert.ok((await rpc(C, "central_historia")).historia.length > 5);
  await q2("delete from noches where id = $1", [borr]);
  await q2("delete from central_equipo where user_id = $1", [id.ajeno]);
  await falla(rpc(C, "central_clientes"), /central/);
});
test("boletas y facturas por correo: solo lo que calza se registra solo, nada se repite y nada se paga", async () => {
  const L = id.local, bien = async (p) => {
    const { data, error } = await p;
    assert.ok(!error, error?.message);
    return data;
  }, entra = (x) => rpc(root2, "recibir_documento", { p_local: L, p: { verificado: true, lectura: "ia", tipo: "factura", moneda: "CLP", huella: randomUUID(), fecha: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), ...x } }), de = async (r) => uno("select * from recibidos where id = $1", [r.id]);
  await falla(rpc(S.admin, "recibir_documento", { p_local: L, p: {} }), /permission|permiso/);
  await falla(rpc(S.admin, "abrir_buzon", { p_clave: "x" }), /permission|permiso/);
  await falla(rpc(S.barra, "mi_buzon", { p_local: L }), /rol/);
  const b = await rpc(S.admin, "mi_buzon", { p_local: L });
  assert.match(b.clave, /^[0-9a-f]{12}$/);
  assert.equal(await rpc(root2, "abrir_buzon", { p_clave: b.clave }), L);
  const b2 = await rpc(S.admin, "mi_buzon", { p_local: L, p_nuevo: true });
  assert.equal(await rpc(root2, "abrir_buzon", { p_clave: b.clave }), null);
  assert.equal(await rpc(root2, "abrir_buzon", { p_clave: b2.clave }), L);
  const [prov] = await bien(S.admin.from("proveedores").insert({ local_id: L, nombre: "Bebidas \xD1u\xF1oa Ltda.", correo: "Facturas@bebidas.test", dias_pago: 10 }).select()), c = await rpc(S.admin, "guardar_compra", { p_local: L, p_datos: { proveedor_id: prov.id, total: 119e3, items: [{ nombre: "Bebidas", cantidad: 10 }] } });
  await rpc(S.admin, "marcar_compra", { p_compra: c, p_estado: "enviada" });
  const f = { folio: "F-1", emisor: "BEBIDAS NUNOA LTDA", de: "facturas@bebidas.test", monto: 119e3, emisor_huella: "aaa", huella: "uno-" + run }, r1 = await entra(f), d1 = await de(r1);
  assert.deepEqual([r1.estado, d1.solo, d1.compra_id, d1.proveedor_id], ["registrado", true, c, prov.id]);
  const papel = await uno("select * from papeles where id = $1", [d1.papel_id]);
  assert.deepEqual([papel.pagado, papel.origen, papel.monto, papel.folio], [null, "correo", 119e3, "F-1"]);
  assert.equal((await q2("select 1 from egresos where compra_id = $1", [c])).length, 0, "no paga");
  const rep = await entra(f);
  assert.deepEqual([rep.repetido, rep.id], [true, r1.id]);
  assert.match((await de(await entra({ ...f, huella: randomUUID() }))).motivos.join(), /con ese número/);
  const motivo = async (x, re) => {
    const r = await entra(x), d = await de(r);
    assert.equal(d.estado, "revisar");
    assert.match(d.motivos.join(" "), re);
    return d;
  };
  await motivo({ ...f, folio: "F-2", huella: randomUUID(), monto: 5e5 }, /No hay un pedido por ese monto/);
  await motivo({ ...f, folio: "F-3", huella: randomUUID(), verificado: false }, /No se pudo comprobar/);
  await motivo({ ...f, folio: "F-4", huella: randomUUID(), cambia_banco: true }, /cuenta de banco nueva/);
  await motivo({ ...f, folio: "F-5", huella: randomUUID(), ajena: true }, /otra empresa/);
  await motivo({ ...f, folio: "F-6", huella: randomUUID(), moneda: "EUR" }, /EUR/);
  await motivo({ ...f, folio: "F-7", huella: randomUUID(), emisor_huella: "otra" }, /con otro RUT/);
  await motivo({ ...f, folio: "F-8", huella: randomUUID(), de: "x@otra.test", emisor_huella: "" }, /solo por el nombre/);
  await motivo({ lectura: "no", asunto: "Boleta" }, /No se pudo leer/);
  await motivo({ tipo: "otro", emisor: "X" }, /No parece/);
  const n2 = await motivo({ emisor: "Gasf\xEDter Soto", de: "soto@correo.test", monto: 45e3, folio: "9", emisor_huella: "bbb" }, /primera vez/);
  assert.equal((await S.barra.from("recibidos").select("id").eq("local_id", L)).data?.length ?? 0, 0);
  await falla(rpc(S.barra, "registrar_recibido", { p_id: n2.id, p: {} }), /rol/);
  await falla(rpc(S.admin, "registrar_recibido", { p_id: n2.id, p: { tipo: "boleta", monto: 100, retencion: 200 } }), /retención/);
  await falla(rpc(S.admin, "registrar_recibido", { p_id: n2.id, p: { monto: 0 } }), /total/);
  const p1 = await rpc(S.admin, "registrar_recibido", { p_id: n2.id, p: { de: "nuevo", monto: 45e3 } });
  assert.equal(await rpc(S.admin, "registrar_recibido", { p_id: n2.id, p: {} }), p1, "doble toque");
  const d3 = await de(n2);
  assert.ok(d3.proveedor_id);
  const otra = await entra({ emisor: "Soto", de: "nuevo@soto.test", monto: 46e3, folio: "10", emisor_huella: "bbb" });
  assert.equal(otra.estado, "registrado", "la reconoce por su n\xFAmero, y el monto es parecido al anterior");
  await falla(rpc(S.admin, "descartar_recibido", { p_id: n2.id }), /registrada/);
  await rpc(S.admin, "volver_a_revisar", { p_id: n2.id });
  assert.equal((await q2("select 1 from papeles where id = $1", [p1])).length, 0);
  await rpc(S.admin, "descartar_recibido", { p_id: n2.id });
  await q2(`update papeles set pagado = current_date where id = $1`, [papel.id]);
  await falla(rpc(S.admin, "volver_a_revisar", { p_id: r1.id }), /pagada/);
  assert.ok((await rpc(S.admin, "vigilancia", { p_local: L })).some((x) => x.ir === "recibidos"));
  await q2(`update recibidos set resuelto_en = now() - interval '100 days' where id = $1`, [n2.id]);
  await rpc(root2, "tarea_recibidos_por_borrar");
  assert.equal(await de(n2), void 0);
  const tope = (await uno("select ia_tope from locales where id = $1", [L])).ia_tope;
  await q2("update locales set ia_tope = 1000 where id = $1", [L]);
  assert.equal((await rpc(root2, "leer_con_ia", { p_local: L, p_de: "facturas@bebidas.test" })).puede, true);
  await q2("update locales set ia_tope = 0 where id = $1", [L]);
  assert.equal((await rpc(root2, "leer_con_ia", { p_local: L, p_de: "" })).puede, false);
  await q2("update locales set ia_tope = $2 where id = $1", [L, tope]);
});
test("eventos privados: qui\xE9n entra, cu\xE1ndo se sabe el lugar, entrada para dos y nadie aparece sin elegirlo", async () => {
  const L = (await uno(`insert into locales (nombre, direccion) values ($1, 'Calle Real 100') returning id`, ["Reservado " + run])).id;
  await q2("insert into reglas_likes (local_id, match_con_espejo) values ($1, true)", [L]).catch(() => q2("insert into reglas_likes (local_id) values ($1)", [L]));
  for (const [u, r] of [["admin", "admin"], ["recepcion", "recepcion"], ["totem", "totem"]]) await q2("insert into equipo (local_id, user_id, nombre, rol) values ($1, $2, $3, $4)", [L, id[u], u, r]);
  const gente = ["galia", "hilda", "irma", "jano"];
  for (const p of gente) {
    await sesion(p);
    await rpc(S[p], "guardar_perfil", { p: { nombre: p, nacimiento: "1999-03-03", trabajo: "Banco", ciudad: "Talca" } });
  }
  const evento = async (d) => {
    const { data, error } = await S.admin.from("noches").insert({ local_id: L, nombre: "Baile de m\xE1scaras", nombre_publico: "Encuentro", descripcion: "Con antifaz", abre: new Date(Date.now() - 36e5), cierra: new Date(Date.now() + 36e5), precio_entrada: 2e4, precio_dos: 3e4, lugar: "Casona 45", lugar_zona: "Barrio Italia", lugar_desde: new Date(Date.now() + 9e5), discreta: true, acceso: "solicitud", ...d }).select().single();
    assert.equal(error, null);
    return data.id;
  };
  const N = await evento({}), oculta = await evento({ acceso: "invitacion", abre: new Date(Date.now() + 9e8), cierra: new Date(Date.now() + 91e7) }), ver = async (p, n2 = N) => (await rpc(S[p], "noches_disponibles")).find((x) => x.id === n2);
  const g = await ver("galia");
  assert.deepEqual([g.nombre, g.descripcion, g.direccion, g.lugar.zona, g.puede, g.solicitud], ["Encuentro", "", null, "Barrio Italia", false, null]);
  assert.doesNotMatch(JSON.stringify([g, await rpc(nuevo(PUB), "local_por_codigo", { p_codigo: (await uno("select codigo from locales where id = $1", [L])).codigo })]), /máscaras|antifaz|Casona/);
  assert.equal(await ver("galia", oculta), void 0);
  await falla(rpc(S.galia, "obtener_entrada", { p_noche: oculta }), /ya no está/);
  await falla(rpc(S.galia, "pedir_acceso", { p_noche: oculta }), /ya no está/);
  await falla(rpc(S.galia, "obtener_entrada", { p_noche: N }), /pide acceso/);
  assert.equal(await rpc(S.galia, "pedir_acceso", { p_noche: N, p_mensaje: "Voy con Hugo" }), "pendiente");
  await rpc(S.irma, "pedir_acceso", { p_noche: N });
  for (const x of ["recepcion", "ajeno", "galia"]) await falla(rpc(S[x], "solicitudes_local", { p_local: L }), /rol/);
  const lista = await rpc(S.admin, "solicitudes_local", { p_local: L }), de = (n2) => lista.find((x) => x.nombre === n2).id;
  assert.equal(lista.length, 2);
  assert.ok((await rpc(S.admin, "vigilancia", { p_local: L })).some((x) => /^2 personas esperan/.test(x.que)));
  await falla(rpc(S.galia, "responder_acceso", { p_id: de("galia"), p_aprobar: true }), /rol/);
  await rpc(S.admin, "responder_acceso", { p_id: de("galia"), p_aprobar: true });
  await rpc(S.admin, "responder_acceso", { p_id: de("irma"), p_aprobar: false });
  assert.deepEqual([(await ver("galia")).nombre, (await ver("galia")).direccion, (await ver("irma")).solicitud], ["Baile de m\xE1scaras", null, "rechazada"]);
  assert.equal(await rpc(S.irma, "pedir_acceso", { p_noche: N }), "rechazada", "insistir no reabre");
  await falla(rpc(S.irma, "obtener_entrada", { p_noche: N }), /pide acceso/);
  const una = await rpc(S.galia, "obtener_entrada", { p_noche: N });
  assert.equal(una.monto, 2e4);
  const dos = await rpc(S.galia, "obtener_entrada", { p_noche: N, p_dos: true });
  assert.equal(dos.monto, 3e4);
  await rpc(S.galia, "pagar_simulado", { p_pago: dos.pago_id });
  let mia = await rpc(S.galia, "mi_noche");
  assert.ok(mia.dos.codigo);
  assert.deepEqual([mia.lugar.direccion, mia.lugar.oculto, mia.con_espejo], [null, true, false], "falta para la hora");
  await falla(rpc(S.admin, "responder_acceso", { p_id: de("galia"), p_aprobar: false }), /ya tiene/);
  assert.equal((await rpc(nuevo(PUB), "ver_codigo", { p_codigo: mia.dos.codigo })).dos, "galia");
  await rpc(S.hilda, "canjear_codigo", { p_codigo: mia.dos.codigo });
  const h = await rpc(S.hilda, "obtener_entrada", { p_noche: N });
  assert.equal(h.pago_id, void 0);
  await falla(rpc(S.jano, "canjear_codigo", { p_codigo: mia.dos.codigo }), /todas las veces/);
  assert.equal((await rpc(S.galia, "mi_noche")).dos.nombre, "hilda");
  await S.admin.from("noches").update({ lugar_desde: new Date(Date.now() - 1e3) }).eq("id", N);
  assert.equal((await rpc(S.hilda, "mi_noche")).lugar.direccion, "Casona 45");
  assert.equal((await ver("irma")).direccion, null, "a la hora solo lo sabe quien tiene entrada");
  const fono = async (p) => (await uno("select phone from auth.users where id = $1", [id[p]])).phone, socio = (d) => S.admin.from("socios").insert({ local_id: L, nombre: "Joel", ...d }).select();
  assert.ok((await S.recepcion.from("socios").select("*")).data.length === 0);
  assert.ok((await S.ajeno.from("socios").insert({ local_id: L, nombre: "X", telefono: "56911111111" })).error);
  const { data: [so] } = await socio({ telefono: await fono("jano"), descuento_pct: 50, vence: "2020-01-01" });
  assert.equal(await ver("jano", oculta), void 0, "vencido");
  await S.admin.from("socios").update({ vence: null }).eq("id", so.id);
  const j = await ver("jano", oculta);
  assert.deepEqual([j.puede, j.socio, j.precio, j.precio_dos], [true, true, 1e4, 15e3]);
  assert.equal((await rpc(S.jano, "obtener_entrada", { p_noche: oculta })).monto, 1e4);
  for (const [p, e] of [["galia", dos.entrada_id], ["hilda", h.entrada_id]]) {
    const { qr } = await rpc(S[p], "qr_entrada", { p_entrada: e });
    await rpc(S.recepcion, "puerta_escanear", { p_qr: qr });
    await rpc(S.recepcion, "puerta_confirmar", { p_entrada: e });
    await falla(rpc(S.totem, "espejo_iniciar", { p_qr: (await rpc(S[p], "qr_entrada", { p_entrada: e })).qr }), /discreta/);
  }
  const ruta = `galeria/${id.galia}/${randomUUID()}.jpg`;
  assert.equal((await S.galia.storage.from("fotos").upload(ruta, jpg())).error, null);
  await q2(`insert into fotos (user_id, ruta, tipo, estado) values ($1, $2, 'galeria', 'aprobada')`, [id.galia, ruta]);
  const foto = async () => !(await S.hilda.storage.from("fotos").createSignedUrl(ruta, 60)).error;
  await rpc(S.hilda, "aparecer", { p_como: "fotos" });
  assert.deepEqual(await rpc(S.hilda, "explorar"), []);
  await falla(rpc(S.hilda, "dar_like", { p_user: id.galia }), /ya no está/);
  await rpc(S.galia, "aparecer", { p_como: "perfil" });
  const [t] = await rpc(S.hilda, "explorar");
  assert.deepEqual([t.nombre, t.fotos, t.trabajo, t.ciudad], ["galia", [], null, null]);
  assert.equal(await foto(), false);
  await rpc(S.hilda, "dar_like", { p_user: id.galia });
  await rpc(S.galia, "dar_like", { p_user: id.hilda });
  const m = (await rpc(S.hilda, "mis_matches"))[0].persona;
  assert.deepEqual([m.fotos.length, m.trabajo], [1, "Banco"]);
  assert.equal(await foto(), true);
  await falla(rpc(S.ana, "aparecer", { p_como: "fotos" }), /no es discreta/);
  await q2(`update clientes set modulos = array_remove(modulos, 'privados') where id = (select grupo from locales where id = $1)`, [L]);
  await falla(rpc(S.admin, "solicitudes_local", { p_local: L }), /plan/);
  assert.ok((await S.admin.from("noches").update({ acceso: "invitacion" }).eq("id", N)).error);
  await q2("delete from locales where id = $1", [L]);
});
test("Instagram del local: una tarjeta por persona, lo grave solo a administraci\xF3n y ventas por publicaci\xF3n", async () => {
  const L = id.local, ig = "ig" + run, llega = (x) => rpc(root2, "insta_recibir", { p_ig: ig, p: { ref: randomUUID(), tipo: "mensaje", de_id: "ana", de: "ana", texto: "hola", clase: "duda", tema: "horario", ...x } }), ve = async (s = S.admin) => await rpc(s, "redes_local", { p_local: L }), fila = async (i) => uno("select * from insta_mensajes where id = $1", [i]);
  await falla(rpc(S.admin, "insta_recibir", { p_ig: ig, p: {} }), /permission|permiso/);
  assert.equal(await llega({}), null, "sin cuenta conectada no se guarda nada");
  await q2(`insert into insta_cuentas (local_id, ig_id, usuario, llave, vence) values ($1, $2, 'clubdemo', 'secreto', now() + interval '50 days')`, [L, ig]);
  await falla(rpc(S.puerta ?? S.barra, "redes_local", { p_local: L }), /rol/);
  await falla(rpc(S.ajeno, "redes_local", { p_local: L }), /rol/);
  assert.ok(!JSON.stringify(await ve()).includes("secreto"));
  assert.ok((await S.admin.from("insta_cuentas").select("llave")).error);
  const a = await llega({ ref: "m1" + run });
  assert.equal(await llega({ ref: "m1" + run }), null);
  assert.equal(await llega({ ref: "m2" + run, texto: "somos 9, \xBFhay mesa?", clase: "compra", tema: "mesas" }), a);
  assert.deepEqual([(await fila(a)).texto, (await fila(a)).clase], ["hola\nsomos 9, \xBFhay mesa?", "compra"]);
  const co = await llega({ tipo: "comentario", clase: "celebra", tema: "musica", favor: 1, texto: "temazo" });
  assert.notEqual(co, a);
  const t = await rpc(S.admin, "insta_tomar", { p_id: a, p_texto: "S\xED, quedan dos" });
  assert.deepEqual([t.de, t.ref, t.tipo], ["ana", "m2" + run, "mensaje"]);
  await falla(rpc(S.admin, "insta_tomar", { p_id: a, p_texto: "x" }), /ya respondió/);
  await rpc(root2, "insta_cerrar", { p_id: a, p_bien: false });
  assert.equal((await fila(a)).estado, "pendiente");
  await rpc(S.admin, "insta_tomar", { p_id: a, p_texto: "S\xED, quedan dos" });
  await rpc(root2, "insta_cerrar", { p_id: a, p_bien: true });
  assert.equal((await fila(a)).respuesta, "S\xED, quedan dos");
  const v = await llega({ de_id: "beto", texto: "precio?" });
  await q2(`update insta_mensajes set creado = now() - interval '25 hours', ultimo = now() - interval '25 hours' where id = $1`, [v]);
  await falla(rpc(S.admin, "insta_tomar", { p_id: v, p_texto: "x" }), /24 horas/);
  assert.ok((await rpc(S.admin, "vigilancia", { p_local: L })).some((x) => x.ir === "instagram" && x.nivel === 2));
  await rpc(root2, "insta_eco", { p_ig: ig, p_de: "beto", p_texto: "Cuesta 8 mil" });
  assert.equal((await fila(v)).estado, "respondido");
  await q2(`update equipo set permisos = array_append(permisos, 'instagram') where local_id = $1 and user_id = $2`, [L, id.barra]);
  const g = await llega({ de_id: "caro", texto: "alguien molest\xF3 a mi amiga", clase: "grave", tema: "trato", favor: -1 });
  await falla(rpc(S.barra, "insta_tomar", { p_id: g, p_texto: "hola" }), /rol/);
  await falla(rpc(S.barra, "insta_cambiar", { p_id: g, p_clase: "duda" }), /rol/);
  assert.ok(!(await rpc(S.barra, "vigilancia", { p_local: L })).some((x) => /grave/.test(x.que)));
  assert.equal((await rpc(S.admin, "vigilancia", { p_local: L })).find((x) => /grave/.test(x.que)).nivel, 1);
  const suya = await ve(S.barra);
  assert.equal(suya.temas, null);
  await falla(rpc(S.barra, "insta_tema", { p_local: L, p_tema: "musica" }), /rol/);
  assert.equal((await rpc(S.admin, "insta_tema", { p_local: L, p_tema: "musica" })).length, 1);
  await rpc(root2, "insta_leidos", { p_local: L, p: [{ id: g, clase: "duda", tema: "trato", favor: 0, propuesta: "no" }, { id: co, clase: "celebra", tema: "musica", favor: 1, propuesta: "\xA1Gracias!" }] });
  assert.deepEqual([(await fila(g)).clase, (await fila(g)).propuesta, (await fila(co)).propuesta], ["grave", "", "\xA1Gracias!"]);
  await rpc(S.admin, "insta_cambiar", { p_id: co, p_clase: "dudoso", p_archivar: true });
  assert.deepEqual([(await fila(co)).lectura, (await fila(co)).estado], ["persona", "archivado"]);
  await rpc(S.admin, "insta_cambiar", { p_id: co, p_archivar: false });
  assert.equal((await rpc(root2, "insta_por_leer", { p_local: L })).puede, false);
  const no = (await uno("select id from noches where local_id = $1 and cerrada_en is null order by abre limit 1", [L])).id, cod = await rpc(S.admin, "insta_anotar", { p_local: L, p_tipo: "historia", p_texto: "Quedan 40", p_noche: no });
  await falla(rpc(S.ajeno, "insta_anotar", { p_local: L, p_tipo: "historia", p_texto: "x", p_noche: no }), /rol/);
  const k = await uno("select * from codigos where codigo = $1", [cod]), en = await uno(`select e.id, e.user_id from entradas e where e.noche_id = $1 and e.estado = 'usada' limit 1`, [no]);
  if (en) await q2("insert into codigo_usos (codigo_id, user_id, entrada_id) values ($1, $2, $3)", [k.id, en.user_id, en.id]);
  const p1 = (await ve()).publicaciones.find((x) => x.codigo === cod);
  assert.deepEqual([p1.usos, p1.entraron], en ? [1, 1] : [0, 0]);
  assert.equal((await ve(S.barra)).publicaciones.find((x) => x.codigo === cod).barra, null, "la barra la ve quien ve los n\xFAmeros");
  const real = await uno(`insert into insta_publicaciones (local_id, ref, tipo, alcance) values ($1, 'r1', 'historia', 900) returning id`, [L]);
  await rpc(S.admin, "insta_medir", { p_id: real.id, p_codigo: k.id });
  const ps = (await ve()).publicaciones;
  assert.equal(ps.find((x) => x.id === real.id).codigo, cod);
  assert.equal(ps.find((x) => x.id === p1.id).codigo, null);
  await falla(rpc(S.admin, "insta_medir", { p_id: real.id, p_borrar: true }), /Instagram/);
  await rpc(S.admin, "insta_medir", { p_id: p1.id, p_borrar: true });
  await q2(`update insta_mensajes set resuelto_en = now() - interval '91 days' where id = $1`, [a]);
  assert.equal((await rpc(root2, "tarea_instagram")).length, 1);
  assert.equal(await fila(a), void 0);
  await falla(rpc(S.barra, "insta_desconectar", { p_local: L }), /rol/);
  await rpc(S.admin, "insta_desconectar", { p_local: L });
  const fin = await ve();
  assert.deepEqual([fin.cuenta, fin.mensajes.length, fin.publicaciones.length], [null, 0, 1]);
  await q2("delete from insta_publicaciones where local_id = $1", [L]);
  await q2("delete from codigos where id = $1", [k.id]);
  await q2(`update equipo set permisos = array_remove(permisos, 'instagram') where local_id = $1 and user_id = $2`, [L, id.barra]);
});
test("cierre: se apaga todo, se reembolsa lo pendiente y las fotos quedan por borrar", async () => {
  const ruta = (await uno(`select ruta from fotos where user_id=$1 and tipo='espejo' and retirada_en is null`, [id.ana])).ruta;
  await falla(rpc(S.barra, "cerrar_noche", { p_noche: id.noche }), /rol/);
  const debe = (await q2(`select 1 from pagos g join pedidos p on p.id=g.pedido_id where p.noche_id=$1 and p.estado in ('invitacion','pagado','preparando','listo') and g.estado='pagado'`, [id.noche])).length;
  assert.ok(debe > 0);
  await rpc(S.admin, "cerrar_noche", { p_noche: id.noche });
  await falla(rpc(S.ana, "explorar"), /modo noche/);
  assert.equal((await q2(`select 1 from pagos g join pedidos p on p.id=g.pedido_id where p.noche_id=$1 and p.estado='anulado' and g.estado='por_reembolsar'`, [id.noche])).length, debe);
  assert.equal((await rpc(S.caro, "mis_matches")).length, 1, "el chat sigue hasta el mediod\xEDa");
  assert.ok((await S.beto.storage.from("fotos").createSignedUrl(ruta, 60)).error);
  const por = async () => (await rpc(root2, "tarea_fotos_por_borrar")).some((f) => f.ruta === ruta);
  assert.equal(await por(), false, "con denuncia abierta se guarda");
  await rpc(S.admin, "resolver_denuncia", { p_denuncia: id.denuncia, p_suspender: true });
  assert.equal(await por(), true);
});
test("personas: el g\xE9nero no se prueba varias veces, los datos se copian y los mensajes vencen", async () => {
  const d = await rpc(S.ana, "mis_datos");
  assert.equal(d.perfil.nombre, "ana");
  assert.ok(d.entradas.length);
  assert.ok(!JSON.stringify(d).includes(id.beto), "no trae a otras personas");
  await q2("update noches set cierra = now() - interval '31 days', abre = now() - interval '31 days 6 hours' where id = $1", [id.noche]);
  assert.ok((await q2("select 1 from mensajes q join matches m on m.id = q.match_id where m.noche_id = $1", [id.noche])).length);
  await rpc(root2, "tarea_cerrar_vencidas");
  assert.equal((await q2("select 1 from mensajes q join matches m on m.id = q.match_id where m.noche_id = $1", [id.noche])).length, 0);
  assert.ok((await q2("select 1 from matches where noche_id = $1", [id.noche])).length);
});
test("suspensi\xF3n: borrar la cuenta y volver con el mismo tel\xE9fono no la quita", async () => {
  const { d } = await uno("select id d from denuncias where sobre = $1 and estado = 'suspendida' limit 1", [id.ana]) ?? {};
  assert.ok(d);
  const h = (await uno("select privado.huella($1) h", [id.ana])).h;
  await q2("insert into suspensiones_huella (local_id, huella) values ($1, $2)", [id.local, h]);
  await q2("delete from suspensiones where user_id = $1", [id.ana]);
  await q2("create temp table guardado as select * from perfiles where user_id = $1", [id.ana]);
  await q2("delete from perfiles where user_id = $1", [id.ana]);
  await q2("insert into perfiles select * from guardado");
  assert.equal((await uno("select privado.suspendido($1, $2) s", [id.local, id.ana])).s, true);
  await rpc(S.admin, "levantar_suspension", { p_denuncia: d });
  assert.equal((await uno("select privado.suspendido($1, $2) s", [id.local, id.ana])).s, false);
  assert.equal((await q2("select 1 from suspensiones_huella")).length, 0);
});
test("eliminar cuenta borra a la persona y deja las ventas an\xF3nimas", async () => {
  const n2 = (await q2(`select 1 from pedidos where comprador=$1`, [id.eva])).length;
  assert.ok(n2);
  await rpc(S.eva, "eliminar_cuenta");
  assert.equal((await q2(`select 1 from perfiles where user_id=$1`, [id.eva])).length, 0);
  assert.equal((await q2(`select 1 from auth.users where id=$1`, [id.eva])).length, 0);
  assert.ok((await q2(`select 1 from pedidos where noche_id=$1 and comprador is null`, [id.noche])).length >= n2);
});
