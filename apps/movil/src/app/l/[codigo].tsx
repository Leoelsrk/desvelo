import { clp, fecha, Formato, hora } from 'comun';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { useDesvelo } from '@/lib/datos';
import { elegirLocal } from '@/lib/local';
import { mensaje, rpc } from '@/lib/sb';
import { Boton, c, Caja, Cargando, Fila, Icono, Luna, NombreIcono, Pantalla, Portada, Sombra, T } from '@/ui';

type Info = { formato?: Formato; codigo: string; nombre: string; direccion: string | null; instagram: string | null; noches: { imagen: string | null; descripcion: string; id: string; nombre: string; abre: string; cierra: string; precio: number; acceso: string; zona: string | null }[] };

/** Llegada desde el QR del local. Se ve sin cuenta; con sesión iniciada pasa directo a la entrada. */
export default function Llegada() {
  const { codigo } = useLocalSearchParams<{ codigo: string }>(); const { uid } = useDesvelo();
  const [info, setInfo] = useState<Info | null | undefined>(undefined); const [error, setError] = useState('');
  const cargar = useCallback(() => {
    setError('');
    rpc<Info | null>('local_por_codigo', { p_codigo: codigo }).then((i) => { if (i) elegirLocal({ codigo: i.codigo, nombre: i.nombre }); setInfo(i); }).catch((e) => setError(mensaje(e)));
  }, [codigo]);
  useEffect(cargar, [cargar]);

  if (info && uid) return <Redirect href="/" />;
  if (error) return <Pantalla sinCabecera><View style={{ gap: 12, paddingTop: 72 }}><Luna s={44} /><T t="titulo">No pudimos abrir este local</T><T color={c.suave}>{error}</T></View><Boton onPress={cargar}>Reintentar</Boton></Pantalla>;
  if (info === undefined) return <View style={{ flex: 1, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center' }}><Cargando /></View>;
  if (!info) return <Pantalla sinCabecera><View style={{ gap: 12, paddingTop: 72 }}><Luna s={44} /><T t="titulo">Este código no es de ningún local</T><T color={c.suave}>Escanea otra vez el QR del afiche o pide ayuda en recepción.</T></View><Boton tono="linea" onPress={() => router.replace('/')}>Ver todas las noches</Boton></Pantalla>;

  const abierta = (n: Info['noches'][number]) => new Date(n.abre).getTime() <= Date.now();
  const puedes: [NombreIcono, string, string][] = [['qr', 'Entra con tu código', 'Compras tu entrada y la muestras en la puerta.'], ['explorar', 'Conoce a quien está aquí', 'Solo personas dentro del local, con edad verificada.'], ['barra', 'Pide sin hacer fila', 'Pagas en la app y te avisa cuando está listo.']];
  return <Pantalla sinCabecera pie={<View style={{ padding: 18, paddingTop: 10, gap: 10 }}>
      <Boton tono="coral" onPress={() => router.push('/ingresar')}>Continuar con mi teléfono</Boton>
      <T t="chico" color={c.suave} style={{ textAlign: 'center' }}>Sin descargar nada. Solo para mayores de {Math.max(18, info.formato?.edad ?? 18)} años.</T></View>}>
    <View style={{ minHeight: 330, marginHorizontal: -18, marginTop: -10, justifyContent: 'flex-end' }}><Portada ruta={info.noches[0]?.imagen} clave={info.noches[0]?.nombre ?? info.nombre} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra alto="86%" fuerza={1} />
      <View style={{ paddingHorizontal: 18, gap: 4 }}><T t="gigante" style={{ fontSize: 48, lineHeight: 48 }}>{info.nombre}</T>{info.direccion && <T color={c.claro}>{info.direccion}</T>}</View></View>
    {info.noches.map((n) => <Fila key={n.id} style={{ justifyContent: 'space-between', gap: 14 }}><View style={{ flex: 1 }}><T t="sub">{n.nombre}</T><T color={abierta(n) ? c.menta : c.suave}>{abierta(n) ? `Abierto ahora, hasta las ${hora(n.cierra, info.formato)}` : `${fecha(n.abre, info.formato)}, de ${hora(n.abre, info.formato)} a ${hora(n.cierra, info.formato)}`}</T>{!!n.descripcion && <T t="chico" color={c.suave}>{n.descripcion}</T>}{n.acceso !== 'abierto' && <T t="chico" color={c.suave}>{n.zona ? `${n.zona}. ` : ''}Se pide acceso y el local responde.</T>}</View><T t="sub">{n.acceso !== 'abierto' ? 'Privado' : n.precio ? clp(n.precio, info.formato) : 'Liberada'}</T></Fila>)}
    {!info.noches.length && <Caja><T fuerte>Todavía no hay noches publicadas</T><T color={c.suave}>Puedes crear tu perfil ahora y volver cuando el local abra la próxima.</T></Caja>}
    <Caja style={{ gap: 18 }}>{puedes.map(([i, t, d]) => <Fila key={t} style={{ gap: 14 }}><Icono n={i} s={28} color={c.lila} /><View style={{ flex: 1 }}><T fuerte>{t}</T><T color={c.suave}>{d}</T></View></Fila>)}</Caja>
    {info.instagram && <Boton tono="linea" onPress={() => Linking.openURL(`https://www.instagram.com/${info.instagram}/`)}>{`Instagram de ${info.nombre}`}</Boton>}
  </Pantalla>;
}
