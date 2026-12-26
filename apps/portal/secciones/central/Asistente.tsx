'use client';
import Charla from '@/componentes/Charla';
import { aplicarCentral } from '@/lib/aplicar-central';
import { SECCIONES_CENTRAL } from '@/lib/ia-central';
import { entre, iso } from '@/lib/plan';
import { preguntarCentral } from '@/lib/preguntar';
import type { Fila } from '@/lib/supabase';

/** El asistente de la central: el mismo de los locales, con otro oficio. */
export default function AsistenteCentral({ clientes, abierto, cerrar, ir }: { clientes: Fila[]; abierto: boolean; cerrar: () => void; ir: (s: string) => void }) {
  const deben = clientes.filter((c) => c.vencido > 0 && c.estado !== 'cerrado'), terminan = clientes.filter((c) => c.estado === 'prueba' && c.prueba_hasta && entre(iso(new Date()), c.prueba_hasta) <= 7);
  const ideas = [deben.length ? 'Escribe un recordatorio amable a quien debe' : '', '¿Qué tengo que resolver hoy?', terminan.length ? `${terminan[0].nombre} quiere seguir. Déjalo activo` : '', '¿Quién está usando poco la plataforma?', 'Avisa a todos que el lunes hay una versión nueva', 'Crea un cliente nuevo'].filter(Boolean);
  return <Charla abierto={abierto} cerrar={cerrar} o={{ sub: `Central, ${clientes.length} ${clientes.length === 1 ? 'cliente' : 'clientes'}`, ideas, ir, preguntar: preguntarCentral, aplicar: async (l, listos) => { for (const p of l) listos.push(await aplicarCentral(p)); },
    contacto: async ([, id]) => clientes.find((c) => c.id === id) ?? {}, rotulo: (s) => (s.startsWith('clientes/') ? `Ver ${clientes.find((c) => s.endsWith(c.id))?.nombre ?? 'la ficha'}` : `Ver ${SECCIONES_CENTRAL[s].toLowerCase()}`),
    saludo: 'Dime qué necesitas, hablando o escribiendo. Reviso cómo van tus clientes, anoto pagos, prendo módulos, preparo avisos y mensajes. Tú revisas antes de que se aplique.',
    revisar: !!(deben.length || terminan.length) && <button className="revisa-ia" onClick={() => ir('resumen')}><b>{deben.length + terminan.length === 1 ? 'Una cosa por resolver' : `${deben.length + terminan.length} cosas por resolver`}</b><span>{[deben.length && `${deben.map((c) => c.nombre).slice(0, 3).join(', ')}: pago vencido`, terminan.length && `${terminan.map((c) => c.nombre).slice(0, 3).join(', ')}: termina la prueba`].filter(Boolean).join('. ')}</span></button> }} />;
}
