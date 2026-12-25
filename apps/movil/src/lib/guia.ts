import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/** Explicación que se muestra una sola vez en este teléfono. Devuelve null mientras no se sabe si ya se vio. */
export function useUnaVez(cual: string): [boolean | null, () => void] {
  const clave = `desvelo.guia.${cual}`, [ver, setVer] = useState<boolean | null>(null);
  useEffect(() => { let v = true; AsyncStorage.getItem(clave).then((t) => { if (v) setVer(!t); }).catch(() => { if (v) setVer(true); }); return () => { v = false; }; }, [clave]);
  return [ver, () => { setVer(false); AsyncStorage.setItem(clave, 'si').catch(() => {}); }];
}
