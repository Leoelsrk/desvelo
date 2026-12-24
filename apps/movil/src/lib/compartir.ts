import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { sb } from './sb';

export type Marca = { noche: string; local: string; instagram: string | null };
/** Imagen lista para salir del teléfono. enviar abre el menú para compartir y devuelve qué decirle a la persona, si hay algo que decir. */
export type Lista = { uri: string; enviar: () => Promise<string | null> };

/** En la app instalada se comparte la foto tal cual. El marco de la historia se dibuja solo en la web (compartir.web.ts). */
export async function preparar(ruta: string, _marca: Marca | null): Promise<Lista> {
  const { data } = await sb.storage.from('fotos').createSignedUrl(ruta, 300); if (!data) throw new Error('No se pudo abrir tu foto. Intenta otra vez.');
  const destino = new File(Paths.cache, 'desvelo-foto.jpg'); if (destino.exists) destino.delete();
  const f = await File.downloadFileAsync(data.signedUrl, destino);
  return { uri: f.uri, enviar: async () => {
    if (!(await Sharing.isAvailableAsync())) throw new Error('Este teléfono no permite compartir desde aquí.');
    await Sharing.shareAsync(f.uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: 'Compartir mi foto' }); return null;
  } };
}
