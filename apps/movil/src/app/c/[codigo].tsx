import { fecha, hora } from 'comun';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useDesvelo } from '@/lib/datos';
import { beneficio, Codigo } from '@/lib/codigos';
import { elegirLocal, guardarCodigo } from '@/lib/local';
import { mensaje, rpc } from '@/lib/sb';
import { Boton, c, Cargando, Luna, Pantalla, Portada, Sombra, T } from '@/ui';

/** Llegada desde un QR o enlace de cortesía, descuento o difusión. El beneficio se canjea en la entrada, ya con la cuenta creada. */
export default function LlegadaCodigo() {
  const { codigo } = useLocalSearchParams<{ codigo: string }>(); const { uid } = useDesvelo();
  const [k, setK] = useState<Codigo | null | undefined>(undefined); const [error, setError] = useState('');
  const cargar = useCallback(() => {
    setError('');
    rpc<Codigo | null>('ver_codigo', { p_codigo: codigo }).then((x) => { if (x) { elegirLocal({ codigo: x.local.codigo, nombre: x.local.nombre }); if (x.estado === 'ok') guardarCodigo(x.codigo); } setK(x); }).catch((e) => setError(mensaje(e)));
  }, [codigo]);
  useEffect(cargar, [cargar]);

  if (error) return <Pantalla sinCabecera><View style={{ gap: 12, paddingTop: 72 }}><Luna s={44} /><T t="titulo">No pudimos abrir este código</T><T color={c.suave}>{error}</T></View><Boton onPress={cargar}>Reintentar</Boton></Pantalla>;
  if (k === undefined) return <View style={{ flex: 1, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center' }}><Cargando /></View>;
  const pide = k?.tipo === 'enlace' && !!k.noche?.acceso && k.noche.acceso !== 'abierto' && k.estado === 'ok';
  if (k && uid && (k.estado === 'ok' || k.tipo === 'enlace')) return <Redirect href="/" />;
  if (k?.tipo === 'enlace' && !pide) return <Redirect href={{ pathname: '/l/[codigo]', params: { codigo: k.local.codigo } }} />;
  if (!k || k.estado !== 'ok') return <Pantalla sinCabecera><View style={{ gap: 12, paddingTop: 72 }}><Luna s={44} /><T t="titulo">{!k ? 'Este código no existe' : k.estado === 'agotado' ? (k.tipo === 'boleto' ? 'Esta entrada ya está en otro teléfono' : 'Este código ya se usó') : 'Este código ya venció'}</T><T color={c.suave}>{!k ? 'Revisa el enlace o pide otro a quien te lo envió.' : k.tipo === 'boleto' && k.estado === 'agotado' ? 'Si la compraste tú, habla con la caja o con la puerta del local.' : k.estado === 'agotado' ? 'Ya lo canjearon todas las personas que podían. Igual puedes comprar tu entrada.' : 'Igual puedes ver las próximas noches del local.'}</T></View><Boton tono="linea" onPress={() => router.replace(k && !uid ? { pathname: '/l/[codigo]', params: { codigo: k.local.codigo } } : '/')}>Ver las noches</Boton></Pantalla>;
  return <Pantalla sinCabecera pie={<View style={{ padding: 18, paddingTop: 10, gap: 10 }}><Boton tono="coral" onPress={() => router.push('/ingresar')}>{pide ? 'Pedir acceso con mi teléfono' : 'Usar con mi teléfono'}</Boton><T t="chico" color={c.suave} style={{ textAlign: 'center' }}>Sin descargar nada. Solo para mayores de {Math.max(18, k.formato?.edad ?? 18)} años.</T></View>}>
    <View style={{ minHeight: 420, marginHorizontal: -18, marginTop: -10, justifyContent: 'flex-end' }}><Portada clave={k.noche?.nombre ?? k.local.nombre} ruta={k.noche?.imagen} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra alto="90%" fuerza={1} />
      <View style={{ paddingHorizontal: 18, gap: 6 }}><T fuerte color={c.menta}>{pide ? 'Evento privado' : k.tipo === 'boleto' ? 'Tu entrada ya está pagada' : beneficio(k)}</T><T t="gigante" style={{ fontSize: 44, lineHeight: 45 }}>{k.noche?.nombre ?? k.local.nombre}</T><T color={c.claro}>{k.noche ? `${k.local.nombre}, ${fecha(k.noche.abre, k.formato)}, de ${hora(k.noche.abre, k.formato)} a ${hora(k.noche.cierra, k.formato)}${k.noche.zona ? `. ${k.noche.zona}` : ''}` : k.local.direccion}</T></View></View>
    {!!k.noche?.descripcion && <T color={c.claro}>{k.noche.descripcion}</T>}
    <T color={c.suave}>{pide ? 'Ingresa con tu teléfono y pide acceso. El local revisa cada solicitud y te responde en la misma página.' : k.dos ? 'Ingresa con tu teléfono y tu entrada queda lista. En la puerta igual revisan tu documento.' : k.tipo === 'boleto' ? 'Pásala a tu teléfono para ver quién está, hacer match y pedir en la barra sin fila. En la puerta igual revisan tu documento.' : k.tipo === 'cortesia' ? 'Ingresa con tu teléfono y tu entrada queda lista, sin pagar. En la puerta igual revisan tu documento.' : k.aplica === 'entrada' ? 'Ingresa con tu teléfono y el descuento se aplica solo al comprar tu entrada.' : 'Ingresa con tu teléfono y el descuento se aplica solo en la carta, durante toda esa noche.'}</T>
  </Pantalla>;
}
