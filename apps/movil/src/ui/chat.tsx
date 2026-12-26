import { hora } from 'comun';
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Match, useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Chips, Fila, Icono, T } from '@/ui';

export type Mensaje = { id: number; de: string; texto: string; creado: string; tipo: 'texto' | 'baile' | 'baile_si' | 'baile_no' };

/** «¿Bailamos?» se responde con un toque. Decir que no también es fácil. */
export function Baile({ m, mio, abierto, nombre, responder }: { m: Mensaje; mio: boolean; abierto: boolean; nombre: string; responder: (si: boolean) => void }) {
  if (m.tipo !== 'baile') return <Caja style={{ alignItems: 'center', gap: 2, backgroundColor: m.tipo === 'baile_si' ? '#143B33' : c.panel, marginVertical: 6 }}><T t="sub" color={m.tipo === 'baile_si' ? c.menta : c.claro} style={{ textAlign: 'center' }}>{mio ? 'Respondiste' : nombre}: {m.texto}</T><T t="chico" color={c.suave}>{hora(m.creado)}</T></Caja>;
  return <Caja style={{ backgroundColor: '#3A2A78', marginVertical: 6 }}><T t="titulo">{m.texto}</T><T color={c.lila2}>{mio ? (abierto ? `Esperando la respuesta de ${nombre}.` : 'Invitaste a bailar.') : `${nombre} te invita a bailar.`}</T>
    {!mio && abierto && <Fila style={{ gap: 10 }}><Boton style={{ flex: 1 }} onPress={() => responder(true)}>¡Vamos!</Boton><Boton tono="linea" style={{ flex: 1 }} onPress={() => responder(false)}>Ahora no</Boton></Fila>}</Caja>;
}

/** Un punto de encuentro, elegido entre las zonas del local. Se ve en el match y en el chat. */
export function Zonas({ m }: { m: Match }) {
  const { noche, recargar } = useDesvelo(), { correr } = useAccion(), zonas = noche?.zonas ?? [], p = m.persona;
  return <Caja><Fila><Icono n="lugar" color={c.lila} /><T t="sub">¿Dónde se encuentran?</T></Fila><Chips etiqueta="Zona de encuentro" ops={zonas.map((z) => z.nombre)} sel={m.mi_zona ? [m.mi_zona] : []} onSel={(o) => correr(async () => { await rpc('elegir_zona', { p_match: m.id, p_zona: o === m.mi_zona ? null : zonas.find((z) => z.nombre === o)!.id }); await recargar(); })} />
    <T t="chico" color={m.su_zona ? c.menta : c.suave}>{m.su_zona ? `${p.nombre} propone: ${m.su_zona}.` : `${p.nombre} verá la zona que elijas. Nunca compartimos tu ubicación exacta.`}</T></Caja>;
}

const DESPEDIDAS = ['Fue bueno conversar. Voy a seguir la noche con mi grupo.', 'Gracias, pero no me siento en onda para seguir. ¡Que lo pases bien!'];
/** Una salida amable, que no es bloquear ni denunciar. */
export function Terminar({ m }: { m: Match }) {
  const { recargar, avisar } = useDesvelo(), { ocupado, correr } = useAccion(), [ver, setVer] = useState(false), p = m.persona;
  const fin = (t: string | null) => correr(async () => { await rpc('terminar_chat', { p_match: m.id, p_despedida: t }); router.dismissTo('/chats'); await recargar(); avisar({ texto: `Terminaste el chat con ${p.nombre}.` }); });
  if (!ver) return <Boton tono="texto" style={{ minHeight: 44 }} onPress={() => setVer(true)}>Terminar este chat</Boton>;
  return <Caja style={{ gap: 12 }}><View style={{ gap: 4 }}><T t="sub">¿Cómo te despides de {p.nombre}?</T><T color={c.suave}>El chat se cierra para los dos y no se vuelven a ver en Explorar.</T></View>
    {DESPEDIDAS.map((t) => <Boton key={t} tono="linea" disabled={ocupado} onPress={() => fin(t)}>{t}</Boton>)}<Boton tono="linea" disabled={ocupado} onPress={() => fin(null)}>Cerrar sin decir nada</Boton><Boton tono="texto" onPress={() => setVer(false)}>Seguir conversando</Boton>
    <View style={{ height: 1, backgroundColor: c.linea }} /><T t="chico" color={c.suave}>¿Te hizo sentir mal?</T><Boton tono="texto" onPress={() => router.push({ pathname: '/ayuda', params: { user: p.user_id, nombre: p.nombre } })}>{`Bloquear o denunciar a ${p.nombre}`}</Boton></Caja>;
}
