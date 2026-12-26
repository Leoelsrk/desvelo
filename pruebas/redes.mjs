// Lo que llega de Instagram se entiende y se ordena sin red ni base: node --test pruebas/redes.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clasificar, leerAviso, plantilla, quedan } from '../apps/portal/lib/redes.ts';

test('cada mensaje queda en lo que hay que hacer con él', () => {
  const casos = { 'Un tipo me tocó en la pista y nadie hizo nada': 'grave', 'creo que le echaron algo al trago a mi amiga': 'grave', 'Hay menores de edad adentro': 'grave', 'Me acosaron en el baño': 'grave', 'Hola! somos 9 para un cumple, tienen mesa?': 'compra', 'quedan entradas para el viernes?': 'compra', 'hasta que hora es la lista?': 'duda', 'Cuánto vale la entrada': 'duda', 'Una hora de fila para entrar, pésimo': 'reclamo', 'Me robaron el celular': 'reclamo', 'La mejor noche 🔥': 'celebra', 'Temazo el del final': 'celebra', 'Gracias por la hora de fila, pésimo': 'dudoso', 'ok': 'dudoso', 'Qué toca el DJ el viernes?': 'duda', 'Está armando la mesa mi prima': 'compra' };
  for (const [t, c] of Object.entries(casos)) assert.equal(clasificar(t).clase, c, t);
  assert.deepEqual([clasificar('Una hora de fila, pésimo').tema, clasificar('los guardias son prepotentes').tema, clasificar('a que hora abren?').tema, clasificar('buenísima la música').favor], ['fila', 'trato', 'horario', 1]);
});
test('la respuesta de partida solo usa datos cargados', () => {
  const d = { edad: 18, evento: 'Viernes', dia: 'vie, 1 ene', abre: '23:00', cierra: '05:00', precio: '$8.000', enlace: 'https://x.test/c/A', direccion: 'Calle 1' };
  assert.match(plantilla('duda', 'precios', d), /\$8\.000.*https/); assert.match(plantilla('duda', 'horario', d), /23:00.*05:00/); assert.equal(plantilla('grave', 'trato', d), ''); assert.equal(plantilla('dudoso', 'fila', d), ''); assert.equal(plantilla('duda', 'precios', { edad: 18 }), ''); assert.equal(plantilla('duda', 'lugar', { edad: 18 }), '');
  assert.ok(quedan(new Date(Date.now() - 36e5).toISOString()) > 22.9);
});
test('avisos de Instagram en sus dos formas, y lo desconocido se ignora', () => {
  const c = { id: 'c1', from: { id: 'u1', username: 'ana' }, text: 'hola', media: { id: 'p1' } }, com = (e) => leerAviso({ object: 'instagram', entry: [{ id: 'ig', time: 1798000000, ...e }] });
  for (const e of [{ field: 'comments', value: c }, { changes: [{ field: 'comments', value: c }] }]) { const [a] = com(e); assert.deepEqual([a.que, a.m.ref, a.m.de, a.m.publicacion, a.m.creado.slice(0, 4)], ['llega', 'c1', 'ana', 'p1', '2026']); }
  assert.equal(com({ field: 'comments', value: { ...c, from: { id: 'ig' } } }).length, 0, 'el comentario propio no espera respuesta');
  const m = (message, de = 'u1', a = 'ig') => com({ messaging: [{ sender: { id: de }, recipient: { id: a }, timestamp: 1798000000000, message }] })[0];
  assert.deepEqual([m({ mid: '1', text: 'hola' }).m.de_id, m({ mid: '2', text: 'sí', is_echo: true }, 'ig', 'u1').de, m({ mid: '1', is_deleted: true }).que, m({ mid: '3', attachments: [{}] }).m.texto.slice(0, 5)], ['u1', 'u1', 'borra', 'Envió']);
  for (const x of [null, {}, { object: 'page', entry: [] }, { object: 'instagram', entry: [{ id: 'ig', messaging: [{}], changes: [{ field: 'otro' }] }] }]) assert.deepEqual(leerAviso(x), []);
});
