// Lo que la inteligencia artificial puede leer y proponer en el planificador. El resto del local está en ia-local.ts.
// La IA nunca escribe: de aquí salen propuestas revisadas, y una persona las aplica con sus propios permisos.
import { cifra, clp, enLocal } from 'comun';
import { corta, cuentas, entre, ESTADOS, iso, MODELOS, revisar, sinCosto, ZONAS } from './plan';
import type { Calculo } from './dimension';
import type { Fila } from './supabase';

export type Turno = { de: 'yo' | 'ia' | 'nota'; t: string };
/** `pon` son los datos nuevos. Con `id` cambia algo que existe; sin `id` lo crea. */
export type DelPlan = 'tarjetas' | 'horas' | 'plan';
export type Propuesta = { que: string; mas: string; en: DelPlan | 'pedido' | 'llegada' | 'turnos' | 'persona' | 'documento' | 'pago' | 'papel_pagado' | 'conteo' | 'informe' | 'gestion' | `c_${'pago' | 'anular' | 'cobro' | 'estado' | 'ficha' | 'aviso' | 'cliente' | 'lugar'}`; id?: string; pon?: Fila; quita?: true; ojo?: string; necesita?: [id: string, nombre: string][]; calculo?: Calculo };
/** Mensaje escrito para mandar por correo o WhatsApp. `a` dice de dónde sacar el contacto, que la IA no ve. */
export type Borrador = { nombre: string; a?: [tabla: string, id: string]; asunto: string; texto: string };
/** `lugar`: lo que piden es de otro lugar de la misma persona, y hay que preguntar allá. `en`: de qué lugar es esta respuesta. */
export type Respuesta = { texto: string; propuestas: Propuesta[]; mensajes: Borrador[]; abrir: string; omitidas: number; usadas: number; tope: number; propia?: boolean; calculos?: Calculo[]; lugar?: { id: string; nombre: string }; en?: { id: string; nombre: string } };
export const LARGO = 2000;

const SUPUESTOS = { personas: ['Personas que se esperan', 2e5], precio: ['Precio de la entrada', 5e6], gasto: ['Gasto por persona en la barra', 5e6], mesas: ['Mesas reservadas', 1e9], auspicio: ['Auspicios', 1e9] } as const;
const CAMPOS = ['zona', 'titulo', 'detalle', 'a_cargo', 'para', 'estado', 'cantidad', 'costo', 'hora', 'que'] as const;
export const corto = (id: string) => id.slice(0, 8);

/** Lo que se suma a las reglas cuando la persona tiene abierto un evento en el planificador. */
export const REGLAS_PLAN = `El planificador
- Si "sin_ningun_costo_en" trae partes, lo que queda no es la ganancia ni sirve el número de personas para no perder: di qué costos faltan.
- La persona tiene abierto en el planificador el evento que viene en "plan". Las tareas, los momentos y los números esperados son de ese evento.
- "agregar" son tareas nuevas. No repitas las que ya existen: esas se corrigen en "cambiar" con su id. "para" es la fecha límite, AAAA-MM-DD, entre hoy y el evento. "a_cargo" va vacío si nadie lo dijo. "costo" es de cada unidad y va en 0 si no se sabe.
- "cambiar" sirve para tareas y para momentos de la noche. Manda solo los campos que cambian, siempre como texto. Tareas: zona, titulo, detalle, a_cargo, para, estado (0 por hacer, 1 en curso, 2 lista), cantidad, costo. Momentos: hora, que, a_cargo.
- "momentos" son pasos nuevos del minuto a minuto, con la hora como HH:MM.
- "quitar" solo si lo piden. "supuestos" son los números de ingresos: personas, precio, gasto, mesas, auspicio.
- Si piden gente o comprar algo de verdad, usa "turnos" y "pedidos". Usa una tarea solo si es algo por hacer o por conseguir más adelante. Si calculas insumos, resta lo que queda en el inventario.

Zonas: ${ZONAS.map(([k, n]) => `${k} (${n})`).join(', ')}.`;

export const texto = { type: 'string' }, entero = { type: 'integer' }; const zona = { type: 'string', enum: ZONAS.map((z) => z[0]) };
export const forma = (properties: Fila) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false }), lista = (items: Fila) => ({ type: 'array', items });
export const FORMA_PLAN = {
  agregar: lista(forma({ zona, titulo: texto, detalle: texto, a_cargo: texto, para: texto, cantidad: entero, costo: entero })),
  cambiar: lista(forma({ id: texto, cambios: lista(forma({ campo: { type: 'string', enum: [...CAMPOS] }, valor: texto })) })),
  momentos: lista(forma({ hora: texto, que: texto, a_cargo: texto })), quitar: lista(texto),
  supuestos: lista(forma({ campo: { type: 'string', enum: Object.keys(SUPUESTOS) }, valor: entero })) };

export const ahi = (t: string | Date) => enLocal(t).replace('T', ' ');
/** Los datos del evento abierto, sin nada de los clientes. */
export function datosPlan(d: Fila) {
  const c = cuentas(d.plan, d.tarjetas, d.comprometido), p = d.plan;
  return { evento: { id: corto(d.noche.id), nombre: d.noche.nombre, tipo: MODELOS[p.tipo as keyof typeof MODELOS]?.nombre ?? 'Copia de otro evento', abre: ahi(d.noche.abre), cierra: ahi(d.noche.cierra), dias_que_quedan: entre(iso(new Date()), iso(d.noche.abre)), publicado_en_la_app: d.noche.publicada, terminado: d.noche.cerrada },
    medidas_del_evento: Object.keys(p.medidas ?? {}).length ? p.medidas : 'sin calcular', supuestos: { personas: p.personas, precio: p.precio, gasto: p.gasto, mesas: p.mesas, auspicio: p.auspicio }, cuentas: { entra: c.entra, sale: c.costos, queda: c.entra - c.costos, personas_para_no_perder: c.minimo, sin_ningun_costo_en: sinCosto(d.tarjetas, d.comprometido) }, gasto_por_persona_en_noches_anteriores: d.gasto_habitual, lo_que_paso_de_verdad: d.real,
    avisos: revisar(d, clp).map((x) => x.t), papeles_pendientes: d.papeles,
    tareas: d.tarjetas.map((t: Fila) => ({ id: corto(t.id), zona: t.zona, titulo: t.titulo, detalle: t.detalle, a_cargo: t.a_cargo, para: t.para, estado: t.estado, cantidad: t.cantidad, costo: t.costo, ultimo_cambio: iso(t.cambiada) })),
    minuto_a_minuto: d.horas.map((h: Fila) => ({ id: corto(h.id), hora: h.hora, que: h.que, a_cargo: h.a_cargo, hecho: h.hecho })), equipo: d.equipo };
}

/** Deja la conversación en un tamaño razonable. Devuelve null si no termina en una pregunta. */
export function conversacion(charla: unknown): { role: 'user' | 'assistant'; content: string }[] | null {
  if (!Array.isArray(charla)) return null;
  const l = (charla as Turno[]).filter((x) => x && typeof x.t === 'string' && x.t.trim() && ['yo', 'ia', 'nota'].includes(x.de)).slice(-14), u = l.at(-1);
  if (u?.de !== 'yo' || u.t.length > LARGO) return null;
  return l.map((x, i) => ({ role: x.de === 'ia' ? 'assistant' : 'user', content: `${i === l.length - 1 ? `(En el local son las ${ahi(new Date())}.)\n` : ''}${x.t.trim().slice(0, 6000)}` }));
}

export const txt = (v: unknown, n: number) => (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, n);
export const num = (v: unknown, min: number, max: number) => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN; return Number.isInteger(n) && n >= min && n <= max ? n : undefined; };
export const fechaOk = (v: unknown) => (typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(+new Date(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v) ? v : undefined);
export const horaOk = (v: unknown) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : undefined);
const nombreZona = (z: string) => ZONAS.find((x) => x[0] === z)?.[1];
/** Lee un campo. `undefined` es que no sirve. */
const leer = (k: string, v: unknown): string | number | undefined => k === 'zona' ? (nombreZona(String(v)) ? String(v) : undefined) : k === 'titulo' || k === 'que' ? txt(v, 80) || undefined : k === 'detalle' ? txt(v, 400) : k === 'a_cargo' ? txt(v, 40)
  : k === 'para' ? fechaOk(v) : k === 'hora' ? horaOk(v) : k === 'estado' ? num(v, 0, 2) : k === 'cantidad' ? num(v, 1, 1e5) : k === 'costo' ? num(v, 0, 1e9) : undefined;
const decir = (k: string, v: string | number) => k === 'zona' ? nombreZona(String(v))! : k === 'para' ? corta(String(v)) : k === 'estado' ? ESTADOS[Number(v)].toLowerCase() : k === 'costo' ? clp(Number(v)) : k === 'a_cargo' ? String(v) || 'nadie' : k === 'cantidad' ? cifra(Number(v)) : String(v) || 'vacío';
const ROTULO: Record<string, string> = { zona: 'Zona', titulo: 'Nombre', detalle: 'Detalle', a_cargo: 'A cargo', para: 'Lista para el', estado: 'Estado', cantidad: 'Cantidad', costo: 'Costo de cada uno', hora: 'Hora', que: 'Qué pasa' };

/** Revisa lo que respondió la IA contra el evento de verdad. Lo que no calza se descarta y se cuenta. */
export function validarPlan(o: Fila | null | undefined, d: Fila): Pick<Respuesta, 'propuestas' | 'omitidas'> {
  const l: Propuesta[] = []; let omitidas = 0; const cada = (k: string) => (Array.isArray(o?.[k]) ? (o[k] as Fila[]) : []), no = () => { omitidas++; };
  const hallar = (id: unknown): ['tarjetas' | 'horas', Fila] | null => { const c = txt(id, 40); if (c.length < 8) return null; for (const k of ['tarjetas', 'horas'] as const) { const t = d[k].find((x: Fila) => x.id.startsWith(c)); if (t) return [k, t]; } return null; };
  for (const x of cada('agregar')) {
    const p: Fila = Object.fromEntries((['zona', 'titulo', 'detalle', 'a_cargo', 'para', 'cantidad', 'costo'] as const).map((k) => [k, leer(k, x?.[k] ?? (k === 'cantidad' ? 1 : k === 'costo' ? 0 : ''))]));
    if (Object.values(p).includes(undefined) || d.tarjetas.some((t: Fila) => t.zona === p.zona && t.titulo.toLowerCase() === p.titulo.toLowerCase())) { no(); continue; }
    l.push({ que: `Agregar en ${nombreZona(p.zona)}: ${p.titulo}${p.cantidad > 1 ? `, ${decir('cantidad', p.cantidad)}` : ''}`, mas: [p.detalle, `para el ${corta(p.para)}`, p.a_cargo && `a cargo de ${p.a_cargo}`, p.costo && `${clp(p.costo * p.cantidad)} en total`].filter(Boolean).map((x) => x[0].toUpperCase() + x.slice(1)).join('. '), en: 'tarjetas', pon: { ...p, estado: 0 } });
  }
  for (const x of cada('cambiar')) {
    const h = hallar(x?.id); if (!h || !Array.isArray(x.cambios)) { no(); continue; } const [en, t] = h, pon: Fila = {};
    for (const c of x.cambios) { const v = c?.campo in t && (CAMPOS as readonly string[]).includes(c.campo) ? leer(c.campo, c.valor) : undefined; if (v === undefined) no(); else if (v !== t[c.campo]) pon[c.campo] = v; }
    if (Object.keys(pon).length) l.push({ que: `Cambiar ${t.titulo ?? t.que}`, mas: Object.entries(pon).map(([k, v]) => `${ROTULO[k]}: ${decir(k, v)}, antes ${decir(k, t[k])}`).join('. '), en, id: t.id, pon });
  }
  for (const x of cada('momentos')) { const hora = leer('hora', x?.hora), que = leer('que', x?.que), a_cargo = txt(x?.a_cargo, 40); if (hora === undefined || que === undefined) no(); else l.push({ que: `A las ${hora}: ${que}`, mas: a_cargo && `A cargo de ${a_cargo}`, en: 'horas', pon: { hora, que, a_cargo, hecho: false } }); }
  for (const x of cada('quitar')) { const h = hallar(x); if (h) l.push({ que: `Quitar ${h[1].titulo ?? h[1].que}`, mas: h[0] === 'tarjetas' ? nombreZona(h[1].zona)! : `De las ${h[1].hora}`, en: h[0], id: h[1].id, quita: true }); else no(); }
  const s: Fila = {}; for (const x of cada('supuestos')) { const k = x?.campo as keyof typeof SUPUESTOS, v = k in SUPUESTOS ? num(x.valor, 0, SUPUESTOS[k][1]) : undefined; if (v === undefined) no(); else if (v !== d.plan[k]) s[k] = v; }
  const plata = (k: string, v: number) => (k === 'personas' ? cifra(v) : clp(v)); if (Object.keys(s).length) l.push({ que: 'Cambiar los números esperados', mas: Object.entries(s).map(([k, v]) => `${SUPUESTOS[k as keyof typeof SUPUESTOS][0]}: ${plata(k, v)}, antes ${plata(k, d.plan[k])}`).join('. '), en: 'plan', pon: s });
  return { propuestas: l, omitidas };
}
