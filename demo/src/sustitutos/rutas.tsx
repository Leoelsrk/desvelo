// Navegación en memoria con la misma forma que expo-router. La dirección de la página no cambia.
import { Children, ComponentType, isValidElement, ReactElement, ReactNode, useEffect, useSyncExternalStore } from 'react';
import { Pressable, Text, View } from 'react-native';
type Dest = string | { pathname: string; params?: Record<string, string | undefined> };
type Lugar = { ruta: string; params: Record<string, string | undefined> };
let pila: Lugar[] = [{ ruta: '/', params: {} }]; const oyen = new Set<() => void>();
const poner = (p: Lugar[]) => { pila = p; oyen.forEach((f) => f()); };
const TABS: Record<string, string> = { '/': 'index', '/explorar': 'explorar', '/chats': 'chats', '/barra': 'barra', '/pedidos': 'pedidos', '/perfil': 'perfil' };
const lugar = (d: Dest): Lugar => (typeof d === 'string' ? { ruta: d, params: {} } : { ruta: d.pathname.replace(/\[(\w+)\]/g, (_, k) => d.params?.[k] ?? ''), params: d.params ?? {} });
const pantalla = (r: string): [string, Record<string, string>] => { if (TABS[r]) return ['(tabs)', {}]; const [, a, b] = r.split('/'); return b ? (a === 'l' || a === 'c' ? [`${a}/[codigo]`, { codigo: b }] : [`${a}/[id]`, { id: b }]) : [a, {}]; };
const ir = (d: Dest) => { const l = lugar(d); if (TABS[l.ruta]) poner([l]); else poner([...pila, l]); };
export const router = {
  push: ir, navigate: (d: Dest) => { if (lugar(d).ruta !== pila[pila.length - 1].ruta) ir(d); }, dismissTo: ir, replace: (d: Dest) => { const l = lugar(d); poner(TABS[l.ruta] ? [l] : [...pila.slice(0, -1), l]); },
  back: () => poner(pila.length > 1 ? pila.slice(0, -1) : [lugar('/')]), canGoBack: () => pila.length > 1,
  setParams: (p: Lugar['params']) => { const u = pila[pila.length - 1]; poner([...pila.slice(0, -1), { ...u, params: { ...u.params, ...p } }]); },
};
const useLugar = () => { const p = useSyncExternalStore((f) => { oyen.add(f); return () => { oyen.delete(f); }; }, () => pila); return p[p.length - 1]; };
export function useLocalSearchParams<T>() { const l = useLugar(); return { ...pantalla(l.ruta)[1], ...l.params } as T; }
export const usePathname = () => useLugar().ruta;
export function Redirect({ href }: { href: Dest }) { useEffect(() => router.replace(href), [JSON.stringify(href)]); return null; }

let vistas: Record<string, ComponentType> = {}; export const registrar = (v: Record<string, ComponentType>) => { vistas = v; };
const Nada = (_: { name?: string; guard?: boolean; options?: object; children?: ReactNode }) => null;
const Protegida = (p: { guard: boolean; children?: ReactNode }) => <>{p.children}</>;
const nombres = (hijos: ReactNode): string[] => Children.toArray(hijos).filter(isValidElement).flatMap((h) => { const e = h as ReactElement<any>; return e.type === Protegida ? (e.props.guard ? nombres(e.props.children) : []) : [e.props.name]; });
export function Stack({ children }: { children: ReactNode; screenOptions?: object }) {
  const l = useLugar(), ok = nombres(children), cual = pantalla(l.ruta)[0], puede = ok.includes(cual), final = puede ? cual : ok[0], V = vistas[final];
  useEffect(() => { if (!puede) poner([lugar(final === '(tabs)' ? '/' : `/${final}`)]); }, [puede, final]);
  return <V key={final + (l.ruta.split('/')[2] ?? '')} />;
}
Stack.Protected = Protegida; Stack.Screen = Nada;
type OpTab = { title: string; tabBarBadge?: number; href?: null; tabBarIcon?: (p: { focused: boolean }) => ReactNode };
export function Tabs({ children, screenOptions: o }: { children: ReactNode; screenOptions: any }) {
  const l = useLugar(), tabs = Children.toArray(children).filter(isValidElement).map((h) => (h as ReactElement<{ name: string; options: OpTab }>).props), act = TABS[l.ruta] ?? 'index', V = vistas[act];
  return <View style={{ flex: 1 }}><View style={[{ flex: 1 }, o.sceneStyle]}><V key={act} /></View>
    <View accessibilityRole="tablist" style={[{ flexDirection: 'row', borderTopWidth: 1 }, o.tabBarStyle]}>{tabs.filter((t) => t.options.href !== null).map((t) => { const on = t.name === act || (act === 'pedidos' && t.name === 'barra'), b = t.options.tabBarBadge; return <Pressable key={t.name} accessibilityRole="tab" aria-selected={on} onPress={() => router.navigate(t.name === 'index' ? '/' : `/${t.name}`)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
      {t.options.tabBarIcon?.({ focused: on })}<Text style={[o.tabBarLabelStyle, { color: on ? o.tabBarActiveTintColor : o.tabBarInactiveTintColor }]}>{t.options.title}</Text>
      {!!b && <Text style={{ position: 'absolute', top: 0, right: '22%', minWidth: 18, borderRadius: 9, textAlign: 'center', fontSize: 12, lineHeight: 18, fontFamily: 'Inter_700Bold', ...o.tabBarBadgeStyle }}>{b}</Text>}</Pressable>; })}</View></View>;
}
Tabs.Screen = Nada;
