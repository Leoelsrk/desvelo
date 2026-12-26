import { clp, OPCIONES } from 'comun';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Perfil as P, useAccion, useDesvelo } from '@/lib/datos';
import { mascara } from '@/lib/fecha';
import { guardarTexto } from '@/lib/guardar';
import { cargarMesas, useMesas } from '@/lib/mesas';
import { mensaje, rpc, sb } from '@/lib/sb';
import { Boton, BotonIcono, c, Caja, Campo, Chips, Fila, Foto, Icono, Pantalla, Retrato, Sombra, T } from '@/ui';

type FotoG = { id: string; ruta: string; estado: 'pendiente' | 'aprobada' | 'rechazada' };
const GRUPOS: { k: keyof P & keyof typeof OPCIONES; t: string; a: string; max?: number }[] = [
  { k: 'disponibilidad', t: 'Disponibilidad ahora', a: 'Cámbiala durante la noche.' },
  { k: 'invitar', t: 'Me pueden invitar a', a: 'Elige las que quieras, o Hoy no, gracias.', max: 9 },
  { k: 'busco', t: 'Qué busco esta noche', a: 'Una opción.' },
  { k: 'vengo', t: 'Vengo', a: 'Una opción. Solo la ven tus matches.' },
  { k: 'intereses', t: 'Intereses', a: 'Hasta 5. Sirven para el rompehielos.', max: 5 },
  { k: 'musica', t: 'Tu música', a: 'Para encontrar temas en común.', max: 9 },
  { k: 'rango', t: 'Edades que quieres ver', a: 'Solo mayores de 18 con edad verificada.' },
];
const edad = (n: string) => { const h = new Date(), d = new Date(n + 'T00:00:00'); return h.getFullYear() - d.getFullYear() - (h < new Date(h.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0); };

/** Sección que se abre al tocarla. Cerrada, muestra lo que ya elegiste. */
function Seccion({ t, resumen, abierta, children }: { t: string; resumen: string; abierta?: boolean; children: ReactNode }) {
  const [ver, setVer] = useState(!!abierta);
  return <View style={{ backgroundColor: c.panel, borderRadius: 22 }}><Pressable accessibilityRole="button" aria-expanded={ver} accessibilityLabel={t} onPress={() => setVer(!ver)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18 }}><View style={{ flex: 1, minWidth: 0 }}><T t="sub">{t}</T>{!ver && <T unaLinea color={c.suave}>{resumen}</T>}</View><View style={{ transform: [{ rotate: ver ? '180deg' : '0deg' }] }}><Icono n="abajo" color={c.suave} /></View></Pressable>
    {ver && <View style={{ padding: 18, paddingTop: 0, gap: 18 }}>{children}</View>}</View>;
}

export default function Perfil() {
  const mesas = useMesas(), { perfil, noche, uid, recargar, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [txt, setTxt] = useState({ nombre: perfil?.nombre ?? '', ciudad: perfil?.ciudad ?? '', trabajo: perfil?.trabajo ?? '', frase: perfil?.frase ?? '' });
  const [nac, setNac] = useState<string | null>(null);
  const [ig, setIg] = useState(perfil?.instagram ?? '');
  const [fotos, setFotos] = useState<FotoG[]>([]); const [consent, setConsent] = useState<string | null>(null); const [borrar, setBorrar] = useState(false); const [quitaG, setQuitaG] = useState(false); const [quitaS, setQuitaS] = useState(false);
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
  // Se guarda al tocar. La primera vez falta aceptar, y se dice ahí mismo.
  const tocar = (nuevo: typeof sens) => { setSens(nuevo); if (consent) return; correr(async () => { const { data, error } = await sb.from('consentimientos').select('id').eq('tipo', 'sensibles').is('revocado_en', null).limit(1); if (error) throw new Error(mensaje(error)); if (data.length) { try { await rpc('guardar_sensibles', { p_situacion: nuevo.situacion, p_genero: nuevo.genero, p_mostrar: nuevo.mostrar, p_acepto: false }); } catch (x) { setSens(sens); throw x; } await recargar(); avisar({ texto: 'Guardado.' }); } else setConsent(await rpc<string>('texto_consentimiento', { p_tipo: 'sensibles' })); }); };
  const grupo = (k: string) => { const g = GRUPOS.find((x) => x.k === k)!, v = perfil[g.k]; return <View key={k} style={{ gap: 10 }}><View><T fuerte>{g.t}</T><T t="chico" color={c.suave}>{g.a}</T></View><Chips etiqueta={g.t} ops={OPCIONES[g.k]} sel={Array.isArray(v) ? v : v ? [v as string] : []} onSel={(o) => elegir(g, o)} /></View>; };
  const portada = noche?.espejo ?? fotos.find((f) => f.estado === 'aprobada'), lista = (...v: (string | string[] | null)[]) => v.flat().filter(Boolean).join(', ') || 'Sin completar';
  const cuadro = { width: 108, height: 144, borderRadius: 18 };

  return <Pantalla titulo="Tu perfil">
    <View style={{ height: 300, borderRadius: 28, overflow: 'hidden', justifyContent: 'flex-end' }}><Retrato p={{ user_id: perfil.user_id, nombre: perfil.nombre, fotos: portada ? [portada] : [] }} letra={140} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra />
      <View style={{ padding: 18 }}><T t="gigante">{perfil.nombre}, {edad(perfil.nacimiento)}</T><T color={c.claro}>{perfil.invisible ? 'Estás invisible: nadie te ve' : noche?.adentro ? 'Edad verificada, visible en el local' : 'Se activa cuando entras al local'}</T></View></View>
    <View style={{ gap: 10 }}><T t="sub">Tus fotos</T><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 18 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Foto del espejo" onPress={() => router.push('/espejo')} style={[cuadro, { borderWidth: 2, borderColor: c.lila, borderStyle: noche?.espejo ? 'solid' : 'dashed', overflow: 'hidden', justifyContent: 'flex-end', padding: 10, gap: 6 }]}>{noche?.espejo ? <Foto foto={noche.espejo} alt="Tu foto del espejo" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} /> : <Icono n="camara" color={c.lila} />}<T t="chico" fuerte color={noche?.espejo ? c.tinta : c.lila2}>{noche?.espejo ? 'De hoy' : `Foto del espejo${noche && !noche.espejo_likes_dados ? `, +${noche.reglas.espejo} likes` : ''}`}</T></Pressable>
      {fotos.map((f) => <View key={f.id} style={[cuadro, { overflow: 'hidden', justifyContent: 'space-between' }]}><Foto foto={f} alt="Foto de tu galería" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} /><BotonIcono n="cerrar" etiqueta="Quitar foto" style={{ alignSelf: 'flex-end', margin: 6, width: 34, height: 34, backgroundColor: 'rgba(12,9,20,.7)' }} onPress={() => { if (!ocupado) correr(async () => { await rpc('quitar_foto', { p_foto: f.id }); await cargarFotos(); }); }} />{f.estado === 'pendiente' && <View style={{ backgroundColor: 'rgba(12,9,20,.8)', padding: 7 }}><T t="chico" fuerte style={{ textAlign: 'center' }}>En revisión</T></View>}</View>)}
      {fotos.length < 4 && <Pressable accessibilityRole="button" accessibilityLabel="Agregar foto" disabled={ocupado} onPress={agregar} style={[cuadro, { backgroundColor: c.panel2, alignItems: 'center', justifyContent: 'center', gap: 6 }]}><Icono n="mas" color={c.lila} /><T t="chico" fuerte color={c.lila2}>Agregar</T></Pressable>}</ScrollView>
      <T t="chico" color={c.suave}>Primero va la del espejo de esta noche. En la galería puedes sumar hasta 4, y el local las revisa antes de publicarlas.</T></View>
    <Caja style={{ gap: 18 }}>{grupo('disponibilidad')}{grupo('invitar')}</Caja>
    <Seccion t="Qué buscas esta noche" resumen={lista(perfil.busco, perfil.vengo, perfil.rango === 'Todas' ? 'todas las edades' : `${perfil.rango} años`)}>{grupo('busco')}{grupo('vengo')}{grupo('rango')}</Seccion>
    <Seccion t="Música e intereses" resumen={lista(perfil.musica, perfil.intereses)}>{grupo('musica')}{grupo('intereses')}</Seccion>
    <Seccion t="Sobre ti" resumen={lista(perfil.frase, perfil.trabajo, perfil.ciudad)}><Campo etiqueta="Nombre o apodo" value={txt.nombre} maxLength={30} onChangeText={(v) => setTxt({ ...txt, nombre: v })} /><Campo etiqueta="Tu frase de esta noche (hasta 80 letras)" value={txt.frase} maxLength={80} onChangeText={(v) => setTxt({ ...txt, frase: v })} /><Campo etiqueta="Trabajo o estudio (opcional)" value={txt.trabajo} maxLength={40} onChangeText={(v) => setTxt({ ...txt, trabajo: v })} /><Campo etiqueta="Ciudad (opcional)" value={txt.ciudad} maxLength={40} onChangeText={(v) => setTxt({ ...txt, ciudad: v })} />{cambiado && <Boton disabled={ocupado || txt.nombre.trim().length < 2} onPress={() => guardar(txt)}>Guardar</Boton>}</Seccion>
    <Seccion t="Instagram" resumen={perfil.instagram ? `@${perfil.instagram}, solo con quien tú elijas` : 'Opcional, solo si quieres'}><T color={c.suave}>No aparece en tu perfil y el local no lo ve. Cuando tengas un match, tú decides si se lo compartes para seguir hablando después de la noche.</T><Campo etiqueta="Tu usuario" value={ig} maxLength={80} autoCapitalize="none" autoCorrect={false} onChangeText={setIg} />
      {ig.trim() !== (perfil.instagram ?? '') && <Boton disabled={ocupado} onPress={() => correr(async () => { await rpc('guardar_instagram', { p_usuario: ig }); await recargar(); avisar({ texto: ig.trim() ? 'Instagram guardado.' : 'Instagram borrado.' }); })}>Guardar</Boton>}</Seccion>
    <Seccion t="Situación, género y a quién ver" resumen={consent && cambioS ? 'Sin guardar: abre y acepta' : haySens ? lista(perfil.situacion, perfil.genero, perfil.mostrar && `ver a ${perfil.mostrar.toLowerCase()}`) : 'Opcional, solo si quieres'}><T color={c.suave}>Son datos sensibles. Los pedimos con tu consentimiento expreso y puedes borrarlos cuando quieras. Sin ellos, igual usas toda la app.</T>
      {([['situacion', 'Situación sentimental'], ['genero', 'Mi género'], ['mostrar', 'Quiero ver a']] as const).map(([k, t]) => <View key={k} style={{ gap: 10 }}><T fuerte>{t}</T><Chips etiqueta={t} ops={OPCIONES[k]} sel={sens[k] ? [sens[k]!] : []} onSel={(o) => { if (ocupado) return; if (k === 'genero' && sens.genero === o && perfil.genero && noche?.adentro) { setQuitaG(true); return; } setQuitaG(false); tocar({ ...sens, [k]: sens[k] === o ? null : o }); }} />
        {k === 'genero' && quitaG && sens.genero ? <><T color={c.claro}>Si lo quitas ahora, no podrás volver a elegirlo hasta que termine la noche.</T><View style={{ flexDirection: 'row', gap: 10 }}><Boton tono="linea" style={{ flex: 1 }} disabled={ocupado} onPress={() => setQuitaG(false)}>Dejarlo</Boton><Boton tono="linea" style={{ flex: 1 }} disabled={ocupado} onPress={() => { setQuitaG(false); tocar({ ...sens, genero: null }); }}>Quitarlo</Boton></View></> : k === 'genero' && noche?.adentro && <T t="chico" color={c.suave}>Adentro se elige una sola vez: queda así hasta que termine la noche.</T>}</View>)}
      {consent && cambioS ? <><T fuerte color={c.alerta}>Falta un paso: acepta para guardar lo que elegiste.</T><T color={c.claro}>{consent}</T><Boton disabled={ocupado} onPress={() => guardarSens(true)}>Acepto y guardar</Boton><Boton tono="texto" onPress={() => { setConsent(null); setSens({ situacion: perfil.situacion, genero: perfil.genero, mostrar: perfil.mostrar }); }}>No acepto, borrar lo elegido</Boton></> : null}
      {quitaS && <T color={c.claro}>Se borran tu situación, tu género y a quién quieres ver. Como ya estás adentro, no podrás volver a elegir tu género hasta que termine la noche.</T>}
      {haySens && <Boton tono={quitaS ? 'linea' : 'texto'} disabled={ocupado} onPress={() => (noche?.adentro && perfil.genero && !quitaS) ? setQuitaS(true) : correr(async () => { setQuitaS(false); await rpc('borrar_sensibles'); setSens({ situacion: null, genero: null, mostrar: null }); await recargar(); avisar({ texto: 'Datos sensibles borrados.' }); })}>{quitaS ? 'Sí, borrarlos' : 'Borrar mis datos sensibles'}</Boton>}{quitaS && <Boton tono="texto" onPress={() => setQuitaS(false)}>Dejarlos</Boton>}</Seccion>
    <Seccion t="Privacidad y cuenta" resumen={perfil.invisible ? 'Estás invisible' : 'Visibilidad, sesión y eliminar cuenta'}>
      <Boton tono="linea" disabled={ocupado} onPress={() => guardar({ invisible: !perfil.invisible })}>{perfil.invisible ? 'Volver a mostrarme' : 'Ponerme invisible por un rato'}</Boton>
      <Boton tono="linea" onPress={() => router.push('/privacidad')}>Qué hacemos con tus datos</Boton>
      <Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { const t = await guardarTexto('mis-datos-desvelo.json', JSON.stringify(await rpc('mis_datos'), null, 2)); if (t) avisar({ texto: t }); })}>Descargar una copia de mis datos</Boton>
      {nac === null ? <Boton tono="linea" onPress={() => setNac('')}>Corregir mi fecha de nacimiento</Boton> : <View style={{ gap: 10 }}><Campo etiqueta="Fecha de nacimiento (día-mes-año)" value={nac} keyboardType="number-pad" placeholder="15-03-1998" maxLength={10} onChangeText={(t) => setNac(mascara(t))} /><T t="chico" color={c.suave}>Solo se puede antes de tu primera entrada. Después, la puerta ya la revisó con tu documento.</T>
        <Boton disabled={ocupado || nac.length < 10} onPress={() => correr(async () => { await rpc('corregir_nacimiento', { p_fecha: nac.split('-').reverse().join('-') }); setNac(null); await recargar(); avisar({ texto: 'Fecha corregida.' }); })}>Guardar fecha</Boton><Boton tono="texto" onPress={() => setNac(null)}>Volver</Boton></View>}
      <Boton tono="linea" onPress={() => { sb.auth.signOut({ scope: 'local' }); }}>Cerrar sesión</Boton>
      {borrar ? <View style={{ gap: 10 }}><T t="sub">¿Eliminar tu cuenta?</T><T color={c.suave}>Se borran tu perfil, fotos, matches y mensajes. Pierdes tu entrada y tus pedidos sin retirar. No se puede deshacer.</T>{mesas?.reservas.map((r) => <Caja key={r.id} style={{ gap: 4 }}><T fuerte color={c.alerta}>También se cancela tu mesa {r.mesa} en {r.noche}</T><T color={c.claro}>{r.abono > 0 ? (r.devuelve_hasta && Date.now() <= +new Date(r.devuelve_hasta) ? `El local debe devolverte el abono de ${clp(r.abono, r.formato)}. ` : `El abono de ${clp(r.abono, r.formato)} no se devuelve. `) : ''}{r.entradas > r.usadas ? 'Las entradas de tu grupo que nadie ha usado dejan de servir.' : ''}</T></Caja>)}<Boton tono="ayuda" disabled={ocupado} onPress={() => correr(async () => { await rpc('eliminar_cuenta'); await sb.auth.signOut({ scope: 'local' }); avisar({ texto: 'Tu cuenta y tus datos se eliminaron.' }); })}>Eliminar definitivamente</Boton><Boton tono="texto" onPress={() => setBorrar(false)}>Volver</Boton></View> : <Boton tono="texto" onPress={() => { cargarMesas().catch(() => {}); setBorrar(true); }}>Eliminar mi cuenta</Boton>}</Seccion>
  </Pantalla>;
}
