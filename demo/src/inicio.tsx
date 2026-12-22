import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import estilos from 'virtual:estilos';
import { alCambiar, archivos, encender, llamar, root, cambio } from './base';
import { servidor, sesiones } from './cliente';
import { camaraDelEspejo, foto, LOOKS } from './dibujo';
import { reducidas } from './sustitutos/varios';
import { registrar, router } from './sustitutos/rutas';
import Movil from '../../apps/movil/src/app/_layout';
import Pestanas from '../../apps/movil/src/app/(tabs)/_layout';
import Entrada from '../../apps/movil/src/app/(tabs)/index';
import Explorar from '../../apps/movil/src/app/(tabs)/explorar';
import Barra from '../../apps/movil/src/app/(tabs)/barra';
import Pedidos from '../../apps/movil/src/app/(tabs)/pedidos';
import Perfil from '../../apps/movil/src/app/(tabs)/perfil';
import Ingresar from '../../apps/movil/src/app/ingresar';
import CrearPerfil from '../../apps/movil/src/app/crear-perfil';
import Ayuda from '../../apps/movil/src/app/ayuda';
import EspejoApp from '../../apps/movil/src/app/espejo';
import Match from '../../apps/movil/src/app/match/[id]';
import Chat from '../../apps/movil/src/app/chat/[id]';
import Llegada from '../../apps/movil/src/app/l/[codigo]';
import Portal from '../../apps/portal/app/page';

registrar({ '(tabs)': Pestanas, index: Entrada, explorar: Explorar, barra: Barra, pedidos: Pedidos, perfil: Perfil, ingresar: Ingresar, 'crear-perfil': CrearPerfil, ayuda: Ayuda, espejo: EspejoApp, 'match/[id]': Match, 'chat/[id]': Chat, 'l/[codigo]': Llegada });

type Lado = 'telefono' | 'local';
type Paso = { t: string; d: string; lado: Lado; sec?: string };
const PASOS: Record<string, Paso> = {
  entrar: { t: 'Entra a la app', d: 'En el teléfono toca “Continuar con mi teléfono”. Escribe cualquier número de 9 cifras y usa el código 123456.', lado: 'telefono' },
  perfil: { t: 'Crea tu perfil', d: 'Escribe un nombre y una fecha de nacimiento, por ejemplo 15 03 1995.', lado: 'telefono' },
  comprar: { t: 'Compra tu entrada', d: 'Elige “Viernes de lanzamiento”. El pago es de mentira.', lado: 'telefono' },
  puerta: { t: 'Pasa por la puerta', d: 'En el local, sección Puerta: la cámara lee el QR del teléfono. Confirma la cédula.', lado: 'local', sec: 'puerta' },
  match: { t: 'Haz un match', d: 'En el teléfono, abre Explorar y dale like a Cami o a Fran.', lado: 'telefono' },
  pedir: { t: 'Pide algo en la barra', d: 'En el teléfono, abre Barra, agrega un producto y paga.', lado: 'telefono' },
  preparar: { t: 'Prepara el pedido', d: 'En el local, Pedidos en barra: avanza el pedido hasta que quede listo.', lado: 'local', sec: 'barra' },
  retirar: { t: 'Entrega con el QR', d: 'En el local toca “Escanear y entregar”. Lee el código que el teléfono muestra en Pedidos, y te suma likes.', lado: 'local', sec: 'barra' },
  libre: { t: 'Recorriste lo principal', d: 'Te queda el espejo: en el teléfono, sección Entrada, toca “Mostrar mi código de entrada” y luego abre el espejo. También puedes invitar algo a tu match, mirar el inventario o cerrar la noche.', lado: 'local', sec: 'espejo' },
};
const ORDEN = Object.keys(PASOS);

async function pasoActual() {
  const u = sesiones.movil.uid; if (!u) return 'entrar';
  const [r] = await root(`select exists (select 1 from perfiles where user_id = $1) as perfil, (select max(estado) filter (where estado <> 'pendiente_pago') from entradas where user_id = $1) as entrada, exists (select 1 from matches where $1 in (a, b)) as hay_match,
    (select array_agg(estado) from pedidos where retira = $1 and estado <> 'pendiente_pago') as pedidos`, [u]);
  const p: string[] = r.pedidos ?? [];
  if (!r.perfil) return 'perfil'; if (!r.entrada) return 'comprar'; if (r.entrada !== 'usada') return 'puerta';
  if (p.includes('listo')) return 'retirar'; if (p.some((x) => x === 'pagado' || x === 'preparando')) return 'preparar';
  if (!r.hay_match) return 'match'; return p.includes('entregado') ? 'libre' : 'pedir';
}

// Las otras personas no existen: responden un mensaje y aceptan la invitación, para que no quede todo esperando.
const RESPUESTAS = ['¡Hola! Estoy cerca de la pista. ¿Bailas?', 'Jaja, dale. ¿Vienes seguido?', 'Me encanta este tema. Te espero en la barra.', '¡Ya, nos vemos ahí!'];
const vistos = new Set<string>();
async function personas() {
  const u = sesiones.movil.uid; if (!u) return;
  for (const m of await root(`select distinct on (m.id) m.id, x.id as msj, x.de, case when m.a = $1 then m.b else m.a end as otra, (select count(*) from mensajes y where y.match_id = m.id and y.de <> $1)::int as van from matches m join mensajes x on x.match_id = m.id where $1 in (m.a, m.b) order by m.id, x.id desc`, [u])) {
    if (m.de !== u || vistos.has(`m${m.msj}`) || m.van >= RESPUESTAS.length) continue; vistos.add(`m${m.msj}`);
    setTimeout(() => llamar(m.otra, 'enviar_mensaje', { p_match: m.id, p_texto: RESPUESTAS[m.van] }).catch(() => {}), 2600);
  }
  for (const p of await root(`select id, retira from pedidos where comprador = $1 and retira <> $1 and estado = 'invitacion'`, [u])) {
    if (vistos.has(p.id)) continue; vistos.add(p.id); setTimeout(() => llamar(p.retira, 'responder_invitacion', { p_pedido: p.id, p_acepta: true }).catch(() => {}), 3000);
  }
}

function Guia() {
  const [cual, setCual] = useState('entrar'); const [lado, setLado] = useState<Lado>('telefono'); const p = PASOS[cual], n = ORDEN.indexOf(cual);
  useEffect(() => { const f = () => { pasoActual().then(setCual).catch(() => {}); personas().catch(() => {}); }; f(); return alCambiar(f); }, []);
  useEffect(() => { document.body.dataset.lado = lado; }, [lado]);
  const ir = () => { setLado(p.lado); if (p.sec) location.hash = p.sec; if (cual === 'retirar') router.navigate('/pedidos'); if (cual === 'match') router.navigate('/explorar'); if (cual === 'pedir') router.navigate('/barra'); if (cual === 'puerta' || cual === 'libre') router.navigate('/'); };
  return <><section className="guia" aria-live="polite"><div><p className="cuenta">Paso {n + 1} de {ORDEN.length}</p><h2>{p.t}</h2><p>{p.d}</p></div><button className="ir" onClick={ir}>{cual === 'libre' ? 'Abrir el espejo' : p.lado === 'local' ? 'Ir al local' : 'Ir al teléfono'}</button></section>
    <div className="cambio" role="group" aria-label="Qué ver">{(['telefono', 'local'] as const).map((l) => <button key={l} aria-pressed={lado === l} onClick={() => setLado(l)}>{l === 'telefono' ? 'Teléfono' : 'Local'}</button>)}</div></>;
}

const $ = (id: string) => document.getElementById(id)!;
async function empezar() {
  const real = window.fetch.bind(window);
  await encender((t, p) => { $('avance').textContent = t; ($('barra') as HTMLProgressElement).value = p; });
  window.fetch = async (r, o) => { const u = String(r); if (u.startsWith('demo-foto:')) return new Response(reducidas.get(u)); return u.startsWith('/api/') ? servidor(u, o) : real(r, o); };
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => camaraDelEspejo() } });
  await import('../../scripts/sembrar.mjs');
  for (const p of await root('select user_id, nombre, (select id from noches where cerrada_en is null order by abre limit 1) as noche from perfiles')) {
    const ruta = `espejo/${p.noche}/demo/${p.nombre}.jpg`; archivos.set(ruta, URL.createObjectURL(await foto(LOOKS[p.nombre])));
    await root(`insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [ruta]); await root(`insert into fotos (user_id, tipo, noche_id, ruta, estado) values ($1, 'espejo', $2, $3, 'aprobada')`, [p.user_id, p.noche, ruta]);
  }
  const [l] = await root('select codigo from locales limit 1'), [a] = await root(`select id from auth.users where email = 'admin@clubdemo.test'`);
  router.replace(`/l/${l.codigo}`); sesiones.portal.entrar(a.id);
  createRoot($('telefono')).render(<Movil />);
  const s = $('local').attachShadow({ mode: 'open' }); s.innerHTML = '<style></style><div class="cuerpo"></div>'; s.querySelector('style')!.textContent = estilos + ':host{container-type:inline-size}.cuerpo{min-height:var(--alto)}'; createRoot(s.querySelector('.cuerpo')!).render(<Portal />);
  createRoot($('guia')).render(<Guia />); setInterval(() => root('select public.tarea_cerrar_vencidas()').then(cambio), 600000);
  document.body.dataset.listo = 'si';
}
empezar().catch((e) => { console.error(e); $('avance').textContent = 'No se pudo abrir la demo en este navegador. Prueba con una versión reciente de Chrome, Edge o Safari.'; $('barra').hidden = true; });
