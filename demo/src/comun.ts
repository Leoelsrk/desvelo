import { ABRE, CIERRA } from './reloj';
import { archivos, encender, root } from './base';
import { servidor } from './cliente';
import { camaraDelEspejo, foto, LOOKS } from './dibujo';
import { reducidas } from './sustitutos/varios';

export const $ = (id: string) => document.getElementById(id)!;
export const uno = async (t: string, v?: unknown[]) => (await root(t, v))[0];
export const equipo = async (rol: string) => (await uno('select user_id from equipo where rol = $1 and noches is null limit 1', [rol])).user_id as string;

export async function guardarFoto(ruta: string, b: Blob) { archivos.set(ruta, URL.createObjectURL(b)); await root(`insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [ruta]); }

/** Enciende la base, carga los datos de demostración y suma a tres personas más, todas con sus retratos. */
export async function arrancar() {
  const real = window.fetch.bind(window);
  await encender((t, p) => { $('avance').textContent = t; ($('barra') as HTMLProgressElement).value = p; });
  window.fetch = async (r, o) => { const u = String(r); if (u.startsWith('demo-foto:')) return new Response(reducidas.get(u)); return u.startsWith('/api/') ? servidor(u, o) : real(r, o); };
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => camaraDelEspejo() } });
  await import('../../scripts/sembrar.mjs');
  const { id: noche } = await uno(`select id from noches where nombre = 'Viernes de lanzamiento'`);
  await root('update noches set abre = $1, cierra = $2 where id = $3', [ABRE, CIERRA, noche]);
  await root(`update noches set abre = $1::timestamptz + interval '7 days', cierra = $2::timestamptz + interval '7 days' where id <> $3`, [ABRE, CIERRA, noche]);
  const anio = new Date().getFullYear();
  for (const [tel, nombre, edad, g, busco, disp, invitar, vengo, intereses, musica, frase, trabajo] of [
    ['56900000007', 'Anto', 23, 'Mujer', 'Bailar y pasarlo bien', 'Bailando', ['Bailar', 'Conversar'], 'En grupo', ['Moda', 'Viajes'], ['Pachanga', 'Reggaetón'], 'Enséñame un paso y te enseño dos.', 'Diseño'],
    ['56900000008', 'Isi', 26, 'Mujer', 'Conocer a alguien', 'Disponible', ['Un trago', 'Algo sin alcohol', 'Conversar'], 'Con una amistad', ['Música en vivo', 'Comida'], ['Trap', 'Electrónica'], 'Primera vez aquí. ¿Qué me recomiendas?', 'Enfermería'],
    ['56900000009', 'Nico', 28, 'Hombre', 'Conocer a alguien', 'En la barra', ['Bailar', 'Un trago'], 'Solo/a', ['Fútbol', 'Viajes'], ['Electrónica', 'Corridos'], 'Busco pareja para el próximo tema.', 'Ingeniería']] as any[]) {
    const { id } = await uno(`insert into auth.users (phone, phone_confirmed_at) values ($1, now()) returning id`, [tel]);
    await root(`insert into perfiles (user_id, nombre, nacimiento, busco, disponibilidad, invitar, vengo, intereses, musica, frase, trabajo, genero, mostrar) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Todos')`, [id, nombre, `${anio - edad}-01-15`, busco, disp, invitar, vengo, intereses, musica, frase, trabajo, g]);
    await root(`insert into entradas (noche_id, user_id, estado, ingreso_en) values ($1,$2,'usada', now() - random() * interval '100 minutes')`, [noche, id]);
    await root(`insert into likes_movimientos (noche_id, user_id, tipo, cantidad) values ($1,$2,'ingreso',10)`, [noche, id]);
  }
  const gente = await root('select user_id, nombre from perfiles');
  await Promise.all(gente.map(async (p, i) => {
    const [a, b] = await Promise.all([foto(LOOKS[p.nombre]), foto(LOOKS[p.nombre], 1 + (i % 2))]);
    for (const [tipo, x] of [['espejo', a], ['galeria', b]] as const) { const ruta = `${tipo}/${noche}/demo/${p.nombre}.jpg`; await guardarFoto(ruta, x); await root(`insert into fotos (user_id, tipo, noche_id, ruta, estado) values ($1, $2, $3, $4, 'aprobada')`, [p.user_id, tipo, tipo === 'espejo' ? noche : null, ruta]); }
  }));
  await root(`insert into likes_movimientos (noche_id, user_id, tipo, cantidad) select $1, user_id, 'espejo', 5 from perfiles`, [noche]);
  return noche as string;
}

/** Un evento privado por venir: con solicitud, entrada para dos, dirección por revelar y modo discreto. */
export async function privado(local: string) {
  const { id } = await uno(`insert into noches (local_id, nombre, nombre_publico, descripcion, abre, cierra, precio_entrada, precio_dos, acceso, lugar, lugar_zona, lugar_desde, discreta) values ($1, 'Baile de máscaras', 'Encuentro reservado', 'Con antifaz, música en vivo hasta las 2 y después electrónica.', $2::timestamptz + interval '14 days', $3::timestamptz + interval '14 days', 25000, 40000, 'solicitud', 'Casona de calle Los Aromos 45', 'Barrio Universitario, Concepción', $2::timestamptz + interval '13 days 19 hours', true) returning id`, [local, ABRE, CIERRA]);
  return id as string;
}

export const fallo = (e: unknown) => { console.error(e, (e as any)?.detail ?? ""); $('avance').textContent = 'No se pudo abrir la demo en este navegador. Prueba con una versión reciente de Chrome, Edge o Safari.'; $('barra').hidden = true; };
