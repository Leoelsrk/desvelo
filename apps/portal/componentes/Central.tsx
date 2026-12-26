'use client';
import { usar } from 'comun';
import { useEffect, useState } from 'react';
import { Icono, Marca } from '@/componentes/iconos';
import Ingreso from '@/componentes/Ingreso';
import { Error_ } from '@/componentes/ui';
import { useBloqueo } from '@/lib/bloqueo';
import { Fila, rpc, sb, useDatos } from '@/lib/supabase';
import AsistenteCentral from '@/secciones/central/Asistente';
import MiAcceso from '@/secciones/MiAcceso';
import Avisos from '@/secciones/central/Avisos';
import Clientes from '@/secciones/central/Clientes';
import Cobros from '@/secciones/central/Cobros';
import Equipo from '@/secciones/central/Equipo';
import Resumen from '@/secciones/central/Resumen';
import Territorios from '@/secciones/central/Territorios';

export type CtxCentral = { clientes: Fila[]; lugares: Fila[]; que: string; ir: (seccion: string, que?: string) => void; recargar: () => Promise<void> };
const SECCIONES: [string, string, React.ComponentProps<typeof Icono>['n'], React.ComponentType<CtxCentral>][] = [['resumen', 'Resumen', 'tablero', Resumen], ['clientes', 'Clientes', 'lugares', Clientes], ['cobros', 'Cobros', 'caja', Cobros], ['paises', 'Países y reglas', 'escudo', Territorios], ['avisos', 'Avisos', 'promo', Avisos], ['equipo', 'Actividad', 'lista', Equipo], ['acceso', 'Mi acceso', 'llave', () => <MiAcceso />]];

/** La central: desde aquí quien vende la plataforma ve a sus clientes, qué usa cada uno, qué debe y qué reglas corren en cada lugar. */
export default function Central({ ejemplo }: { ejemplo?: { titulo: string; correo: string; clave: string } }) {
  const [yo, setYo] = useState<string | null | undefined>(undefined), [ruta, setRuta] = useState(['resumen', '']), [ia, setIa] = useState(false);
  useEffect(() => { usar(null); const { data } = sb.auth.onAuthStateChange((_e, s) => setYo(s?.user.id ?? null)); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => { const f = () => { const [a, b] = location.hash.slice(1).split('/'); setRuta([a, b ?? '']); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const { datos: soy, error, recargar: otra } = useDatos(async () => (yo ? rpc<boolean>('soy_central') : null), [yo]), { motivo, limpiar } = useBloqueo(!!yo, 15, () => { location.hash = ''; });
  const d = useDatos(async () => (soy ? { clientes: await rpc<Fila[]>('central_clientes'), lugares: await rpc<Fila[]>('central_territorios') } : null), [soy], 60000);
  const salir = () => { limpiar(); location.hash = ''; sb.auth.signOut({ scope: 'local' }); };
  if (yo === undefined) return null;
  if (!yo) return <Ingreso motivo={motivo} ejemplo={ejemplo ?? { titulo: 'Central de Desvelo', correo: '', clave: '' }} />;
  if (soy === null) return error ? <div className="puesto ingreso"><div className="caja pila"><p>{error}</p><button className="b" onClick={otra}>Reintentar</button></div></div> : null;
  if (!soy) return <div className="puesto ingreso"><div className="caja pila"><Marca /><h2>Esta pantalla es solo para la central</h2><p>Tu cuenta es del equipo de un local. Entra por la dirección de siempre.</p><button className="b p" onClick={salir}>Entrar con otra cuenta</button></div></div>;
  const actual = SECCIONES.find((x) => x[0] === ruta[0]) ?? SECCIONES[0], Vista = actual[3], ir = (s: string, que = '') => { location.hash = que ? `${s}/${que}` : s; scrollTo({ top: 0 }); };
  const boton = ([k, t, i]: (typeof SECCIONES)[number]) => <button key={k} aria-current={k === actual[0] ? 'page' : undefined} onClick={() => ir(k)}><Icono n={i} /><span>{t}</span></button>;
  return <div className="marco">
    <aside className="nav"><div className="marca"><Icono n="luna" s={28} /><span>Desvelo <small>central</small></span></div><nav aria-label="Secciones"><div className="grupo"><p>Central</p>{SECCIONES.map(boton)}</div></nav><div className="pie"><button onClick={salir}>Salir</button></div></aside>
    <main><div className="cab"><h1>{actual[1]}</h1>{!ia && <button className="b p abre-ia" onClick={() => setIa(true)}><Icono n="chispa" s={18} />Asistente</button>}<button className="b chico solo-movil" style={{ color: 'inherit', borderColor: 'var(--linea2)' }} onClick={salir}>Salir</button></div><Error_ t={d.error} />{d.datos ? <Vista {...d.datos} que={ruta[1]} ir={ir} recargar={d.recargar} /> : <div className="caja hueco" />}
      {d.datos && <AsistenteCentral clientes={d.datos.clientes} abierto={ia} cerrar={() => setIa(false)} ir={(x) => { const [a, b] = x.split('/'); ir(a, b); if (matchMedia('(max-width:1000px)').matches) setIa(false); }} />}</main>
    <nav className="inferior" aria-label="Secciones">{SECCIONES.filter((x) => !['equipo', 'acceso'].includes(x[0])).map(([k, t, i]) => <button key={k} aria-current={k === actual[0] ? 'page' : undefined} onClick={() => ir(k)}><Icono n={i} />{t.split(' ')[0]}</button>)}</nav>
  </div>;
}
