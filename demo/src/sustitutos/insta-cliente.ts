// En la demo no hay cuenta de Instagram: las respuestas no salen a ninguna parte, y el asistente usa el Claude de quien la mira.
import { FORMA_REDES, PEDIDO_REDES } from '../../../apps/portal/lib/redes';
import { rpc } from '../../../apps/portal/lib/supabase';
import { root } from '../base';
const espera = (ms: number) => new Promise((si) => setTimeout(si, ms));
export const conectarInsta = async (_: string) => { throw new Error('En el sistema real se abre Instagram para dar permiso. En la demo la cuenta es inventada.'); };
export const responderInsta = async (id: string, texto: string, _: boolean) => { await rpc('insta_tomar', { p_id: id, p_texto: texto }); await espera(500); await root('select insta_cerrar($1, true)', [id]); };
export async function leerInsta(local: string): Promise<number> {
  const pide = await (window as any).claude?.use?.('sample'); if (!pide) throw new Error('En la demo, el asistente prepara respuestas solo cuando la abres dentro de Claude con tu cuenta. Las que ves salen de los datos del local.');
  const ms = await root(`select id, tipo, texto from insta_mensajes where local_id = $1 and estado = 'pendiente' and lectura = 'reglas' order by ultimo desc limit 30`, [local]), [l] = await root('select nombre, direccion, edad_entrada from locales where id = $1', [local]), ns = await root(`select nombre, descripcion, abre, cierra, precio_entrada as entrada_en_pesos from noches where local_id = $1 and acceso = 'abierto' and cierra > now() order by abre limit 4`, [local]);
  const v = await pide.json([{ role: 'user', content: `${PEDIDO_REDES}\n\nResponde solo con un objeto JSON que cumpla este esquema:\n${JSON.stringify(FORMA_REDES)}\n\nDatos del local:\n${JSON.stringify({ ...l, proximos_eventos: ns, entradas_y_mesas: 'Se compran y se reservan en la app, con el enlace del perfil' })}\n\nMensajes:\n${JSON.stringify(ms.map((m: any, n: number) => ({ n, tipo: m.tipo, texto: m.texto })))}` }], { cache: false }).catch(() => { throw new Error('El asistente no pudo leerlos. Prueba otra vez.'); });
  const [r] = await root('select insta_leidos($1, $2) as n', [local, JSON.stringify((v.mensajes ?? []).filter((x: any) => ms[x.n]).map(({ n, ...x }: any) => ({ ...x, id: ms[n].id })))]); return r.n;
}
