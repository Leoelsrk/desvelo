import { enComun, hace, Tarjeta } from 'comun';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { useUnaVez } from '@/lib/guia';
import { rpc } from '@/lib/sb';
import { ComoAparecer } from '@/ui/privado';
import { adelantar, Boton, BotonIcono, c, Corazon, Fila, Foto, Hueco, Icono, Pantalla, Retrato, Sombra, T, vibrar } from '@/ui';

const UMBRAL = 110, LLENO = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const, NATIVO = Platform.OS !== 'web';
const Chapa = ({ t, comun }: { t: string; comun?: boolean }) => <View style={{ backgroundColor: comun ? c.lila : 'rgba(255,255,255,.16)', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 }}><T t="chico" fuerte color={comun ? c.negro : c.tinta}>{t}</T></View>;

/** Tarjeta a pantalla completa. La foto manda; el resto del perfil se abre encima sin perder a la persona de vista. */
function Persona({ p, abierto, abrir }: { p: Tarjeta; abierto: boolean; abrir: (v: boolean) => void }) {
  const { perfil, noche } = useDesvelo(); const [i, setI] = useState(0), f = p.fotos[i], n = p.fotos.length;
  const comun = perfil ? enComun(perfil, p) : [], resto = [...p.musica, ...p.intereses].filter((x) => !comun.includes(x));
  const invita = p.invitar.length > 0 && p.invitar[0] !== 'Hoy no, gracias';
  const datos = [['Busca', p.busco], ['Viene', p.vengo], ['Le puedes invitar a', invita ? p.invitar.join(', ') : null], ['Situación', p.situacion], ['Trabaja o estudia', p.trabajo], ['Vive en', p.ciudad]].filter((x) => x[1]) as [string, string][];
  return <View style={{ flex: 1, borderRadius: 28, overflow: 'hidden', backgroundColor: c.panel2 }}>
    {f ? <Foto foto={f} alt={`Foto de ${p.nombre}`} style={LLENO} /> : <Retrato p={{ ...p, fotos: [] }} letra={150} style={{ ...LLENO, paddingBottom: '62%' }} />}
    {n > 1 && !abierto && <Fila style={{ ...LLENO, bottom: '38%', gap: 0 }}>{[-1, 1].map((d) => <Pressable key={d} accessibilityRole="button" accessibilityLabel={d < 0 ? 'Foto anterior' : 'Foto siguiente'} onPress={() => setI((i + d + n) % n)} style={{ flex: 1, height: '100%' }} />)}</Fila>}
    <Sombra arriba alto={90} fuerza={0.55} /><Sombra alto="50%" fuerza={0.88} />
    <View pointerEvents="none" style={{ padding: 14, gap: 12 }}>{n > 1 && <Fila style={{ gap: 5 }}>{p.fotos.map((_, x) => <View key={x} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: x === i ? '#fff' : 'rgba(255,255,255,.35)' }} />)}</Fila>}
      {f?.tipo === 'espejo' && <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(12,9,20,.62)', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 }}><Icono n="camara" s={16} /><T t="chico" fuerte>Foto de esta noche</T></View>}</View>
    <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end', padding: 18, gap: 10 }}>
      <Fila style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T t="gigante">{p.nombre}, {p.edad}</T>
        <Fila><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.disponibilidad.startsWith('No') ? '#A39ABA' : c.menta }} /><T fuerte color={c.claro} style={{ flexShrink: 1 }}>{p.disponibilidad}{p.ingreso_en ? `, llegó hace ${hace(p.ingreso_en).replace('recién', 'un momento')}` : ''}</T></Fila></View>
        {!abierto && <BotonIcono n="info" etiqueta={`Ver el perfil de ${p.nombre}`} style={{ backgroundColor: 'rgba(255,255,255,.18)' }} onPress={() => abrir(true)} />}</Fila>
      {n === 0 && noche?.discreta && <T fuerte color={c.lila2}>Sus fotos aparecen si hay match</T>}{!!p.frase && <T color={c.claro}>{p.frase}</T>}
      <Fila style={{ flexWrap: 'wrap', gap: 6 }}>{[...comun.slice(0, 3).map((x) => <Chapa key={x} t={x} comun />), ...resto.slice(0, Math.max(0, 3 - comun.length)).map((x) => <Chapa key={x} t={x} />)]}</Fila>
    </View>
    {abierto && <View style={{ ...LLENO, top: '26%', backgroundColor: c.panel, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}><Fila style={{ justifyContent: 'space-between', padding: 18, paddingBottom: 6 }}><T t="titulo">Sobre {p.nombre}</T><BotonIcono n="cerrar" etiqueta="Cerrar perfil" onPress={() => abrir(false)} /></Fila>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 4, gap: 16 }}>
        {comun.length > 0 && <View style={{ gap: 8 }}><T fuerte color={c.lila}>Tienen en común</T><Fila style={{ flexWrap: 'wrap', gap: 6 }}>{comun.map((x) => <Chapa key={x} t={x} comun />)}</Fila></View>}
        {datos.map(([t, v]) => <View key={t}><T t="chico" color={c.suave}>{t}</T><T fuerte>{v}</T></View>)}
        {resto.length > 0 && <View style={{ gap: 8 }}><T t="chico" color={c.suave}>También le gusta</T><Fila style={{ flexWrap: 'wrap', gap: 6 }}>{resto.map((x) => <Chapa key={x} t={x} />)}</Fila></View>}
        <Boton tono="texto" onPress={() => router.push({ pathname: '/ayuda', params: { user: p.user_id, nombre: p.nombre } })}>Bloquear o denunciar</Boton></ScrollView></View>}
  </View>;
}

/** Centrado si cabe; si el teléfono es chico, se desplaza. `pie` queda siempre a la vista. */
const Mensaje = ({ t, d, children, pie }: { t: string; d: string; children?: React.ReactNode; pie?: React.ReactNode }) => <View style={{ flex: 1, minHeight: 0 }}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, paddingVertical: 20, gap: 14 }}><T t="gigante">{t}</T><T color={c.suave} style={{ fontSize: 17, lineHeight: 25 }}>{d}</T>{children}</ScrollView>{pie && <View style={{ paddingHorizontal: 28, paddingVertical: 12 }}>{pie}</View>}</View>;

export default function Explorar() {
  const { noche: n, perfil, recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [cola, setCola] = useState<Tarjeta[] | null>(null); const p = cola?.[0], sigue = cola?.[1];
  const [abierto, setAbierto] = useState(false), x = useRef(new Animated.Value(0)).current;
  const activo = !!n?.adentro && n.match_activo, cargar = useCallback(async () => { if (activo) setCola(await rpc<Tarjeta[]>('explorar')); }, [activo]);
  // Al cambiar los filtros o la visibilidad, la lista se arma de nuevo.
  const filtros = `${perfil?.mostrar}${perfil?.rango}${perfil?.genero}${perfil?.invisible}${n?.muestra}`;
  useEffect(() => { cargar().catch(() => setCola([])); }, [cargar, filtros]);
  useEffect(() => { if (cola?.length !== 0) return; const i = setInterval(() => cargar().catch(() => {}), 15000); return () => clearInterval(i); }, [cola?.length, cargar]);
  useEffect(() => { if (cola) adelantar(cola.slice(0, 3).flatMap((q, k) => (k ? q.fotos.slice(0, 1) : q.fotos))); }, [cola]);

  const volver = () => Animated.spring(x, { toValue: 0, friction: 6, useNativeDriver: NATIVO }).start();
  const actuar = (like: boolean) => correr(async () => {
    if (!p) return;
    if (like) vibrar();
    const salida = new Promise<void>((si) => Animated.timing(x, { toValue: like ? 560 : -560, duration: 210, easing: Easing.out(Easing.quad), useNativeDriver: NATIVO }).start(() => si())); // la tarjeta sale mientras responde el servidor
    try {
      const [r] = await Promise.all([like ? rpc<{ match_id: string | null }>('dar_like', { p_user: p.user_id }) : rpc('pasar', { p_user: p.user_id }).then(() => null), salida]);
      setCola((q) => q!.slice(1)); setAbierto(false); x.setValue(0);
      if (cola!.length <= 1) cargar().catch(() => {});
      if (like) { if (r?.match_id) { await recargar(); router.push(`/match/${r.match_id}`); } else recargar(); }
    } catch (e) { await salida; volver(); if (/ya no está disponible|Ya le diste/.test(String(e))) cargar().catch(() => {}); throw e; }
  });
  const accion = useRef(actuar); useEffect(() => { accion.current = actuar; });
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_e, g) => x.setValue(g.dx),
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) > UMBRAL || (Math.abs(g.dx) > 64 && Math.abs(g.vx) > 0.9 && g.vx * g.dx > 0)) /* un roce rápido no gasta un like */ accion.current(g.dx > 0); else volver(); },
    onPanResponderTerminate: volver,
  })).current;
  const sello = (like: boolean) => <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 96, [like ? 'left' : 'right']: 24, opacity: x.interpolate({ inputRange: like ? [20, 110] : [-110, -20], outputRange: like ? [0, 1] : [1, 0], extrapolate: 'clamp' }), transform: [{ rotate: like ? '-10deg' : '10deg' }], backgroundColor: like ? c.coral : c.tinta, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 18 }}><T t="gigante" color={c.negro}>{like ? 'Me gusta' : 'Paso'}</T></Animated.View>;

  const [explica, entendi] = useUnaVez('likes');

  return <Pantalla titulo="Explorar" fija>
    {!n?.adentro ? <Mensaje t="El modo noche se activa al entrar" d="Solo ves y te ven las personas que pasaron por la puerta esta noche, con su edad ya verificada."><Boton onPress={() => router.navigate('/')}>Ir a mi entrada</Boton></Mensaje>
      : !n.con_match ? <Mensaje t="Esta noche no hay match" d="Este local usa Desvelo para las entradas y la barra."><Boton onPress={() => router.navigate('/')}>Volver a mi noche</Boton></Mensaje>
      : n.suspendido ? <Mensaje t="Tu perfil está suspendido en este local" d={`Puedes seguir usando la barra. Si crees que es un error, escribe a ${n.contacto ?? 'administración'}.`} />
      : perfil?.invisible ? <Mensaje t="Estás invisible" d="Nadie te ve en Explorar. Tus matches siguen pudiendo escribirte."><Boton disabled={ocupado} onPress={() => correr(async () => { await rpc('guardar_perfil', { p: { invisible: false } }); await recargar(); })}>Volver a mostrarme</Boton></Mensaje>
      : !n.match_activo && n.discreta ? <Mensaje t="Esta noche es discreta" d="Aquí solo aparece quien lo elige. ¿Cómo quieres aparecer tú?"><ComoAparecer n={n} /></Mensaje>
      : !n.match_activo ? <Mensaje t="Activa el match con tu foto" d="Aquí todos aparecen con su foto de esta noche, tomada en el espejo mágico de la entrada. Tómate la tuya y empieza."><Boton tono="coral" icono="camara" onPress={() => router.push('/espejo')}>Usar el espejo mágico</Boton></Mensaje>
      : explica && p ? <Mensaje t={`Tienes ${n.likes} likes para esta noche`} d="Úsalos en quien de verdad te gustaría conocer." pie={<Boton tono="coral" onPress={entendi}>Entendido, ver quién está</Boton>}>
          {[['Dar like gasta 1', 'Toca el corazón o desliza a la derecha.'], ['Pasar no gasta nada', 'Toca la cruz o desliza a la izquierda. Nadie se entera.'], ['Si el like es de los dos, es match', 'Recién ahí se abre un chat. Si no es mutuo, la otra persona no lo sabe.'], ['Puedes sumar más', `Cada pedido que retiras en la barra suma ${n.reglas.pedido}, también si es agua.`]].map(([t, d]) => <View key={t}><T t="sub">{t}</T><T color={c.suave}>{d}</T></View>)}</Mensaje>
      : p ? <><View style={{ flex: 1, minHeight: 0, marginHorizontal: 12, marginTop: 6 }}>
          {sigue && <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={{ ...LLENO, borderRadius: 28, overflow: 'hidden', transform: [{ scale: x.interpolate({ inputRange: [-220, 0, 220], outputRange: [1, 0.94, 1], extrapolate: 'clamp' }) }] }}><Retrato p={sigue} letra={170} style={LLENO} /><Sombra alto="58%" /></Animated.View>}
          <Animated.View key={p.user_id} {...pan.panHandlers} style={{ flex: 1, ...(Platform.OS === 'web' && { touchAction: 'pan-y' }), transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-400, 400], outputRange: ['-9deg', '9deg'] }) }] }}><Persona p={p} abierto={abierto} abrir={setAbierto} />{sello(true)}{sello(false)}</Animated.View></View>
        <Fila style={{ gap: 22, justifyContent: 'center', paddingTop: 14, paddingBottom: 6 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Pasar" disabled={ocupado} onPress={() => actuar(false)} style={({ pressed }) => ({ width: 64, height: 64, borderRadius: 32, backgroundColor: c.panel2, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.9 : 1 }] })}><Icono n="cerrar" s={28} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Dar like" accessibilityState={{ disabled: n.likes < 1 }} disabled={ocupado || n.likes < 1} onPress={() => actuar(true)} style={({ pressed }) => ({ width: 76, height: 76, borderRadius: 38, backgroundColor: c.coral, opacity: n.likes < 1 ? 0.35 : 1, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.9 : 1 }] })}><Corazon s={36} color={c.negro} /></Pressable></Fila>
        <T t="chico" color={c.suave} style={{ textAlign: 'center', paddingHorizontal: 20, paddingBottom: 12, minHeight: 31 }}>{n.likes > 0 ? (n.likes < 4 ? `Te quedan ${n.likes}. Cada pedido retirado suma ${n.reglas.pedido}.` : `Te quedan ${n.likes} likes. Dar like gasta 1, pasar no gasta.`) : n.extra_ganados < n.reglas.tope ? `Te quedaste sin likes. Cada pedido retirado suma ${n.reglas.pedido}, también si es agua.` : 'Usaste todos los likes de esta noche. Sigue conversando en Chats.'}</T></>
      : cola ? <Mensaje t="No hay nadie nuevo por ahora" d="La lista se actualiza sola cuando entra más gente."><Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('reiniciar_pases'); await cargar(); })}>Volver a ver a quienes pasé</Boton></Mensaje>
      : <Hueco style={{ flex: 1, margin: 12, marginBottom: 130, borderRadius: 28 }} />}
  </Pantalla>;
}
