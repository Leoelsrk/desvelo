import { hora } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc, sb } from '@/lib/sb';
import { Boton, c, Campo, Fila, Pantalla, T } from '@/ui';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { matches, uid, recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const m = matches.find((x) => x.id === id); const [msj, setMsj] = useState<{ id: number; de: string; texto: string; creado: string }[]>([]); const [texto, setTexto] = useState('');
  const cargar = useCallback(async () => { const { data } = await sb.from('mensajes').select('id,de,texto,creado').eq('match_id', id).order('id', { ascending: false }).limit(100); if (data) setMsj(data); }, [id]);
  useEffect(() => { cargar(); }, [cargar, m?.ultimo?.creado]);
  if (!m) return <Pantalla volver><T>Este chat ya no está disponible.</T></Pantalla>;
  const enviar = () => correr(async () => { await rpc('enviar_mensaje', { p_match: id, p_texto: texto }); setTexto(''); await cargar(); recargar(); });
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Pantalla volver pie={<View style={{ padding: 12, borderTopWidth: 1, borderColor: c.linea }}><Fila style={{ alignItems: 'flex-end' }}><Campo etiqueta="Escribe un mensaje" style={{ flex: 1 }} value={texto} onChangeText={setTexto} maxLength={500} onSubmitEditing={enviar} submitBehavior="submit" returnKeyType="send" /><Boton disabled={ocupado || !texto.trim()} onPress={enviar}>Enviar</Boton></Fila></View>}>
    <Fila style={{ justifyContent: 'space-between' }}><T t="titulo">{m.persona.nombre}</T><Boton tono="texto" onPress={() => router.push(`/match/${id}`)}>Ver match</Boton></Fila>
    <T t="chico" color={c.suave}>Este chat se cierra a las {hora(m.chat_hasta)} del día siguiente a la noche.</T>
    {[...msj].reverse().map((x) => { const mio = x.de === uid; return <View key={x.id} style={{ alignSelf: mio ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: mio ? c.lila : c.panel2, borderRadius: 16, [mio ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 4, paddingVertical: 9, paddingHorizontal: 12 }}><T color={mio ? c.negro : c.tinta}>{x.texto}</T></View>; })}
    <Boton tono="texto" onPress={() => router.push({ pathname: '/ayuda', params: { user: m.persona.user_id, nombre: m.persona.nombre } })}>Bloquear o denunciar a {m.persona.nombre}</Boton>
  </Pantalla></KeyboardAvoidingView>;
}
