import { clp, fecha, hora } from 'comun';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useDesvelo } from '@/lib/datos';
import { elegirLocal } from '@/lib/local';
import { mensaje, rpc } from '@/lib/sb';
import { Boton, c, Caja, Luna, Pantalla, T } from '@/ui';

type Info = { codigo: string; nombre: string; direccion: string | null; noches: { id: string; nombre: string; abre: string; cierra: string; precio: number }[] };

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
  if (info === undefined) return <View style={{ flex: 1, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.lila} size="large" /></View>;
  if (!info) return <Pantalla sinCabecera><View style={{ gap: 12, paddingTop: 72 }}><Luna s={44} /><T t="titulo">Este código no es de ningún local</T><T color={c.suave}>Escanea otra vez el QR del afiche o pide ayuda en recepción.</T></View><Boton tono="linea" onPress={() => router.replace('/')}>Ver todas las noches</Boton></Pantalla>;

  const abierta = (n: Info['noches'][number]) => new Date(n.abre).getTime() <= Date.now();
  return <Pantalla sinCabecera pie={<View style={{ padding: 16, gap: 8, borderTopWidth: 1, borderColor: c.linea }}>
      <Boton tono="coral" onPress={() => router.push('/ingresar')}>Continuar con mi teléfono</Boton>
      <T t="chico" color={c.suave} style={{ textAlign: 'center' }}>Sin descargar nada. Solo para mayores de 18 años.</T></View>}>
    <View style={{ gap: 10, paddingTop: 48 }}><Luna s={44} /><T t="gigante">{info.nombre}</T>{info.direccion && <T color={c.suave}>{info.direccion}</T>}</View>
    {info.noches.map((n) => <Caja key={n.id}><T t="chico" fuerte color={abierta(n) ? c.menta : c.suave}>{abierta(n) ? 'Abierto ahora' : fecha(n.abre)}</T><T t="titulo">{n.nombre}</T>
      <T t="chico" color={c.suave}>{hora(n.abre)} a {hora(n.cierra)} · {n.precio ? `Entrada ${clp(n.precio)}` : 'Entrada liberada'}</T></Caja>)}
    {!info.noches.length && <Caja><T fuerte>Todavía no hay noches publicadas</T><T t="chico" color={c.suave}>Puedes crear tu perfil ahora y volver cuando el local abra la próxima.</T></Caja>}
    <Caja><T fuerte>Qué puedes hacer aquí</T><T t="chico" color={c.suave}>Obtener tu entrada, pedir en la barra sin hacer fila y conocer a la gente que está esta noche en el local.</T></Caja>
  </Pantalla>;
}
