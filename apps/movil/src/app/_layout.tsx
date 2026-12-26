import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Datos, useDesvelo } from '@/lib/datos';
import { useLetras } from '@/lib/letras';
import { Boton, c, Cargando, T } from '@/ui';

function Rutas() {
  const { uid, perfil, error, recargar } = useDesvelo();
  if (uid === undefined || (uid && perfil === undefined))
    return <View style={{ flex: 1, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>{error ? <><T style={{ textAlign: 'center' }}>{error}</T><Boton onPress={recargar}>Reintentar</Boton></> : <Cargando />}</View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }}>
    <Stack.Protected guard={!uid}><Stack.Screen name="ingresar" /></Stack.Protected>
    <Stack.Protected guard={!!uid && !perfil}><Stack.Screen name="crear-perfil" /></Stack.Protected>
    <Stack.Protected guard={!!uid && !!perfil}>
      <Stack.Screen name="(tabs)" /><Stack.Screen name="match/[id]" /><Stack.Screen name="chat/[id]" /><Stack.Screen name="ayuda" /><Stack.Screen name="espejo" /><Stack.Screen name="mesa/[id]" />
    </Stack.Protected>
    <Stack.Screen name="l/[codigo]" /><Stack.Screen name="c/[codigo]" /><Stack.Screen name="privacidad" />
  </Stack>;
}

export default function Raiz() {
  if (!useLetras()) return null;
  return <SafeAreaProvider><StatusBar style="light" /><Datos><Rutas /></Datos></SafeAreaProvider>;
}
