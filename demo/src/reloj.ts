// En la demo siempre es la 1:15 de la madrugada del próximo sábado, para que la noche se vea en su mejor momento a cualquier hora del día.
const Real = Date, meta = new Real(); meta.setDate(meta.getDate() + ((6 - meta.getDay() + 7) % 7)); meta.setHours(1, 15, 0, 0);
const corre = meta.getTime() - Real.now();
export const ABRE = new Real(meta.getTime() - 135 * 60000), CIERRA = new Real(meta.getTime() + 225 * 60000);
class Noche extends Real { constructor(...a: any[]) { if (a.length) super(...(a as [number])); else super(Real.now() + corre); } static now() { return Real.now() + corre; } static [Symbol.hasInstance](x: unknown) { return Object.prototype.toString.call(x) === "[object Date]"; } }
globalThis.Date = Noche as DateConstructor;
