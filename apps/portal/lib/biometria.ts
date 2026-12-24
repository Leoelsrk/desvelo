import { mensaje, sb } from './supabase';

// Huella, rostro o PIN del equipo, con el estándar de los navegadores (passkeys). La huella nunca sale del equipo: el servidor guarda solo una llave pública.
export type Llave = { id: string; friendly_name?: string; created_at: string; last_used_at?: string };
export const disponible = async () => { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };

const revisar = <T,>({ data, error }: { data: T | null; error: unknown }): T => {
  if (!error) return data as T;
  const e = error as { code?: string; name?: string; message?: string }, t = `${e.code ?? ''} ${e.name ?? ''} ${e.message ?? ''}`;
  if (/passkey_disabled/.test(t)) throw new Error('El ingreso con huella o rostro no está activado en el servidor. Usa tu clave.');
  if (/credential_exists|PREVIOUSLY_REGISTERED|InvalidState/i.test(t)) throw new Error('Este equipo ya tiene tu huella o rostro activado.');
  if (/credential_not_found/.test(t)) throw new Error('Esa huella o rostro ya no está autorizado. Ingresa con tu clave y actívalo otra vez.');
  if (/NotAllowed|ABORTED|cancel|timed out/i.test(t)) throw new Error('No se reconoció la huella o el rostro. Intenta otra vez o usa tu clave.');
  if (/INVALID_(RP|DOMAIN)|SecurityError/i.test(t)) throw new Error('Esta dirección no está autorizada para huella o rostro. Usa tu clave.');
  throw new Error(mensaje(error));
};
export const entrar = async () => { revisar(await sb.auth.signInWithPasskey()); };
export const activar = async () => { revisar(await sb.auth.registerPasskey()); };
export const listar = async () => revisar(await sb.auth.passkey.list()) as unknown as Llave[];
export const quitar = async (passkeyId: string) => { revisar(await sb.auth.passkey.delete({ passkeyId })); };
