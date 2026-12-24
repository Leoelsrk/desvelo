'use client';
import { useEffect, useRef, useState } from 'react';
import { Icono, Marca } from '@/componentes/iconos';
import { leer, useAccion } from '@/componentes/ui';
import { activar, disponible } from '@/lib/biometria';
import { reiniciarUso } from '@/lib/bloqueo';
import { mensaje, sb } from '@/lib/supabase';

/** Una persona del equipo crea su clave y activa su huella, desde el código que le muestra administración. */
export default function Inscripcion() {
  const llave = useRef(''), dentro = useRef(false); const [paso, setPaso] = useState<'clave' | 'huella' | 'listo' | 'mal' | ''>(''); const [bio, setBio] = useState(false); const a = useAccion();
  useEffect(() => { // la llave sale de la dirección enseguida, para que no quede en el historial
    if (llave.current) return; llave.current = location.hash.slice(1); history.replaceState(null, '', location.pathname); setPaso(llave.current ? 'clave' : 'mal'); disponible().then(setBio);
  }, []);
  const crear = (f: Record<string, string>) => a.correr(async () => {
    if (f.nueva !== f.otra) throw new Error('Las dos claves no son iguales.');
    if (!dentro.current) { // se canjea recién aquí: abrir el enlace, o que un chat lo previsualice, no lo gasta
      const { error } = await sb.auth.verifyOtp({ token_hash: llave.current, type: 'recovery' });
      if (error) { if (/expired|invalid|not found/i.test(`${error.code} ${error.message}`)) { setPaso('mal'); return; } throw new Error(mensaje(error)); }
      dentro.current = true; reiniciarUso();
    }
    const { error } = await sb.auth.updateUser({ password: f.nueva }); if (error) throw new Error(mensaje(error)); setPaso(bio ? 'huella' : 'listo');
  });
  if (!paso) return null;
  return <div className="puesto ingreso"><div className="caja pila"><Marca />
    {paso === 'mal' && <><h1>Este código ya no sirve</h1><p>Se usa una sola vez y vence en una hora. Pide a administración que te muestre uno nuevo.</p></>}
    {paso === 'clave' && <form className="pila" onSubmit={(e) => { e.preventDefault(); crear(leer(e.currentTarget)); }}><div><h1>Crea tu clave</h1><p className="suave">Es solo tuya. Usa 10 letras o números como mínimo.</p></div>
      <label>Clave<input name="nueva" type="password" required minLength={10} autoComplete="new-password" /></label><label>Repite la clave<input name="otra" type="password" required minLength={10} autoComplete="new-password" /></label><button className="b p grande" disabled={a.ocupado}>Guardar mi clave</button></form>}
    {paso === 'huella' && <><div><h1>Activa tu huella o rostro</h1><p className="suave">Así entras con un toque desde este teléfono. Tu huella no sale de aquí: el local no la recibe.</p></div>
      <button className="b p grande" disabled={a.ocupado} onClick={() => a.correr(async () => { await activar(); setPaso('listo'); })}><Icono n="huella" s={26} />Activar</button><button className="b" onClick={() => setPaso('listo')}>Ahora no</button></>}
    {paso === 'listo' && <><h1>Ya puedes entrar</h1><p>Verás solo lo que corresponde a tu trabajo.</p><button className="b p grande" onClick={() => location.replace('/')}>Entrar al portal</button></>}
    {a.aviso}</div></div>;
}
