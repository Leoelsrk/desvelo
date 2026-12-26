// Lectura de facturas electrónicas y revisión del remitente, sin red ni base: node --test pruebas/documentos.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comprobado, leerXml, pideOtraCuenta, textoXml, tipoArchivo } from '../apps/portal/lib/documentos.ts';

const dte = (tipo) => `<?xml version="1.0" encoding="ISO-8859-1"?><EnvioDTE xmlns="http://www.sii.cl/SiiDte"><SetDTE><Caratula><RutEmisor>1-9</RutEmisor></Caratula><DTE version="1.0"><Documento ID="T33"><Encabezado><IdDoc><TipoDTE>${tipo}</TipoDTE><Folio>20418</Folio><FchEmis>2026-12-20</FchEmis><FchVenc>2027-01-19</FchVenc></IdDoc><Emisor><RUTEmisor>76.111.222-3</RUTEmisor><RznSoc>Pe\u00f1a &amp; C\u00eda</RznSoc></Emisor><Receptor><RUTRecep>77333444-5</RUTRecep><RznSocRecep>Club</RznSocRecep></Receptor><Totales><MntNeto>100000</MntNeto><IVA>19000</IVA><MntTotal>119000</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Pisco</NmbItem></Detalle></Documento></DTE></SetDTE></EnvioDTE>`;
test('factura electrónica de Chile', () => {
  const t = textoXml(Uint8Array.from(dte(33), (c) => c.charCodeAt(0))), [f] = leerXml(t);
  assert.deepEqual([f.tipo, f.folio, f.fecha, f.vence, f.emisor, f.emisor_id, f.receptor_id, f.total, f.moneda, f.detalle], ['factura', '20418', '2026-12-20', '2027-01-19', 'Peña & Cía', '76.111.222-3', '77333444-5', 119000, 'CLP', 'Pisco']);
  assert.deepEqual([leerXml(dte(61))[0].tipo, leerXml(dte(52))[0].tipo], ['otro', 'otro']);
});
test('factura europea en UBL y en CII', () => {
  const u = `<Invoice xmlns="urn:x" xmlns:cbc="a" xmlns:cac="b"><cbc:CustomizationID>x</cbc:CustomizationID><cbc:ID>R-7</cbc:ID><cbc:IssueDate>2026-12-01</cbc:IssueDate><cbc:DueDate>2026-12-31</cbc:DueDate><cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode><cac:AccountingSupplierParty><cac:Party><cac:PartyName><cbc:Name>Getränke</cbc:Name></cac:PartyName><cac:PartyTaxScheme><cbc:CompanyID>DE123</cbc:CompanyID></cac:PartyTaxScheme></cac:Party></cac:AccountingSupplierParty><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="EUR">249.90</cbc:PayableAmount></cac:LegalMonetaryTotal></Invoice>`;
  const [f] = leerXml(u); assert.deepEqual([f.tipo, f.folio, f.vence, f.emisor, f.emisor_id, f.total, f.moneda], ['factura', 'R-7', '2026-12-31', 'Getränke', 'DE123', 249.9, 'EUR']); assert.equal(leerXml(u.replaceAll('Invoice', 'CreditNote'))[0].tipo, 'otro');
  const c = `<rsm:CrossIndustryInvoice xmlns:rsm="r" xmlns:ram="a" xmlns:udt="u"><rsm:ExchangedDocument><ram:ID>471</ram:ID><ram:TypeCode>380</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">20261115</udt:DateTimeString></ram:IssueDateTime></rsm:ExchangedDocument><ram:SellerTradeParty><ram:Name>Ton GmbH</ram:Name><ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">DE9</ram:ID></ram:SpecifiedTaxRegistration></ram:SellerTradeParty><ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode><ram:DuePayableAmount>529.87</ram:DuePayableAmount></rsm:CrossIndustryInvoice>`;
  const [g] = leerXml(c); assert.deepEqual([g.folio, g.fecha, g.emisor, g.emisor_id, g.total], ['471', '2026-11-15', 'Ton GmbH', 'DE9', 529.87]); assert.deepEqual(leerXml('<html><body>hola</body></html>'), []);
});
test('remitente, cuenta nueva y archivos', () => {
  const h = (...v) => v.map((value) => ({ key: 'authentication-results', value })); assert.equal(comprobado(h('mx.cloudflare.net; dkim=pass; dmarc=pass policy.dmarc=none'), 'mx.cloudflare.net'), true); assert.equal(comprobado(h('mx.cloudflare.net; dmarc=fail', 'mx.cloudflare.net; dmarc=pass'), 'mx.cloudflare.net'), false, 'la que agrega quien envía no cuenta'); assert.equal(comprobado(h('otro.test; dmarc=pass'), 'mx.cloudflare.net'), false); assert.equal(comprobado([], 'mx.cloudflare.net'), false);
  for (const t of ['Les informamos que cambiamos nuestra cuenta de banco', 'Nuevos datos bancarios para el pago', 'Our bank details have changed']) assert.equal(pideOtraCuenta(t), true, t); assert.equal(pideOtraCuenta('Adjuntamos la factura de diciembre. Gracias'), false);
  assert.deepEqual([tipoArchivo('a.PDF', 'application/octet-stream'), tipoArchivo('f.xml', 'text/xml'), tipoArchivo('foto.jpeg', ''), tipoArchivo('x.docx', 'application/msword')], ['application/pdf', 'application/xml', 'image/jpeg', null]);
});
