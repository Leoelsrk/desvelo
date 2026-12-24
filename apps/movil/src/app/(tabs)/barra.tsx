import { ADVERTENCIA_ALCOHOL, CATEGORIAS, clp } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { ES_DEMO, pagar } from '@/lib/pago';
import { rpc } from '@/lib/sb';
import { Boton, BotonIcono, c, Caja, Cambio, Corazon, Fila, Hueco, Pantalla, Publica, T } from '@/ui';
import { Producto as Dibujo } from '@/ui/dibujos';

export type Producto = { id: string; nombre: string; descripcion: string; categoria: string; con_alcohol: boolean; precio: number; precio_lista: number; disponible: boolean };
type Promo = { id: string; tipo: string; titulo: string; descripcion: string; marca: string | null; descuento_pct: number; likes_bono: number; promueve_alcohol: boolean };

export default function Barra() {
  const { noche: n, matches, pedidos, recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const { match } = useLocalSearchParams<{ match?: string }>(); const inv = matches.find((m) => m.id === match);
  const [carta, setCarta] = useState<{ productos: Producto[]; promociones: Promo[]; imagenes: Record<string, string>; codigo_pct: number; codigo_pct_sin_alcohol: number } | null>(null);
  const [cat, setCat] = useState('Todo'); const [carro, setCarro] = useState<Record<string, number>>({});
  const local = n?.local_id;
  const cargar = useCallback(async () => { if (local) setCarta(await rpc('carta', { p_local: local })); }, [local]);
  useEffect(() => { cargar().catch(() => {}); const i = setInterval(() => cargar().catch(() => {}), 30000); return () => clearInterval(i); }, [cargar]);
  useEffect(() => { setCarro({}); }, [match]);

  const elegidos = (carta?.productos ?? []).filter((p) => carro[p.id] > 0);
  const total = elegidos.reduce((s, p) => s + carro[p.id] * p.precio, 0);
  const poner = (p: Producto, d: number) => setCarro((k) => (inv ? (d > 0 ? { [p.id]: 1 } : {}) : { ...k, [p.id]: Math.min(10, Math.max(0, (k[p.id] ?? 0) + d)) }));
  const comprar = () => correr(async () => {
    try { await pagar(await rpc('crear_pedido', { p_items: elegidos.map((p) => ({ producto_id: p.id, cantidad: carro[p.id] })), p_match: inv?.id ?? null })); }
    catch (e) { cargar().catch(() => {}); throw e; }
    setCarro({}); await recargar(); router.setParams({ match: undefined }); router.navigate('/pedidos');
  });

  const unidades = elegidos.reduce((x, p) => x + carro[p.id], 0), enCurso = pedidos.filter((p) => ['invitacion', 'pagado', 'preparando', 'listo'].includes(p.estado)).length;
  const lateral = { marginHorizontal: -18 }, cats = ['Todo', 'Sin alcohol', ...CATEGORIAS.filter((x) => x !== 'Sin alcohol')].filter((x) => x === 'Todo' || carta?.productos.some((p) => p.categoria === x));
  const suaves = carta?.productos.filter((p) => p.categoria === 'Sin alcohol' && p.disponible) ?? [];

  if (n === undefined) return <Pantalla titulo="Barra">{null}</Pantalla>;
  if (!n) return <Pantalla titulo="Barra"><View style={{ paddingTop: 60, gap: 14 }}><T t="gigante">La barra se abre con tu entrada</T><T color={c.suave}>Primero elige una noche.</T><Boton onPress={() => router.navigate('/')}>Ver las noches</Boton></View></Pantalla>;
  return <Pantalla titulo={inv ? `Invitar a ${inv.persona.nombre}` : 'Barra'} pie={elegidos.length > 0 && n.adentro ? <View style={{ padding: 12, gap: 6 }}><Boton tono="coral" style={{ minHeight: 60, borderRadius: 30, justifyContent: 'center' }} disabled={ocupado} onPress={comprar}>{`${inv ? `Invitar a ${inv.persona.nombre}` : `Pagar ${unidades} ${unidades === 1 ? 'producto' : 'productos'}`} · ${clp(total)}`}</Boton>{ES_DEMO && <T t="chico" color={c.suave} style={{ textAlign: 'center' }}>Demostración: no se cobra dinero.</T>}</View> : undefined}>
    {inv ? <Caja style={{ backgroundColor: c.lilaFondo }}><T color={c.lila2}>Elige un producto. {inv.persona.nombre} lo acepta, puede cambiarlo por otro del mismo valor o menos, y lo retira con su código.</T><Boton tono="linea" onPress={() => router.setParams({ match: undefined })}>Cancelar invitación</Boton></Caja>
      : <Cambio ops={[{ k: 'barra', t: 'Carta' }, { k: 'pedidos', t: 'Mis pedidos', n: enCurso }]} sel="barra" onSel={(k) => { if (k === 'pedidos') router.navigate('/pedidos'); }} />}
    {!n.adentro && <T color={c.suave}>Puedes mirar la carta. Los pedidos se activan cuando recepción confirma tu entrada.</T>}
    {n.alcohol_bloqueado && <Caja><T color={c.alerta}>La barra pausó la venta de alcohol para ti esta noche. Puedes pedir agua, algo sin alcohol o comida.</T></Caja>}
    {!inv && !!carta?.promociones.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={lateral} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}>{carta.promociones.map((p, i) => { const tinta = i % 2 ? c.tinta : c.negro; return <View key={p.id} style={{ width: 268, borderRadius: 22, padding: 18, gap: 5, backgroundColor: i % 2 ? '#4A2F96' : c.coral }}>{p.marca && <T t="chico" fuerte color={tinta}>Publicidad de {p.marca}</T>}<T t="titulo" color={tinta} style={{ fontSize: 22, lineHeight: 25 }}>{p.titulo}</T>{!!p.descripcion && <T color={tinta} style={{ opacity: 0.85 }}>{p.descripcion}</T>}{(p.descuento_pct > 0 || p.likes_bono > 0) && <T fuerte color={tinta}>{[p.descuento_pct > 0 && `${p.descuento_pct}% menos`, p.likes_bono > 0 && `${p.likes_bono} likes extra al retirar`].filter(Boolean).join(' y ')}</T>}{p.promueve_alcohol && <T t="chico" color={tinta}>{ADVERTENCIA_ALCOHOL}</T>}</View>; })}</ScrollView>}
    {!!carta && carta.codigo_pct_sin_alcohol > 0 && <Caja style={{ backgroundColor: c.lilaFondo }}><T fuerte color={c.lila2}>{carta.codigo_pct_sin_alcohol}% de descuento con tu código</T><T color={c.lila2}>{carta.codigo_pct > 0 ? 'Vale en la barra durante esta noche.' : 'Vale en todo lo sin alcohol durante esta noche.'}</T></Caja>}
    {!inv && <Fila style={{ gap: 12, alignItems: 'flex-start' }}><View style={{ paddingTop: 2 }}><Corazon s={20} /></View><T color={c.claro} style={{ flex: 1 }}>{n.extra_ganados < n.reglas.tope ? `Cada pedido que retiras suma ${n.reglas.pedido} likes, también si es agua. Llevas ${n.extra_ganados} de ${n.reglas.tope}.` : `Ya sumaste los ${n.reglas.tope} likes extra de esta noche.`}</T></Fila>}
    {cat === 'Todo' && suaves.length > 0 && <Pressable accessibilityRole="button" onPress={() => setCat('Sin alcohol')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, padding: 16, backgroundColor: '#143B33', opacity: pressed ? 0.8 : 1 })}><Dibujo nombre={suaves[0].nombre} categoria="Sin alcohol" s={56} /><View style={{ flex: 1 }}><T t="sub" color={c.menta}>¿Noche sin alcohol?</T><T color={c.claro}>{suaves.length === 1 ? 'Hay 1 opción' : `Hay ${suaves.length} opciones`} desde {clp(Math.min(...suaves.map((p) => p.precio)))}</T></View><T fuerte color={c.menta}>Ver</T></Pressable>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={lateral} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>{cats.map((x) => <Pressable key={x} accessibilityRole="button" aria-pressed={cat === x} onPress={() => setCat(x)} style={{ minHeight: 42, borderRadius: 21, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: cat === x ? c.lila : c.panel2 }}><T fuerte color={cat === x ? c.negro : c.claro}>{x}</T></Pressable>)}</ScrollView>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {!carta && [0, 1, 2, 3].map((i) => <Hueco key={i} style={{ flexBasis: '46%', flexGrow: 1, height: 226 }} />)}
      {carta?.productos.filter((p) => cat === 'Todo' || p.categoria === cat).map((p) => { const q = carro[p.id] ?? 0, bloq = !p.disponible || (p.con_alcohol && n.alcohol_bloqueado); return <View key={p.id} style={{ flexBasis: '46%', flexGrow: 1, maxWidth: '50%', backgroundColor: c.panel, borderRadius: 22, padding: 14, gap: 8, opacity: bloq ? 0.5 : 1, borderWidth: 2, borderColor: q ? c.lila : 'transparent' }}>
        <View style={{ alignItems: 'center', paddingVertical: carta.imagenes[p.id] ? 0 : 4 }}><Publica ruta={carta.imagenes[p.id]} alt={p.nombre} style={{ width: '100%', aspectRatio: 1.25, borderRadius: 14 }}><Dibujo nombre={p.nombre} categoria={p.categoria} /></Publica>{p.precio < p.precio_lista && <View style={{ position: 'absolute', top: 0, left: 0, backgroundColor: c.coral, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 9 }}><T t="chico" fuerte color={c.negro}>−{Math.round(100 * (1 - p.precio / p.precio_lista))}%</T></View>}</View>
        <View style={{ flex: 1 }}><T fuerte style={{ fontSize: 16 }}>{p.nombre}</T>{p.categoria === 'Sin alcohol' && <T t="chico" fuerte color={c.menta}>Sin alcohol</T>}<T t="chico" color={c.suave}>{p.disponible ? p.descripcion : 'Agotado por ahora'}</T></View>
        <Fila style={{ justifyContent: 'space-between', minHeight: 44, flexWrap: 'wrap' }}><View><T fuerte style={{ fontSize: 16 }}>{clp(p.precio)}</T>{p.precio < p.precio_lista && <T t="chico" color={c.suave} style={{ textDecorationLine: 'line-through' }}>{clp(p.precio_lista)}</T>}</View>
          {n.adentro && <Fila style={{ gap: 6 }}>{q > 0 && <><BotonIcono n="menos" etiqueta={`Quitar uno de ${p.nombre}`} style={{ width: 36 }} onPress={() => poner(p, -1)} /><T fuerte>{q}</T></>}{!bloq && <BotonIcono n="mas" etiqueta={`Agregar ${p.nombre}`} color={c.negro} style={{ backgroundColor: c.lila, ...(q > 0 && { width: 36 }) }} onPress={() => poner(p, 1)} />}</Fila>}</Fila></View>; })}</View>
    <T t="chico" color={c.suave}>Alcohol solo para mayores de 18 años, con edad verificada en puerta. {ADVERTENCIA_ALCOHOL}</T>
  </Pantalla>;
}
