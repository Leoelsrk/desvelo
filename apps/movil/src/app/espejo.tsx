import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Image, View } from 'react-native';
import { Lista, preparar } from '@/lib/compartir';
import { Noche, useAccion, useDesvelo } from '@/lib/datos';
import { ahoraNo, pantallaEspejo } from '@/lib/espejo';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Chips, Fila, Foto, Hueco, Icono, Pantalla, T } from '@/ui';
import { QrEntrada } from '@/ui/qr';

const VIS = { todos: 'Todos en modo noche', matches: 'Solo mis matches' } as const;

/** La foto sale de Desvelo solo si la persona lo pide. Se prepara antes de tocar el botón: el navegador exige compartir al instante. */
function MiFoto({ n }: { n: Noche }) {
  const foto = n.espejo!, { recargar, avisar, perfil } = useDesvelo(), { ocupado, correr } = useAccion();
  const [directa, setDirecta] = useState<Lista | null>(null), [historia, setHistoria] = useState<Lista | null>(null), [ver, setVer] = useState(false), [mal, setMal] = useState(false);
  useEffect(() => {
    let vivo = true; setDirecta(null); setHistoria(null); setMal(false);
    (async () => { const [a, b] = await Promise.all([preparar(foto.ruta, null), preparar(foto.ruta, { noche: n.noche, local: n.local, instagram: n.instagram })]); if (vivo) { setDirecta(a); setHistoria(b); } })().catch(() => { if (vivo) setMal(true); });
    return () => { vivo = false; };
  }, [foto.ruta, n.noche, n.local, n.instagram]);
  const enviar = (x: Lista | null) => correr(async () => { if (!x) throw new Error(mal ? 'No se pudo preparar la foto. Revisa tu señal y vuelve a abrir esta pantalla.' : 'Estamos preparando la foto. Intenta en un momento.'); const t = await x.enviar(); if (t) avisar({ texto: t }); });

  if (ver) return <Pantalla volver titulo="Historia">
    {historia ? <Image source={{ uri: historia.uri }} accessibilityLabel="Vista previa de tu historia" resizeMode="cover" style={{ width: '78%', alignSelf: 'center', aspectRatio: 9 / 16, borderRadius: 24 }} /> : mal ? <T color={c.alerta}>No se pudo preparar la foto. Revisa tu señal y vuelve a abrir esta pantalla.</T> : <Hueco style={{ width: '78%', alignSelf: 'center', aspectRatio: 9 / 16, borderRadius: 24 }} />}
    <Boton tono="coral" icono="instagram" disabled={ocupado || !historia} onPress={() => enviar(historia)}>Llevar a Instagram</Boton><Boton tono="linea" onPress={() => setVer(false)}>Volver a mi foto</Boton>
    <T t="chico" color={c.suave}>Se verá en qué local estás. Si sale alguien más, pregúntale antes de publicar.</T></Pantalla>;
  return <Pantalla volver titulo="Tu foto">
    {n.match_con_espejo && <Fila style={{ gap: 12, borderRadius: 20, padding: 16, backgroundColor: '#143B33' }}><Icono n="listo" color={c.menta} /><View style={{ flex: 1 }}><T t="sub" color={c.menta}>Tu match está activo</T><T color={c.claro}>{perfil?.invisible ? 'Ya puedes ver quién está. Tú sigues invisible hasta que decidas mostrarte.' : foto.visibilidad === 'todos' ? 'Ves quién está y te ven: tu nombre, tu edad y esta foto aparecen a las personas que están adentro.' : 'Ves quién está y te ven con tu nombre y tu edad. Esta foto la ven solo tus matches.'}</T></View></Fila>}
    {n.match_con_espejo && !!perfil && <Boton tono="texto" disabled={ocupado} onPress={() => correr(async () => { await rpc('guardar_perfil', { p: { invisible: !perfil.invisible } }); await recargar(); })}>{perfil.invisible ? 'Mostrarme a los demás' : 'Prefiero que no me vean por ahora'}</Boton>}
    <Foto foto={foto} alt="Tu foto del espejo" style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 28 }} />
    {n.match_activo && <Boton onPress={() => router.dismissTo('/explorar')}>Ver quién está esta noche</Boton>}
    <Caja style={{ gap: 12 }}><View><T t="sub">¿La quieres compartir?</T><T color={c.suave}>Solo si tú quieres. Desvelo no publica nada por ti.</T></View>
      <Boton tono="coral" icono="instagram" onPress={() => setVer(true)}>Publicar en mi Instagram</Boton><Boton tono="linea" icono="compartir" disabled={ocupado} onPress={() => enviar(directa)}>Compartir directo</Boton></Caja>
    <T fuerte>¿Quién puede verla en Desvelo?</T><Chips etiqueta="Quién puede ver la foto" ops={Object.values(VIS)} sel={[VIS[foto.visibilidad]]} onSel={(o) => correr(async () => { await rpc('visibilidad_espejo', { p_visibilidad: o === VIS.todos ? 'todos' : 'matches' }); await recargar(); })} />
    <Boton tono="texto" disabled={ocupado} onPress={() => correr(async () => { ahoraNo(n.noche_id); await rpc('quitar_foto', { p_foto: foto.id }); await recargar(); })}>Quitar mi foto</Boton>
    <T t="chico" color={c.suave}>{n.match_con_espejo ? 'Si la quitas, el match se pausa hasta que te tomes otra. Tus chats siguen abiertos. ' : ''}Los likes que ya recibiste no se descuentan. Se borra de Desvelo al cierre del local; lo que compartas afuera queda donde lo publiques.</T></Pantalla>;
}

export default function Espejo() {
  const { noche: n, recargar } = useDesvelo(), [texto, setTexto] = useState(''), espera = !!n?.adentro && !n.espejo;
  useEffect(() => { pantallaEspejo.abierta = true; return () => { pantallaEspejo.abierta = false; }; }, []);
  useEffect(() => { rpc<string>('texto_consentimiento', { p_tipo: 'espejo' }).then(setTexto).catch(() => {}); }, []);
  // Mientras está frente al espejo se consulta seguido: la foto aparece aquí apenas la publica.
  useEffect(() => { if (!espera) return; const i = setInterval(recargar, 3000); return () => clearInterval(i); }, [espera, recargar]);
  if (!n) return <Pantalla volver><T>Necesitas una entrada para usar el espejo.</T></Pantalla>;
  if (n.espejo) return <MiFoto n={n} />;
  return <Pantalla volver titulo="Espejo"><T style={{ fontSize: 17, lineHeight: 25 }}>El espejo mágico está junto a la entrada. Te toma una foto de cuerpo entero de cómo vienes hoy, para que te reconozcan de verdad.</T>
    {n.adentro ? <View style={{ borderRadius: 26, padding: 20, backgroundColor: '#fff' }}><T t="sub" color={c.negro} style={{ textAlign: 'center', marginBottom: 14 }}>Muéstrale este código al espejo</T><QrEntrada id={n.entrada_id} /></View> : <T fuerte color={c.lila2}>Podrás usarlo cuando la puerta confirme tu entrada.</T>}
    <Caja>{['Acerca este código al espejo.', 'Lee y acepta. Puedes decir que no.', 'Tienes hasta 3 tomas. Publicas la que te guste o ninguna.', 'Tu foto llega aquí y decides si la compartes.'].map((t, i) => <Fila key={t} style={{ alignItems: 'flex-start', gap: 14 }}><T t="titulo" color={c.lila} style={{ width: 24 }}>{i + 1}</T><T style={{ flex: 1, paddingTop: 4 }}>{t}</T></Fila>)}</Caja>
    <T fuerte color={c.lila2}>{n.match_con_espejo ? 'Con tu foto se activa el match de esta noche: ves a los demás y ellos te ven' : 'Tu foto es opcional'}{n.espejo_likes_dados ? '.' : ` y sumas ${n.reglas.espejo} likes.`} Sin ella igual usas la barra y las mesas.</T>
    <Caja><T t="chico" color={c.suave}>{texto}</T></Caja></Pantalla>;
}
