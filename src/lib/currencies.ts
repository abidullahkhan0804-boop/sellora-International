export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  /** Approximate reference conversion factor from 1 USD (used for display preview only). */
  rateFromUsd: number;
  decimals: number;
  /** Whether the symbol renders cleanly in standard ASCII / Helvetica PDF fonts. */
  pdfSafe?: boolean;
}

/**
 * Comprehensive global ISO 4217 currency catalog covering every country and territory worldwide.
 * Reference exchange rates are approximate preview rates relative to 1.00 USD.
 */
export const GLOBAL_CURRENCIES: CurrencyInfo[] = [
  // Widely traded global currencies first for quick browsing
  { code: 'USD', name: 'US Dollar', symbol: '$', rateFromUsd: 1, decimals: 2, pdfSafe: true },
  { code: 'EUR', name: 'Euro', symbol: '€', rateFromUsd: 0.92, decimals: 2, pdfSafe: true },
  { code: 'GBP', name: 'British Pound', symbol: '£', rateFromUsd: 0.79, decimals: 2, pdfSafe: true },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED ', rateFromUsd: 3.67, decimals: 2, pdfSafe: true },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', rateFromUsd: 1.39, decimals: 2, pdfSafe: true },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', rateFromUsd: 1.54, decimals: 2, pdfSafe: true },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', rateFromUsd: 154, decimals: 0, pdfSafe: true },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF ', rateFromUsd: 0.88, decimals: 2, pdfSafe: true },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', rateFromUsd: 7.24, decimals: 2, pdfSafe: true },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', rateFromUsd: 1.34, decimals: 2, pdfSafe: true },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR ', rateFromUsd: 3.75, decimals: 2, pdfSafe: true },
  { code: 'QAR', name: 'Qatari Riyal', symbol: 'QAR ', rateFromUsd: 3.64, decimals: 2, pdfSafe: true },
  { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'KWD ', rateFromUsd: 0.31, decimals: 3, pdfSafe: true },
  { code: 'BHD', name: 'Bahraini Dinar', symbol: 'BHD ', rateFromUsd: 0.376, decimals: 3, pdfSafe: true },
  { code: 'OMR', name: 'Omani Rial', symbol: 'OMR ', rateFromUsd: 0.385, decimals: 3, pdfSafe: true },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', rateFromUsd: 7.78, decimals: 2, pdfSafe: true },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', rateFromUsd: 1.69, decimals: 2, pdfSafe: true },

  // All remaining world currencies (A–Z by ISO 4217 code)
  { code: 'AFN', name: 'Afghan Afghani', symbol: '؋', rateFromUsd: 70, decimals: 0 },
  { code: 'ALL', name: 'Albanian Lek', symbol: 'L', rateFromUsd: 91, decimals: 0, pdfSafe: true },
  { code: 'AMD', name: 'Armenian Dram', symbol: '֏', rateFromUsd: 390, decimals: 0 },
  { code: 'ANG', name: 'Netherlands Antillean Guilder', symbol: 'ƒ', rateFromUsd: 1.79, decimals: 2 },
  { code: 'AOA', name: 'Angolan Kwanza', symbol: 'Kz', rateFromUsd: 915, decimals: 0, pdfSafe: true },
  { code: 'ARS', name: 'Argentine Peso', symbol: 'ARS ', rateFromUsd: 1010, decimals: 0, pdfSafe: true },
  { code: 'AWG', name: 'Aruban Florin', symbol: 'ƒ', rateFromUsd: 1.79, decimals: 2 },
  { code: 'AZN', name: 'Azerbaijani Manat', symbol: '₼', rateFromUsd: 1.7, decimals: 2 },
  { code: 'BAM', name: 'Bosnia-Herzegovina Mark', symbol: 'KM', rateFromUsd: 1.8, decimals: 2, pdfSafe: true },
  { code: 'BBD', name: 'Barbadian Dollar', symbol: 'Bds$', rateFromUsd: 2.0, decimals: 2, pdfSafe: true },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳', rateFromUsd: 119.5, decimals: 0 },
  { code: 'BGN', name: 'Bulgarian Lev', symbol: 'лв', rateFromUsd: 1.8, decimals: 2 },
  { code: 'BIF', name: 'Burundian Franc', symbol: 'FBu', rateFromUsd: 2920, decimals: 0, pdfSafe: true },
  { code: 'BMD', name: 'Bermudian Dollar', symbol: 'BD$', rateFromUsd: 1.0, decimals: 2, pdfSafe: true },
  { code: 'BND', name: 'Brunei Dollar', symbol: 'B$', rateFromUsd: 1.34, decimals: 2, pdfSafe: true },
  { code: 'BOB', name: 'Bolivian Boliviano', symbol: 'Bs.', rateFromUsd: 6.91, decimals: 2, pdfSafe: true },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', rateFromUsd: 5.8, decimals: 2, pdfSafe: true },
  { code: 'BSD', name: 'Bahamian Dollar', symbol: 'B$', rateFromUsd: 1.0, decimals: 2, pdfSafe: true },
  { code: 'BTN', name: 'Bhutanese Ngultrum', symbol: 'Nu.', rateFromUsd: 84, decimals: 0, pdfSafe: true },
  { code: 'BWP', name: 'Botswanan Pula', symbol: 'P', rateFromUsd: 13.7, decimals: 2, pdfSafe: true },
  { code: 'BYN', name: 'Belarusian Ruble', symbol: 'Br', rateFromUsd: 3.27, decimals: 2, pdfSafe: true },
  { code: 'BZD', name: 'Belize Dollar', symbol: 'BZ$', rateFromUsd: 2.0, decimals: 2, pdfSafe: true },
  { code: 'CDF', name: 'Congolese Franc', symbol: 'FC', rateFromUsd: 2850, decimals: 0, pdfSafe: true },
  { code: 'CLP', name: 'Chilean Peso', symbol: 'CLP$', rateFromUsd: 975, decimals: 0, pdfSafe: true },
  { code: 'COP', name: 'Colombian Peso', symbol: 'COP$', rateFromUsd: 4380, decimals: 0, pdfSafe: true },
  { code: 'CRC', name: 'Costa Rican Colón', symbol: '₡', rateFromUsd: 510, decimals: 0 },
  { code: 'CUP', name: 'Cuban Peso', symbol: 'CUP ', rateFromUsd: 24, decimals: 2, pdfSafe: true },
  { code: 'CVE', name: 'Cape Verdean Escudo', symbol: 'Esc', rateFromUsd: 101.4, decimals: 0, pdfSafe: true },
  { code: 'CZK', name: 'Czech Koruna', symbol: 'Kč', rateFromUsd: 23.4, decimals: 0 },
  { code: 'DJF', name: 'Djiboutian Franc', symbol: 'Fdj', rateFromUsd: 178, decimals: 0, pdfSafe: true },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr', rateFromUsd: 6.86, decimals: 2, pdfSafe: true },
  { code: 'DOP', name: 'Dominican Peso', symbol: 'RD$', rateFromUsd: 60.2, decimals: 2, pdfSafe: true },
  { code: 'DZD', name: 'Algerian Dinar', symbol: 'DA', rateFromUsd: 133.5, decimals: 0, pdfSafe: true },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'E£', rateFromUsd: 49.5, decimals: 2, pdfSafe: true },
  { code: 'ERN', name: 'Eritrean Nakfa', symbol: 'Nfk', rateFromUsd: 15, decimals: 2, pdfSafe: true },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br', rateFromUsd: 123, decimals: 0, pdfSafe: true },
  { code: 'FJD', name: 'Fijian Dollar', symbol: 'FJ$', rateFromUsd: 2.27, decimals: 2, pdfSafe: true },
  { code: 'FKP', name: 'Falkland Islands Pound', symbol: 'FK£', rateFromUsd: 0.79, decimals: 2, pdfSafe: true },
  { code: 'GEL', name: 'Georgian Lari', symbol: '₾', rateFromUsd: 2.74, decimals: 2 },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵', rateFromUsd: 15.8, decimals: 2 },
  { code: 'GIP', name: 'Gibraltar Pound', symbol: '£', rateFromUsd: 0.79, decimals: 2, pdfSafe: true },
  { code: 'GMD', name: 'Gambian Dalasi', symbol: 'D', rateFromUsd: 70.5, decimals: 2, pdfSafe: true },
  { code: 'GNF', name: 'Guinean Franc', symbol: 'FG', rateFromUsd: 8600, decimals: 0, pdfSafe: true },
  { code: 'GTQ', name: 'Guatemalan Quetzal', symbol: 'Q', rateFromUsd: 7.72, decimals: 2, pdfSafe: true },
  { code: 'GYD', name: 'Guyanaese Dollar', symbol: 'G$', rateFromUsd: 209, decimals: 0, pdfSafe: true },
  { code: 'HNL', name: 'Honduran Lempira', symbol: 'L', rateFromUsd: 25.1, decimals: 2, pdfSafe: true },
  { code: 'HRK', name: 'Croatian Kuna (Legacy)', symbol: 'kn', rateFromUsd: 6.93, decimals: 2, pdfSafe: true },
  { code: 'HTG', name: 'Haitian Gourde', symbol: 'G', rateFromUsd: 131, decimals: 0, pdfSafe: true },
  { code: 'HUF', name: 'Hungarian Forint', symbol: 'Ft', rateFromUsd: 382, decimals: 0, pdfSafe: true },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', rateFromUsd: 15900, decimals: 0, pdfSafe: true },
  { code: 'ILS', name: 'Israeli New Shekel', symbol: '₪', rateFromUsd: 3.72, decimals: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', rateFromUsd: 84, decimals: 0 },
  { code: 'IQD', name: 'Iraqi Dinar', symbol: 'IQD ', rateFromUsd: 1310, decimals: 0, pdfSafe: true },
  { code: 'IRR', name: 'Iranian Rial', symbol: 'IRR ', rateFromUsd: 42000, decimals: 0, pdfSafe: true },
  { code: 'ISK', name: 'Icelandic Króna', symbol: 'kr', rateFromUsd: 138, decimals: 0, pdfSafe: true },
  { code: 'JMD', name: 'Jamaican Dollar', symbol: 'J$', rateFromUsd: 157, decimals: 0, pdfSafe: true },
  { code: 'JOD', name: 'Jordanian Dinar', symbol: 'JD ', rateFromUsd: 0.709, decimals: 3, pdfSafe: true },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh ', rateFromUsd: 129, decimals: 0, pdfSafe: true },
  { code: 'KGS', name: 'Kyrgystani Som', symbol: 'с', rateFromUsd: 86.5, decimals: 0 },
  { code: 'KHR', name: 'Cambodian Riel', symbol: '៛', rateFromUsd: 4060, decimals: 0 },
  { code: 'KMF', name: 'Comorian Franc', symbol: 'CF', rateFromUsd: 453, decimals: 0, pdfSafe: true },
  { code: 'KPW', name: 'North Korean Won', symbol: '₩', rateFromUsd: 900, decimals: 0 },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', rateFromUsd: 1395, decimals: 0 },
  { code: 'KYD', name: 'Cayman Islands Dollar', symbol: 'CI$', rateFromUsd: 0.83, decimals: 2, pdfSafe: true },
  { code: 'KZT', name: 'Kazakhstani Tenge', symbol: '₸', rateFromUsd: 495, decimals: 0 },
  { code: 'LAK', name: 'Laotian Kip', symbol: '₭', rateFromUsd: 21900, decimals: 0 },
  { code: 'LBP', name: 'Lebanese Pound', symbol: 'L£', rateFromUsd: 89500, decimals: 0, pdfSafe: true },
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'LKR ', rateFromUsd: 292, decimals: 0, pdfSafe: true },
  { code: 'LRD', name: 'Liberian Dollar', symbol: 'L$', rateFromUsd: 192, decimals: 0, pdfSafe: true },
  { code: 'LSL', name: 'Lesotho Loti', symbol: 'M', rateFromUsd: 18.1, decimals: 2, pdfSafe: true },
  { code: 'LYD', name: 'Libyan Dinar', symbol: 'LD ', rateFromUsd: 4.86, decimals: 2, pdfSafe: true },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'MAD ', rateFromUsd: 9.95, decimals: 2, pdfSafe: true },
  { code: 'MDL', name: 'Moldovan Leu', symbol: 'L', rateFromUsd: 18.1, decimals: 2, pdfSafe: true },
  { code: 'MGA', name: 'Malagasy Ariary', symbol: 'Ar', rateFromUsd: 4650, decimals: 0, pdfSafe: true },
  { code: 'MKD', name: 'Macedonian Denar', symbol: 'ден', rateFromUsd: 56.6, decimals: 0 },
  { code: 'MMK', name: 'Myanmar Kyat', symbol: 'K', rateFromUsd: 2100, decimals: 0, pdfSafe: true },
  { code: 'MNT', name: 'Mongolian Tugrik', symbol: '₮', rateFromUsd: 3400, decimals: 0 },
  { code: 'MOP', name: 'Macanese Pataca', symbol: 'MOP$', rateFromUsd: 8.01, decimals: 2, pdfSafe: true },
  { code: 'MRU', name: 'Mauritanian Ouguiya', symbol: 'UM', rateFromUsd: 39.8, decimals: 2, pdfSafe: true },
  { code: 'MUR', name: 'Mauritian Rupee', symbol: 'MUR ', rateFromUsd: 46.5, decimals: 0, pdfSafe: true },
  { code: 'MVR', name: 'Maldivian Rufiyaa', symbol: 'Rf', rateFromUsd: 15.4, decimals: 2, pdfSafe: true },
  { code: 'MWK', name: 'Malawian Kwacha', symbol: 'MK', rateFromUsd: 1735, decimals: 0, pdfSafe: true },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$', rateFromUsd: 20.3, decimals: 2, pdfSafe: true },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM', rateFromUsd: 4.46, decimals: 2, pdfSafe: true },
  { code: 'MZN', name: 'Mozambican Metical', symbol: 'MT', rateFromUsd: 63.9, decimals: 0, pdfSafe: true },
  { code: 'NAD', name: 'Namibian Dollar', symbol: 'N$', rateFromUsd: 18.1, decimals: 2, pdfSafe: true },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', rateFromUsd: 1660, decimals: 0 },
  { code: 'NIO', name: 'Nicaraguan Córdoba', symbol: 'C$', rateFromUsd: 36.8, decimals: 2, pdfSafe: true },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr', rateFromUsd: 11.0, decimals: 2, pdfSafe: true },
  { code: 'NPR', name: 'Nepalese Rupee', symbol: 'NPR ', rateFromUsd: 134.5, decimals: 0, pdfSafe: true },
  { code: 'PAB', name: 'Panamanian Balboa', symbol: 'B/.', rateFromUsd: 1.0, decimals: 2, pdfSafe: true },
  { code: 'PEN', name: 'Peruvian Sol', symbol: 'S/', rateFromUsd: 3.77, decimals: 2, pdfSafe: true },
  { code: 'PGK', name: 'Papua New Guinean Kina', symbol: 'K', rateFromUsd: 4.01, decimals: 2, pdfSafe: true },
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱', rateFromUsd: 58.6, decimals: 0 },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'PKR ', rateFromUsd: 278, decimals: 0, pdfSafe: true },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł', rateFromUsd: 4.07, decimals: 2 },
  { code: 'PYG', name: 'Paraguayan Guarani', symbol: '₲', rateFromUsd: 7820, decimals: 0 },
  { code: 'RON', name: 'Romanian Leu', symbol: 'lei', rateFromUsd: 4.58, decimals: 2, pdfSafe: true },
  { code: 'RSD', name: 'Serbian Dinar', symbol: 'din.', rateFromUsd: 108, decimals: 0, pdfSafe: true },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽', rateFromUsd: 102, decimals: 0 },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RF', rateFromUsd: 1370, decimals: 0, pdfSafe: true },
  { code: 'SBD', name: 'Solomon Islands Dollar', symbol: 'SI$', rateFromUsd: 8.35, decimals: 2, pdfSafe: true },
  { code: 'SCR', name: 'Seychellois Rupee', symbol: 'SR', rateFromUsd: 14.3, decimals: 2, pdfSafe: true },
  { code: 'SDG', name: 'Sudanese Pound', symbol: 'SDG ', rateFromUsd: 601, decimals: 0, pdfSafe: true },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', rateFromUsd: 10.9, decimals: 2, pdfSafe: true },
  { code: 'SHP', name: 'Saint Helena Pound', symbol: '£', rateFromUsd: 0.79, decimals: 2, pdfSafe: true },
  { code: 'SLE', name: 'Sierra Leonean Leone', symbol: 'Le', rateFromUsd: 22.8, decimals: 2, pdfSafe: true },
  { code: 'SOS', name: 'Somali Shilling', symbol: 'Sh', rateFromUsd: 571, decimals: 0, pdfSafe: true },
  { code: 'SRD', name: 'Surinamese Dollar', symbol: 'SRD$', rateFromUsd: 35.1, decimals: 2, pdfSafe: true },
  { code: 'SSP', name: 'South Sudanese Pound', symbol: 'SSP ', rateFromUsd: 3500, decimals: 0, pdfSafe: true },
  { code: 'STN', name: 'São Tomé Dobra', symbol: 'Db', rateFromUsd: 22.6, decimals: 2, pdfSafe: true },
  { code: 'SYP', name: 'Syrian Pound', symbol: 'SYP ', rateFromUsd: 13000, decimals: 0, pdfSafe: true },
  { code: 'SZL', name: 'Swazi Lilangeni', symbol: 'E', rateFromUsd: 18.1, decimals: 2, pdfSafe: true },
  { code: 'THB', name: 'Thai Baht', symbol: '฿', rateFromUsd: 34.4, decimals: 0 },
  { code: 'TJS', name: 'Tajikistani Somoni', symbol: 'SM', rateFromUsd: 10.65, decimals: 2, pdfSafe: true },
  { code: 'TMT', name: 'Turkmenistani Manat', symbol: 'm', rateFromUsd: 3.5, decimals: 2, pdfSafe: true },
  { code: 'TND', name: 'Tunisian Dinar', symbol: 'DT ', rateFromUsd: 3.14, decimals: 3, pdfSafe: true },
  { code: 'TOP', name: 'Tongan Paʻanga', symbol: 'T$', rateFromUsd: 2.38, decimals: 2, pdfSafe: true },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', rateFromUsd: 34.6, decimals: 0 },
  { code: 'TTD', name: 'Trinidad & Tobago Dollar', symbol: 'TT$', rateFromUsd: 6.78, decimals: 2, pdfSafe: true },
  { code: 'TWD', name: 'New Taiwan Dollar', symbol: 'NT$', rateFromUsd: 32.5, decimals: 0, pdfSafe: true },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh ', rateFromUsd: 2680, decimals: 0, pdfSafe: true },
  { code: 'UAH', name: 'Ukrainian Hryvnia', symbol: '₴', rateFromUsd: 41.5, decimals: 0 },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh ', rateFromUsd: 3680, decimals: 0, pdfSafe: true },
  { code: 'UYU', name: 'Uruguayan Peso', symbol: '$U', rateFromUsd: 42.5, decimals: 0, pdfSafe: true },
  { code: 'UZS', name: 'Uzbekistani Som', symbol: 'soʻm', rateFromUsd: 12850, decimals: 0 },
  { code: 'VES', name: 'Venezuelan Bolívar', symbol: 'Bs.S', rateFromUsd: 46.5, decimals: 2, pdfSafe: true },
  { code: 'VND', name: 'Vietnamese Dong', symbol: '₫', rateFromUsd: 25400, decimals: 0 },
  { code: 'VUV', name: 'Vanuatu Vatu', symbol: 'VT', rateFromUsd: 119, decimals: 0, pdfSafe: true },
  { code: 'WST', name: 'Samoan Tala', symbol: 'WS$', rateFromUsd: 2.79, decimals: 2, pdfSafe: true },
  { code: 'XAF', name: 'Central African CFA Franc', symbol: 'FCFA ', rateFromUsd: 604, decimals: 0, pdfSafe: true },
  { code: 'XCD', name: 'East Caribbean Dollar', symbol: 'EC$', rateFromUsd: 2.7, decimals: 2, pdfSafe: true },
  { code: 'XOF', name: 'West African CFA Franc', symbol: 'CFA ', rateFromUsd: 604, decimals: 0, pdfSafe: true },
  { code: 'XPF', name: 'CFP Franc', symbol: 'CFP ', rateFromUsd: 110, decimals: 0, pdfSafe: true },
  { code: 'YER', name: 'Yemeni Rial', symbol: 'YER ', rateFromUsd: 250, decimals: 0, pdfSafe: true },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', rateFromUsd: 18.1, decimals: 2, pdfSafe: true },
  { code: 'ZMW', name: 'Zambian Kwacha', symbol: 'ZK', rateFromUsd: 27.1, decimals: 2, pdfSafe: true },
  { code: 'ZWL', name: 'Zimbabwean Dollar', symbol: 'ZWL ', rateFromUsd: 13.8, decimals: 2, pdfSafe: true },
];

export const CURRENCY_MAP: Record<string, CurrencyInfo> = GLOBAL_CURRENCIES.reduce(
  (acc, cur) => {
    acc[cur.code] = cur;
    return acc;
  },
  {} as Record<string, CurrencyInfo>,
);

export function getCurrencyInfo(code?: string | null): CurrencyInfo {
  const key = (code || 'USD').toUpperCase();
  return CURRENCY_MAP[key] || CURRENCY_MAP.USD;
}

export function formatCurrencyAmount(
  amountUsd: number,
  code = 'USD',
  opts?: { compact?: boolean; decimals?: number; asciiSymbol?: boolean },
): string {
  const info = getCurrencyInfo(code);
  const converted = amountUsd * info.rateFromUsd;
  const prefix =
    opts?.asciiSymbol && !info.pdfSafe ? `${info.code} ` : opts?.asciiSymbol && info.code === 'EUR' ? 'EUR ' : info.symbol;

  if (opts?.compact) {
    const abs = Math.abs(converted);
    if (abs >= 1_000_000_000) return `${prefix}${(converted / 1_000_000_000).toFixed(1)}B`;
    if (abs >= 1_000_000) return `${prefix}${(converted / 1_000_000).toFixed(1)}M`;
    if (abs >= 100_000) return `${prefix}${(converted / 1_000).toFixed(1)}k`;
  }

  const dec = opts?.decimals ?? (info.code === 'USD' || info.code === 'EUR' ? 0 : info.decimals === 0 ? 0 : info.decimals);
  const formatted = converted.toLocaleString('en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
  return `${prefix}${formatted}`;
}

export function formatCurrencyRate(code = 'USD'): string {
  const info = getCurrencyInfo(code);
  const rate = info.rateFromUsd;
  const formatted =
    rate >= 100 ? rate.toLocaleString('en-US', { maximumFractionDigits: 0 }) : rate.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return `1 USD = ${formatted} ${info.code}`;
}
