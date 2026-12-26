import type { Foto as FotoT } from 'comun';
import { router, usePathname } from 'expo-router';
import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, Vibration, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Afiche, Sombra } from './dibujos';
import Svg, { Path } from 'react-native-svg';
import { useDesvelo } from '@/lib/datos';
import { sb, urlPublica } from '@/lib/sb';

export const c = { fondo: '#0C0914', panel: '#171225', panel2: '#201936', linea: '#2A2240', borde: '#43385F', tinta: '#F6F3FC', suave: '#B7AFCB', claro: '#E4DEF0', lila: '#C4B5FD', lila2: '#DDD6FE', lilaFondo: '#2C2050', coral: '#FF7A7A', menta: '#7CE0B5', negro: '#120C1E', alerta: '#FFB4A8' };

type Tam = 'gigante' | 'titulo' | 'sub' | 'cuerpo' | 'chico';
const TAM: Record<Tam, TextStyle> = {
  gigante: { fontFamily: 'BricolageGrotesque_800ExtraBold', fontSize: 36, lineHeight: 38, letterSpacing: -0.6 }, titulo: { fontFamily: 'BricolageGrotesque_800ExtraBold', fontSize: 27, lineHeight: 31, letterSpacing: -0.3 },
  sub: { fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 23 }, cuerpo: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }, chico: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
};
export function T({ t = 'cuerpo', color = c.tinta, fuerte, unaLinea, style, children }: { unaLinea?: boolean; t?: Tam; color?: string; fuerte?: boolean; style?: StyleProp<TextStyle>; children: ReactNode }) {
  return <Text numberOfLines={unaLinea ? 1 : undefined} accessibilityRole={t === 'titulo' || t === 'gigante' ? 'header' : undefined} style={[TAM[t], { color }, fuerte && { fontFamily: 'Inter_700Bold' }, style]}>{children}</Text>;
}

const TONO = { lila: [c.lila, c.negro], coral: [c.coral, '#1F0A12'], linea: [c.panel2, c.tinta], ayuda: [c.alerta, '#2A0E0A'], texto: ['transparent', c.lila2] } as const;
export function Boton({ children, onPress, tono = 'lila', disabled, style, etiqueta, icono }: { children: ReactNode; onPress: () => void; tono?: keyof typeof TONO; disabled?: boolean; style?: StyleProp<ViewStyle>; etiqueta?: string; icono?: NombreIcono }) {
  const [bg, fg] = TONO[tono];
  return <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [e.boton, { backgroundColor: bg, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>{icono && <Icono n={icono} s={20} color={fg} />}<Text style={{ color: fg, fontFamily: 'Inter_700Bold', fontSize: 16, textAlign: 'center', flexShrink: 1 }}>{children}</Text></Pressable>;
}

const TRAZOS = {
  movil: 'M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM11 18.5h2', tarjeta: 'M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V7A1.5 1.5 0 0 1 4 5.5zM2.5 10h19M6 15h4', caja: 'M4 9h16v11H4zM7 9V4h10v5M8 13h8M12 16.5h.01',
  noche: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5zM17 2.5v4M15 4.5h4', explorar: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2.1.8 3.5 2.7 3.5 5.4',
  chats: 'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 10h8M8 13h5', barra: 'M4 4h16l-8 9-8-9zM12 13v7M8 20h8M7 7.5h10', perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-7 8-7s8 3 8 7',
  singrabar: 'M4 4l16 16M9 6h5a2 2 0 0 1 2 2v3l5-3v8M16 16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 1.5-1.9',
  volver: 'M15 5l-7 7 7 7', cerrar: 'M6 6l12 12M18 6L6 18', enviar: 'M12 20V5M5.5 11.5L12 5l6.5 6.5', escudo: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3zM12 8v5M12 16h.01', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5h.01',
  espejo: 'M12 14a5.5 6 0 1 0 0-12 5.5 6 0 0 0 0 12zM12 14v7M8 21h8M10 6.5l2.5-2M10 10l4-3.5', instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 7h.01', compartir: 'M12 15V3.5M7.5 8L12 3.5 16.5 8M5 13v6a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6',
  abajo: 'M6 9l6 6 6-6', camara: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', listo: 'M5 12.5l4.5 4.5L19 7.5',
  mesa: 'M3 9h18M5 9c0-2 3-3.5 7-3.5S19 7 19 9M12 9v10M8 19h8', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2', lugar: 'M12 21c4.5-4.6 7-8 7-11a7 7 0 1 0-14 0c0 3 2.5 6.4 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', bolsa: 'M6 8h12l1 12H5L6 8zM9 8a3 3 0 0 1 6 0',
};
/** Aviso del local: en la pista no se graba. */
export const SinGrabar = ({ children }: { children: ReactNode }) => <Fila style={{ alignItems: 'flex-start', gap: 12 }}><Icono n="singrabar" color={c.menta} /><View style={{ flex: 1, gap: 2 }}><T fuerte>Pista sin grabar</T><T color={c.suave}>{children}</T></View></Fila>;
export type NombreIcono = keyof typeof TRAZOS;
export const Icono = ({ n, s = 24, color = c.tinta }: { n: NombreIcono; s?: number; color?: string }) => <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={TRAZOS[n]} /></Svg>;

/** Toque breve al confirmar algo. En iPhone la vibración simple es demasiado larga, así que no se usa. */
export const vibrar = () => { if (Platform.OS !== 'ios') try { Vibration.vibrate(12); } catch { /* el aparato no vibra */ } };

export function Chips({ ops, sel, onSel, etiqueta }: { ops: string[]; sel: string[]; onSel: (o: string) => void; etiqueta: string }) {
  return <View style={e.chips} accessibilityLabel={etiqueta}>{ops.map((o) => { const on = sel.includes(o); return <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => onSel(o)} hitSlop={4}
    style={[e.chip, on && { backgroundColor: c.lila, borderColor: c.lila }]}><Text style={{ color: on ? c.negro : c.claro, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{o}</Text></Pressable>; })}</View>;
}

export const Caja = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[e.caja, style]}>{children}</View>;
export const Fila = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>;

export function Campo({ etiqueta, style, ...p }: TextInputProps & { etiqueta: string; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap: 4 }, style]}><T t="chico" color={c.suave}>{etiqueta}</T><TextInput accessibilityLabel={etiqueta} placeholderTextColor="#8F86A6" {...p} style={e.campo} /></View>;
}

export const Corazon = ({ s = 16, color = c.coral }: { s?: number; color?: string }) => <Svg width={s} height={s} viewBox="0 0 24 24"><Path fill={color} d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.3 4.5 7 4.5c2 0 3.6 1.1 5 2.8 1.4-1.7 3-2.8 5-2.8 3.7 0 6 3.8 4.5 7.3C19.5 16.4 12 21 12 21z" /></Svg>;
export const Luna = ({ s = 26 }: { s?: number }) => <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c.lila} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /><Path d="M17 2.5v4M15 4.5h4" /></Svg>;

export const BotonIcono = ({ n, etiqueta, onPress, style, color }: { n: NombreIcono; etiqueta: string; onPress: () => void; style?: StyleProp<ViewStyle>; color?: string }) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} hitSlop={4} style={({ pressed }) => [e.icono, { opacity: pressed ? 0.6 : 1 }, style]}><Icono n={n} s={22} color={color} /></Pressable>;

export function Cabecera({ volver, titulo }: { volver?: boolean; titulo?: ReactNode }) {
  const { noche, perfil } = useDesvelo();
  return <View style={e.cab}>
    <Fila style={{ flex: 1, minWidth: 0 }}>{volver && <BotonIcono n="volver" etiqueta="Volver" style={{ marginLeft: -8, backgroundColor: 'transparent' }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      {typeof titulo === 'string' ? <T t="titulo" style={[{ flexShrink: 1 }, volver && { fontSize: 21, lineHeight: 25 }]}>{titulo}</T> : titulo ?? (!volver && <Fila style={{ gap: 6 }}><Luna s={24} /><T t="titulo" style={{ fontSize: 24 }}>Desvelo</T></Fila>)}</Fila>
    <Fila>{noche?.adentro && <View style={e.likes} accessible accessibilityLabel={`${noche.likes} likes disponibles`}><Corazon /><Text style={{ color: c.tinta, fontFamily: 'Inter_700Bold', fontSize: 15 }}>{noche.likes}</Text></View>}
      {noche?.adentro && (!titulo || typeof titulo === 'string') ? <Pressable accessibilityRole="button" accessibilityLabel="Ayuda y seguridad" onPress={() => router.push('/ayuda')} hitSlop={4} style={({ pressed }) => [e.likes, { opacity: pressed ? 0.6 : 1 }]}><Icono n="escudo" s={20} color={c.alerta} /><T fuerte color={c.alerta}>Ayuda</T></Pressable>
        : perfil ? <BotonIcono n="escudo" etiqueta="Ayuda y seguridad" onPress={() => router.push('/ayuda')} /> : null}</Fila></View>;
}

/** Pantalla con cabecera. Los avisos flotan arriba, sin mover el contenido. Con `fija`, el contenido ocupa el alto exacto y no se desplaza. */
export function Pantalla({ children, volver, titulo, pie, sinCabecera, fija, alFinal, subirCon }: { subirCon?: string; children: ReactNode; volver?: boolean; titulo?: ReactNode; pie?: ReactNode; sinCabecera?: boolean; fija?: boolean; alFinal?: boolean }) {
  const { aviso, avisar, error, ayuda } = useDesvelo(); const lista = useRef<ComponentRef<typeof ScrollView>>(null), antes = useRef(subirCon);
  useEffect(() => { if (antes.current !== subirCon) { antes.current = subirCon; lista.current?.scrollTo({ y: 0, animated: false }); } }, [subirCon]); // algo importante cambió arriba: que se vea
  const ruta = usePathname(), a = ayuda?.ayuda, pide = !!a && a.estado !== 'atendida' && titulo !== 'Ayuda' && !sinCabecera;
  // No se repite lo que ya está en la pantalla, y mientras alguien pide ayuda nada más se pone encima.
  const nuevo = aviso && !(aviso.ir && (aviso.ir === ruta || (aviso.ir === '/ayuda' && pide) || ruta === '/ayuda')) ? aviso : null, mal = !nuevo || nuevo.mal;
  return <SafeAreaView edges={volver || sinCabecera ? ['top', 'bottom'] : ['top']} style={{ flex: 1, backgroundColor: c.fondo }}><View style={e.ancho}>
    {!sinCabecera && <Cabecera volver={volver} titulo={titulo} />}
    {pide && <Pressable accessibilityRole="button" onPress={() => router.push('/ayuda')} style={e.pide}><Icono n="escudo" s={22} color="#2A0E0A" /><T fuerte color="#2A0E0A" style={{ flex: 1 }}>{a!.estado === 'llego' ? 'Seguridad está contigo' : a!.estado === 'en_camino' ? `Va ${a!.va ?? 'seguridad'} hacia ti` : a!.visto ? 'Seguridad vio tu aviso' : 'Aviso enviado a seguridad'}</T><T fuerte color="#2A0E0A">Ver</T></Pressable>}
    {fija ? <View style={{ flex: 1, minHeight: 0 }}>{children}</View> : <ScrollView ref={lista} onContentSizeChange={alFinal ? () => lista.current?.scrollToEnd({ animated: false }) : undefined} style={{ flex: 1 }} contentContainerStyle={e.cont} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>}{pie}
    {(nuevo || error) ? <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite" onPress={() => { const ir = nuevo?.ir; avisar(null); if (ir === '/explorar') router.dismissTo(ir); else if (ir) router.push(ir as never); }} style={[e.aviso, !mal && !fija && !pie ? { bottom: 12 } /* una buena noticia no tapa lo que se está leyendo */ : { top: sinCabecera ? 8 : 72 } /* bajo la cabecera: nunca tapa el botón Ayuda. Solo uno de los dos: con ambos se estira a toda la pantalla */, mal && { backgroundColor: '#5B1F2A' }]}><Icono n={mal ? 'info' : 'listo'} s={20} color={mal ? '#FFD9D2' : '#B8F2D6'} /><T fuerte t="chico" style={{ flex: 1 }} color={mal ? '#FFD9D2' : '#D6FBE8'}>{nuevo?.texto ?? error}</T>{nuevo?.ir && <T t="chico" fuerte color={c.tinta}>Ver</T>}{nuevo && (nuevo.ir || mal) && <Pressable accessibilityRole="button" accessibilityLabel="Cerrar aviso" hitSlop={12} onPress={(x) => { x.stopPropagation(); avisar(null); }}><Icono n="cerrar" s={20} color={mal ? '#FFD9D2' : '#B8F2D6'} /></Pressable>}</Pressable> : null}
  </View></SafeAreaView>;
}

/** Bloque gris que late mientras llegan los datos: la pantalla no salta al cargar. */
export function Hueco({ style }: { style: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: Platform.OS !== 'web' })])); a.start(); return () => a.stop(); }, [o]);
  return <Animated.View style={[{ backgroundColor: c.panel, borderRadius: 20 }, style as object, { opacity: o }]} />;
}
export const Cargando = () => <ActivityIndicator color={c.lila} size="large" />;

const cache = new Map<string, { url: string; vence: number }>(), pidiendo = new Map<string, Promise<string | null>>();
const viva = (ruta: string) => { const x = cache.get(ruta); return x && x.vence > Date.now() ? x.url : null; };
/** Pide la dirección de una foto una sola vez, aunque la necesiten varias partes de la pantalla. */
const direccion = (ruta: string) => { const u = viva(ruta); if (u) return Promise.resolve(u); let p = pidiendo.get(ruta); if (!p) { p = (async () => { try { const { data } = await sb.storage.from('fotos').createSignedUrl(ruta, 300); if (data) cache.set(ruta, { url: data.signedUrl, vence: Date.now() + 240000 }); return data?.signedUrl ?? null; } finally { pidiendo.delete(ruta); } })(); pidiendo.set(ruta, p); } return p; };
/** Deja lista la foto de quien sigue: al deslizar, la próxima tarjeta aparece completa. */
export const adelantar = (fotos: Pick<FotoT, 'ruta'>[]) => fotos.forEach((f) => { if (!viva(f.ruta)) direccion(f.ruta).then((u) => { if (u) return Image.prefetch(u); }).catch(() => {}); });
export function Foto({ foto, style, alt }: { foto: Pick<FotoT, 'ruta'>; style: StyleProp<ViewStyle>; alt: string }) {
  const [u, setU] = useState<string | null>(() => viva(foto.ruta));
  useEffect(() => { let v = true; const x = viva(foto.ruta); setU(x); if (!x) direccion(foto.ruta).then((n) => { if (v) setU(n); }).catch(() => {}); return () => { v = false; }; }, [foto.ruta]);
  return <View style={[{ backgroundColor: c.lilaFondo, overflow: 'hidden' }, style]}>{u && <Image source={{ uri: u }} accessibilityLabel={alt} style={StyleSheet.absoluteFill} resizeMode="cover" />}</View>;
}
/** Foto de una persona, o su inicial si no tiene. */
export function Retrato({ p, style, letra = 27 }: { p: { user_id: string; nombre: string; fotos?: Pick<FotoT, 'ruta'>[] }; style: StyleProp<ViewStyle>; letra?: number }) {
  return p.fotos?.[0] ? <Foto foto={p.fotos[0]} alt={`Foto de ${p.nombre}`} style={style} /> : <View style={[{ backgroundColor: tinte(p.user_id), alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}><Text style={{ color: c.tinta, opacity: 0.8, fontFamily: 'BricolageGrotesque_800ExtraBold', fontSize: letra }}>{p.nombre[0]}</Text></View>;
}
/** Dos vistas de lo mismo, por ejemplo Carta y Mis pedidos. */
export const Cambio = ({ ops, sel, onSel }: { ops: { k: string; t: string; n?: number }[]; sel: string; onSel: (k: string) => void }) => <View style={e.cambio}>{ops.map((o) => <Pressable key={o.k} accessibilityRole="button" aria-pressed={o.k === sel} onPress={() => onSel(o.k)} style={[e.cambioB, o.k === sel && { backgroundColor: c.lila }]}><Text style={{ color: o.k === sel ? c.negro : c.claro, fontFamily: 'Inter_700Bold', fontSize: 14 }}>{o.t}</Text>{!!o.n && <View style={e.cuenta}><Text style={{ color: c.negro, fontFamily: 'Inter_700Bold', fontSize: 12 }}>{o.n}</Text></View>}</Pressable>)}</View>;
export { Sombra };
/** Imagen que subió el local, o el dibujo de respaldo si no hay o no carga. */
export function Publica({ ruta, alt, style, children }: { ruta?: string | null; alt: string; style: StyleProp<ViewStyle>; children: ReactNode }) {
  const [mal, setMal] = useState(''); if (!ruta || mal === ruta) return <>{children}</>;
  return <View style={[{ backgroundColor: c.lilaFondo, overflow: 'hidden' }, style]}><Image source={{ uri: urlPublica(ruta) }} accessibilityLabel={alt} onError={() => setMal(ruta)} style={StyleSheet.absoluteFill} resizeMode="cover" /></View>;
}
export const Portada = ({ clave, ruta, style }: { clave: string; ruta?: string | null; style: StyleProp<ViewStyle> }) => <Publica ruta={ruta} alt={`Afiche de ${clave}`} style={style}><Afiche clave={clave} style={style} /></Publica>;

const TINTES = ['#4A2D6B', '#24395C', '#5A2A40', '#21463F', '#3B2A5A'];
export const tinte = (id: string) => TINTES[[...id].reduce((s, x) => s + x.charCodeAt(0), 0) % TINTES.length];

const e = StyleSheet.create({
  ancho: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  cab: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 18, paddingTop: 6 },
  icono: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.panel2, alignItems: 'center', justifyContent: 'center' },
  likes: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: c.panel2, borderRadius: 22, paddingHorizontal: 14 },
  cont: { padding: 18, paddingTop: 10, gap: 18, paddingBottom: 36 },
  aviso: { position: 'absolute', left: 12, right: 12, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#155440', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 18, boxShadow: '0 10px 30px rgba(0,0,0,.45)' },
  pide: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.alerta, marginHorizontal: 12, marginTop: 6, paddingHorizontal: 16, borderRadius: 18 },
  boton: { minHeight: 54, borderRadius: 27, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 42, borderRadius: 21, borderWidth: 1.5, borderColor: c.borde, paddingHorizontal: 15, justifyContent: 'center' },
  caja: { backgroundColor: c.panel, borderRadius: 22, padding: 18, gap: 10 },
  campo: { minHeight: 54, borderRadius: 16, borderWidth: 1.5, borderColor: c.borde, backgroundColor: c.panel, color: c.tinta, paddingHorizontal: 16, fontSize: 17 /* con menos de 16, Safari acerca la página al escribir */, fontFamily: 'Inter_400Regular' },
  cambio: { flexDirection: 'row', backgroundColor: c.panel, borderRadius: 24, padding: 4, gap: 4 },
  cambioB: { flex: 1, minHeight: 42, borderRadius: 21, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  cuenta: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
});
