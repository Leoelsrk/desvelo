import { hora, rompehielos } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc, sb } from '@/lib/sb';
import { Boton, c, Caja, Icono, Pantalla, Retrato, T } from '@/ui';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { matches, perfil, uid, recargar, aviso, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const m = matches.find((x) => x.id === id); const [msj, setMsj] = useState<{ id: number; de: string; texto: string; creado: string }[]>([]); const [texto, setTexto] = useState('');
  const cargar = useCallback(async () => { const { data } = await sb.from('mensajes').select('id,de,texto,creado').eq('match_id', id).order('id', { ascending: false }).limit(100); if (data) setMsj(data); }, [id]);
  useEffect(() => { if (aviso?.ir === `/chat/${id}`) avisar(null); }, [aviso, avisar, id]); // el mensaje ya se ve aquí
  useEffect(() => { cargar(); }, [cargar, m?.ultimo?.creado]);
  if (!m) return <Pantalla volver><T>Este chat ya no está disponible.</T></Pantalla>;
  const enviar = () => correr(async () => { await rpc('enviar_mensaje', { p_match: id, p_texto: texto }); setTexto(''); await cargar(); recargar(); });
  const p = m.persona, listo = !ocupado && !!texto.trim();
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Pantalla volver alFinal
    titulo={<Pressable accessibilityRole="button" accessibilityLabel="Ver match" onPress={() => router.push(`/match/${id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flexShrink: 1 }}><Retrato p={p} style={{ width: 44, height: 44, borderRadius: 22 }} /><View style={{ flexShrink: 1 }}><T t="sub" unaLinea>{p.nombre}</T><T t="chico" color={c.suave} unaLinea>{p.disponibilidad}</T></View></Pressable>}
    pie={<View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end', padding: 12 }}><TextInput accessibilityLabel="Escribe un mensaje" placeholder="Escribe un mensaje" placeholderTextColor="#8F86A6" value={texto} onChangeText={setTexto} maxLength={500} onSubmitEditing={() => { if (listo) enviar(); }} submitBehavior="submit" returnKeyType="send" style={{ flex: 1, minWidth: 0, minHeight: 50, borderRadius: 25, backgroundColor: c.panel2, color: c.tinta, paddingHorizontal: 18, fontSize: 16, fontFamily: 'Inter_400Regular' }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Enviar" disabled={!listo} onPress={enviar} style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: c.coral, opacity: listo ? 1 : 0.35, alignItems: 'center', justifyContent: 'center' }}><Icono n="enviar" color={c.negro} /></Pressable></View>}>
    <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}><T t="chico" color={c.suave} style={{ textAlign: 'center' }}>Hicieron match a las {hora(m.creado)}. El chat se cierra a las {hora(m.chat_hasta)} del día siguiente.</T><Boton tono="texto" style={{ minHeight: 40 }} onPress={() => router.push({ pathname: '/ayuda', params: { user: p.user_id, nombre: p.nombre } })}>{`Bloquear o denunciar a ${p.nombre}`}</Boton></View>
    <View style={{ gap: 5 }}>{[...msj].reverse().map((x, i, todos) => { const mio = x.de === uid, fin = todos[i + 1]?.de !== x.de; return <View key={x.id} style={{ alignSelf: mio ? 'flex-end' : 'flex-start', maxWidth: '80%', marginBottom: fin ? 8 : 0 }}><View style={{ backgroundColor: mio ? c.lila : c.panel2, borderRadius: 22, ...(fin && { [mio ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 6 }), paddingVertical: 11, paddingHorizontal: 16 }}><T color={mio ? c.negro : c.tinta} style={{ fontSize: 16 }}>{x.texto}</T></View>{fin && <T t="chico" color={c.suave} style={{ textAlign: mio ? 'right' : 'left', paddingHorizontal: 8, fontSize: 12 }}>{hora(x.creado)}</T>}</View>; })}</View>
    {!msj.length && <Caja style={{ backgroundColor: c.lilaFondo }}><T fuerte color={c.lila}>Para romper el hielo</T><T>{perfil ? rompehielos(perfil, p) : ''}</T></Caja>}
  </Pantalla></KeyboardAvoidingView>;
}
