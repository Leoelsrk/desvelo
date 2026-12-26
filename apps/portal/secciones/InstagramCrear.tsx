'use client';
import { clp, fecha, formato, hora, palabra } from 'comun';
import { useEffect, useRef, useState } from 'react';
import { Ctx, Error_, useAccion, Vacio } from '@/componentes/ui';
import { bajar } from '@/lib/bajar';
import { urlPublica } from '@/lib/imagenes';
import { Fila, ok, rpc, sb, useDatos } from '@/lib/supabase';
import { APP, azar, enlaceDe } from './Codigos';

const FORMATOS = { historia: ['Historia', 1080, 1920], publicacion: ['Publicación', 1080, 1350] } as const;
type Formato = keyof typeof FORMATOS;

/** Parte un texto en líneas que caben en el ancho dado. */
function lineas(x: CanvasRenderingContext2D, t: string, ancho: number) {
  const r: string[] = []; let l = '';
  for (const p of t.split(/\s+/)) { if (l && x.measureText(`${l} ${p}`).width > ancho) { r.push(l); l = p; } else l = l ? `${l} ${p}` : p; }
  return l ? [...r, l] : r;
}

async function dibujar(c: HTMLCanvasElement, n: Fila, l: Fila, f: Formato, precio: boolean) {
  const [, W, H] = FORMATOS[f], x = c.getContext('2d')!, letra = (p: number, s: number, t = false) => `${p} ${s}px ${t ? "'Bricolage Grotesque Variable'" : "'Inter Variable'"}, sans-serif`;
  await Promise.all([document.fonts.load(letra(800, 100, true)), document.fonts.load(letra(600, 40))]).catch(() => {});
  let img: HTMLImageElement | null = null;
  if (n.imagen) { img = new Image(); img.crossOrigin = 'anonymous'; img.src = urlPublica(n.imagen); await img.decode().catch(() => { img = null; }); }
  c.width = W; c.height = H; x.fillStyle = '#1B1429'; x.fillRect(0, 0, W, H);
  if (img) { const e = Math.max(W / img.width, H / img.height); x.drawImage(img, (W - img.width * e) / 2, (H - img.height * e) / 2, img.width * e, img.height * e); }
  else { // sin afiche: la luna de Desvelo con los focos de la pista
    const cx = W * 0.6, cy = H * 0.29, r = W * 0.36;
    for (const [i, k] of [1.75, 1.42, 1.16].entries()) { x.globalAlpha = 0.09 + i * 0.05; x.fillStyle = '#C4B5FD'; x.beginPath(); x.arc(cx, cy, r * k, 0, 7); x.fill(); }
    x.globalAlpha = 1; const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#C4B5FD'); g.addColorStop(1, '#FF7A7A'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.fillStyle = '#33254F'; x.beginPath(); x.arc(cx - r * 0.42, cy - r * 0.27, r * 0.83, 0, 7); x.fill();
  }
  const s = x.createLinearGradient(0, H * 0.32, 0, H); s.addColorStop(0, 'rgba(12,9,20,0)'); s.addColorStop(0.5, 'rgba(12,9,20,.82)'); s.addColorStop(1, 'rgba(12,9,20,.97)'); x.fillStyle = s; x.fillRect(0, 0, W, H);
  // Instagram tapa arriba y abajo de una historia: el texto queda dentro de la zona segura.
  const m = 84; let y = H - (f === 'historia' ? 330 : 96); x.textBaseline = 'alphabetic';
  x.font = letra(700, 42); const boton = f === 'historia' ? 'Entradas en el enlace' : 'Entradas en el enlace del perfil', ab = x.measureText(boton).width + 88; x.fillStyle = '#FF7A7A'; x.beginPath(); x.roundRect(m, y - 104, ab, 104, 52); x.fill(); x.fillStyle = '#2A0A10'; x.fillText(boton, m + 44, y - 37); y -= 158;
  x.fillStyle = '#E9E3F7'; x.font = letra(600, 40); for (const t of [precio && (n.precio_entrada ? `Entrada ${clp(n.precio_entrada)}` : 'Entrada liberada'), `${fecha(n.abre)}, desde las ${hora(n.abre)}`].filter(Boolean) as string[]) { x.fillText(t, m, y); y -= 60; }
  let tam = 132, ls: string[] = []; for (; tam > 60; tam -= 8) { x.font = letra(800, tam, true); ls = lineas(x, n.nombre, W - m * 2); if (ls.length <= 3 && ls.every((t) => x.measureText(t).width <= W - m * 2)) break; }
  y -= 24; x.fillStyle = '#fff'; for (const t of ls.reverse()) { x.fillText(t, m, y); y -= tam * 0.98; }
  x.font = letra(700, 40); x.fillStyle = '#C4B5FD'; x.fillText(l.instagram ? `@${l.instagram}` : l.nombre, m, y - 6);
  x.fillStyle = '#B9B1CD'; x.font = letra(500, 28); x.fillText(`Solo mayores de ${Math.max(18, formato().edad)} años`, m, H - (f === 'historia' ? 270 : 46));
}

/** Un evento privado o con dirección por revelar muestra solo el barrio. */
const donde = (n: Fila, l: Fila) => (n.acceso !== 'abierto' || n.lugar_desde ? n.lugar_zona : n.lugar || l.direccion);

/** La imagen, el texto y el enlace listos para subir. */
export default function InstagramCrear({ local }: Ctx) {
  const l = useDatos(() => ok(sb.from('locales').select('nombre, direccion, instagram').eq('id', local).single()), [local]);
  const noches = useDatos(async () => (await ok(sb.from('noches').select('*').eq('local_id', local).order('abre'))).filter((n: Fila) => !n.cerrada_en && n.publicada && n.acceso !== 'invitacion' && +new Date(n.cierra) > Date.now()).map((n: Fila) => (n.nombre_publico ? { ...n, nombre: n.nombre_publico, descripcion: '', imagen: null } : n)), [local]);
  const codigos = useDatos(() => rpc<Fila[]>('codigos_local', { p_local: local }), [local], 20000);
  const [cual, setCual] = useState(''), [f, setF] = useState<Formato>('historia'), [precio, setPrecio] = useState(true), [texto, setTexto] = useState(''); const lienzo = useRef<HTMLCanvasElement>(null); const a = useAccion(), b = useAccion();
  const n: Fila | undefined = noches.datos?.find((x: Fila) => x.id === cual) ?? noches.datos?.[0], c = codigos.datos?.find((x) => x.noche_id === n?.id && x.tipo === 'enlace' && x.nombre === 'Instagram' && x.vale);
  const clave = JSON.stringify(n), claveLocal = JSON.stringify(l.datos);
  useEffect(() => {
    if (!n || !l.datos) return; // la dirección solo sirve en la biografía o en el sticker: en el texto de una publicación no se puede tocar
    setTexto([`${n.nombre}`, n.descripcion, `${fecha(n.abre)}, de ${hora(n.abre)} a ${hora(n.cierra)}.${donde(n, l.datos) ? ` ${donde(n, l.datos)}.` : ''}`, `${n.precio_entrada ? `Entrada ${clp(n.precio_entrada)}` : 'Entrada liberada'}. ${n.acceso === 'solicitud' ? 'Pide tu acceso' : 'Consíguela'} en el enlace del perfil.`, `Solo mayores de ${Math.max(18, formato().edad)} años, con ${palabra('documento')}.`].filter(Boolean).join('\n\n'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, claveLocal]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (n && l.datos && lienzo.current) dibujar(lienzo.current, n, { ...l.datos, direccion: donde(n, l.datos) }, f, precio).catch(() => {}); }, [clave, claveLocal, f, precio]);
  if (!APP) return <Error_ t="Falta configurar la dirección de la app web (NEXT_PUBLIC_APP_URL) en el servidor del portal." />;
  const copiar = (t: string, r: string) => a.correr(async () => { await navigator.clipboard.writeText(t); return r; });

  return <><Error_ t={noches.error || l.error} />{noches.datos?.length === 0 && <Vacio>Primero publica un evento en la sección Eventos. Aquí se arma su historia y su publicación.</Vacio>}
    {n && <><div className="fila"><label className="crece">Evento<select value={n.id} onChange={(e) => setCual(e.target.value)}>{noches.datos?.map((x: Fila) => <option key={x.id} value={x.id}>{x.nombre}, {fecha(x.abre)}</option>)}</select></label></div>
      <div className="insta"><div className="pila"><div className="opciones" role="group" aria-label="Formato">{(Object.keys(FORMATOS) as Formato[]).map((k) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{FORMATOS[k][0]}</button>)}</div>
          <canvas ref={lienzo} className="previa" role="img" aria-label={`Vista previa de la ${FORMATOS[f][0].toLowerCase()} de ${n.nombre}`} /><label className="lin"><input type="checkbox" checked={precio} onChange={(e) => setPrecio(e.target.checked)} />Mostrar el precio</label></div>
        <div className="pila"><div className="caja pila"><h3>Súbela en tres pasos</h3>
            <ol><li>Descarga la imagen{f === 'publicacion' && ' y copia el texto'}.</li><li>Copia el enlace.</li><li>{f === 'historia' ? 'En Instagram crea la historia y pega el enlace con el sticker “Enlace”.' : 'En Instagram crea la publicación, pega el texto y pon el enlace en la biografía del perfil.'}</li></ol>
            <div className="fila"><button className="b p" onClick={() => a.correr(async () => { const x = await new Promise<Blob | null>((si) => lienzo.current!.toBlob(si, 'image/jpeg', 0.93)); if (!x) throw new Error('No se pudo crear la imagen.'); await bajar(x, `${f}-${n.nombre.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.jpg`); })}>Descargar imagen</button>
              {c ? <button className="b" onClick={() => copiar(enlaceDe(c.codigo), 'Enlace copiado. Pégalo en Instagram.')}>Copiar enlace</button> : <button className="b" disabled={a.ocupado || !codigos.datos} onClick={() => a.correr(async () => { await ok(sb.from('codigos').insert({ local_id: local, noche_id: n.id, codigo: azar(), nombre: 'Instagram', tipo: 'enlace', cupo: 5000 }).select()); await codigos.recargar(); return 'Enlace creado. Ahora cópialo.'; })}>Crear enlace de este evento</button>}
              {l.datos?.instagram && <a className="b" target="_blank" rel="noreferrer" href={`https://www.instagram.com/${l.datos.instagram}/`}>Abrir mi Instagram</a>}</div>{a.aviso}
            {l.datos && !l.datos.instagram && <p className="suave">Agrega tu usuario en Datos del local para que aparezca en la imagen y en la app.</p>}</div>
          {c && <div className="caja pila"><h3>Lo que trajo Instagram</h3><div className="cuentas"><div><b>{c.usos}</b><span>abrieron el enlace con su cuenta</span></div><div><b>{c.entradas}</b><span>sacaron entrada</span></div><div><b>{c.entraron}</b><span>entraron</span></div><div><b>{clp(c.venta)}</b><span>en entradas</span></div></div></div>}
          <div className="caja pila"><label>Texto de la publicación<textarea rows={9} value={texto} onChange={(e) => setTexto(e.target.value)} /></label><div><button className="b" onClick={() => b.correr(async () => { await navigator.clipboard.writeText(texto); return 'Texto copiado.'; })}>Copiar texto</button></div>{b.aviso}</div></div></div></>}</>;
}
