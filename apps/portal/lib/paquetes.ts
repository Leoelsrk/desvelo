// Reglas que ya se investigaron y se guardaron, para no pagar de nuevo por ellas. Se descargan solo al elegir ese país.
import type { Fila } from './supabase';
export const GUARDADOS: Record<string, () => Promise<Fila>> = { CL: () => import('@/paquetes/cl.json').then((m) => m.default) };
