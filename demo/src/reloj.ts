// En la demo siempre es la 1:15 de la madrugada del próximo sábado, para que la noche se vea en su mejor momento a cualquier hora del día.
import { desdeLocal, enLocal } from 'comun';
const Real = Date, dia = new Real(`${enLocal(new Real()).slice(0, 10)}T00:00:00Z`); dia.setUTCDate(dia.getUTCDate() + ((6 - dia.getUTCDay() + 7) % 7));
const meta = desdeLocal(`${dia.toISOString().slice(0, 10)}T01:15`); // en la hora del local, mire quien mire
const corre = meta.getTime() - Real.now();
export const ABRE = new Real(meta.getTime() - 135 * 60000), CIERRA = new Real(meta.getTime() + 225 * 60000);
class Noche extends Real { constructor(...a: any[]) { if (a.length) super(...(a as [number])); else super(Real.now() + corre); } static now() { return Real.now() + corre; } static [Symbol.hasInstance](x: unknown) { return Object.prototype.toString.call(x) === "[object Date]"; } }
globalThis.Date = Noche as DateConstructor;
