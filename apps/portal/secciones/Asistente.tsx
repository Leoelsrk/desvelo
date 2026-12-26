'use client';
import { hora } from 'comun';
import { useRef } from 'react';
import Charla from '@/componentes/Charla';
import Situacion, { useSituacion } from '@/componentes/Situacion';
import { aplicarUna, buscarContacto, Hecho, Paso } from '@/lib/aplicar';
import { Propuesta, Turno } from '@/lib/ia';
import { nombreSeccion } from '@/lib/ia-local';
import { gruposDe } from '@/lib/permisos';
import { preguntar } from '@/lib/preguntar';
import { Fila, rpc, useDatos } from '@/lib/supabase';

/** Lo que el planificador presta mientras tiene un evento abierto: sus cambios se guardan y se deshacen ahí mismo. */
export type PlanAbierto = { noche: string; nombre: string; aplicar: (l: Propuesta[]) => Promise<Paso | string>; esElUltimo: (p: Paso) => boolean; deshacer: () => Promise<unknown> };
const DEL_PLAN = ['tarjetas', 'horas', 'plan'];
const IDEAS_PLAN = ['¿Qué está en peligro y qué hago primero?', 'Revisa si falta algo importante y agrégalo', 'Calcula hielo, vasos y personal para la gente que espero', '¿Qué pasa con la plata si llega la mitad?'];

/** El asistente de todo el portal. */
type Lugar = { id: string; nombre: string; rol: string; permisos: string[] };
const deDia = (h: number) => (h >= 6 && h < 13 ? 'Buenos días' : h >= 13 && h < 20 ? 'Buenas tardes' : 'Buenas noches');
export const saludoDe = (nombre: string) => { const n = nombre.split(' ')[0]; return `${deDia(Number(hora(new Date()).slice(0, 2)))}${n && n !== 'Administración' ? `, ${n}` : ''}`; };

/** El asistente de todo el portal. En la portada va al centro; en las demás secciones acompaña al lado, con la misma conversación. */
export default function Asistente({ local, lugares, rol, permisos, centro, abierto, cerrar, plan, ir, abrir }: { local: string; lugares: Lugar[]; rol: string; permisos: string[]; centro: boolean; abierto: boolean; cerrar: () => void; plan: React.RefObject<PlanAbierto | null>; ir: (s: string, l?: string) => void; /** Lo mismo, sin traer al asistente al lado. */ abrir: (s: string, l?: string) => void }) {
  const puede = (...p: string[]) => rol === 'admin' || p.some((x) => permisos.includes(x)), aqui = lugares.find((l) => l.id === local)!, evento = abierto && !centro ? plan.current : null, revisa = puede('papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario'), mando = useRef<((t: string, l?: string) => void) | null>(null);
  const { datos: rev } = useDatos(() => (abierto && !centro && revisa ? rpc<Fila[]>('vigilancia', { p_local: local }) : Promise.resolve([])), [local, abierto, centro]), urge = (rev ?? []).filter((x) => x.nivel === 1), s = useSituacion(lugares, local, revisa, centro), hay = !!rev?.length || (centro && !!s.asuntos.length);
  const ideas = evento ? IDEAS_PLAN : [hay && 'Ayúdame con lo que está por resolver', centro && s.mios.length > 1 && '¿Cómo van todos mis lugares?', puede('eventos') && 'Crea un evento para el próximo sábado', puede('planificar') && '¿Qué necesito para una fiesta de 1.000 personas al aire libre?', puede('personal') && 'Necesito 5 guardias para el próximo evento', puede('equipo') && 'Dale acceso a alguien solo para el próximo evento', puede('proveedores') && 'Pide lo que está bajo el mínimo', puede('carta') && 'Sube 10% los precios de los tragos', puede('numeros') && 'Escribe el informe del mes para los socios', puede('papeles') && '¿Cómo vamos con los permisos?', puede('proveedores', 'personal', 'artistas') && '¿Cuánto debemos y a quién?'].filter((x): x is string => !!x).slice(0, centro ? 6 : 9);
  const aplicar = async (l: Propuesta[], listos: Hecho[], en: { id: string; nombre: string } = aqui) => {
    for (const p of l) for (const [id, n] of p.necesita ?? []) if (!l.some((x) => x.pon?.id === id)) throw new Error(`Para aplicar «${p.que}» marca también la creación de ${n}.`);
    for (const p of l) if (!DEL_PLAN.includes(p.en)) listos.push(await aplicarUna(p, en.id, en.nombre));
    const dePlan = l.filter((p) => DEL_PLAN.includes(p.en)); if (!dePlan.length) return;
    const suyo = plan.current; if (!suyo || en.id !== local) throw new Error('Abre ese evento en el planificador para aplicar estos cambios.'); const r = await suyo.aplicar(dePlan); if (typeof r === 'string') throw new Error(r);
    listos.push({ ir: 'planificar', deshacer: async () => { const p = plan.current; if (!p) return r(); if (!p.esElUltimo(r)) throw new Error('Hiciste otros cambios en el planificador después. Deshaz primero esos.'); return p.deshacer(); } });
  };
  /** Pregunta por el lugar que se está mirando. Si lo pedido es de otro, pregunta de nuevo allá, con los permisos y los datos de ese lugar. */
  const pregunta = async (c: Turno[], signal: AbortSignal, donde = local) => { const a = await preguntar(donde, donde === local ? plan.current?.noche ?? null : null, c, signal), otro = a.lugar && lugares.find((l) => l.id === a.lugar!.id), r = otro ? await preguntar(otro.id, null, c, signal) : a; return { ...r, lugar: undefined, en: otro ?? lugares.find((l) => l.id === donde) }; };
  const ve = (l?: string) => { const x = lugares.find((y) => y.id === l) ?? aqui; return mias(x.rol, x.permisos); };
  return <div className={centro ? 'inicio' : 'al-lado'}><Charla abierto={abierto || centro} centro={centro} cerrar={cerrar} mando={mando} o={{ lugar: aqui.nombre, sub: evento ? `Viendo ${evento.nombre}` : aqui.nombre, varios: lugares.length > 1, ideas, aplicar, ir, contacto: buscarContacto, preguntar: pregunta, puedeVer: (x, l) => ve(l).has(x.split('/')[0]), secciones: gruposDe(rol, permisos).flatMap((g) => g[1].map((x): [string, string] => [x[0], x[1]])),
    rotulo: (x) => (x.startsWith('informes/') ? 'Ver el informe' : x.startsWith('planificar/') ? 'Ver el plan' : `Ver ${nombreSeccion(x).toLowerCase()}`),
    saludo: centro ? (s.primero.length ? s.dice : `${s.dice}\nDime qué hacemos, hablando o escribiendo.`.trim()) : `${evento ? `Estoy viendo ${evento.nombre} y el resto del local. ` : ''}Dime qué necesitas, hablando o escribiendo. Preparo eventos, pedidos, turnos, reservas, precios, accesos, mensajes e informes, y registro lo que llega. Tú revisas antes de que se aplique.`,
    revisar: centro ? !!s.primero.length && <div className="primero">{s.primero.map((x) => <button key={x.clave} onClick={() => abrir(x.ir, x.lugar)}>{x.t}</button>)}</div> : !!rev?.length && <button className="revisa-ia" onClick={() => ir('pendientes')}><b>{urge.length ? `${urge.length} ${urge.length === 1 ? 'cosa urgente' : 'cosas urgentes'} por resolver` : `${rev.length} ${rev.length === 1 ? 'cosa' : 'cosas'} por resolver`}</b><span>{(urge.length ? urge : rev).slice(0, 3).map((x) => x.que).join('. ')}</span></button> }} />
    {centro && <Situacion s={s} ir={abrir} pedir={(t, l) => mando.current?.(t, l)} />}</div>;
}
const mias = (rol: string, permisos: string[]) => new Set(gruposDe(rol, permisos).flatMap((g) => g[1].map((x) => x[0])));
