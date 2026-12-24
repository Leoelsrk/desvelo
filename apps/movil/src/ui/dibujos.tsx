import { useId } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const suma = (t: string) => [...t].reduce((s, x) => (s * 31 + x.charCodeAt(0)) % 9973, 7);

/** Oscurece desde arriba o desde abajo, para leer texto sobre una foto. */
export function Sombra({ arriba, alto = '62%', fuerza = 0.94 }: { arriba?: boolean; alto?: ViewStyle['height']; fuerza?: number }) {
  const id = 's' + useId().replace(/\W/g, '');
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, [arriba ? 'top' : 'bottom']: 0, height: alto }}><Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 10 10">
    <Defs><LinearGradient id={id} x1="0" y1={arriba ? '1' : '0'} x2="0" y2={arriba ? '0' : '1'}><Stop offset="0" stopColor="#0C0914" stopOpacity="0" /><Stop offset="0.55" stopColor="#0C0914" stopOpacity={fuerza * 0.68} /><Stop offset="1" stopColor="#0C0914" stopOpacity={fuerza} /></LinearGradient></Defs>
    <Rect width="10" height="10" fill={`url(#${id})`} /></Svg></View>;
}

const PALETAS = [['#3A1E78', '#FF7A7A', '#C4B5FD'], ['#5C1F4A', '#FFB86B', '#FF7A7A'], ['#123B5C', '#7CE0B5', '#C4B5FD'], ['#4A1B2E', '#C4B5FD', '#FFB86B']];
/** Afiche de cada noche: la luna que no duerme y los focos de la pista. El color sale del nombre. */
export function Afiche({ clave, style }: { clave: string; style?: StyleProp<ViewStyle> }) {
  const id = 'a' + useId().replace(/\W/g, ''), n = suma(clave), [fondo, uno, dos] = PALETAS[n % PALETAS.length], x = 212 + (n % 5) * 12;
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ overflow: 'hidden', backgroundColor: fondo }, style]}><Svg width="100%" height="100%" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
    <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={uno} /><Stop offset="1" stopColor={dos} /></LinearGradient></Defs>
    {[128, 104, 82].map((r, i) => <Circle key={r} cx={x} cy={78} r={r} fill={uno} opacity={0.1 + i * 0.06} />)}
    <Circle cx={x} cy={78} r={58} fill={`url(#${id})`} /><Circle cx={x - 25} cy={62} r={48} fill={fondo} /><Circle cx={x - 25} cy={62} r={48} fill={uno} opacity={0.3} />
    <G opacity={0.55}>{[[-30, 60], [40, 10], [120, -30]].map(([a, b], i) => <Path key={a} d={`M${a} 180L${a + 46} 180L${b + 70} -10L${b + 62} -10Z`} fill={i % 2 ? dos : uno} opacity={0.3} />)}</G>
    {Array.from({ length: 15 }, (_, i) => { const a = i * 23 - 6, h = 20 + ((n + i * 37) % 24); return <G key={i}><Circle cx={a} cy={180 - h} r={9} fill="#0C0914" /><Path d={`M${a - 15} 182C${a - 15} ${190 - h} ${a + 15} ${190 - h} ${a + 15} 182Z`} fill="#0C0914" />{(n + i) % 4 === 0 && <Path d={`M${a + 8} ${188 - h}L${a + 15} ${156 - h}`} stroke="#0C0914" strokeWidth={5} strokeLinecap="round" />}</G>; })}
  </Svg></View>;
}

/** Dibujo de cada producto según su nombre y categoría. */
export function Producto({ nombre, categoria, s = 92 }: { nombre: string; categoria: string; s?: number }) {
  const t = nombre.toLowerCase(), v = { stroke: '#F4F1FA', strokeOpacity: 0.55, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const cual = categoria === 'Comida' ? 'papas' : categoria === 'Cervezas' || /schop|cerveza/.test(t) ? 'cerveza' : /agua|bebida|botell/.test(t) ? 'botella' : /sour|martini|margarita|espumante|daiquiri/.test(t) ? 'copa' : 'vaso';
  const color = /mojito|menta|pepino|limonada/.test(t) ? '#9BE08A' : /maracuy|mango|naranja|pi[ñn]a/.test(t) ? '#FFA63D' : /frut|berr|sand/.test(t) ? '#FF6B8A' : ['#FF8F6B', '#C4B5FD', '#7CC8E0', '#F2C14E'][suma(t) % 4];
  return <Svg width={s} height={s} viewBox="0 0 100 100">
    <Ellipse cx={50} cy={93} rx={27} ry={4} fill="#000" opacity={0.3} />
    {cual === 'copa' && <><Path d="M22 27C24 56 40 62 50 62C60 62 76 56 78 27Z" fill="#F6E9B8" /><Path d="M22 27C22 33 24 39 27 43L73 43C76 39 78 33 78 27Z" fill="#FFFBEF" /><Path d="M22 27C24 56 40 62 50 62C60 62 76 56 78 27ZM50 62V88M34 91C40 87 60 87 66 91" fill="none" {...v} /><Circle cx={44} cy={34} r={2.6} fill="#8C3B2A" /><Circle cx={52} cy={36} r={2.6} fill="#8C3B2A" /><Circle cx={60} cy={34} r={2.6} fill="#8C3B2A" /></>}
    {cual === 'vaso' && <><Path d="M31 30L36 90H64L69 30Z" fill={color} opacity={0.92} /><Path d="M36 40H50V54H36ZM52 50H65V63H52Z" fill="#fff" opacity={0.4} /><Path d="M60 12L50 74" stroke="#FF7A7A" strokeWidth={4} strokeLinecap="round" /><Path d="M28 18L36 90H64L72 18" fill="none" {...v} />
      {color === '#9BE08A' ? <><Path d="M40 30C28 26 28 12 36 8C46 12 46 24 40 30Z" fill="#3FAE6A" /><Path d="M44 30C46 18 56 14 62 18C60 28 52 32 44 30Z" fill="#57C97F" /></> : <><Circle cx={36} cy={24} r={13} fill="#FFD36B" /><Circle cx={36} cy={24} r={9.5} fill="#FFE9A8" /><Path d="M36 15V33M28 20L44 28M44 20L28 28" stroke="#FFC04A" strokeWidth={2} /></>}</>}
    {cual === 'cerveza' && <><Path d="M28 32H66V84C66 90 62 91 58 91H36C32 91 28 90 28 84Z" fill="#F5B731" /><Path d="M38 44V80M47 44V80M56 44V80" stroke="#FFD978" strokeWidth={4} strokeLinecap="round" /><Path d="M66 44H76C82 44 82 74 76 74H66" fill="none" stroke="#F4F1FA" strokeOpacity={0.6} strokeWidth={5} /><Path d="M25 36C18 28 26 18 34 21C38 11 54 11 57 20C66 15 74 27 67 36C62 41 56 35 51 39C46 43 41 35 36 40C32 42 28 40 25 36Z" fill="#FFF8E8" /></>}
    {cual === 'botella' && <><Path d="M42 12H58V24C58 32 68 34 68 46V84C68 90 64 91 60 91H40C36 91 32 90 32 84V46C32 34 42 32 42 24Z" fill="#7CC8E0" opacity={0.75} /><Rect x={32} y={52} width={36} height={22} fill="#F4F1FA" /><Path d="M38 66C42 58 46 70 50 62C54 56 58 68 62 60" stroke="#2F7FA8" strokeWidth={3} fill="none" strokeLinecap="round" /><Rect x={40} y={7} width={20} height={8} rx={3} fill="#C4B5FD" /><Path d="M39 40V48" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.8} /></>}
    {cual === 'papas' && <><G fill="#FFD36B">{[[30, 26, -9], [38, 16, -4], [47, 20, 2], [55, 12, 5], [63, 24, 10], [43, 30, -2], [58, 32, 6]].map(([a, b, r]) => <Rect key={a} x={a} y={b} width={8} height={46} rx={2} transform={`rotate(${r} ${a + 4} 60)`} />)}</G><Path d="M24 46C38 54 62 54 76 46L69 91H31Z" fill="#FF7A7A" /><Path d="M40 52L42 90M60 52L58 90" stroke="#FFD9D2" strokeWidth={5} opacity={0.7} /></>}
  </Svg>;
}
