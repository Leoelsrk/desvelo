import { clp, fecha, Formato, hora, palabra } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { cargarMesas, MiMesa, useMesas } from '@/lib/mesas';
import { Medio, pagar } from '@/lib/pago';
import { mensaje, rpc } from '@/lib/sb';
import { Boton, BotonIcono, c, Caja, Campo, Chips, Fila, Hueco, Icono, Pantalla, Portada, Sombra, T } from '@/ui';
import { Pago } from '@/ui/pago';

type Mesa = { id: string; nombre: string; sector: string; capacidad: number; abono: number; minimo: number; entradas: number; descripcion: string; libre: boolean };
type Datos = { formato?: Formato; local_id: string; noche: string; local: string; abre: string; cierra: string; imagen: string | null; devuelve_hasta: string; mesas: Mesa[] };
const MOTIVOS = ['Salida con amistades', 'Cumpleaños', 'Celebración', 'Empresa', 'Otro'];
const base = () => process.env.EXPO_PUBLIC_APP_URL || (Platform.OS === 'web' ? location.origin : '');
const regla = (hasta: string, f?: Formato) => (+new Date(hasta) > Date.now() ? `Si cancelas antes del ${fecha(hasta, f)} a las ${hora(hasta, f)}, el local te devuelve el abono. Después no se devuelve.` : 'Falta poco para el evento: si cancelas, el abono no se devuelve.');

const Dato = ({ t, v }: { t: string; v: string }) => <Fila style={{ justifyContent: 'space-between', gap: 14 }}><T color={c.suave}>{t}</T><T fuerte style={{ flexShrink: 1, textAlign: 'right' }}>{v}</T></Fila>;
const Cabeza = ({ d, titulo }: { d: { formato?: Formato; noche: string; local: string; abre: string; imagen: string | null }; titulo: string }) => <View style={{ borderRadius: 26, overflow: 'hidden', minHeight: 170, justifyContent: 'flex-end' }}><Portada ruta={d.imagen} clave={d.noche} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra alto="95%" />
  <View style={{ padding: 18, gap: 3 }}><T t="gigante">{titulo}</T><T color={c.claro}>{d.noche}, {fecha(d.abre, d.formato)} desde las {hora(d.abre, d.formato)}</T></View></View>;

/** La mesa que ya reservé: qué incluye, el enlace para mi grupo y cómo cancelar. */
function Reservada({ r }: { r: MiMesa }) {
  const { recargar, avisar } = useDesvelo(); const { ocupado, correr } = useAccion(); const [cancela, setCancela] = useState(false);
  const enlace = `${base()}/c/${r.codigo}`, quedan = r.entradas - r.usadas, devuelve = r.abono > 0 && +new Date(r.devuelve_hasta) > Date.now();
  const compartir = () => correr(async () => {
    const texto = `Te espero en la mesa ${r.mesa}, ${r.noche}. Saca aquí tu entrada: ${enlace}`;
    try { await Share.share({ message: texto }); } catch (e) {
      if ((e as Error)?.name === 'AbortError') return; // cerró la ventana de compartir
      if (Platform.OS !== 'web') throw e; await navigator.clipboard.writeText(enlace).catch(() => { throw new Error('No se pudo copiar. Mantén presionado el enlace para copiarlo.'); }); avisar({ texto: 'Enlace copiado.' });
    }
  });
  return <Pantalla volver titulo="Tu mesa"><Cabeza d={r} titulo={r.mesa} />
    <Caja style={{ gap: 11 }}><T fuerte color={c.menta}>{r.estado === 'llego' ? 'Tu mesa te espera' : 'Reserva confirmada'}</T><Dato t="Sector" v={r.sector} /><Dato t="Personas" v={String(r.personas)} /><Dato t="Motivo" v={r.motivo} />{r.abono > 0 && <Dato t="Abono pagado" v={clp(r.abono, r.formato)} />}{r.minimo > 0 && <Dato t="Consumo mínimo" v={clp(r.minimo, r.formato)} />}
      <T t="chico" color={c.suave}>{r.abono > 0 ? 'El abono se descuenta de la cuenta de tu mesa. ' : ''}En la puerta, muestra tu entrada y tu {palabra('documento', r.formato)}: ahí ven tu mesa.</T></Caja>
    {!!r.codigo && <Caja style={{ gap: 12 }}><T t="sub">{quedan > 0 ? 'Invita a tu grupo' : 'Tu grupo está completo'}</T><T color={c.suave}>{r.usadas === 1 ? 'Va 1' : `Van ${r.usadas}`} de {r.entradas} entradas incluidas.{quedan > 0 ? ' Cada persona abre el enlace, ingresa con su teléfono y saca la suya sin pagar.' : ''}</T>
      {quedan > 0 && <><Boton disabled={ocupado} icono="enviar" onPress={compartir}>Compartir enlace</Boton><T t="chico" color={c.suave} style={{ userSelect: 'text' } as object}>{enlace.replace(/^https?:\/\//, '')}</T></>}</Caja>}
    {r.estado === 'confirmada' && (!cancela ? <Boton tono="texto" onPress={() => setCancela(true)}>Cancelar mi reserva</Boton> : <Caja style={{ gap: 12 }}><T t="sub">¿Cancelar tu mesa?</T><T color={c.suave}>{r.abono > 0 ? (devuelve ? `El local te devuelve ${clp(r.abono, r.formato)}.` : `Ya pasó el plazo: los ${clp(r.abono, r.formato)} del abono no se devuelven.`) : 'La mesa queda libre para otra persona.'}{r.codigo ? ' Las entradas incluidas que nadie ha usado, también la tuya, dejan de servir.' : ''}</T>
      <Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { const x = await rpc<{ devuelve: boolean }>('cancelar_mi_reserva', { p_reserva: r.id }); router.replace('/'); await Promise.all([cargarMesas(), recargar()]); avisar({ texto: x.devuelve ? 'Reserva cancelada. El local te devolverá el abono.' : 'Reserva cancelada.' }); })}>Sí, cancelar</Boton><Boton tono="texto" onPress={() => setCancela(false)}>Conservar mi mesa</Boton></Caja>)}</Pantalla>;
}

export default function ReservarMesa() {
  const { id } = useLocalSearchParams<{ id: string }>(), { recargar } = useDesvelo(), { ocupado, correr } = useAccion(), mias = useMesas();
  const [d, setD] = useState<Datos | null | undefined>(undefined), [error, setError] = useState(''), [sel, setSel] = useState(''), [k, setK] = useState(4), [motivo, setMotivo] = useState(MOTIVOS[0]), [nota, setNota] = useState('');
  const cargar = useCallback(() => rpc<Datos | null>('mesas_noche', { p_noche: id }).then((x) => { setD(x); setError(''); }).catch((e) => setError(mensaje(e))), [id]);
  useEffect(() => { cargar(); cargarMesas().catch(() => {}); const i = setInterval(cargar, 15000); return () => clearInterval(i); }, [cargar]);
  const mia = mias?.reservas.find((r) => r.noche_id === id); if (mia) return <Reservada r={mia} />;
  if (error && !d) return <Pantalla volver titulo="Reservar mesa"><T>{error}</T><Boton onPress={cargar}>Reintentar</Boton></Pantalla>;
  if (d === undefined || !mias) return <Pantalla volver titulo="Reservar mesa"><Hueco style={{ height: 170 }} /><Hueco style={{ height: 120 }} /><Hueco style={{ height: 120 }} /></Pantalla>;
  if (!d || !d.mesas.length) return <Pantalla volver titulo="Reservar mesa"><T t="sub">Esta noche no tiene mesas para reservar</T><T color={c.suave}>Puedes ir igual con tu entrada.</T></Pantalla>;
  const m = d.mesas.find((x) => x.id === sel && x.libre), personas = m ? Math.min(k, m.capacidad) : k;
  const reservar = (medio: Medio) => correr(async () => {
    try { await pagar(await rpc('reservar_mesa', { p_noche: id, p_mesa: m!.id, p_personas: personas, p_motivo: motivo, p_nota: nota.trim() }), medio); }
    catch (e) { await cargar(); throw e; }
    if (m!.entradas) await rpc('obtener_entrada', { p_noche: id }).catch(() => {}); // la suya queda lista; si falla, la saca desde el inicio
    await Promise.all([cargarMesas(), recargar()]);
  });
  const sectores = [...new Set(d.mesas.map((x) => x.sector))];
  return <Pantalla volver titulo="Reservar mesa" pie={m && <View style={{ padding: 18, paddingTop: 10, gap: 8 }}>{m.abono ? <Pago formato={d.formato} local={d.local_id} total={m.abono} texto="Pagar abono de" ocupado={ocupado} onPagar={reservar} /> : <Boton tono="coral" disabled={ocupado} onPress={() => reservar('webpay')}>Confirmar reserva</Boton>}</View>}>
    {!m && <Cabeza d={d} titulo="Elige tu mesa" />}
    {m ? <><Caja style={{ gap: 11 }}><Fila style={{ justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T t="titulo">{m.nombre}</T><T color={c.suave}>{m.sector}, {d.noche}</T></View><Boton tono="linea" onPress={() => setSel('')}>Cambiar</Boton></Fila>{!!m.descripcion && <T color={c.claro}>{m.descripcion}</T>}
        {m.abono > 0 && <Dato t="Abono ahora" v={clp(m.abono, d.formato)} />}{m.minimo > 0 && <Dato t="Consumo mínimo" v={clp(m.minimo, d.formato)} />}<Dato t="Entradas incluidas" v={m.entradas ? String(Math.min(m.entradas, personas)) : 'Ninguna'} /></Caja>
      <Fila style={{ justifyContent: 'space-between' }}><View><T fuerte>¿Cuántas personas?</T><T t="chico" color={c.suave}>Hasta {m.capacidad}, contándote</T></View><Fila style={{ gap: 14 }}><BotonIcono n="menos" etiqueta="Una persona menos" onPress={() => setK(Math.max(1, personas - 1))} /><T t="titulo" style={{ minWidth: 30, textAlign: 'center' }}>{personas}</T><BotonIcono n="mas" etiqueta="Una persona más" onPress={() => setK(Math.min(m.capacidad, personas + 1))} /></Fila></Fila>
      {m.entradas > 0 && personas > m.entradas && <T t="chico" color={c.suave}>{personas - m.entradas === 1 ? 'Una persona' : `${personas - m.entradas} personas`} del grupo compra su entrada aparte.</T>}
      <View style={{ gap: 10 }}><T fuerte>¿Qué celebran?</T><Chips etiqueta="Motivo de la reserva" ops={MOTIVOS} sel={[motivo]} onSel={setMotivo} /></View>
      <Campo etiqueta="Algo que el local deba saber (opcional)" value={nota} onChangeText={setNota} maxLength={200} placeholder="Llevamos torta" />
      <T t="chico" color={c.suave}>{m.abono > 0 ? `El abono se descuenta de la cuenta de tu mesa. ${regla(d.devuelve_hasta, d.formato)} ` : ''}El local verá tu nombre y tu teléfono para coordinar.</T></>
      : sectores.map((s) => <View key={s} style={{ gap: 10 }}><T t="sub">{s}</T>{d.mesas.filter((x) => x.sector === s).map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.nombre}, ${x.sector}, ${x.libre ? 'libre' : 'reservada'}`} accessibilityState={{ disabled: !x.libre }} disabled={!x.libre} onPress={() => setSel(x.id)} style={({ pressed }) => ({ backgroundColor: c.panel, borderRadius: 20, padding: 16, gap: 6, borderWidth: 1, borderColor: c.linea, opacity: x.libre ? (pressed ? 0.8 : 1) : 0.5 })}>
          <Fila style={{ justifyContent: 'space-between' }}><T t="sub">{x.nombre}</T>{x.libre ? <T fuerte color={c.lila2}>{x.abono ? `Abono ${clp(x.abono, d.formato)}` : 'Sin abono'}</T> : <T fuerte color={c.suave}>Reservada</T>}</Fila>
          <Fila style={{ gap: 6 }}><Icono n="explorar" s={16} color={c.suave} /><T color={c.suave} style={{ flex: 1 }}>{`Hasta ${x.capacidad} personas${x.entradas ? `, incluye ${x.entradas} entradas` : ''}${x.minimo ? `, consumo mínimo ${clp(x.minimo, d.formato)}` : ''}`}</T></Fila>{!!x.descripcion && x.libre && <T color={c.claro}>{x.descripcion}</T>}</Pressable>)}</View>)}
  </Pantalla>;
}
