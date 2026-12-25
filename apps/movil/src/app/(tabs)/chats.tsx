import { hora } from 'comun';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useDesvelo } from '@/lib/datos';
import { Boton, c, Fila, Pantalla, Retrato, T } from '@/ui';

export default function Chats() {
  const { matches, noche } = useDesvelo(), nuevos = matches.filter((m) => !m.ultimo), activos = matches.filter((m) => m.ultimo).sort((a, b) => b.ultimo!.creado.localeCompare(a.ultimo!.creado));
  return <Pantalla titulo="Chats">
    {!matches.length && <View style={{ paddingTop: 60, gap: 14 }}><T t="gigante">Aquí aparecen tus matches</T><T color={c.suave} style={{ fontSize: 17, lineHeight: 25 }}>Cuando dos personas se dan like, se abre un chat hasta el mediodía siguiente.</T><Boton onPress={() => router.navigate(noche?.adentro ? '/explorar' : '/')}>{noche?.adentro ? 'Explorar' : 'Ir a mi entrada'}</Boton></View>}
    {nuevos.length > 0 && <View style={{ gap: 12 }}><T t="sub">Matches nuevos</T><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}>{nuevos.map((m) => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`Abrir match con ${m.persona.nombre}`} onPress={() => router.push(`/match/${m.id}`)} style={{ width: 104, gap: 8 }}><Retrato p={m.persona} letra={48} style={{ width: 104, height: 138, borderRadius: 20, borderWidth: 3, borderColor: c.coral }} /><T fuerte style={{ textAlign: 'center' }}>{m.persona.nombre}</T></Pressable>)}</ScrollView></View>}
    {activos.length > 0 && <View style={{ gap: 4 }}><T t="sub">Conversaciones</T>{activos.map((m) => { const toca = !m.ultimo!.mio && !m.terminado; return <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`Abrir match con ${m.persona.nombre}`} onPress={() => router.push(`/chat/${m.id}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}>
      <Retrato p={m.persona} style={{ width: 62, height: 62, borderRadius: 31 }} /><View style={{ flex: 1, minWidth: 0, gap: 2 }}><Fila style={{ justifyContent: 'space-between' }}><T t="sub">{m.persona.nombre}</T><T t="chico" color={toca ? c.coral : c.suave}>{hora(m.ultimo!.creado)}</T></Fila>
        <Fila><T unaLinea fuerte={toca} color={toca ? c.tinta : c.suave} style={{ flex: 1 }}>{m.ultimo!.mio ? 'Tú: ' : ''}{m.ultimo!.texto}</T>{toca && <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c.coral }} />}</Fila></View></Pressable>; })}</View>}
  </Pantalla>;
}
