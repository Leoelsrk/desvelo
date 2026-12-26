import { llamar, root } from './base';
let fila = 0;
/** A quién escanea la cámara de la demo: la siguiente persona de la fila, el pedido listo más antiguo o alguien frente al espejo. */
export async function siguiente(para: 'puerta' | 'barra' | 'espejo') {
  if (para === 'barra') { const [p] = await root(`select id, retira from pedidos where estado = 'listo' and retira is not null order by listo_en limit 1`); return p ? String(await llamar(p.retira, 'qr_retiro', { p_pedido: p.id })) : null; }
  // Una de cada tres personas trae una entrada de papel, comprada en la ventanilla o en otra ticketera.
  if (para === 'puerta' && fila++ % 3 === 1) { const [b] = await root(`select b.codigo, b.externo from boletos b join noches n on n.id = b.noche_id where b.usado_en is null and not b.anulado and b.entrada_id is null and now() between n.abre and n.cierra order by random() limit 1`); if (b) return b.externo ?? `https://app.desvelo.demo/c/${b.codigo}`; }
  const [e] = await root(para === 'puerta' ? `select e.id, e.user_id from entradas e join noches n on n.id = e.noche_id where e.estado = 'vigente' and now() between n.abre and n.cierra order by exists (select 1 from rechazos_puerta x where x.entrada_id = e.id and x.creado < now() - interval '40 seconds'), e.creado limit 1`
    : `select e.id, e.user_id from entradas e where e.estado = 'usada' and not exists (select 1 from fotos f where f.user_id = e.user_id and f.tipo = 'espejo') order by e.ingreso_en desc limit 1`);
  return e ? String((await llamar(e.user_id, 'qr_entrada', { p_entrada: e.id })).qr) : null;
}
