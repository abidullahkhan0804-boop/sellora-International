import type { CourierIntegrationConfig, CourierMarket } from '../types';

export const MARKET_LABELS: Record<CourierMarket, string> = {
  PK: 'Pakistan',
  US: 'USA',
  UK: 'UK',
  UAE: 'UAE / GCC',
  CA: 'Canada',
  GLOBAL: 'Global',
};

export const COUNTRY_HUB_CITIES: Record<CourierMarket, string[]> = {
  PK: [
    'Karachi',
    'Lahore',
    'Islamabad',
    'Rawalpindi',
    'Faisalabad',
    'Multan',
    'Peshawar',
    'Quetta',
    'Sialkot',
    'Gujranwala',
    'Hyderabad',
    'Abbottabad',
    'Bahawalpur',
    'Sargodha',
    'Sukkur',
    'Mardan',
    'Gujrat',
    'Wah Cantt',
  ],
  US: [
    'New York',
    'Los Angeles',
    'Chicago',
    'Houston',
    'Miami',
    'Dallas',
    'San Francisco',
    'Atlanta',
    'Seattle',
    'Boston',
  ],
  UK: [
    'London',
    'Manchester',
    'Birmingham',
    'Leeds',
    'Glasgow',
    'Liverpool',
    'Bristol',
    'Edinburgh',
  ],
  UAE: [
    'Dubai',
    'Abu Dhabi',
    'Sharjah',
    'Ajman',
    'Ras Al Khaimah',
    'Al Ain',
    'Fujairah',
  ],
  CA: [
    'Toronto',
    'Vancouver',
    'Montreal',
    'Calgary',
    'Ottawa',
    'Edmonton',
    'Winnipeg',
  ],
  GLOBAL: [
    'Karachi',
    'Dubai',
    'London',
    'New York',
    'Toronto',
    'Berlin',
    'Paris',
    'Singapore',
    'Sydney',
  ],
};

export function storeCountryToMarket(country?: string): CourierMarket {
  const c = (country || '').trim().toLowerCase();
  if (!c) return 'PK';
  if (c.includes('pakistan') || c === 'pk') return 'PK';
  if (
    c.includes('united states') ||
    c === 'usa' ||
    c === 'us' ||
    c.includes('america')
  ) {
    return 'US';
  }
  if (
    c.includes('united kingdom') ||
    c === 'uk' ||
    c.includes('britain') ||
    c.includes('england') ||
    c.includes('scotland')
  ) {
    return 'UK';
  }
  if (
    c.includes('united arab emirates') ||
    c.includes('uae') ||
    c.includes('dubai') ||
    c.includes('saudi') ||
    c.includes('qatar') ||
    c.includes('oman') ||
    c.includes('bahrain') ||
    c.includes('kuwait')
  ) {
    return 'UAE';
  }
  if (c.includes('canada') || c === 'ca') return 'CA';
  return 'GLOBAL';
}

export function getHubCitiesForMarket(market: CourierMarket): string[] {
  return COUNTRY_HUB_CITIES[market] || COUNTRY_HUB_CITIES.GLOBAL;
}

export function getHubCitiesForStore(country?: string, storeCity?: string): string[] {
  const market = storeCountryToMarket(country);
  const list = getHubCitiesForMarket(market);
  if (storeCity && storeCity.trim() && !list.some((x) => x.toLowerCase() === storeCity.trim().toLowerCase())) {
    return [storeCity.trim(), ...list];
  }
  return list;
}

/**
 * Strictly returns courier services matching the shop's country.
 * Falls back to GLOBAL couriers only if the country has no dedicated domestic carriers configured.
 */
export function filterCouriersForStore(
  couriers: CourierIntegrationConfig[],
  country?: string,
): CourierIntegrationConfig[] {
  const market = storeCountryToMarket(country);
  if (market === 'GLOBAL') {
    const globals = couriers.filter((c) => (c.country || 'GLOBAL') === 'GLOBAL');
    return globals.length > 0 ? globals : couriers;
  }
  const exact = couriers.filter((c) => c.country === market);
  if (exact.length > 0) return exact;
  return couriers.filter((c) => (c.country || 'GLOBAL') === 'GLOBAL');
}
