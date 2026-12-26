'use client';
import { etiquetar } from '@/componentes/tablas';
import { fecha, formatoDe, hora, usar } from 'comun';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AvisosCuenta, Suspendida } from '@/componentes/Cuenta';
import { Alertas, LlamarSeguridad, useAlertas } from '@/componentes/Alertas';
import { Semaforo, useCumplimiento } from '@/componentes/Cumplimiento';
import { Icono, Marca } from '@/componentes/iconos';
import Ingreso from '@/componentes/Ingreso';
import { Ctx } from '@/componentes/ui';
import { ponerTurno, useTurno } from '@/lib/alarma';
import { useBloqueo } from '@/lib/bloqueo';
import { colorDe, marcaDe } from '@/lib/marca';
import { gruposDe, ROLES, Seccion } from '@/lib/permisos';
import { Fila, mensaje, ok, rpc, sb, useDatos } from '@/lib/supabase';
import Acceso from '@/secciones/Acceso';
import Asistente, { PlanAbierto, saludoDe } from '@/secciones/Asistente';
import Artistas from '@/secciones/Artistas';
import Barra from '@/secciones/Barra';
import Caja from '@/secciones/Caja';
import Carta from '@/secciones/Carta';
import Conexiones from '@/secciones/Conexiones';
import Registro from '@/secciones/Registro';
import Cuenta from '@/secciones/Cuenta';
import Disponibilidad from '@/secciones/Disponibilidad';
import Equipo from '@/secciones/Equipo';
import Espejo from '@/secciones/Espejo';
import Informes from '@/secciones/Informes';
import Inventario from '@/secciones/Inventario';
import Likes from '@/secciones/Likes';
import Local from '@/secciones/Local';
import Lugares from '@/secciones/Lugares';
import Moderacion from '@/secciones/Moderacion';
import Cobrar from '@/secciones/Cobrar';
import Codigos from '@/secciones/Codigos';
import Instagram from '@/secciones/Instagram';
import MiAcceso from '@/secciones/MiAcceso';
import Mesas from '@/secciones/Mesas';
import Noches from '@/secciones/Noches';
import Normas from '@/secciones/Normas';
import Papeles from '@/secciones/Papeles';
import Recibidos from '@/secciones/Recibidos';
import Pendientes from '@/secciones/Pendientes';
import Personal from '@/secciones/Personal';
import Planificar from '@/secciones/Planificar';
import Promos from '@/secciones/Promos';
import Proveedores from '@/secciones/Proveedores';
import Accesos from '@/secciones/Accesos';
import Puerta from '@/secciones/Puerta';
import Reembolsos from '@/secciones/Reembolsos';
import Resultados from '@/secciones/Resultados';
import Resumen from '@/secciones/Resumen';
import Seguridad from '@/secciones/Seguridad';
import VentaManual from '@/secciones/VentaManual';
import Ventanilla from '@/secciones/Ventanilla';

const VISTAS: Record<string, React.ComponentType<Ctx>> = {
  lugares: Lugares, resumen: Resumen, puerta: Puerta, barra: Barra, cobrar: Cobrar, ventanilla: Ventanilla, venta: VentaManual, disponible: Disponibilidad, seguridad: Seguridad, moderacion: Moderacion, caja: Caja, resultados: Resultados, informes: Informes, reembolsos: Reembolsos,
  mesas: Mesas, noches: Noches, accesos: Accesos, planificar: Planificar, papeles: Papeles, recibidos: Recibidos, normas: Normas, cuenta: Cuenta, pendientes: Pendientes, personal: Personal, proveedores: Proveedores, artistas: Artistas, codigos: Codigos, instagram: Instagram, carta: Carta, inventario: Inventario, promos: Promos, likes: Likes, acceso: Acceso, equipo: Equipo, local: Local, conexiones: Conexiones, registro: Registro, 'mi-acceso': MiAcceso,
};
const DE_PUESTO = ['puerta', 'barra', 'cobrar', 'ventanilla', 'venta', 'disponible', 'seguridad', 'inventario', 'mi-acceso'];
const CORTOS: Record<string, string> = { codigos: 'Cortesías', accesos: 'Accesos', planificar: 'Planificar', papeles: 'Documentos', recibidos: 'Boletas', normas: 'Permisos', pendientes: 'Resolver', personal: 'Personal', proveedores: 'Pedidos', artistas: 'Artistas', mesas: 'Mesas', 'mi-acceso': 'Turnos', carta: 'Carta', resumen: 'Resumen', barra: 'Pedidos', puerta: 'Puerta', seguridad: 'Seguridad', caja: 'Caja', cobrar: 'Cobrar', ventanilla: 'Entradas', venta: 'Vender' };
/** Otras palabras con las que la gente busca cada sección. */
const TAMBIEN: Record<string, string> = { normas: 'leyes patente cumplimiento', papeles: 'contratos papeles liquidaciones', recibidos: 'correo honorarios sii', personal: 'trabajadores sueldos guardias', proveedores: 'compras facturas', caja: 'ventas plata dinero comisiones', resultados: 'numeros ventas', informes: 'socios reporte', equipo: 'usuarios accesos claves huella', inventario: 'stock insumos', noches: 'fiesta publicar evento cerrar noche terminar cancelar', carta: 'precios tragos productos menu', codigos: 'descuentos regalo invitaciones', reembolsos: 'devolver devoluciones', planificar: 'lienzo plan dimensionar', local: 'direccion aforo logo', cuenta: 'mensualidad plan pago', registro: 'historial', conexiones: 'sistema integracion', seguridad: 'guardias ayuda', moderacion: 'fotos denuncias', promos: 'happy hour marcas', acceso: 'afiche codigo' };
const EN_PUESTO: Record<string, string> = { barra: 'Pedidos', cobrar: 'Cobrar', ventanilla: 'Entradas', 'mi-acceso': 'Mis turnos' };

function Reloj() {
  const [h, setH] = useState('');
  useEffect(() => { const f = () => setH(hora(new Date())); f(); const i = setInterval(f, 5000); return () => clearInterval(i); }, []);
  return <b className="reloj">{h}</b>;
}

export type Puesto = 'recepcion' | 'barra' | 'caja' | 'seguridad';
const RECORDAR = 'desvelo-local'; // el último lugar que se miró en este equipo
const DE_PIE = ['recepcion', 'barra', 'caja', 'seguridad', 'admin'];
/** `puesto` fija la pantalla en la puerta, la barra o seguridad, para dejar cada equipo en su propia dirección. `ejemplo` lo usa solo la demo. */
export default function Portal({ puesto, ejemplo }: { puesto?: Puesto; ejemplo?: { titulo: string; correo: string; clave: string } }) {
  const [yo, setYo] = useState<string | null | undefined>(undefined);
  const [cargos, setCargos] = useState<Fila[] | null>(null);
  const [cual, setCual] = useState('');
  const [sec, setSec] = useState('');
  const [error, setError] = useState('');
  const [menu, setMenu] = useState(false), [busca, setBusca] = useState(''), [ia, setIa] = useState(false), plan = useRef<PlanAbierto | null>(null);

  useEffect(() => { const { data } = sb.auth.onAuthStateChange((_e, s) => setYo(s?.user.id ?? null)); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => { const f = () => { setSec(location.hash.slice(1).split('/')[0]); setMenu(false); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const cargar = useCallback(async (id: string) => {
    const { data, error: e } = await sb.from('equipo').select('local_id, rol, permisos, noches, hasta, nombre, locales(nombre, bloqueo_min, tipo, archivado, moneda, decimales, idioma, zona_horaria, edad_entrada, edad_alcohol, palabras)').eq('user_id', id).eq('activo', true);
    if (e) return setError(mensaje(e));
    const mias = (data as Fila[]).filter((x) => !x.hasta || +new Date(x.hasta) > Date.now()), vivos = mias.filter((x) => !x.locales?.archivado); // si archivó todo, administración igual puede entrar a reactivar
    setCargos((vivos.length ? vivos : mias.filter((x) => x.rol === 'admin')).sort((x, y) => x.locales.tipo.localeCompare(y.locales.tipo) * -1 || x.locales.nombre.localeCompare(y.locales.nombre))); setError('');
  }, []);
  useEffect(() => { scrollTo({ top: 0 }); }, [sec]); // cada sección se abre desde arriba
  useEffect(() => { setCargos(null); setCual(localStorage.getItem(RECORDAR) ?? ''); if (yo) cargar(yo); }, [yo, cargar]);
  // En la dirección de un puesto se ve solo ese puesto, aunque la cuenta tenga más permisos. Quien no lo tiene, no entra.
  const real = cargos?.find((x) => x.local_id === cual) ?? cargos?.[0], base: Fila | undefined = real && puesto && (real.rol === 'admin' || real.rol === puesto || real.permisos.includes(puesto)) ? { ...real, rol: puesto, permisos: [] } : real;
  // Con acceso a solo algunos eventos, los puestos de trabajo se abren 12 horas antes de cada uno y se cierran 6 después. La base hace lo mismo.
  const suyos = useDatos(async () => (real?.noches ? ((await ok(sb.from('noches').select('nombre, abre, cierra').in('id', real.noches).order('abre'))) as Fila[]) : null), [real?.local_id, real?.noches?.join()], 60000), ahora = Date.now(), cerca = !real?.noches || !!suyos.datos?.some((n) => ahora > +new Date(n.abre) - 12 * 36e5 && ahora < +new Date(n.cierra) + 6 * 36e5);
  const c: Fila | undefined = base && !cerca && !puesto ? { ...base, rol: 'oficina', permisos: base.permisos.filter((p: string) => !DE_PIE.includes(p)) } : base, proximo = !cerca && real && (DE_PIE.includes(real.rol) || real.permisos.some((p: string) => DE_PIE.includes(p))) ? suyos.datos?.find((n) => +new Date(n.abre) > ahora) : undefined;
  usar(formatoDe(c?.locales)); // moneda, hora y palabras del lugar que se mira
  // Un aviso de ayuda se ve desde cualquier puesto y cualquier sección.
  const local = c?.local_id ?? '', deNoche = !!c && cerca && (DE_PIE.includes(c.rol) || c.permisos.some((p: string) => DE_PIE.includes(p))), alertas = useAlertas(local, deNoche), avisos = alertas.datos?.avisos ?? [], ayudas = avisos.filter((x) => !x.va).length;
  const turno = useTurno(), cu = useDatos(async () => (local ? rpc<Fila>('mi_cuenta', { p_local: local }) : null), [local], 180000), cuenta = cu.datos, marca = marcaDe(cuenta), ley = useCumplimiento(c && !puesto ? local : '', c?.rol ?? '', c?.permisos ?? []), tinte = colorDe(marca.color), oscura = colorDe(marca.color, true);

  const { motivo, limpiar } = useBloqueo(!!yo && !!c && c.rol !== 'totem' && !(real!.rol === 'admin' && sec === 'espejo') && turno?.local !== local, c?.locales?.bloqueo_min ?? 10, ejemplo ? () => {} : () => { location.hash = ''; });

  const salir = () => { if (turno) { rpc('turno_seguridad', { p_local: turno.local, p_activo: false }).catch(() => {}); ponerTurno(null); } limpiar(); setMenu(false); location.hash = ''; sb.auth.signOut({ scope: 'local' }); };
  if (yo === undefined) return null;
  if (!yo) return <Ingreso puesto={puesto} motivo={motivo} ejemplo={ejemplo} />;
  if (error) return <div className="puesto ingreso"><div className="caja pila"><p>{error}</p><button className="b" onClick={() => cargar(yo)}>Reintentar</button></div></div>;
  if (!cargos || (real?.noches && !suyos.datos && !suyos.error)) return null;
  if (!c) return <div className="puesto ingreso"><div className="caja pila"><Marca /><p>Esta cuenta no tiene acceso a ningún local. Pide a administración que te agregue.</p><button className="b" onClick={salir}>Salir</button></div></div>;
  if (puesto && c.rol !== puesto) return <div className="puesto ingreso"><div className="caja pila"><Marca /><h2>Esta pantalla es de {ROLES[puesto][0].toLowerCase()}</h2><p>Tu cuenta es de {ROLES[c.rol][0].toLowerCase()}, así que aquí no puedes ver nada.</p><button className="b p" onClick={salir}>Entrar con otra cuenta</button></div></div>;
  const elegir = (l: string) => { setCual(l); localStorage.setItem(RECORDAR, l); }, elegirLocal = cargos.length > 1 && <select aria-label="Local" value={c.local_id} onChange={(e) => elegir(e.target.value)}>{cargos.map((x) => <option key={x.local_id} value={x.local_id}>{x.locales?.nombre}</option>)}</select>;
  if (!cuenta && !cu.error) return null;
  if (cuenta && !cuenta.abierta) return <Suspendida cuenta={cuenta} local={c.locales?.nombre} otro={elegirLocal} salir={salir} recargar={cu.recargar} />;
  const modulos: string[] | undefined = cuenta?.modulos, hay = (m: string) => !modulos || modulos.includes(m);
  if (c.rol === 'totem') return hay('espejo') ? <Espejo salir={salir} /> : <div className="puesto ingreso"><div className="caja pila"><Marca /><p>El espejo mágico no está en el plan de este local.</p><button className="b" onClick={salir}>Salir</button></div></div>;
  if (c.rol === 'admin' && sec === 'espejo' && hay('espejo')) return <Espejo salir={() => { location.hash = 'resumen'; }} />;

  const ir = (k: string) => { location.hash = k; setMenu(false); scrollTo({ top: 0 }); };
  const grupos = gruposDe(c.rol, c.permisos, modulos, !!c.noches);
  const mias = grupos.flatMap((g) => g[1]), actual = mias.find((s) => s[0] === sec) ?? mias.find((s) => s[0] !== 'lugares')!, Vista = VISTAS[actual[0]] ?? null, inicio = actual[0] === 'inicio', sitios = cargos.map((x) => ({ id: x.local_id, nombre: x.locales.nombre, tipo: x.locales.tipo, rol: x.rol, permisos: x.permisos }));
  const vista = Vista && <Vista key={actual[0] === 'lugares' ? 'lugares' : c.local_id + actual[0]} local={c.local_id} rol={c.rol} permisos={c.permisos} porEvento={!!c.noches} modulos={modulos} yo={yo} ir={(k, l) => { if (l) elegir(l); ir(k); }} plan={plan} recargarLugares={() => cargar(yo)} lugares={sitios} />;

  const ayuda = actual[0] === 'seguridad' ? null : <Alertas avisos={avisos} recargar={alertas.recargar} suena ver={mias.some((s) => s[0] === 'seguridad') ? () => ir('seguridad') : undefined} />;
  // Puestos de trabajo: una tarea, botones grandes y fondo oscuro para no encandilar en el local.
  const conIa = hay('asistente') && (c.rol === 'admin' || c.permisos.includes('asistente')), deCuenta = <>{proximo && <p className="aviso">Tu puesto en {proximo.nombre} se abre aquí 12 horas antes, el {fecha(+new Date(proximo.abre) - 12 * 36e5)} a las {hora(+new Date(proximo.abre) - 12 * 36e5)}.</p>}{cuenta && <AvisosCuenta cuenta={cuenta} recargar={cu.recargar} />}</>;
  if (!conIa && mias.every((x) => DE_PUESTO.includes(x[0]))) return <div className="puesto" style={oscura}>
    <header className="alto"><Marca corta de={marca} /><div className="quien"><b>{ROLES[c.rol][0]}</b><span className="suave">{c.locales?.nombre}</span></div>
      {mias.length > 1 && <nav aria-label="Secciones">{mias.map((s) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s[0])}><Icono n={s[3]} />{EN_PUESTO[s[0]] ?? s[1]}</button>)}</nav>}
      <div className="derecha">{elegirLocal}{deNoche && actual[0] !== 'seguridad' && <LlamarSeguridad local={c.local_id} zonas={alertas.datos?.zonas ?? []} listo={alertas.recargar} />}<Reloj /><button className="b chico" onClick={salir}>Salir</button></div></header>
    <main>{deCuenta}{ayuda}{vista}</main></div>;

  const boton = (s: Seccion) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s[0])}><Icono n={s[3]} /><span>{s[1]}</span>{s[0] === 'seguridad' && ayudas > 0 && <i className="punto" aria-label={`${ayudas} sin atender`}>{ayudas}</i>}</button>;
  const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), q = llano(busca.trim()), calza = (g: string, s: Seccion) => llano(`${s[1]} ${CORTOS[s[0]] ?? ''} ${TAMBIEN[s[0]] ?? ''} ${g}`), palabras = q.split(/\s+/).filter((x, _, l) => l.length < 2 || x.length > 3), visibles = q ? grupos.map(([t, s]): (typeof grupos)[number] => [t, s.filter((x) => (palabras.length ? palabras : [q]).every((w) => calza(t, x).includes(w)))]).filter((g) => g[1].length) : grupos;
  return <div className="marco" ref={etiquetar} style={tinte}>
    <aside className={`nav ${menu ? 'abierto' : ''}`}><div className="fila entre"><Marca de={marca} /><button className="solo-movil b chico" onClick={() => setMenu(false)}>Cerrar</button></div>
      {elegirLocal}{mias.length > 8 && <input type="search" className="busca-menu" aria-label="Buscar una sección" placeholder="Buscar una sección" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && q && visibles[0]) { ir(visibles[0][1][0][0]); setBusca(''); } if (e.key === 'Escape') setBusca(''); }} />}<nav aria-label="Secciones">{!visibles.length && <p className="nada">Nada con ese nombre.</p>}{visibles.map(([t, s]) => <div key={t} className="grupo">{t !== 'Todos' && <p>{t}</p>}{s.map(boton)}{t === 'Local' && !q && c.rol === 'admin' && hay('espejo') && <button onClick={() => ir('espejo')}><Icono n="espejo" /><span>Abrir espejo</span></button>}</div>)}</nav>
      <div className="pie"><div><b>{c.nombre}</b><span>{c.locales?.nombre}</span></div><button onClick={salir}>Salir</button></div>
    </aside>
    <main><div className="cab"><h1>{inicio ? saludoDe(c.nombre) : actual[1]}</h1><span className="suave">{actual[0] === 'lugares' ? 'Solo lo ve administración' : `${c.locales?.nombre}, ${c.noches ? (c.noches.length === 1 ? 'solo un evento' : `solo ${c.noches.length} eventos`) : ROLES[c.rol][0].toLowerCase()}`}</span>{actual[0] !== 'lugares' && mias.some((s) => s[0] === 'normas') && <Semaforo d={ley} ver={() => ir('normas')} aqui={actual[0] === 'normas'} />}{conIa && !ia && !inicio && <button className="b p abre-ia" onClick={() => setIa(true)}><Icono n="chispa" s={18} />Asistente</button>}</div>{deCuenta}{ayuda}{vista}
      {conIa && <Asistente local={c.local_id} lugares={sitios.filter((x) => x.id === c.local_id || x.rol === 'admin')} rol={c.rol} permisos={c.permisos} centro={inicio} abierto={ia} cerrar={() => setIa(false)} plan={plan} ir={(k, l) => { if (l) elegir(l); ir(k); setIa(!matchMedia('(max-width:1000px)').matches); }} abrir={(k, l) => { if (l) elegir(l); ir(k); }} />}</main>
    <nav className="inferior" aria-label="Accesos rápidos">{(mias.length <= 4 ? mias : mias.filter((s) => ['inicio', 'resumen', 'puerta', 'barra', 'caja'].includes(s[0])).slice(0, 4)).map((s) => <button key={s[0]} aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s[0])}><Icono n={s[3]} />{CORTOS[s[0]] ?? s[1]}</button>)}<button aria-expanded={menu} onClick={() => setMenu(true)}><Icono n="menu" />Más{ayudas > 0 && <i className="punto">{ayudas}</i>}</button></nav>
  </div>;
}
