import { clp } from 'comun';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import QR from 'react-native-qrcode-svg';
import { Pedido, useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Chips, Fila, Pantalla, T } from '@/ui';
import type { Producto } from './barra';

const PASOS = ['pagado', 'preparando', 'listo', 'entregado'];
const TXT = ['Pagado', 'En preparación', 'Listo para retirar', 'Retirado'];

function Retiro({ p }: { p: Pedido }) {
  const [qr, setQr] = useState('');
  useEffect(() => { let v = true, t: ReturnType<typeof setTimeout>; const f = () => rpc<string>('qr_retiro', { p_pedido: p.id }).then((x) => v && setQr(x)).catch(() => { if (v) t = setTimeout(f, 3000); }); f(); return () => { v = false; clearTimeout(t); }; }, [p.id]);
  return <View style={{ backgroundColor: c.tinta, borderRadius: 18, padding: 18, alignItems: 'center', gap: 10 }}>
    {qr ? <View testID="qr-retiro" accessible accessibilityLabel="Código QR de retiro"><QR value={qr} size={200} backgroundColor={c.tinta} color={c.negro} ecl="M" /></View> : <View style={{ height: 200 }} />}
    <T t="gigante" color={c.negro}>#{p.codigo}</T><T fuerte color="#5B2A6B" style={{ textAlign: 'center' }}>Retira en {p.estacion} y muestra este código</T></View>;
}

function Invitacion({ p }: { p: Pedido }) {
  const { noche, recargar } = useDesvelo(); const { ocupado, correr } = useAccion(); const [ops, setOps] = useState<Producto[]>([]); const [sel, setSel] = useState(p.items[0].nombre); const local = noche?.local_id;
  useEffect(() => { if (local) rpc<{ productos: Producto[] }>('carta', { p_local: local }).then((x) => setOps(x.productos.filter((y) => y.disponible && y.precio <= p.total && !(y.con_alcohol && noche?.alcohol_bloqueado)))).catch(() => {}); }, [local, p.total, noche?.alcohol_bloqueado]);
  const responder = (si: boolean) => correr(async () => { await rpc('responder_invitacion', { p_pedido: p.id, p_acepta: si, p_producto: si ? ops.find((o) => o.nombre === sel)?.id ?? null : null }); await recargar(); });
  return <Caja style={{ borderColor: c.lila }}><T t="sub">{p.comprador} te invita: {p.items[0].nombre}</T><T t="chico" color={c.suave}>Puedes cambiarlo por otra cosa. Tú lo retiras directo de la barra con tu código.</T>
    <Chips etiqueta="Qué quieres" ops={[...new Set([p.items[0].nombre, ...ops.map((o) => o.nombre)])]} sel={[sel]} onSel={setSel} />
    <Boton disabled={ocupado} onPress={() => responder(true)}>{`Aceptar: ${sel}`}</Boton><Boton tono="texto" disabled={ocupado} onPress={() => responder(false)}>No, gracias</Boton></Caja>;
}

export default function Pedidos() {
  const { pedidos } = useDesvelo();
  return <Pantalla><T t="titulo">Tus pedidos</T>
    {pedidos.length === 0 && <><T color={c.suave}>Aún no pides nada. Pide y paga desde la app, y te avisamos cuando esté listo para retirar sin fila.</T><Boton onPress={() => router.navigate('/barra')}>Ver la carta</Boton></>}
    {pedidos.map((p) => { if (p.estado === 'invitacion' && p.soy_quien_retira) return <Invitacion key={p.id} p={p} />; const paso = PASOS.indexOf(p.estado); return <View key={p.id} style={{ gap: 10 }}>
      {p.estado === 'listo' && p.soy_quien_retira && <Retiro p={p} />}
      <Caja><Fila style={{ justifyContent: 'space-between' }}><T t="sub">Pedido #{p.codigo}</T><T t="chico" color={c.suave}>{p.es_invitacion && p.soy_quien_retira ? `Invita ${p.comprador ?? 'alguien'}` : clp(p.total)}</T></Fila>
        <T t="chico" color={c.claro}>{p.items.map((i) => `${i.cantidad} ${i.nombre}`).join(' · ')}{p.es_invitacion && !p.soy_quien_retira ? ` · para ${p.invitado}` : ''}</T>
        {p.estado === 'invitacion' ? <T t="chico" color={c.lila2}>Esperando que {p.invitado} acepte.</T> : paso < 0 ? <T t="chico" color={c.alerta}>{p.estado === 'rechazado' ? 'Rechazado por la barra' : 'Anulado'}{p.motivo ? `: ${p.motivo.toLowerCase()}` : ''}.{p.reembolso === 'por_reembolsar' ? ' El reembolso está en curso.' : p.reembolso === 'reembolsado' ? ' Ya se devolvió el dinero.' : ''}</T>
          : paso === 3 ? <T t="chico" color={c.menta}>Retirado{p.likes_dados ? ` · sumaste ${p.likes_dados} likes` : ''}</T>
          : TXT.map((t, i) => <Fila key={t}><View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: i <= paso ? c.menta : '#4A4060', backgroundColor: i <= paso ? c.menta : 'transparent' }} /><T t="chico" fuerte color={i <= paso ? c.tinta : '#9C94AE'}>{t}</T></Fila>)}
      </Caja></View>; })}
  </Pantalla>;
}
