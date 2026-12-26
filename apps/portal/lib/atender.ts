import { clp, hace } from 'comun';
import type { NombreIcono } from '@/componentes/iconos';
import type { Fila } from './supabase';

export const varios = (n: number, uno: string, mas: string) => `${n} ${n === 1 ? uno : mas}`;
export type Atender = { i: NombreIcono; ir: string; t: string; d: string; urgente?: boolean };
/** Lo que pide atención en la noche en curso, según el tablero. */
export function porAtender(d: Fila): Atender[] {
  const abierta = !d.cerrada, lleno = Math.round((100 * d.adentro) / d.aforo), espera = d.cola.mas_antiguo ? Math.floor((Date.now() - +new Date(d.cola.mas_antiguo)) / 60000) : 0, l: (Atender | false)[] = [
    ...d.avisos_ayuda.map((x: Fila): Atender => ({ urgente: x.estado === 'abierta', i: 'escudo', ir: 'seguridad', t: x.puesto ? `${x.puesto} pide seguridad` : `${x.nombre ?? 'Una persona'} pidió ayuda`, d: `${x.zona ?? 'Sin zona'}, ${x.va ? (x.estado === 'llego' ? `${x.va} está ahí` : `va ${x.va}`) : `hace ${hace(x.creado).replace('recién', 'un momento')}`}` })),
    abierta && lleno >= 90 && { i: 'puerta', ir: 'puerta', t: lleno > 100 ? 'Hay más gente que el aforo' : lleno === 100 ? 'Aforo completo' : 'El aforo está por completarse', d: `Hay ${d.adentro} de ${d.aforo}. La puerta puede seguir registrando` },
    abierta && !d.de_turno && { i: 'escudo', ir: 'seguridad', t: 'Nadie de seguridad de turno', d: 'Nadie tiene abierta la pantalla de avisos' },
    abierta && espera >= 6 && { i: 'barra', ir: 'barra', t: 'La barra va lenta', d: `El pedido más antiguo lleva ${espera} min` },
    abierta && d.por_cobrar.cantidad > 0 && { i: 'caja', ir: 'cobrar', t: varios(d.por_cobrar.cantidad, 'pedido por cobrar en la caja', 'pedidos por cobrar en la caja'), d: `Suman ${clp(d.por_cobrar.monto)}` },
    d.denuncias > 0 && { i: 'ojo', ir: 'moderacion', t: varios(d.denuncias, 'denuncia por revisar', 'denuncias por revisar'), d: 'Decide si suspender el perfil' },
    d.fotos_pendientes > 0 && { i: 'camara', ir: 'moderacion', t: varios(d.fotos_pendientes, 'foto por aprobar', 'fotos por aprobar'), d: 'Nadie las ve hasta que las apruebes' },
  ]; return l.filter((x): x is Atender => !!x);
}
