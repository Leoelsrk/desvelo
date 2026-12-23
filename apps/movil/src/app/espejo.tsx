import { useEffect, useState } from 'react';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Chips, Fila, Foto, Pantalla, T } from '@/ui';

const VIS = { todos: 'Todos en modo noche', matches: 'Solo mis matches' } as const;
export default function Espejo() {
  const { noche: n, recargar } = useDesvelo(); const { ocupado, correr } = useAccion(); const [texto, setTexto] = useState('');
  useEffect(() => { rpc<string>('texto_consentimiento', { p_tipo: 'espejo' }).then(setTexto).catch(() => {}); }, []);
  if (!n) return <Pantalla volver><T>Necesitas una entrada para usar el espejo.</T></Pantalla>;
  if (n.espejo) return <Pantalla volver titulo="Tu foto de hoy"><Foto foto={n.espejo} alt="Tu foto del espejo" style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 28 }} />
    <T fuerte>¿Quién puede verla?</T><Chips etiqueta="Quién puede ver la foto" ops={Object.values(VIS)} sel={[VIS[n.espejo.visibilidad]]} onSel={(o) => correr(async () => { await rpc('visibilidad_espejo', { p_visibilidad: o === VIS.todos ? 'todos' : 'matches' }); await recargar(); })} />
    <Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('quitar_foto', { p_foto: n.espejo!.id }); await recargar(); })}>Quitar mi foto</Boton><T t="chico" color={c.suave}>Los likes que ya recibiste no se descuentan. Se borra al cierre del local.</T></Pantalla>;
  return <Pantalla volver titulo="Espejo de la entrada"><T style={{ fontSize: 17, lineHeight: 25 }}>Está junto a la entrada. Te toma una foto de cuerpo entero de cómo vienes hoy, para que te reconozcan de verdad.</T>
    <Caja>{['Acércate al espejo y muéstrale el QR de tu entrada.', 'Lee y acepta. Puedes decir que no.', 'Tienes hasta 3 tomas. Publicas la que te guste o ninguna.'].map((t, i) => <Fila key={t} style={{ alignItems: 'flex-start', gap: 14 }}><T t="titulo" color={c.lila} style={{ width: 24 }}>{i + 1}</T><T style={{ flex: 1, paddingTop: 4 }}>{t}</T></Fila>)}</Caja>
    {!n.espejo_likes_dados && <T fuerte color={c.lila2}>Al publicarla sumas {n.reglas.espejo} likes. Sin foto entras igual y conservas tus likes de ingreso.</T>}
    <Caja><T t="chico" color={c.suave}>{texto}</T></Caja></Pantalla>;
}
