import { clp, fecha, Formato, hora, palabra } from 'comun';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Noche, useAccion, useDesvelo } from '@/lib/datos';
import { beneficio, Codigo } from '@/lib/codigos';
import { ahoraNo, useDijoNo } from '@/lib/espejo';
import { elegirLocal, guardarCodigo, useCodigo, useLocal } from '@/lib/local';
import { cargarMesas, useMesas } from '@/lib/mesas';
import { Medio, pagar } from '@/lib/pago';
import { dondeEs, type Lugar } from '@/lib/privado';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Campo, Corazon, Fila, Foto, Hueco, Icono, NombreIcono, Pantalla, Portada, SinGrabar, Sombra, T } from '@/ui';
import { Pago } from '@/ui/pago';
import { ComoAparecer, EntradaDos, PedirAcceso, UnaODos } from '@/ui/privado';
import { QrEntrada } from '@/ui/qr';

type Disp = { formato?: Formato; id: string; local_id: string; nombre: string; local: string; local_codigo: string; direccion: string | null; abre: string; cierra: string; precio: number; precio_lista: number; en_lista: boolean; cortesia: boolean; descuento_pct: number; imagen: string | null; descripcion: string; sin_grabar?: boolean;
  lugar: Lugar; acceso: 'abierto' | 'solicitud' | 'invitacion'; puede: boolean; solicitud: 'pendiente' | 'aprobada' | 'rechazada' | null; precio_dos: number | null; discreta: boolean; socio: boolean };

/** El boleto: talón con la noche arriba, corte perforado y código abajo. */
type Entrada = Pick<Noche, 'entrada_id' | 'tipo' | 'noche_id' | 'noche' | 'abre' | 'cierra' | 'local' | 'imagen' | 'lugar' | 'formato' | 'discreta' | 'dos'>;
function Boleto({ n }: { n: Entrada }) {
  const bajo = useWindowDimensions().height < 680; // en un teléfono chico el código tiene que caber entero
  const hueco = { position: 'absolute' as const, top: -13, width: 26, height: 26, borderRadius: 13, backgroundColor: c.fondo };
  return <View style={{ borderRadius: 26, overflow: 'hidden', backgroundColor: '#fff' }}>
    <View style={{ minHeight: bajo ? 104 : 178, justifyContent: 'flex-end' }}><Portada ruta={n.imagen} clave={n.noche} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra alto="85%" fuerza={0.8} />
      <View style={{ padding: 20, paddingBottom: 24, gap: 6 }}><T t="gigante">{n.noche}</T><T fuerte color={c.claro}>{n.local}</T></View></View>
    <View style={{ paddingHorizontal: 20, paddingTop: bajo ? 14 : 18, paddingBottom: bajo ? 12 : 20, gap: bajo ? 10 : 16, backgroundColor: '#fff' }}><View style={[hueco, { left: -13 }]} /><View style={[hueco, { right: -13 }]} /><View style={{ position: 'absolute', top: 0, left: 22, right: 22, borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#C9BFE0' }} />
      <Fila style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>{[['Fecha', fecha(n.abre, n.formato)], ['Abre', hora(n.abre, n.formato)], ['Cierra', hora(n.cierra, n.formato)], ['Entrada', n.tipo]].map(([t, v]) => <View key={t}><T t="chico" color="#665C80">{t}</T><T fuerte color={c.negro}>{v}</T></View>)}</Fila>
      {n.lugar && dondeEs(n.lugar, n.formato) !== '' && <View><T t="chico" color="#665C80">Dónde</T><T fuerte color={c.negro}>{dondeEs(n.lugar, n.formato)}</T></View>}
      <QrEntrada id={n.entrada_id} /></View></View>;
}

type Cancelado = { id: string; nombre: string; local: string; contacto: string | null; formato?: Formato; abre: string; motivo: string; monto: number; devuelto: boolean };
/** Un evento que el local canceló, para quien tenía entrada o mesa. Queda a la vista hasta que pasa la fecha y se devuelve la plata. */
const Cancelados = ({ l }: { l: Cancelado[] }) => <>{l.map((x) => <View key={x.id} accessibilityRole="alert" style={{ borderRadius: 22, padding: 18, gap: 6, backgroundColor: '#3A1C26' }}><T t="sub" color={c.alerta}>{`Se canceló ${x.nombre}`}</T><T color={c.claro}>{`Era el ${fecha(x.abre, x.formato)} en ${x.local}. El local explicó: ${x.motivo}.`}</T>
  {x.monto > 0 && <T fuerte>{x.devuelto ? `Ya te devolvieron ${clp(x.monto, x.formato)}.` : `El local te devuelve ${clp(x.monto, x.formato)} por el mismo medio con que pagaste.`}</T>}{!!x.contacto && !x.devuelto && x.monto > 0 && <T color={c.suave}>{`Si tienes dudas, escribe al local: ${x.contacto}`}</T>}</View>)}</>;

function Acceso({ icono, titulo, texto, onPress, fondo, tinta = c.tinta }: { icono: NombreIcono; titulo: string; texto: string; onPress: () => void; fondo: string; tinta?: string }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flex: 1, minHeight: 138, borderRadius: 22, padding: 16, backgroundColor: fondo, justifyContent: 'space-between', transform: [{ scale: pressed ? 0.97 : 1 }] })}><Icono n={icono} s={28} color={tinta} /><View><T t="sub" color={tinta}>{titulo}</T><T t="chico" color={tinta} style={{ opacity: 0.8 }}>{texto}</T></View></Pressable>;
}

/** Las entradas que no son la de esta noche. Cada una con su código a un toque. */
function Otra({ n }: { n: Entrada }) {
  const [ver, setVer] = useState(false);
  return <>{ver ? <Boleto n={n} /> : <Pressable accessibilityRole="button" accessibilityLabel={`Ver mi entrada para ${n.noche}`} onPress={() => setVer(true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, padding: 18, backgroundColor: c.lilaFondo, opacity: pressed ? 0.8 : 1 })}><Icono n="qr" s={28} color={c.lila2} /><View style={{ flex: 1 }}><T t="sub">{n.noche}</T><T color={c.claro}>{`${fecha(n.abre, n.formato)}, ${n.local}. Entrada ${n.tipo.toLowerCase()}`}</T></View><T fuerte color={c.lila2}>Ver</T></Pressable>}
    {ver && <EntradaDos n={n} />}{ver && <Boton tono="texto" onPress={() => setVer(false)}>Ocultar esta entrada</Boton>}</>;
}

type Toca = { nombre: string; genero: string; hora: string };
/** Quién toca y a qué hora. Si el local no lo anotó, no aparece nada. */
function Cartel({ noche }: { noche: string }) {
  const [l, setL] = useState<Toca[]>([]); useEffect(() => { let vale = true; rpc<Toca[]>('cartel_noche', { p_noche: noche }).then((x) => { if (vale) setL(x); }).catch(() => {}); return () => { vale = false; }; }, [noche]);
  return l.length ? <View style={{ gap: 8 }}><T fuerte>Quién toca</T>{l.map((x) => <Fila key={x.nombre + x.hora} style={{ gap: 14 }}><T fuerte color={c.lila2} style={{ width: 48 }}>{x.hora}</T><View style={{ flex: 1 }}><T fuerte color={c.claro}>{x.nombre}</T>{!!x.genero && <T t="chico" color={c.suave}>{x.genero}</T>}</View></Fila>)}</View> : null;
}

/** Lo primero que aparece cuando la puerta confirma la entrada. Decir que no deja usar todo lo demás. */
const Pregunta = ({ n }: { n: Noche }) => <View style={{ borderRadius: 26, padding: 22, gap: 16, backgroundColor: '#3A2A78' }}>
  <Fila style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}><View style={{ flex: 1, gap: 6 }}><T fuerte color={c.menta}>La puerta confirmó tu entrada</T><T t="gigante">¿Quieres usar el espejo mágico?</T></View><Icono n="espejo" s={52} color={c.lila2} /></Fila>
  <T color={c.claro} style={{ fontSize: 16, lineHeight: 24 }}>Está junto a la entrada y te saca una foto de cómo vienes hoy. {n.match_con_espejo ? `Con ella se activa el match: ves quién está y te ven.${n.espejo_likes_dados ? '' : ` Además sumas ${n.reglas.espejo} likes.`}` : n.espejo_likes_dados ? '' : `Con ella sumas ${n.reglas.espejo} likes.`} Después la publicas en tu Instagram o la compartes, solo si quieres.</T>
  <Boton tono="coral" icono="camara" onPress={() => router.push('/espejo')}>Sí, quiero mi foto</Boton><Boton tono="linea" onPress={() => ahoraNo(n.noche_id)}>Ahora no</Boton></View>;

export default function Entrada() {
  const { noche: n, recargar, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [cancelados, setCancelados] = useState<Cancelado[]>([]), [disp, setDisp] = useState<Disp[] | null>(null), [mias, setMias] = useState<Entrada[]>([]), resto = mias.filter((x) => x.entrada_id !== n?.entrada_id), [compra, setCompra] = useState(''), [paraDos, setParaDos] = useState('');
  const local = useLocal();
  const visibles = local ? disp?.filter((d) => d.local_codigo === local.codigo) : disp;
  const otras = (disp?.length ?? 0) - (visibles?.length ?? 0);
  const [verQr, setVerQr] = useState(false), dijoNo = useDijoNo(), preguntar = !!n?.adentro && n.con_espejo && !n.espejo && !n.suspendido && dijoNo !== n.noche_id;
  const mesas = useMesas(), mesaDe = (id: string) => mesas?.reservas.some((r) => r.noche_id === id), quedan = (id: string) => !!mesas?.noches[id] && !mesaDe(id);
  const cargar = useCallback(async () => { await Promise.all([rpc<Disp[]>('noches_disponibles').then(setDisp).catch(() => {}), rpc<Entrada[]>('mis_entradas').then(setMias).catch(() => {}), rpc<Cancelado[]>('mis_cancelados').then(setCancelados).catch(() => {}), cargarMesas().catch(() => {})]); }, []);
  const reservarMesa = (id: string) => <Boton tono="linea" icono="mesa" onPress={() => router.push({ pathname: '/mesa/[id]', params: { id } })}>Reservar mesa</Boton>;
  useEffect(() => { cargar(); }, [cargar, n?.entrada_id]);
  const espera = !!disp?.some((d) => d.solicitud === 'pendiente'); useEffect(() => { if (!espera) return; const i = setInterval(cargar, 12000); return () => clearInterval(i); }, [espera, cargar]);
  // Un código que llegó por enlace se canjea solo, una vez, cuando ya hay cuenta.
  const pendiente = useCodigo(), canjeando = useRef(''); const [escribe, setEscribe] = useState<string | null>(null);
  const canjear = useCallback(async (t: string) => {
    const k = await rpc<Codigo>('canjear_codigo', { p_codigo: t }), b = beneficio(k); elegirLocal({ codigo: k.local.codigo, nombre: k.local.nombre }); await cargar(); if (k.tipo === 'boleto') await recargar(); if (b) avisar({ texto: `${b}.` });
  }, [cargar, avisar, recargar]);
  useEffect(() => {
    if (!pendiente || canjeando.current === pendiente) return; canjeando.current = pendiente;
    canjear(pendiente).then(() => guardarCodigo(null)).catch((e: Error) => { avisar({ texto: e.message, mal: true }); if (!/conexión/i.test(e.message)) guardarCodigo(null); }).finally(() => { canjeando.current = ''; });
  }, [pendiente, canjear, avisar]);
  const total = (d: Disp) => (paraDos === d.id && d.precio_dos !== null ? d.precio_dos : d.precio);
  const obtener = (d: Disp, medio: Medio = 'webpay') => correr(async () => { await pagar(await rpc('obtener_entrada', { p_noche: d.id, p_dos: paraDos === d.id }), medio); await Promise.all([recargar(), cargar()]); setCompra(''); avisar({ texto: `Listo, ya tienes tu entrada para ${d.nombre}.` }); });

  const gastados = n ? n.reglas.ingreso + n.extra_ganados + (n.espejo_likes_dados ? n.reglas.espejo : 0) : 0, lleno = gastados ? Math.min(1, n!.likes / gastados) : 0;
  return <Pantalla subirCon={`${n?.entrada_id}${n?.adentro}${mias.length}`}>
    <Cancelados l={cancelados} />
    {n && !n.adentro && <><Boleto n={n} />
      <Fila style={{ alignItems: 'flex-start', gap: 14 }}><Icono n="info" color="#F5C26B" /><View style={{ flex: 1, gap: 2 }}><T fuerte>{n.salio_en ? 'Saliste del local' : 'Falta verificar tu edad en la puerta'}</T><T color={c.suave}>{n.salio_en ? 'Mientras estás afuera nadie te ve en la app. Para volver, muestra este mismo código en la puerta.' : <>Muestra este código junto a tu {palabra('documento', n.formato)}. {n.con_match ? `Al entrar recibes ${n.reglas.ingreso} likes. ` : ''}No guardamos foto de tu {palabra('documento', n.formato)}.</>}</T></View></Fila></>}
    {n && !n.adentro && !n.salio_en && <EntradaDos n={n} />}
    {!n?.adentro && resto.length > 0 && <><T t="titulo">{n ? 'Tus otras entradas' : 'Tus entradas'}</T>{resto.map((x) => <Otra key={x.entrada_id} n={x} />)}</>}
    {preguntar && <Pregunta n={n!} />}
    {n?.adentro && <><View style={{ borderRadius: 26, overflow: 'hidden', minHeight: 236, justifyContent: 'flex-end' }}><Portada ruta={n.imagen} clave={n.noche} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra alto="96%" />
        <View style={{ padding: 20, gap: 12 }}><View><T fuerte color={c.menta}>Estás adentro, edad verificada</T><T t="gigante">{n.noche}</T><T color={c.claro}>{n.local}, hasta las {hora(n.cierra, n.formato)}</T></View>
          {n.con_match && <View style={{ gap: 7 }}><Fila><Corazon s={18} /><T fuerte>{n.likes === 1 ? 'Te queda 1 like' : `Te quedan ${n.likes} likes`}</T></Fila><View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.18)' }}><View style={{ width: `${lleno * 100}%`, height: 8, borderRadius: 4, backgroundColor: c.coral }} /></View></View>}</View></View>
      {n.discreta && n.con_match && !n.suspendido && <Caja style={{ gap: 14 }}><View><T t="sub">Esta noche es discreta</T><T color={c.suave}>Tú eliges si apareces y qué se ve. Puedes cambiarlo cuando quieras.</T></View><ComoAparecer n={n} /></Caja>}
      {n.match_activo && <Boton tono="coral" onPress={() => router.navigate('/explorar')}>Ver quién está esta noche</Boton>}
      <Fila style={{ gap: 12, alignItems: 'stretch' }}><Acceso icono="barra" titulo="Pedir en la barra" texto={n.con_match && n.extra_ganados < n.reglas.tope ? `Sin fila, y suma ${n.reglas.pedido} likes` : 'Paga y retira sin fila'} fondo={c.lila} tinta={c.negro} onPress={() => router.navigate('/barra')} />
        {n.espejo ? <Pressable accessibilityRole="button" accessibilityLabel="Ver o compartir mi foto del espejo" onPress={() => router.push('/espejo')} style={{ flex: 1, minHeight: 138, borderRadius: 22, overflow: 'hidden', justifyContent: 'flex-end' }}><Foto foto={n.espejo} alt="Tu foto del espejo" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra /><View style={{ padding: 16 }}><T t="sub">Tu foto de hoy</T><T t="chico" color={c.claro}>Compártela o cámbiala</T></View></Pressable>
          : n.con_espejo && <Acceso icono="camara" titulo="Espejo mágico" texto={n.match_activo || !n.con_match ? (n.espejo_likes_dados || !n.con_match ? 'Opcional, en la entrada' : `Opcional, suma ${n.reglas.espejo} likes`) : 'Tu foto activa el match'} fondo={c.panel2} onPress={() => router.push('/espejo')} />}</Fila>
      <Pressable accessibilityRole="button" onPress={() => router.push('/ayuda')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, padding: 18, backgroundColor: '#3A1C26', opacity: pressed ? 0.8 : 1 })}><Icono n="escudo" s={28} color={c.alerta} /><View style={{ flex: 1 }}><T t="sub" color={c.alerta}>¿Algo te incomoda?</T><T color={c.claro}>Pide ayuda al staff y te van a buscar.</T></View></Pressable>
      {n.sin_grabar && <SinGrabar>Baila sin preocuparte. El local pide no grabar ni sacar fotos a otras personas.</SinGrabar>}
      {verQr ? <><Boleto n={n} /><Boton tono="texto" onPress={() => setVerQr(false)}>Ocultar mi código</Boton></> : <Boton tono="linea" icono="qr" onPress={() => setVerQr(true)}>Mostrar mi código de entrada</Boton>}</>}
    {mesas?.reservas.map((r) => <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`Tu mesa ${r.mesa} en ${r.noche}`} onPress={() => router.push({ pathname: '/mesa/[id]', params: { id: r.noche_id } })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, padding: 18, backgroundColor: c.lilaFondo, opacity: pressed ? 0.8 : 1 })}><Icono n="mesa" s={28} color={c.lila2} /><View style={{ flex: 1 }}><T t="sub">{r.mesa}, {r.sector}</T><T color={c.claro}>{r.noche_id === n?.noche_id ? 'Tu mesa de esta noche' : `${r.noche}, ${fecha(r.abre, r.formato)}`}. {r.entradas > r.usadas ? `Quedan ${r.entradas - r.usadas} entradas para tu grupo` : `${r.personas} personas`}</T></View><T fuerte color={c.lila2}>Ver</T></Pressable>)}
    {!!n?.adentro && resto.length > 0 && <><T t="titulo">Tus otras entradas</T>{resto.map((x) => <Otra key={x.entrada_id} n={x} />)}</>}
    {n && <Cartel noche={n.noche_id} />}
    {n && quedan(n.noche_id) && reservarMesa(n.noche_id)}
    {n === null && <View style={{ gap: 16 }}><View style={{ gap: 6 }}><T t="gigante">Conoce a quien está en la misma fiesta</T><T color={c.suave} style={{ fontSize: 17, lineHeight: 25 }}>Desvelo se enciende cuando entras al local y se apaga cuando termina la noche.</T></View>
      {([['boleto', 'Entras con tu código', 'Eliges una noche y muestras tu entrada en la puerta.'], ['espejo', 'Te sacas la foto de hoy', 'Todos aparecen como vinieron esta noche, con la edad revisada.'], ['corazon', 'Das like a quien te gusta', 'Si es mutuo, conversan, se invitan a bailar o a tomar algo.']] as const).map(([i, t, d]) => <Fila key={t} style={{ gap: 14, alignItems: 'flex-start' }}><View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.lilaFondo, alignItems: 'center', justifyContent: 'center' }}>{i === 'corazon' ? <Corazon s={22} /> : <Icono n={i === 'boleto' ? 'qr' : 'espejo'} s={24} color={c.lila2} />}</View><View style={{ flex: 1 }}><T t="sub">{t}</T><T color={c.suave}>{d}</T></View></Fila>)}</View>}
    {disp === null && !n && <><Hueco style={{ height: 40, width: '70%' }} /><Hueco style={{ height: 300 }} /></>}
    {!!visibles?.length && <><T t="titulo">{n ? 'Próximas noches' : '¿A qué noche vas?'}</T>{visibles.map((d) => <View key={d.id} style={{ backgroundColor: c.panel, borderRadius: 26, overflow: 'hidden' }}>
      <View style={{ height: n ? 120 : 176 }}><Portada ruta={d.imagen} clave={d.nombre} style={{ flex: 1 }} /></View>
      <View style={{ padding: 18, gap: 12 }}><View style={{ gap: 3 }}><T t="titulo">{d.nombre}</T>{d.acceso !== 'abierto' && <T fuerte color={c.lila2}>{d.socio ? 'Evento privado, entras por ser parte del club' : d.puede ? 'Evento privado, tienes acceso' : 'Evento privado'}</T>}<T color={c.suave}>{d.lugar.oculto ? `${d.local}. ${dondeEs(d.lugar, d.formato)}` : `${d.local}${d.direccion ? `, ${d.direccion}` : ''}`}</T><T fuerte color={c.claro}>{fecha(d.abre, d.formato)}, de {hora(d.abre, d.formato)} a {hora(d.cierra, d.formato)}</T></View>
        {!!d.descripcion && <T color={c.claro}>{d.descripcion}</T>}
        <Cartel noche={d.id} />
        {d.discreta && <Fila style={{ alignItems: 'flex-start', gap: 12 }}><Icono n="escudo" color={c.menta} /><T color={c.claro} style={{ flex: 1 }}>Noche discreta: nadie aparece en Explorar sin elegirlo y no hay foto del espejo.</T></Fila>}
        {d.sin_grabar && <SinGrabar>El local pide no grabar ni sacar fotos en la pista.</SinGrabar>}
        {d.en_lista && <T fuerte color={c.menta}>Estás en la lista: tu entrada es liberada.</T>}
        {d.cortesia && <T fuerte color={c.menta}>Tienes una entrada de cortesía.</T>}
        {d.descuento_pct > 0 && d.precio_lista > 0 && <T fuerte color={c.menta}>{d.socio ? 'Por ser parte del club' : 'Con tu código'} pagas {d.descuento_pct}% menos. Antes <T fuerte color={c.suave} style={{ textDecorationLine: 'line-through' }}>{clp(d.precio_lista, d.formato)}</T></T>}
        {d.puede && d.precio_dos !== null && <UnaODos una={d.precio} dos={d.precio_dos} para={paraDos === d.id} elegir={(x) => setParaDos(x ? d.id : '')} formato={d.formato} />}
        {!d.puede && <T fuerte color={c.claro}>{d.precio_lista ? `La entrada cuesta ${clp(d.precio_lista, d.formato)}${d.precio_dos !== null ? `, para dos ${clp(d.precio_dos, d.formato)}` : ''}. Se paga solo si te aprueban.` : 'Sin costo, si te aprueban.'}</T>}
        {!d.puede ? <PedirAcceso noche={d.id} estado={d.solicitud} listo={cargar} /> : !total(d) ? <Boton tono={n ? 'linea' : 'coral'} disabled={ocupado} onPress={() => obtener(d)}>Obtener mi entrada</Boton> : compra === d.id ? <Pago formato={d.formato} local={d.local_id} total={total(d)} ocupado={ocupado} onPagar={(m) => obtener(d, m)} /> : <Boton tono={n ? 'linea' : 'coral'} disabled={ocupado} onPress={() => setCompra(d.id)}>{`Comprar ${paraDos === d.id ? 'entrada para dos' : 'entrada'}, ${clp(total(d), d.formato)}`}</Boton>}{d.puede && quedan(d.id) && reservarMesa(d.id)}</View></View>)}</>}
    {disp !== null && (escribe === null ? <Boton tono="texto" onPress={() => setEscribe('')}>Tengo un código o una entrada de papel</Boton> : <Caja style={{ gap: 12 }}><Campo etiqueta="Código de tu entrada, cortesía o descuento" value={escribe} onChangeText={setEscribe} autoCapitalize="characters" autoCorrect={false} maxLength={20} autoFocus />
      <Boton disabled={ocupado || escribe.trim().length < 4} onPress={() => correr(async () => { await canjear(escribe); setEscribe(null); })}>Usar código</Boton></Caja>)}
    {!!otras && <Boton tono="texto" onPress={() => elegirLocal(null)}>{`Ver noches de otros locales (${otras})`}</Boton>}
    {visibles?.length === 0 && n === null && <Caja><T fuerte>Todavía no hay noches publicadas</T><T color={c.suave}>Cuando el local abra la próxima, aparece aquí.</T></Caja>}
  </Pantalla>;
}
