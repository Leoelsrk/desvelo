'use client';
import { clp, fecha, formato, hora, palabra, simbolo } from 'comun';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import { ConMotivo, aUnidad, Ctx, deUnidad, Error_, useAccion, Vacio } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';
import { APP, enlaceDe } from './Codigos';
import { MEDIOS } from './Cobrar';

/** Una entrada de papel: la puerta la escanea, y con la cámara del teléfono se pasa a la app. */
function Boleto({ codigo, noche }: { codigo: string; noche: string }) {
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL(APP ? enlaceDe(codigo) : codigo, { width: 480, margin: 2, color: { dark: '#1B1429', light: '#FFFFFF' } }).then(setQr); }, [codigo]);
  // eslint-disable-next-line @next/next/no-img-element
  return <figure className="boleto">{qr && <img src={qr} alt={`Código QR de la entrada ${codigo}`} />}<figcaption><b>{codigo}</b><span>{noche}</span></figcaption></figure>;
}

/** Entradas que se venden en el local. Precio ya puesto, cuántas y cómo pagó: la forma de pago cierra la venta. */
export default function Ventanilla({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('ventanilla_estado', { p_local: local }), [local], 10000);
  const [cual, setCual] = useState(''), [k, setK] = useState(1), [precio, setPrecio] = useState<string | null>(null), [entran, setEntran] = useState(true), [boletos, setBoletos] = useState<{ codigos: string[]; noche: string } | null>(null);
  const clave = useRef(crypto.randomUUID()), a = useAccion(); // si se corta la red y se repite, no vende dos veces
  const noches: Fila[] = d?.noches ?? [], n = noches.find((x) => x.id === cual) ?? noches.find((x) => x.abierta) ?? noches[0];
  const cambia = () => { clave.current = crypto.randomUUID(); };
  if (error && !d) return <Error_ t={error} />; if (!d) return null; if (!n) return <Vacio>No hay eventos por venir. Administración los crea en Eventos.</Vacio>;
  const valor = precio === null ? n.precio : Number(aUnidad(precio || '0')) || 0, pasan = n.abierta && entran, falta = n.abierta ? d.aforo - n.ingresados : null;
  const vender = (medio: string) => a.correr(async () => {
    const r = await rpc('ventanilla_vender', { p_local: local, p_noche: n.id, p_cantidad: k, p_precio: valor, p_medio: medio, p_clave: clave.current, p_entran: pasan });
    cambia(); setK(1); setPrecio(null); setBoletos(pasan ? null : { codigos: r.codigos, noche: n.nombre }); recargar();
    return pasan ? `${k === 1 ? 'Vendida y adentro' : `Vendidas ${k}, y adentro`}: ${clp(r.total)}. Van ${r.ingresados} personas.` : `${k === 1 ? 'Entrada vendida' : `${k} entradas vendidas`}: ${clp(r.total)}. ${k === 1 ? 'Este es su código.' : 'Estos son sus códigos.'}`;
  });
  if (boletos) return <section className="caja pila boletos" aria-label="Códigos de las entradas"><div className="fila entre no-imprime"><div><h2>{boletos.codigos.length === 1 ? 'Su entrada' : 'Sus entradas'}</h2><p className="suave">Al leer el código con la cámara del teléfono, la entrada pasa a la app sin pagar de nuevo.</p></div><div className="fila"><button className="b" onClick={() => print()}>Imprimir</button><button className="b p" onClick={() => { a.setAviso(null); setBoletos(null); }}>Listo, vender otra</button></div></div>
      {a.aviso}<div className="hojas">{boletos.codigos.map((x) => <Boleto key={x} codigo={x} noche={boletos.noche} />)}</div></section>;
  return <><Error_ t={error} />
    <div className="venta"><section className="caja pila vende" aria-label="Vender entradas">
        {noches.length > 1 && <label>Evento<select value={n.id} onChange={(e) => { cambia(); setCual(e.target.value); setPrecio(null); }}>{noches.map((x) => <option key={x.id} value={x.id}>{x.nombre}, {x.abierta ? 'abierto ahora' : fecha(x.abre)}</option>)}</select></label>}
        <div className="fila entre"><h2>¿Cuántas entradas?</h2><div className="fila"><button className="b grande" aria-label="Una menos" disabled={k < 2} onClick={() => { cambia(); setK(k - 1); }}>−</button><b className="cifra" style={{ minWidth: 54, textAlign: 'center' }} aria-live="polite">{k}</b><button className="b grande" aria-label="Una más" disabled={k >= 50} onClick={() => { cambia(); setK(k + 1); }}>+</button></div></div>
        <label>Precio de cada una ({simbolo()})<input inputMode={formato().dec ? 'decimal' : 'numeric'} value={precio ?? String(deUnidad(n.precio))} onChange={(e) => { cambia(); setPrecio(e.target.value.replace(/[^\d.,]/g, '')); }} /></label>
        {n.abierta && <div className="opciones" role="group" aria-label="Cuándo entran"><button aria-pressed={entran} onClick={() => { cambia(); setEntran(true); }}>Entran ahora</button><button aria-pressed={!entran} onClick={() => { cambia(); setEntran(false); }}>Entregar códigos</button></div>}
        <p className="suave">{pasan ? `Revisa la ${palabra('documento')} de cada persona${formato().edad ? `: solo mayores de ${formato().edad}` : ''}. Quedan contadas adentro.` : 'Cada persona muestra su código en la puerta, impreso o en su teléfono.'}</p>
        {falta !== null && falta <= d.aforo * 0.1 && <p className="aviso ojo">{falta > 0 ? `Quedan ${falta} para completar el aforo de ${d.aforo}.` : `Se completó el aforo de ${d.aforo}. Puedes seguir vendiendo, el local decide.`}</p>}
        <div className="fila entre total"><b>Total</b><b className="cifra">{clp(valor * k)}</b></div>
        <div className="medios" role="group" aria-label="Cómo pagó">{MEDIOS.map(([m, t]) => <button key={m} className="b p grande" disabled={a.ocupado} onClick={() => vender(m)}>{t}</button>)}</div>
        <p className="suave">Cobra primero y toca cómo pagó. Con eso queda registrada.</p>{a.aviso}</section>
      <section className="caja pila" aria-label="Últimas ventas"><h3>Últimas ventas</h3><p className="suave">{n.nombre}: {n.ventanilla} en ventanilla{n.externas > 0 ? ` y ${n.externas} de otro sistema` : ''}.</p>
        {d.ventas.map((v: Fila) => <div key={v.id} className="fila entre"><span><b>{v.cantidad}</b> {v.cantidad === 1 ? 'entrada' : 'entradas'}, {clp(v.total)}<br /><span className="suave">{(noches.length > 1 || v.noche !== n.nombre) && <b>{v.noche}. </b>}{hora(v.creado)}, {(MEDIOS.find((m) => m[0] === v.medio)?.[1] ?? 'Sin cobro').toLowerCase()}</span></span>
          <span className="fila"><button className="b chico" onClick={() => { a.setAviso(null); setBoletos({ codigos: v.codigos, noche: v.noche }); }}>Códigos</button>{v.cantidad > 1 && <ConMotivo clase="b chico" texto="Anular 1" pregunta="¿Por qué se anula una?" motivos={['La persona se arrepintió', 'Me equivoqué al marcar']} ocupado={a.ocupado} onHacer={(m) => a.correr(async () => { const [x] = await rpc<string[]>('ventanilla_anular', { p_venta: v.id, p_motivo: m, p_cuantas: 1 }); setBoletos(null); recargar(); return `Una entrada anulada. Devuelve ${clp(v.total / v.cantidad)} a la persona. El código ${x} ya no sirve.`; })} />}<ConMotivo texto={v.cantidad > 1 ? 'Anular todas' : 'Anular'} motivos={['Me equivoqué al marcar', 'La persona se arrepintió', 'Pagó de otra forma']} ocupado={a.ocupado} onHacer={(m) => a.correr(async () => { await rpc('ventanilla_anular', { p_venta: v.id, p_motivo: m }); setBoletos(null); recargar(); return `Venta anulada. Devuelve ${clp(v.total)} a la persona.`; })} /></span></div>)}
        {!d.ventas.length && <p className="suave">Todavía no se vende ninguna.</p>}</section></div></>;
}
