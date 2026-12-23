import { llamar, root } from './base';
/** A quién escanea la cámara de la demo: la siguiente persona de la fila, el pedido listo más antiguo o alguien frente al espejo. */
export async function siguiente(para: 'puerta' | 'barra' | 'espejo') {
  if (para === 'barra') { const [p] = await root(`select id, retira from pedidos where estado = 'listo' order by listo_en limit 1`); return p ? String(await llamar(p.retira, 'qr_retiro', { p_pedido: p.id })) : null; }
  const [e] = await root(para === 'puerta' ? `select e.id, e.user_id from entradas e join noches n on n.id = e.noche_id where e.estado = 'vigente' and now() between n.abre and n.cierra order by e.creado limit 1`
    : `select e.id, e.user_id from entradas e where e.estado = 'usada' and not exists (select 1 from fotos f where f.user_id = e.user_id and f.tipo = 'espejo') order by e.ingreso_en desc limit 1`);
  return e ? String((await llamar(e.user_id, 'qr_entrada', { p_entrada: e.id })).qr) : null;
}
