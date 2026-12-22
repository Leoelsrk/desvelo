import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** Local cuyo QR se escaneó por última vez. Solo ordena lo que se muestra: no da acceso a nada. */
export type LocalQr = { codigo: string; nombre: string };
const CLAVE = 'desvelo.local';
let actual: LocalQr | null = null;
const oyentes = new Set<() => void>();
const poner = (l: LocalQr | null) => { actual = l; oyentes.forEach((f) => f()); };
AsyncStorage.getItem(CLAVE).then((t) => { if (t && !actual) poner(JSON.parse(t)); }).catch(() => {});

export function elegirLocal(l: LocalQr | null) {
  poner(l);
  (l ? AsyncStorage.setItem(CLAVE, JSON.stringify(l)) : AsyncStorage.removeItem(CLAVE)).catch(() => {});
}
export const useLocal = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => actual, () => null);
