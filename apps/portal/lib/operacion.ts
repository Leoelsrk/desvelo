// Lo común a personal, proveedores y artistas: cargos, medidas y los mensajes que se mandan desde el correo o el WhatsApp de cada persona.
import { clp, fecha, formato, palabra } from 'comun';
import type { Fila } from './supabase';

export const CARGOS = ['Guardia', 'Bartender', 'Ayudante de barra', 'Caja', 'Recepción', 'Garzón o garzona', 'Anfitrión o anfitriona', 'Sonido y luces', 'Limpieza', 'Producción', 'Fotografía'];
export const TRATOS: Record<string, string> = { contrato: 'Con contrato', honorarios: 'Independiente, con boleta', empresa: 'Viene de una empresa', 'por definir': 'Por definir' };
export const MEDIOS = ['transferencia', 'efectivo', 'tarjeta', 'cheque'] as const;
/** [cómo se pide, cuánto suma cada una al inventario] según en qué se mide el insumo. */
export const MEDIDAS: Record<string, [string, number][]> = { ml: [['botella de 750 ml', 750], ['botella de 1 litro', 1000], ['litro', 1000], ['bidón de 5 litros', 5000], ['barril de 30 litros', 30000], ['barril de 50 litros', 50000], ['ml', 1]], g: [['kilo', 1000], ['bolsa de 5 kilos', 5000], ['saco de 25 kilos', 25000], ['g', 1]], unidad: [['unidad', 1], ['caja de 6', 6], ['caja de 12', 12], ['caja de 24', 24]] };
export const ESTADO_TURNO: Record<string, [string, string]> = { abierto: ['Falta gente', 'mal'], avisado: ['Sin respuesta', 'ojo'], confirmado: ['Confirmado', 'lila'], no_puede: ['No puede', 'mal'], llego: ['Llegó', 'ok'], falto: ['Faltó', 'mal'] };
export const ESTADO_COMPRA: Record<string, [string, string]> = { borrador: ['Sin enviar', 'ojo'], enviada: ['Esperando', 'lila'], recibida: ['Recibido', 'ok'], anulada: ['Anulado', ''] };

export const num = (n: number) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 1 });
/** "2 botellas de 750 ml": solo cambia la primera palabra. */
export const plural = (medida: string, n: number) => { if (n === 1 || /^(ml|g)$/.test(medida)) return medida; const [a, ...r] = medida.split(' '); return [/[aeiou]$/i.test(a) ? `${a}s` : /ón$/.test(a) ? `${a.slice(0, -2)}ones` : `${a}es`, ...r].join(' '); };
export const renglon = (i: Fila) => `${num(i.cantidad)} ${plural(i.medida, Number(i.cantidad))} de ${i.nombre}`;
export const dia = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-CL', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

export const correoPedido = (c: Fila, local: string, firma = '') => ({ asunto: `Pedido de ${local}`, texto: [`Hola${c.contacto ? ` ${c.contacto}` : ''}, necesitamos lo siguiente para ${local}:`, '', ...(c.items as Fila[]).map((i) => `- ${renglon(i)}`), '', c.para && `Lo necesitamos para el ${dia(c.para)}.`, c.entrega && `Es para ${c.entrega.nombre}, el ${fecha(c.entrega.abre)}${c.entrega.lugar ? `, en ${c.entrega.lugar}` : ''}.`, c.nota, 'Nos confirmas disponibilidad, precio y hora de entrega, por favor.', '', `Gracias.${firma ? `\n${firma}` : ''}\n${local}`].filter((x) => x !== undefined && x !== null && x !== false).join('\n').replace(/\n{3,}/g, '\n\n') });
export const mensajeTurno = (t: Fila, n: Fila, local: string) => ({ asunto: `Turno en ${local}`, texto: `Hola ${String(t.nombre ?? '').split(' ')[0]}, te necesitamos en ${local} para ${n.nombre}, el ${fecha(n.abre)}.\nPuesto: ${t.cargo.toLowerCase()}. De ${t.entra} a ${t.sale}.${t.valor ? `\nPago: ${clp(t.valor)}.` : ''}\n¿Puedes confirmar?` });
export const mensajeArtista = (s: Fila, local: string) => ({ asunto: `Presentación en ${local}`, texto: `Hola ${s.artista}, te confirmamos los datos para ${s.evento}, el ${fecha(s.abre)} en ${local}.\n${s.llega ? `Llegada y prueba: ${s.llega}.\n` : ''}Presentación: de ${s.hora} a ${s.termina}.${s.monto ? `\nMonto acordado: ${clp(s.monto)}.` : ''}${s.pide ? `\nLo que anotamos que necesitas: ${s.pide}` : ''}\n¿Nos confirmas que está todo bien?` });
/** Cómo trabaja, con el nombre que le dan ahí a la boleta. */
export const trato = (k: string) => (k === 'honorarios' ? `Con ${palabra('honorarios')}` : TRATOS[k]);
/** El teléfono como lo pide WhatsApp: solo números y con el código del país. En Chile se puede escribir sin el 56. */
/** Número para WhatsApp. Sin código de país no se adivina: queda vacío y WhatsApp pide elegir a quién mandarlo. En Chile el código se completa. */
export const wa = (t: string, pais = formato().zona === 'America/Santiago' ? 'CL' : '') => { const s = t.trim(), n = s.replace(/\D/g, ''); return /^(\+|00)/.test(s) ? n.replace(/^00/, '') : pais === 'CL' ? (n.length === 9 ? `56${n}` : n.length === 11 && n.startsWith('56') ? n : '') : ''; };
