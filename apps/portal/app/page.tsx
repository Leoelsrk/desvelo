'use client';
import { useCallback, useEffect, useState } from 'react';
import { Ctx, useAccion } from '@/componentes/ui';
import { Fila, mensaje, sb } from '@/lib/supabase';
import Acceso from '@/secciones/Acceso';
import Barra from '@/secciones/Barra';
import Caja from '@/secciones/Caja';
import Carta from '@/secciones/Carta';
import Equipo, { ROLES } from '@/secciones/Equipo';
import Espejo from '@/secciones/Espejo';
import Inventario from '@/secciones/Inventario';
import Likes from '@/secciones/Likes';
import Local from '@/secciones/Local';
import Moderacion from '@/secciones/Moderacion';
import Noches from '@/secciones/Noches';
import Promos from '@/secciones/Promos';
import Puerta from '@/secciones/Puerta';
import Reembolsos from '@/secciones/Reembolsos';
import Resultados from '@/secciones/Resultados';
import Resumen from '@/secciones/Resumen';
import Seguridad from '@/secciones/Seguridad';

// Ocultar secciones es solo comodidad: los permisos reales los aplica la base de datos en cada consulta.
const SECCIONES: [string, string, string[], React.ComponentType<Ctx>][] = [
  ['resumen', 'Resumen de la noche', ['admin'], Resumen],
  ['resultados', 'Resultados', ['admin'], Resultados],
  ['caja', 'Caja de la noche', ['admin'], Caja],
  ['noches', 'Noches y lista', ['admin'], Noches],
  ['acceso', 'QR de acceso', ['admin'], Acceso],
  ['puerta', 'Puerta', ['admin', 'recepcion'], Puerta],
  ['barra', 'Pedidos en barra', ['admin', 'barra'], Barra],
  ['carta', 'Carta y recetas', ['admin'], Carta],
  ['inventario', 'Inventario', ['admin', 'barra'], Inventario],
  ['likes', 'Reglas de likes', ['admin'], Likes],
  ['promos', 'Promociones y campañas', ['admin'], Promos],
  ['seguridad', 'Avisos de ayuda', ['admin', 'seguridad'], Seguridad],
  ['moderacion', 'Moderación', ['admin'], Moderacion],
  ['reembolsos', 'Reembolsos', ['admin'], Reembolsos],
  ['equipo', 'Equipo y roles', ['admin'], Equipo],
  ['local', 'Datos del local', ['admin'], Local],
];

const Marca = () => <div className="marca"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#C4B5FD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /><path d="M17 2.5v4M15 4.5h4" /></svg>Desvelo · Local</div>;

function Ingreso() {
  const a = useAccion();
  return <div className="ingreso"><form className="oscuro" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); a.correr(async () => {
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get('correo')), password: String(f.get('clave')) });
    if (error) throw new Error(error.code === 'invalid_credentials' ? 'Correo o clave incorrectos.' : mensaje(error)); }); }}>
    <Marca /><h1>Ingreso del equipo</h1>
    <label>Correo<input name="correo" type="email" required autoComplete="username" /></label><label>Clave<input name="clave" type="password" required autoComplete="current-password" /></label>
    <button className="b p" disabled={a.ocupado}>Ingresar</button>{a.aviso}</form></div>;
}

export default function Portal() {
  const [yo, setYo] = useState<string | null | undefined>(undefined);
  const [cargos, setCargos] = useState<Fila[] | null>(null);
  const [cual, setCual] = useState(0);
  const [sec, setSec] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { const { data } = sb.auth.onAuthStateChange((_e, s) => setYo(s?.user.id ?? null)); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => { const f = () => setSec(location.hash.slice(1)); f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const cargar = useCallback(async (id: string) => {
    const { data, error: e } = await sb.from('equipo').select('local_id, rol, nombre, locales(nombre)').eq('user_id', id).eq('activo', true);
    if (e) setError(mensaje(e)); else { setCargos(data); setError(''); }
  }, []);
  useEffect(() => { setCargos(null); if (yo) cargar(yo); }, [yo, cargar]);

  const salir = () => { location.hash = ''; sb.auth.signOut({ scope: 'local' }); };
  if (yo === undefined) return null;
  if (!yo) return <Ingreso />;
  if (error) return <div className="ingreso"><div className="oscuro"><p>{error}</p><button className="b" onClick={() => cargar(yo)}>Reintentar</button></div></div>;
  if (!cargos) return null;
  const c = cargos[cual];
  if (!c) return <div className="ingreso"><div className="oscuro"><Marca /><p>Esta cuenta no tiene acceso a ningún local. Pide a administración que te agregue.</p><button className="b" onClick={salir}>Salir</button></div></div>;
  if (c.rol === 'totem') return <Espejo salir={salir} />;
  if (c.rol === 'admin' && sec === 'espejo') return <Espejo salir={() => { location.hash = 'resumen'; }} />;

  const mias = SECCIONES.filter((s) => s[2].includes(c.rol));
  const actual = mias.find((s) => s[0] === sec) ?? mias[0];
  const Vista = actual[3];
  return <div className="marco">
    <aside className="nav"><Marca />
      <nav aria-label="Secciones">{mias.map((s) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => { location.hash = s[0]; }}>{s[1]}</button>)}
        {c.rol === 'admin' && <button onClick={() => { location.hash = 'espejo'; }}>Abrir espejo</button>}</nav>
      <div className="pie"><span>{c.nombre}</span>{cargos.length > 1 && <select aria-label="Local" value={cual} onChange={(e) => setCual(Number(e.target.value))}>{cargos.map((x, i) => <option key={i} value={i}>{x.locales?.nombre}</option>)}</select>}<button onClick={salir}>Salir</button></div>
    </aside>
    <main><div className="cab"><div><p className="suave" style={{ fontWeight: 600 }}>{c.locales?.nombre}</p><h1>{actual[1]}</h1></div><span className="eti lila">{ROLES[c.rol][0]}</span></div>
      <Vista key={c.local_id + actual[0]} local={c.local_id} rol={c.rol} yo={yo} /></main>
  </div>;
}
