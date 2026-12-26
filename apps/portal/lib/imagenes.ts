import { sb } from './supabase';

/** Dirección pública de una imagen del local (carta o afiche). */
export const urlPublica = (ruta: string) => sb.storage.from('publico').getPublicUrl(ruta).data.publicUrl;

/** Achica la imagen en el navegador y la deja como JPEG. Así una foto de 8 MB del teléfono queda en unos 150 KB. */
async function achicar(archivo: File, lado: number) {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige una imagen, por ejemplo JPG o PNG.');
  const i = await createImageBitmap(archivo).catch(() => { throw new Error('No se pudo leer esa imagen. Prueba guardándola como JPG o PNG.'); });
  const e = Math.min(1, lado / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = Math.round(i.width * e); c.height = Math.round(i.height * e);
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); i.close();
  const b = await new Promise<Blob | null>((si) => c.toBlob(si, 'image/jpeg', 0.84)); if (!b) throw new Error('No se pudo preparar la imagen.');
  return b;
}
export async function subirImagen(local: string, carpeta: 'carta' | 'eventos', archivo: File, lado: number) {
  const b = await achicar(archivo, lado), ruta = `${local}/${carpeta}/${crypto.randomUUID()}.jpg`, r = await sb.storage.from('publico').upload(ruta, b, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (r.error) throw new Error('No se pudo subir la imagen. Intenta otra vez.');
  return ruta;
}
/** La imagen anterior se borra después de guardar; si falla, solo queda un archivo de más. Otro local puede estar usando la misma, si nació copiando esta carta. */
export async function borrarImagen(ruta?: string | null) {
  if (!ruta) return; const usan = await Promise.all((['productos', 'noches'] as const).map((t) => sb.from(t).select('id').eq('imagen', ruta).limit(1)));
  if (usan.every((x) => !x.error && !x.data.length)) await sb.storage.from('publico').remove([ruta]).catch(() => {});
}
/** Papeles del local: foto o PDF, en un espacio privado. */
export async function subirPapel(local: string, archivo: File) {
  const esPdf = archivo.type === 'application/pdf'; if (esPdf && archivo.size > 10485760) throw new Error('El PDF pesa más de 10 MB. Guárdalo más liviano o súbelo como foto.');
  const b = esPdf ? archivo : await achicar(archivo, 2000), ruta = `${local}/${crypto.randomUUID()}.${esPdf ? 'pdf' : 'jpg'}`, r = await sb.storage.from('papeles').upload(ruta, b, { contentType: esPdf ? 'application/pdf' : 'image/jpeg' });
  if (r.error) throw new Error('No se pudo subir el archivo. Intenta otra vez.'); return ruta;
}
/** Una boleta o factura para leer: PDF, foto o el XML de la factura electrónica. */
export async function subirParaLeer(local: string, archivo: File) {
  if (!/\.xml$/i.test(archivo.name) && !/\/xml$/.test(archivo.type)) return subirPapel(local, archivo);
  if (archivo.size > 2_000_000) throw new Error('Ese XML es demasiado grande.'); const ruta = `${local}/${crypto.randomUUID()}.xml`, r = await sb.storage.from('papeles').upload(ruta, new Blob([archivo], { type: 'application/xml' }), { contentType: 'application/xml' });
  if (r.error) throw new Error('No se pudo subir el archivo. Intenta otra vez.'); return ruta;
}
