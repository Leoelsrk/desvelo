'use client';
import { useEffect, useState } from 'react';
import { Icono, Marca } from '@/componentes/iconos';
import { useAccion } from '@/componentes/ui';
import { disponible, entrar } from '@/lib/biometria';
import { reiniciarUso } from '@/lib/bloqueo';
import { mensaje, sb } from '@/lib/supabase';

const TITULOS = { recepcion: 'Puerta', barra: 'Barra', caja: 'Caja y ventanilla', seguridad: 'Seguridad' }, CORREO = 'desvelo.correo';

export default function Ingreso({ puesto, motivo, ejemplo }: { puesto?: 'recepcion' | 'barra' | 'caja' | 'seguridad'; motivo?: string; ejemplo?: { titulo: string; correo: string; clave: string } }) {
  const a = useAccion(); const [bio, setBio] = useState(false); const [correo, setCorreo] = useState(ejemplo?.correo ?? '');
  useEffect(() => { disponible().then(setBio); try { if (!ejemplo) setCorreo(localStorage.getItem(CORREO) ?? ''); } catch { /* sin almacenamiento */ } }, [ejemplo]);
  const listo = () => reiniciarUso();
  return <div className="puesto ingreso"><form className="caja pila" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); a.correr(async () => {
    listo(); const { error } = await sb.auth.signInWithPassword({ email: correo, password: String(f.get('clave')) });
    if (error) throw new Error(error.code === 'invalid_credentials' ? 'Correo o clave incorrectos.' : mensaje(error));
    try { localStorage.setItem(CORREO, correo); } catch { /* sin almacenamiento */ } }); }}>
    <Marca /><div><h1>{ejemplo?.titulo ?? (puesto ? TITULOS[puesto] : 'Ingreso del equipo')}</h1><p className="suave">Cada persona ve solo la pantalla de su puesto.</p></div>
    {motivo && <p className="aviso info">{motivo}</p>}
    {bio && <><button type="button" className="b p grande" disabled={a.ocupado} onClick={() => a.correr(async () => { listo(); await entrar(); })}><Icono n="huella" s={26} />Entrar con huella o rostro</button><p className="separa"><span>o con tu clave</span></p></>}
    <label>Correo<input name="correo" type="email" required autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label><label>Clave<input name="clave" type="password" required autoComplete="current-password" defaultValue={ejemplo?.clave} /></label>
    <button className={`b grande ${bio ? '' : 'p'}`} disabled={a.ocupado}>Ingresar</button>{a.aviso}</form></div>;
}
