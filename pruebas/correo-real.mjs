// Un correo completo, tal como lo entrega el servicio de correo: entra al buzón, se lee la factura y queda registrada una sola vez.
// Requiere la base local sembrada y el portal con CORREO_SECRETO=ensayo. Uso: npm run correo (PORTAL=http://localhost:3000 por defecto)
import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
const P = process.env.PORTAL ?? 'http://localhost:3000', K = process.env, sb = createClient(K.SUPABASE_URL, K.SUPABASE_PUBLISHABLE_KEY), paso = (t) => console.log('✓', t);
const bien = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
bien(await sb.auth.signInWithPassword({ email: 'admin@clubdemo.test', password: 'desvelo-demo-2026' }));
const local = bien(await sb.from('locales').select('id').limit(1).single()).id, { clave } = bien(await sb.rpc('mi_buzon', { p_local: local })), folio = `${Date.now()}`.slice(-7);
const xml = `<?xml version="1.0" encoding="ISO-8859-1"?><DTE version="1.0"><Documento ID="F1"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>${folio}</Folio><FchEmis>2026-12-20</FchEmis><FchVenc>2027-01-19</FchVenc></IdDoc><Emisor><RUTEmisor>76111222-3</RUTEmisor><RznSoc>Bebidas Ñandú</RznSoc></Emisor><Receptor><RUTRecep>77333444-5</RUTRecep><RznSocRecep>Club Demo</RznSocRecep></Receptor><Totales><MntTotal>119000</MntTotal></Totales></Encabezado><Detalle><NmbItem>Pisco</NmbItem></Detalle></Documento></DTE>`;
const pdf = Buffer.from(`%PDF-1.4\n% ensayo ${folio}\n%%EOF`), png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const pieza = (cab, datos) => `--LIMITE\r\n${cab.join('\r\n')}\r\nContent-Transfer-Encoding: base64\r\n\r\n${datos.toString('base64').replace(/.{76}/g, '$&\r\n')}\r\n`;
const mime = (dmarc) => [`Authentication-Results: mx.cloudflare.net; dmarc=${dmarc} header.from=bebidas.test`, 'From: =?UTF-8?Q?Bebidas_=C3=91and=C3=BA?= <Cobros@Bebidas.test>', `To: boletas+${clave}@correo.test`, `Subject: =?UTF-8?B?${Buffer.from(`Factura ${folio} de tu última compra`).toString('base64')}?=`, 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary=LIMITE', '',
  '--LIMITE', 'Content-Type: text/html; charset=utf-8', '', '<style>p{color:red}</style><p>Adjunto la factura.</p>', ''].join('\r\n')
  + pieza([`Content-Type: text/xml; name="F${folio}.xml"`, `Content-Disposition: attachment; filename="F${folio}.xml"`], Buffer.from(xml, 'latin1'))
  + pieza([`Content-Type: application/pdf; name="F${folio}.pdf"`, `Content-Disposition: attachment; filename="F${folio}.pdf"`], pdf)
  + pieza(['Content-Type: image/png', 'Content-ID: <logo>', 'Content-Disposition: inline; filename="logo.png"'], png) + '--LIMITE--\r\n';
const enviar = (secreto = 'ensayo', para = `boletas+${clave}@correo.test`, cuerpo = mime('pass')) => fetch(`${P}/api/correo`, { method: 'POST', headers: { authorization: `Bearer ${secreto}`, 'x-para': para, 'content-type': 'message/rfc822' }, body: cuerpo });
const guardados = async () => bien(await sb.from('recibidos').select('*').eq('local_id', local).eq('folio', folio));

assert.equal((await enviar('otra')).status, 401); assert.equal((await enviar('ensayo', 'boletas+000000000000@correo.test')).status, 404); assert.equal((await enviar('ensayo', 'boletas@correo.test')).status, 404); paso('sin la llave o sin un buzón que exista no entra nada');
const r = await enviar(); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { recibidos: 1 });
const [d, ...mas] = await guardados(); assert.equal(mas.length, 0); assert.deepEqual([d.tipo, d.emisor, d.monto, d.fecha, d.vence, d.de, d.lectura, d.origen], ['factura', 'Bebidas Ñandú', 119000, '2026-12-20', '2027-01-19', 'cobros@bebidas.test', 'xml', 'correo']); assert.match(d.archivo, /\.pdf$/); paso(`factura, PDF y logo en un correo: queda un solo documento (${d.estado})`);
const { data: baja } = await sb.storage.from('papeles').download(d.archivo); assert.deepEqual(Buffer.from(await baja.arrayBuffer()), pdf); paso('el PDF guardado es el mismo que llegó, y administración lo puede abrir');
const otra = createClient(K.SUPABASE_URL, K.SUPABASE_PUBLISHABLE_KEY); bien(await otra.auth.signInWithPassword({ email: 'barra@clubdemo.test', password: 'desvelo-demo-2026' })); assert.ok((await otra.storage.from('papeles').download(d.archivo)).error); assert.equal((await otra.from('recibidos').select('id')).data?.length ?? 0, 0); paso('la barra no lo ve');
assert.equal((await enviar()).status, 200); assert.equal((await guardados()).length, 1); paso('si el correo llega dos veces no se duplica');
const vacio = await enviar('ensayo', undefined, 'From: a@b.test\r\nSubject: Hola\r\n\r\nSin archivos'); assert.equal(vacio.status, 200); assert.equal((await vacio.json()).recibidos <= 1, true); paso('un correo sin archivos no rompe nada');
