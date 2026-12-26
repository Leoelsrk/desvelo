import { clp, hora } from 'comun';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import QR from 'react-native-qrcode-svg';
import { Pedido, useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Cambio, Chips, Fila, Icono, Pantalla, T } from '@/ui';
import { Producto as Dibujo } from '@/ui/dibujos';
import type { Producto } from './barra';

const PASOS = ['pagado', 'preparando', 'listo', 'entregado'];
const TXT = ['Pagado, en la fila de la barra', 'En preparación', 'Listo para retirar', 'Retirado'];

function Retiro({ p }: { p: Pedido }) {
  const [r, setR] = useState<{ qr: string; clave: string } | null>(null), qr = r?.qr;
  // El código cambia cada pocos minutos: una captura guardada no sirve para retirar.
  useEffect(() => { let v = true, t: ReturnType<typeof setTimeout>; const f = () => rpc<{ qr: string; clave: string }>('retiro', { p_pedido: p.id }).then((x) => { if (v) { setR(x); t = setTimeout(f, 60000); } }).catch(() => { if (v) t = setTimeout(f, 3000); }); f(); return () => { v = false; clearTimeout(t); }; }, [p.id]);
  return <View style={{ backgroundColor: '#fff', borderRadius: 26, overflow: 'hidden' }}>
    <View style={{ backgroundColor: c.menta, padding: 18, alignItems: 'center' }}><T fuerte color="#0B3324">Listo. Retira en {p.estacion}</T><T t="gigante" color="#0B3324" style={{ fontSize: 46, lineHeight: 50 }}>#{p.codigo}</T></View>
    <View style={{ padding: 18, alignItems: 'center', gap: 10 }}>{qr ? <View testID="qr-retiro" accessible accessibilityLabel="Código QR de retiro" style={{ padding: 8, backgroundColor: '#fff' }}><QR value={qr} size={200} backgroundColor="#fff" color={c.negro} ecl="M" /></View> : <View style={{ height: 216 }} />}
      <T color="#4A3F66" style={{ textAlign: 'center' }}>Muestra este código en la barra. Te lo entregan sin hacer fila.</T>{!!r && <T color="#4A3F66" style={{ textAlign: 'center' }}>Si no lo leen, di esta clave: <T fuerte color={c.negro}>{r.clave}</T></T>}</View></View>;
}

/** Falta pagarlo en la caja: el número es lo único que hay que decir. */
function EnCaja({ p }: { p: Pedido }) {
  const { recargar } = useDesvelo(), { ocupado, correr } = useAccion();
  return <View style={{ backgroundColor: '#fff', borderRadius: 26, overflow: 'hidden' }}><View style={{ backgroundColor: '#F5C26B', padding: 18, alignItems: 'center' }}><T fuerte color="#3A2503">Di este número en la caja</T><T t="gigante" color="#3A2503" style={{ fontSize: 46, lineHeight: 50 }}>#{p.codigo}</T></View>
    <View style={{ padding: 18, alignItems: 'center', gap: 8 }}><T t="titulo" color={c.negro}>{clp(p.total)}</T><T color="#4A3F66" style={{ textAlign: 'center' }}>{p.items.map((i) => `${i.cantidad} ${i.nombre}`).join(', ')}{p.es_invitacion ? `, para ${p.invitado}` : ''}</T><T color="#4A3F66" style={{ textAlign: 'center' }}>{p.es_invitacion ? 'La invitación se envía cuando pagas.' : 'La barra lo prepara cuando pagas.'}{p.vence ? ` Tienes hasta las ${hora(p.vence)}.` : ''}</T>
      <Pressable accessibilityRole="button" disabled={ocupado} onPress={() => correr(async () => { await rpc('cancelar_en_caja', { p_pedido: p.id }); await recargar(); })} style={{ minHeight: 44, justifyContent: 'center' }}><T fuerte color="#5B2FB5">Cancelar pedido</T></Pressable></View></View>;
}

function Invitacion({ p }: { p: Pedido }) {
  const { noche, recargar } = useDesvelo(); const { ocupado, correr } = useAccion(); const [ops, setOps] = useState<Producto[]>([]); const [sel, setSel] = useState(p.items[0].nombre); const local = noche?.local_id;
  useEffect(() => { if (local) rpc<{ productos: Producto[] }>('carta', { p_local: local }).then((x) => setOps(x.productos.filter((y) => y.disponible && y.precio <= p.total && !(y.con_alcohol && noche?.alcohol_bloqueado)))).catch(() => {}); }, [local, p.total, noche?.alcohol_bloqueado]);
  const responder = (si: boolean) => correr(async () => { await rpc('responder_invitacion', { p_pedido: p.id, p_acepta: si, p_producto: si ? ops.find((o) => o.nombre === sel)?.id ?? null : null }); await recargar(); });
  return <Caja style={{ backgroundColor: c.lilaFondo }}><T t="titulo">{p.comprador} te invita: {p.items[0].nombre}</T><T color={c.lila2}>Puedes cambiarlo por otra cosa. Tú lo retiras directo de la barra con tu código.</T>
    <Chips etiqueta="Qué quieres" ops={[...new Set([p.items[0].nombre, ...ops.map((o) => o.nombre)])]} sel={[sel]} onSel={setSel} />
    <Boton disabled={ocupado} onPress={() => responder(true)}>{`Aceptar: ${sel}`}</Boton><Boton tono="texto" disabled={ocupado} onPress={() => responder(false)}>No, gracias</Boton></Caja>;
}

const categoria = (n: string) => (/papas|pizza|empanada|tabla/i.test(n) ? 'Comida' : /schop|cerveza/i.test(n) ? 'Cervezas' : 'Tragos');

export default function Pedidos() {
  const { pedidos, recargar, avisar } = useDesvelo(), { ocupado, correr } = useAccion(), curso = pedidos.filter((p) => ['pendiente_pago', 'invitacion', 'pagado', 'preparando', 'listo'].includes(p.estado)), antes = pedidos.filter((p) => !curso.includes(p));
  const tarjeta = (p: Pedido) => { const paso = PASOS.indexOf(p.estado); return <Caja key={`c${p.id}`}>
    <Fila style={{ gap: 14 }}><View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: c.panel2, alignItems: 'center', justifyContent: 'center' }}><Dibujo nombre={p.items[0].nombre} categoria={categoria(p.items[0].nombre)} s={54} /></View>
      <View style={{ flex: 1, minWidth: 0 }}><Fila style={{ justifyContent: 'space-between' }}><T t="sub">Pedido #{p.codigo}</T><T fuerte color={c.claro}>{p.es_invitacion && p.soy_quien_retira ? `Invita ${p.comprador ?? 'alguien'}` : clp(p.total)}</T></Fila><T color={c.suave}>{p.items.map((i) => `${i.cantidad} ${i.nombre}`).join(', ')}{p.es_invitacion && !p.soy_quien_retira ? `, para ${p.invitado}` : ''}</T></View></Fila>
    {p.estado === 'invitacion' ? <><T fuerte color={c.lila2}>Esperando que {p.invitado} acepte.</T>{!p.soy_quien_retira && <><T t="chico" color={c.suave}>{`Si no acepta, o termina la noche sin responder, el local te devuelve ${clp(p.total)} por el mismo medio.`}</T><Boton tono="texto" disabled={ocupado} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => correr(async () => { await rpc('retirar_invitacion', { p_pedido: p.id }); await recargar(); avisar({ texto: `Retiraste la invitación. El local te devuelve ${clp(p.total)}.` }); })}>Retirar la invitación</Boton></>}</> : paso < 0 ? <T color={c.alerta}>{p.estado === 'rechazado' ? 'Rechazado por la barra' : 'Anulado'}{p.motivo ? `: ${p.motivo.toLowerCase()}` : ''}.{p.reembolso === 'por_reembolsar' ? ' El reembolso está en curso.' : p.reembolso === 'reembolsado' ? ' Ya se devolvió el dinero.' : ''}</T>
      : paso === 3 ? <Fila><Icono n="listo" s={18} color={c.menta} /><T fuerte color={c.menta}>Retirado{p.likes_dados ? `, sumaste ${p.likes_dados} likes` : ''}</T></Fila>
      : <View style={{ gap: 8 }}><Fila style={{ gap: 5 }}>{[0, 1, 2].map((i) => <View key={i} style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: i <= paso ? c.menta : c.borde }} />)}</Fila><T fuerte>{TXT[paso]}</T></View>}
  </Caja>; };
  return <Pantalla titulo="Barra"><Cambio ops={[{ k: 'barra', t: 'Carta' }, { k: 'pedidos', t: 'Mis pedidos', n: curso.length }]} sel="pedidos" onSel={(k) => { if (k === 'barra') router.navigate('/barra'); }} />
    {pedidos.length === 0 && <View style={{ paddingTop: 40, gap: 14 }}><T t="gigante">Aún no pides nada</T><T color={c.suave}>Pide y paga desde la app. Te avisamos cuando esté listo para retirar sin fila.</T><Boton onPress={() => router.navigate('/barra')}>Ver la carta</Boton></View>}
    {curso.map((p) => (p.estado === 'pendiente_pago' ? <EnCaja key={p.id} p={p} /> : p.estado === 'invitacion' && p.soy_quien_retira ? <Invitacion key={p.id} p={p} /> : <View key={p.id} style={{ gap: 12 }}>{p.estado === 'listo' && p.soy_quien_retira && <Retiro p={p} />}{tarjeta(p)}</View>))}
    {antes.length > 0 && <><T t="sub">Anteriores</T>{antes.map(tarjeta)}</>}
  </Pantalla>;
}
