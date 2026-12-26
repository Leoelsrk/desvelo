import 'server-only';
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { root } from './servidor';

// La llave de cada empresa se guarda cifrada. La clave para abrirla sale de un secreto que solo tiene el servidor: una copia de la base no alcanza para leerla.
const clave = () => Buffer.from(hkdfSync('sha256', process.env.SUPABASE_SECRET_KEY!, 'desvelo', 'llaves-ia', 32));
export function cifrar(t: string) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', clave(), iv), x = Buffer.concat([c.update(t, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), x]).toString('base64'); }
export function descifrar(t: string) { const b = Buffer.from(t, 'base64'), d = createDecipheriv('aes-256-gcm', clave(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'); }
/** Devuelve null si no hay llave o si cambió el secreto del servidor: entonces hay que conectarla otra vez. */
export async function abrirLlave(grupo: string) { const { data } = await root().from('ia_llaves').select('cifrada').eq('grupo', grupo).maybeSingle(); try { return data ? descifrar(data.cifrada) : null; } catch { return null; } }
