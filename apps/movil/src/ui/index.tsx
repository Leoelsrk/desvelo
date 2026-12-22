import type { Foto as FotoT } from 'comun';
import { router } from 'expo-router';
import { ReactNode, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useDesvelo } from '@/lib/datos';
import { sb } from '@/lib/sb';

export const c = { fondo: '#0E0B16', panel: '#17121F', panel2: '#1A1526', linea: '#2A2338', borde: '#3A3150', tinta: '#F4F1FA', suave: '#B9B2C8', claro: '#E4DEF0', lila: '#C4B5FD', lila2: '#DDD6FE', lilaFondo: '#2A1F3D', coral: '#FF7A7A', menta: '#7CE0B5', negro: '#120E1B', alerta: '#FFB4A8' };

type Tam = 'gigante' | 'titulo' | 'sub' | 'cuerpo' | 'chico';
const TAM: Record<Tam, TextStyle> = {
  gigante: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 30, lineHeight: 35 }, titulo: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 24, lineHeight: 29 },
  sub: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 }, cuerpo: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }, chico: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
};
export function T({ t = 'cuerpo', color = c.tinta, fuerte, style, children }: { t?: Tam; color?: string; fuerte?: boolean; style?: StyleProp<TextStyle>; children: ReactNode }) {
  return <Text accessibilityRole={t === 'titulo' || t === 'gigante' ? 'header' : undefined} style={[TAM[t], { color }, fuerte && { fontFamily: 'Inter_700Bold' }, style]}>{children}</Text>;
}

const TONO = { lila: [c.lila, c.negro, c.lila], coral: [c.coral, '#1A0E14', c.coral], linea: [c.panel, c.tinta, c.borde], ayuda: [c.alerta, '#2A0E0A', c.alerta], texto: ['transparent', c.suave, 'transparent'] } as const;
export function Boton({ children, onPress, tono = 'lila', disabled, style, etiqueta }: { children: ReactNode; onPress: () => void; tono?: keyof typeof TONO; disabled?: boolean; style?: StyleProp<ViewStyle>; etiqueta?: string }) {
  const [bg, fg, bd] = TONO[tono];
  return <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [e.boton, { backgroundColor: bg, borderColor: bd, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}><Text style={{ color: fg, fontFamily: 'Inter_700Bold', fontSize: 15, textAlign: 'center' }}>{children}</Text></Pressable>;
}

export function Chips({ ops, sel, onSel, etiqueta }: { ops: string[]; sel: string[]; onSel: (o: string) => void; etiqueta: string }) {
  return <View style={e.chips} accessibilityLabel={etiqueta}>{ops.map((o) => { const on = sel.includes(o); return <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => onSel(o)} hitSlop={4}
    style={[e.chip, on && { backgroundColor: c.lila, borderColor: c.lila }]}><Text style={{ color: on ? c.negro : c.claro, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{o}</Text></Pressable>; })}</View>;
}

export const Caja = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[e.caja, style]}>{children}</View>;
export const Fila = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>;

export function Campo({ etiqueta, style, ...p }: TextInputProps & { etiqueta: string; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap: 4 }, style]}><T t="chico" color={c.suave}>{etiqueta}</T><TextInput accessibilityLabel={etiqueta} placeholderTextColor="#8B839C" {...p} style={e.campo} /></View>;
}

export const Corazon = ({ s = 16, color = c.coral }: { s?: number; color?: string }) => <Svg width={s} height={s} viewBox="0 0 24 24"><Path fill={color} d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.3 4.5 7 4.5c2 0 3.6 1.1 5 2.8 1.4-1.7 3-2.8 5-2.8 3.7 0 6 3.8 4.5 7.3C19.5 16.4 12 21 12 21z" /></Svg>;
export const Luna = ({ s = 26 }: { s?: number }) => <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c.lila} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /><Path d="M17 2.5v4M15 4.5h4" /></Svg>;

export function Cabecera({ volver }: { volver?: boolean }) {
  const { noche } = useDesvelo();
  return <View style={e.cab}>
    {volver ? <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={e.icono}><Text style={{ color: c.tinta, fontSize: 20 }} accessibilityLabel="Volver">←</Text></Pressable>
      : <Fila><Luna /><Text style={{ color: c.tinta, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 20 }}>Desvelo</Text></Fila>}
    <Fila>
      {noche?.adentro && <View style={e.likes} accessible accessibilityLabel={`${noche.likes} likes disponibles`}><Corazon /><Text style={{ color: c.tinta, fontFamily: 'Inter_700Bold', fontSize: 14 }}>{noche.likes}</Text></View>}
      <Pressable accessibilityRole="button" accessibilityLabel="Ayuda y seguridad" onPress={() => router.push('/ayuda')} style={e.icono}><Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.tinta} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3z" /><Path d="M12 8v5M12 16h.01" /></Svg></Pressable>
    </Fila></View>;
}

/** Pantalla con cabecera y desplazamiento. Avisos arriba, siempre visibles. */
export function Pantalla({ children, volver, pie, sinCabecera }: { children: ReactNode; volver?: boolean; pie?: ReactNode; sinCabecera?: boolean }) {
  const { aviso, avisar, error } = useDesvelo();
  return <SafeAreaView edges={volver || sinCabecera ? ['top', 'bottom'] : ['top']} style={{ flex: 1, backgroundColor: c.fondo }}><View style={e.ancho}>
    {!sinCabecera && <Cabecera volver={volver} />}
    {(aviso || error) ? <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite" onPress={() => { const ir = aviso?.ir; avisar(null); if (ir) router.push(ir as never); }} style={[e.aviso, (!aviso || aviso.mal) && { backgroundColor: '#4A1F22' }]}><T fuerte t="chico" color={aviso && !aviso.mal ? '#B8F2D6' : '#FFD9D2'}>{aviso?.texto ?? error}{aviso?.ir ? '  Ver' : ''}</T></Pressable> : null}
    <ScrollView style={{ flex: 1 }} contentContainerStyle={e.cont} keyboardShouldPersistTaps="handled">{children}</ScrollView>{pie}
  </View></SafeAreaView>;
}

const cache = new Map<string, { url: string; vence: number }>();
export function Foto({ foto, style, alt }: { foto: Pick<FotoT, 'ruta'>; style: StyleProp<ViewStyle>; alt: string }) {
  const [u, setU] = useState<string | null>(() => { const x = cache.get(foto.ruta); return x && x.vence > Date.now() ? x.url : null; });
  useEffect(() => {
    let v = true; const x = cache.get(foto.ruta);
    if (x && x.vence > Date.now()) { setU(x.url); return; }
    setU(null);
    sb.storage.from('fotos').createSignedUrl(foto.ruta, 300).then(({ data }) => { if (data) cache.set(foto.ruta, { url: data.signedUrl, vence: Date.now() + 240000 }); if (v) setU(data?.signedUrl ?? null); });
    return () => { v = false; };
  }, [foto.ruta]);
  return <View style={[{ backgroundColor: c.lilaFondo, overflow: 'hidden' }, style]}>{u && <Image source={{ uri: u }} accessibilityLabel={alt} style={StyleSheet.absoluteFill} resizeMode="cover" />}</View>;
}

const TINTES = ['#4A2D6B', '#24395C', '#5A2A40', '#21463F', '#3B2A5A'];
export const tinte = (id: string) => TINTES[[...id].reduce((s, x) => s + x.charCodeAt(0), 0) % TINTES.length];

const e = StyleSheet.create({
  ancho: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  cab: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderColor: c.linea },
  icono: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: c.borde, backgroundColor: c.panel, alignItems: 'center', justifyContent: 'center' },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.lilaFondo, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  cont: { padding: 16, gap: 14, paddingBottom: 32 },
  aviso: { backgroundColor: '#173A2E', padding: 14, margin: 12, marginBottom: 0, borderRadius: 14 },
  boton: { minHeight: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, borderRadius: 999, borderWidth: 1, borderColor: c.borde, paddingHorizontal: 13, justifyContent: 'center' },
  caja: { backgroundColor: c.panel, borderWidth: 1, borderColor: c.linea, borderRadius: 16, padding: 14, gap: 8 },
  campo: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: c.borde, backgroundColor: c.fondo, color: c.tinta, paddingHorizontal: 12, fontSize: 16 /* con menos de 16, Safari acerca la página al escribir */, fontFamily: 'Inter_400Regular' },
});
