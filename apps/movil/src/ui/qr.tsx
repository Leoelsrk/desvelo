import { useEffect, useState } from 'react';
import { View } from 'react-native';
import QR from 'react-native-qrcode-svg';
import { rpc } from '@/lib/sb';
import { c, T } from '@/ui';

/** Código de la entrada: sirve en la puerta y en el espejo mágico. Se renueva solo. */
export function QrEntrada({ id, claro }: { id: string; claro?: boolean }) {
  const [qr, setQr] = useState(''); const [seg, setSeg] = useState(0); const [error, setError] = useState(false);
  useEffect(() => {
    let vivo = true, t: ReturnType<typeof setTimeout>;
    const pedir = async () => {
      let espera = 3;
      try { const r = await rpc<{ qr: string; segundos: number }>('qr_entrada', { p_entrada: id }); if (!vivo) return; setQr(r.qr); setSeg(r.segundos); setError(false); espera = r.segundos; }
      catch { if (vivo) setError(true); }
      if (vivo) t = setTimeout(pedir, espera * 1000 + 200);
    };
    pedir(); const i = setInterval(() => setSeg((s) => Math.max(0, s - 1)), 1000);
    return () => { vivo = false; clearTimeout(t); clearInterval(i); };
  }, [id]);
  return <View style={{ alignItems: 'center', gap: 12 }}>
    {qr ? <View testID="qr" accessible accessibilityLabel="Código QR de tu entrada" style={{ padding: 8, backgroundColor: '#fff' }}><QR value={qr} size={208} backgroundColor="#fff" color={c.negro} ecl="M" /></View> : <View style={{ height: 224 }} />}
    <T t="chico" color={claro ? c.claro : '#4A3F66'} style={{ textAlign: 'center' }}>{error ? 'Sin conexión. El código se actualiza apenas vuelva la señal.' : `Se renueva en ${seg} s. Una captura no sirve.`}</T></View>;
}
