import { type EstadoPedido, type Formato, type Tarjeta, usar } from 'comun';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { pantallaEspejo } from './espejo';
import type { Lugar, Muestra } from './privado';
import { mensaje, rpc, sb } from './sb';

export type Noche = {
  formato?: Formato;
  entrada_id: string; tipo: string; adentro: boolean; ingreso_en: string | null; salio_en?: string | null; noche_id: string; noche: string; abre: string; cierra: string;
  local_id: string; local: string; contacto: string | null; suspendido: boolean; alcohol_bloqueado: boolean; likes: number; extra_ganados: number;
  reglas: { ingreso: number; espejo: number; pedido: number; tope: number };
  espejo: { id: string; ruta: string; visibilidad: 'todos' | 'matches' } | null; espejo_likes_dados: boolean;
  zonas: { id: string; nombre: string }[]; imagen: string | null; descripcion: string | null; sin_grabar?: boolean;
  instagram: string | null; match_con_espejo: boolean; match_activo: boolean; con_match: boolean; con_espejo: boolean;
  lugar: Lugar | null; discreta: boolean; muestra: Muestra | null; dos: { codigo: string; nombre: string | null } | null;
};
export type Perfil = {
  user_id: string; nombre: string; nacimiento: string; ciudad: string | null; trabajo: string | null; frase: string | null; disponibilidad: string;
  invitar: string[]; busco: string | null; vengo: string | null; intereses: string[]; musica: string[]; rango: string; invisible: boolean;
  situacion: string | null; genero: string | null; mostrar: string | null; instagram: string | null;
};
export type Match = {
  id: string; creado: string; noche_id: string; noche_vigente: boolean; chat_hasta: string; mi_zona: string | null; su_zona: string | null; mi_instagram: boolean; su_instagram: string | null; terminado: boolean;
  persona: Tarjeta; ultimo: { texto: string; mio: boolean; creado: string } | null;
};
export type Pedido = {
  id: string; codigo: number; estado: EstadoPedido; total: number; es_invitacion: boolean; soy_quien_retira: boolean; comprador: string | null; invitado: string | null;
  estacion: string | null; likes_dados: number | null; motivo: string | null; reembolso: string | null; creado: string; en_caja: boolean; vence?: string | null; items: { nombre: string; cantidad: number; precio: number }[];
};
/** El aviso a seguridad y por dónde va. Queda en el servidor: cerrar la app no lo pierde. */
export type Ayuda = { puede: boolean; zonas: { id: string; nombre: string }[]; ayuda: { id: string; estado: 'abierta' | 'en_camino' | 'llego' | 'atendida'; zona: string | null; motivo: string | null; sena: string | null; sobre: string | null; creado: string; avisado_en: string; visto: boolean; va: string | null } | null };
export type Aviso = { texto: string; ir?: string; mal?: boolean };

type Ctx = {
  uid: string | null | undefined; perfil: Perfil | null | undefined; noche: Noche | null | undefined; matches: Match[]; pedidos: Pedido[];
  aviso: Aviso | null; avisar: (a: Aviso | null | ((x: Aviso | null) => Aviso | null)) => void; recargar: () => Promise<void>; ayuda: Ayuda | null; verAyuda: () => Promise<void>; error: string;
};
const C = createContext<Ctx>(null!);
export const useDesvelo = () => useContext(C);

/** Estado de la noche. El tiempo real avisa los cambios y una consulta de respaldo cubre los cortes de señal: cada 12 s sin tiempo real, cada 30 s con él, salvo que falte la foto del espejo. */
export function Datos({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(undefined);
  const [noche, setNoche] = useState<Noche | null | undefined>(undefined);
  const [matches, setMatches] = useState<Match[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [aviso, avisar] = useState<Aviso | null>(null);
  const [ayuda, setAyuda] = useState<Ayuda | null>(null), paso = useRef('');
  const [error, setError] = useState('');
  const antes = useRef<{ adentro: boolean; espejo: boolean; pedidos: Map<string, string>; matches: Set<string>; mensajes: Map<string, string> } | null>(null);
  const turno = useRef(0), sinEspejo = useRef(false); // la foto del espejo no llega por tiempo real

  useEffect(() => { const { data } = sb.auth.onAuthStateChange((_e, s) => setUid(s?.user.id ?? null)); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => avisar(null), aviso.mal || aviso.ir ? 7000 : 4500); return () => clearTimeout(t); }, [aviso]);

  const verAyuda = useCallback(async () => {
    if (!uid) return;
    try {
      const x = await rpc<Ayuda>('mi_ayuda'), e = x.ayuda?.estado ?? ''; setAyuda(igual<Ayuda | null>(x));
      if (paso.current && e !== paso.current) { if (e === 'en_camino') avisar({ texto: `Va ${x.ayuda!.va ?? 'seguridad'} hacia ti.`, ir: '/ayuda' }); else if (e === 'llego') avisar({ texto: 'Seguridad llegó donde estás.', ir: '/ayuda' }); else if (e === 'abierta') avisar({ texto: 'Seguridad busca a otra persona para ir.', ir: '/ayuda' }); }
      paso.current = e;
    } catch { /* se reintenta en la próxima consulta */ }
  }, [uid]);
  const pide = !!ayuda?.ayuda && ayuda.ayuda.estado !== 'atendida';
  useEffect(() => { if (!pide) return; const i = setInterval(verAyuda, 4000); return () => clearInterval(i); }, [pide, verAyuda]);

  const recargar = useCallback(async () => {
    if (!uid) return;
    verAyuda();
    const t = ++turno.current;
    try {
      const [p, n, m, o] = await Promise.all([
        sb.from('perfiles').select('*').eq('user_id', uid).maybeSingle().then((r) => { if (r.error) throw r.error; return r.data as Perfil | null; }),
        rpc<Noche | null>('mi_noche'), rpc<Match[]>('mis_matches'), rpc<Pedido[]>('mis_pedidos')]);
      if (t !== turno.current) return;
      usar(n?.formato); // moneda y hora del local donde está; sin noche, las de siempre
      const a = antes.current;
      if (a) {
        for (const x of m) {
          if (!a.matches.has(x.id)) avisar({ texto: `¡Match con ${x.persona.nombre}!`, ir: `/match/${x.id}` });
          else if (x.ultimo && !x.ultimo.mio && a.mensajes.get(x.id) !== x.ultimo.creado) avisar({ texto: `${x.persona.nombre}: ${x.ultimo.texto}`, ir: `/chat/${x.id}` });
        }
        for (const x of o) {
          if (a.pedidos.get(x.id) === x.estado) continue;
          if (x.estado === 'listo' && x.soy_quien_retira) avisar({ texto: `Tu pedido #${x.codigo} está listo en ${x.estacion}.`, ir: '/pedidos' });
          if (x.estado === 'invitacion' && x.soy_quien_retira) avisar({ texto: `${x.comprador} te invita algo de la barra.`, ir: '/pedidos' });
          if (x.estado === 'entregado' && x.soy_quien_retira) avisar({ texto: x.likes_dados ? `Pedido retirado. Sumaste ${x.likes_dados} likes.` : 'Pedido retirado.' });
          if (x.estado === 'rechazado') avisar({ texto: `La barra no pudo entregar el pedido #${x.codigo}.`, ir: '/pedidos', mal: true });
        }
        if (n?.adentro && !a.adentro) avisar({ texto: `Ya estás adentro. Tienes ${n.likes} likes para esta noche.`, ir: n.match_activo ? '/explorar' : '/espejo' });
        else if (n?.espejo && a.adentro && !a.espejo && !pantallaEspejo.abierta) avisar({ texto: n.match_con_espejo ? 'Tu foto quedó lista. Desde ahora ves a los demás y te ven.' : 'Tu foto quedó lista.', ir: '/espejo' });
      }
      sinEspejo.current = !!n?.adentro && !n.espejo;
      antes.current = { adentro: !!n?.adentro, espejo: !!n?.espejo, pedidos: new Map(o.map((x) => [x.id, x.estado])), matches: new Set(m.map((x) => x.id)), mensajes: new Map(m.filter((x) => x.ultimo && !x.ultimo.mio).map((x) => [x.id, x.ultimo!.creado])) };
      setPerfil(igual<Perfil | null | undefined>(p)); setNoche(igual<Noche | null | undefined>(n)); setMatches(igual(m)); setPedidos(igual(o)); setError('');
    } catch (e) { if (t === turno.current) setError(mensaje(e)); }
  }, [uid, verAyuda]);

  useEffect(() => {
    antes.current = null; paso.current = ''; setAyuda(null); turno.current++; setPerfil(undefined); setNoche(undefined); setMatches([]); setPedidos([]); setError('');
    if (!uid) return;
    recargar();
    let t: ReturnType<typeof setTimeout>;
    const pronto = () => { clearTimeout(t); t = setTimeout(recargar, 150); };
    const canal = sb.channel(`yo-${uid}`);
    for (const table of ['entradas', 'matches', 'pedidos', 'mensajes']) canal.on('postgres_changes', { event: '*', schema: 'public', table }, pronto);
    let vivo = false, ultima = Date.now(); canal.subscribe((e) => { const v = e === 'SUBSCRIBED'; if (v && !vivo) recargar(); vivo = v; });
    const i = setInterval(() => { if (AppState.currentState === 'background' || Date.now() - ultima < (vivo && !sinEspejo.current ? 29000 : 11000)) return; ultima = Date.now(); recargar(); }, 6000);
    const s = AppState.addEventListener('change', (e) => { if (e === 'active') recargar(); });
    return () => { clearTimeout(t); clearInterval(i); s.remove(); sb.removeChannel(canal); };
  }, [uid, recargar]);

  return <C.Provider value={{ uid, perfil, noche, matches, pedidos, aviso, avisar, recargar, ayuda, verAyuda, error }}>{children}</C.Provider>;
}

/** Si llegó lo mismo que ya había, conserva lo anterior: así nada se vuelve a dibujar en cada consulta. */
const igual = <X,>(n: X) => (v: X) => (JSON.stringify(v) === JSON.stringify(n) ? v : n);

/** Ejecuta una acción sin dobles toques; si falla, muestra el motivo. */
export function useAccion() {
  const { avisar } = useDesvelo();
  const [ocupado, setOcupado] = useState(false);
  const curso = useRef(false);
  const correr = useCallback(async (f: () => Promise<unknown>) => {
    if (curso.current) return;
    curso.current = true; setOcupado(true); avisar((x) => (x?.mal ? null : x)); // el error anterior ya no viene al caso
    try { await f(); } catch (e) { avisar({ texto: mensaje(e), mal: true }); } finally { curso.current = false; setOcupado(false); }
  }, [avisar]);
  return { ocupado, correr };
}
