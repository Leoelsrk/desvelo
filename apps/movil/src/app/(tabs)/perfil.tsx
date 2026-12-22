import { OPCIONES } from 'comun';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Perfil as P, useAccion, useDesvelo } from '@/lib/datos';
import { mensaje, rpc, sb } from '@/lib/sb';
import { Boton, c, Caja, Campo, Chips, Fila, Foto, Pantalla, T } from '@/ui';

type FotoG = { id: string; ruta: string; estado: 'pendiente' | 'aprobada' | 'rechazada' };
const GRUPOS: { k: keyof P & keyof typeof OPCIONES; t: string; a: string; max?: number }[] = [
  { k: 'disponibilidad', t: 'Disponibilidad ahora', a: 'Cámbiala durante la noche.' },
  { k: 'invitar', t: 'Me pueden invitar a', a: 'Elige las que quieras, o Hoy no, gracias.', max: 9 },
  { k: 'busco', t: 'Qué busco esta noche', a: 'Una opción.' },
  { k: 'vengo', t: 'Vengo', a: 'Una opción.' },
  { k: 'intereses', t: 'Intereses', a: 'Hasta 5. Sirven para el rompehielos.', max: 5 },
  { k: 'musica', t: 'Tu música', a: 'Para encontrar temas en común.', max: 9 },
  { k: 'rango', t: 'Edades que quieres ver', a: 'Solo mayores de 18 con edad verificada.' },
];
const edad = (n: string) => { const h = new Date(), d = new Date(n + 'T00:00:00'); return h.getFullYear() - d.getFullYear() - (h < new Date(h.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0); };

export default function Perfil() {
  const { perfil, noche, uid, recargar, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [txt, setTxt] = useState({ nombre: perfil?.nombre ?? '', ciudad: perfil?.ciudad ?? '', trabajo: perfil?.trabajo ?? '', frase: perfil?.frase ?? '' });
  const [fotos, setFotos] = useState<FotoG[]>([]); const [consent, setConsent] = useState<string | null>(null); const [borrar, setBorrar] = useState(false);
  const [sens, setSens] = useState({ situacion: perfil?.situacion ?? null, genero: perfil?.genero ?? null, mostrar: perfil?.mostrar ?? null });
  const cargarFotos = useCallback(async () => { const { data } = await sb.from('fotos').select('id,ruta,estado').eq('tipo', 'galeria').is('retirada_en', null).neq('estado', 'rechazada').order('creado'); if (data) setFotos(data as FotoG[]); }, []);
  useEffect(() => { cargarFotos(); }, [cargarFotos]);
  if (!perfil) return null;
  const guardar = (p: object) => correr(async () => { await rpc('guardar_perfil', { p }); await recargar(); });
  const elegir = (g: (typeof GRUPOS)[number], o: string) => {
    if (!g.max) return guardar({ [g.k]: perfil[g.k] === o && (g.k === 'busco' || g.k === 'vengo') ? null : o });
    const cur = perfil[g.k] as string[]; const NO = 'Hoy no, gracias';
    if (!cur.includes(o) && cur.length >= g.max) return avisar({ texto: `Puedes elegir hasta ${g.max}. Quita uno primero.`, mal: true });
    guardar({ [g.k]: cur.includes(o) ? cur.filter((x) => x !== o) : o === NO ? [NO] : [...cur.filter((x) => x !== NO), o] });
  };
  const agregar = () => correr(async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }); if (r.canceled) return;
    const a = r.assets[0]; const ctx = ImageManipulator.manipulate(a.uri); if (Math.max(a.width, a.height) > 1400) ctx.resize(a.width > a.height ? { width: 1400 } : { height: 1400 });
    const img = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 }); // al recomprimir se pierde el GPS de la foto
    const ruta = `galeria/${uid}/${Date.now()}.jpg`; const { error } = await sb.storage.from('fotos').upload(ruta, await (await fetch(img.uri)).arrayBuffer(), { contentType: 'image/jpeg' });
    if (error) throw new Error(mensaje(error)); await rpc('agregar_foto', { p_ruta: ruta }); await cargarFotos(); avisar({ texto: 'Foto agregada. Se publica cuando el local la revise.' });
  });
  const cambiado = (Object.keys(txt) as (keyof typeof txt)[]).some((k) => txt[k] !== (perfil[k] ?? ''));
  const haySens = !!(perfil.situacion || perfil.genero || perfil.mostrar); const cambioS = sens.situacion !== perfil.situacion || sens.genero !== perfil.genero || sens.mostrar !== perfil.mostrar;
  const guardarSens = (acepto: boolean) => correr(async () => { await rpc('guardar_sensibles', { p_situacion: sens.situacion, p_genero: sens.genero, p_mostrar: sens.mostrar, p_acepto: acepto }); setConsent(null); await recargar(); avisar({ texto: 'Guardado.' }); });
  const pedirConsent = () => correr(async () => { const { data, error } = await sb.from('consentimientos').select('id').eq('tipo', 'sensibles').is('revocado_en', null).limit(1); if (error) throw new Error(mensaje(error)); if (data.length) { await rpc('guardar_sensibles', { p_situacion: sens.situacion, p_genero: sens.genero, p_mostrar: sens.mostrar, p_acepto: false }); await recargar(); avisar({ texto: 'Guardado.' }); } else setConsent(await rpc<string>('texto_consentimiento', { p_tipo: 'sensibles' })); });
  const cuadro = { width: '31.5%' as const, aspectRatio: 3 / 4, borderRadius: 14 };

  return <Pantalla><Fila style={{ justifyContent: 'space-between' }}><T t="titulo">{perfil.nombre}, {edad(perfil.nacimiento)}</T>{noche?.adentro && <T t="chico" fuerte color={c.menta}>edad verificada</T>}</Fila>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Foto del espejo" onPress={() => router.push('/espejo')} style={[cuadro, { borderWidth: 2, borderColor: c.lila, borderStyle: noche?.espejo ? 'solid' : 'dashed', overflow: 'hidden', justifyContent: 'flex-end', padding: 8 }]}>{noche?.espejo && <Foto foto={noche.espejo} alt="Tu foto del espejo" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} />}<T t="chico" fuerte color={noche?.espejo ? c.tinta : c.lila2}>{noche?.espejo ? 'Espejo' : `Foto del espejo${noche && !noche.espejo_likes_dados ? ` · +${noche.reglas.espejo} likes` : ''}`}</T></Pressable>
      {fotos.map((f) => <View key={f.id} style={[cuadro, { overflow: 'hidden' }]}><Foto foto={f} alt="Foto de tu galería" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} />{f.estado === 'pendiente' && <View style={{ backgroundColor: c.fondo, padding: 5 }}><T t="chico">En revisión</T></View>}<View style={{ flex: 1 }} /><Boton tono="linea" etiqueta="Quitar foto" style={{ minHeight: 40, borderRadius: 0 }} disabled={ocupado} onPress={() => correr(async () => { await rpc('quitar_foto', { p_foto: f.id }); await cargarFotos(); })}>Quitar</Boton></View>)}
      {fotos.length < 4 && <Pressable accessibilityRole="button" disabled={ocupado} onPress={agregar} style={[cuadro, { borderWidth: 1, borderStyle: 'dashed', borderColor: '#6B5E86', alignItems: 'center', justifyContent: 'center' }]}><T t="chico" fuerte color={c.lila2}>+ Agregar</T></Pressable>}</View>
    <T t="chico" color={c.suave}>La primera foto es la del espejo de esta noche, que es la válida. En la galería puedes sumar hasta 4 más; el local las revisa antes de publicarlas.</T>
    <Caja><T t="sub">Lo básico</T><Campo etiqueta="Nombre o apodo" value={txt.nombre} maxLength={30} onChangeText={(v) => setTxt({ ...txt, nombre: v })} /><Campo etiqueta="Ciudad (opcional)" value={txt.ciudad} maxLength={40} onChangeText={(v) => setTxt({ ...txt, ciudad: v })} /><Campo etiqueta="Trabajo o estudio (opcional)" value={txt.trabajo} maxLength={40} onChangeText={(v) => setTxt({ ...txt, trabajo: v })} /><Campo etiqueta="Tu frase de esta noche (hasta 80 letras)" value={txt.frase} maxLength={80} onChangeText={(v) => setTxt({ ...txt, frase: v })} />{cambiado && <Boton disabled={ocupado || txt.nombre.trim().length < 2} onPress={() => guardar(txt)}>Guardar</Boton>}</Caja>
    {GRUPOS.map((g) => { const v = perfil[g.k]; return <View key={g.k} style={{ gap: 8 }}><View><T t="sub">{g.t}</T><T t="chico" color={c.suave}>{g.a}</T></View><Chips etiqueta={g.t} ops={OPCIONES[g.k]} sel={Array.isArray(v) ? v : v ? [v as string] : []} onSel={(o) => elegir(g, o)} /></View>; })}
    <Caja><T t="sub">Datos sensibles, opcionales</T><T t="chico" color={c.suave}>Los pedimos con tu consentimiento expreso y puedes borrarlos cuando quieras. Sin ellos, igual usas toda la app.</T>
      {([['situacion', 'Situación sentimental'], ['genero', 'Mi género'], ['mostrar', 'Quiero ver a']] as const).map(([k, t]) => <View key={k} style={{ gap: 6 }}><T fuerte t="chico">{t}</T><Chips etiqueta={t} ops={OPCIONES[k]} sel={sens[k] ? [sens[k]!] : []} onSel={(o) => setSens({ ...sens, [k]: sens[k] === o ? null : o })} /></View>)}
      {consent ? <><T t="chico" color={c.claro}>{consent}</T><Boton disabled={ocupado} onPress={() => guardarSens(true)}>Acepto y guardar</Boton><Boton tono="texto" onPress={() => setConsent(null)}>No acepto</Boton></> : cambioS && <Boton disabled={ocupado} onPress={pedirConsent}>Guardar estos datos</Boton>}
      {haySens && <Boton tono="texto" disabled={ocupado} onPress={() => correr(async () => { await rpc('borrar_sensibles'); setSens({ situacion: null, genero: null, mostrar: null }); await recargar(); avisar({ texto: 'Datos sensibles borrados.' }); })}>Borrar mis datos sensibles</Boton>}</Caja>
    <Boton tono="linea" disabled={ocupado} onPress={() => guardar({ invisible: !perfil.invisible })}>{perfil.invisible ? 'Estás invisible. Volver a mostrarme' : 'Ponerme invisible por un rato'}</Boton>
    <Boton tono="texto" onPress={() => { sb.auth.signOut({ scope: 'local' }); }}>Cerrar sesión</Boton>
    {borrar ? <Caja style={{ borderColor: c.alerta }}><T fuerte>¿Eliminar tu cuenta?</T><T t="chico" color={c.suave}>Se borran tu perfil, fotos, matches y mensajes. Pierdes tu entrada y tus pedidos sin retirar. No se puede deshacer.</T><Boton tono="ayuda" disabled={ocupado} onPress={() => correr(async () => { await rpc('eliminar_cuenta'); await sb.auth.signOut({ scope: 'local' }); })}>Eliminar definitivamente</Boton><Boton tono="texto" onPress={() => setBorrar(false)}>Volver</Boton></Caja> : <Boton tono="texto" onPress={() => setBorrar(true)}>Eliminar mi cuenta</Boton>}
  </Pantalla>;
}
