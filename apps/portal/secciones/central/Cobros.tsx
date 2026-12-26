'use client';
import { useState } from 'react';
import type { CtxCentral } from '@/componentes/Central';
import { estadoCobro } from '@/componentes/Cuenta';
import { Enviar } from '@/componentes/Operacion';
import { Error_, leer, useAccion, Vacio } from '@/componentes/ui';
import { cobro, sumar } from '@/lib/cobro';
import { MEDIOS_COBRO } from '@/lib/ia-central';
import { corta, iso } from '@/lib/plan';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const que = (x: Fila) => `${x.concepto}${x.concepto === 'Mensualidad' ? ` ${x.periodo.split('-').reverse().join('-')}` : ''}`;
const recordar = (l: Fila[], tarde: boolean) => ({ asunto: tarde ? 'Pago pendiente de Desvelo' : 'Próximo pago de Desvelo', texto: `Hola${l[0].contacto ? ` ${l[0].contacto.split(' ')[0]}` : ''}:\n\n${tarde ? 'Te escribo porque figura pendiente' : 'Te recuerdo lo que viene'}:\n${l.map((x) => `- ${que(x)}, ${cobro(x)}, ${x.vence < iso(new Date()) ? 'venció' : 'vence'} el ${corta(x.vence)}`).join('\n')}\n\nSi ya lo pagaste, mándame el comprobante y lo anoto. Cualquier duda, me dices.\n\nSaludos,\nDesvelo` });

/** La cobranza de todos los clientes en una sola pantalla. Desvelo solo registra: la plata llega por fuera. */
export default function Cobros({ ir, recargar: arriba }: CtxCentral) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('central_cobros'), []), a = useAccion(), [ver, setVer] = useState('pendiente'), [abre, setAbre] = useState(''), hoy = iso(new Date()), mes = hoy.slice(0, 7);
  if (!datos) return <Error_ t={error} />; const debe = datos.filter((x) => x.estado === 'pendiente'), tarde = debe.filter((x) => x.vence < hoy), l = datos.filter((x) => x.estado === ver); if (ver !== 'pendiente') l.sort((x, y) => (y.pagado ?? y.vence).localeCompare(x.pagado ?? x.vence));
  const poner = (x: Fila, p: object, dicho: string) => a.correr(async () => { await rpc('central_cobro', { p_cobro: x.id, ...p }); setAbre(''); await Promise.all([recargar(), arriba()]); return dicho; }), grupos = [...new Set(l.map((x) => x.cliente_id as string))].map((c) => l.filter((x) => x.cliente_id === c));
  return <><div className="caja cuentas"><div className={tarde.length ? 'rojo' : ''}><b>{sumar(tarde, (x) => x.monto)}</b><span>vencido</span></div><div><b>{sumar(debe.filter((x) => x.vence >= hoy), (x) => x.monto)}</b><span>por vencer</span></div><div><b>{sumar(datos.filter((x) => x.estado === 'pagado' && x.pagado?.startsWith(mes)), (x) => x.monto)}</b><span>cobrado este mes</span></div></div>
    <div className="fila entre"><div className="opciones" role="group" aria-label="Qué ver">{[['pendiente', 'Por cobrar'], ['pagado', 'Pagados'], ['anulado', 'Anulados']].map(([k, t]) => <button key={k} aria-pressed={ver === k} onClick={() => { setVer(k); setAbre(''); }}>{t}</button>)}</div><button className="b" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('central_revisar_cobros'); await Promise.all([recargar(), arriba()]); return 'Al día: se agregaron las mensualidades que tocaban y se revisaron los atrasos.'; })}>Revisar ahora</button></div>{a.aviso}<Error_ t={error} />
    {grupos.length ? <div className="lugares">{grupos.map((g) => { const c = g[0], atraso = g.some((x) => x.vence < hoy); return <section key={c.cliente_id} className="caja pila" aria-label={c.cliente}><div className="fila entre"><h2>{c.cliente}</h2><button className="enlace" onClick={() => ir('clientes', c.cliente_id)}>Abrir ficha</button></div>
      <ul className="lista-papeles normas">{g.map((x) => { const [t, clase] = estadoCobro(x); return <li key={x.id}><div className="fila entre"><div className="crece"><h3>{que(x)}</h3><p className="suave">{cobro(x)}{x.medio && `, ${x.medio}`}</p></div><span className={`eti ${clase}`}>{t}</span></div>
        {x.estado !== 'pendiente' ? <div><button className="enlace" disabled={a.ocupado} onClick={() => poner(x, { p_estado: 'pendiente' }, 'Quedó pendiente otra vez.')}>Dejar pendiente otra vez</button></div> : abre === x.id ? <form className="vera" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); poner(x, { p_estado: 'pagado', p_medio: f.medio, p_pagado: f.pagado }, `Pago de ${c.cliente} anotado.`); }}><div className="form"><label>Cómo pagó<select name="medio">{MEDIOS_COBRO.map((m) => <option key={m}>{m}</option>)}</select></label><label>Qué día<input name="pagado" type="date" max={hoy} defaultValue={hoy} required /></label></div><div className="fila"><button className="b p" disabled={a.ocupado}>Guardar pago</button><button type="button" className="b" onClick={() => setAbre('')}>Volver</button></div></form>
          : <div className="fila"><button className="b chico p" onClick={() => setAbre(x.id)}>Anotar pago</button><button className="b chico" disabled={a.ocupado} onClick={() => poner(x, { p_estado: 'anulado' }, 'Cobro anulado.')}>Anular</button></div>}</li>; })}</ul>
      {ver === 'pendiente' && (abre === c.cliente_id ? <Enviar m={recordar(g, atraso)} correo={c.correo} telefono={c.telefono} cerrar={() => setAbre('')} /> : <div><button className="b" onClick={() => setAbre(c.cliente_id)}>Escribir recordatorio</button></div>)}</section>; })}</div>
      : <Vacio>{ver === 'pendiente' ? 'Nadie debe nada. Las mensualidades se agregan solas cada mes.' : 'Nada en los últimos tres meses.'}</Vacio>}</>;
}
