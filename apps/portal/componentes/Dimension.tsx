'use client';
import { cifra } from 'comun';
import { useState } from 'react';
import { Numero } from '@/componentes/ui';
import { BARRAS, Bloque, Calculo, dimensionar, FUENTES, haciaPlan, LUGARES, Medidas, MUSICAS, ordenar, PUBLICOS } from '@/lib/dimension';

const COLOR: Record<Bloque['c'], string> = { escena: '#5836D6', publico: '#DCD0FF', barra: '#FFE6A8', bano: '#CFE4FF', salida: '#157A56', ayuda: '#FFD9CF', tecnica: '#C9EEDD' }, CLAROS = ['escena', 'salida'];
/** El lugar visto desde arriba, a escala. Es una propuesta para conversar con quien lo arma, no un plano oficial. */
export function Plano({ p }: { p: Calculo['plano'] }) {
  const u = Math.max(p.ancho, p.largo), letra = Math.max(p.ancho, p.largo * .8) / 26, cabe = (b: Bloque) => b.w > b.t.length * letra * .5 && b.h > letra * 1.1, claves = [...new Map(p.bloques.filter((b) => !cabe(b)).map((b) => [b.t, b.c])).entries()];
  return <figure className="plano-evento"><svg viewBox={`${-u * .02} ${-u * .02} ${p.ancho + u * .04} ${p.largo + u * .04}`} role="img" aria-label={`Distribución sugerida de ${p.ancho} por ${p.largo} metros: ${[...new Set(p.bloques.map((b) => b.t.toLowerCase()))].join(', ')}`}>
    <rect x={0} y={0} width={p.ancho} height={p.largo} rx={u * .01} fill="var(--papel)" stroke="var(--linea2)" strokeWidth={u * .005} />
    {p.bloques.map((b, i) => <g key={i}><rect x={b.x} y={b.y} width={b.w} height={b.h} rx={Math.min(b.w, b.h, u * .02) * .3} fill={COLOR[b.c]} />{cabe(b) && <text x={b.x + b.w / 2} y={b.y + b.h / 2} fontSize={letra} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={CLAROS.includes(b.c) ? '#fff' : '#1B1429'}>{b.t}</text>}</g>)}
  </svg><figcaption>Mide {cifra(p.ancho)} por {cifra(p.largo)} metros. El escenario va arriba y la entrada, abajo.{!!claves.length && <span className="claves">{claves.map(([t, c]) => <span key={t}><i style={{ background: COLOR[c] }} />{t}</span>)}</span>}</figcaption></figure>;
}

/** El resultado completo: cifras, plano, listas y de dónde sale cada cuenta. */
export function Resultado({ c, abierto }: { c: Calculo; abierto?: boolean }) {
  return <div className="pila calculo"><div className="cuentas">{c.cifras.map(([t, v]) => <div key={t}><b>{v}</b><span>{t}</span></div>)}</div>
    {!!c.avisos.length && <ul className="aviso ojo puntos">{c.avisos.map((x) => <li key={x}>{x}</li>)}</ul>}
    {c.m.lugar !== 'local' && <details open={abierto}><summary>Cómo repartir el lugar</summary><Plano p={c.plano} /></details>}
    {c.grupos.map(([t, l]) => <details key={t} open={abierto}><summary>{t}<span>{l.length}</span></summary><ul className="partidas">{l.map((x) => <li key={x.clave}><b>{x.cantidad > 1 ? `${cifra(x.cantidad)} ` : ''}</b><span><b>{x.nombre}</b>{x.mas && <small>{x.mas}</small>}</span>{x.base === 'norma' && <span className="eti lila">Con referencia</span>}</li>)}</ul></details>)}
    <details><summary>De dónde salen estos números</summary><ul className="puntos">{c.supuestos.map((x) => <li key={x}>{x}</li>)}{FUENTES.map(([t, h]) => <li key={h}><a href={h} target="_blank" rel="noreferrer">{t}</a></li>)}<li>Lo demás son proporciones habituales en eventos. Úsalas para partir y cotizar, y confírmalas con quien hace cada parte.</li></ul></details></div>;
}

const Elige = <K extends string>({ t, o, v, pon }: { t: string; o: Record<K, string>; v: K; pon: (k: K) => void }) => <label>{t}<select value={v} onChange={(e) => pon(e.target.value as K)}>{(Object.entries(o) as [K, string][]).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>;
export const LugarYMusica = ({ m, pon }: { m: Medidas; pon: (x: Partial<Medidas>) => void }) => <><Elige t="Dónde es" o={LUGARES} v={m.lugar} pon={(lugar) => pon({ lugar, corriente: lugar !== 'abierto' })} /><Elige t="Qué música hay" o={MUSICAS} v={m.musica} pon={(musica) => pon({ musica })} /><Elige t="La barra" o={BARRAS} v={m.barra} pon={(barra) => pon({ barra })} /></>;

/** La vista del planificador: se cambian los datos, se ve el resultado al tiro y se lleva al lienzo. */
export default function Dimensionar({ guardadas, personas, horas, tarjetas, ocupado, llevar }: { guardadas: Partial<Medidas>; personas: number; horas: number; tarjetas: Parameters<typeof haciaPlan>[1]; ocupado: boolean; llevar: (m: Medidas) => void }) {
  const [m, setM] = useState(() => ordenar({ horas, ...guardadas, personas: personas || guardadas.personas })), pon = (x: Partial<Medidas>) => setM((v) => ({ ...v, ...x })), c = dimensionar(m), { nuevas, cambian } = haciaPlan(c, tarjetas, () => ''), n = nuevas.length + cambian.length;
  return <div className="dimension"><section className="caja pila"><h3>Cómo es el evento</h3><label>Personas que esperas<Numero min={1} max={200000} v={m.personas} pon={(n) => pon({ personas: Math.min(200000, Math.max(0, n)) })} /></label><label>Horas que dura<input type="number" min={1} max={14} value={m.horas || ''} onChange={(e) => pon({ horas: Math.min(14, Number(e.target.value) || 0) })} /></label><LugarYMusica m={m} pon={pon} /><Elige t="La gente va" o={PUBLICOS} v={m.publico} pon={(publico) => pon({ publico })} /><label>Mujeres, de cada 100 personas<input type="number" min={0} max={100} value={m.mujeres} onChange={(e) => pon({ mujeres: Math.min(100, Number(e.target.value) || 0) })} /></label>
    <label className="opcion"><input type="checkbox" checked={m.comida} onChange={(e) => pon({ comida: e.target.checked })} /><span><b>Hay comida</b></span></label>{m.lugar !== 'local' && <label className="opcion"><input type="checkbox" checked={m.corriente} onChange={(e) => pon({ corriente: e.target.checked })} /><span><b>El lugar tiene electricidad que alcanza</b></span></label>}<label className="opcion"><input type="checkbox" checked={m.extranjero} onChange={(e) => pon({ extranjero: e.target.checked })} /><span><b>Viene un artista de otro país</b></span></label></section>
    <section className="caja pila"><div className="fila entre"><h3>Lo que necesitas para {cifra(c.m.personas)} personas</h3><button className="b p" disabled={ocupado || !n} onClick={() => llevar(c.m)}>{n ? `Llevar ${n} al lienzo` : 'Ya está en el lienzo'}</button></div>{!!cambian.length && <p className="suave">Cambia la cantidad de {cambian.length === 1 ? '1 tarjeta' : `${cambian.length} tarjetas`}. Lo que ya está listo no se toca.</p>}<Resultado c={c} abierto /></section></div>;
}
