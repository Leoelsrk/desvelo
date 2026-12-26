import { fecha, type Formato, hora } from 'comun';
import { Platform, Share } from 'react-native';

/** Dónde es, para esta persona y a esta hora. Mientras está oculto solo se sabe el barrio. */
export type Lugar = { direccion: string | null; zona: string | null; oculto: boolean; desde: string | null };
export const dondeEs = (l?: Lugar | null, f?: Formato) => (!l ? '' : !l.oculto ? l.direccion ?? '' : [l.zona, l.desde && +new Date(l.desde) > Date.now() ? `La dirección se revela el ${fecha(l.desde, f)} a las ${hora(l.desde, f)}, a quienes tienen entrada` : 'La dirección aparece cuando tienes tu entrada'].filter(Boolean).join('. ') + '.');
/** Cómo aparece en Explorar durante una noche discreta. */
export type Muestra = 'nada' | 'perfil' | 'fotos';
export const enlaceDe = (codigo: string) => `${process.env.EXPO_PUBLIC_APP_URL || (Platform.OS === 'web' ? location.origin : '')}/c/${codigo}`;
/** Abre el menú de compartir del teléfono. Donde no existe, copia el enlace y devuelve qué decirle a la persona. */
export async function compartirEnlace(texto: string, enlace: string): Promise<string | null> {
  try { await Share.share({ message: `${texto} ${enlace}` }); return null; } catch (e) {
    if ((e as Error)?.name === 'AbortError') return null; // cerró la ventana de compartir
    if (Platform.OS !== 'web') throw e; await navigator.clipboard.writeText(enlace).catch(() => { throw new Error('No se pudo copiar. Mantén presionado el enlace para copiarlo.'); }); return 'Enlace copiado.';
  }
}
