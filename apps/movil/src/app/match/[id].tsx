import { enComun, rompehielos } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Chips, Fila, Foto, Pantalla, T, tinte } from '@/ui';

export default function MatchP() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { matches, noche, perfil, recargar } = useDesvelo(); const { correr } = useAccion();
  const m = matches.find((x) => x.id === id);
  if (!m || !perfil) return <Pantalla volver><T>Este match ya no está disponible.</T></Pantalla>;
  const p = m.persona, comun = enComun(perfil, p), aqui = m.noche_vigente && noche?.noche_id === m.noche_id;
  const recibe = !p.disponibilidad.startsWith('No disponible') && !p.invitar.includes('Hoy no, gracias');
  const zonas = noche?.zonas ?? [];
  return <Pantalla volver>
    <View style={{ alignItems: 'center', gap: 6 }}>{p.fotos[0] ? <Foto foto={p.fotos[0]} alt={`Foto de ${p.nombre}`} style={{ width: 132, height: 172, borderRadius: 24 }} /> : <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: tinte(p.user_id), alignItems: 'center', justifyContent: 'center' }}><T t="gigante">{p.nombre[0]}</T></View>}
      <T t="gigante" color={c.coral}>¡Es un match!</T><T color={c.claro}>Tú y {p.nombre} se dieron like</T></View>
    {comun.length > 0 && <Fila style={{ flexWrap: 'wrap', justifyContent: 'center' }}>{comun.slice(0, 5).map((x) => <View key={x} style={{ backgroundColor: c.lilaFondo, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 11 }}><T t="chico" fuerte color={c.lila2}>{x}</T></View>)}</Fila>}
    <Caja><T t="chico" fuerte color={c.lila}>Para romper el hielo</T><T>{rompehielos(perfil, p)}</T></Caja>
    {aqui && <><T fuerte>¿Dónde se encuentran?</T><Chips etiqueta="Zona de encuentro" ops={zonas.map((z) => z.nombre)} sel={m.mi_zona ? [m.mi_zona] : []} onSel={(o) => correr(async () => { await rpc('elegir_zona', { p_match: m.id, p_zona: o === m.mi_zona ? null : zonas.find((z) => z.nombre === o)!.id }); await recargar(); })} />
      <T t="chico" color={m.su_zona ? c.menta : c.suave}>{m.su_zona ? `${p.nombre} propone: ${m.su_zona}.` : `${p.nombre} verá la zona que elijas. Nunca compartimos tu ubicación exacta.`}</T></>}
    <Boton onPress={() => router.push(`/chat/${m.id}`)}>Enviar mensaje</Boton>
    {aqui && <><Boton tono="linea" disabled={!recibe} onPress={() => router.navigate({ pathname: '/barra', params: { match: m.id } })}>{recibe ? 'Invitar algo de la barra' : 'No recibe invitaciones por ahora'}</Boton>{recibe && <T t="chico" color={c.suave}>{p.nombre} acepta, elige y retira con su propio código. Puede ser algo sin alcohol.</T>}</>}
  </Pantalla>;
}
