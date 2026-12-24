// Dentro del visor de la demo, guardar un archivo pasa por un permiso de quien mira.
export async function bajar(b: Blob, nombre: string) {
  const c = (window as any).claude; if (c?.use) {
    const d = await Promise.race([c.use('downloads'), new Promise((si) => setTimeout(() => si(null), 4000))]) as any; if (!d) throw new Error('Esta vista de la demo no permite descargar. En el sistema real se guarda en tu equipo.');
    try { await d.save({ filename: nombre, data: b }); } catch { throw new Error('No se guardó el archivo.'); } return;
  }
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
