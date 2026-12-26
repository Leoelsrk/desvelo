import paquete from '../../apps/portal/paquetes/cl.json';
import { llamar, root } from './base';
import { equipo, uno } from './comun';

/** Deja el local de la demo en Concepción, con las reglas de Chile ya revisadas. */
export async function leyes(local: string) {
  const { id: pais } = await uno(`insert into territorios (pais, nombre, moneda, decimales, idioma, zona, edad_entrada, edad_alcohol) values ('CL', 'Chile', 'CLP', 0, 'es-CL', 'America/Santiago', 18, 18) returning id`);
  const { id: region } = await uno(`insert into territorios (padre, pais, tipo, nombre) values ($1, 'CL', 'Región', 'Biobío') returning id`, [pais]), { id: comuna } = await uno(`insert into territorios (padre, pais, tipo, nombre) values ($1, 'CL', 'Comuna', 'Concepción') returning id`, [region]);
  await uno(`select privado.cargar_paquete($1, $2::jsonb, 'archivo')`, [pais, JSON.stringify(paquete)]); await uno('select privado.activar_reglas($1, null)', [pais]); await uno('select privado.ubicar($1, $2)', [local, comuna]);
  return { pais: pais as string, region: region as string, comuna: comuna as string };
}
/** Algunas exigencias ya resueltas, para que se vea la diferencia. */
export async function alDia(local: string, cuantas = 4) {
  const jefe = await equipo('admin'), { exigencias } = await llamar(jefe, 'normas', { p_local: local }) as { exigencias: any[] };
  for (const [i, e] of exigencias.filter((x) => x.estado === 'falta' && x.regla).slice(0, cuantas).entries()) await llamar(jefe, 'cumplir', { p_local: local, p_regla: e.regla, p_ref: e.ref, p_periodo: e.periodo, p_estado: i % 4 === 3 ? 'tramite' : 'listo' });
}
