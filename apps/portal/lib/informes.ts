// Informes: qué partes puede llevar, para quién sirve cada una y cómo se leen. Las cifras vienen siempre de la base.
import { clp, fecha } from 'comun';
import { MEDIO } from './bajar';
import { corta, iso, mas } from './plan';
import type { Fila } from './supabase';

/** [clave, nombre, qué trae, dato que necesita] */
export const BLOQUES: [string, string, string, string][] = [
  ['cuenta', 'Cuánto entró y cuánto costó', 'Ventas, costos y lo que quedó', 'noches'], ['noches', 'Noche por noche', 'Personas y ventas de cada evento', 'noches'], ['productos', 'Lo más vendido', 'Los diez productos que más vendieron', 'productos'], ['medios', 'Cómo pagaron', 'Tarjeta, efectivo y otros', 'medios'],
  ['gastos', 'En qué se gastó', 'Personal, proveedores y artistas', 'personal'], ['por_pagar', 'Lo que se debe', 'A quién, cuánto y hasta cuándo', 'por_pagar'], ['personal', 'Turnos del personal', 'Quiénes trabajaron por puesto y faltas', 'personal'], ['inventario', 'Inventario', 'Lo que está bajo el mínimo y las mermas', 'bajo_minimo'],
  ['permisos', 'Permisos y patentes', 'Qué está al día y qué falta', 'permisos'], ['proximos', 'Lo que viene', 'Próximos eventos y su preventa', 'proximos']];
export const PARA: [string, string[]][] = [['Socios', ['cuenta', 'noches', 'proximos']], ['Dueños', ['cuenta', 'noches', 'gastos', 'por_pagar', 'productos', 'proximos']], ['Contabilidad', ['cuenta', 'noches', 'medios', 'gastos', 'por_pagar']], ['Jefes de equipo', ['personal', 'inventario', 'proximos']], ['Autoridad o banco', ['permisos', 'noches']]];
export const PERIODOS = (hoy = iso(new Date())): [string, string, string][] => { const mes = `${hoy.slice(0, 7)}-01`, fin = mas(mes, -1); return [['Este mes', mes, hoy], ['Mes pasado', `${fin.slice(0, 7)}-01`, fin], ['Últimos 7 días', mas(hoy, -6), hoy], ['Últimos 30 días', mas(hoy, -29), hoy], ['Este año', `${hoy.slice(0, 4)}-01-01`, hoy]]; };

const miles = (n: number) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 1 }), suma = (l: Fila[] | undefined, k: string) => (l ?? []).reduce((s, x) => s + Number(x[k]), 0), cuantas = (n: number, uno: string, varios: string) => `${miles(n)} ${n === 1 ? uno : varios}`;
export function resultado(d: Fila) {
  const entra = suma(d.noches, 'total'), sale = (d.personal?.costo ?? 0) + (d.proveedores?.costo ?? 0) + (d.proveedores?.otros ?? 0) + (d.artistas?.costo ?? 0);
  return { entra, sale, queda: entra - sale, personas: suma(d.noches, 'personas'), completo: !!d.personal && !!d.proveedores && !!d.artistas };
}
/** Lo esencial en frases, calculado aquí. Sirve aunque no se use la IA. */
export function enSimple(d: Fila, bloques: string[]): string[] {
  const r = resultado(d), l: string[] = [], de = (k: string) => bloques.includes(k), n = d.noches?.length ?? 0;
  if (d.noches && (de('cuenta') || de('noches'))) {
    if (!n) { if (!d.por_venir?.eventos) l.push('No hubo eventos en este periodo.'); } else l.push(`Hubo ${cuantas(n, 'evento', 'eventos')} con ${cuantas(r.personas, 'persona', 'personas')} y ventas por ${clp(r.entra)}.`);
    if (n && d.antes?.noches && d.antes.total) { const p = Math.round(100 * (r.entra / d.antes.total - 1)); l.push(p ? `Se vendió ${Math.abs(p)}% ${p > 0 ? 'más' : 'menos'} que en el periodo anterior, que tuvo ${cuantas(d.antes.noches, 'evento', 'eventos')}.` : 'Se vendió lo mismo que en el periodo anterior.'); }
    if (n > 1) { const m = [...d.noches].sort((a: Fila, b: Fila) => b.total - a.total)[0]; l.push(`La mejor fue ${m.nombre}, el ${fecha(m.abre)}, con ${clp(m.total)}.`); }
    if (r.personas) l.push(`Cada persona dejó ${clp(Math.round(r.entra / r.personas))} en promedio.`);
  }
  if (de('cuenta') && r.completo && r.sale) l.push(r.queda >= 0 ? `Después de personal, proveedores y artistas quedaron ${clp(r.queda)}.` : `Personal, proveedores y artistas costaron ${clp(-r.queda)} más de lo que se vendió.`);
  if (de('por_pagar') && d.por_pagar) l.push(d.por_pagar.length ? `Hoy se deben ${clp(suma(d.por_pagar, 'monto'))}, ya descontado el impuesto que se retiene.` : 'Hoy no hay pagos pendientes anotados.');
  if (de('personal') && d.personal?.faltas) l.push(`Hubo ${cuantas(d.personal.faltas, 'falta', 'faltas')} de ${miles(d.personal.turnos + d.personal.faltas)} turnos.`);
  if (de('inventario') && d.bajo_minimo?.length) l.push(`${cuantas(d.bajo_minimo.length, 'insumo está', 'insumos están')} bajo el mínimo.`);
  if (de('permisos') && d.permisos) { const m = d.permisos.filter((x: Fila) => x.estado !== 'al día').length; l.push(m ? `${cuantas(m, 'permiso necesita', 'permisos necesitan')} atención.` : 'Todos los permisos anotados están al día.'); }
  if (de('por_pagar') && d.retenido > 0) l.push(`De las boletas de estas fechas se retuvieron ${clp(d.retenido)}. Ese monto no se le paga a la persona: se entrega al servicio de impuestos. Confírmalo con tu contador.`);
  if (d.por_venir?.eventos && (de('cuenta') || de('noches') || de('gastos'))) { const v = d.por_venir, partes = ([['turnos', v.personal], ['artistas', v.artistas], ['pedidos', v.proveedores]] as [string, number][]).filter((x) => x[1]), t = partes.reduce((s, x) => s + x[1], 0); l.push(`${v.eventos === 1 ? '1 evento de estas fechas todavía no ocurre' : `${miles(v.eventos)} eventos de estas fechas todavía no ocurren`}, así que no ${v.eventos === 1 ? 'suma' : 'suman'} ventas.${t ? ` Ya hay ${clp(t)} comprometidos: ${partes.map(([n, m]) => `${n} ${clp(m)}`).join(', ')}.` : ''}`); }
  return l;
}
export type Tabla = { titulo: string; cabezas: string[]; filas: string[][]; total?: string[]; nota?: string; vacio?: string };
/** Las tablas del informe, ya escritas. La primera columna es texto y las demás son cifras. */
export function tablas(d: Fila, bloques: string[]): Tabla[] {
  const r = resultado(d), f = (x?: string | null) => (x ? corta(x) : 'Sin fecha'), T: Record<string, () => Tabla | null> = {
    cuenta: () => d.noches && ({ titulo: 'Cuánto entró y cuánto costó', cabezas: ['', 'Monto'], filas: [['Entradas', clp(suma(d.noches, 'entradas'))], ['Mesas', clp(suma(d.noches, 'mesas'))], ['Barra', clp(suma(d.noches, 'barra'))], ['Total vendido', clp(r.entra)], ...(d.personal ? [['Personal', clp(-d.personal.costo)]] : []), ...(d.proveedores ? [['Proveedores', clp(-d.proveedores.costo - d.proveedores.otros)]] : []), ...(d.artistas ? [['Artistas', clp(-d.artistas.costo)]] : [])], total: [r.completo ? 'Quedó' : 'Quedó, sin contar lo que no puedes ver', clp(r.queda)], nota: 'Antes de impuestos. No incluye arriendo, sueldos fijos ni otros gastos que no estén anotados en Desvelo.' }),
    noches: () => d.noches && ({ titulo: 'Noche por noche', cabezas: ['Evento', 'Personas', 'Entradas', 'Mesas', 'Barra', 'Total'], filas: d.noches.map((n: Fila) => [`${n.nombre}, ${fecha(n.abre)}`, miles(n.personas), clp(n.entradas), clp(n.mesas), clp(n.barra), clp(n.total)]), total: d.noches.length > 1 ? ['Total', miles(r.personas), clp(suma(d.noches, 'entradas')), clp(suma(d.noches, 'mesas')), clp(suma(d.noches, 'barra')), clp(r.entra)] : undefined, vacio: 'No hubo eventos en este periodo.' }),
    productos: () => d.productos && ({ titulo: 'Lo más vendido', cabezas: ['Producto', 'Unidades', 'Venta'], filas: d.productos.map((x: Fila) => [x.nombre, miles(x.unidades), clp(x.venta)]), vacio: 'No hay ventas de barra registradas.' }),
    medios: () => d.medios && ({ titulo: 'Cómo pagaron', cabezas: ['Medio', 'Monto'], filas: d.medios.map((x: Fila) => [MEDIO[x.medio] ?? x.medio[0].toUpperCase() + x.medio.slice(1), clp(x.monto)]), total: ['Total', clp(suma(d.medios, 'monto'))], nota: 'Solo lo cobrado en Desvelo. Lo anotado de otra caja no trae el medio de pago.', vacio: 'No hay pagos en este periodo.' }),
    gastos: () => { const filas = [...(d.personal?.puestos ?? []).map((x: Fila) => [`${x.puesto}, ${cuantas(x.turnos, 'turno', 'turnos')}`, clp(x.costo)]), ...(d.proveedores?.quienes ?? []).map((x: Fila) => [x.nombre, clp(x.costo)]), ...(d.proveedores?.otros ? [['Otras boletas y facturas', clp(d.proveedores.otros)]] : []), ...(d.artistas?.quienes ?? []).map((x: Fila) => [`${x.nombre}, ${x.evento}`, clp(x.costo)])]; return { titulo: 'En qué se gastó', cabezas: ['', 'Costo'], filas, total: ['Total', clp(r.sale)], nota: 'Cada turno se cuenta por lo acordado. Las boletas y liquidaciones de esas personas no se suman otra vez.', vacio: 'No hay gastos anotados.' }; },
    por_pagar: () => ({ titulo: 'Lo que se debe hoy', cabezas: ['A quién', 'Hasta', 'Monto'], filas: (d.por_pagar ?? []).map((x: Fila) => [`${x.quien}, ${x.por[0].toLowerCase()}${x.por.slice(1)}`, f(x.vence), clp(x.monto)]), total: d.por_pagar?.length > 1 ? ['Total', '', clp(suma(d.por_pagar, 'monto'))] : undefined, vacio: 'No hay pagos pendientes anotados.' }),
    personal: () => d.personal && ({ titulo: 'Turnos del personal', cabezas: ['Puesto', 'Trabajaron', 'Faltaron'], filas: d.personal.puestos.map((x: Fila) => [x.puesto, miles(x.turnos), miles(x.faltas)]), vacio: 'No hay turnos anotados en este periodo.' }),
    inventario: () => d.bajo_minimo && ({ titulo: 'Inventario', cabezas: ['Insumo', 'Queda', 'Mínimo'], filas: [...d.bajo_minimo.map((x: Fila) => [x.nombre, `${miles(x.queda)} ${x.unidad}`, `${miles(x.minimo)} ${x.unidad}`]), ...(d.mermas ?? []).map((x: Fila) => [`Merma de ${x.nombre}`, `${miles(x.cantidad)} ${x.unidad}`, ''])], vacio: 'Todo está sobre el mínimo y no hay mermas anotadas.' }),
    permisos: () => d.permisos && ({ titulo: 'Permisos y patentes', cabezas: ['Documento', 'Estado', 'Vence'], filas: d.permisos.map((x: Fila) => [x.nombre, x.estado[0].toUpperCase() + x.estado.slice(1), x.vence ? corta(x.vence) : 'No vence']), vacio: 'No hay permisos anotados.' }),
    proximos: () => d.proximos && ({ titulo: 'Lo que viene', cabezas: ['Evento', 'Entradas', 'Vendido'], filas: d.proximos.map((x: Fila) => [`${x.nombre}, ${fecha(x.abre)}${x.publicada ? '' : ', sin publicar'}`, miles(x.entradas), clp(x.vendido)]), vacio: 'No hay eventos por venir.' }),
  };
  return BLOQUES.filter(([k]) => bloques.includes(k)).map(([k]) => T[k]()).filter((x): x is Tabla => !!x);
}
export const rango = (i: { desde: string; hasta: string }) => (i.desde === i.hasta ? corta(i.desde) : `${corta(i.desde)} al ${corta(i.hasta)}`);
/** El informe en texto, para WhatsApp o un correo. */
export const enTexto = (i: Fila, local: string) => [`${i.titulo}`, `${local}, ${rango(i as any)}`, '', ...enSimple(i.datos, i.bloques), ...(i.texto ? ['', i.texto] : []), ...tablas(i.datos, i.bloques).flatMap((t) => ['', t.titulo, ...(t.filas.length ? [...t.filas, ...(t.total ? [t.total] : [])].map((x) => `- ${x[0]}: ${x.slice(1).map((v, k) => (x.length > 2 ? `${t.cabezas[k + 1].toLowerCase()} ${v}` : v)).filter((v) => !/ $/.test(v)).join(', ')}`) : [t.vacio ?? ''])])].join('\n');
/** Montos y cantidades de un texto que no aparecen en los datos: los calculó o los inventó quien escribió, y hay que mirarlos. */
export function cifrasAjenas(texto: string, d: Fila): string[] {
  const hay = new Set<number>(), r = resultado(d), junta = (v: unknown): void => { if (typeof v === 'number') hay.add(Math.abs(Math.round(v))); else if (v && typeof v === 'object') Object.values(v).forEach(junta); };
  junta(d); junta(r); for (const k of ['entradas', 'mesas', 'barra', 'total']) hay.add(suma(d.noches, k)); for (const k of ['por_pagar', 'medios']) hay.add(suma(d[k], 'monto')); if (r.personas) hay.add(Math.round(r.entra / r.personas)); hay.add((d.proveedores?.costo ?? 0) + (d.proveedores?.otros ?? 0));
  return [...new Set((texto.match(/\$ ?\d[\d.]*|\b\d{1,3}(?:\.\d{3})+\b|\b\d{4,}\b/g) ?? []).filter((x) => { const n = Number(x.replace(/\D/g, '')); return !hay.has(n) && !(n >= 2020 && n <= 2100 && !x.includes('$')); }))];
}
