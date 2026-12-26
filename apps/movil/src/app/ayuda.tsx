import { hora, MOTIVOS_DENUNCIA } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Campo, Chips, Fila, Icono, Pantalla, Retrato, T } from '@/ui';

const MOTIVOS = ['Alguien me molesta', 'No me siento bien', 'Una amistad necesita ayuda', 'Perdí a mi grupo', 'Otra cosa'];
type Gente = { user_id: string; nombre: string; detalle?: string; fotos?: { ruta: string }[] };

const Paso = ({ listo, children }: { listo: boolean; children: ReactNode }) => <Fila style={{ gap: 12 }}><View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: listo ? c.menta : 'transparent', borderWidth: listo ? 0 : 2, borderColor: c.borde }}>{listo && <Icono n="listo" s={18} color={c.negro} />}</View><T fuerte={listo} color={listo ? c.tinta : c.suave} style={{ flex: 1, fontSize: 16 }}>{children}</T></Fila>;

/** Se elige a la persona por su foto: dos pueden llamarse igual. */
const Elegir = ({ gente, sel, onSel, etiqueta }: { gente: Gente[]; sel?: string | null; onSel: (g: Gente) => void; etiqueta: string }) => <View accessibilityLabel={etiqueta} style={{ gap: 8 }}>{gente.map((g) => { const on = sel === g.user_id; return <Pressable key={g.user_id} accessibilityRole="button" aria-pressed={on} accessibilityLabel={`${g.nombre}${g.detalle ? `, ${g.detalle}` : ''}`} onPress={() => onSel(g)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: 18, borderWidth: 2, borderColor: on ? c.lila : c.linea, backgroundColor: on ? c.lilaFondo : 'transparent', opacity: pressed ? 0.7 : 1 })}><Retrato p={g} letra={22} style={{ width: 52, height: 64, borderRadius: 12 }} /><View style={{ flex: 1 }}><T t="sub">{g.nombre}</T>{!!g.detalle && <T t="chico" color={c.suave}>{g.detalle}</T>}</View>{on && <Icono n="listo" color={c.lila} />}</Pressable>; })}</View>;

export default function Ayuda() {
  const { noche: n, perfil, matches, ayuda: s, recargar, verAyuda, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const pr = useLocalSearchParams<{ user?: string; nombre?: string }>();
  const [sena, setSena] = useState<string | null>(null), [zona, setZona] = useState<string | null>(null), [, latir] = useState(0);
  const [quien, setQuien] = useState<{ id: string; nombre: string } | null>(pr.user ? { id: pr.user, nombre: pr.nombre ?? 'esta persona' } : null);
  const [motivo, setMotivo] = useState<string | null>(null); const [detalle, setDetalle] = useState(''); const [bloq, setBloq] = useState<{ user_id: string; nombre: string }[]>([]);
  const verBloq = useCallback(() => rpc('mis_bloqueos').then(setBloq).catch(() => {}), []);
  useEffect(() => { verBloq(); verAyuda(); }, [verBloq, verAyuda]);
  const a = s?.ayuda ?? null, activa = !!a && a.estado !== 'atendida', zonas = s?.zonas ?? [];
  useEffect(() => { if (!activa) return; const i = setInterval(() => latir((x) => x + 1), 5000); return () => clearInterval(i); }, [activa]);
  const sinRespuesta = a?.estado === 'abierta' && Date.now() - +new Date(a.avisado_en) > 60000;
  const pedir = (p: { zona?: string | null; motivo?: string; sobre?: string; insistir?: boolean }) => correr(async () => { await rpc('pedir_ayuda', { p_zona: zonas.find((x) => x.nombre === p.zona)?.id ?? null, p_motivo: p.motivo ?? null, p_sobre: p.sobre ?? null, p_insistir: !!p.insistir }); await verAyuda(); });
  const listo = async (t: string) => { setQuien(null); setMotivo(null); setDetalle(''); await recargar(); verBloq(); if (pr.user) router.dismissTo('/explorar'); avisar({ texto: t }); };
  const gente: Gente[] = matches.map((m) => ({ user_id: m.persona.user_id, nombre: m.persona.nombre, fotos: m.persona.fotos, detalle: `Hicieron match a las ${hora(m.creado)}` }));
  const cerca = [...gente, ...bloq.filter((b) => !gente.some((g) => g.user_id === b.user_id)).map((b) => ({ ...b, detalle: 'Ya la bloqueaste' }))];
  const carabineros = <Boton tono="linea" onPress={() => { Linking.openURL('tel:133').catch(() => avisar({ texto: 'Marca 133 desde tu teléfono.', mal: true })); }}>Llamar a Carabineros, 133</Boton>;

  const denuncia = <Caja style={{ gap: 14 }}><T t="sub">Bloquear o denunciar</T>
      {!quien && (gente.length ? <><T color={c.suave}>¿A quién?</T><Elegir etiqueta="Persona" gente={gente} onSel={(g) => setQuien({ id: g.user_id, nombre: g.nombre })} /></> : <T color={c.suave}>Aquí aparecen las personas con quienes hiciste match.</T>)}
      {!quien && <T t="chico" color={c.suave}>¿No hicieron match? Búscala en Explorar, toca su foto y al final está Bloquear o denunciar. Si no la encuentras, cuéntaselo a seguridad.</T>}
      {quien && <><Fila style={{ gap: 14 }}><Retrato p={gente.find((g) => g.user_id === quien.id) ?? { user_id: quien.id, nombre: quien.nombre }} letra={22} style={{ width: 52, height: 64, borderRadius: 12 }} /><T t="titulo">{quien.nombre}</T></Fila><Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('bloquear', { p_user: quien.id }); await listo(`Bloqueaste a ${quien.nombre}. No se verán más y no recibe aviso.`); })}>Solo bloquear</Boton>
          <T color={c.suave}>O denuncia. También queda bloqueada, y el local revisa el caso con los últimos mensajes del chat.</T><Chips etiqueta="Motivo" ops={MOTIVOS_DENUNCIA} sel={motivo ? [motivo] : []} onSel={setMotivo} />
          {motivo && <><Campo etiqueta="Cuéntanos más (opcional)" value={detalle} onChangeText={setDetalle} maxLength={500} multiline /><Boton disabled={ocupado} onPress={() => correr(async () => { await rpc('denunciar', { p_user: quien.id, p_motivo: motivo, p_detalle: detalle }); await listo('Denuncia enviada. Administración la revisa.'); })}>{`Denunciar a ${quien.nombre}`}</Boton></>}
          <Boton tono="texto" onPress={() => { setQuien(null); setMotivo(null); }}>Cancelar</Boton></>}</Caja>;

  return <Pantalla volver titulo="Ayuda">
    {!!pr.user && denuncia /* se llegó aquí por esa persona: va primero, aunque haya un aviso abierto */}
    {!s?.puede ? <><Caja><T color={c.suave}>El aviso a seguridad funciona cuando estás dentro del local. Si estás en peligro, llama a Carabineros.</T></Caja>{carabineros}</>
      : activa ? <>
        <Caja style={{ backgroundColor: '#3A1C26', gap: 14 }}><T t="titulo">{a.estado === 'llego' ? 'Seguridad está contigo' : a.estado === 'en_camino' ? `Va ${a.va ?? 'seguridad'} hacia ti` : 'Tu aviso fue enviado'}</T>
          <Paso listo>Enviado a las {hora(a.creado)}</Paso><Paso listo={a.visto}>{a.visto ? 'Seguridad lo vio' : 'Esperando que seguridad lo vea'}</Paso><Paso listo={a.estado !== 'abierta'}>{a.estado === 'abierta' ? 'Alguien del equipo va hacia ti' : a.estado === 'llego' ? `Llegó ${a.va ?? 'seguridad'}` : `${a.va ?? 'Seguridad'} viene en camino`}</Paso>
          {a.estado !== 'llego' && <T color={c.claro}>{a.zona ? `Te buscan en ${a.zona}. Si puedes, quédate ahí, cerca de más gente.` : 'Marca abajo dónde estás, para que te encuentren antes.'}</T>}</Caja>
        {sinRespuesta && <Caja style={{ backgroundColor: '#5B1F2A' }}><T fuerte color="#FFD9D2">Todavía nadie confirma que va</T><T color="#FFD9D2">Acércate a la barra o a la puerta y di que necesitas ayuda. Si estás en peligro, llama a Carabineros.</T><Boton tono="ayuda" disabled={ocupado} onPress={() => pedir({ insistir: true })}>Avisar otra vez</Boton></Caja>}
        {carabineros}
        <T fuerte>¿Dónde estás?</T><Chips etiqueta="Zona" ops={zonas.map((z) => z.nombre)} sel={a.zona ? [a.zona] : []} onSel={(z) => pedir({ zona: z })} />
        <T fuerte>¿Qué pasa? Solo si quieres contarlo.</T><Chips etiqueta="Qué pasa" ops={MOTIVOS} sel={a.motivo ? [a.motivo] : []} onSel={(m) => pedir({ motivo: m })} />
        {a.sena && sena === null ? <Fila style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>Te reconocen por: {a.sena}</T><Boton tono="texto" onPress={() => setSena(a.sena)}>Cambiar</Boton></Fila> : <View style={{ gap: 10 }}><Campo etiqueta="¿Cómo te reconocen? No es obligatorio." value={sena ?? ''} onChangeText={setSena} maxLength={120} placeholder="Polera roja, junto a la columna" />{!!sena?.trim() && <Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('ayuda_sena', { p_sena: sena }); await verAyuda(); setSena(null); })}>Enviar a seguridad</Boton>}</View>}
        {a.motivo === MOTIVOS[0] && cerca.length > 0 && <><T fuerte>¿Es alguien de la app? No es obligatorio.</T><Elegir etiqueta="Quién te molesta" gente={cerca} sel={a.sobre} onSel={(g) => pedir({ sobre: g.user_id })} /></>}
        <Boton tono="texto" disabled={ocupado} onPress={() => correr(async () => { await rpc('anular_ayuda'); await verAyuda(); avisar({ texto: 'Le avisamos a seguridad que estás bien.' }); })}>{a.estado === 'abierta' ? 'Estoy bien, fue sin querer' : 'Ya estoy bien, cerrar el aviso'}</Boton></>
      : <>{a && <Caja><T fuerte>Seguridad cerró tu aviso</T><T color={c.suave}>Si todavía necesitas ayuda, pide otra vez. Van de nuevo.</T></Caja>}
        <Boton tono="ayuda" icono="escudo" style={{ minHeight: 76, borderRadius: 38 }} disabled={ocupado} onPress={() => pedir({ zona })}>Pedir ayuda al staff ahora</Boton>
        <T fuerte>¿Dónde estás? No es obligatorio.</T><Chips etiqueta="Zona" ops={zonas.map((z) => z.nombre)} sel={zona ? [zona] : []} onSel={(z) => setZona(zona === z ? null : z)} />
        <T t="chico" color={c.suave}>Seguridad ve tu nombre, tu zona y, si subiste una, tu foto para encontrarte. Nadie más se entera de quién pidió ayuda.</T>{carabineros}</>}
    {!pr.user && denuncia}
    {bloq.length > 0 && <Caja><T t="sub">Personas bloqueadas</T>{bloq.map((b) => <Fila key={b.user_id} style={{ justifyContent: 'space-between' }}><T>{b.nombre}</T><Boton tono="texto" onPress={() => correr(async () => { await rpc('desbloquear', { p_user: b.user_id }); verBloq(); await recargar(); })}>Desbloquear</Boton></Fila>)}</Caja>}
    {perfil && <Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('guardar_perfil', { p: { invisible: !perfil.invisible } }); await recargar(); })}>{perfil.invisible ? 'Estás invisible. Volver a mostrarme' : 'Ponerme invisible por un rato'}</Boton>}
    <T t="chico" color={c.suave}>Nadie ve tu ubicación. Solo compartes una zona si tú la eliges.{n?.contacto ? ` Contacto del local: ${n.contacto}.` : ''}</T></Pantalla>;
}
