import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useAccion } from '@/lib/datos';
import { useLocal } from '@/lib/local';
import { mensaje, sb } from '@/lib/sb';
import { Boton, c, Campo, Pantalla, Sombra, T } from '@/ui';
import { Afiche } from '@/ui/dibujos';

const normal = (t: string) => { const n = t.replace(/\D/g, ''); return '+' + (n.length === 9 ? '56' + n : n); };

export default function Ingresar() {
  const [tel, setTel] = useState(''); const [cod, setCod] = useState(''); const [enviado, setEnviado] = useState('');
  const alto = Math.min(290, Math.round(useWindowDimensions().height * 0.32)); const { ocupado, correr } = useAccion(); const local = useLocal();
  const enviar = () => correr(async () => {
    const phone = normal(tel); if (phone.length < 10) throw new Error('Escribe tu teléfono completo, por ejemplo 9 1234 5678.');
    const { error } = await sb.auth.signInWithOtp({ phone }); if (error) throw new Error(/rate|seconds/i.test(error.message) ? 'Espera unos segundos antes de pedir otro código.' : 'No pudimos enviar el código. Revisa el número.');
    setEnviado(phone);
  });
  const entrar = () => correr(async () => {
    const { error } = await sb.auth.verifyOtp({ phone: enviado, token: cod, type: 'sms' }); if (error) throw new Error(/expired|invalid/i.test(error.message) ? 'El código no es correcto o venció.' : mensaje(error));
  });
  return <Pantalla sinCabecera><View style={{ height: alto, marginHorizontal: -18, marginTop: -10, justifyContent: 'flex-end' }}><Afiche clave={local?.nombre ?? 'Desvelo'} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /><Sombra alto="80%" fuerza={1} /></View><View style={{ gap: 6 }}><T t="gigante">{enviado ? 'Revisa tus mensajes' : local?.nombre ?? 'Desvelo'}</T><T color={c.suave} style={{ fontSize: 17, lineHeight: 25 }}>Conoce a quien está en la misma fiesta, invita a bailar y pide en la barra sin fila. Solo para mayores de 18 años.</T></View>
    {!enviado ? <><Campo etiqueta="Tu teléfono" value={tel} onChangeText={setTel} keyboardType="phone-pad" autoComplete="tel" placeholder="9 1234 5678" onSubmitEditing={enviar} /><Boton tono="coral" disabled={ocupado} onPress={enviar}>Enviarme un código</Boton></>
      : <><Campo etiqueta={`Código enviado al ${enviado}`} value={cod} onChangeText={(t) => setCod(t.replace(/\D/g, ''))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} autoFocus onSubmitEditing={entrar} /><Boton tono="coral" disabled={ocupado || cod.length < 6} onPress={entrar}>Entrar</Boton><Boton tono="texto" onPress={() => { setEnviado(''); setCod(''); }}>Cambiar el número</Boton></>}
    <Boton tono="texto" onPress={() => router.push('/privacidad')}>Qué hacemos con tus datos</Boton>
  </Pantalla>;
}
