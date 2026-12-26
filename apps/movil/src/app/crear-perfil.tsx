import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAccion, useDesvelo } from '@/lib/datos';
import { mascara } from '@/lib/fecha';
import { rpc, sb } from '@/lib/sb';
import { Boton, c, Campo, Pantalla, T } from '@/ui';

/** Lo escrito se conserva al ir a leer la privacidad y volver. */
const escrito = { nombre: '', nac: '' };

export default function CrearPerfil() {
  const { recargar } = useDesvelo(); const { ocupado, correr } = useAccion();
  const [nombre, setNombre] = useState(escrito.nombre); const [nac, setNac] = useState(escrito.nac); useEffect(() => { escrito.nombre = nombre; escrito.nac = nac; }, [nombre, nac]);
  const crear = () => correr(async () => {
    const [d, m, a] = nac.split('-').map(Number); const f = new Date(Date.UTC(a, m - 1, d));
    if (nac.length !== 10 || f.getUTCDate() !== d || f.getUTCMonth() !== m - 1) throw new Error('Escribe tu fecha de nacimiento como día-mes-año.');
    await rpc('guardar_perfil', { p: { nombre, nacimiento: f.toISOString().slice(0, 10) } }); escrito.nombre = escrito.nac = ''; await recargar();
  });
  return <Pantalla sinCabecera><View style={{ gap: 6, paddingTop: 56 }}><T t="gigante">¿Cómo te llamas?</T><T color={c.suave} style={{ fontSize: 17, lineHeight: 25 }}>El resto lo completas tocando opciones, cuando quieras.</T></View>
    <Campo etiqueta="Nombre o apodo" value={nombre} onChangeText={setNombre} maxLength={30} autoComplete="given-name" />
    <Campo etiqueta="Fecha de nacimiento (día-mes-año)" value={nac} onChangeText={(t) => setNac(mascara(t))} keyboardType="number-pad" placeholder="15-03-1998" maxLength={10} />
    <T t="chico" color={c.suave}>Debe ser igual a la de tu documento de identidad: recepción la revisa en la puerta. Los demás solo ven tu edad. Al continuar aceptas cómo cuidamos tus datos.</T>
    <Boton tono="texto" onPress={() => router.push('/privacidad')}>Leer qué hacemos con tus datos</Boton>
    <Boton tono="coral" disabled={ocupado || nombre.trim().length < 2 || nac.length < 10} onPress={crear}>Continuar</Boton><Boton tono="texto" onPress={() => { escrito.nombre = escrito.nac = ''; sb.auth.signOut({ scope: 'local' }); }}>Salir</Boton></Pantalla>;
}
