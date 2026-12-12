/** Countries and payout currencies offered in the doctor's payout details form. */
export const COUNTRY_CODES =
  'AE AR AT AU BE BF BG BJ BR BW CA CH CI CL CM CN CO CY CZ DE DK DZ EE EG ES ET FI FR GA GB GH GR HK HR HU ID IE IL IN IT JM JP KE KR LT LU LV MA MT MW MX MY MZ NA NG NL NO NZ PE PH PK PL PT QA RO RS RW SA SE SG SI SK SL SN TH TN TR TT TZ UG UA US VN ZA ZM ZW'.split(
    ' '
  );
const EURO = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
const CURRENCY_FOR: Record<string, string> = {
  AE: 'AED', AR: 'ARS', AU: 'AUD', BF: 'XOF', BG: 'BGN', BJ: 'XOF', BR: 'BRL', BW: 'BWP', CA: 'CAD', CH: 'CHF', CI: 'XOF', CL: 'CLP', CM: 'XAF',
  CN: 'CNY', CO: 'COP', CZ: 'CZK', DK: 'DKK', DZ: 'DZD', EG: 'EGP', ET: 'ETB', GA: 'XAF', GB: 'GBP', GH: 'GHS', HK: 'HKD', HU: 'HUF', ID: 'IDR',
  IL: 'ILS', IN: 'INR', JM: 'JMD', JP: 'JPY', KE: 'KES', KR: 'KRW', MA: 'MAD', MW: 'MWK', MX: 'MXN', MY: 'MYR', MZ: 'MZN', NA: 'NAD', NG: 'NGN',
  NO: 'NOK', NZ: 'NZD', PE: 'PEN', PH: 'PHP', PK: 'PKR', PL: 'PLN', QA: 'QAR', RO: 'RON', RS: 'RSD', RW: 'RWF', SA: 'SAR', SE: 'SEK', SG: 'SGD',
  SL: 'SLE', SN: 'XOF', TH: 'THB', TN: 'TND', TR: 'TRY', TT: 'TTD', TZ: 'TZS', UA: 'UAH', UG: 'UGX', US: 'USD', VN: 'VND', ZA: 'ZAR', ZM: 'ZMW',
  ZW: 'USD',
};
export const currencyFor = (country: string) => (EURO.includes(country) ? 'EUR' : CURRENCY_FOR[country] ?? 'USD');
export const countryName = (() => {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(undefined, { type: 'region' });
  } catch {
    /* very old browser */
  }
  return (code: string) => names?.of(code) ?? code;
})();
export const currencies = (() => {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf('currency');
  } catch {
    return Array.from(new Set(Object.values(CURRENCY_FOR).concat('EUR')));
  }
})();
