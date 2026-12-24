import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** Noche en que la persona respondió «Ahora no» a la pregunta del espejo. Así no se le insiste cada vez que abre la app. */
const CLAVE = 'desvelo.espejo';
let dijoNo: string | null = null;
const oyentes = new Set<() => void>();
AsyncStorage.getItem(CLAVE).then((t) => { if (t && !dijoNo) { dijoNo = t; oyentes.forEach((f) => f()); } }).catch(() => {});
export function ahoraNo(noche: string) { dijoNo = noche; oyentes.forEach((f) => f()); AsyncStorage.setItem(CLAVE, noche).catch(() => {}); }
export const useDijoNo = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => dijoNo, () => null);
/** Con la pantalla del espejo abierta la foto aparece ahí mismo: el aviso sobra. */
export const pantallaEspejo = { abierta: false };
