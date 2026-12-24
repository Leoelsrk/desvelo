// La demo no puede leer huellas: muestra el aviso que mostraría el equipo y entra. El sistema real usa el lector de verdad.
import { root } from '../base';
import { huellas, sesiones } from '../cliente';
const lector = (t: string) => new Promise<void>((si) => {
  const d = document.createElement('div'); d.className = 'lector'; d.setAttribute('role', 'status');
  d.innerHTML = '<div><svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="#7CE0B5" stroke-width="1.6" stroke-linecap="round"><path d="M12 11v3c0 2.4-.6 4.6-1.7 6.5M8.2 18.5c.6-1.4.8-2.9.8-4.5v-3a3 3 0 0 1 6 0v2.5c0 2.4-.4 4.7-1.2 6.8M5.6 16c.3-.7.4-1.4.4-2.2V11a6 6 0 0 1 9.5-4.9M18 10.5v3c0 1.7-.2 3.4-.6 5M4 7.5A9.5 9.5 0 0 1 17 3.2M20 7a9.3 9.3 0 0 1 1.2 4"/></svg><b></b><p>Demostración: aquí tu equipo pediría tu huella o tu rostro.</p></div>';
  d.querySelector('b')!.textContent = t; document.body.append(d); setTimeout(() => { d.remove(); si(); }, 1500);
});
const yo = () => sesiones.portal.uid!;
export const disponible = async () => true;
export const entrar = async () => {
  const correo = (document.getElementById('local')?.shadowRoot?.querySelector('input[name=correo]') as HTMLInputElement | null)?.value.trim().toLowerCase(), [u] = await root('select id from auth.users where email = $1', [correo ?? '']);
  if (!u || !huellas.get(u.id)?.length) throw new Error('Esta persona todavía no activa su huella. Entra con la clave y actívala en Mi acceso.');
  await lector('Reconociendo'); huellas.get(u.id)![0].last_used_at = new Date().toISOString(); await root('update auth.users set last_sign_in_at = now() where id = $1', [u.id]); sesiones.portal.entrar(u.id);
};
export const activar = async () => { await lector('Registrando'); huellas.set(yo(), [...(huellas.get(yo()) ?? []), { id: crypto.randomUUID(), friendly_name: 'Este equipo', created_at: new Date().toISOString() }]); };
export const listar = async () => [...(huellas.get(yo()) ?? [])];
export const quitar = async (id: string) => { huellas.set(yo(), (huellas.get(yo()) ?? []).filter((x) => x.id !== id)); };
