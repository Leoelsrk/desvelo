import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Datos, useDesvelo } from '@/lib/datos';
import { Boton, c, T } from '@/ui';

function Rutas() {
  const { uid, perfil, error, recargar } = useDesvelo();
  if (uid === undefined || (uid && perfil === undefined))
    return <View style={{ flex: 1, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>{error ? <><T style={{ textAlign: 'center' }}>{error}</T><Boton onPress={recargar}>Reintentar</Boton></> : <ActivityIndicator color={c.lila} size="large" />}</View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }}>
    <Stack.Protected guard={!uid}><Stack.Screen name="ingresar" /></Stack.Protected>
    <Stack.Protected guard={!!uid && !perfil}><Stack.Screen name="crear-perfil" /></Stack.Protected>
    <Stack.Protected guard={!!uid && !!perfil}>
      <Stack.Screen name="(tabs)" /><Stack.Screen name="match/[id]" /><Stack.Screen name="chat/[id]" /><Stack.Screen name="ayuda" /><Stack.Screen name="espejo" />
    </Stack.Protected>
    <Stack.Screen name="l/[codigo]" />
  </Stack>;
}

export default function Raiz() {
  const [listas, err] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold, SpaceGrotesk_700Bold });
  if (!listas && !err && Platform.OS !== 'web') return null; // en web no se espera: con mala señal las letras tardan más que la app
  return <SafeAreaProvider><StatusBar style="light" /><Datos><Rutas /></Datos></SafeAreaProvider>;
}
