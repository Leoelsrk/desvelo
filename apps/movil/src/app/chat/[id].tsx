import { hora, rompehielos } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc, sb } from '@/lib/sb';
import { Boton, c, Caja, Icono, Pantalla, Retrato, T } from '@/ui';
import { Baile, Mensaje, Terminar, Zonas } from '@/ui/chat';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { matches, noche, perfil, uid, recargar, aviso, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const m = matches.find((x) => x.id === id); const [msj, setMsj] = useState<Mensaje[]>([]); const [texto, setTexto] = useState(''), [zona, setZona] = useState(false);
  const cargar = useCallback(async () => { const { data } = await sb.from('mensajes').select('id,de,texto,creado,tipo').eq('match_id', id).order('id', { ascending: false }).limit(100); if (data) setMsj(data as Mensaje[]); }, [id]);
  useEffect(() => { if (aviso?.ir === `/chat/${id}`) avisar(null); }, [aviso, avisar, id]); // el mensaje ya se ve aquí
  useEffect(() => { cargar(); }, [cargar, m?.ultimo?.creado]);
  if (!m) return <Pantalla volver><T>Este chat ya no está disponible.</T></Pantalla>;
  const enviar = () => correr(async () => { await rpc('enviar_mensaje', { p_match: id, p_texto: texto }); setTexto(''); await cargar(); recargar(); });
  const bailar = (si?: boolean) => correr(async () => { await rpc('bailar', { p_match: id, p_respuesta: si ?? null }); await cargar(); recargar(); });
  const bailes = msj.filter((x) => x.tipo !== 'texto'), aqui = m.noche_vigente && noche?.adentro && noche.noche_id === m.noche_id, recibe = !m.persona.disponibilidad.startsWith('No disponible') && !m.persona.invitar.includes('Hoy no, gracias'), corto = { flex: 1, minHeight: 44, paddingHorizontal: 6 }, puedeBailar = aqui && !m.terminado && bailes[0]?.tipo !== 'baile' && !bailes.some((x) => x.tipo === 'baile_no' && x.de !== uid) && recibe;
  const p = m.persona, listo = !ocupado && !!texto.trim();
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Pantalla volver alFinal
    titulo={<Pressable accessibilityRole="button" accessibilityLabel="Ver match" onPress={() => router.push(`/match/${id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flexShrink: 1 }}><Retrato p={p} style={{ width: 44, height: 44, borderRadius: 22 }} /><View style={{ flexShrink: 1 }}><T t="sub" unaLinea>{p.nombre}</T><T t="chico" color={c.suave} unaLinea>{p.disponibilidad}</T></View></Pressable>}
    pie={m.terminado ? <View style={{ padding: 18 }}><T color={c.suave} style={{ textAlign: 'center' }}>{p.nombre} terminó este chat. Ya no se pueden enviar mensajes.</T></View> : <View>{aqui && zona && <View style={{ marginHorizontal: 12, marginBottom: 8 }}><Zonas m={m} /></View>}
      {aqui && !zona && (m.mi_zona || m.su_zona) && <T t="chico" color={c.menta} style={{ textAlign: 'center', paddingHorizontal: 18, paddingBottom: 6 }}>{[m.su_zona && `${p.nombre} propone ${m.su_zona}`, m.mi_zona && `Tú propones ${m.mi_zona}`].filter(Boolean).join('. ')}.</T>}
      {aqui && <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 12 }}>{puedeBailar && <Boton tono="linea" style={corto} disabled={ocupado} onPress={() => bailar()}>¿Bailamos?</Boton>}{recibe && <Boton tono="linea" style={corto} onPress={() => router.navigate({ pathname: '/barra', params: { match: id } })}>Invitar algo</Boton>}<Boton tono="linea" style={corto} etiqueta={zona ? 'Listo' : 'Dónde nos vemos'} onPress={() => setZona(!zona)}>{zona ? 'Listo' : '¿Dónde?'}</Boton></View>}<View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end', padding: 12 }}><TextInput accessibilityLabel="Escribe un mensaje" placeholder="Escribe un mensaje" placeholderTextColor="#8F86A6" value={texto} onChangeText={setTexto} maxLength={500} onSubmitEditing={() => { if (listo) enviar(); }} submitBehavior="submit" returnKeyType="send" style={{ flex: 1, minWidth: 0, minHeight: 50, borderRadius: 25, backgroundColor: c.panel2, color: c.tinta, paddingHorizontal: 18, fontSize: 16, fontFamily: 'Inter_400Regular' }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Enviar" disabled={!listo} onPress={enviar} style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: c.coral, opacity: listo ? 1 : 0.35, alignItems: 'center', justifyContent: 'center' }}><Icono n="enviar" color={c.negro} /></Pressable></View></View>}>
    <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}><T t="chico" color={c.suave} style={{ textAlign: 'center' }}>Hicieron match a las {hora(m.creado)}. El chat se cierra a las {hora(m.chat_hasta)} del día siguiente.</T></View>
    <View style={{ gap: 5 }}>{[...msj].reverse().map((x, i, todos) => { const mio = x.de === uid; if (x.tipo !== 'texto') return <Baile key={x.id} m={x} mio={mio} nombre={p.nombre} abierto={x.id === bailes[0]?.id && !m.terminado} responder={(si) => { if (!ocupado) bailar(si); }} />; const fin = todos[i + 1]?.de !== x.de; return <View key={x.id} style={{ alignSelf: mio ? 'flex-end' : 'flex-start', maxWidth: '80%', marginBottom: fin ? 8 : 0 }}><View style={{ backgroundColor: mio ? c.lila : c.panel2, borderRadius: 22, ...(fin && { [mio ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 6 }), paddingVertical: 11, paddingHorizontal: 16 }}><T color={mio ? c.negro : c.tinta} style={{ fontSize: 16 }}>{x.texto}</T></View>{fin && <T t="chico" color={c.suave} style={{ textAlign: mio ? 'right' : 'left', paddingHorizontal: 8, fontSize: 12 }}>{hora(x.creado)}</T>}</View>; })}</View>
    {!m.terminado && msj.length > 0 && <Terminar m={m} />}
    {!msj.length && <Caja style={{ backgroundColor: c.lilaFondo }}><T fuerte color={c.lila}>Para romper el hielo</T><T>{perfil ? rompehielos(perfil, p) : ''}</T></Caja>}
  </Pantalla></KeyboardAvoidingView>;
}
