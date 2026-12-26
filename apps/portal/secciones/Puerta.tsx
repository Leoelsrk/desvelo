'use client';
import { formato, hora, palabra } from 'comun';
import { useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { Icono } from '@/componentes/iconos';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const doc = () => palabra('documento'), edad = () => formato().edad;
const motivos = () => [...(edad() ? [`Es menor de ${edad()}`] : []), `No trae ${doc()}`, `La ${doc()} no corresponde`, 'Estado de ebriedad', 'Otro'];
const f = (iso: string) => iso.split('-').reverse().join('-');

/** El QR de la app parte con DE1. Lo demás es una entrada de papel: la de ventanilla trae un enlace; la de otra ticketera, su propio código. */
const leerEntrada = async (local: string, t: string) => (t.startsWith('DE1.') ? rpc<Fila>('puerta_escanear', { p_qr: t }) : rpc<Fila>('puerta_boleto', { p_local: local, p_codigo: /\/c\/([^/?#]+)/.exec(t)?.[1] ?? t }));

/** Puesto de recepción. En teléfono va todo en una columna; en tablet, la cámara a un lado y la persona al otro. */
export default function Puerta({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('puerta_estado', { p_local: local }), [local], 8000);
  const mesas = useDatos(async () => (d?.noche_id ? rpc<Fila>('reservas_noche', { p_noche: d.noche_id }) : null), [d?.noche_id], 15000), porLlegar: Fila[] = (mesas.datos?.mesas ?? []).map((m: Fila) => m.reserva).filter((r: Fila) => r && ['confirmada', 'llego'].includes(r.estado)).sort((x: Fila, y: Fila) => x.estado.localeCompare(y.estado) || x.nombre.localeCompare(y.nombre));
  const [e, setE] = useState<Fila | null>(null);
  const [rechazo, setRechazo] = useState(false);
  const a = useAccion();
  const cerrar = () => { setE(null); setRechazo(false); recargar(); };
  const calza = e && (e.boleto_id || e.nacimiento <= e.nacido_hasta), lleno = d?.aforo ? Math.min(100, (100 * d.ingresados) / d.aforo) : 0, sobre: number | null = lleno >= 90 ? d!.ingresados - d!.aforo : null;

  return <>
    <Error_ t={error} />
    {d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento. Administración la crea en Eventos.</p>}
    <div className="porteria">
      {d?.noche && <section className="caja estado" aria-label="Aforo"><div className="fila entre"><p className="cifra">{d.ingresados} <span>de {d.aforo}</span></p><p className="suave">{d.por_llegar} con entrada por llegar</p></div>
        <div className={`aforo ${lleno >= 95 ? 'lleno' : ''}`}><div style={{ width: `${lleno}%` }} /></div>{sobre !== null && <p className={`aviso ${sobre > 0 ? 'mal' : 'ojo'}`}>{sobre > 0 ? `Van ${sobre} sobre el aforo de ${d.aforo}. Puedes seguir registrando.` : sobre === 0 ? `Se completó el aforo de ${d.aforo}. Puedes seguir registrando.` : `Quedan ${-sobre} para completar el aforo.`}</p>}</section>}
      <section className="lector">{!e ? <Escaner activo texto="Apunta al QR de la entrada, en el celular o en papel." onCodigo={(qr) => a.correr(async () => { setE(await leerEntrada(local, qr)); })} />
        : <div className="caja persona">
          <p className="valida"><Icono n="qr" />Entrada válida, {e.boleto_id ? (e.origen === 'externo' ? 'de otra ticketera' : 'de ventanilla') : e.tipo.toLowerCase()}</p>
          <h2>{e.nombre ?? (e.tipo === 'General' ? 'Entrada de papel' : `Entrada ${e.tipo}`)}</h2>{e.ya_entro && <p className="aviso ojo">Con este boleto ya entró alguien a las {hora(e.ya_entro)}. Confirma solo si es la misma persona que ahora activa la app.</p>}
          {e.mesa && <p className="aviso info">Va a la mesa {e.mesa.nombre}, {e.mesa.sector}. Reserva de {e.mesa.reserva} para {e.mesa.personas}, {e.mesa.motivo.toLowerCase()}.</p>}
          <div className="cedula"><span>{e.boleto_id ? `En la ${doc()}, tiene que haber nacido el` : `Compara con la ${doc()}`}</span><b>{f(e.boleto_id ? e.nacido_hasta : e.nacimiento)}</b><span>{e.boleto_id ? `o antes, para ser mayor de ${edad()}` : calza ? `Es mayor de ${edad()}: nació el ${f(e.nacido_hasta)} o antes` : `No cumple ${edad()} años`}</span></div>
          {e.suspendido && <p className="aviso mal">Perfil suspendido por una denuncia. Puede entrar, pero no aparece en la app. Avisa a administración.</p>}
          {!rechazo ? <>
            <button className="b si grande" disabled={a.ocupado || !calza} onClick={() => a.correr(async () => { if (e.boleto_id) { const n = await rpc<number>('puerta_boleto_entra', { p_boleto: e.boleto_id }); cerrar(); return `Adentro. Van ${n} personas. Si quiere usar la app, puede escanear su mismo boleto con el teléfono.`; } const r = await rpc('puerta_confirmar', { p_entrada: e.entrada_id }); cerrar(); return `${r.nombre} entró con ${r.likes} likes. Van ${r.ingresados} personas.${r.mesa ? ` Mesa ${r.mesa.nombre}, ${r.mesa.sector}.` : ''} Ofrécele el espejo mágico.`; })}>Cédula revisada, es mayor de 18</button>
            <div className="fila"><button className="b crece" onClick={cerrar}>Volver a escanear</button><button className="b rojo crece" onClick={() => setRechazo(true)}>Rechazar</button></div>
          </> : <>
            <p style={{ fontWeight: 600 }}>¿Por qué no entra?</p>
            {motivos().map((m) => <button key={m} className="b" disabled={a.ocupado} onClick={() => a.correr(async () => { if (!e.boleto_id) await rpc('puerta_rechazar', { p_entrada: e.entrada_id, p_motivo: m }); cerrar(); return `Ingreso rechazado: ${m.toLowerCase()}. La entrada queda sin usar.`; })}>{m}</button>)}
            <button className="b" onClick={() => setRechazo(false)}>Volver</button>
          </>}
        </div>}</section>
      <div className="lateral">{a.aviso}
        {d?.noche && <section className="caja pila"><div className="fila entre"><h3>Entró sin la app</h3><b className="cifra chica">{d.sin_app}</b></div><p className="suave">Revisa la {doc()} igual y toca una vez por persona.</p>
          <div className="fila"><button className="b grande" aria-label="Descontar 1" disabled={a.ocupado || !d.sin_app} onClick={() => a.correr(async () => { const n = await rpc<number>('puerta_sin_app', { p_local: local, p_corregir: true }); recargar(); return `Corregido. Van ${n} sin la app.`; })}>−1</button>
            <button className="b p grande crece" disabled={a.ocupado} onClick={() => a.correr(async () => { const n = await rpc<number>('puerta_sin_app', { p_local: local }); recargar(); return `Sumada. Van ${n} sin la app.`; })}>Sumar 1 persona</button></div></section>}
        {!!porLlegar.length && <section className="caja pila"><h3>Mesas reservadas</h3>{porLlegar.map((r) => <div key={r.id} className="fila entre"><span><b>{r.nombre}</b><p className="suave">{r.mesa}, {r.sector}, {r.personas} personas</p></span>{r.estado === 'llego' ? <span className="eti ok">Llegó</span> : <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('marcar_reserva', { p_reserva: r.id, p_estado: 'llego' }); mesas.recargar(); return `${r.nombre}: mesa ${r.mesa}, ${r.sector}.`; })}>Llegó</button>}</div>)}</section>}
        <p className="suave">Al confirmar se activa el modo noche con los likes de ingreso. No se guarda foto de la {doc()}.</p></div>
    </div>
  </>;
}
