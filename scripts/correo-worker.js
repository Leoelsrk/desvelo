// Recibe el correo de los buzones y lo entrega al portal. Va en Cloudflare: Email Routing > Email Workers. Variables: PORTAL (https://local.tudominio.cl) y el secreto CORREO_SECRETO, el mismo del portal.
export default {
  async email(mensaje, env) {
    if (mensaje.rawSize > 4_400_000) return mensaje.setReject('El correo pesa demasiado. Envialo con un archivo de menos de 3 MB.');
    const r = await fetch(`${env.PORTAL}/api/correo`, { method: 'POST', headers: { authorization: `Bearer ${env.CORREO_SECRETO}`, 'x-para': mensaje.to, 'content-type': 'message/rfc822' }, body: await new Response(mensaje.raw).arrayBuffer() });
    if (r.status === 404) return mensaje.setReject('Este buzon no existe.');
    if (!r.ok) throw new Error(`Portal: ${r.status}`); // Cloudflare le avisa a quien envia y su correo lo intenta de nuevo
  },
};
