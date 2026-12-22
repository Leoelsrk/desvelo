'use client';
import { useState } from 'react';
import Escaner from '@/componentes/Escaner';
import { Ctx, Dato, Error_, useAccion } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const MOTIVOS = ['Es menor de 18', 'No trae cédula', 'La cédula no corresponde', 'Estado de ebriedad', 'Otro'];
const f = (iso: string) => iso.split('-').reverse().join('-');

export default function Puerta({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('puerta_estado', { p_local: local }), [local], 8000);
  const [e, setE] = useState<Fila | null>(null);
  const [rechazo, setRechazo] = useState(false);
  const a = useAccion();
  const cerrar = () => { setE(null); setRechazo(false); recargar(); };
  const calza = e && e.nacimiento <= e.nacido_hasta;

  return <>
    <Error_ t={error} />
    {d && !d.noche && <p className="aviso mal">No hay una noche abierta en este momento. Administración la crea en Noches.</p>}
    <div className="fila" style={{ alignItems: 'flex-start', gap: 16 }}>
      <div className="oscuro">
        <h2>Recepción</h2>
        <Escaner activo={!e} texto="Apunta al QR de la entrada en el celular de la persona." onCodigo={(qr) => a.correr(async () => { setE(await rpc('puerta_escanear', { p_qr: qr })); })} />
        {e && <div className="pila">
          <p style={{ color: '#B8F2D6', fontWeight: 700 }}>Entrada válida · {e.tipo}</p>
          <p style={{ fontSize: 24, fontWeight: 700 }}>{e.nombre}</p>
          <p>Nacimiento en la app: <b>{f(e.nacimiento)}</b></p>
          <p className="suave">Pide la cédula. Debe decir la misma fecha, y ser {f(e.nacido_hasta)} o anterior.</p>
          {e.suspendido && <p className="aviso mal">Esta persona tiene el perfil suspendido por una denuncia. Puede entrar, pero no aparece en la app. Avisa a administración.</p>}
          {!rechazo ? <>
            <button className="b si" disabled={a.ocupado || !calza} onClick={() => a.correr(async () => { const r = await rpc('puerta_confirmar', { p_entrada: e.entrada_id }); cerrar(); return `${r.nombre} entró con ${r.likes} likes. Van ${r.ingresados} personas.`; })}>Cédula revisada, es mayor de 18</button>
            <button className="b" onClick={() => setRechazo(true)}>Rechazar</button>
          </> : <>
            <p style={{ fontWeight: 600 }}>¿Por qué no entra?</p>
            {MOTIVOS.map((m) => <button key={m} className="b" disabled={a.ocupado} onClick={() => a.correr(async () => { await rpc('puerta_rechazar', { p_entrada: e.entrada_id, p_motivo: m }); cerrar(); return `Ingreso rechazado: ${m.toLowerCase()}. La entrada queda sin usar.`; })}>{m}</button>)}
          </>}
          <button className="b" style={{ border: 0 }} onClick={cerrar}>Volver a escanear</button>
        </div>}
        {a.aviso}
      </div>
      {d?.noche && <div className="crece pila">
        <Dato t="Personas adentro" v={`${d.ingresados} de ${d.aforo}`} n={`${d.ingresados - d.sin_app} con la app, ${d.sin_app} sin la app · ${d.por_llegar} con entrada por llegar`} alerta={d.ingresados >= d.aforo} />
        <div className="caja pila"><h3>Entró alguien sin la app</h3><p className="suave">Revisa la cédula igual y tócalo una vez por persona. Así el aforo y los resultados quedan correctos.</p>
          <div className="fila"><button className="b p crece" disabled={a.ocupado || d.ingresados >= d.aforo} onClick={() => a.correr(async () => { const n = await rpc<number>('puerta_sin_app', { p_local: local }); recargar(); return `Sumada. Van ${n} sin la app.`; })}>Sumar 1 persona</button>
            <button className="b" disabled={a.ocupado || !d.sin_app} onClick={() => a.correr(async () => { const n = await rpc<number>('puerta_sin_app', { p_local: local, p_corregir: true }); recargar(); return `Corregido. Van ${n} sin la app.`; })}>Descontar 1</button></div></div>
        <Dato t="Con foto del espejo" v={d.con_espejo} n="Es opcional. Se borran al cierre." />
        <div className="caja suave">Al confirmar se activa el modo noche de la persona con sus likes de ingreso. La app no guarda foto de la cédula.</div>
      </div>}
    </div>
  </>;
}
