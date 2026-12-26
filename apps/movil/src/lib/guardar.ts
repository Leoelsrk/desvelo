import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Deja un archivo de texto fuera de la app. Devuelve qué decirle a la persona, si hay algo que decir. */
export async function guardarTexto(nombre: string, texto: string): Promise<string | null> {
  const f = new File(Paths.cache, nombre); if (f.exists) f.delete(); f.create(); f.write(texto);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Este teléfono no permite guardar archivos desde aquí.');
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Guardar mis datos' }); return null;
}
