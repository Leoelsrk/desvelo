import type { Formato } from 'comun';
import { useSyncExternalStore } from 'react';
import { rpc } from './sb';

export type MiMesa = { formato?: Formato; id: string; noche_id: string; noche: string; local: string; abre: string; cierra: string; imagen: string | null; mesa: string; sector: string; personas: number; motivo: string; abono: number; minimo: number; entradas: number; estado: 'confirmada' | 'llego'; devuelve_hasta: string; codigo: string | null; usadas: number };
type Todo = { reservas: MiMesa[]; noches: Record<string, number> };

/** Mis mesas y en qué noches quedan. Se comparte entre pantallas para que reservar o cancelar se vea al volver. */
let actual: Todo | null = null; const oyentes = new Set<() => void>();
export const cargarMesas = async () => { actual = await rpc<Todo>('mis_mesas'); oyentes.forEach((f) => f()); };
export const useMesas = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => actual, () => null);
