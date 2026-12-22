import { clp, fecha, hora } from 'comun';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import QR from 'react-native-qrcode-svg';
import { useAccion, useDesvelo } from '@/lib/datos';
import { elegirLocal, useLocal } from '@/lib/local';
import { ES_DEMO, pagar } from '@/lib/pago';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Fila, Pantalla, T } from '@/ui';

type Disp = { id: string; nombre: string; local: string; local_codigo: string; direccion: string | null; abre: string; cierra: string; precio: number; en_lista: boolean };

function QrEntrada({ id }: { id: string }) {
  const [qr, setQr] = useState(''); const [seg, setSeg] = useState(0); const [error, setError] = useState(false);
  useEffect(() => {
    let vivo = true, t: ReturnType<typeof setTimeout>;
    const pedir = async () => {
      let espera = 3;
      try { const r = await rpc<{ qr: string; segundos: number }>('qr_entrada', { p_entrada: id }); if (!vivo) return; setQr(r.qr); setSeg(r.segundos); setError(false); espera = r.segundos; }
      catch { if (vivo) setError(true); }
      if (vivo) t = setTimeout(pedir, espera * 1000 + 200);
    };
    pedir(); const i = setInterval(() => setSeg((s) => Math.max(0, s - 1)), 1000);
    return () => { vivo = false; clearTimeout(t); clearInterval(i); };
  }, [id]);
  return <View style={{ backgroundColor: c.tinta, borderRadius: 20, padding: 20, alignItems: 'center', gap: 12 }}>
    {qr ? <View testID="qr" accessible accessibilityLabel="Código QR de tu entrada"><QR value={qr} size={216} backgroundColor={c.tinta} color={c.negro} ecl="M" /></View> : <View style={{ height: 216 }} />}
    <T t="chico" color="#2A2338" style={{ textAlign: 'center' }}>{error ? 'Sin conexión. El código se actualiza apenas vuelva la señal.' : `Cambia en ${seg} s. Una captura de pantalla no sirve.`}</T></View>;
}

export default function Entrada() {
  const { noche: n, recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [disp, setDisp] = useState<Disp[] | null>(null);
  const local = useLocal();
  const visibles = local ? disp?.filter((d) => d.local_codigo === local.codigo) : disp;
  const otras = (disp?.length ?? 0) - (visibles?.length ?? 0);
  const [verQr, setVerQr] = useState(false);
  const cargar = useCallback(() => rpc<Disp[]>('noches_disponibles').then(setDisp).catch(() => {}), []);
  useEffect(() => { cargar(); }, [cargar, n?.entrada_id]);
  const obtener = (d: Disp) => correr(async () => { await pagar(await rpc('obtener_entrada', { p_noche: d.id })); await recargar(); });

  return <Pantalla>
    {n && <><View><T t="chico" fuerte color={c.suave}>Tu entrada · {n.tipo}</T><T t="gigante">{n.noche}</T><T color={c.suave}>{n.local} · {fecha(n.abre)} · {hora(n.abre)} a {hora(n.cierra)}</T></View>
      {(!n.adentro || verQr) && <QrEntrada id={n.entrada_id} />}
      <Caja><Fila style={{ alignItems: 'flex-start' }}><View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 6, backgroundColor: n.adentro ? c.menta : '#F5C26B' }} /><View style={{ flex: 1 }}>
        <T fuerte>{n.adentro ? 'Ingresaste, mayoría de edad verificada' : 'Falta verificar tu edad en la puerta'}</T>
        <T t="chico" color={c.suave}>{n.adentro ? 'Tu perfil solo se ve dentro del local y se apaga al cierre.' : `Muestra este código en recepción junto a tu cédula. Al entrar recibes ${n.reglas.ingreso} likes y se activa el modo noche. No guardamos foto de tu cédula.`}</T></View></Fila></Caja>
      {n.adentro && <><Boton tono="coral" onPress={() => router.navigate('/explorar')}>Ver quién está esta noche</Boton>
        <Caja><T fuerte>Espejo de la entrada</T><T t="chico" color={c.suave}>{n.espejo ? `Tu foto de esta noche ya es tu primera foto, visible para ${n.espejo.visibilidad === 'todos' ? 'todos en modo noche' : 'tus matches'}. Se borra al cierre.` : `Opcional. Una foto de cómo vienes hoy, sin retoques. Será tu primera foto${n.espejo_likes_dados ? '.' : ` y desbloquea ${n.reglas.espejo} likes.`}`}</T>
          <Boton tono="linea" onPress={() => router.push('/espejo')}>{n.espejo ? 'Ver o quitar mi foto' : 'Cómo usar el espejo'}</Boton></Caja>
        <Boton tono="texto" onPress={() => setVerQr(!verQr)}>{verQr ? 'Ocultar mi código' : 'Mostrar mi código de entrada'}</Boton></>}</>}
    {!!visibles?.length && <><T t="titulo">{n ? 'Próximas noches' : '¿A qué noche vas?'}</T>{visibles.map((d) => <Caja key={d.id}><T t="sub">{d.nombre}</T><T t="chico" color={c.suave}>{d.local}{d.direccion ? ` · ${d.direccion}` : ''}{'\n'}{fecha(d.abre)} · {hora(d.abre)} a {hora(d.cierra)}</T>
      {d.en_lista && <T t="chico" color={c.menta}>Estás en la lista: tu entrada es liberada.</T>}
      <Boton disabled={ocupado} onPress={() => obtener(d)}>{d.precio ? `Comprar entrada · ${clp(d.precio)}${ES_DEMO ? ' (demo)' : ''}` : 'Obtener mi entrada'}</Boton></Caja>)}</>}
    {!!otras && <Boton tono="texto" onPress={() => elegirLocal(null)}>{`Ver noches de otros locales (${otras})`}</Boton>}
    {visibles?.length === 0 && n === null && <Caja><T fuerte>Todavía no hay noches publicadas</T><T t="chico" color={c.suave}>Cuando el local abra la próxima, aparece aquí.</T></Caja>}
  </Pantalla>;
}
