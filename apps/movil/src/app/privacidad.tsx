import { View } from 'react-native';
import { useDesvelo } from '@/lib/datos';
import { c, Pantalla, T } from '@/ui';

/** Lo que dice aquí tiene que coincidir con lo que hace la base (privado.borrar_a_tiempo). Falta la revisión legal de cada país. */
const PARTES: [string, string[]][] = [
  ['Qué guardamos', ['Tu teléfono, para entrar a la app.', 'Tu nombre o apodo, tu fecha de nacimiento y lo que tú elijas contar en el perfil.', 'Tus fotos: la del espejo de esa noche y las que subas.', 'Tus entradas, pedidos y reservas, porque el local tiene que cumplirlos y rendir cuentas.', 'Tus likes, matches y mensajes.']],
  ['Lo más delicado, solo si tú quieres', ['Tu situación sentimental, tu género y a quién quieres ver se guardan solo con tu permiso expreso. Puedes borrarlos cuando quieras desde tu perfil y sigues usando la app.']],
  ['Quién ve qué', ['Las demás personas ven tu nombre, tu edad, tu foto y lo que contaste. Nunca tu fecha de nacimiento ni tu teléfono, y solo mientras ambos están en el mismo local.', 'La puerta ve tu nombre y tu fecha de nacimiento para revisar tu edad. No guarda foto de tu documento.', 'La barra ve tu nombre y tu pedido.', 'El local no lee tus mensajes. Si alguien denuncia a otra persona, administración ve los últimos mensajes entre ambos para poder decidir.', 'No vendemos tus datos ni los usamos para publicidad de otros.']],
  ['Cuánto tiempo', ['La foto del espejo se borra cuando termina la noche.', 'Los mensajes se borran 30 días después de la noche.', 'Los likes y matches, a los 12 meses.', 'El teléfono y las notas de una reserva de mesa, a los 30 días.', 'Las denuncias pierden su detalle a los 12 meses.', 'Las ventas quedan en la contabilidad del local, sin tu nombre si borras tu cuenta.']],
  ['Si borras tu cuenta', ['Se borran tu perfil, tus fotos, tus likes, tus matches y tus mensajes.', 'Si un local te suspendió, o hay una denuncia abierta, queda una marca que no contiene tu teléfono y que no permite saber quién eres. Solo sirve para que la suspensión siga si vuelves con el mismo número. Dura hasta 24 meses.']],
  ['Lo que puedes hacer', ['Descargar una copia de todo lo tuyo, corregirlo o borrar tu cuenta, desde Perfil, en Privacidad y cuenta.', 'Pedir ayuda o reclamar al local donde estuviste.']],
];

export default function Privacidad() {
  const { noche } = useDesvelo();
  return <Pantalla volver titulo="Privacidad"><T color={c.suave} style={{ fontSize: 17, lineHeight: 25 }}>Desvelo es solo para mayores de 18 años. Esto es lo que hacemos con tus datos, sin letra chica.</T>
    {PARTES.map(([t, l]) => <View key={t} style={{ gap: 8 }}><T t="titulo">{t}</T>{l.map((x) => <T key={x} color={c.claro}>{x}</T>)}</View>)}
    {!!noche?.contacto && <T color={c.suave}>Contacto de {noche.local}: {noche.contacto}</T>}</Pantalla>;
}
