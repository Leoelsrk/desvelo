// Dentro del visor de la demo, guardar un archivo pasa por un permiso de quien mira.
const visor = (window as any).claude?.use?.('downloads'); // se pide al abrir: el visor puede tardar en responder
export { enPlanilla, MEDIO, planilla } from '../../../apps/portal/lib/bajar';
export async function bajar(b: Blob, nombre: string) {
  if (visor) {
    const d = await Promise.race([visor, new Promise((si) => setTimeout(() => si(null), 8000))]) as any; if (!d) throw new Error('Esta vista de la demo no permite descargar. En el sistema real se guarda en tu equipo.');
    try { await d.save({ filename: nombre, data: b }); } catch { throw new Error('No se guardó el archivo.'); } return;
  }
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
