import { sb } from './supabase';
/** Pide al servidor leer un archivo ya subido. Devuelve cómo quedó: registrado solo, por revisar o repetido. */
export async function leerArchivo(ruta: string, nombre: string): Promise<{ id: string; estado: string; repetido: boolean }> {
  const { data } = await sb.auth.getSession(), r = await fetch('/api/correo/leer', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ ruta, nombre }) });
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? 'No se pudo leer el archivo. Prueba otra vez.'); return j;
}
