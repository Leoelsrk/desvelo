'use client';
import { Icono } from '@/componentes/iconos';
import { corta, entre, iso } from '@/lib/plan';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const VEN = ['papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'eventos'];
/** Cómo va el local con los permisos y leyes de su lugar. Se actualiza solo y también cuando algo cambia en el portal. */
export const useCumplimiento = (local: string, rol: string, permisos: string[]) => useDatos(() => (local && (rol === 'admin' || VEN.some((p) => permisos.includes(p))) ? rpc<Fila>('cumplimiento', { p_local: local }) : Promise.resolve(null)), [local, rol, permisos.join()], 300000).datos;
const n = (x: number, uno: string, mas: string) => `${x} ${x === 1 ? uno : mas}`;

/** Siempre a la vista, en todas las secciones: qué tan al día está el local. Lleva a Permisos y leyes. */
export function Semaforo({ d, ver, aqui }: { d: Fila | null | undefined; ver: () => void; aqui: boolean }) {
  if (!d) return null;
  const [t, c] = !d.lugar || !d.cargado ? ['sin cargar', ''] : d.atrasadas ? [n(d.atrasadas, 'atrasado', 'atrasados'), 'mal'] : d.cerca ? [`${d.cerca} por hacer este mes`, 'ojo'] : d.sin_fecha ? [`${d.sin_fecha} por confirmar`, 'ojo'] : ['al día', 'ok'];
  return <button className={`semaforo ${c}`} aria-current={aqui ? 'page' : undefined} onClick={ver} title={d.proxima ? `Lo próximo: ${d.proxima.que}, ${corta(d.proxima.limite)}` : undefined}><Icono n="escudo" s={18} /><span>Permisos: <b>{t}</b></span></button>;
}

/** Los permisos de un evento: cuánto falta y qué viene primero. */
export function PermisosEvento({ e, ver }: { e?: Fila; ver?: () => void }) {
  if (!e?.total) return null; const hoy = iso(new Date()), falta = e.total - e.listas, d = e.limite ? entre(hoy, e.limite) : null, c = !falta ? 'ok' : e.atrasadas ? 'mal' : 'ojo';
  return <div className="permisos-evento"><div className="fila entre"><span>Permisos: <b>{e.listas} de {e.total}</b> listos</span><span className={`eti ${c}`}>{!falta ? 'Al día' : e.atrasadas ? n(e.atrasadas, 'atrasado', 'atrasados') : d === null ? 'Por revisar' : d === 0 ? 'Vence hoy' : `Quedan ${n(d, 'día', 'días')}`}</span></div>
    {!!falta && <p className="suave">Primero: {e.proxima}{e.limite && `, hasta el ${corta(e.limite)}`}. {ver && <button className="enlace" onClick={ver}>Ver los que faltan</button>}</p>}</div>;
}
