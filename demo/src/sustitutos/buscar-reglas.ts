// En la demo la búsqueda no gasta nada: Alemania y Baviera traen un ejemplo ya investigado. Los demás países, solo en el sistema real.
import { revisarPaquete } from '../../../apps/portal/lib/reglas';
import { root } from '../base';
import ejemplo from '../alemania.json';
const AREAS: Record<string, string[]> = { permisos: ['permisos', 'publico'], personal: ['personal', 'proveedores'], artistas: ['artistas'], impuestos: ['impuestos'] }, SOBRE: Record<string, string[]> = { permisos: [], personal: ['honorarios', 'sueldo'], artistas: ['artista_extranjero', 'aporte'], impuestos: ['venta', 'entrada'] };
export async function buscarReglas(territorio: string, parte: string, signal: AbortSignal) {
  const [t] = await root('select pais, padre, nombre from territorios where id = $1', [territorio]), x = (ejemplo as any[]).find((y) => y.pais === t?.pais && (y.lugar ?? null) === (t.padre ? t.nombre : null));
  await new Promise((si) => setTimeout(si, 1100)); if (signal.aborted) throw new Error('Detenida');
  if (!x) throw new Error('En esta demo solo está el ejemplo de Alemania y, dentro, Baviera. En el sistema real se busca cualquier lugar.');
  return revisarPaquete({ reglas: x.reglas.filter((r: any) => AREAS[parte].includes(r.area)), tasas: (x.tasas ?? []).filter((r: any) => SOBRE[parte].includes(r.sobre)), feriados: (x.feriados ?? []).filter((r: any) => (parte === 'permisos' ? r.restriccion : parte === 'impuestos' && !r.restriccion)), ...(parte === 'impuestos' && { palabras: x.palabras, edad_entrada: x.edad_entrada, edad_alcohol: x.edad_alcohol }) });
}
