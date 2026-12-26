import { cifra, enLocal } from 'comun';
import type { Fila } from './supabase';

export type Zona = 'permisos' | 'artistas' | 'personal' | 'proveedores' | 'difusion' | 'publico';
export const ZONAS: [Zona, string, string, string][] = [
  ['permisos', 'Permisos y papeles', 'permiso', '#FFD9CF'], ['artistas', 'Artistas', 'artista', '#DCD0FF'], ['personal', 'Personal', 'turno', '#C9EEDD'],
  ['proveedores', 'Proveedores', 'pedido', '#FFE6A8'], ['difusion', 'Difusión', 'publicación', '#FFCFE0'], ['publico', 'Público y entradas', 'tarea', '#CFE4FF'],
];
export const ESTADOS = ['Por hacer', 'En curso', 'Lista'];
/** [zona, título, detalle, días antes, cantidad para la gente sugerida]. Sin nombres ni montos: los pone el local. */
type Modelo = { nombre: string; explica: string; personas: number; abre: string; dura: number; tarjetas: [Zona, string, string, number, number?][]; horas: [string, string][] };
export const MODELOS: Record<'club' | 'festival' | 'privado', Modelo> = {
  club: { nombre: 'Noche de club', explica: 'Una fecha normal en tu local', personas: 400, abre: '23:00', dura: 360, tarjetas: [
    ['permisos', 'Revisar los papeles del local', 'Que ninguno venza antes de la fecha', 14], ['permisos', 'Derechos de música', 'Pago al día con la entidad que corresponda', 10],
    ['artistas', 'Confirmar artistas y horarios', 'Hora de llegada, set, equipos y traslado', 21], ['personal', 'Guardias', 'Puerta, baños y pista. Revisar credenciales', 7, 6], ['personal', 'Barra', '', 7, 5], ['personal', 'Caja y puerta', '', 7, 3],
    ['proveedores', 'Alcohol y bebidas', 'Pedir según lo que queda en Inventario', 5], ['proveedores', 'Hielo y vasos', '', 2], ['proveedores', 'Limpieza después del cierre', '', 4],
    ['difusion', 'Afiche e historias', 'Se arman en la sección Instagram', 18], ['difusion', 'Avisos pagados', '', 12], ['publico', 'Abrir la venta', 'Precio, cupos y códigos', 16], ['publico', 'Confirmar mesas y cumpleaños', '', 3]],
    horas: [['20:00', 'Prueba de sonido'], ['21:00', 'Llega el hielo, se arma la barra'], ['22:15', 'Reunión corta con todo el equipo'], ['23:00', 'Se abre la puerta'], ['04:30', 'Última venta en barra'], ['05:00', 'Cierre y salida'], ['05:30', 'Cuadre de caja']] },
  festival: { nombre: 'Festival o artista grande', explica: 'Otro recinto, más gente, artista de afuera', personas: 1500, abre: '17:00', dura: 540, tarjetas: [
    ['permisos', 'Preguntar quién autoriza', 'Municipio o Delegación Presidencial. Pide la respuesta por escrito', 75], ['permisos', 'Permiso del evento por escrito', 'Antes de tenerlo, cuidado con vender entradas o pagar adelantos sin devolución', 60],
    ['permisos', 'Plan de seguridad y evacuación', 'Guardias, salidas, prevencionista y técnico eléctrico con sus datos', 45], ['permisos', 'Seguro o garantía', 'Preguntar cuál exige la autoridad', 40], ['permisos', 'Autoridad sanitaria', 'Barras, comida y baños', 35], ['permisos', 'Tránsito', 'Solo si el evento afecta calles', 35],
    ['artistas', 'Contrato y adelanto', 'Qué pasa con la plata si no hay permiso o llueve', 60], ['artistas', 'Pasajes, hotel y traslados', '', 40], ['artistas', 'Pedido técnico', 'Revisar con sonido y luces', 30], ['artistas', 'Impuestos y permisos de artistas extranjeros', 'Confirmar con contabilidad antes de pagar', 45],
    ['personal', 'Guardias acreditados', '', 20, 28], ['personal', 'Barra y cajas', '', 20, 24], ['personal', 'Primeros auxilios', 'Ambulancia y paramédicos', 25],
    ['proveedores', 'Escenario, sonido y luces', '', 50], ['proveedores', 'Baños y cierres', '', 30], ['proveedores', 'Generador y electricidad', '', 30], ['proveedores', 'Alcohol, bebidas y hielo', '', 10],
    ['difusion', 'Anuncio del artista principal', 'Mejor cuando el permiso esté firmado', 55], ['publico', 'Preventa por tramos', '', 50], ['publico', 'Plan si se suspende', 'Aviso listo, plata apartada y cómo se devuelven las entradas', 50]],
    horas: [['08:00', 'Termina el montaje'], ['14:00', 'Prueba de sonido'], ['15:30', 'Revisión de seguridad con todo el equipo'], ['17:00', 'Se abre la puerta'], ['22:30', 'Artista principal'], ['01:30', 'Última venta en barra'], ['02:00', 'Cierre y salida']] },
  privado: { nombre: 'Evento privado', explica: 'Socios, empresa o celebración con lista', personas: 150, abre: '22:00', dura: 420, tarjetas: [
    ['permisos', 'Contrato del lugar', 'Pedir copia de su patente y resolución sanitaria', 40], ['permisos', 'Reglas de la casa', 'Fotos, vestimenta, respeto y consentimiento', 25], ['artistas', 'Música', '', 21],
    ['personal', 'Anfitriones', 'Reciben y explican las reglas', 10, 4], ['personal', 'Guardias', '', 10, 4], ['proveedores', 'Barra y comida', '', 6], ['difusion', 'Invitaciones', 'Sin publicar en redes', 20], ['publico', 'Aprobar la lista de asistentes', '', 8], ['publico', 'Avisar el lugar', 'Solo a quienes ya confirmaron', 2]],
    horas: [['20:30', 'Reunión de anfitriones y guardias'], ['22:00', 'Entrada con lista y cédula'], ['23:30', 'Bienvenida y reglas'], ['04:30', 'Última venta en barra'], ['05:00', 'Cierre']] },
};
/** Lo que suele pedir una fiscalización. Es una ayuda para partir: cada municipio puede pedir otras cosas. */
export const HABITUALES: [string, string][] = [
  ['Patente de alcoholes', 'Se paga cada semestre en el municipio'], ['Patente comercial', ''], ['Resolución sanitaria', 'Autorización de la autoridad sanitaria'], ['Recepción municipal del local', ''], ['Plan de evacuación', 'Con el aforo y las salidas'],
  ['Extintores', 'Foto con la fecha de carga a la vista'], ['Luces de emergencia', 'Foto encendidas'], ['Certificado eléctrico', ''], ['Contrato de la empresa de seguridad', 'Con las credenciales vigentes de guardias'], ['Seguro del local', ''], ['Derechos de música', ''],
];

// Las fechas sin hora se cuentan en UTC y "hoy" es el del lugar: así da lo mismo en un teléfono y en el servidor.
const DIA = 864e5, dia = (t: string) => new Date(`${t}T00:00:00Z`);
export const iso = (d: Date | string) => enLocal(d).slice(0, 10);
export const entre = (a: string, b: string) => Math.round((+dia(b) - +dia(a)) / DIA);
export const mas = (t: string, n: number) => new Date(+dia(t) + n * DIA).toISOString().slice(0, 10);
export const corta = (t: string) => dia(t).toLocaleDateString('es-CL', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(t.slice(0, 4) !== iso(new Date()).slice(0, 4) && { year: 'numeric' }) }).replace('.', '');
const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
/** Minutos desde la apertura. Lo que queda fuera de la noche se entiende como preparación, del mismo día. */
export const desdeAbre = (hora: string, abre: string, cierra: string) => { const min = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, x = (min(hora) - min(enLocal(abre).slice(11)) + 1440) % 1440; return x > (+new Date(cierra) - +new Date(abre)) / 6e4 + 120 ? x - 1440 : x; };

/** Lleva las horas de un evento a otro que abre y cierra a otra hora. Lo de antes y lo del cierre guarda su distancia; lo del medio se reparte. */
export function moverHoras<T extends { hora: string }>(horas: T[], de: { abre: string; dura: number }, a: { abre: string; dura: number }): T[] {
  const min = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  return horas.map((h) => { let x = (min(h.hora) - min(de.abre) + 1440) % 1440; if (x > de.dura + 120) x -= 1440;
    const y = x <= 0 ? x : x >= de.dura - 60 ? a.dura + x - de.dura : Math.round((x * a.dura) / de.dura / 15) * 15, t = (((min(a.abre) + Math.max(y, Math.min(x, 0))) % 1440) + 1440) % 1440;
    return { ...h, hora: `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }; });
}
export const horario = (n: { abre: string | Date; cierra: string | Date }) => ({ abre: enLocal(n.abre).slice(11), dura: (+new Date(n.cierra) - +new Date(n.abre)) / 6e4 });

/** Un papel listo puede estar por vencer: entonces también hay que verlo. */
export const estadoPapel = (p: Fila, al = iso(new Date())): [string, string, number] => {
  if (['liquidacion', 'boleta', 'factura'].includes(p.tipo)) return p.pagado ? [`Pagada el ${corta(p.pagado)}`, 'ok', 3] : p.vence && p.vence < al ? [`Pago atrasado desde el ${corta(p.vence)}`, 'mal', 0] : ['Por pagar', 'ojo', 2];
  if (p.estado === 'listo' && p.vence) { const d = entre(al, p.vence); if (d < 0) return [`Venció el ${corta(p.vence)}`, 'mal', 0]; if (d <= (p.avisar_dias ?? 30)) return [d ? `Vence en ${dias(d)}` : 'Vence hoy', 'ojo', 2]; }
  return p.estado === 'falta' ? ['Falta', 'mal', 1] : p.estado === 'tramite' ? ['En trámite', 'ojo', 2] : ['Al día', 'ok', 3];
};
/** Lo que cuesta cada zona. Si ya se comprometió más de lo anotado en el lienzo, vale lo comprometido: turnos, pedidos y artistas de verdad. */
export const costosPorZona = (tarjetas: Fila[], ya?: Fila | null): Record<string, number> => Object.fromEntries(ZONAS.map(([z]) => [z, Math.max(tarjetas.reduce((s, t) => s + (t.zona === z ? t.cantidad * t.costo : 0), 0), Number(ya?.[z] ?? 0))]));
export const cuentas = (p: Fila, tarjetas: Fila[], ya?: Fila | null) => { const costos = Object.values(costosPorZona(tarjetas, ya)).reduce((s, x) => s + x, 0), fijo = p.mesas + p.auspicio, cada = p.precio + p.gasto; return { costos, entra: p.personas * cada + fijo, minimo: cada ? Math.max(0, Math.ceil((costos - fijo) / cada)) : costos > fijo ? null : 0 }; };
/** Artistas, personal o proveedores con tareas y ningún costo anotado. Difusión, público y permisos pueden no costar nada. Mientras quede alguna, lo que sobra no es ganancia y no se muestra como tal. */
export const sinCosto = (tarjetas: Fila[], ya?: Fila | null): string[] => { const c = costosPorZona(tarjetas, ya); return ZONAS.filter(([z]) => ['artistas', 'personal', 'proveedores'].includes(z) && !c[z] && tarjetas.some((t) => t.zona === z)).map(([, n]) => n); };
/** Avisos con reglas fijas, sin inteligencia artificial. Ninguno bloquea nada. */
export function revisar(d: Fila, plata: (n: number) => string): { t: string; tarjeta?: Fila; ir?: 'papeles' | 'plata'; n: number }[] {
  const hoy = iso(new Date()), fin = iso(d.noche.cierra), l: ReturnType<typeof revisar> = [], c = cuentas(d.plan, d.tarjetas, d.comprometido), sinFirmar = d.tarjetas.filter((t: Fila) => t.zona === 'permisos' && t.estado < 2);
  if (d.noche.cerrada) return l;
  for (const p of d.papeles) l.push({ t: `${p.nombre}: ${p.estado === 'falta' ? 'falta' : p.estado === 'tramite' ? 'sigue en trámite' : p.vence < hoy ? `venció el ${corta(p.vence)}` : `vence el ${corta(p.vence)}, ${p.vence < iso(d.noche.abre) ? 'antes de este evento' : 'durante este evento'}`}`, ir: 'papeles', n: p.estado === 'listo' ? 0 : 1 });
  if (d.noche.publicada && d.plan.tipo === 'festival' && sinFirmar.length) l.push({ t: `Ya está publicado y falta: ${sinFirmar.map((t: Fila) => t.titulo).join(', ')}`, tarjeta: sinFirmar[0], n: 0 });
  for (const t of d.tarjetas) if (t.estado < 2) { const f = entre(hoy, t.para);
    if (f < 0) l.push({ t: `${t.titulo}: atrasada ${dias(-f)}`, tarjeta: t, n: t.zona === 'permisos' ? 1 : 2 }); else if (t.zona === 'permisos' && f <= 7) l.push({ t: `${t.titulo}: ${f ? `queda${f === 1 ? '' : 'n'} ${dias(f)}` : 'es para hoy'}`, tarjeta: t, n: 2 }); else if (!t.a_cargo && f <= 7) l.push({ t: `${t.titulo}: nadie está a cargo`, tarjeta: t, n: 3 }); }
  if (c.costos && c.entra < c.costos) l.push({ t: `Con ${cifra(d.plan.personas)} personas faltan ${plata(c.costos - c.entra)} para pagar todo`, ir: 'plata', n: 1 });
  return l.sort((a, b) => a.n - b.n);
}
/** Resumen en texto, para pegar en WhatsApp o en un correo. */
export function informe(d: Fila, plata: (n: number) => string) {
  const c = cuentas(d.plan, d.tarjetas, d.comprometido), faltan = sinCosto(d.tarjetas, d.comprometido), listas = d.tarjetas.filter((t: Fila) => t.estado === 2).length, l = revisar(d, plata), pend = d.tarjetas.filter((t: Fila) => t.estado < 2).sort((a: Fila, b: Fila) => a.para.localeCompare(b.para));
  return [`${d.noche.nombre}, ${corta(iso(d.noche.abre))}`, `Van ${listas} de ${d.tarjetas.length} tareas listas.`, `Esperamos ${cifra(d.plan.personas)} personas. Entra ${plata(c.entra)}, sale ${plata(c.costos)}.${faltan.length ? ` Faltan costos en ${faltan.join(', ').toLowerCase()}.` : c.minimo === null ? '' : ` Para no perder se necesitan ${cifra(c.minimo)}.`}`,
    ...(l.length ? ['', 'Para revisar:', ...l.map((x) => `- ${x.t}`)] : []), ...(pend.length ? ['', 'Pendiente:', ...pend.map((t: Fila) => `- ${corta(t.para)}: ${t.titulo}${t.a_cargo ? `, ${t.a_cargo}` : ''}`)] : [])].join('\n');
}
/** Recordatorio para el calendario del teléfono, porque Desvelo solo avisa cuando está abierto. */
export function recordatorio(p: Fila) {
  const f = (t: string) => t.replace(/-/g, ''), limpio = (t: string) => t.replace(/([\\;,])/g, '\\$1').replace(/\s+/g, ' '), desde = mas(p.vence, -(p.avisar_dias ?? 30));
  return new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Desvelo//Papeles//ES', ...[[desde, `Renovar ${p.nombre}, vence el ${corta(p.vence)}`], [p.vence, `Vence ${p.nombre}`]].flatMap(([d, t], i) => ['BEGIN:VEVENT', `UID:${p.id}-${i}@desvelo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(mas(d, 1))}`, `SUMMARY:${limpio(t)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${limpio(t)}`, 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' });
}
