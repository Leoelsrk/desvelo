'use client';
import type { CtxCentral } from '@/componentes/Central';
import { cobro } from '@/componentes/Cuenta';
import { Vacio } from '@/componentes/ui';
import { corta, entre, iso } from '@/lib/plan';
import { lugarDe, sumar } from './comun';

/** Cómo va el negocio y qué cosas necesitan una decisión hoy. */
export default function Resumen({ clientes, lugares, ir }: CtxCentral) {
  const hoy = iso(new Date()), vivos = clientes.filter((c) => c.estado !== 'cerrado'), pagan = vivos.filter((c) => c.estado !== 'prueba'), n = (f: (c: (typeof clientes)[number]) => number) => vivos.reduce((t, c) => t + f(c), 0);
  const cosas: [string, string, () => void, boolean][] = vivos.flatMap((c) => { const abrir = () => ir('clientes', c.id), faltan = c.estado === 'prueba' && c.prueba_hasta ? entre(hoy, c.prueba_hasta) : null; return ([
    c.vencido > 0 && [`${c.nombre} debe ${cobro(c, c.vencido)}`, c.estado === 'suspendido' ? 'La cuenta está suspendida' : 'Ya pasó la fecha de pago', abrir, true],
    faltan !== null && faltan <= 7 && [`La prueba de ${c.nombre} ${faltan < 0 ? `terminó el ${corta(c.prueba_hasta)}` : faltan === 0 ? 'termina hoy' : `termina en ${faltan} ${faltan === 1 ? 'día' : 'días'}`}`, 'Decide si pasa a cliente activo', abrir, faltan < 0],
    c.sin_lugar > 0 && [`${c.nombre} tiene ${c.sin_lugar === 1 ? 'un lugar' : `${c.sin_lugar} lugares`} sin país ni comuna`, 'Sin eso no se le pueden mostrar permisos ni leyes', abrir, false],
    c.tope > 0 && c.preguntas >= c.tope * 0.8 && !c.ia_propia && [`${c.nombre} usó ${c.preguntas} de ${c.tope} preguntas al asistente`, 'Puedes subirle el tope del mes', abrir, false],
  ] as ([string, string, () => void, boolean] | false)[]).filter((x) => !!x); });
  for (const t of lugares) if (t.borradores > 0) cosas.push([`${lugarDe(t.id, lugares)} tiene ${t.borradores} ${t.borradores === 1 ? 'regla' : 'reglas'} sin revisar`, 'Ningún local las ve hasta que las pongas en uso', () => ir('paises', t.id), false]);
  if (!clientes.length) return <Vacio><h3>Todavía no hay clientes</h3><p>Parte por elegir el país donde vas a vender. Después crea el primer cliente.</p><div className="fila"><button className="b p" onClick={() => ir('paises')}>Elegir un país</button><button className="b" onClick={() => ir('clientes', 'nuevo')}>Crear un cliente</button></div></Vacio>;
  return <><div className="caja cuentas"><div><b>{pagan.length}</b><span>clientes activos</span></div><div><b>{vivos.length - pagan.length}</b><span>en prueba</span></div><div><b>{sumar(pagan, (c) => c.mensualidad)}</b><span>en mensualidades</span></div><div className={vivos.some((c) => c.vencido) ? 'rojo' : ''}><b>{sumar(vivos, (c) => c.vencido)}</b><span>vencido</span></div></div>
    <div className="caja cuentas"><div><b>{n((c) => c.abiertos)}</b><span>eventos abiertos ahora</span></div><div><b>{n((c) => c.por_venir)}</b><span>por venir</span></div><div><b>{n((c) => c.eventos_30)}</b><span>en los últimos 30 días</span></div><div><b>{n((c) => c.locales + c.eventos)}</b><span>locales y eventos especiales</span></div><div><b>{n((c) => c.preguntas)}</b><span>preguntas al asistente este mes</span></div></div>
    <section className="caja por-revisar"><h2>Por resolver</h2>{cosas.length ? <ul>{cosas.sort((a, b) => Number(b[3]) - Number(a[3])).map(([t, d, f, mal]) => <li key={t}><button onClick={f}><b className={mal ? 'tarde' : ''}>{t}</b><br /><span className="suave">{d}</span></button></li>)}</ul> : <p className="suave" style={{ paddingBottom: 12 }}>Nada pendiente. Todas las cuentas están al día.</p>}</section>
    <p className="suave">La central ve cuánto usa la plataforma cada cliente. No ve a sus asistentes, sus fotos, sus conversaciones ni cuánto vende.</p></>;
}
