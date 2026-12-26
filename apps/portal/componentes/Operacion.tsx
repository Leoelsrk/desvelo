'use client';
import { clp, fecha, simbolo } from 'comun';
import { useState } from 'react';
import { enPlata, leer, useAccion } from '@/componentes/ui';
import { MEDIOS, wa } from '@/lib/operacion';
import { Fila, rpc, useDatos } from '@/lib/supabase';

export type Mensaje = { asunto: string; texto: string };
/** Mensaje listo para mandar desde el correo o el WhatsApp de la persona. Desvelo no lo envía solo. */
export function Enviar({ m, correo, telefono, pais, listo, rotulo, cerrar }: { m: Mensaje; correo?: string; telefono?: string; pais?: string; listo?: () => void; rotulo?: string; cerrar: () => void }) {
  const [t, setT] = useState(m.texto), [c, setC] = useState('Copiar texto');
  return <div className="mensaje pila"><label>Mensaje<textarea rows={Math.min(14, t.split('\n').length + 1)} value={t} onChange={(e) => setT(e.target.value)} /></label>
    <div className="fila"><a className="b p" href={`mailto:${encodeURIComponent(correo ?? '')}?subject=${encodeURIComponent(m.asunto)}&body=${encodeURIComponent(t)}`} target="_blank" rel="noreferrer">Abrir en mi correo</a><a className="b" href={`https://wa.me/${wa(telefono ?? '', pais)}?text=${encodeURIComponent(t)}`} target="_blank" rel="noreferrer">Abrir WhatsApp</a><button type="button" className="b" onClick={() => navigator.clipboard.writeText(t).then(() => setC('Copiado'), () => setC('Selecciona y copia a mano'))}>{c}</button></div>
    <p className="suave">{!correo && !telefono ? 'No hay correo ni teléfono guardado: elige a quién mandarlo al abrirlo. ' : telefono && !wa(telefono, pais) ? 'Al teléfono le falta el código del país, así que WhatsApp te pedirá elegir a quién mandarlo. ' : ''}Sale de tu propio correo o WhatsApp, y ahí lo revisas antes de enviar.</p>
    <div className="fila">{listo && <button type="button" className="b si" onClick={listo}>{rotulo ?? 'Ya lo envié'}</button>}<button type="button" className="b" onClick={cerrar}>Cerrar</button></div></div>;
}

/** Pagos anotados de un turno, una compra o una presentación. Solo registra: el pago se hace por fuera. */
export function Pagos({ tipo, id, total, listo, cerrar }: { tipo: 'turno' | 'compra' | 'artista'; id: string; total: number; listo: () => void; cerrar: () => void }) {
  const { datos, recargar } = useDatos(() => rpc<Fila[]>('pagos_anotados', { p_tipo: tipo, p_id: id }), [tipo, id]), a = useAccion(), [clave, setClave] = useState(() => crypto.randomUUID()), [sobra, setSobra] = useState(0), van = (datos ?? []).reduce((s, x) => s + x.monto, 0), falta = Math.max(0, total - van);
  if (!datos) return null; const hecho = () => { recargar(); listo(); };
  return <div className="mensaje pila"><p><b>{clp(total)}</b> acordado, <b>{clp(van)}</b> pagado{falta ? <>, faltan <b>{clp(falta)}</b></> : ''}</p>
    {!!datos.length && <ul className="renglones">{datos.map((x) => <li key={x.id}><span>{clp(x.monto)} con {x.medio}, {fecha(x.creado)}{x.por ? `, lo anotó ${x.por}` : ''}{x.nota ? `. ${x.nota}` : ''}</span><button className="enlace" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('quitar_pago', { p_pago: x.id }); hecho(); return 'Pago quitado del registro.'; })}>Quitar</button></li>)}</ul>}
    <form className="form" key={van} onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget), m = Number(f.monto); if (m > falta && sobra !== m) return setSobra(m); setSobra(0); a.correr(async () => { await rpc('anotar_pago', { p_tipo: tipo, p_id: id, p_monto: Number(f.monto), p_medio: f.medio, p_clave: clave, p_nota: f.nota }); setClave(crypto.randomUUID()); hecho(); return 'Pago anotado.'; }); }}>
      <label>Monto pagado ({simbolo()})<input name="monto" {...enPlata(falta || '')} min={enPlata(1).defaultValue} required /></label><label>Cómo se pagó<select name="medio">{MEDIOS.map((m) => <option key={m}>{m}</option>)}</select></label><label>Nota (opcional)<input name="nota" maxLength={200} placeholder="Número de transferencia" /></label>
      <div className="fila"><button className="b p" disabled={a.ocupado}>Anotar pago</button><button type="button" className="b" onClick={cerrar}>Cerrar</button></div></form>{!!sobra && <p className="aviso ojo" role="alert">{falta ? `Son ${clp(sobra - falta)} más de lo que falta.` : 'Ya estaba todo pagado.'} Si está bien, toca Anotar pago otra vez.</p>}{a.aviso}<p className="suave">Desvelo solo lleva la cuenta. La transferencia o el efectivo los haces tú.</p></div>;
}
export const contacto = (x: Fila) => [x.contacto, x.telefono, x.correo].filter(Boolean).join(', ');
