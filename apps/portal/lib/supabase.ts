import { createClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';

export const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Fila = Record<string, any>;

export const mensaje = (e: unknown) => {
  const m = e instanceof Error ? e.message : String((e as Fila)?.message ?? e);
  if (/fetch|network/i.test(m)) return 'Sin conexión. Revisa la red e intenta otra vez.';
  if (/violates (check|exclusion)|duplicate key|row-level security|invalid input/.test(m)) return 'No se pudo guardar. Revisa los datos ingresados.';
  return m;
};

export async function rpc<T = Fila>(f: string, args?: Fila): Promise<T> {
  const { data, error } = await sb.rpc(f, args);
  if (error) throw new Error(mensaje(error));
  return data as T;
}

export async function ok<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(mensaje(error));
  return data as NonNullable<T>;
}

/** Carga datos, los refresca cada `cada` ms y expone `recargar`. */
export function useDatos<T>(cargar: () => Promise<T>, deps: unknown[], cada = 0) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const turno = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recargar = useCallback(async () => {
    const t = ++turno.current;
    try { const d = await cargar(); if (t === turno.current) { setDatos(d); setError(''); } }
    catch (e) { if (t === turno.current) setError(mensaje(e)); }
  }, deps);
  useEffect(() => {
    recargar(); addEventListener('desvelo-cambio', recargar); // el asistente cambió algo
    const i = cada ? setInterval(recargar, cada) : undefined;
    return () => { removeEventListener('desvelo-cambio', recargar); clearInterval(i); };
  }, [recargar, cada]);
  return { datos, error, recargar };
}

/** Abre una foto privada con una URL firmada que dura un minuto. */
export async function urlFoto(ruta: string, cubo: 'fotos' | 'papeles' = 'fotos') {
  const { data } = await sb.storage.from(cubo).createSignedUrl(ruta, 60);
  return data?.signedUrl ?? null;
}
