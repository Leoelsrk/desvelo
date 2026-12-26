'use client';
import { formato, palabra } from 'comun';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Ctx, Error_, useAccion } from '@/componentes/ui';
import { bajar } from '@/lib/bajar';
import { ok, sb, useDatos } from '@/lib/supabase';

const APP = (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');

/** Afiche con el QR que abre la app en el navegador. El QR es público: no reemplaza la entrada ni la puerta. */
export default function Acceso({ local }: Ctx) {
  const { datos: l, error } = useDatos(() => ok(sb.from('locales').select('nombre, codigo').eq('id', local).single()), [local]);
  const [qr, setQr] = useState(''); const a = useAccion();
  const enlace = l && APP ? `${APP}/l/${l.codigo}` : '';
  useEffect(() => { if (enlace) QRCode.toDataURL(enlace, { width: 1200, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1B1429', light: '#FFFFFF' } }).then(setQr); }, [enlace]);
  if (!APP) return <Error_ t="Falta configurar la dirección de la app web (NEXT_PUBLIC_APP_URL) en el servidor del portal." />;
  return <><Error_ t={error} />{l && qr && <div className="acceso">
    <section className="afiche" aria-label="Vista previa del afiche"><p className="af-local">{l.nombre}</p><h2>Escanea y conoce la noche</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt={`Código QR que abre ${enlace}`} />
      <p className="af-que">Tu entrada, la barra sin fila y la gente de esta noche.</p><p className="af-pie">Se abre en tu navegador, sin descargar nada. Solo mayores de {Math.max(18, formato().edad)} años.<br />{enlace.replace(/^https?:\/\//, '')}</p></section>
    <div className="pila no-imprime"><div className="caja pila"><h3>Ponlo donde haga falta</h3><p className="suave">Fila, entrada, baños, mesas y barra. Es siempre el mismo código: sirve para todas las noches y muestra la que esté abierta.</p>
        <button className="b p" onClick={() => print()}>Imprimir afiche</button><button className="b" onClick={() => a.correr(async () => bajar(await (await fetch(qr)).blob(), `qr-${l.codigo}.png`))}>Descargar solo el QR</button>
        <button className="b" onClick={() => a.correr(async () => { await navigator.clipboard.writeText(enlace); return 'Enlace copiado.'; })}>Copiar enlace</button>{a.aviso}</div>
      <div className="caja pila"><h3>Qué no hace</h3><p className="suave">No deja entrar a nadie. Cada persona sigue necesitando su entrada, y recepción revisa la {palabra('documento')} antes de activar el modo noche.</p><p className="suave">Si alguien ya pagó por otro medio, agrega su teléfono en Cortesías y códigos para que no pague de nuevo.</p></div></div>
  </div>}</>;
}
