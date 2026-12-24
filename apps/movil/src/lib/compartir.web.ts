import { bajar } from '@/lib/bajar';
import { sb } from '@/lib/sb';
import type { Lista, Marca } from './compartir';

const TITULO = 'BricolageGrotesque_800ExtraBold, sans-serif', TEXTO = 'Inter_700Bold, sans-serif';

/** Historia vertical con la foto, el evento y el local. Los textos quedan dentro de lo que Instagram no tapa con sus botones. */
async function historia(foto: Blob, m: Marca) {
  const W = 1080, H = 1920, c = document.createElement('canvas'), x = c.getContext('2d')!, i = await createImageBitmap(foto); c.width = W; c.height = H;
  await Promise.all([document.fonts.load(`100px ${TITULO}`), document.fonts.load(`40px ${TEXTO}`)]).catch(() => {});
  const e = Math.max(W / i.width, H / i.height); x.drawImage(i, (W - i.width * e) / 2, (H - i.height * e) / 2, i.width * e, i.height * e);
  const s = x.createLinearGradient(0, H * 0.5, 0, H); s.addColorStop(0, 'rgba(12,9,20,0)'); s.addColorStop(0.55, 'rgba(12,9,20,.78)'); s.addColorStop(1, 'rgba(12,9,20,.95)'); x.fillStyle = s; x.fillRect(0, 0, W, H);
  x.save(); x.translate(84, 1382); x.scale(3.4, 3.4); x.strokeStyle = '#C4B5FD'; x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; for (const d of ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', 'M17 2.5v4M15 4.5h4']) x.stroke(new Path2D(d)); x.restore();
  x.fillStyle = '#DDD6FE'; x.font = `46px ${TITULO}`; x.fillText('Desvelo', 182, 1438);
  let tam = 104, ls: string[] = [];
  for (; tam > 52; tam -= 6) { x.font = `${tam}px ${TITULO}`; ls = []; let l = ''; for (const p of m.noche.split(/\s+/)) { if (l && x.measureText(`${l} ${p}`).width > W - 168) { ls.push(l); l = p; } else l = l ? `${l} ${p}` : p; } ls.push(l); if (ls.length <= 2 && ls.every((t) => x.measureText(t).width <= W - 168)) break; }
  let y = 1500 + tam * 0.75; x.fillStyle = '#fff'; for (const t of ls) { x.fillText(t, 84, y); y += tam * 0.98; }
  x.fillStyle = '#FF9C96'; x.font = `42px ${TEXTO}`; x.fillText(m.instagram ? `@${m.instagram}` : m.local, 84, y - tam * 0.98 + 74);
  return new Promise<Blob>((si, no) => c.toBlob((b) => (b ? si(b) : no(new Error('No se pudo crear la imagen.'))), 'image/jpeg', 0.92));
}

export async function preparar(ruta: string, marca: Marca | null): Promise<Lista> {
  const { data: original } = await sb.storage.from('fotos').download(ruta); if (!original) throw new Error('No se pudo abrir tu foto. Intenta otra vez.');
  const b = marca ? await historia(original, marca) : original, nombre = marca ? 'mi-historia-desvelo.jpg' : 'mi-foto-desvelo.jpg', f = new File([b], nombre, { type: 'image/jpeg' });
  return { uri: URL.createObjectURL(b), enviar: async () => {
    // En el teléfono se abre el menú del sistema, donde están Instagram, WhatsApp y los demás. En un computador, o si no se puede, se guarda.
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) try { await navigator.share({ files: [f] }); return null; } catch (e) { if ((e as Error).name === 'AbortError') return null; }
    await bajar(b, nombre); return marca ? 'Imagen guardada. Súbela a tu historia de Instagram.' : 'Foto guardada. Ya puedes compartirla.';
  } };
}
