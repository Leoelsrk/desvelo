'use client';
import { useCallback, useEffect, useState } from 'react';
import { Icono, Marca, NombreIcono } from '@/componentes/iconos';
import { Ctx, useAccion } from '@/componentes/ui';
import { Fila, mensaje, rpc, sb } from '@/lib/supabase';
import Acceso from '@/secciones/Acceso';
import Barra from '@/secciones/Barra';
import Caja from '@/secciones/Caja';
import Carta from '@/secciones/Carta';
import Disponibilidad from '@/secciones/Disponibilidad';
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
import VentaManual from '@/secciones/VentaManual';

// Ocultar secciones es solo comodidad: los permisos reales los aplica la base de datos en cada consulta.
type Seccion = [string, string, string[], React.ComponentType<Ctx>, NombreIcono];
const GRUPOS: [string, Seccion[]][] = [
  ['Esta noche', [
    ['resumen', 'Resumen de la noche', ['admin'], Resumen, 'tablero'],
    ['puerta', 'Puerta', ['admin', 'recepcion'], Puerta, 'puerta'],
    ['barra', 'Pedidos en barra', ['admin', 'barra'], Barra, 'barra'],
    ['venta', 'Venta manual', ['admin', 'barra'], VentaManual, 'venta'],
    ['disponible', 'Disponibilidad', ['barra'], Disponibilidad, 'pausa'],
    ['seguridad', 'Avisos de ayuda', ['admin', 'seguridad'], Seguridad, 'escudo'],
    ['moderacion', 'Moderación', ['admin'], Moderacion, 'ojo'],
  ]],
  ['Números', [
    ['caja', 'Caja de la noche', ['admin'], Caja, 'caja'],
    ['resultados', 'Resultados', ['admin'], Resultados, 'subida'],
    ['reembolsos', 'Reembolsos', ['admin'], Reembolsos, 'vuelta'],
  ]],
  ['Preparar', [
    ['noches', 'Noches y lista', ['admin'], Noches, 'luna'],
    ['carta', 'Carta y recetas', ['admin'], Carta, 'carta'],
    ['inventario', 'Inventario', ['admin', 'barra'], Inventario, 'cajas'],
    ['promos', 'Promociones y campañas', ['admin'], Promos, 'promo'],
    ['likes', 'Reglas de likes', ['admin'], Likes, 'corazon'],
    ['acceso', 'QR de acceso', ['admin'], Acceso, 'qr'],
  ]],
  ['Local', [
    ['equipo', 'Equipo y roles', ['admin'], Equipo, 'equipo'],
    ['local', 'Datos del local', ['admin'], Local, 'local'],
  ]],
];
const CORTOS: Record<string, string> = { resumen: 'Resumen', barra: 'Pedidos', puerta: 'Puerta', seguridad: 'Ayuda', caja: 'Caja' };

function Ingreso() {
  const a = useAccion();
  return <div className="puesto ingreso"><form className="caja pila" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); a.correr(async () => {
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get('correo')), password: String(f.get('clave')) });
    if (error) throw new Error(error.code === 'invalid_credentials' ? 'Correo o clave incorrectos.' : mensaje(error)); }); }}>
    <Marca /><div><h1>Ingreso del equipo</h1><p className="suave">Cada persona ve solo la pantalla de su puesto.</p></div>
    <label>Correo<input name="correo" type="email" required autoComplete="username" /></label><label>Clave<input name="clave" type="password" required autoComplete="current-password" /></label>
    <button className="b p grande" disabled={a.ocupado}>Ingresar</button>{a.aviso}</form></div>;
}

function Reloj() {
  const [h, setH] = useState('');
  useEffect(() => { const f = () => setH(new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })); f(); const i = setInterval(f, 5000); return () => clearInterval(i); }, []);
  return <b className="reloj">{h}</b>;
}

export default function Portal() {
  const [yo, setYo] = useState<string | null | undefined>(undefined);
  const [cargos, setCargos] = useState<Fila[] | null>(null);
  const [cual, setCual] = useState(0);
  const [sec, setSec] = useState('');
  const [error, setError] = useState('');
  const [menu, setMenu] = useState(false);
  const [ayudas, setAyudas] = useState(0);

  useEffect(() => { const { data } = sb.auth.onAuthStateChange((_e, s) => setYo(s?.user.id ?? null)); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => { const f = () => { setSec(location.hash.slice(1)); setMenu(false); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const cargar = useCallback(async (id: string) => {
    const { data, error: e } = await sb.from('equipo').select('local_id, rol, nombre, locales(nombre)').eq('user_id', id).eq('activo', true);
    if (e) setError(mensaje(e)); else { setCargos(data); setError(''); }
  }, []);
  useEffect(() => { setCargos(null); if (yo) cargar(yo); }, [yo, cargar]);
  const c = cargos?.[cual], admin = c?.rol === 'admin' ? c.local_id : '';
  useEffect(() => { // un aviso de ayuda se ve desde cualquier sección
    if (!admin) return setAyudas(0);
    const f = () => rpc<Fila[]>('ayudas_local', { p_local: admin }).then((x) => setAyudas(x.filter((y) => y.estado === 'abierta').length)).catch(() => {});
    f(); const i = setInterval(f, 10000); return () => clearInterval(i);
  }, [admin]);

  const salir = () => { location.hash = ''; sb.auth.signOut({ scope: 'local' }); };
  if (yo === undefined) return null;
  if (!yo) return <Ingreso />;
  if (error) return <div className="puesto ingreso"><div className="caja pila"><p>{error}</p><button className="b" onClick={() => cargar(yo)}>Reintentar</button></div></div>;
  if (!cargos) return null;
  if (!c) return <div className="puesto ingreso"><div className="caja pila"><Marca /><p>Esta cuenta no tiene acceso a ningún local. Pide a administración que te agregue.</p><button className="b" onClick={salir}>Salir</button></div></div>;
  if (c.rol === 'totem') return <Espejo salir={salir} />;
  if (c.rol === 'admin' && sec === 'espejo') return <Espejo salir={() => { location.hash = 'resumen'; }} />;

  const grupos = GRUPOS.map(([t, s]) => [t, s.filter((x) => x[2].includes(c.rol))] as const).filter((g) => g[1].length);
  const mias = grupos.flatMap((g) => g[1]), actual = mias.find((s) => s[0] === sec) ?? mias[0], Vista = actual[3];
  const vista = <Vista key={c.local_id + actual[0]} local={c.local_id} rol={c.rol} yo={yo} />;
  const ir = (k: string) => { location.hash = k; setMenu(false); };
  const elegirLocal = cargos.length > 1 && <select aria-label="Local" value={cual} onChange={(e) => setCual(Number(e.target.value))}>{cargos.map((x, i) => <option key={i} value={i}>{x.locales?.nombre}</option>)}</select>;

  // Puestos de trabajo: una tarea, botones grandes y fondo oscuro para no encandilar en el local.
  if (c.rol !== 'admin') return <div className="puesto">
    <header className="alto"><Marca corta /><div className="quien"><b>{ROLES[c.rol][0]}</b><span className="suave">{c.locales?.nombre}</span></div>
      {mias.length > 1 && <nav aria-label="Secciones">{mias.map((s) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s[0])}><Icono n={s[4]} />{s[1]}</button>)}</nav>}
      <div className="derecha">{elegirLocal}<Reloj /><button className="b chico" onClick={salir}>Salir</button></div></header>
    <main>{vista}</main></div>;

  const boton = (s: Seccion) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s[0])}><Icono n={s[4]} /><span>{s[1]}</span>{s[0] === 'seguridad' && ayudas > 0 && <i className="punto" aria-label={`${ayudas} sin atender`}>{ayudas}</i>}</button>;
  return <div className="marco">
    <aside className={`nav ${menu ? 'abierto' : ''}`}><div className="fila entre"><Marca /><button className="solo-movil b chico" onClick={() => setMenu(false)}>Cerrar</button></div>
      <nav aria-label="Secciones">{grupos.map(([t, s]) => <div key={t} className="grupo"><p>{t}</p>{s.map(boton)}{t === 'Local' && <button onClick={() => ir('espejo')}><Icono n="espejo" /><span>Abrir espejo</span></button>}</div>)}</nav>
      <div className="pie"><div><b>{c.nombre}</b><span>{c.locales?.nombre}</span></div>{elegirLocal}<button onClick={salir}>Salir</button></div>
    </aside>
    <main><div className="cab"><h1>{actual[1]}</h1><span className="suave">{c.locales?.nombre}, {ROLES[c.rol][0].toLowerCase()}</span></div>{vista}</main>
    <nav className="inferior" aria-label="Accesos rápidos">{mias.filter((s) => ['resumen', 'puerta', 'barra', 'caja'].includes(s[0])).map((s) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s[0])}><Icono n={s[4]} />{CORTOS[s[0]]}</button>)}<button aria-expanded={menu} onClick={() => setMenu(true)}><Icono n="menu" />Más{ayudas > 0 && <i className="punto">{ayudas}</i>}</button></nav>
  </div>;
}
