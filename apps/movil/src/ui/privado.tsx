import { clp, type Formato } from 'comun';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { type Noche, useAccion, useDesvelo } from '@/lib/datos';
import { compartirEnlace, enlaceDe, type Muestra } from '@/lib/privado';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Campo, Fila, Icono, T } from '@/ui';

const MODOS: [Muestra, string, string][] = [['nada', 'No aparecer', 'Nadie te ve y tú tampoco ves a nadie.'], ['perfil', 'Aparecer sin fotos', 'Se ve tu nombre, tu edad y tus gustos. Tus fotos, solo si hay match.'], ['fotos', 'Aparecer con mis fotos', 'Te ven las personas que también eligieron aparecer.']];
/** Noche discreta: cada persona decide si aparece y qué se ve. Lo puede cambiar cuando quiera. */
export function ComoAparecer({ n }: { n: Noche }) {
  const { recargar } = useDesvelo(), { ocupado, correr } = useAccion();
  return <View accessibilityRole="radiogroup" style={{ gap: 10 }}>{MODOS.map(([k, t, d]) => { const si = n.muestra === k; return <Pressable key={k} accessibilityRole="radio" accessibilityLabel={t} accessibilityState={{ checked: si }} aria-checked={si} disabled={ocupado} onPress={() => correr(async () => { await rpc('aparecer', { p_como: k }); await recargar(); })}
    style={{ flexDirection: 'row', gap: 14, alignItems: 'center', borderRadius: 18, padding: 16, borderWidth: 2, borderColor: si ? c.lila : c.borde, backgroundColor: si ? c.lilaFondo : c.panel }}><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: si ? c.lila2 : c.suave, alignItems: 'center', justifyContent: 'center' }}>{si && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.lila2 }} />}</View><View style={{ flex: 1 }}><T t="sub">{t}</T><T color={c.suave}>{d}</T></View></Pressable>; })}</View>;
}

/** La otra entrada de quien compró para dos. */
export function EntradaDos({ n }: { n: Pick<Noche, 'dos' | 'noche' | 'discreta'> }) {
  const { avisar } = useDesvelo(), { ocupado, correr } = useAccion(); if (!n.dos) return null; const enlace = enlaceDe(n.dos.codigo);
  if (n.dos.nombre) return <Fila style={{ gap: 14 }}><Icono n="listo" color={c.menta} /><T fuerte style={{ flex: 1 }}>{n.dos.nombre} ya tiene la entrada de tu acompañante.</T></Fila>;
  return <Caja style={{ gap: 12 }}><T t="sub">Envía la otra entrada</T><T color={c.suave}>Tu compra es para dos. Quien te acompaña abre este enlace, ingresa con su teléfono y queda con la suya. Sirve una sola vez.</T><Boton icono="enviar" disabled={ocupado} onPress={() => correr(async () => { const x = await compartirEnlace(n.discreta ? 'Aquí está tu entrada para acompañarme:' : `Vamos a ${n.noche}. Aquí está tu entrada:`, enlace); if (x) avisar({ texto: x }); })}>Compartir entrada</Boton><T t="chico" color={c.suave} style={{ userSelect: 'text' } as object}>{enlace.replace(/^https?:\/\//, '')}</T></Caja>;
}

/** Pedir acceso a un evento privado y ver qué respondió el local. */
export function PedirAcceso({ noche, estado, listo }: { noche: string; estado: 'pendiente' | 'aprobada' | 'rechazada' | null; listo: () => Promise<void> }) {
  const [abre, setAbre] = useState(false), [t, setT] = useState(''), { ocupado, correr } = useAccion();
  if (estado === 'rechazada') return <T fuerte color={c.suave}>El local no aprobó tu solicitud para este evento.</T>;
  if (estado === 'pendiente') return <Fila style={{ gap: 12, alignItems: 'flex-start' }}><Icono n="info" color={c.lila2} /><View style={{ flex: 1 }}><T fuerte>Pediste acceso</T><T color={c.suave}>El local revisa cada solicitud. Cuando te apruebe, aquí aparece tu entrada.</T><Boton tono="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} disabled={ocupado} onPress={() => correr(async () => { await rpc('retirar_acceso', { p_noche: noche }); await listo(); })}>Retirar mi solicitud</Boton></View></Fila>;
  if (!abre) return <Boton tono="coral" onPress={() => setAbre(true)}>Pedir acceso</Boton>;
  return <View style={{ gap: 12 }}><Campo etiqueta="Cuéntale al local quién eres (opcional)" value={t} onChangeText={setT} maxLength={300} multiline placeholder="Con quién vienes, quién te invitó o tu Instagram" /><T t="chico" color={c.suave}>El local ve tu nombre, tu edad y lo que escribas aquí. No ve tus fotos.</T><Boton tono="coral" disabled={ocupado} onPress={() => correr(async () => { await rpc('pedir_acceso', { p_noche: noche, p_mensaje: t }); await listo(); })}>Enviar solicitud</Boton></View>;
}

/** Una entrada o la de dos, cuando el local la ofrece. */
export function UnaODos({ una, dos, para, elegir, formato }: { una: number; dos: number; para: boolean; elegir: (d: boolean) => void; formato?: Formato }) {
  return <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>{([[false, 'Para mí', una], [true, 'Para dos', dos]] as const).map(([k, t, p]) => <Pressable key={t} accessibilityRole="radio" accessibilityLabel={`${t}, ${p ? clp(p, formato) : 'sin pagar'}`} accessibilityState={{ checked: para === k }} aria-checked={para === k} onPress={() => elegir(k)} style={{ flex: 1, minHeight: 64, justifyContent: 'center', borderRadius: 16, paddingHorizontal: 14, borderWidth: 2, borderColor: para === k ? c.lila : c.borde, backgroundColor: para === k ? c.lilaFondo : 'transparent' }}><T fuerte>{t}</T><T color={c.claro}>{p ? clp(p, formato) : 'Sin pagar'}</T></Pressable>)}</View>;
}
