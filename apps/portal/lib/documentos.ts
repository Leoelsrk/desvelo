// Lectura de facturas electrónicas sin inteligencia artificial: DTE del SII de Chile, y UBL y CII, los formatos europeos. Sin dependencias, para poder probarla sola.
export type Leido = { tipo: 'boleta' | 'factura' | 'otro'; folio: string; fecha: string | null; vence: string | null; emisor: string; emisor_id: string; receptor: string; receptor_id: string; total: number; retencion: number; moneda: string; detalle: string };

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const limpio = (t: string) => t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(\w+));/gi, (todo, d, h, n) => { if (n) return ENTIDADES[n] ?? todo; const c = parseInt(d ?? h, d ? 10 : 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }).replace(/\s+/g, ' ').trim();
/** El contenido de la primera etiqueta con ese nombre, tenga el prefijo que tenga. */
const dentro = (x: string, etiqueta: string) => { const a = new RegExp(`<(?:[\\w.-]+:)?${etiqueta}(?:\\s[^>]*)?>`).exec(x); if (!a || a[0].endsWith('/>')) return ''; const desde = a.index + a[0].length, f = new RegExp(`</(?:[\\w.-]+:)?${etiqueta}\\s*>`).exec(x.slice(desde)); return f ? x.slice(desde, desde + f.index) : ''; };
const valor = (x: string, ...camino: string[]) => { const v = camino.reduce(dentro, x); return /<\w/.test(v) ? '' : limpio(v); };
const dia = (t: string) => { const m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(t); return m && !isNaN(Date.parse(`${m[1]}-${m[2]}-${m[3]}`)) ? `${m[1]}-${m[2]}-${m[3]}` : null; };
const cifra = (t: string) => { const n = Number(t); return Number.isFinite(n) && n > 0 ? n : 0; };

const SII: Record<string, [Leido['tipo'], string]> = { 33: ['factura', ''], 34: ['factura', 'Factura exenta'], 39: ['factura', 'Boleta de venta'], 41: ['factura', 'Boleta de venta exenta'], 56: ['factura', 'Nota de débito'], 52: ['otro', 'Guía de despacho'], 61: ['otro', 'Nota de crédito'] };
function sii(x: string): Leido {
  const [tipo, que] = SII[valor(x, 'IdDoc', 'TipoDTE')] ?? ['otro', 'Documento electrónico'], em = dentro(x, 'Emisor'), re = dentro(x, 'Receptor');
  return { tipo, folio: valor(x, 'IdDoc', 'Folio'), fecha: dia(valor(x, 'IdDoc', 'FchEmis')), vence: dia(valor(x, 'IdDoc', 'FchVenc')), emisor: valor(em, 'RznSoc') || valor(em, 'RznSocEmisor'), emisor_id: valor(em, 'RUTEmisor'), receptor: valor(re, 'RznSocRecep'), receptor_id: valor(re, 'RUTRecep'), total: cifra(valor(x, 'Totales', 'MntTotal')), retencion: 0, moneda: 'CLP', detalle: [que, valor(x, 'Detalle', 'NmbItem')].filter(Boolean).join('. ').slice(0, 300) };
}
function ubl(x: string, nota: boolean): Leido {
  const em = dentro(x, 'AccountingSupplierParty'), re = dentro(x, 'AccountingCustomerParty'), nombre = (p: string) => valor(p, 'PartyLegalEntity', 'RegistrationName') || valor(p, 'PartyName', 'Name'), id = (p: string) => valor(p, 'PartyTaxScheme', 'CompanyID') || valor(p, 'PartyLegalEntity', 'CompanyID');
  return { tipo: nota ? 'otro' : 'factura', folio: valor(x, 'ID'), fecha: dia(valor(x, 'IssueDate')), vence: dia(valor(x, 'DueDate') || valor(x, 'PaymentDueDate')), emisor: nombre(em), emisor_id: id(em), receptor: nombre(re), receptor_id: id(re), total: cifra(valor(x, 'LegalMonetaryTotal', 'PayableAmount')), retencion: 0, moneda: valor(x, 'DocumentCurrencyCode'), detalle: [nota && 'Nota de crédito', valor(x, 'InvoiceLine', 'Item', 'Name')].filter(Boolean).join('. ').slice(0, 300) };
}
function cii(x: string): Leido {
  const doc = dentro(x, 'ExchangedDocument'), em = dentro(x, 'SellerTradeParty'), re = dentro(x, 'BuyerTradeParty'), nota = valor(doc, 'TypeCode') === '381';
  return { tipo: nota ? 'otro' : 'factura', folio: valor(doc, 'ID'), fecha: dia(valor(doc, 'IssueDateTime', 'DateTimeString')), vence: dia(valor(x, 'DueDateDateTime', 'DateTimeString')), emisor: valor(em, 'Name'), emisor_id: valor(em, 'SpecifiedTaxRegistration', 'ID'), receptor: valor(re, 'Name'), receptor_id: valor(re, 'SpecifiedTaxRegistration', 'ID'), total: cifra(valor(x, 'DuePayableAmount') || valor(x, 'GrandTotalAmount')), retencion: 0, moneda: valor(x, 'InvoiceCurrencyCode'), detalle: [nota && 'Nota de crédito', valor(x, 'SpecifiedTradeProduct', 'Name')].filter(Boolean).join('. ').slice(0, 300) };
}
/** Los documentos que trae un XML. Vacío si no es un formato conocido. */
export function leerXml(t: string): Leido[] {
  const x = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<!DOCTYPE[^>]*>/gi, ''), raiz = /<(?:[\w.-]+:)?([A-Za-z]\w*)[\s>]/.exec(x.replace(/<\?[\s\S]*?\?>/g, ''))?.[1];
  if (raiz === 'EnvioDTE' || raiz === 'EnvioBOLETA' || raiz === 'DTE') return [...x.matchAll(/<(?:[\w.-]+:)?Documento[\s>][\s\S]*?<\/(?:[\w.-]+:)?Documento\s*>/g)].slice(0, 20).map((m) => sii(m[0]));
  return raiz === 'Invoice' || raiz === 'CreditNote' ? [ubl(x, raiz === 'CreditNote')] : raiz === 'CrossIndustryInvoice' ? [cii(x)] : [];
}
/** Los XML chilenos suelen venir en ISO-8859-1: se respeta lo que declara el archivo. */
export function textoXml(b: Uint8Array) { const c = /encoding\s*=\s*["']([\w-]+)["']/i.exec(new TextDecoder('latin1').decode(b.slice(0, 200)))?.[1] ?? 'utf-8'; try { return new TextDecoder(c).decode(b); } catch { return new TextDecoder().decode(b); } }

/** Un correo que avisa de una cuenta nueva para pagar es la estafa más común con facturas. */
export const pideOtraCuenta = (t: string) => /(cambi|nuev|actualiz|modific|new|chang|updat|neue|geändert)[^.!?]{0,80}(cuenta|banco|bancari|iban|bank|konto)|(cuenta|datos bancarios|bank (account|details)|bankverbindung)[^.!?]{0,60}(cambi|nuev|actualiz|modific|chang|updat|geändert)/i.test(t);
export const soloId = (t: string) => t.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** El servidor de correo ya comprobó el remitente y lo deja escrito en la primera cabecera. Una igual puesta por quien envía queda más abajo y no cuenta. */
export const comprobado = (cabeceras: { key: string; value: string }[], servidor: string) => { const v = cabeceras.find((h) => h.key.toLowerCase() === 'authentication-results')?.value ?? ''; return v.trim().toLowerCase().split(/[;\s]/)[0] === servidor.toLowerCase() && /\bdmarc=pass\b/i.test(v); };
/** Qué archivos de un correo vale la pena leer. Los logos y firmas que van dentro del texto no. */
export const tipoArchivo = (nombre: string, tipo: string) => { const e = nombre.toLowerCase().split('.').pop() ?? ''; return e === 'xml' || /\/xml$/.test(tipo) ? 'application/xml' : e === 'pdf' || tipo === 'application/pdf' ? 'application/pdf' : /^jpe?g$/.test(e) || tipo === 'image/jpeg' ? 'image/jpeg' : e === 'png' || tipo === 'image/png' ? 'image/png' : e === 'webp' || tipo === 'image/webp' ? 'image/webp' : null; };
