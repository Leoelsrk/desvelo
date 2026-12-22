import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useDesvelo } from '@/lib/datos';
import { c } from '@/ui';

export default function Pestanas() {
  const { pedidos } = useDesvelo();
  const porAtender = pedidos.filter((p) => p.soy_quien_retira && (p.estado === 'listo' || p.estado === 'invitacion')).length;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.tinta, tabBarInactiveTintColor: '#9C94AE', tabBarStyle: { backgroundColor: c.negro, borderTopColor: c.linea, minHeight: 64 }, tabBarLabelStyle: { fontFamily: 'Inter_700Bold', fontSize: 12 }, sceneStyle: { backgroundColor: c.fondo },
    tabBarIcon: ({ focused }) => <View style={{ width: 24, height: 4, borderRadius: 2, backgroundColor: focused ? c.coral : 'transparent' }} /> }}>
    <Tabs.Screen name="index" options={{ title: 'Entrada' }} />
    <Tabs.Screen name="explorar" options={{ title: 'Explorar' }} />
    <Tabs.Screen name="barra" options={{ title: 'Barra' }} />
    <Tabs.Screen name="pedidos" options={{ title: 'Pedidos', tabBarBadge: porAtender || undefined, tabBarBadgeStyle: { backgroundColor: c.coral, color: c.negro } }} />
    <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
  </Tabs>;
}
