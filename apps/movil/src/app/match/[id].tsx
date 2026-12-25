import { enComun, rompehielos } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Platform, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Campo, Chips, Corazon, Fila, Icono, Pantalla, Retrato, T } from '@/ui';
import { Terminar } from '@/ui/chat';

export default function MatchP() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { matches, noche, perfil, recargar } = useDesvelo(); const { ocupado, correr } = useAccion(); const [ig, setIg] = useState<string | null>(null);
  const m = matches.find((x) => x.id === id), junta = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(junta, { toValue: 1, friction: 6, tension: 50, useNativeDriver: Platform.OS !== 'web' }).start(); }, [junta]);
  if (!m || !perfil) return <Pantalla volver><T>Este match ya no está disponible.</T></Pantalla>;
  const p = m.persona, comun = enComun(perfil, p), aqui = !m.terminado && m.noche_vigente && noche?.noche_id === m.noche_id;
  const recibe = !p.disponibilidad.startsWith('No disponible') && !p.invitar.includes('Hoy no, gracias');
  const zonas = noche?.zonas ?? [], carta = { width: 148, height: 198, borderRadius: 24, borderWidth: 4, borderColor: c.fondo };
  const lado = (d: number) => ({ transform: [{ translateX: junta.interpolate({ inputRange: [0, 1], outputRange: [d * 130, 0] }) }, { rotate: `${d * 7}deg` }], marginHorizontal: -9 });
  return <Pantalla volver>
    <View style={{ alignItems: 'center', gap: 16, paddingTop: 4 }}>
      <View style={{ flexDirection: 'row', height: 218, alignItems: 'center' }}><Animated.View style={lado(-1)}><Retrato p={{ user_id: perfil.user_id, nombre: perfil.nombre, fotos: noche?.espejo ? [noche.espejo] : [] }} letra={70} style={carta} /></Animated.View><Animated.View style={lado(1)}><Retrato p={p} letra={70} style={carta} /></Animated.View>
        <Animated.View style={{ position: 'absolute', alignSelf: 'center', left: '50%', marginLeft: -32, width: 64, height: 64, borderRadius: 32, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center', transform: [{ scale: junta }] }}><Corazon s={38} /></Animated.View></View>
      <View style={{ alignItems: 'center' }}><T t="gigante">¡Es un match!</T><T color={c.claro}>Tú y {p.nombre} se dieron like</T></View></View>
    {comun.length > 0 && <Fila style={{ flexWrap: 'wrap', justifyContent: 'center' }}>{comun.slice(0, 5).map((x) => <View key={x} style={{ backgroundColor: c.lila, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13 }}><T t="chico" fuerte color={c.negro}>{x}</T></View>)}</Fila>}
    <Caja style={{ backgroundColor: c.lilaFondo }}><T fuerte color={c.lila}>Para romper el hielo</T><T style={{ fontSize: 17, lineHeight: 25 }}>{rompehielos(perfil, p)}</T></Caja>
    {aqui && recibe && <Boton tono="coral" disabled={ocupado} onPress={() => correr(async () => { await rpc('bailar', { p_match: m.id }); await recargar(); router.push(`/chat/${m.id}`); })}>¿Bailamos?</Boton>}
    <Boton tono={aqui && recibe ? 'linea' : 'coral'} icono="chats" onPress={() => router.push(`/chat/${m.id}`)}>{m.terminado ? 'Ver el chat' : 'Enviar mensaje'}</Boton>
    {aqui && <><Boton tono="linea" icono="barra" disabled={!recibe} onPress={() => router.navigate({ pathname: '/barra', params: { match: m.id } })}>{recibe ? 'Invitar algo de la barra' : 'No recibe invitaciones por ahora'}</Boton>
      <Caja><Fila><Icono n="lugar" color={c.lila} /><T t="sub">¿Dónde se encuentran?</T></Fila><Chips etiqueta="Zona de encuentro" ops={zonas.map((z) => z.nombre)} sel={m.mi_zona ? [m.mi_zona] : []} onSel={(o) => correr(async () => { await rpc('elegir_zona', { p_match: m.id, p_zona: o === m.mi_zona ? null : zonas.find((z) => z.nombre === o)!.id }); await recargar(); })} />
        <T t="chico" color={m.su_zona ? c.menta : c.suave}>{m.su_zona ? `${p.nombre} propone: ${m.su_zona}.` : `${p.nombre} verá la zona que elijas. Nunca compartimos tu ubicación exacta.`}</T></Caja></>}
    {!m.terminado && <Caja><T t="sub">Para seguir en contacto</T><T color={c.suave}>{`Este chat se borra después de la noche. Si quieres, comparte tu Instagram solo con ${p.nombre}.`}</T>
      {m.su_instagram && <Boton tono="linea" onPress={() => Linking.openURL(`https://www.instagram.com/${m.su_instagram}/`)}>{`${p.nombre} te compartió @${m.su_instagram}`}</Boton>}
      {ig !== null ? <><Campo etiqueta="Tu usuario de Instagram" value={ig} onChangeText={setIg} autoCapitalize="none" autoCorrect={false} maxLength={80} autoFocus /><Boton disabled={ocupado || !ig.trim()} onPress={() => correr(async () => { await rpc('guardar_instagram', { p_usuario: ig }); await rpc('compartir_instagram', { p_match: m.id, p_si: true }); setIg(null); await recargar(); })}>{`Compartir con ${p.nombre}`}</Boton><Boton tono="texto" onPress={() => setIg(null)}>Ahora no</Boton></>
        : m.mi_instagram ? <Boton tono="texto" disabled={ocupado} onPress={() => correr(async () => { await rpc('compartir_instagram', { p_match: m.id, p_si: false }); await recargar(); })}>{`${p.nombre} ve tu @${perfil.instagram}. Dejar de compartir`}</Boton>
          : <Boton tono="linea" disabled={ocupado} onPress={() => (perfil.instagram ? correr(async () => { await rpc('compartir_instagram', { p_match: m.id, p_si: true }); await recargar(); }) : setIg(''))}>{perfil.instagram ? `Compartir mi @${perfil.instagram}` : 'Compartir mi Instagram'}</Boton>}</Caja>}
    {!m.terminado && <Terminar m={m} />}
  </Pantalla>;
}
