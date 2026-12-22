import { ADVERTENCIA_ALCOHOL, CATEGORIAS, clp } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { ES_DEMO, pagar } from '@/lib/pago';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Chips, Corazon, Fila, Pantalla, T } from '@/ui';

export type Producto = { id: string; nombre: string; descripcion: string; categoria: string; con_alcohol: boolean; precio: number; precio_lista: number; disponible: boolean };
type Promo = { id: string; tipo: string; titulo: string; descripcion: string; marca: string | null; descuento_pct: number; likes_bono: number; promueve_alcohol: boolean };

export default function Barra() {
  const { noche: n, matches, recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const { match } = useLocalSearchParams<{ match?: string }>(); const inv = matches.find((m) => m.id === match);
  const [carta, setCarta] = useState<{ productos: Producto[]; promociones: Promo[] } | null>(null);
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

  if (n === undefined) return <Pantalla>{null}</Pantalla>;
  if (!n) return <Pantalla><Caja><T t="titulo">La barra se abre con tu entrada</T><T color={c.suave}>Primero elige una noche en Entrada.</T></Caja></Pantalla>;
  return <Pantalla pie={elegidos.length > 0 && n.adentro ? <View style={{ padding: 12, borderTopWidth: 1, borderColor: c.linea }}><Boton tono="coral" disabled={ocupado} onPress={comprar}>{`${inv ? `Invitar a ${inv.persona.nombre}` : 'Pagar'} · ${clp(total)}${ES_DEMO ? ' (demo)' : ''}`}</Boton></View> : undefined}>
    <T t="titulo">{inv ? `Invitar a ${inv.persona.nombre}` : 'Pide en la barra'}</T>
    {inv ? <Caja style={{ backgroundColor: c.lilaFondo }}><T t="chico" color={c.lila2}>Elige un producto. {inv.persona.nombre} lo acepta, puede cambiarlo por otro del mismo valor o menos, y lo retira con su código.</T><Boton tono="texto" onPress={() => router.setParams({ match: undefined })}>Cancelar invitación</Boton></Caja>
      : <Caja style={{ flexDirection: 'row' }}><Corazon s={18} /><T t="chico" color={c.claro} style={{ flex: 1 }}>{n.extra_ganados < n.reglas.tope ? `Sumas ${n.reglas.pedido} likes por pedido retirado, sin importar cuántos productos lleve. Cuenta igual si pides agua o algo sin alcohol. Llevas ${n.extra_ganados} de ${n.reglas.tope} extra.` : `Ya sumaste los ${n.reglas.tope} likes extra de esta noche.`}</T></Caja>}
    {!n.adentro && <Caja><T t="chico" color={c.suave}>Puedes mirar la carta. Los pedidos se activan cuando recepción confirma tu entrada.</T></Caja>}
    {n.alcohol_bloqueado && <Caja><T t="chico" color={c.alerta}>La barra pausó la venta de alcohol para ti esta noche. Puedes pedir agua, algo sin alcohol o comida.</T></Caja>}
    {!inv && carta?.promociones.map((p) => <Caja key={p.id} style={{ borderColor: c.lila, backgroundColor: c.panel2 }}>{p.marca && <T t="chico" fuerte color={c.suave}>Publicidad · {p.marca}</T>}<T fuerte>{p.titulo}</T>{!!p.descripcion && <T t="chico" color={c.claro}>{p.descripcion}</T>}{(p.descuento_pct > 0 || p.likes_bono > 0) && <T t="chico" fuerte color={c.lila2}>{[p.descuento_pct > 0 && `${p.descuento_pct}% de descuento`, p.likes_bono > 0 && `+${p.likes_bono} likes al retirar`].filter(Boolean).join(' · ')}</T>}{p.promueve_alcohol && <T t="chico" color={c.suave}>{ADVERTENCIA_ALCOHOL}</T>}</Caja>)}
    <Chips etiqueta="Categorías" ops={['Todo', ...CATEGORIAS]} sel={[cat]} onSel={setCat} />
    {carta?.productos.filter((p) => cat === 'Todo' || p.categoria === cat).map((p) => { const q = carro[p.id] ?? 0, bloq = !p.disponible || (p.con_alcohol && n.alcohol_bloqueado); return <Caja key={p.id} style={{ flexDirection: 'row', alignItems: 'center', opacity: bloq ? 0.5 : 1 }}>
      <View style={{ flex: 1 }}><T fuerte>{p.nombre}</T><T t="chico" color={c.suave}>{p.descripcion}</T><T t="chico" color={c.claro}>{clp(p.precio)}{p.precio < p.precio_lista && <>{'  '}<T t="chico" color={c.suave} style={{ textDecorationLine: 'line-through' }}>{clp(p.precio_lista)}</T></>}{!p.disponible && ' · agotado por ahora'}</T></View>
      {q > 0 && <><Boton tono="linea" etiqueta={`Quitar uno de ${p.nombre}`} style={{ width: 46, minHeight: 46, paddingHorizontal: 0 }} onPress={() => poner(p, -1)}>−</Boton><T fuerte style={{ width: 22, textAlign: 'center' }}>{q}</T></>}
      <Boton etiqueta={`Agregar ${p.nombre}`} style={{ width: 46, minHeight: 46, paddingHorizontal: 0 }} disabled={bloq || !n.adentro} onPress={() => poner(p, 1)}>+</Boton></Caja>; })}
    <T t="chico" color={c.suave}>Alcohol solo para mayores de 18 años, con edad verificada en puerta. {ADVERTENCIA_ALCOHOL}</T>
  </Pantalla>;
}
