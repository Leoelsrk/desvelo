/** Guarda un archivo creado en el navegador. */
export async function bajar(b: Blob, nombre: string) {
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
