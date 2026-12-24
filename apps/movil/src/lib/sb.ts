import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

export const sb = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_KEY!, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
if (Platform.OS !== 'web') AppState.addEventListener('change', (s) => (s === 'active' ? sb.auth.startAutoRefresh() : sb.auth.stopAutoRefresh()));

/** Imagen de la carta o de un evento. Son públicas; las fotos de personas nunca pasan por aquí. */
export const urlPublica = (ruta: string) => sb.storage.from('publico').getPublicUrl(ruta).data.publicUrl;

export const mensaje = (e: unknown) => {
  const m = String((e as { message?: string })?.message ?? e);
  if (/fetch|network/i.test(m)) return 'Sin conexión. Revisa tu señal e intenta otra vez.';
  if (/violates|invalid input|duplicate key/.test(m)) return 'No se pudo guardar. Revisa los datos.';
  return m;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function rpc<T = any>(f: string, args?: object): Promise<T> {
  const { data, error } = await sb.rpc(f, args);
  if (error) throw new Error(mensaje(error));
  return data as T;
}
