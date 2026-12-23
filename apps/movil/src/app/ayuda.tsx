import { MOTIVOS_DENUNCIA } from 'comun';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useAccion, useDesvelo } from '@/lib/datos';
import { rpc } from '@/lib/sb';
import { Boton, c, Caja, Campo, Chips, Fila, Pantalla, T } from '@/ui';

export default function Ayuda() {
  const { noche: n, perfil, matches, recargar, avisar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const pr = useLocalSearchParams<{ user?: string; nombre?: string }>();
  const [zona, setZona] = useState<string | null>(null); const [enviada, setEnviada] = useState(false);
  const [quien, setQuien] = useState<{ id: string; nombre: string } | null>(pr.user ? { id: pr.user, nombre: pr.nombre ?? 'esta persona' } : null);
  const [motivo, setMotivo] = useState<string | null>(null); const [detalle, setDetalle] = useState(''); const [bloq, setBloq] = useState<{ user_id: string; nombre: string }[]>([]);
  const verBloq = useCallback(() => rpc('mis_bloqueos').then(setBloq).catch(() => {}), []);
  useEffect(() => { verBloq(); }, [verBloq]);
  const pedir = (z: string | null) => correr(async () => { await rpc('pedir_ayuda', { p_zona: n?.zonas.find((x) => x.nombre === z)?.id ?? null }); setEnviada(true); });
  const listo = async (t: string) => { setQuien(null); setMotivo(null); setDetalle(''); await recargar(); verBloq(); if (pr.user) router.dismissTo('/explorar'); avisar({ texto: t }); };
  return <Pantalla volver titulo="Ayuda">
    {n?.adentro ? <><Boton tono="ayuda" icono="escudo" style={{ minHeight: 76, borderRadius: 38 }} disabled={ocupado} onPress={() => pedir(zona)}>{enviada ? 'Avisar otra vez al staff' : 'Pedir ayuda al staff ahora'}</Boton>
      {enviada && <Caja style={{ backgroundColor: c.lilaFondo }}><T fuerte color={c.lila2}>El aviso llegó a seguridad del local.</T><T t="chico" color={c.lila2}>{zona ? `Te buscan en: ${zona}.` : 'Marca tu zona para que te encuentren más rápido.'} Si estás en peligro inmediato, llama a Carabineros al 133.</T></Caja>}
      <T t="chico" color={c.suave}>¿Dónde estás? No es obligatorio.</T><Chips etiqueta="Zona" ops={n.zonas.map((z) => z.nombre)} sel={zona ? [zona] : []} onSel={(z) => { setZona(z); if (enviada) pedir(z); }} /></>
      : <Caja><T color={c.suave}>El aviso al staff funciona cuando estás dentro del local. Si estás en peligro, llama a Carabineros al 133.</T></Caja>}
    <Caja><T t="sub">Bloquear o denunciar</T>
      {!quien ? matches.length ? <><T t="chico" color={c.suave}>¿A quién?</T><Chips etiqueta="Persona" ops={matches.map((m) => m.persona.nombre)} sel={[]} onSel={(o) => { const m = matches.find((x) => x.persona.nombre === o)!; setQuien({ id: m.persona.user_id, nombre: o }); }} /></> : <T t="chico" color={c.suave}>Aquí aparecen las personas con quienes hiciste match.</T>
        : <><T>{quien.nombre}</T><Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('bloquear', { p_user: quien.id }); await listo(`Bloqueaste a ${quien.nombre}. No se verán más y no recibe aviso.`); })}>Solo bloquear</Boton>
          <T t="chico" color={c.suave}>O denuncia. También queda bloqueada, y el local revisa el caso con los últimos mensajes del chat.</T><Chips etiqueta="Motivo" ops={MOTIVOS_DENUNCIA} sel={motivo ? [motivo] : []} onSel={setMotivo} />
          {motivo && <><Campo etiqueta="Cuéntanos más (opcional)" value={detalle} onChangeText={setDetalle} maxLength={500} multiline /><Boton disabled={ocupado} onPress={() => correr(async () => { await rpc('denunciar', { p_user: quien.id, p_motivo: motivo, p_detalle: detalle }); await listo('Denuncia enviada. Administración la revisa.'); })}>Enviar denuncia</Boton></>}
          <Boton tono="texto" onPress={() => { setQuien(null); setMotivo(null); }}>Cancelar</Boton></>}</Caja>
    {bloq.length > 0 && <Caja><T t="sub">Personas bloqueadas</T>{bloq.map((b) => <Fila key={b.user_id} style={{ justifyContent: 'space-between' }}><T>{b.nombre}</T><Boton tono="texto" onPress={() => correr(async () => { await rpc('desbloquear', { p_user: b.user_id }); verBloq(); await recargar(); })}>Desbloquear</Boton></Fila>)}</Caja>}
    {perfil && <Boton tono="linea" disabled={ocupado} onPress={() => correr(async () => { await rpc('guardar_perfil', { p: { invisible: !perfil.invisible } }); await recargar(); })}>{perfil.invisible ? 'Estás invisible. Volver a mostrarme' : 'Ponerme invisible por un rato'}</Boton>}
    <T t="chico" color={c.suave}>Nadie ve tu ubicación. Solo compartes una zona si tú la eliges.{n?.contacto ? ` Contacto del local: ${n.contacto}.` : ''}</T></Pantalla>;
}
