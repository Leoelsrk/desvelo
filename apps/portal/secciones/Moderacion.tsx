'use client';
import { hace } from 'comun';
import { Ctx, Error_, FotoPrivada, useAccion, Vacio } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

export default function Moderacion({ local }: Ctx) {
  const { datos: d, error, recargar } = useDatos(() => rpc('moderacion', { p_local: local }), [local], 15000);
  const a = useAccion();
  const hacer = (f: string, args: Fila) => a.correr(async () => { await rpc(f, args); await recargar(); });
  return <><Error_ t={error} />{a.aviso}
    <h2>Fotos de galería por revisar</h2>
    {d?.fotos.length === 0 && <Vacio>No hay fotos pendientes. Nadie ve una foto de galería hasta que se aprueba aquí.</Vacio>}
    <div className="fotos">{d?.fotos.map((f: Fila) => <div key={f.id} className="pila" style={{ gap: 6 }}><FotoPrivada ruta={f.ruta} alt={`Foto de galería de ${f.nombre}`} /><b>{f.nombre}</b>
      <div className="fila"><button className="b chico p" disabled={a.ocupado} onClick={() => hacer('moderar_foto', { p_foto: f.id, p_aprobar: true })}>Aprobar</button><button className="b chico" disabled={a.ocupado} onClick={() => hacer('moderar_foto', { p_foto: f.id, p_aprobar: false })}>Rechazar</button></div></div>)}</div>
    <h2>Denuncias</h2>
    {d?.denuncias.length === 0 && <Vacio>Sin denuncias.</Vacio>}
    {d?.denuncias.map((x: Fila) => <article key={x.id} className="caja pila">
      <div className="fila entre"><div><h3>{x.motivo}{x.urgente && <> <span className="eti mal">Urgente</span></>}</h3><p className="suave">Sobre {x.sobre ?? 'una cuenta eliminada'}{x.borrada ? ', que borró su cuenta' : ''}, denuncia de {x.de ?? 'una cuenta eliminada'}, {x.noche}, hace {hace(x.creado)}</p></div>
        <span className={`eti ${x.estado === 'abierta' ? 'mal' : ''}`}>{x.estado === 'abierta' ? 'Abierta' : x.suspendido ? 'Perfil suspendido' : x.estado === 'suspendida' ? 'Suspensión levantada' : 'Descartada'}</span></div>
      {x.personas > 1 && <p className="aviso ojo">{x.personas} personas distintas han denunciado este perfil.</p>}{x.detalle && <p>{x.detalle}</p>}{x.borrada && x.estado === 'abierta' && <p className="aviso ojo">Borró su cuenta con la denuncia abierta. Si la suspendes, tampoco podrá volver con el mismo teléfono.</p>}
      {x.mensajes.length > 0 && <details><summary>Ver los últimos {x.mensajes.length} mensajes</summary>{x.mensajes.map((m: Fila, i: number) => <p key={i}><b>{m.mio ? x.de : x.sobre}:</b> {m.texto}</p>)}</details>}
      {x.fotos.length > 0 && <div className="fotos">{x.fotos.map((r: string) => <FotoPrivada key={r} ruta={r} alt={`Foto de ${x.sobre}`} />)}</div>}
      <div className="fila">{x.estado === 'abierta' ? <><button className="b p" disabled={a.ocupado} onClick={() => hacer('resolver_denuncia', { p_denuncia: x.id, p_suspender: true })}>Suspender perfil</button><button className="b" disabled={a.ocupado} onClick={() => hacer('resolver_denuncia', { p_denuncia: x.id, p_suspender: false })}>Descartar</button></>
        : x.suspendido && <button className="b chico" disabled={a.ocupado} onClick={() => hacer('levantar_suspension', { p_denuncia: x.id })}>Levantar suspensión</button>}</div>
    </article>)}</>;
}
