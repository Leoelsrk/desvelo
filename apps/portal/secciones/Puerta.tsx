'use client';
import { formato, hora, palabra } from 'comun';
import { useEffect, useRef, useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { Icono } from '@/componentes/iconos';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const doc = () => palabra('documento'), edad = () => formato().edad;
const motivos = () => [...(edad() ? [`Es menor de ${edad()}`] : []), `No trae ${doc()}`, `La ${doc()} no corresponde`, 'Estado de ebriedad', 'Otro'];
const f = (iso: string) => iso.split('-').reverse().join('-');

/** El QR de la app parte con DE1. Lo demás es una entrada de papel: la de ventanilla trae un enlace; la de otra ticketera, su propio código. */
const leerEntrada = async (local: string, t: string) => (t.startsWith('DE1.') ? rpc<Fila>('puerta_escanear', { p_qr: t }) : rpc<Fila>('puerta_boleto', { p_local: local, p_codigo: /\/c\/([^/?#]+)/.exec(t)?.[1] ?? t }));

/** Cuenta cada toque al instante y los guarda juntos. Si falla la red, no se pierden: quedan esperando. */
function useToques(guardar: (n: number) => Promise<unknown>, falla: (m: string) => void) {
  const [n, setN] = useState(0), junta = useRef(0), enviando = useRef(false), reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enviar = async () => {
    if (enviando.current || !junta.current) return;
    const k = Math.min(junta.current, 50); enviando.current = true;
    try { await guardar(k); junta.current -= k; setN((x) => x - k); } catch (e) { falla(`${e instanceof Error ? e.message : 'No hay conexión.'} Falta guardar ${junta.current}.`); enviando.current = false; return; }
    enviando.current = false; if (junta.current) enviar();
  };
  return { n, tocar: () => { junta.current++; setN((x) => x + 1); clearTimeout(reloj.current); reloj.current = setTimeout(enviar, 350); }, olvidar: () => { junta.current = 0; setN(0); }, enviar };
}

/** Puesto de recepción. En teléfono va todo en una columna; en tablet, la cámara a un lado y la persona al otro. */
export default function Puerta({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('puerta_estado', { p_local: local }), [local], 8000);
  const mesas = useDatos(async () => (d?.noche_id ? rpc<Fila>('reservas_noche', { p_noche: d.noche_id }) : null), [d?.noche_id], 15000), porLlegar: Fila[] = (mesas.datos?.mesas ?? []).map((m: Fila) => m.reserva).filter((r: Fila) => r && ['confirmada', 'llego'].includes(r.estado)).sort((x: Fila, y: Fila) => x.estado.localeCompare(y.estado) || x.nombre.localeCompare(y.nombre));
  const [e, setE] = useState<Fila | null>(null);
  const [rechazo, setRechazo] = useState(false);
  const a = useAccion({ fugaz: true }), noEra = (p: object) => async () => { const n = await rpc<number>('puerta_deshacer', p); recargar(); mesas.recargar(); return `Ese ingreso se quitó. Hay ${n} personas adentro.`; };
  const falla = (t: string) => a.setAviso({ t, mal: true });
  const entran = useToques(async (n) => { await rpc('puerta_sin_app', { p_local: local, p_cantidad: n }); await recargar(); }, falla);
  const salen = useToques(async (n) => { await rpc('puerta_salidas', { p_local: local, p_cantidad: n }); await recargar(); }, falla);
  const vuelven = useToques(async (n) => { await rpc('puerta_salidas', { p_local: local, p_cantidad: n, p_vuelve: true }); await recargar(); }, falla);
  // En el teléfono la persona queda más abajo que la cámara: se la trae a la vista.
  const cara = useRef<HTMLDivElement>(null); useEffect(() => { if (e) cara.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [e]);
  const paso = (vuelve: boolean) => a.correr(async () => { const n = await rpc<number>('puerta_paso', { p_vuelve: vuelve, ...(e!.boleto_id ? { p_boleto: e!.boleto_id } : { p_entrada: e!.entrada_id }) }); const quien = e!.nombre ?? 'La persona'; cerrar(); return vuelve ? `${quien} volvió a entrar. Hay ${n} personas adentro.` : `${quien} salió. Puede volver con el mismo código. Hay ${n} personas adentro.`; });
  const cerrar = () => { setE(null); setRechazo(false); recargar(); };
  const hay = d ? Math.max(0, d.adentro + entran.n + vuelven.n - salen.n) : 0, calza = e && (e.boleto_id || e.nacimiento <= e.nacido_hasta), lleno = d?.aforo ? Math.min(100, (100 * hay) / d.aforo) : 0, sobre: number | null = lleno >= 90 ? hay - d!.aforo : null, pese = !!e?.rechazo;

  return <>
    <Error_ t={error} />
    {d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento. Administración la crea en Eventos.</p>}
    <div className="porteria">
      {d?.noche && <section className="caja estado" aria-label="Aforo"><div className="fila entre"><p className="cifra">{hay} <span>adentro, de {d.aforo}</span></p><p className="suave">{d.fuera > 0 ? `${d.fuera} ${d.fuera === 1 ? 'salió' : 'salieron'}, ` : ''}{d.por_llegar} con entrada por llegar</p></div>
        <div className={`aforo ${lleno >= 95 ? 'lleno' : ''}`}><div style={{ width: `${lleno}%` }} /></div>{sobre !== null && <p className={`aviso ${sobre > 0 ? 'mal' : 'ojo'}`}>{sobre > 0 ? `Van ${sobre} sobre el aforo de ${d.aforo}. Puedes seguir registrando.` : sobre === 0 ? `Se completó el aforo de ${d.aforo}. Puedes seguir registrando.` : `Quedan ${-sobre} para completar el aforo.`}</p>}</section>}
      <section className="lector">{!e ? <Escaner activo texto="Apunta al QR de la entrada, en el celular o en papel." onCodigo={(qr) => a.correr(async () => { setE(await leerEntrada(local, qr)); })} />
        : e.usada ? <div className="caja persona" ref={cara}>
          <p className={`aviso ${e.salio_en ? 'ojo' : 'mal'}`}>{e.salio_en ? `Salió a las ${hora(e.salio_en)}. Puede volver a entrar.` : `Esta entrada ya se usó a las ${hora(e.ingreso_en)}. No dejes entrar con ella.`}</p>
          <h2>{e.nombre ?? 'Entrada de papel'}</h2>{e.nacimiento && <div className="cedula"><span>{`Compara con la ${doc()}`}</span><b>{f(e.nacimiento)}</b></div>}{e.suspendido && <p className="aviso mal">Perfil suspendido por una denuncia. Avisa a administración antes de dejarle volver.</p>}
          {e.salio_en ? <button className="b si grande" disabled={a.ocupado} onClick={() => paso(true)}>Es la misma persona, vuelve a entrar</button> : <button className="b grande" disabled={a.ocupado} onClick={() => paso(false)}>Va saliendo y quiere volver después</button>}
          <button className="b" onClick={cerrar}>Volver a escanear</button></div>
        : <div className="caja persona" ref={cara}>
          <p className="valida"><Icono n="qr" />Entrada válida, {e.boleto_id ? (e.origen === 'externo' ? 'de otra ticketera' : 'de ventanilla') : e.tipo.toLowerCase()}</p>
          <h2>{e.nombre ?? (e.tipo === 'General' ? 'Entrada de papel' : `Entrada ${e.tipo}`)}</h2>{e.ya_entro && <p className="aviso ojo">Con este boleto ya entró alguien a las {hora(e.ya_entro)}. Confirma solo si es la misma persona que ahora activa la app.</p>}
          {e.mesa && <p className="aviso info">Va a la mesa {e.mesa.nombre}, {e.mesa.sector}. Reserva de {e.mesa.reserva} para {e.mesa.personas}, {e.mesa.motivo.toLowerCase()}.</p>}
          <div className="cedula"><span>{e.boleto_id ? `En la ${doc()}, tiene que haber nacido el` : `Compara con la ${doc()}`}</span><b>{f(e.boleto_id ? e.nacido_hasta : e.nacimiento)}</b><span>{e.boleto_id ? `o antes, para ser mayor de ${edad()}` : calza ? `Es mayor de ${edad()}: nació el ${f(e.nacido_hasta)} o antes` : `No cumple ${edad()} años`}</span></div>
          {e.suspendido && <p className="aviso mal">Perfil suspendido por una denuncia. Puede entrar, pero no aparece en la app. Avisa a administración.</p>}
          {pese && <p className="aviso mal">La puerta ya rechazó esta entrada a las {hora(e.rechazo.cuando)}: {e.rechazo.motivo.toLowerCase()}.</p>}
          {!rechazo ? <>
            <button className={`b grande ${pese ? '' : 'si'}`} disabled={a.ocupado || !calza} onClick={() => a.correr(async () => { if (e.boleto_id) { const n = await rpc<number>('puerta_boleto_entra', { p_boleto: e.boleto_id, p_pese: pese }); cerrar(); return [`Adentro. Hay ${n} personas. Si quiere usar la app, puede escanear su mismo boleto con el teléfono.`, noEra({ p_boleto: e.boleto_id })]; } const r = await rpc('puerta_confirmar', { p_entrada: e.entrada_id, p_pese: pese }); cerrar(); return [`${r.nombre} entró con ${r.likes} likes. Hay ${r.ingresados} personas.${r.mesa ? ` Mesa ${r.mesa.nombre}, ${r.mesa.sector}.` : ''} Ofrécele el espejo mágico.`, noEra({ p_entrada: e.entrada_id })]; })}>{pese ? 'Lo revisé de nuevo, puede entrar' : `${doc()[0].toUpperCase()}${doc().slice(1)} revisada, es mayor de ${edad() || 18}`}</button>
            <div className="fila"><button className="b crece" onClick={cerrar}>Volver a escanear</button><button className="b rojo crece" onClick={() => setRechazo(true)}>Rechazar</button></div>
          </> : <>
            <p style={{ fontWeight: 600 }}>¿Por qué no entra?</p>
            {motivos().map((m) => <button key={m} className="b" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('puerta_rechazar', { p_motivo: m, ...(e.boleto_id ? { p_boleto: e.boleto_id } : { p_entrada: e.entrada_id }) }); cerrar(); return `Ingreso rechazado: ${m.toLowerCase()}. Si vuelve con el mismo código, la pantalla lo avisa.`; })}>{m}</button>)}
            <button className="b" onClick={() => setRechazo(false)}>Volver</button>
          </>}
        </div>}</section>
      <div className="lateral">
        {d?.noche && <section className="caja pila"><div className="fila entre"><h3>Entró sin la app</h3><b className="cifra chica">{d.sin_app + entran.n}</b></div><p className="suave">Revisa la {doc()} igual y toca una vez por persona. Puedes tocar seguido.</p>
          <div className="fila"><button className="b grande" aria-label="Descontar 1" disabled={a.ocupado || !d.sin_app} onClick={() => a.correr(async () => { const n = await rpc<number>('puerta_sin_app', { p_local: local, p_corregir: true }); recargar(); return `Corregido. Van ${n} sin la app.`; })}>−1</button>
            <button className="b p grande crece" onClick={entran.tocar}>Sumar 1 persona</button></div>
          <div className="fila"><button className="b crece" disabled={d.sin_app + entran.n - d.fuera_sin_app - salen.n < 1} onClick={salen.tocar}>Salió 1{salen.n > 0 ? ` (${salen.n})` : ''}</button><button className="b crece" disabled={d.fuera_sin_app + salen.n - vuelven.n < 1} onClick={vuelven.tocar}>Volvió 1{vuelven.n > 0 ? ` (${vuelven.n})` : ''}</button></div>
          {d.fuera_sin_app > 0 && <p className="suave">{d.fuera_sin_app} afuera sin la app.</p>}
          {[entran, salen, vuelven].some((x) => x.n > 0) && !!a.fallo && <div className="fila"><button className="b chico p" onClick={() => { a.setAviso(null); [entran, salen, vuelven].forEach((x) => x.enviar()); }}>Guardar lo que falta</button><button className="b chico" onClick={() => { a.setAviso(null); [entran, salen, vuelven].forEach((x) => x.olvidar()); }}>Descartarlo</button></div>}</section>}
        {!!porLlegar.length && <section className="caja pila"><h3>Mesas reservadas</h3>{porLlegar.map((r) => <div key={r.id} className="fila entre"><span><b>{r.nombre}</b><p className="suave">{r.mesa}, {r.sector}, {r.personas} personas</p></span>{r.estado === 'llego' ? <span className="eti ok">Llegó</span> : <button className="b chico" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('marcar_reserva', { p_reserva: r.id, p_estado: 'llego' }); mesas.recargar(); return [`${r.nombre}: mesa ${r.mesa}, ${r.sector}.`, async () => { await rpc('marcar_reserva', { p_reserva: r.id, p_estado: 'confirmada' }); mesas.recargar(); }]; })}>Llegó</button>}</div>)}</section>}
        <p className="suave">Si alguien sale y quiere volver, escanea su entrada al salir. Al confirmar un ingreso se activa el modo noche con los likes de ingreso. No se guarda foto de la {doc()}.</p></div>
    </div>
    <div className="pegado" onClick={() => !a.fallo && a.setAviso(null)}>{a.aviso}</div>
  </>;
}
