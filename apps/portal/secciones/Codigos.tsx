'use client';
import { clp, fecha } from 'comun';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Ctx, Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { bajar } from '@/lib/bajar';
import { leerInvitados } from '@/lib/lista';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';

export const APP = (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/+$/, ''), enlaceDe = (codigo: string) => `${APP}/c/${codigo}`;
export const azar = () => { const l = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => l[b % l.length]).join(''); };
const limpio = (t: string) => t.normalize('NFD').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 20);
type Tipo = 'cortesia' | 'descuento' | 'enlace';
const TIPOS: Record<Tipo, [string, string]> = {
  cortesia: ['Cortesía', 'Entrada gratis para una cantidad de personas: cumpleaños, prensa, amigos del local.'],
  descuento: ['Descuento', 'Un porcentaje menos en la entrada o en la barra para quien escanee el QR.'],
  enlace: ['Enlace de relacionador', 'No rebaja nada: cuenta cuánta gente trajo cada relacionador público, marca o red social.'],
};
const que = (c: Fila) => (c.tipo === 'cortesia' ? 'Entrada gratis' : c.tipo === 'enlace' ? 'Solo mide' : `${c.descuento_pct}% en ${c.aplica === 'entrada' ? 'la entrada' : c.aplica === 'barra' ? 'la barra' : 'la barra, sin alcohol'}`);

function Compartir({ c }: { c: Fila }) {
  const [qr, setQr] = useState(''); const a = useAccion(), enlace = enlaceDe(c.codigo);
  useEffect(() => { QRCode.toDataURL(enlace, { width: 1000, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1B1429', light: '#FFFFFF' } }).then(setQr); }, [enlace]);
  const texto = `${c.tipo === 'cortesia' ? 'Te regalo una entrada' : c.tipo === 'enlace' ? 'Compra aquí tu entrada' : `Tienes ${que(c)}`}${c.noche ? ` para ${c.noche_publica}` : ''}: ${enlace}`;
  return <div className="compartir">{qr && // eslint-disable-next-line @next/next/no-img-element
    <img src={qr} alt={`Código QR que abre ${enlace}`} />}<div className="pila"><p>Envía el enlace o imprime el QR. Al abrirlo, la persona ve el beneficio y lo usa con su teléfono.</p><p className="suave enlace-largo">{enlace.replace(/^https?:\/\//, '')}</p>
      <div className="fila"><button className="b chico p" onClick={() => a.correr(async () => { await navigator.clipboard.writeText(enlace); return 'Enlace copiado.'; })}>Copiar enlace</button>
        <a className="b chico" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(texto)}`}>Enviar por WhatsApp</a>
        <button className="b chico" disabled={!qr} onClick={() => a.correr(async () => bajar(await (await fetch(qr)).blob(), `qr-${c.codigo.toLowerCase()}.png`))}>Descargar QR</button></div>{a.aviso}</div></div>;
}

export default function Codigos({ local }: Ctx) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('codigos_local', { p_local: local }), [local], 20000);
  const noches = useDatos(async () => (await ok(sb.from('noches').select('id, nombre, abre, cierra, cerrada_en').eq('local_id', local).order('abre'))).filter((n: Fila) => !n.cerrada_en && +new Date(n.cierra) > Date.now()), [local]);
  const [vista, setVista] = useState<'codigos' | 'telefono'>('codigos'); const [tipo, setTipo] = useState<Tipo | null>(null); const [aplica, setAplica] = useState('entrada'); const [abierto, setAbierto] = useState('');
  const [noche, setNoche] = useState(''), [pegado, setPegado] = useState(''); const n = noche || noches.datos?.[0]?.id || '';
  const inv = useDatos(async () => (n && vista === 'telefono' ? ok(sb.from('invitados').select('*').eq('noche_id', n).order('nombre')) : []), [n, vista]);
  const a = useAccion(), lineas = leerInvitados(pegado), buenas = lineas.filter((l) => l.dato), malas = lineas.filter((l) => l.error);
  if (!APP) return <Error_ t="Falta configurar la dirección de la app web (NEXT_PUBLIC_APP_URL) en el servidor del portal." />;

  const crear = (f: Record<string, string>) => a.correr(async () => {
    const codigo = tipo === 'cortesia' ? azar() : limpio(f.codigo) || azar(); if (codigo.length < 4) throw new Error('El código necesita al menos 4 letras o números.');
    await ok(sb.from('codigos').insert({ local_id: local, tipo, codigo, nombre: f.nombre.trim(), noche_id: f.noche || null, aplica: tipo === 'descuento' ? aplica : 'entrada', descuento_pct: tipo === 'descuento' ? Number(f.pct) : 0, cupo: tipo === 'enlace' ? 5000 : Number(f.cupo) }).select())
      .catch(() => { throw new Error('No se pudo crear. Puede que ese código ya esté en uso: prueba con otro.'); });
    setTipo(null); await recargar(); setAbierto(codigo); return 'Listo. Ya puedes compartirlo.';
  });
  const agregar = () => a.correr(async () => {
    const hay = new Set(inv.datos?.map((x: Fila) => x.telefono)), nuevos = buenas.map((l) => l.dato!).filter((d) => !hay.has(d.telefono) && hay.add(d.telefono));
    for (const d of nuevos) await ok(sb.from('invitados').insert({ ...d, noche_id: n }).select());
    setPegado(malas.map((l) => l.texto).join('\n')); inv.recargar(); return nuevos.length ? `${nuevos.length === 1 ? '1 persona agregada' : `${nuevos.length} personas agregadas`} a la lista.` : 'Esas personas ya estaban en la lista.';
  });
  const nocheObligada = tipo === 'cortesia' || (tipo === 'descuento' && aplica !== 'entrada');

  return <><Error_ t={error} /><div className="opciones" role="group" aria-label="Forma de repartir"><button aria-pressed={vista === 'codigos'} onClick={() => setVista('codigos')}>Con QR o enlace</button><button aria-pressed={vista === 'telefono'} onClick={() => setVista('telefono')}>Lista por teléfono</button></div>
    {vista === 'codigos' && <>
      <div className="tipos">{(Object.keys(TIPOS) as Tipo[]).map((t) => <button key={t} aria-pressed={tipo === t} onClick={() => { setTipo(tipo === t ? null : t); setAplica('entrada'); a.setAviso(null); }}><b>{TIPOS[t][0]}</b><span>{TIPOS[t][1]}</span></button>)}</div>{a.aviso}
      {tipo && <form className="caja form" key={tipo} onSubmit={(e) => { e.preventDefault(); crear(leer(e.currentTarget)); }}>
        <label>{tipo === 'cortesia' ? 'Para quién o por qué' : tipo === 'enlace' ? 'Nombre de quien lo comparte' : 'Nombre del descuento'}<input name="nombre" required maxLength={60} placeholder={tipo === 'cortesia' ? 'Cumpleaños de Fran' : tipo === 'enlace' ? 'Cata, relaciones públicas' : 'Amigos del local'} /></label>
        {tipo === 'descuento' && <><label>Se aplica en<select value={aplica} onChange={(e) => setAplica(e.target.value)}><option value="entrada">La entrada</option><option value="barra">Toda la barra</option><option value="barra_sin_alcohol">La barra, solo sin alcohol</option></select></label><label>Descuento (%)<input name="pct" type="number" min={1} max={99} defaultValue={20} required /></label></>}
        <label>Evento<select name="noche" required={nocheObligada} key={String(nocheObligada)}>{!nocheObligada && <option value="">Todos los eventos</option>}{noches.datos?.map((x: Fila) => <option key={x.id} value={x.id}>{x.nombre}, {fecha(x.abre)}</option>)}</select></label>
        {tipo !== 'enlace' && <label>Para cuántas personas<input name="cupo" type="number" min={1} max={5000} defaultValue={tipo === 'cortesia' ? 10 : 100} required /></label>}
        {tipo !== 'cortesia' && <label>Código (opcional)<input name="codigo" maxLength={20} placeholder="AMIGOS20" autoCapitalize="characters" /></label>}
        <button className="b p" disabled={a.ocupado}>Crear</button>
        <p className="suave ancho">{tipo === 'cortesia' ? 'El código se genera solo, para que nadie lo adivine. Cada persona lo usa una vez y recepción igual revisa su documento.' : tipo === 'enlace' ? 'Verás cuántas entradas se compraron con ese enlace y cuánta gente entró de verdad.' : aplica === 'entrada' ? 'Cada persona lo usa en una sola entrada.' : 'Cada persona lo canjea una vez y le sirve toda esa noche. Si además hay una promoción, se aplica el descuento mayor.'}</p></form>}
      {datos?.length === 0 && <Vacio>Todavía no hay códigos. Elige arriba qué quieres repartir.</Vacio>}
      <div className="eventos">{datos?.map((c) => { const entrada = c.aplica === 'entrada'; return <article key={c.id} className="caja pila"><div className="fila entre"><div><h3>{c.nombre}</h3><p className="suave">{que(c)}, {c.noche ?? 'todos los eventos'}. Código {c.codigo}</p></div><span className={`eti ${!c.vale ? '' : c.usos >= c.cupo ? 'ojo' : 'ok'}`}>{!c.activo ? 'Pausado' : !c.vale ? 'Terminó' : c.usos >= c.cupo ? 'Agotado' : 'Activo'}</span></div>
        <div className="cuentas"><div><b>{c.usos}{c.tipo !== 'enlace' && <small> de {c.cupo}</small>}</b><span>{c.tipo === 'enlace' ? 'lo abrieron con su cuenta' : 'lo canjearon'}</span></div>{entrada && <><div><b>{c.entradas}</b><span>sacaron entrada</span></div><div><b>{c.entraron}</b><span>entraron</span></div>{c.tipo !== 'cortesia' && <div><b>{clp(c.venta)}</b><span>en entradas</span></div>}</>}</div>
        <div className="fila">{c.vale && <button className="b chico" aria-expanded={abierto === c.codigo} onClick={() => setAbierto(abierto === c.codigo ? '' : c.codigo)}>{abierto === c.codigo ? 'Ocultar QR' : 'Ver QR y compartir'}</button>}{(c.vale || !c.activo) && <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await ok(sb.from('codigos').update({ activo: !c.activo }).eq('id', c.id).select()); recargar(); })}>{c.activo ? 'Pausar' : 'Reactivar'}</button>}</div>
        {abierto === c.codigo && c.vale && <Compartir c={c} />}</article>; })}</div></>}
    {vista === 'telefono' && <div className="caja pila"><div><h3>Cortesías por teléfono</h3><p className="suave">Quien ingrese a la app con ese teléfono ve su entrada gratis. No hay que enviarle nada.</p></div>
      <label>Evento<select value={n} onChange={(e) => setNoche(e.target.value)}>{noches.datos?.map((x: Fila) => <option key={x.id} value={x.id}>{x.nombre}, {fecha(x.abre)}</option>)}</select></label>
      <label>Una persona por línea: nombre y teléfono<textarea rows={4} value={pegado} onChange={(e) => setPegado(e.target.value)} placeholder={'Camila Rojas 9 1234 5678\nDiego Soto, 9 8765 4321'} /></label>{malas.slice(0, 4).map((l, i) => <p key={i} className="aviso ojo">“{l.texto}”: {l.error}</p>)}
      <div><button className="b p" disabled={!buenas.length || !n || a.ocupado} onClick={agregar}>{buenas.length > 1 ? `Agregar ${buenas.length} personas` : 'Agregar a la lista'}</button></div>{a.aviso}
      {inv.datos?.map((i: Fila) => <div key={i.id} className="fila entre"><span>{i.nombre}, +{i.telefono}</span><button className="b chico" onClick={() => a.correr(async () => { await ok(sb.from('invitados').delete().eq('id', i.id).select()); inv.recargar(); })}>Quitar</button></div>)}
      {inv.datos?.length === 0 && <p className="suave">Nadie en la lista de este evento todavía.</p>}</div>}
  </>;
}
