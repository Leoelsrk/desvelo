'use client';
import Charla from '@/componentes/Charla';
import { aplicarUna, buscarContacto, Hecho, Paso } from '@/lib/aplicar';
import { Propuesta } from '@/lib/ia';
import { nombreSeccion } from '@/lib/ia-local';
import { gruposDe } from '@/lib/permisos';
import { preguntar } from '@/lib/preguntar';
import { Fila, rpc, useDatos } from '@/lib/supabase';

/** Lo que el planificador presta mientras tiene un evento abierto: sus cambios se guardan y se deshacen ahí mismo. */
export type PlanAbierto = { noche: string; nombre: string; aplicar: (l: Propuesta[]) => Promise<Paso | string>; esElUltimo: (p: Paso) => boolean; deshacer: () => Promise<unknown> };
const DEL_PLAN = ['tarjetas', 'horas', 'plan'];
const IDEAS_PLAN = ['¿Qué está en peligro y qué hago primero?', 'Revisa si falta algo importante y agrégalo', 'Calcula hielo, vasos y personal para la gente que espero', '¿Qué pasa con la plata si llega la mitad?'];

/** El asistente de todo el portal. */
export default function Asistente({ local, nombre, rol, permisos, abierto, cerrar, plan, ir }: { local: string; nombre: string; rol: string; permisos: string[]; abierto: boolean; cerrar: () => void; plan: React.RefObject<PlanAbierto | null>; ir: (s: string) => void }) {
  const puede = (...p: string[]) => rol === 'admin' || p.some((x) => permisos.includes(x)), evento = abierto ? plan.current : null;
  const { datos: rev } = useDatos(() => (abierto && puede('papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'inventario') ? rpc<Fila[]>('vigilancia', { p_local: local }) : Promise.resolve([])), [local, abierto]), urge = (rev ?? []).filter((x) => x.nivel === 1);
  const ideas = evento ? IDEAS_PLAN : [!!rev?.length && 'Ayúdame con lo que está por revisar', puede('eventos') && 'Crea un evento para el próximo sábado', puede('planificar') && '¿Qué necesito para una fiesta de 1.000 personas al aire libre?', puede('personal') && 'Necesito 5 guardias para el próximo evento', puede('proveedores') && 'Pide lo que está bajo el mínimo', puede('carta') && 'Sube 10% los precios de los tragos', puede('numeros') && 'Escribe el informe del mes para los socios', puede('papeles') && '¿Cómo vamos con los permisos?', puede('proveedores', 'personal', 'artistas') && '¿Cuánto debemos y a quién?'].filter((x): x is string => !!x);
  const aplicar = async (l: Propuesta[], listos: Hecho[]) => {
    for (const p of l) for (const [id, n] of p.necesita ?? []) if (!l.some((x) => x.pon?.id === id)) throw new Error(`Para aplicar «${p.que}» marca también la creación de ${n}.`);
    for (const p of l) if (!DEL_PLAN.includes(p.en)) listos.push(await aplicarUna(p, local, nombre));
    const dePlan = l.filter((p) => DEL_PLAN.includes(p.en)); if (!dePlan.length) return;
    const suyo = plan.current; if (!suyo) throw new Error('Abre ese evento en el planificador para aplicar estos cambios.'); const r = await suyo.aplicar(dePlan); if (typeof r === 'string') throw new Error(r);
    listos.push({ ir: 'planificar', deshacer: async () => { const p = plan.current; if (!p) return r(); if (!p.esElUltimo(r)) throw new Error('Hiciste otros cambios en el planificador después. Deshaz primero esos.'); return p.deshacer(); } });
  };
  return <Charla abierto={abierto} cerrar={cerrar} o={{ sub: evento ? `Viendo ${evento.nombre}` : nombre, ideas, aplicar, ir, contacto: buscarContacto, preguntar: (c, s) => preguntar(local, plan.current?.noche ?? null, c, s), puedeVer: (s) => mias(rol, permisos).has(s),
    rotulo: (s) => (s.startsWith('informes/') ? 'Ver el informe' : s.startsWith('planificar/') ? 'Ver el plan' : `Ver ${nombreSeccion(s).toLowerCase()}`), saludo: `${evento ? `Estoy viendo ${evento.nombre} y el resto del local. ` : ''}Dime qué necesitas, hablando o escribiendo. Preparo eventos, pedidos, turnos, reservas, precios, mensajes e informes, y registro lo que llega. Tú revisas antes de que se aplique.`,
    revisar: !!rev?.length && <button className="revisa-ia" onClick={() => ir('pendientes')}><b>{urge.length ? `${urge.length} ${urge.length === 1 ? 'cosa urgente' : 'cosas urgentes'} por revisar` : `${rev.length} ${rev.length === 1 ? 'cosa' : 'cosas'} por revisar`}</b><span>{(urge.length ? urge : rev).slice(0, 3).map((x) => x.que).join('. ')}</span></button> }} />;
}
const mias = (rol: string, permisos: string[]) => new Set(gruposDe(rol, permisos).flatMap((g) => g[1].map((x) => x[0])));
