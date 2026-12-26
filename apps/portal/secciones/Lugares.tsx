'use client';
import { clp, fecha, type Formato, hora } from 'comun';
import { useState } from 'react';
import { Ctx, enNumero, Error_, leer, useAccion } from '@/componentes/ui';
import { Fila, rpc, useDatos } from '@/lib/supabase';

const COPIAR: [string, string, string][] = [['carta', 'Carta y recetas', 'Con sus precios y fotos. El inventario parte en cero'], ['equipo', 'Equipo y permisos', 'Las mismas personas entran con su misma clave o huella'], ['mesas', 'Mesas', 'Con su capacidad, abono y consumo mínimo']];
const TIPOS: [string, string, string][] = [['local', 'Otro local', 'Funciona siempre: otra discoteca, un bar o una sucursal.'], ['evento', 'Evento especial', 'Por una vez o por temporada, en otro lugar. Puede ser la misma noche que tu local.']];
const van = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

type Terr = { id: string; padre: string | null; tipo: string; nombre: string };
const camino = (t: Terr, l: Terr[]): string => { const p = l.find((x) => x.id === t.padre); return p ? `${camino(p, l)}, ${t.nombre}` : t.nombre; };

function Nuevo({ local, listo, cancelar }: { local: string; listo: (id: string, tipo: string) => Promise<void>; cancelar: () => void }) {
  const [tipo, setTipo] = useState('local'); const a = useAccion(), ev = tipo === 'evento', { datos: terr } = useDatos(() => rpc<Terr[]>('territorios_cargados'), []);
  return <form className="caja pila" onSubmit={(e) => { e.preventDefault(); const f = leer(e.currentTarget); a.correr(async () => listo(await rpc<string>('crear_local', { p_desde: local, p_datos: { tipo, nombre: f.nombre, direccion: f.direccion, aforo: Number(f.aforo), territorio_id: f.territorio || undefined }, p_copiar: COPIAR.map((x) => x[0]).filter((k) => f[`con_${k}`]) }), tipo)); }}>
    <h2>¿Qué quieres agregar?</h2><div className="tipos">{TIPOS.map(([k, t, d]) => <button type="button" key={k} aria-pressed={tipo === k} onClick={() => setTipo(k)}><b>{t}</b><span>{d}</span></button>)}</div>
    <div className="form"><label>Nombre<input name="nombre" required maxLength={80} placeholder={ev ? 'Fiesta en la playa' : 'Desvelo Centro'} /></label><label>Dirección<input name="direccion" required maxLength={160} /></label><label>Capacidad, para avisarte<input name="aforo" {...enNumero(300)} min={1} required /></label>{!!terr?.length && <label>Dónde queda<select name="territorio" defaultValue=""><option value="">Igual que este local</option>{terr.map((t) => <option key={t.id} value={t.id}>{camino(t, terr)}</option>)}</select></label>}</div>{!!terr?.length && <p className="suave">De ahí toma la moneda, la hora y las reglas. Si usa otra moneda, los productos copiados quedan en pausa hasta que revises sus precios. Si falta el lugar, pídelo a Desvelo.</p>}
    <fieldset className="roles"><legend>Copiar de este local, para no partir de cero</legend>{COPIAR.map(([k, t, d]) => <label key={k} className="opcion"><input type="checkbox" name={`con_${k}`} defaultChecked={k !== 'mesas'} /><span><b>{t}</b><small>{d}</small></span></label>)}</fieldset>
    <p className="suave">Tendrá su propia puerta, barra, caja, inventario y equipo. Lo que pase ahí no se mezcla con tus otros locales, y tú lo ves todo desde aquí.</p>
    <div className="fila"><button className="b p" disabled={a.ocupado}>{ev ? 'Crear evento especial' : 'Crear local'}</button><button type="button" className="b" onClick={cancelar}>Cancelar</button></div>{a.aviso}</form>;
}

/** Un total por moneda: los pesos y los euros no se suman. */
export function total(l: Fila[], f: (x: Fila) => number) { const m = new Map<string, [number, Formato]>(); for (const x of l) m.set(x.formato.moneda, [(m.get(x.formato.moneda)?.[0] ?? 0) + f(x), x.formato]); const t = [...m.values()].filter(([n], i) => n || !i || m.size === 1).map(([n, g]) => clp(n, g)); return t.join(' y ') || clp(0); }

/** Todos los locales y eventos especiales de la persona, de un vistazo. Cada cifra es de ese lugar. */
export default function Lugares({ local, ir, recargarLugares }: Ctx) {
  const { datos, error, recargar } = useDatos(() => rpc<Fila[]>('mis_locales'), [], 15000);
  const [nuevo, setNuevo] = useState(false), [pide, setPide] = useState(''); const a = useAccion();
  const l = datos?.filter((x) => !x.archivado) ?? [], fuera = datos?.filter((x) => x.archivado) ?? [], abiertos = l.filter((x) => x.ahora), sum = (f: (x: Fila) => number) => l.reduce((t, x) => t + f(x), 0), noche = (x: Fila) => (x.ahora ? x.ahora.entradas + x.ahora.barra + x.ahora.mesas : 0), mayor = (x: Fila) => Math.max(1, ...l.filter((y) => y.formato.moneda === x.formato.moneda).map((y) => y.ventas));
  const archivar = (x: Fila, si: boolean) => a.correr(async () => { await rpc('archivar_local', { p_local: x.id, p_si: si }); setPide(''); await Promise.all([recargar(), recargarLugares()]); return si ? `${x.nombre} quedó archivado. Sus números se conservan.` : `${x.nombre} está activo otra vez.`; });
  const alertas = (x: Fila): [string, string][] => [x.ahora?.ayudas && ['seguridad', van(x.ahora.ayudas, 'aviso de ayuda', 'avisos de ayuda')], x.papeles && ['pendientes', van(x.papeles, 'cosa por resolver', 'cosas por resolver')]].filter(Boolean) as [string, string][];
  if (!datos) return <><Error_ t={error} /><div className="caja hueco" /></>;
  return <><Error_ t={error} />
    {l.length > 1 && <div className="caja cuentas"><div><b>{abiertos.length} <small>de {l.length}</small></b><span>abiertos ahora</span></div><div><b>{sum((x) => x.ahora?.adentro ?? 0).toLocaleString('es-CL')}</b><span>personas adentro</span></div><div><b>{total(l, noche)}</b><span>vendido esta noche</span></div><div><b>{total(l, (x) => x.ventas)}</b><span>últimos 30 días</span></div></div>}
    {nuevo ? <Nuevo local={local} cancelar={() => setNuevo(false)} listo={async (id, t) => { await recargarLugares(); ir(t === 'evento' ? 'noches' : 'local', id); }} /> : <div><button className="b p" onClick={() => { setNuevo(true); a.setAviso(null); }}>Agregar local o evento especial</button></div>}{a.aviso}
    <div className="lugares">{l.map((x) => { const v = x.ahora, p = x.proximo, dif = x.antes ? Math.round((x.ventas / x.antes - 1) * 100) : null; return <article key={x.id} className="caja pila" aria-label={x.nombre}>
      <div className="fila entre"><div><h2>{x.nombre}</h2><p className="suave">{x.tipo === 'evento' ? 'Evento especial' : 'Local'}{x.direccion && `, ${x.direccion}`}</p></div><span className={`eti ${v ? 'ok' : ''}`}>{v ? 'Abierto' : p ? 'Por venir' : 'Sin eventos'}</span></div>
      {v ? <div className="ahora"><p><b>{v.nombre}</b>, hasta las {hora(v.cierra, x.formato)}</p><div className="cuentas"><div><b>{v.adentro}<small> de {x.aforo}</small></b><span>adentro</span></div><div><b>{clp(noche(x), x.formato)}</b><span>vendido esta noche</span></div></div></div>
        : p ? <p><b>{p.nombre}</b>, {fecha(p.abre, x.formato)} a las {hora(p.abre, x.formato)}. {p.publicada ? van(p.vendidas, 'entrada vendida', 'entradas vendidas') : 'En borrador'}.</p> : <p className="suave">Sin eventos por venir.</p>}
      <div className="ventas-30"><div className="fila entre"><span>Entró en 30 días, con preventa</span><b>{clp(x.ventas, x.formato)}</b></div><div className="riel"><i style={{ width: `${Math.max(x.ventas ? 2 : 0, x.ventas / mayor(x) * 100)}%` }} /></div>{dif !== null && <p className="suave">{dif === 0 ? 'Igual que' : `${Math.abs(dif)}% ${dif > 0 ? 'más' : 'menos'} que`} los 30 días anteriores</p>}</div>
      {alertas(x).length > 0 && <div className="fila">{alertas(x).map(([k, t]) => <button key={k} className={`b chico ${k === 'seguridad' ? 'rojo' : ''}`} onClick={() => ir(k, x.id)}>{t}</button>)}</div>}
      <div className="fila entre"><button className="b p chico" onClick={() => ir(v ? 'resumen' : 'noches', x.id)}>{v ? 'Ver la noche' : 'Ver eventos'}</button>{l.length > 1 && (pide === x.id ? <span className="fila"><button className="b chico rojo" disabled={a.ocupado} onClick={() => archivar(x, true)}>Archivar {x.nombre}</button><button className="b chico" onClick={() => setPide('')}>Volver</button></span> : <button className="enlace" onClick={() => setPide(x.id)}>Archivar</button>)}</div></article>; })}</div>
    {fuera.length > 0 && <details className="caja"><summary>Archivados ({fuera.length})</summary>{fuera.map((x) => <div key={x.id} className="fila entre"><span>{x.nombre}</span><button className="b chico" disabled={a.ocupado} onClick={() => archivar(x, false)}>Volver a activar</button></div>)}</details>}</>;
}
