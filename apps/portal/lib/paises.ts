// Los países del mundo con su moneda. El nombre, el idioma y las zonas horarias los sabe el navegador; aquí no hay ninguna ley.
const POR_MONEDA: Record<string, string> = {
  EUR: 'AD AT AX BE BG CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM VA XK YT', USD: 'AS BQ EC FM GU MH MP PR PW SV TC TL US VG VI', AUD: 'AU CC CX KI NF NR TV', XCD: 'AG AI DM GD KN LC MS VC', XOF: 'BF BJ CI GW ML NE SN TG', XAF: 'CF CG CM GA GQ TD', XPF: 'NC PF WF', NZD: 'CK NU NZ PN TK', GBP: 'GB GG IM JE SH', NOK: 'NO SJ', DKK: 'DK FO GL', CHF: 'CH LI', ILS: 'IL PS', MAD: 'MA EH',
};
const SUELTAS = 'AE:AED AF:AFN AL:ALL AM:AMD AO:AOA AR:ARS AW:AWG AZ:AZN BA:BAM BB:BBD BD:BDT BH:BHD BI:BIF BM:BMD BN:BND BO:BOB BR:BRL BS:BSD BT:BTN BW:BWP BY:BYN BZ:BZD CA:CAD CD:CDF CL:CLP CN:CNY CO:COP CR:CRC CU:CUP CV:CVE CW:XCG CZ:CZK DJ:DJF DO:DOP DZ:DZD EG:EGP ER:ERN ET:ETB FJ:FJD GE:GEL GH:GHS GM:GMD GN:GNF GT:GTQ GY:GYD HK:HKD HN:HNL HT:HTG HU:HUF ID:IDR IN:INR IQ:IQD IR:IRR IS:ISK JM:JMD JO:JOD JP:JPY KE:KES KG:KGS KH:KHR KM:KMF KP:KPW KR:KRW KW:KWD KY:KYD KZ:KZT LA:LAK LB:LBP LK:LKR LR:LRD LS:LSL LY:LYD MD:MDL MG:MGA MK:MKD MM:MMK MN:MNT MO:MOP MR:MRU MU:MUR MV:MVR MW:MWK MX:MXN MY:MYR MZ:MZN NA:NAD NG:NGN NI:NIO NP:NPR OM:OMR PA:PAB PE:PEN PG:PGK PH:PHP PK:PKR PL:PLN PY:PYG QA:QAR RO:RON RS:RSD RU:RUB RW:RWF SA:SAR SB:SBD SC:SCR SD:SDG SE:SEK SG:SGD SL:SLE SO:SOS SR:SRD SS:SSP ST:STN SX:XCG SY:SYP SZ:SZL TH:THB TJ:TJS TM:TMT TN:TND TO:TOP TR:TRY TT:TTD TW:TWD TZ:TZS UA:UAH UG:UGX UY:UYU UZ:UZS VE:VES VN:VND VU:VUV WS:WST YE:YER ZA:ZAR ZM:ZMW ZW:USD';
export const MONEDA: Record<string, string> = { ...Object.fromEntries(Object.entries(POR_MONEDA).flatMap(([m, l]) => l.split(' ').map((c) => [c, m]))), ...Object.fromEntries(SUELTAS.split(' ').map((x) => x.split(':'))) };
let nombres: Intl.DisplayNames | undefined;
export const nombrePais = (c: string) => { try { return (nombres ??= new Intl.DisplayNames('es', { type: 'region' })).of(c) ?? c; } catch { return c; } };
let lista: [string, string][] | undefined;
/** [código, nombre], por orden alfabético. */
export const paises = () => (lista ??= Object.keys(MONEDA).map((c): [string, string] => [c, nombrePais(c)]).sort((a, b) => a[1].localeCompare(b[1], 'es')));
/** En estas monedas ya no se usan centavos al vender, aunque existan en el papel. */
const SIN_CENTAVOS = ['ARS', 'COP', 'CRC', 'HUF', 'IDR', 'TWD', 'LBP', 'IRR', 'LAK', 'MMK', 'KHR', 'MNT', 'UZS', 'SOS', 'TZS', 'NGN'];
export const decimales = (moneda: string) => { if (SIN_CENTAVOS.includes(moneda)) return 0; try { return new Intl.NumberFormat('es', { style: 'currency', currency: moneda }).resolvedOptions().maximumFractionDigits ?? 2; } catch { return 2; } };
/** Lo que se propone al elegir un país. Todo se puede corregir antes de guardar. */
export function datosPais(c: string) {
  const l = new Intl.Locale(`und-${c}`).maximize() as Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] }, zonas = l.getTimeZones?.() ?? l.timeZones ?? [], moneda = MONEDA[c] ?? 'USD';
  return { moneda, decimales: decimales(moneda), idioma: `${l.language}-${c}`, zonas };
}
export const todasLasZonas = (): string[] => (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? [];
