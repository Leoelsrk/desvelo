import { Tabs } from 'expo-router';
import { useDesvelo } from '@/lib/datos';
import { c, Icono, NombreIcono } from '@/ui';

const icono = (n: NombreIcono) => ({ focused }: { focused: boolean }) => <Icono n={n} s={25} color={focused ? c.coral : '#A39ABA'} />;

export default function Pestanas() {
  const { pedidos, matches, noche } = useDesvelo(), sinMatch = noche?.con_match === false; // el local puede usar Desvelo solo para entradas y barra
  const porAtender = pedidos.filter((p) => p.soy_quien_retira && (p.estado === 'listo' || p.estado === 'invitacion')).length;
  const porResponder = matches.filter((m) => !m.terminado && (!m.ultimo || !m.ultimo.mio)).length;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.coral, tabBarInactiveTintColor: '#A39ABA', tabBarStyle: { backgroundColor: c.negro, borderTopColor: c.linea, minHeight: 70, paddingTop: 6 }, tabBarLabelStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 12 }, tabBarBadgeStyle: { backgroundColor: c.coral, color: c.negro }, sceneStyle: { backgroundColor: c.fondo } }}>
    <Tabs.Screen name="index" options={{ title: 'Noche', tabBarIcon: icono('noche') }} />
    <Tabs.Screen name="explorar" options={{ title: 'Explorar', ...(sinMatch && { href: null }), tabBarIcon: icono('explorar') }} />
    <Tabs.Screen name="chats" options={{ title: 'Chats', ...(sinMatch && !matches.length && { href: null }), tabBarIcon: icono('chats'), tabBarBadge: porResponder || undefined }} />
    <Tabs.Screen name="barra" options={{ title: 'Barra', tabBarIcon: icono('barra'), tabBarBadge: porAtender || undefined }} />
    <Tabs.Screen name="pedidos" options={{ title: 'Mis pedidos', href: null }} />
    <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icono('perfil') }} />
  </Tabs>;
}
