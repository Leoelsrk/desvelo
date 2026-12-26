import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { MODELO } from './claude';
import { abrirLlave, cifrar, descifrar } from './llaves';
import { FORMA_REDES, PEDIDO_REDES } from './redes';
import { root } from './servidor';

// Habla con Instagram en nombre de cada local. Permisos y límites: docs/PUBLICAR.md
const API = 'https://graph.instagram.com', V = `${API}/v27.0`;
export const listo = () => !!(process.env.INSTAGRAM_ID && process.env.INSTAGRAM_SECRETO);
export class Caida extends Error { constructor(public codigo: number, m: string) { super(m); } }
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
async function pedir(url: string, llave?: string, cuerpo?: object | URLSearchParams): Promise<Json> {
  const r = await fetch(url, { method: cuerpo ? 'POST' : 'GET', headers: { ...(llave && { authorization: `Bearer ${llave}` }), ...(cuerpo && !(cuerpo instanceof URLSearchParams) && { 'content-type': 'application/json' }) }, body: cuerpo instanceof URLSearchParams ? cuerpo : cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(15_000), cache: 'no-store' });
  const x = (await r.json().catch(() => ({}))) as Json; if (!r.ok || x.error) throw new Caida(Number(x.error?.code ?? r.status), 'Instagram no aceptó'); return x;
}

const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b)), sello = (t: string) => createHmac('sha256', `${process.env.SUPABASE_SECRET_KEY}:instagram`).update(t).digest('base64url');
/** Pase de ida y vuelta: dice qué local se conecta y calza con una marca guardada en ese mismo navegador. */
export const pase = (local: string, marca: string) => { const t = `${local}.${Date.now() + 9e5}.${sello(marca)}`; return `${t}.${sello(t)}`; };
export function abrirPase(p: string, marca: string) { const [local, vence, m, f] = p.split('.'); return f && marca && igual(f, sello(`${local}.${vence}.${m}`)) && igual(m, sello(marca)) && Number(vence) > Date.now() ? local : null; }
export const firmado = (cuerpo: string, firma: string | null) => !!process.env.INSTAGRAM_SECRETO && !!firma && igual(firma, `sha256=${createHmac('sha256', process.env.INSTAGRAM_SECRETO).update(cuerpo).digest('hex')}`);

export const permiso = (vuelta: string, estado: string) => `https://www.instagram.com/oauth/authorize?${new URLSearchParams({ client_id: process.env.INSTAGRAM_ID!, redirect_uri: vuelta, response_type: 'code', state: estado, scope: 'instagram_business_basic,instagram_business_manage_messages,instagram_business_manage_comments,instagram_business_manage_insights' })}`;
export async function conectar(local: string, codigo: string, vuelta: string) {
  const id = process.env.INSTAGRAM_ID!, client_secret = process.env.INSTAGRAM_SECRETO!, c = await pedir('https://api.instagram.com/oauth/access_token', undefined, new URLSearchParams({ client_id: id, client_secret, grant_type: 'authorization_code', redirect_uri: vuelta, code: codigo })), corta = (c.data?.[0] ?? c).access_token as string;
  const l = await pedir(`${API}/access_token?${new URLSearchParams({ grant_type: 'ig_exchange_token', client_secret, access_token: corta })}`), llave = l.access_token as string, yo = await pedir(`${V}/me?fields=user_id,username`, llave), ig = String(yo.user_id ?? yo.id);
  await pedir(`${V}/${ig}/subscribed_apps?subscribed_fields=comments,messages`, llave, {}); // sin esto no llega ningún mensaje
  const sb = root(), { data: otra } = await sb.from('insta_cuentas').select('local_id').eq('ig_id', ig).neq('local_id', local).maybeSingle(); if (otra) throw new Error('ocupada');
  const { error } = await sb.from('insta_cuentas').upsert({ local_id: local, ig_id: ig, usuario: yo.username, llave: cifrar(llave), vence: new Date(Date.now() + Number(l.expires_in) * 1000).toISOString(), conectada: new Date().toISOString(), medido: null, aviso: '' }); if (error) throw error;
}
const llaveDe = async (local: string) => { const { data } = await root().from('insta_cuentas').select('ig_id, llave').eq('local_id', local).maybeSingle(); if (!data) throw new Error('sin cuenta'); return { ig: data.ig_id as string, llave: descifrar(data.llave) }; };

export async function enviar(t: { local: string; tipo: string; de: string; ref: string }, texto: string, privado: boolean) {
  const { ig, llave } = await llaveDe(t.local);
  if (t.tipo === 'comentario' && !privado) await pedir(`${V}/${t.ref}/replies`, llave, { message: texto });
  else await pedir(`${V}/${ig}/messages`, llave, { recipient: t.tipo === 'comentario' ? { comment_id: t.ref } : { id: t.de }, message: { text: texto } });
}
/** El aviso de un mensaje trae solo un número: el nombre se pregunta aparte, y si no se puede, da igual. */
export async function quien(ig: string, de: string) { try { const { data } = await root().from('insta_cuentas').select('llave').eq('ig_id', ig).single(); return data ? String((await pedir(`${V}/${de}?fields=username`, descifrar(data.llave))).username ?? '') : ''; } catch { return ''; } }

const MIDE = ['reach', 'views', 'likes', 'comments', 'shares', 'saved'], COLUMNA: Record<string, string> = { reach: 'alcance', views: 'vistas', likes: 'likes', comments: 'comentarios', shares: 'compartidas', saved: 'guardadas' };
/** Trae las publicaciones de una cuenta con sus números. Las historias se miden cada hora porque Instagram las olvida al día. */
async function medir(c: { local: string; ig: string; llave: string; renovar: boolean }) {
  const sb = root(); let llave: string, renovada = {};
  try { llave = descifrar(c.llave); } catch { await sb.from('insta_cuentas').update({ medido: new Date().toISOString(), aviso: 'Hay que conectar la cuenta otra vez.' }).eq('local_id', c.local); return; }
  try {
    if (c.renovar) { const n = await pedir(`${API}/refresh_access_token?${new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: llave })}`); llave = n.access_token; renovada = { llave: cifrar(llave), vence: new Date(Date.now() + Number(n.expires_in) * 1000).toISOString(), conectada: new Date().toISOString() }; }
    const lista = async (cual: string) => { const q = (campos: string) => pedir(`${V}/${c.ig}/${cual}?limit=25&fields=${campos}`, llave); try { return (await q('id,caption,media_type,permalink,timestamp')).data as Json[]; } catch (e) { if (e instanceof Caida && e.codigo === 190) throw e; try { return (await q('id,media_type,permalink,timestamp')).data as Json[]; } catch { return []; } } };
    const [posts, historias] = await Promise.all([lista('media'), lista('stories')]), filas: Json[] = [];
    for (const [m, historia] of [...(posts ?? []).filter((x) => Date.now() - +new Date(x.timestamp) < 30 * 864e5).map((x) => [x, false] as const), ...(historias ?? []).map((x) => [x, true] as const)]) {
      const datos: Json = {}; try { for (const d of (await pedir(`${V}/${m.id}/insights?metric=${(historia ? ['reach', 'views', 'shares'] : MIDE).join()}`, llave)).data as Json[]) if (COLUMNA[d.name] && Number.isFinite(d.values?.[0]?.value)) datos[COLUMNA[d.name]] = d.values[0].value; } catch { /* recién subida o con muy poca gente: Instagram todavía no da números */ }
      filas.push({ local_id: c.local, ref: String(m.id), tipo: historia ? 'historia' : m.media_type === 'VIDEO' ? 'video' : 'publicacion', texto: String(m.caption ?? '').slice(0, 2200), enlace: /^https:\/\/(www\.)?instagram\.com\//.test(m.permalink ?? '') ? m.permalink : null, creada: new Date(m.timestamp).toISOString(), ...(Object.keys(datos).length && { ...datos, medida: new Date().toISOString() }) });
    }
    for (const f of filas) { const { error } = await sb.from('insta_publicaciones').upsert(f, { onConflict: 'local_id,ref' }); if (error) throw error; } // de a una: no todas traen los mismos números
    await sb.from('insta_cuentas').update({ ...renovada, medido: new Date().toISOString(), aviso: '' }).eq('local_id', c.local);
  } catch (e) { console.error('Instagram:', e instanceof Caida ? e.codigo : (e as Error).name); await sb.from('insta_cuentas').update({ ...renovada, medido: new Date().toISOString(), aviso: e instanceof Caida && e.codigo === 190 ? 'Instagram cerró la conexión. Conecta la cuenta otra vez.' : 'Instagram no respondió. Probamos de nuevo en una hora.' }).eq('local_id', c.local); }
}

/** El asistente ordena y propone. Devuelve cuántos leyó, o null si no puede. */
export async function leerMensajes(local: string, user?: string): Promise<number | null> {
  const sb = root(), { data: c } = await sb.rpc('insta_por_leer', { p_local: local, p_user: user ?? null }); if (!c?.puede) return c?.nada ? 0 : null;
  const apiKey = c.propia ? await abrirLlave(c.grupo) : null; if (!apiKey && !process.env.ANTHROPIC_API_KEY) return null;
  const [{ data: l }, { data: ns }] = await Promise.all([sb.from('locales').select('nombre, direccion, moneda, decimales, idioma, zona_horaria, edad_entrada').eq('id', local).single(), sb.from('noches').select('nombre, descripcion, abre, cierra, precio_entrada').eq('local_id', local).eq('publicada', true).eq('acceso', 'abierto').is('nombre_publico', null).is('lugar_desde', null).is('cerrada_en', null).gt('cierra', new Date().toISOString()).order('abre').limit(5)]); if (!l) return null;
  const dia = (x: string) => new Date(x).toLocaleString(l.idioma ?? 'es-CL', { timeZone: l.zona_horaria, dateStyle: 'full', timeStyle: 'short' }), datos = { local: l.nombre, direccion: l.direccion, edad_minima: l.edad_entrada, ahora: dia(new Date().toISOString()), proximos_eventos: (ns ?? []).map((n) => ({ nombre: n.nombre, descripcion: n.descripcion, abre: dia(n.abre), cierra: dia(n.cierra), entrada: n.precio_entrada ? `${n.precio_entrada / 10 ** l.decimales} ${l.moneda}` : 'liberada' })), entradas_y_mesas: 'Se compran y se reservan en la app, con el enlace del perfil' };
  const ms = c.mensajes as { id: string; tipo: string; texto: string }[], r = await new Anthropic({ ...(apiKey && { apiKey }), maxRetries: 1, timeout: 90_000 }).beta.messages.create({ model: MODELO, max_tokens: 16000, output_config: { effort: 'low', format: { type: 'json_schema', schema: FORMA_REDES } }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', system: PEDIDO_REDES, messages: [{ role: 'user', content: `Datos del local:\n${JSON.stringify(datos)}\n\nMensajes:\n${JSON.stringify(ms.map((m, n) => ({ n, tipo: m.tipo, texto: m.texto })))}` }] });
  const t = r.content.find((b) => b.type === 'text'); if (r.stop_reason !== 'end_turn' || t?.type !== 'text') return null;
  const { data } = await sb.rpc('insta_leidos', { p_local: local, p: (JSON.parse(t.text).mensajes as Json[]).filter((x) => ms[x.n]).map(({ n, ...x }) => ({ ...x, id: ms[n].id })) }); return data ?? 0;
}

/** Lo que toca cada hora. Cada cuenta va por su lado: si una falla, las otras siguen. */
export async function tareaInstagram() {
  const { data } = await root().rpc('tarea_instagram'); if (!data?.length) return 0;
  await Promise.all(data.map(async (c: Parameters<typeof medir>[0]) => { await medir(c); await leerMensajes(c.local).catch((e) => console.error('Leer Instagram:', (e as Error).name)); })); return data.length;
}
