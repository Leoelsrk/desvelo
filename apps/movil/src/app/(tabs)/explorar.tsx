import { hace, Tarjeta } from 'comun';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, ScrollView, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Fila, Foto, Pantalla, T, tinte } from '@/ui';

const UMBRAL = 110;

export function Persona({ p }: { p: Tarjeta }) {
  const [i, setI] = useState(0); const f = p.fotos[i];
  const detalle = [p.situacion, p.busco && `Busca ${p.busco.toLowerCase()}`, p.vengo && `Viene ${p.vengo.toLowerCase()}`].filter(Boolean).join(' · ');
  return <View style={{ backgroundColor: c.panel2, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: c.linea }}>
    <Pressable accessibilityLabel={p.fotos.length > 1 ? 'Ver la siguiente foto' : undefined} onPress={() => p.fotos.length && setI((i + 1) % p.fotos.length)} style={{ height: 340, backgroundColor: tinte(p.user_id), justifyContent: 'flex-end' }}>
      {f ? <Foto foto={f} alt={`Foto de ${p.nombre}`} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : <T style={{ position: 'absolute', top: 50, alignSelf: 'center', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 150, lineHeight: 170, opacity: 0.16 }}>{p.nombre[0]}</T>}
      {f?.tipo === 'espejo' && <View style={{ position: 'absolute', top: 14, left: 14, backgroundColor: c.lila, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 }}><T t="chico" fuerte color={c.negro}>Foto de esta noche</T></View>}
      {p.fotos.length > 1 && <View style={{ position: 'absolute', top: 14, right: 14, backgroundColor: c.fondo, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 }}><T t="chico" fuerte>{i + 1} de {p.fotos.length}</T></View>}
      <View style={{ padding: 16, backgroundColor: f ? 'rgba(14,11,22,.62)' : 'transparent' }}><T t="gigante">{p.nombre}, {p.edad}</T>{p.ingreso_en && <T t="chico" color={c.claro}>En el local hace {hace(p.ingreso_en)}</T>}</View></Pressable>
    <View style={{ padding: 16, gap: 10 }}>
      <Fila style={{ alignSelf: 'flex-start', backgroundColor: c.lilaFondo, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.disponibilidad.startsWith('No') ? '#9C94AE' : c.menta }} /><T t="chico" fuerte color={c.lila2}>{p.disponibilidad}</T></Fila>
      {!!detalle && <T t="chico" color={c.claro}>{detalle}</T>}
      {p.invitar.length > 0 && p.invitar[0] !== 'Hoy no, gracias' && <T t="chico" color={c.claro}><T t="chico" fuerte>Le puedes invitar a: </T>{p.invitar.join(', ').toLowerCase()}</T>}
      {p.frase && <T>{p.frase}</T>}{(p.trabajo || p.ciudad) && <T t="chico" color={c.suave}>{[p.trabajo, p.ciudad].filter(Boolean).join(' · ')}</T>}
      <Fila style={{ flexWrap: 'wrap', gap: 6 }}>{[...p.musica, ...p.intereses].map((x) => <View key={x} style={{ borderWidth: 1, borderColor: c.borde, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 }}><T t="chico" color={c.claro}>{x}</T></View>)}</Fila>
    </View></View>;
}

export default function Explorar() {
  const { noche: n, perfil, matches, recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [cola, setCola] = useState<Tarjeta[] | null>(null); const p = cola?.[0];
  const x = useRef(new Animated.Value(0)).current;
  const cargar = useCallback(async () => { if (n?.adentro) setCola(await rpc<Tarjeta[]>('explorar')); }, [n?.adentro]);
  // Al cambiar los filtros o la visibilidad, la lista se arma de nuevo.
  const filtros = `${perfil?.mostrar}${perfil?.rango}${perfil?.genero}${perfil?.invisible}`;
  useEffect(() => { cargar().catch(() => setCola([])); }, [cargar, filtros]);
  useEffect(() => { if (cola?.length !== 0) return; const i = setInterval(() => cargar().catch(() => {}), 15000); return () => clearInterval(i); }, [cola?.length, cargar]);

  const volver = () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
  const actuar = (like: boolean) => correr(async () => {
    if (!p) return;
    try {
      const r = like ? await rpc<{ match_id: string | null }>('dar_like', { p_user: p.user_id }) : void (await rpc('pasar', { p_user: p.user_id }));
      setCola((q) => q!.slice(1)); x.setValue(0);
      if (cola!.length <= 1) cargar().catch(() => {});
      if (like) { if (r?.match_id) { await recargar(); router.push(`/match/${r.match_id}`); } else recargar(); }
    } catch (e) { volver(); if (/ya no está disponible|Ya le diste/.test(String(e))) cargar().catch(() => {}); throw e; }
  });
  const accion = useRef(actuar); useEffect(() => { accion.current = actuar; });
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_e, g) => x.setValue(g.dx),
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) > UMBRAL) accion.current(g.dx > 0); else volver(); },
    onPanResponderTerminate: volver,
  })).current;

  return <Pantalla>
    {matches.length > 0 && <View style={{ gap: 8 }}><T fuerte>Tus matches</T><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{matches.map((m) => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`Abrir match con ${m.persona.nombre}`} onPress={() => router.push(m.ultimo ? `/chat/${m.id}` : `/match/${m.id}`)} style={{ alignItems: 'center', gap: 4, width: 68 }}>
      {m.persona.fotos[0] ? <Foto foto={m.persona.fotos[0]} alt="" style={{ width: 60, height: 60, borderRadius: 30 }} /> : <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: tinte(m.persona.user_id), alignItems: 'center', justifyContent: 'center' }}><T t="titulo">{m.persona.nombre[0]}</T></View>}<T t="chico">{m.persona.nombre}</T></Pressable>)}</ScrollView></View>}
    {!n?.adentro ? <Caja style={{ padding: 22 }}><T t="titulo">El modo noche se activa al entrar</T><T color={c.suave}>Solo ves y te ven las personas que pasaron por la puerta esta noche, con su edad ya verificada.</T><Boton onPress={() => router.navigate('/')}>Ir a mi entrada</Boton></Caja>
      : n.suspendido ? <Caja><T t="titulo">Tu perfil está suspendido en este local</T><T color={c.suave}>Puedes seguir usando la barra. Si crees que es un error, escribe a {n.contacto ?? 'administración'}.</T></Caja>
      : perfil?.invisible ? <Caja><T t="titulo">Estás invisible</T><T color={c.suave}>Nadie te ve en Explorar. Tus matches siguen pudiendo escribirte.</T><Boton disabled={ocupado} onPress={() => correr(async () => { await rpc('guardar_perfil', { p: { invisible: false } }); await recargar(); })}>Volver a mostrarme</Boton></Caja>
      : p ? <><Animated.View key={p.user_id} {...pan.panHandlers} style={{ ...(Platform.OS === 'web' && { touchAction: 'pan-y' }), transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-300, 300], outputRange: ['-8deg', '8deg'] }) }] }}><Persona p={p} /></Animated.View>
        <Fila style={{ gap: 14 }}><Boton tono="linea" style={{ flex: 1, borderRadius: 999, minHeight: 56 }} disabled={ocupado} onPress={() => actuar(false)}>Pasar</Boton><Boton tono="coral" style={{ flex: 1, borderRadius: 999, minHeight: 56 }} disabled={ocupado || n.likes < 1} onPress={() => actuar(true)}>Dar like</Boton></Fila>
        <T t="chico" color={c.suave} style={{ textAlign: 'center' }}>{n.likes > 0 ? `Te quedan ${n.likes} likes. También puedes deslizar la tarjeta.` : n.extra_ganados < n.reglas.tope ? `Te quedaste sin likes. Cada pedido retirado suma ${n.reglas.pedido}, también si es agua.` : 'Usaste todos los likes de esta noche. Puedes seguir conversando con tus matches.'}</T></>
      : cola && <Caja style={{ padding: 22 }}><T t="titulo">Ya viste a todos por ahora</T><T color={c.suave}>La lista se actualiza sola cuando entra más gente.</T><Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('reiniciar_pases'); await cargar(); })}>Volver a ver a quienes pasé</Boton></Caja>}
  </Pantalla>;
}
