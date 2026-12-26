import AsyncStorage from '@react-native-async-storage/async-storage';
import { clp, Formato } from 'comun';
import { useEffect, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { ES_DEMO, Medio } from '@/lib/pago';
import { rpc } from '@/lib/sb';
import { Boton, c, Fila, Icono, NombreIcono, T } from '@/ui';

const MEDIOS: Record<Medio, [string, string, NombreIcono]> = {
  apple_pay: ['Apple Pay', 'Con las tarjetas de tu iPhone', 'movil'],
  google_pay: ['Google Pay', 'Con las tarjetas de tu Android', 'movil'],
  webpay: ['Webpay', 'Débito, crédito o prepago', 'tarjeta'],
  onepay: ['Onepay', 'Y otras billeteras de tu banco', 'qr'],
  caja: ['En la caja', 'Efectivo o tarjeta, en el local', 'caja'],
};
const equipo = () => { const a = Platform.OS === 'web' ? navigator.userAgent : Platform.OS; return /iphone|ipad|macintosh|^ios$/i.test(a) ? 'apple' : /android/i.test(a) ? 'google' : 'otro'; };

/** Un toque: el botón ya trae la forma de pago de siempre. Cambiarla es otro toque, y queda para la próxima. */
export function Pago({ formato, local, total, texto = 'Pagar', conCaja, ocupado, onPagar }: { formato?: Formato; local?: string; total: number; texto?: string; conCaja?: boolean; ocupado: boolean; onPagar: (m: Medio) => void }) {
  const [hay, setHay] = useState<Medio[]>([]), [usual, setUsual] = useState<string[] | null>(null), [ver, setVer] = useState(false);
  useEffect(() => { if (local) rpc<Medio[]>('medios_de_pago', { p_local: local }).then((x) => setHay(x ?? [])).catch(() => {}); }, [local]);
  useEffect(() => { AsyncStorage.getItem('desvelo.pago').then((x) => setUsual(x ? x.split(',') : [])).catch(() => setUsual([])); }, []);
  const bajo = useWindowDimensions().height < 700, forma = bajo ? { minHeight: 50, borderRadius: 25 } : { minHeight: 60, borderRadius: 30 };
  const eq = equipo(), ops = hay.filter((m) => (m !== 'caja' || conCaja) && (ES_DEMO || (m !== 'apple_pay' || eq === 'apple') && (m !== 'google_pay' || eq === 'google')));
  const elegido = usual?.map((u) => ops.find((m) => m === u)).find(Boolean) ?? ops.find((m) => (m === 'apple_pay' && eq === 'apple') || (m === 'google_pay' && eq === 'google')) ?? ops.find((m) => m === 'webpay') ?? ops[0];
  const pagar = (m: Medio) => { const u = [m, ...(usual ?? []).filter((x) => x !== m)]; setVer(false); setUsual(u); AsyncStorage.setItem('desvelo.pago', u.join(',')).catch(() => {}); onPagar(m); };
  if (!elegido || !usual) return <Boton tono="coral" style={forma} disabled onPress={() => {}}>{`${texto} ${clp(total, formato)}`}</Boton>;
  return <View style={{ gap: bajo ? 2 : 8 }}>
    {ver && <View style={{ gap: 8 }}><T t="sub">¿Cómo quieres pagar {clp(total, formato)}?</T>{ops.map((m) => <Pressable key={m} accessibilityRole="button" accessibilityLabel={m === 'caja' ? 'Pagar en la caja' : `Pagar con ${MEDIOS[m][0]}`} disabled={ocupado} onPress={() => pagar(m)} style={({ pressed }) => ({ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: m === elegido ? c.lilaFondo : c.panel2, opacity: pressed ? 0.7 : 1 })}><Icono n={MEDIOS[m][2]} color={c.lila2} /><View style={{ flex: 1 }}><T fuerte style={{ fontSize: 16 }}>{MEDIOS[m][0]}</T><T t="chico" color={c.suave}>{MEDIOS[m][1]}</T></View></Pressable>)}</View>}
    {!ver && <Boton tono="coral" style={{ ...forma, justifyContent: 'center' }} disabled={ocupado} onPress={() => pagar(elegido)}>{elegido === 'caja' ? `${texto} ${clp(total, formato)} en la caja` : `${texto} ${clp(total, formato)} con ${MEDIOS[elegido][0]}`}</Boton>}
    <Fila style={{ justifyContent: 'center', flexWrap: 'wrap', columnGap: 4, rowGap: 0 }}>{ops.length > 1 && <Boton tono="texto" style={{ minHeight: 40 }} onPress={() => setVer(!ver)}>{ver ? 'Volver' : 'Pagar de otra forma'}</Boton>}{ES_DEMO && <T t="chico" color={c.suave}>Demostración: no se cobra dinero.</T>}</Fila>
  </View>;
}
