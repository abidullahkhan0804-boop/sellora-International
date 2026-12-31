import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { CURRENCY_MAP, formatCurrencyAmount, getCurrencyInfo } from '../lib/currencies';
import {
  ALL_THEMES,
  INITIAL_AD_CAMPAIGNS,
  INITIAL_AD_INTEGRATIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BRAND_TOKENS,
  INITIAL_COLLECTIONS,
  INITIAL_CUSTOMERS,
  INITIAL_DISCOUNTS,
  INITIAL_DOMAINS,
  INITIAL_INVOICES,
  INITIAL_LAUNCH_COUNTRIES,
  INITIAL_NAV_LINKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PAGES,
  INITIAL_PAYMENT_SUBMISSIONS,
  INITIAL_PLANS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PRODUCTS,
  INITIAL_SECTIONS,
  INITIAL_SHIPPING_ZONES,
  INITIAL_SHOP_REVIEWS,
  INITIAL_STAFF,
  INITIAL_STORES,
  INITIAL_TICKETS,
  getThemeTier,
} from '../data/seedData';
import type {
  AdCampaign,
  AdCampaignStatus,
  AdIntegrationSettings,
  AppRoute,
  AuditLogItem,
  BuilderVersion,
  CartItem,
  Collection,
  CourierIntegrationConfig,
  Customer,
  DiscountCoupon,
  DomainRecord,
  DropshipPlatformConfig,
  DropshipSyncLog,
  InvoiceRecord,
  LaunchCountry,
  LaunchCountryStatus,
  ManualPaymentMethod,
  ManualPaymentSubmission,
  ManualPaymentTargetType,
  NavLinkItem,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentProviderId,
  PlanId,
  PlatformSettings,
  Product,
  ShipmentBooking,
  ShippingZone,
  ShopReview,
  StaffMember,
  StoreBrandTokens,
  StorePageItem,
  StoreProfile,
  StoreSection,
  StoreTheme,
  SubscriptionPlan,
  SupplierOrderForward,
  SupportTicket,
} from '../types';
import { Toast, type ToastMessage } from '../components/Toast';
import { auth, db, googleProvider, testConnection } from '../lib/firebase';

const VALID_ROUTES: AppRoute[] = [
  'home',
  'login',
  'signup',
  'shop-login',
  'shop-register',
  'reset-password',
  'onboarding',
  'dashboard',
  'orders',
  'products',
  'collections',
  'inventory',
  'customers',
  'themes',
  'builder',
  'pages',
  'navigation',
  'discounts',
  'marketing',
  'analytics',
  'payments',
  'shipping',
  'dropshipping',
  'domains',
  'staff',
  'subscription',
  'settings',
  'support',
  'storefront',
  'mobile',
  'super-admin',
];

const STORAGE_KEY = 'sellora_saas_state_v2';

interface PersistedState {
  activeStoreId: string;
  stores: StoreProfile[];
  plans: SubscriptionPlan[];
  themes: StoreTheme[];
  activeThemeId: string;
  installedThemeIds: string[];
  products: Product[];
  collections: Collection[];
  orders: Order[];
  customers: Customer[];
  pages: StorePageItem[];
  navLinks: NavLinkItem[];
  discounts: DiscountCoupon[];
  shippingZones: ShippingZone[];
  domains: DomainRecord[];
  staff: StaffMember[];
  invoices: InvoiceRecord[];
  tickets: SupportTicket[];
  auditLogs: AuditLogItem[];
  publishedSections: StoreSection[];
  draftSections: StoreSection[];
  brandTokens: StoreBrandTokens;
  publishedBrandTokens: StoreBrandTokens;
  builderVersions: BuilderVersion[];
  cart: CartItem[];
  wishlist: string[];
  notifications: NotificationItem[];
  displayCurrency: string;
  courierConfigs: CourierIntegrationConfig[];
  shipments: ShipmentBooking[];
  dropshipProviders: DropshipPlatformConfig[];
  dropshipLogs: DropshipSyncLog[];
  supplierForwards: SupplierOrderForward[];
  launchCountries: LaunchCountry[];
  shopReviews: ShopReview[];
  paymentSubmissions: ManualPaymentSubmission[];
  unlockedThemeIds: string[];
  platformSettings: PlatformSettings;
  adIntegrations: AdIntegrationSettings;
  adCampaigns: AdCampaign[];
}

export const EUR_RATE = 0.92;

const DEFAULT_COURIER_CONFIGS: CourierIntegrationConfig[] = [
  {
    id: 'tcs',
    name: 'TCS Express',
    country: 'PK',
    region: 'Pakistan Nationwide (COD & Overnight)',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'TCS-KHI-2041',
    pickupCity: 'Karachi',
    codFeePkr: 0.25,
    baseRatePkr: 1.4,
    perKgPkr: 0.75,
    slaDays: '1–3 working days',
    trackingTemplate: 'https://www.tcsexpress.com/track/{tracking}',
    envHint: 'TCS_CLIENT_ID & TCS_API_KEY',
  },
  {
    id: 'leopards',
    name: 'Leopards Courier',
    country: 'PK',
    region: 'Pakistan Nationwide (Overnight & COD)',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'LPD-LHR-8832',
    pickupCity: 'Lahore',
    codFeePkr: 0.2,
    baseRatePkr: 1.25,
    perKgPkr: 0.7,
    slaDays: '2–4 working days',
    trackingTemplate: 'https://www.leopardscourier.com/tracking?track_numbers={tracking}',
    envHint: 'LEOPARDS_API_KEY & LEOPARDS_API_PASSWORD',
  },
  {
    id: 'trax',
    name: 'Trax Logistics',
    country: 'PK',
    region: 'Pakistan E-Commerce COD (Sonic)',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'TRX-ISB-4410',
    pickupCity: 'Islamabad',
    codFeePkr: 0.2,
    baseRatePkr: 1.15,
    perKgPkr: 0.65,
    slaDays: '1–3 working days',
    trackingTemplate: 'https://sonic.pk/tracking?tracking_number={tracking}',
    envHint: 'TRAX_API_TOKEN',
  },
  {
    id: 'postex',
    name: 'PostEx',
    country: 'PK',
    region: 'Pakistan Instant COD & Courier',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'PTX-LHR-7190',
    pickupCity: 'Lahore',
    codFeePkr: 0.18,
    baseRatePkr: 1.2,
    perKgPkr: 0.65,
    slaDays: '2–4 working days',
    trackingTemplate: 'https://postex.pk/tracking?cn={tracking}',
    envHint: 'POSTEX_API_TOKEN',
  },
  {
    id: 'mnp',
    name: 'M&P (Muller & Phipps)',
    country: 'PK',
    region: 'Pakistan Express & COD Logistics',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'MNP-KHI-5521',
    pickupCity: 'Karachi',
    codFeePkr: 0.22,
    baseRatePkr: 1.3,
    perKgPkr: 0.72,
    slaDays: '2–4 working days',
    trackingTemplate: 'https://www.mulphilog.com/tracking/{tracking}',
    envHint: 'MNP_USERNAME & MNP_PASSWORD',
  },
  {
    id: 'callcourier',
    name: 'Call Courier',
    country: 'PK',
    region: 'Pakistan Economy & Nationwide COD',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'CLC-KHI-3109',
    pickupCity: 'Karachi',
    codFeePkr: 0.18,
    baseRatePkr: 1.1,
    perKgPkr: 0.6,
    slaDays: '2–5 working days',
    trackingTemplate: 'https://callcourier.com.pk/tracking/?tc={tracking}',
    envHint: 'CALLCOURIER_LOGIN_ID',
  },
  {
    id: 'ups',
    name: 'UPS',
    country: 'US',
    region: 'USA Nationwide & Global',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'UPS-NYC-1104',
    pickupCity: 'New York',
    codFeePkr: 0,
    baseRatePkr: 10,
    perKgPkr: 3.5,
    slaDays: '2–5 business days',
    trackingTemplate: 'https://www.ups.com/track?tracknum={tracking}',
    envHint: 'UPS_CLIENT_ID & UPS_CLIENT_SECRET',
  },
  {
    id: 'fedex',
    name: 'FedEx',
    country: 'US',
    region: 'USA Express & Ground',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'FDX-LAX-4418',
    pickupCity: 'Los Angeles',
    codFeePkr: 0,
    baseRatePkr: 10.6,
    perKgPkr: 3.8,
    slaDays: '1–4 business days',
    trackingTemplate: 'https://www.fedex.com/fedextrack/?trknbr={tracking}',
    envHint: 'FEDEX_CLIENT_ID & FEDEX_CLIENT_SECRET',
  },
  {
    id: 'usps',
    name: 'USPS',
    country: 'US',
    region: 'USA Priority & Ground Advantage',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Chicago',
    codFeePkr: 0,
    baseRatePkr: 7,
    perKgPkr: 2.5,
    slaDays: '3–6 business days',
    trackingTemplate: 'https://tools.usps.com/go/TrackConfirmAction?tLabels={tracking}',
    envHint: 'USPS_CLIENT_ID & USPS_CLIENT_SECRET',
  },
  {
    id: 'royalmail',
    name: 'Royal Mail',
    country: 'UK',
    region: 'United Kingdom (Tracked 24/48)',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'RML-LON-8820',
    pickupCity: 'London',
    codFeePkr: 0,
    baseRatePkr: 6,
    perKgPkr: 2.2,
    slaDays: '1–3 working days',
    trackingTemplate: 'https://www.royalmail.com/track-your-item#/tracking-results/{tracking}',
    envHint: 'ROYALMAIL_API_KEY',
  },
  {
    id: 'evri',
    name: 'Evri (Hermes UK)',
    country: 'UK',
    region: 'United Kingdom Parcels',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Manchester',
    codFeePkr: 0,
    baseRatePkr: 5,
    perKgPkr: 2,
    slaDays: '2–4 working days',
    trackingTemplate: 'https://www.evri.com/track/parcel/{tracking}',
    envHint: 'EVRI_CLIENT_ID & EVRI_API_KEY',
  },
  {
    id: 'dpduk',
    name: 'DPD UK',
    country: 'UK',
    region: 'UK Next-Day & Europe',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Birmingham',
    codFeePkr: 0,
    baseRatePkr: 6.85,
    perKgPkr: 2.6,
    slaDays: '1–2 working days',
    trackingTemplate: 'https://www.dpd.co.uk/tracking/quicktrack.do?search.parcelCode={tracking}',
    envHint: 'DPD_UK_USERNAME & DPD_UK_PASSWORD',
  },
  {
    id: 'aramex',
    name: 'Aramex',
    country: 'UAE',
    region: 'UAE & GCC (COD + Prepaid)',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'ARX-DXB-3104',
    pickupCity: 'Dubai',
    codFeePkr: 1.5,
    baseRatePkr: 5.25,
    perKgPkr: 2.1,
    slaDays: '1–3 working days',
    trackingTemplate: 'https://www.aramex.com/track/results?ShipmentNumber={tracking}',
    envHint: 'ARAMEX_USERNAME, ARAMEX_PASSWORD & ARAMEX_ACCOUNT_NO',
  },
  {
    id: 'quiqup',
    name: 'Quiqup UAE',
    country: 'UAE',
    region: 'Dubai · Abu Dhabi · Sharjah',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Dubai',
    codFeePkr: 1.2,
    baseRatePkr: 4.5,
    perKgPkr: 1.6,
    slaDays: 'Same-day / Next-day',
    trackingTemplate: 'https://track.quiqup.com/{tracking}',
    envHint: 'QUIQUP_CLIENT_ID & QUIQUP_CLIENT_SECRET',
  },
  {
    id: 'smsa',
    name: 'SMSA Express',
    country: 'UAE',
    region: 'UAE & Saudi Arabia (GCC)',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Abu Dhabi',
    codFeePkr: 1.35,
    baseRatePkr: 5.6,
    perKgPkr: 2.2,
    slaDays: '2–4 working days',
    trackingTemplate: 'https://www.smsaexpress.com/track/{tracking}',
    envHint: 'SMSA_PASSKEY',
  },
  {
    id: 'canadapost',
    name: 'Canada Post',
    country: 'CA',
    region: 'Canada Nationwide',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Toronto',
    codFeePkr: 0,
    baseRatePkr: 8.6,
    perKgPkr: 3.2,
    slaDays: '2–6 business days',
    trackingTemplate: 'https://www.canadapost-postescanada.ca/track-reperage/en#/search?searchFor={tracking}',
    envHint: 'CANADAPOST_API_USER & CANADAPOST_API_PASSWORD',
  },
  {
    id: 'purolator',
    name: 'Purolator',
    country: 'CA',
    region: 'Canada Express & Ground',
    enabled: false,
    mode: 'sandbox',
    accountCode: '',
    pickupCity: 'Vancouver',
    codFeePkr: 0,
    baseRatePkr: 9.5,
    perKgPkr: 3.4,
    slaDays: '1–4 business days',
    trackingTemplate: 'https://www.purolator.com/en/shipping/tracker?pin={tracking}',
    envHint: 'PUROLATOR_KEY & PUROLATOR_PASSWORD',
  },
  {
    id: 'dhl',
    name: 'DHL Express',
    country: 'GLOBAL',
    region: 'Worldwide Cross-Border (220+ countries)',
    enabled: true,
    mode: 'sandbox',
    accountCode: 'DHL-GLB-5501',
    pickupCity: 'London',
    codFeePkr: 0,
    baseRatePkr: 17.25,
    perKgPkr: 7.5,
    slaDays: '3–7 working days',
    trackingTemplate: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={tracking}',
    envHint: 'DHL_API_KEY & DHL_ACCOUNT_NO',
  },
];

const DEFAULT_SHIPMENTS: ShipmentBooking[] = [
  {
    id: 'SHP-9012',
    orderId: '#SL-4821',
    storeId: 'kanso-home',
    courierId: 'ups',
    courierName: 'UPS',
    trackingNumber: 'SBX-UPS-78412039',
    consigneeName: 'Elena Vance',
    city: 'New York',
    codAmountPkr: 0,
    shippingFeePkr: 10,
    weightKg: 1.0,
    bookedAt: 'Dec 28, 2026 · 10:15',
    mode: 'sandbox',
    status: 'In Transit',
  },
  {
    id: 'SHP-9011',
    orderId: '#SL-4820',
    storeId: 'kanso-home',
    courierId: 'aramex',
    courierName: 'Aramex',
    trackingNumber: 'SBX-ARX-31094452',
    consigneeName: 'Marcus Vance',
    city: 'Dubai',
    codAmountPkr: 312.5,
    shippingFeePkr: 8.85,
    weightKg: 2.0,
    bookedAt: 'Dec 27, 2026 · 16:40',
    mode: 'sandbox',
    status: 'Out for Delivery',
  },
];

const DEFAULT_DROPSHIP_PROVIDERS: DropshipPlatformConfig[] = [
  {
    id: 'amazon',
    name: 'Amazon SP-API',
    region: 'GLOBAL',
    tagline: 'Selling Partner API for catalog, stock, pricing & MCF/FBM orders',
    connected: true,
    mode: 'sandbox',
    sellerAccountId: 'AMZ-GLB-4821',
    autoSyncEnabled: true,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: true,
    syncInterval: '1h',
    defaultMarkupPercent: 30,
    syncedProductsCount: 0,
    envHint: 'AMAZON_SP_CLIENT_ID, AMAZON_SP_CLIENT_SECRET & AMAZON_SP_REFRESH_TOKEN',
    supportsCod: false,
  },
  {
    id: 'cjdropshipping',
    name: 'CJdropshipping',
    region: 'GLOBAL',
    tagline: 'Global US, UK, EU & UAE warehouse auto-fulfillment and tracking push',
    connected: true,
    mode: 'sandbox',
    sellerAccountId: 'CJ-GLB-3012',
    autoSyncEnabled: true,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: true,
    syncInterval: '1h',
    defaultMarkupPercent: 50,
    syncedProductsCount: 0,
    envHint: 'CJ_API_KEY',
    supportsCod: false,
  },
  {
    id: 'zambeel',
    name: 'Zambeel (UAE / GCC)',
    region: 'GCC',
    tagline: 'UAE & GCC COD supplier sourcing and fulfillment warehouses',
    connected: true,
    mode: 'sandbox',
    sellerAccountId: 'ZMB-UAE-2094',
    autoSyncEnabled: true,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: false,
    syncInterval: '6h',
    defaultMarkupPercent: 40,
    syncedProductsCount: 0,
    envHint: 'ZAMBEEL_API_KEY & ZAMBEEL_PARTNER_ID',
    supportsCod: true,
  },
  {
    id: 'aliexpress',
    name: 'AliExpress Dropshipping',
    region: 'GLOBAL',
    tagline: 'Global dropshipping feed, automated markup rules & order sync',
    connected: false,
    mode: 'sandbox',
    sellerAccountId: '',
    autoSyncEnabled: false,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: false,
    syncInterval: '6h',
    defaultMarkupPercent: 55,
    syncedProductsCount: 0,
    envHint: 'ALIEXPRESS_APP_KEY & ALIEXPRESS_APP_SECRET',
    supportsCod: false,
  },
  {
    id: 'temu',
    name: 'Temu Marketplace',
    region: 'GLOBAL',
    tagline: 'Cross-border product import and automated price comparison',
    connected: false,
    mode: 'sandbox',
    sellerAccountId: '',
    autoSyncEnabled: false,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: false,
    syncInterval: '24h',
    defaultMarkupPercent: 45,
    syncedProductsCount: 0,
    envHint: 'TEMU_APP_KEY & TEMU_APP_SECRET',
    supportsCod: false,
  },
  {
    id: 'ebay',
    name: 'eBay Fulfillment',
    region: 'GLOBAL',
    tagline: 'Multi-region inventory mirroring and order webhook forwarding',
    connected: false,
    mode: 'sandbox',
    sellerAccountId: '',
    autoSyncEnabled: false,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: false,
    syncInterval: '6h',
    defaultMarkupPercent: 30,
    syncedProductsCount: 0,
    envHint: 'EBAY_CLIENT_ID & EBAY_CLIENT_SECRET',
    supportsCod: false,
  },
  {
    id: 'shopify-bridge',
    name: 'Shopify Supplier Bridge',
    region: 'GLOBAL',
    tagline: 'Import JSON/API product feeds directly from any supplier store',
    connected: false,
    mode: 'sandbox',
    sellerAccountId: '',
    autoSyncEnabled: false,
    autoSyncPrice: true,
    autoSyncInventory: true,
    autoForwardOrders: false,
    syncInterval: '1h',
    defaultMarkupPercent: 40,
    syncedProductsCount: 0,
    envHint: 'SUPPLIER_SHOPIFY_TOKEN & SUPPLIER_SHOPIFY_DOMAIN',
    supportsCod: true,
  },
];

const REMOVED_LEGACY_COURIERS = new Set([
  'swyft',
  'rider',
  'blueex',
  'delhivery',
  'bluedart',
  'shiprocket',
  'dtdc',
  'ecomexpress',
]);

const REMOVED_LEGACY_DROPSHIP = new Set([
  'markaz',
  'daraz',
  'hhc',
  'meesho',
  'glowroad',
  'indiamart',
  'roposo',
  'flipkart',
]);

function getDefaultState(): PersistedState {
  return {
    activeStoreId: INITIAL_STORES[0].id,
    stores: INITIAL_STORES,
    plans: INITIAL_PLANS,
    themes: ALL_THEMES,
    activeThemeId: 'atelier-home',
    installedThemeIds: ['atelier-home', 'nordic-craft'],
    products: INITIAL_PRODUCTS,
    collections: INITIAL_COLLECTIONS,
    orders: INITIAL_ORDERS,
    customers: INITIAL_CUSTOMERS,
    pages: INITIAL_PAGES,
    navLinks: INITIAL_NAV_LINKS,
    discounts: INITIAL_DISCOUNTS,
    shippingZones: INITIAL_SHIPPING_ZONES,
    domains: INITIAL_DOMAINS,
    staff: INITIAL_STAFF,
    invoices: INITIAL_INVOICES,
    tickets: INITIAL_TICKETS,
    auditLogs: INITIAL_AUDIT_LOGS,
    publishedSections: INITIAL_SECTIONS,
    draftSections: INITIAL_SECTIONS,
    brandTokens: INITIAL_BRAND_TOKENS,
    publishedBrandTokens: INITIAL_BRAND_TOKENS,
    builderVersions: [
      {
        id: 'ver-initial',
        label: 'Initial Published Version',
        timestamp: 'Dec 28, 2026 · 09:30',
        sections: INITIAL_SECTIONS,
        brand: INITIAL_BRAND_TOKENS,
      },
    ],
    cart: [
      { productId: 'prod-kyoto-vase', qty: 1 },
      { productId: 'prod-oak-tray', qty: 1 },
    ],
    wishlist: ['prod-brass-lamp'],
    notifications: INITIAL_NOTIFICATIONS,
    displayCurrency: 'USD',
    courierConfigs: DEFAULT_COURIER_CONFIGS,
    shipments: DEFAULT_SHIPMENTS,
    dropshipProviders: DEFAULT_DROPSHIP_PROVIDERS,
    dropshipLogs: [],
    supplierForwards: [],
    launchCountries: INITIAL_LAUNCH_COUNTRIES,
    shopReviews: INITIAL_SHOP_REVIEWS,
    paymentSubmissions: INITIAL_PAYMENT_SUBMISSIONS,
    unlockedThemeIds: [],
    platformSettings: INITIAL_PLATFORM_SETTINGS,
    adIntegrations: INITIAL_AD_INTEGRATIONS,
    adCampaigns: INITIAL_AD_CAMPAIGNS,
  };
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState> & { displayCurrency?: string };
      const fallback = getDefaultState();
      const rawCurrency = parsed.displayCurrency;
      const migratedCurrency: string =
        rawCurrency && CURRENCY_MAP[rawCurrency.toUpperCase()] ? rawCurrency.toUpperCase() : 'USD';

      const existingCouriers = (parsed.courierConfigs || []).filter(
        (c) => !REMOVED_LEGACY_COURIERS.has(c.id),
      );
      const defaultById = new Map(DEFAULT_COURIER_CONFIGS.map((c) => [c.id, c]));
      const hydrated = existingCouriers.map((c) => {
        const def = defaultById.get(c.id);
        const country = c.country as string;
        return {
          ...def,
          ...c,
          country:
            country === 'IN'
              ? def?.country || 'GLOBAL'
              : c.country || def?.country || 'GLOBAL',
          baseRatePkr: def?.baseRatePkr ?? c.baseRatePkr,
          perKgPkr: def?.perKgPkr ?? c.perKgPkr,
          codFeePkr: def?.codFeePkr ?? c.codFeePkr,
        };
      });
      const existingIds = new Set(hydrated.map((c) => c.id));
      const missingDefaults = DEFAULT_COURIER_CONFIGS.filter((c) => !existingIds.has(c.id));

      const existingDropship = (parsed.dropshipProviders || []).filter(
        (p) => !REMOVED_LEGACY_DROPSHIP.has(p.id),
      );
      const dropshipById = new Map(DEFAULT_DROPSHIP_PROVIDERS.map((p) => [p.id, p]));
      const hydratedDropship = existingDropship.map((p) => {
        const def = dropshipById.get(p.id);
        const reg = p.region as string;
        return {
          ...def,
          ...p,
          region:
            reg === 'PK' || reg === 'PK_GCC' || reg === 'IN'
              ? def?.region || 'GLOBAL'
              : p.region,
          tagline: def?.tagline || p.tagline,
        };
      });
      const existingDropshipIds = new Set(hydratedDropship.map((p) => p.id));
      const missingDropship = DEFAULT_DROPSHIP_PROVIDERS.filter((p) => !existingDropshipIds.has(p.id));

      const cleanedShipments = (parsed.shipments || []).filter(
        (s) => !REMOVED_LEGACY_COURIERS.has(s.courierId) && s.shippingFeePkr < 200,
      );

      // Migrate legacy plans to Basic ($2/mo x 6m -> $9.9) / Starter ($29.9) / Advanced ($199) / Plus ($999)
      const hasLegacyPlans =
        !parsed.plans ||
        parsed.plans.length === 0 ||
        parsed.plans.some(
          (p) =>
            p.trialDays !== 3 ||
            !p.tagline ||
            (p.id === 'free' && (p.monthlyPrice !== 9.9 || p.promoPrice !== 2 || p.promoMonths !== 6)) ||
            (p.id === 'starter' && (p.name !== 'Starter' || p.monthlyPrice !== 29.9)) ||
            (p.id === 'business' && (p.name !== 'Advanced' || p.monthlyPrice !== 199)) ||
            (p.id === 'pro' && (p.name !== 'Plus' || p.monthlyPrice !== 999)),
        );
      const migratedPlans = hasLegacyPlans ? INITIAL_PLANS : parsed.plans!;

      // Migrate legacy built-in theme pricing ($180-$340) to categorized $5-$30 USD tiers while preserving custom imports
      const builtinThemeById = new Map(ALL_THEMES.map((t) => [t.id, t]));
      const hasLegacyThemePrices = (parsed.themes || []).some(
        (t) => t.source !== 'imported' && builtinThemeById.has(t.id) && (t.price > 30 || !t.tier),
      );
      const migratedThemes =
        !parsed.themes || parsed.themes.length === 0
          ? ALL_THEMES
          : hasLegacyThemePrices
            ? [
                ...(parsed.themes || []).filter((t) => t.source === 'imported'),
                ...ALL_THEMES,
              ]
            : (parsed.themes || []).map((t) => ({
                ...t,
                tier: getThemeTier(t),
              }));

      const hasLegacyInvoices = (parsed.invoices || []).some(
        (inv) => inv.id === 'INV-2026-12' && inv.amount === 79,
      );
      const migratedInvoices =
        !parsed.invoices || parsed.invoices.length === 0 || hasLegacyInvoices
          ? INITIAL_INVOICES
          : parsed.invoices;

      return {
        ...fallback,
        ...parsed,
        plans: migratedPlans,
        themes: migratedThemes,
        invoices: migratedInvoices,
        displayCurrency: migratedCurrency,
        courierConfigs: hydrated.length > 0 ? [...missingDefaults, ...hydrated] : DEFAULT_COURIER_CONFIGS,
        shipments: cleanedShipments.length > 0 ? cleanedShipments : DEFAULT_SHIPMENTS,
        dropshipProviders:
          hydratedDropship.length > 0 ? [...missingDropship, ...hydratedDropship] : DEFAULT_DROPSHIP_PROVIDERS,
        dropshipLogs: parsed.dropshipLogs || [],
        supplierForwards: parsed.supplierForwards || [],
        launchCountries:
          Array.isArray(parsed.launchCountries) && parsed.launchCountries.length > 0
            ? parsed.launchCountries
            : INITIAL_LAUNCH_COUNTRIES,
        shopReviews:
          Array.isArray(parsed.shopReviews) && parsed.shopReviews.length > 0
            ? parsed.shopReviews
            : INITIAL_SHOP_REVIEWS,
        paymentSubmissions: Array.isArray(parsed.paymentSubmissions)
          ? parsed.paymentSubmissions
          : INITIAL_PAYMENT_SUBMISSIONS,
        unlockedThemeIds: Array.isArray(parsed.unlockedThemeIds) ? parsed.unlockedThemeIds : [],
        platformSettings: {
          ...INITIAL_PLATFORM_SETTINGS,
          ...(parsed.platformSettings || {}),
        },
        adIntegrations: {
          ...INITIAL_AD_INTEGRATIONS,
          ...(parsed.adIntegrations || {}),
        },
        adCampaigns: Array.isArray(parsed.adCampaigns) ? parsed.adCampaigns : INITIAL_AD_CAMPAIGNS,
      };
    }
  } catch {
    // Use defaults
  }
  return getDefaultState();
}

function getRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0] as AppRoute;
  return VALID_ROUTES.includes(hash) ? hash : 'home';
}

interface SelloraContextValue {
  route: AppRoute;
  navigate: (route: AppRoute) => void;
  authUser: User | null;
  authReady: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; user?: User; code?: string; message?: string }>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; user?: User; code?: string; message?: string }>;
  sendResetEmail: (
    email: string,
  ) => Promise<{ ok: boolean; code?: string; message?: string }>;
  signOutUser: () => Promise<void>;
  stores: StoreProfile[];
  activeStore: StoreProfile;
  setActiveStoreId: (id: string) => void;
  createStoreOnboarding: (input: {
    name: string;
    subdomain: string;
    category: string;
    country: string;
    city?: string;
    address?: string;
    currency: string;
    themeId: string;
    ownerName?: string;
    ownerEmail?: string;
    phone?: string;
    planId?: PlanId;
  }) => StoreProfile;
  registerCustomer: (input: { name: string; email: string; location: string }) => Customer;
  toggleStoreStatus: (storeId: string) => void;
  plans: SubscriptionPlan[];
  updatePlanPrice: (planId: PlanId, monthlyPrice: number) => void;
  changeStorePlan: (planId: PlanId) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  themes: StoreTheme[];
  updateThemePricing: (themeId: string, price: number, isPremium: boolean) => void;
  updateTheme: (themeId: string, patch: Partial<StoreTheme>) => void;
  resetThemeToDefault: (themeId: string) => void;
  activeThemeId: string;
  installedThemeIds: string[];
  activeTheme: StoreTheme;
  canUseTheme: (theme: StoreTheme) => boolean;
  installTheme: (themeId: string) => void;
  activateTheme: (themeId: string) => void;
  importThemePackage: (pkg: {
    name: string;
    category: StoreTheme['category'];
    categoryLabel?: string;
    description?: string;
    accentColor?: string;
    primaryColor?: string;
    fontFamily?: StoreTheme['fontFamily'];
    styleTag?: string;
    tags?: string[];
    version?: string;
    author?: string;
    sections?: StoreSection[];
  }) => StoreTheme;
  duplicateTheme: (themeId: string) => void;
  uninstallTheme: (themeId: string) => void;
  launchCountries: LaunchCountry[];
  setCountryLaunchStatus: (code: string, status: LaunchCountryStatus) => void;
  addLaunchCountry: (input: Omit<LaunchCountry, 'status'> & { status?: LaunchCountryStatus }) => void;
  removeLaunchCountry: (code: string) => void;
  shopReviews: ShopReview[];
  addShopReview: (input: {
    productId?: string;
    productTitle?: string;
    customerName: string;
    rating: number;
    title?: string;
    comment: string;
    images: string[];
    verifiedBuyer?: boolean;
  }) => ShopReview;
  toggleShopReviewStatus: (reviewId: string) => void;
  deleteShopReview: (reviewId: string) => void;
  paymentSubmissions: ManualPaymentSubmission[];
  unlockedThemeIds: string[];
  platformSettings: PlatformSettings;
  submitManualPayment: (input: {
    storeId?: string;
    storeName?: string;
    method: ManualPaymentMethod;
    targetType: ManualPaymentTargetType;
    targetId: string;
    targetLabel: string;
    amountUsd: number;
    transactionId: string;
    senderName: string;
    senderPhone: string;
    receiptImage: string;
  }) => ManualPaymentSubmission;
  approveManualPayment: (submissionId: string, adminNote?: string) => void;
  rejectManualPayment: (submissionId: string, adminNote?: string) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;
  adIntegrations: AdIntegrationSettings;
  adCampaigns: AdCampaign[];
  updateAdIntegrations: (patch: Partial<AdIntegrationSettings>) => void;
  saveAdCampaign: (input: Omit<AdCampaign, 'id' | 'storeId' | 'createdAt'>) => AdCampaign;
  updateAdCampaignStatus: (id: string, status: AdCampaignStatus) => void;
  deleteAdCampaign: (id: string) => void;
  selectedAdProductId: string | null;
  setSelectedAdProductId: (id: string | null) => void;
  openAdStudioForProduct: (productId: string) => void;
  displayCurrency: string;
  setDisplayCurrency: (c: string) => void;
  formatMoney: (amountUsd: number, opts?: { compact?: boolean; decimals?: number }) => string;
  courierConfigs: CourierIntegrationConfig[];
  toggleCourierEnabled: (courierId: string) => void;
  updateCourierConfig: (courierId: string, patch: Partial<CourierIntegrationConfig>) => void;
  addCourierConfig: (
    input: Omit<CourierIntegrationConfig, 'id' | 'mode' | 'isCustom'>,
  ) => CourierIntegrationConfig;
  deleteCourierConfig: (courierId: string) => void;
  shipments: ShipmentBooking[];
  addShipmentBooking: (booking: Omit<ShipmentBooking, 'id' | 'storeId' | 'bookedAt'>) => ShipmentBooking;
  updateShipmentStatus: (shipmentId: string, status: ShipmentBooking['status']) => void;
  dropshipProviders: DropshipPlatformConfig[];
  dropshipLogs: DropshipSyncLog[];
  supplierForwards: SupplierOrderForward[];
  toggleDropshipConnected: (providerId: string) => void;
  updateDropshipProvider: (providerId: string, patch: Partial<DropshipPlatformConfig>) => void;
  addDropshipProvider: (
    input: Omit<DropshipPlatformConfig, 'id' | 'mode' | 'syncedProductsCount' | 'isCustom'>,
  ) => DropshipPlatformConfig;
  deleteDropshipProvider: (providerId: string) => void;
  recordDropshipSyncLog: (log: Omit<DropshipSyncLog, 'id' | 'timestamp'>) => void;
  addSupplierForward: (
    input: Omit<SupplierOrderForward, 'id' | 'forwardedAt'>,
  ) => SupplierOrderForward;
  updateSupplierForwardStatus: (id: string, status: SupplierOrderForward['status']) => void;
  products: Product[];
  addProduct: (input: Omit<Product, 'id' | 'sold' | 'storeId' | 'status'> & { status?: Product['status'] }) => boolean;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  importProductsCsv: (rows: Omit<Product, 'id' | 'sold' | 'storeId'>[]) => void;
  updateProductStock: (productId: string, delta: number) => void;
  collections: Collection[];
  addCollection: (col: Omit<Collection, 'id' | 'storeId'>) => void;
  deleteCollection: (id: string) => void;
  orders: Order[];
  unfulfilledCount: number;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updateOrderTracking: (orderId: string, courier: string, trackingNumber: string) => void;
  addOrderRefund: (orderId: string, amount: number, reason: string) => void;
  fulfillOrder: (orderId: string) => void;
  fulfillAllPending: () => void;
  customers: Customer[];
  pages: StorePageItem[];
  savePage: (page: Omit<StorePageItem, 'id' | 'storeId' | 'updatedAt'> & { id?: string }) => void;
  deletePage: (id: string) => void;
  navLinks: NavLinkItem[];
  addNavLink: (link: Omit<NavLinkItem, 'id'>) => void;
  deleteNavLink: (id: string) => void;
  discounts: DiscountCoupon[];
  addDiscount: (d: Omit<DiscountCoupon, 'id' | 'usedCount'>) => void;
  toggleDiscount: (id: string) => void;
  deleteDiscount: (id: string) => void;
  shippingZones: ShippingZone[];
  addShippingZone: (z: Omit<ShippingZone, 'id'>) => void;
  deleteShippingZone: (id: string) => void;
  domains: DomainRecord[];
  addCustomDomain: (record: Omit<DomainRecord, 'id' | 'storeId'>) => void;
  removeDomain: (id: string) => void;
  staff: StaffMember[];
  inviteStaff: (name: string, email: string, role: StaffMember['role']) => void;
  removeStaff: (id: string) => void;
  invoices: InvoiceRecord[];
  tickets: SupportTicket[];
  createTicket: (subject: string, message: string, priority: SupportTicket['priority']) => void;
  updateTicket: (id: string, status: SupportTicket['status'], reply?: string) => void;
  auditLogs: AuditLogItem[];
  publishedSections: StoreSection[];
  draftSections: StoreSection[];
  brandTokens: StoreBrandTokens;
  publishedBrandTokens: StoreBrandTokens;
  updateBrandTokens: (patch: Partial<StoreBrandTokens>) => void;
  builderVersions: BuilderVersion[];
  restoreBuilderVersion: (versionId: string) => void;
  updateDraftSections: (next: StoreSection[], recordHistory?: boolean) => void;
  canUndo: boolean;
  canRedo: boolean;
  undoDraft: () => void;
  redoDraft: () => void;
  saveDraft: () => void;
  publishDraft: () => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  addToCart: (productId: string, qty?: number, variant?: string) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  placeOrder: (input: {
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    customerCity?: string;
    customerAddress?: string;
    paymentProvider: PaymentProviderId;
    paymentReference?: string;
    paymentStatus: Order['paymentStatus'];
    discountAmount?: number;
    couponCode?: string;
    shippingCost?: number;
  }) => Order;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  addProductModalOpen: boolean;
  setAddProductModalOpen: (open: boolean) => void;
  editingProduct: Product | null;
  setEditingProduct: (p: Product | null) => void;
  showToast: (text: string, tone?: 'success' | 'info') => void;
}

const SelloraContext = createContext<SelloraContextValue | null>(null);

const SUPER_ADMIN_EMAIL = 'abid.ullah.khan0804@gmail.com';

export function SelloraProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromHash());
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [addProductModalOpen, setAddProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedAdProductId, setSelectedAdProductId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [historyPast, setHistoryPast] = useState<StoreSection[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<StoreSection[][]>([]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        try {
          const profileRef = doc(db, 'profiles', user.uid);
          const snap = await getDoc(profileRef);
          const displayName = user.displayName || user.email?.split('@')[0] || 'Merchant';
          if (!snap.exists()) {
            await setDoc(profileRef, {
              uid: user.uid,
              displayName,
              email: user.email || '',
              role: 'merchant',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(profileRef, {
              displayName,
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-fatal while offline or if profile sync is unavailable
        }
      }
    });
    return () => unsub();
  }, []);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const appendAudit = useCallback((action: string, target: string, actorOverride?: string) => {
    const entry: AuditLogItem = {
      id: `AUD-${Date.now().toString().slice(-4)}`,
      actor: actorOverride || authUser?.displayName || authUser?.email || 'Maya Lin',
      action,
      target,
      timestamp: new Date().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setState((prev) => ({ ...prev, auditLogs: [entry, ...prev.auditLogs].slice(0, 60) }));
  }, [authUser]);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota
    }
  }, [state]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.location.hash = nextRoute === 'home' ? '' : `#/${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      return cred.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled or failed.';
      showToast(msg, 'info');
      return null;
    }
  }, [showToast]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      return { ok: true, user: cred.user };
    } catch (error) {
      const err = error as { code?: string; message?: string };
      return { ok: false, code: err.code, message: err.message };
    }
  }, [showToast]);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
      }
      return { ok: true, user: cred.user };
    } catch (error) {
      const err = error as { code?: string; message?: string };
      return { ok: false, code: err.code, message: err.message };
    }
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (error) {
      const err = error as { code?: string; message?: string };
      return { ok: false, code: err.code, message: err.message };
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await firebaseSignOut(auth);
    showToast('Signed out', 'info');
  }, [showToast]);

  const activeStore = useMemo(
    () => state.stores.find((s) => s.id === state.activeStoreId) || state.stores[0],
    [state.activeStoreId, state.stores],
  );

  const activePlan = useMemo(
    () => state.plans.find((p) => p.id === activeStore.planId) || state.plans[0],
    [activeStore.planId, state.plans],
  );

  const canUseTheme = useCallback(
    (theme: StoreTheme) =>
      !theme.isPremium ||
      activePlan.premiumThemesIncluded ||
      (state.unlockedThemeIds || []).includes(theme.id),
    [activePlan.premiumThemesIncluded, state.unlockedThemeIds],
  );

  const setActiveStoreId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeStoreId: id }));
      const store = state.stores.find((s) => s.id === id);
      if (store) showToast(`Switched workspace to ${store.name}`, 'info');
    },
    [state.stores, showToast],
  );

  const createStoreOnboarding = useCallback(
    (input: {
      name: string;
      subdomain: string;
      category: string;
      country: string;
      city?: string;
      address?: string;
      currency: string;
      themeId: string;
      ownerName?: string;
      ownerEmail?: string;
      phone?: string;
      planId?: PlanId;
    }) => {
      const baseSub =
        input.subdomain
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '') || `store-${Date.now().toString().slice(-4)}`;

      const existingIds = new Set(state.stores.map((s) => s.subdomain));
      const cleanSub = existingIds.has(baseSub) ? `${baseSub}-${Date.now().toString().slice(-3)}` : baseSub;

      const newStore: StoreProfile = {
        id: cleanSub,
        name: input.name.trim(),
        subdomain: cleanSub,
        domain: `${cleanSub}.sellora.shop`,
        category: input.category,
        country: input.country,
        city: input.city?.trim() || undefined,
        address: input.address?.trim() || undefined,
        currency: input.currency,
        planId: input.planId || 'business',
        status: 'Trial',
        ownerEmail: input.ownerEmail?.trim() || authUser?.email || 'merchant@sellora.shop',
        ownerName: input.ownerName?.trim() || authUser?.displayName || undefined,
        phone: input.phone?.trim() || undefined,
        revenueMultiplier: 0.25,
        ordersCountBaseline: 0,
        gmvBaseline: 0,
        registrationPaid: true,
      };
      setState((prev) => ({
        ...prev,
        stores: [newStore, ...prev.stores],
        activeStoreId: newStore.id,
        activeThemeId: input.themeId,
        installedThemeIds: prev.installedThemeIds.includes(input.themeId)
          ? prev.installedThemeIds
          : [...prev.installedThemeIds, input.themeId],
        brandTokens: { ...prev.brandTokens, logoText: newStore.name.toUpperCase() },
        publishedBrandTokens: { ...prev.publishedBrandTokens, logoText: newStore.name.toUpperCase() },
        domains: [
          {
            id: `dom-${Date.now()}`,
            storeId: newStore.id,
            hostname: newStore.domain,
            isPrimary: true,
            isCustom: false,
            status: 'active',
            sslStatus: 'active',
          },
          ...prev.domains,
        ],
        notifications: [
          {
            id: `notif-store-${Date.now()}`,
            title: `Shop registered: ${newStore.name}`,
            detail: `${newStore.domain} · Free registration ($0 fee) · 3-day free trial active`,
            time: 'Just now',
            read: false,
            route: 'subscription',
          },
          ...prev.notifications,
        ],
      }));
      appendAudit(
        'Registered new shop',
        `${newStore.domain} (Free $0 registration)`,
        newStore.ownerName || newStore.ownerEmail,
      );
      showToast(`Shop "${newStore.name}" registered for free! Your 3-day free trial is active.`);
      return newStore;
    },
    [authUser, appendAudit, showToast, state.stores],
  );

  const registerCustomer = useCallback(
    (input: { name: string; email: string; location: string }) => {
      const cust: Customer = {
        id: `cust-${Date.now()}`,
        storeId: state.activeStoreId,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        location: input.location.trim() || 'Online',
        ordersCount: 0,
        totalSpent: 0,
        lastOrderDate: 'Dec 28, 2026',
        segment: 'New',
      };
      setState((prev) => ({ ...prev, customers: [cust, ...prev.customers] }));
      showToast(`Customer account created for ${cust.name}`);
      return cust;
    },
    [showToast, state.activeStoreId],
  );

  const toggleStoreStatus = useCallback(
    (storeId: string) => {
      setState((prev) => ({
        ...prev,
        stores: prev.stores.map((s) =>
          s.id === storeId
            ? { ...s, status: s.status === 'Suspended' ? 'Active' : 'Suspended' }
            : s,
        ),
      }));
      appendAudit('Toggled store status', storeId, 'Super Admin');
      showToast('Store status updated');
    },
    [appendAudit, showToast],
  );

  const updatePlanPrice = useCallback(
    (planId: PlanId, monthlyPrice: number) => {
      setState((prev) => ({
        ...prev,
        plans: prev.plans.map((p) =>
          p.id === planId
            ? { ...p, monthlyPrice, annualPrice: Math.round(monthlyPrice * 0.82 * 10) / 10 }
            : p,
        ),
      }));
      appendAudit('Updated plan pricing', `${planId}: $${monthlyPrice}/mo`, 'Super Admin');
      showToast('Plan pricing updated');
    },
    [appendAudit, showToast],
  );

  const changeStorePlan = useCallback(
    (planId: PlanId) => {
      const targetPlan = state.plans.find((p) => p.id === planId);
      if (!targetPlan) return;
      setState((prev) => ({
        ...prev,
        stores: prev.stores.map((s) =>
          s.id === prev.activeStoreId
            ? { ...s, planId, status: targetPlan.trialDays > 0 ? 'Trial' : 'Active' }
            : s,
        ),
        invoices: [
          {
            id: `INV-${Date.now().toString().slice(-5)}`,
            storeId: prev.activeStoreId,
            date: new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
            }),
            amount: targetPlan.monthlyPrice,
            planName:
              targetPlan.trialDays > 0 && targetPlan.promoPrice !== undefined && targetPlan.promoMonths
                ? `${targetPlan.name} (${targetPlan.trialDays}-Day Free Trial · $${targetPlan.promoPrice}/mo for ${targetPlan.promoMonths} mos)`
                : targetPlan.trialDays > 0
                  ? `${targetPlan.name} (${targetPlan.trialDays}-Day Free Trial)`
                  : targetPlan.name,
            status: targetPlan.trialDays > 0 ? 'Trial' : 'Paid',
          },
          ...prev.invoices,
        ],
      }));
      appendAudit('Changed subscription plan', targetPlan.name);
      showToast(`Switched ${activeStore.name} to ${targetPlan.name} plan`);
    },
    [activeStore.name, appendAudit, showToast, state.plans],
  );

  const updateThemePricing = useCallback(
    (themeId: string, price: number, isPremium: boolean) => {
      const normalizedPrice = isPremium ? Math.max(0, Math.round(price)) : 0;
      const tier = getThemeTier({ isPremium, price: normalizedPrice });
      setState((prev) => ({
        ...prev,
        themes: prev.themes.map((t) =>
          t.id === themeId ? { ...t, price: normalizedPrice, isPremium, tier } : t,
        ),
      }));
      appendAudit('Updated theme catalog', `${themeId} ($${normalizedPrice} · ${tier})`, 'Super Admin');
      showToast('Theme catalog updated');
    },
    [appendAudit, showToast],
  );

  const updateTheme = useCallback(
    (themeId: string, patch: Partial<StoreTheme>) => {
      setState((prev) => ({
        ...prev,
        themes: prev.themes.map((t) => {
          if (t.id !== themeId) return t;
          const nextIsPremium =
            patch.isPremium !== undefined
              ? patch.isPremium
              : patch.price !== undefined
                ? patch.price > 0
                : t.isPremium;
          const nextPrice = nextIsPremium
            ? Math.max(0, Math.round(patch.price !== undefined ? patch.price : t.price))
            : 0;
          const nextTier = getThemeTier({ isPremium: nextIsPremium, price: nextPrice });
          return {
            ...t,
            ...patch,
            isPremium: nextIsPremium,
            price: nextPrice,
            tier: nextTier,
          };
        }),
      }));
      appendAudit('Edited theme template', patch.name || themeId);
      showToast('Theme changes saved');
    },
    [appendAudit, showToast],
  );

  const resetThemeToDefault = useCallback(
    (themeId: string) => {
      const original = ALL_THEMES.find((t) => t.id === themeId);
      if (!original) {
        showToast('Only built-in themes can be reset to defaults.', 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        themes: prev.themes.map((t) => (t.id === themeId ? { ...original } : t)),
      }));
      appendAudit('Reset theme to default', original.name);
      showToast(`Reset "${original.name}" to default settings`);
    },
    [appendAudit, showToast],
  );

  const setCountryLaunchStatus = useCallback(
    (code: string, status: LaunchCountryStatus) => {
      const normalized = code.toUpperCase();
      setState((prev) => {
        const list = prev.launchCountries || INITIAL_LAUNCH_COUNTRIES;
        return {
          ...prev,
          launchCountries: list.map((c) =>
            c.code.toUpperCase() === normalized ? { ...c, status } : c,
          ),
        };
      });
      const label = status === 'online' ? 'Online' : status === 'beta' ? 'Beta' : 'Offline';
      appendAudit('Updated country launch status', `${normalized} → ${label}`, 'Super Admin');
      showToast(`${normalized} is now ${label}`);
    },
    [appendAudit, showToast],
  );

  const addLaunchCountry = useCallback(
    (input: Omit<LaunchCountry, 'status'> & { status?: LaunchCountryStatus }) => {
      const cleanCode = input.code.trim().toUpperCase().slice(0, 3);
      if (!cleanCode || !input.name.trim()) return;
      const entry: LaunchCountry = {
        code: cleanCode,
        name: input.name.trim(),
        currency: input.currency.trim().toUpperCase() || 'USD',
        region: input.region.trim() || 'Global',
        cities: input.cities.filter((c) => c.trim().length > 0),
        status: input.status || 'offline',
      };
      setState((prev) => {
        const list = prev.launchCountries || INITIAL_LAUNCH_COUNTRIES;
        const exists = list.some((c) => c.code.toUpperCase() === cleanCode);
        return {
          ...prev,
          launchCountries: exists
            ? list.map((c) => (c.code.toUpperCase() === cleanCode ? entry : c))
            : [...list, entry],
        };
      });
      appendAudit('Added launch country', `${entry.name} (${entry.code})`, 'Super Admin');
      showToast(`Added ${entry.name} (${entry.status})`);
    },
    [appendAudit, showToast],
  );

  const removeLaunchCountry = useCallback(
    (code: string) => {
      const normalized = code.toUpperCase();
      setState((prev) => {
        const list = prev.launchCountries || INITIAL_LAUNCH_COUNTRIES;
        if (list.length <= 1) return prev;
        return {
          ...prev,
          launchCountries: list.filter((c) => c.code.toUpperCase() !== normalized),
        };
      });
      appendAudit('Removed launch country', normalized, 'Super Admin');
      showToast(`Removed ${normalized} from launch list`, 'info');
    },
    [appendAudit, showToast],
  );

  const addShopReview = useCallback(
    (input: {
      productId?: string;
      productTitle?: string;
      customerName: string;
      rating: number;
      title?: string;
      comment: string;
      images: string[];
      verifiedBuyer?: boolean;
    }): ShopReview => {
      const review: ShopReview = {
        id: `rev-${Date.now()}`,
        storeId: state.activeStoreId,
        productId: input.productId || undefined,
        productTitle: input.productTitle || undefined,
        customerName: input.customerName.trim() || 'Verified Shopper',
        rating: Math.min(5, Math.max(1, Math.round(input.rating))),
        title: input.title?.trim() || undefined,
        comment: input.comment.trim(),
        images: input.images.slice(0, 3),
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
        }),
        verifiedBuyer: input.verifiedBuyer ?? false,
        status: 'Published',
      };
      setState((prev) => ({
        ...prev,
        shopReviews: [review, ...(prev.shopReviews || INITIAL_SHOP_REVIEWS)],
      }));
      showToast('Thank you! Your review has been published.');
      return review;
    },
    [showToast, state.activeStoreId],
  );

  const toggleShopReviewStatus = useCallback(
    (reviewId: string) => {
      setState((prev) => ({
        ...prev,
        shopReviews: (prev.shopReviews || INITIAL_SHOP_REVIEWS).map((r) =>
          r.id === reviewId
            ? { ...r, status: r.status === 'Published' ? 'Hidden' : 'Published' }
            : r,
        ),
      }));
      appendAudit('Moderated shop review', reviewId, 'Super Admin');
      showToast('Review visibility updated');
    },
    [appendAudit, showToast],
  );

  const deleteShopReview = useCallback(
    (reviewId: string) => {
      setState((prev) => ({
        ...prev,
        shopReviews: (prev.shopReviews || INITIAL_SHOP_REVIEWS).filter((r) => r.id !== reviewId),
      }));
      appendAudit('Deleted shop review', reviewId, 'Super Admin');
      showToast('Review deleted', 'info');
    },
    [appendAudit, showToast],
  );

  const installTheme = useCallback(
    (themeId: string) => {
      const theme = state.themes.find((t) => t.id === themeId);
      if (!theme) return;
      const unlocked = (state.unlockedThemeIds || []).includes(themeId);
      if (theme.isPremium && !activePlan.premiumThemesIncluded && !unlocked) {
        showToast(
          `${theme.name} requires Advanced/Plus plan or manual payment approval.`,
          'info',
        );
        return;
      }
      setState((prev) => ({
        ...prev,
        installedThemeIds: prev.installedThemeIds.includes(themeId)
          ? prev.installedThemeIds
          : [...prev.installedThemeIds, themeId],
      }));
      appendAudit('Installed theme', theme.name);
      showToast(`Installed ${theme.name} in your Theme Library`);
    },
    [activePlan.premiumThemesIncluded, appendAudit, showToast, state.themes, state.unlockedThemeIds],
  );

  const activateTheme = useCallback(
    (themeId: string) => {
      const theme = state.themes.find((t) => t.id === themeId);
      if (!theme) return;
      const unlocked = (state.unlockedThemeIds || []).includes(themeId);
      if (theme.isPremium && !activePlan.premiumThemesIncluded && !unlocked) {
        showToast(`Upgrade to Advanced/Plus or pay via EasyPaisa/JazzCash/Bank to unlock ${theme.name}.`, 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        activeThemeId: themeId,
        installedThemeIds: prev.installedThemeIds.includes(themeId)
          ? prev.installedThemeIds
          : [...prev.installedThemeIds, themeId],
      }));
      appendAudit('Published theme', theme.name);
      showToast(`${theme.name} is now published on your live storefront`);
    },
    [activePlan.premiumThemesIncluded, appendAudit, showToast, state.themes, state.unlockedThemeIds],
  );

  const submitManualPayment = useCallback(
    (input: {
      storeId?: string;
      storeName?: string;
      method: ManualPaymentMethod;
      targetType: ManualPaymentTargetType;
      targetId: string;
      targetLabel: string;
      amountUsd: number;
      transactionId: string;
      senderName: string;
      senderPhone: string;
      receiptImage: string;
    }): ManualPaymentSubmission => {
      const targetStoreId = input.storeId || state.activeStoreId;
      const targetStore =
        state.stores.find((s) => s.id === targetStoreId) || activeStore;
      const rate = (state.platformSettings || INITIAL_PLATFORM_SETTINGS).pkrRate || 278;
      const entry: ManualPaymentSubmission = {
        id: `PAY-${Date.now().toString().slice(-5)}`,
        storeId: targetStoreId,
        storeName: input.storeName || targetStore.name,
        method: input.method,
        targetType: input.targetType,
        targetId: input.targetId,
        targetLabel: input.targetLabel,
        amountUsd: Number(input.amountUsd.toFixed(2)),
        amountPkr: Math.round(input.amountUsd * rate),
        transactionId: input.transactionId.trim(),
        senderName: input.senderName.trim(),
        senderPhone: input.senderPhone.trim(),
        receiptImage: input.receiptImage,
        status: 'Pending',
        submittedAt: new Date().toLocaleString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const methodLabel =
        input.method === 'easypaisa'
          ? 'EasyPaisa'
          : input.method === 'jazzcash'
            ? 'JazzCash'
            : 'Bank Transfer';

      setState((prev) => ({
        ...prev,
        paymentSubmissions: [entry, ...(prev.paymentSubmissions || [])],
        notifications: [
          {
            id: `notif-pay-${Date.now()}`,
            title: `Payment proof submitted (${methodLabel})`,
            detail: `${entry.targetLabel} · TID ${entry.transactionId} — Pending Admin approval`,
            time: 'Just now',
            read: false,
            route: 'super-admin',
          },
          ...prev.notifications,
        ],
      }));
      appendAudit(
        'Submitted manual payment receipt',
        `${entry.id} · ${methodLabel} · ${entry.targetLabel}`,
      );
      showToast('Receipt submitted! Admin approval will unlock this step automatically.');
      return entry;
    },
    [activeStore, appendAudit, showToast, state.activeStoreId, state.platformSettings, state.stores],
  );

  const approveManualPayment = useCallback(
    (submissionId: string, adminNote?: string) => {
      const target = (state.paymentSubmissions || []).find((p) => p.id === submissionId);
      if (!target || target.status === 'Approved') return;

      const reviewedAt = new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const todayShort = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

      setState((prev) => {
        const nextSubmissions = (prev.paymentSubmissions || []).map((p) =>
          p.id === submissionId
            ? {
                ...p,
                status: 'Approved' as const,
                adminNote: adminNote?.trim() || 'Verified & approved by Admin.',
                reviewedAt,
              }
            : p,
        );

        let nextStores = prev.stores;
        let nextInvoices = prev.invoices;
        let nextUnlocked = prev.unlockedThemeIds || [];
        let nextInstalled = prev.installedThemeIds;
        let unlockMessage = `${target.targetLabel} unlocked automatically.`;

        if (target.targetType === 'registration') {
          nextStores = prev.stores.map((s) =>
            s.id === target.storeId
              ? { ...s, status: 'Active' as const, registrationPaid: true }
              : s,
          );
          let matchedInvoice = false;
          nextInvoices = prev.invoices.map((inv) => {
            if (
              !matchedInvoice &&
              inv.storeId === target.storeId &&
              inv.planName.toLowerCase().includes('registration')
            ) {
              matchedInvoice = true;
              return { ...inv, status: 'Paid' as const };
            }
            return inv;
          });
          if (!matchedInvoice) {
            nextInvoices = [
              {
                id: `INV-REG-${Date.now().toString().slice(-4)}`,
                storeId: target.storeId,
                date: todayShort,
                amount: target.amountUsd,
                planName: 'Shop Registration Fee (Approved)',
                status: 'Paid',
              },
              ...nextInvoices,
            ];
          }
          unlockMessage = `Shop "${target.storeName}" registration activated automatically.`;
        } else if (target.targetType === 'plan') {
          const planId = target.targetId as PlanId;
          nextStores = prev.stores.map((s) =>
            s.id === target.storeId
              ? { ...s, planId, status: 'Active' as const }
              : s,
          );
          nextInvoices = [
            {
              id: `INV-${Date.now().toString().slice(-5)}`,
              storeId: target.storeId,
              date: todayShort,
              amount: target.amountUsd,
              planName: `${target.targetLabel} (Paid · ${target.transactionId})`,
              status: 'Paid',
            },
            ...prev.invoices,
          ];
          unlockMessage = `${target.storeName} upgraded & activated automatically.`;
        } else if (target.targetType === 'theme') {
          if (!nextUnlocked.includes(target.targetId)) {
            nextUnlocked = [...nextUnlocked, target.targetId];
          }
          if (!nextInstalled.includes(target.targetId)) {
            nextInstalled = [...nextInstalled, target.targetId];
          }
          unlockMessage = `Theme "${target.targetLabel}" unlocked & installed automatically.`;
        }

        return {
          ...prev,
          paymentSubmissions: nextSubmissions,
          stores: nextStores,
          invoices: nextInvoices,
          unlockedThemeIds: nextUnlocked,
          installedThemeIds: nextInstalled,
          notifications: [
            {
              id: `notif-approved-${Date.now()}`,
              title: `Payment approved: ${target.id}`,
              detail: unlockMessage,
              time: 'Just now',
              read: false,
              route: target.targetType === 'theme' ? 'themes' : 'subscription',
            },
            ...prev.notifications,
          ],
        };
      });

      appendAudit(
        'Approved manual payment & unlocked',
        `${target.id} (${target.targetType}: ${target.targetLabel})`,
        'Super Admin',
      );
      showToast(`Approved ${target.id} — paid feature unlocked automatically.`);
    },
    [appendAudit, showToast, state.paymentSubmissions],
  );

  const rejectManualPayment = useCallback(
    (submissionId: string, adminNote?: string) => {
      const target = (state.paymentSubmissions || []).find((p) => p.id === submissionId);
      if (!target) return;
      const reviewedAt = new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      setState((prev) => ({
        ...prev,
        paymentSubmissions: (prev.paymentSubmissions || []).map((p) =>
          p.id === submissionId
            ? {
                ...p,
                status: 'Rejected',
                adminNote: adminNote?.trim() || 'Receipt could not be verified. Please resubmit.',
                reviewedAt,
              }
            : p,
        ),
        notifications: [
          {
            id: `notif-rejected-${Date.now()}`,
            title: `Payment rejected: ${target.id}`,
            detail: adminNote?.trim() || 'Please verify TID and upload a clearer receipt.',
            time: 'Just now',
            read: false,
            route: target.targetType === 'theme' ? 'themes' : 'subscription',
          },
          ...prev.notifications,
        ],
      }));
      appendAudit('Rejected manual payment', `${target.id} (${target.targetLabel})`, 'Super Admin');
      showToast(`Marked ${target.id} as Rejected`, 'info');
    },
    [appendAudit, showToast, state.paymentSubmissions],
  );

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      setState((prev) => ({
        ...prev,
        platformSettings: {
          ...INITIAL_PLATFORM_SETTINGS,
          ...(prev.platformSettings || {}),
          ...patch,
        },
      }));
      appendAudit('Updated platform settings', 'Support contact & payment accounts', 'Super Admin');
      showToast('Support & payment settings saved');
    },
    [appendAudit, showToast],
  );

  const updateAdIntegrations = useCallback(
    (patch: Partial<AdIntegrationSettings>) => {
      setState((prev) => ({
        ...prev,
        adIntegrations: {
          ...INITIAL_AD_INTEGRATIONS,
          ...(prev.adIntegrations || {}),
          ...patch,
        },
      }));
      showToast('Meta & TikTok ad setup saved');
    },
    [showToast],
  );

  const saveAdCampaign = useCallback(
    (input: Omit<AdCampaign, 'id' | 'storeId' | 'createdAt'>): AdCampaign => {
      const created: AdCampaign = {
        ...input,
        id: `CMP-${Date.now().toString().slice(-5)}`,
        storeId: state.activeStoreId,
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
        }),
      };
      setState((prev) => ({
        ...prev,
        adCampaigns: [created, ...(prev.adCampaigns || [])],
      }));
      appendAudit(
        'Saved ad campaign',
        `${created.platform.toUpperCase()}: ${created.name} ($${created.dailyBudgetUsd}/day)`,
      );
      showToast(`Saved ${created.platform === 'meta' ? 'Meta' : 'TikTok'} campaign "${created.name}"`);
      return created;
    },
    [appendAudit, showToast, state.activeStoreId],
  );

  const updateAdCampaignStatus = useCallback(
    (id: string, status: AdCampaignStatus) => {
      setState((prev) => ({
        ...prev,
        adCampaigns: (prev.adCampaigns || []).map((c) => (c.id === id ? { ...c, status } : c)),
      }));
      showToast(`Campaign status updated to ${status}`);
    },
    [showToast],
  );

  const deleteAdCampaign = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        adCampaigns: (prev.adCampaigns || []).filter((c) => c.id !== id),
      }));
      showToast('Campaign removed', 'info');
    },
    [showToast],
  );

  const openAdStudioForProduct = useCallback(
    (productId: string) => {
      setSelectedAdProductId(productId);
      navigate('marketing');
    },
    [navigate],
  );

  const importThemePackage = useCallback(
    (pkg: {
      name: string;
      category: StoreTheme['category'];
      categoryLabel?: string;
      description?: string;
      accentColor?: string;
      primaryColor?: string;
      fontFamily?: StoreTheme['fontFamily'];
      styleTag?: string;
      tags?: string[];
      version?: string;
      author?: string;
      sections?: StoreSection[];
    }): StoreTheme => {
      const slug = pkg.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const id = `custom-${slug || 'theme'}-${Date.now().toString().slice(-4)}`;
      const catMap: Record<StoreTheme['category'], string> = {
        home: 'Home & Living',
        fashion: 'Fashion & Apparel',
        electronics: 'Electronics & Tech',
        beauty: 'Beauty & Skincare',
      };
      const newTheme: StoreTheme = {
        id,
        name: pkg.name.trim(),
        category: pkg.category,
        categoryLabel: pkg.categoryLabel?.trim() || catMap[pkg.category] || 'Custom Theme',
        tags: pkg.tags && pkg.tags.length > 0 ? pkg.tags.slice(0, 5) : ['Imported', 'Custom', 'Responsive'],
        price: 0,
        isPremium: false,
        description: pkg.description?.trim() || 'Custom imported Sellora theme package ready to customize and publish.',
        accentColor: /^#[0-9a-fA-F]{6}$/.test(pkg.accentColor || '') ? (pkg.accentColor as string) : '#6D28D9',
        primaryColor: /^#[0-9a-fA-F]{6}$/.test(pkg.primaryColor || '') ? (pkg.primaryColor as string) : '#6D28D9',
        fontFamily: pkg.fontFamily || 'Inter',
        styleTag: pkg.styleTag?.trim() || 'Imported Package',
        version: pkg.version?.trim() || '1.0.0',
        author: pkg.author?.trim() || 'Merchant Upload',
        source: 'imported',
      };
      setState((prev) => ({
        ...prev,
        themes: [newTheme, ...prev.themes],
        installedThemeIds: prev.installedThemeIds.includes(id)
          ? prev.installedThemeIds
          : [...prev.installedThemeIds, id],
        ...(pkg.sections && pkg.sections.length > 0 ? { draftSections: pkg.sections } : {}),
      }));
      appendAudit('Imported custom theme', `${newTheme.name} v${newTheme.version}`);
      showToast(`Imported & installed "${newTheme.name}" in your Theme Library`);
      return newTheme;
    },
    [appendAudit, showToast],
  );

  const duplicateTheme = useCallback(
    (themeId: string) => {
      const original = state.themes.find((t) => t.id === themeId);
      if (!original) return;
      const copyId = `${original.id}-copy-${Date.now().toString().slice(-4)}`;
      const copy: StoreTheme = {
        ...original,
        id: copyId,
        name: `${original.name} Copy`,
        isPremium: false,
        price: 0,
        source: 'imported',
        version: original.version || '1.0.0',
        author: 'Merchant Duplicate',
      };
      setState((prev) => ({
        ...prev,
        themes: [copy, ...prev.themes],
        installedThemeIds: [...prev.installedThemeIds, copyId],
      }));
      appendAudit('Duplicated theme', copy.name);
      showToast(`Created editable copy "${copy.name}"`);
    },
    [appendAudit, showToast, state.themes],
  );

  const uninstallTheme = useCallback(
    (themeId: string) => {
      if (themeId === state.activeThemeId) {
        showToast('Publish another theme before uninstalling the active storefront theme.', 'info');
        return;
      }
      const theme = state.themes.find((t) => t.id === themeId);
      setState((prev) => ({
        ...prev,
        installedThemeIds: prev.installedThemeIds.filter((id) => id !== themeId),
      }));
      if (theme) {
        appendAudit('Uninstalled theme', theme.name);
        showToast(`Removed "${theme.name}" from installed themes`, 'info');
      }
    },
    [appendAudit, showToast, state.activeThemeId, state.themes],
  );

  const setDisplayCurrency = useCallback(
    (currency: string) => {
      const info = getCurrencyInfo(currency);
      setState((prev) => ({ ...prev, displayCurrency: info.code }));
      showToast(`Prices switched to ${info.name} (${info.code})`, 'info');
    },
    [showToast],
  );

  const formatMoney = useCallback(
    (amountUsd: number, opts?: { compact?: boolean; decimals?: number }) => {
      return formatCurrencyAmount(amountUsd, state.displayCurrency, opts);
    },
    [state.displayCurrency],
  );

  const toggleCourierEnabled = useCallback(
    (courierId: string) => {
      setState((prev) => ({
        ...prev,
        courierConfigs: prev.courierConfigs.map((c) =>
          c.id === courierId ? { ...c, enabled: !c.enabled } : c,
        ),
      }));
      const found = state.courierConfigs.find((c) => c.id === courierId);
      if (found) {
        appendAudit(found.enabled ? 'Disabled courier' : 'Enabled courier', found.name);
        showToast(`${found.name} ${found.enabled ? 'disabled' : 'enabled in Sandbox mode'}`);
      }
    },
    [appendAudit, showToast, state.courierConfigs],
  );

  const updateCourierConfig = useCallback(
    (courierId: string, patch: Partial<CourierIntegrationConfig>) => {
      setState((prev) => ({
        ...prev,
        courierConfigs: prev.courierConfigs.map((c) =>
          c.id === courierId ? { ...c, ...patch } : c,
        ),
      }));
      showToast('Courier settings saved');
    },
    [showToast],
  );

  const addCourierConfig = useCallback(
    (
      input: Omit<CourierIntegrationConfig, 'id' | 'mode' | 'isCustom'>,
    ): CourierIntegrationConfig => {
      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 20);
      const created: CourierIntegrationConfig = {
        ...input,
        id: `${slug || 'courier'}-${Date.now().toString().slice(-4)}`,
        mode: 'sandbox',
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        courierConfigs: [created, ...prev.courierConfigs],
      }));
      appendAudit('Added custom courier', `${created.name} (${created.country || 'GLOBAL'})`);
      showToast(`${created.name} added in Sandbox mode`);
      return created;
    },
    [appendAudit, showToast],
  );

  const deleteCourierConfig = useCallback(
    (courierId: string) => {
      const found = state.courierConfigs.find((c) => c.id === courierId);
      setState((prev) => ({
        ...prev,
        courierConfigs: prev.courierConfigs.filter((c) => c.id !== courierId),
      }));
      if (found) {
        appendAudit('Removed courier', found.name);
        showToast(`${found.name} removed`);
      }
    },
    [appendAudit, showToast, state.courierConfigs],
  );

  const addShipmentBooking = useCallback(
    (booking: Omit<ShipmentBooking, 'id' | 'storeId' | 'bookedAt'>): ShipmentBooking => {
      const created: ShipmentBooking = {
        ...booking,
        id: `SHP-${Date.now().toString().slice(-4)}`,
        storeId: state.activeStoreId,
        bookedAt: new Date().toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setState((prev) => ({
        ...prev,
        shipments: [created, ...prev.shipments],
        orders: prev.orders.map((o) =>
          o.id === booking.orderId
            ? {
                ...o,
                courier: booking.courierName,
                trackingNumber: booking.trackingNumber,
                status: o.status === 'New' || o.status === 'Confirmed' ? 'Shipped' : o.status,
              }
            : o,
        ),
      }));
      appendAudit('Booked courier consignment', `${booking.courierName} · ${booking.trackingNumber}`);
      showToast(`Consignment booked: ${booking.trackingNumber}`);
      return created;
    },
    [appendAudit, showToast, state.activeStoreId],
  );

  const updateShipmentStatus = useCallback(
    (shipmentId: string, status: ShipmentBooking['status']) => {
      setState((prev) => ({
        ...prev,
        shipments: prev.shipments.map((s) => (s.id === shipmentId ? { ...s, status } : s)),
      }));
      showToast(`Shipment ${shipmentId} marked ${status}`);
    },
    [showToast],
  );

  const toggleDropshipConnected = useCallback(
    (providerId: string) => {
      const found = (state.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS).find(
        (p) => p.id === providerId,
      );
      setState((prev) => ({
        ...prev,
        dropshipProviders: (prev.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS).map((p) =>
          p.id === providerId ? { ...p, connected: !p.connected } : p,
        ),
      }));
      if (found) {
        appendAudit(
          found.connected ? 'Disconnected dropship platform' : 'Connected dropship platform',
          found.name,
        );
        showToast(
          `${found.name} ${found.connected ? 'disconnected' : 'connected in Sandbox mode'}`,
        );
      }
    },
    [appendAudit, showToast, state.dropshipProviders],
  );

  const updateDropshipProvider = useCallback(
    (providerId: string, patch: Partial<DropshipPlatformConfig>) => {
      setState((prev) => ({
        ...prev,
        dropshipProviders: (prev.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS).map((p) =>
          p.id === providerId ? { ...p, ...patch } : p,
        ),
      }));
      showToast('Dropshipping sync settings saved');
    },
    [showToast],
  );

  const addDropshipProvider = useCallback(
    (
      input: Omit<DropshipPlatformConfig, 'id' | 'mode' | 'syncedProductsCount' | 'isCustom'>,
    ): DropshipPlatformConfig => {
      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 20);
      const created: DropshipPlatformConfig = {
        ...input,
        id: `${slug || 'supplier'}-${Date.now().toString().slice(-4)}`,
        mode: 'sandbox',
        syncedProductsCount: 0,
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        dropshipProviders: [created, ...(prev.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS)],
      }));
      appendAudit('Added custom dropship supplier', created.name);
      showToast(`${created.name} added in Sandbox mode`);
      return created;
    },
    [appendAudit, showToast],
  );

  const deleteDropshipProvider = useCallback(
    (providerId: string) => {
      const found = (state.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS).find(
        (p) => p.id === providerId,
      );
      setState((prev) => ({
        ...prev,
        dropshipProviders: (prev.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS).filter(
          (p) => p.id !== providerId,
        ),
      }));
      if (found) {
        appendAudit('Removed dropship supplier', found.name);
        showToast(`${found.name} removed`);
      }
    },
    [appendAudit, showToast, state.dropshipProviders],
  );

  const recordDropshipSyncLog = useCallback((log: Omit<DropshipSyncLog, 'id' | 'timestamp'>) => {
    const ts = new Date().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const entry: DropshipSyncLog = {
      ...log,
      id: `SYN-${Date.now().toString().slice(-5)}`,
      timestamp: ts,
    };
    setState((prev) => ({
      ...prev,
      dropshipLogs: [entry, ...(prev.dropshipLogs || [])].slice(0, 60),
      dropshipProviders: (prev.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS).map((p) =>
        p.id === log.providerId ? { ...p, lastSyncedAt: ts } : p,
      ),
    }));
  }, []);

  const addSupplierForward = useCallback(
    (input: Omit<SupplierOrderForward, 'id' | 'forwardedAt'>): SupplierOrderForward => {
      const created: SupplierOrderForward = {
        ...input,
        id: `FWD-${Date.now().toString().slice(-5)}`,
        forwardedAt: new Date().toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setState((prev) => ({
        ...prev,
        supplierForwards: [created, ...(prev.supplierForwards || [])],
      }));
      appendAudit('Forwarded order to supplier', `${created.orderId} → ${created.providerName}`);
      return created;
    },
    [appendAudit],
  );

  const updateSupplierForwardStatus = useCallback(
    (id: string, status: SupplierOrderForward['status']) => {
      setState((prev) => ({
        ...prev,
        supplierForwards: (prev.supplierForwards || []).map((f) =>
          f.id === id ? { ...f, status } : f,
        ),
      }));
      showToast(`Supplier forward ${id} marked ${status}`);
    },
    [showToast],
  );

  const addProduct = useCallback(
    (input: Omit<Product, 'id' | 'sold' | 'storeId' | 'status'> & { status?: Product['status'] }) => {
      if (state.products.length >= activePlan.productLimit) {
        showToast(
          `Product limit (${activePlan.productLimit}) reached on ${activePlan.name} plan.`,
          'info',
        );
        return false;
      }
      const status: Product['status'] =
        input.status === 'Draft' ? 'Draft' : input.stock <= 12 ? 'Low stock' : 'Published';
      const newProduct: Product = {
        ...input,
        id: `prod-${Date.now()}`,
        storeId: state.activeStoreId,
        sold: 0,
        status,
      };
      setState((prev) => ({ ...prev, products: [newProduct, ...prev.products] }));
      appendAudit('Created product', newProduct.title);
      showToast(`Added "${newProduct.title}" to catalog`);
      return true;
    },
    [activePlan.name, activePlan.productLimit, appendAudit, showToast, state.activeStoreId, state.products.length],
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      showToast('Product updated');
    },
    [showToast],
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, products: prev.products.filter((p) => p.id !== id) }));
      showToast('Product removed', 'info');
    },
    [showToast],
  );

  const importProductsCsv = useCallback(
    (rows: Omit<Product, 'id' | 'sold' | 'storeId'>[]) => {
      const added: Product[] = rows.map((r, i) => ({
        ...r,
        id: `prod-csv-${Date.now()}-${i}`,
        storeId: state.activeStoreId,
        sold: 0,
      }));
      setState((prev) => ({ ...prev, products: [...added, ...prev.products] }));
      showToast(`Imported ${added.length} product(s) from CSV`);
    },
    [showToast, state.activeStoreId],
  );

  const updateProductStock = useCallback((productId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== productId) return p;
        const nextStock = Math.max(0, p.stock + delta);
        return {
          ...p,
          stock: nextStock,
          status: p.status === 'Draft' ? 'Draft' : nextStock <= 12 ? 'Low stock' : 'Published',
        };
      }),
    }));
  }, []);

  const addCollection = useCallback(
    (col: Omit<Collection, 'id' | 'storeId'>) => {
      setState((prev) => ({
        ...prev,
        collections: [{ ...col, id: `col-${Date.now()}`, storeId: prev.activeStoreId }, ...prev.collections],
      }));
      showToast(`Collection "${col.title}" created`);
    },
    [showToast],
  );

  const deleteCollection = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, collections: prev.collections.filter((c) => c.id !== id) }));
      showToast('Collection deleted', 'info');
    },
    [showToast],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
      appendAudit('Updated order status', `${orderId} -> ${status}`);
      showToast(`Order ${orderId} updated to ${status}`);
    },
    [appendAudit, showToast],
  );

  const updateOrderTracking = useCallback(
    (orderId: string, courier: string, trackingNumber: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, courier, trackingNumber, status: 'Shipped' } : o,
        ),
      }));
      showToast(`Tracking saved for ${orderId}`);
    },
    [showToast],
  );

  const addOrderRefund = useCallback(
    (orderId: string, amount: number, reason: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: 'Refunded',
                status: 'Returned',
                refunds: [
                  {
                    id: `REF-${Date.now().toString().slice(-3)}`,
                    amount,
                    reason,
                    date: 'Dec 28, 2026',
                    status: 'Pending',
                  },
                  ...(o.refunds || []),
                ],
              }
            : o,
        ),
      }));
      showToast(`Refund record logged for ${orderId}`);
    },
    [showToast],
  );

  const fulfillOrder = useCallback(
    (orderId: string) => updateOrderStatus(orderId, 'Delivered'),
    [updateOrderStatus],
  );

  const fulfillAllPending = useCallback(() => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.status === 'New' || o.status === 'Confirmed' || o.status === 'Processing'
          ? { ...o, status: 'Shipped' }
          : o,
      ),
    }));
    showToast('Pending orders moved to Shipped');
  }, [showToast]);

  const savePage = useCallback(
    (input: Omit<StorePageItem, 'id' | 'storeId' | 'updatedAt'> & { id?: string }) => {
      setState((prev) => {
        if (input.id) {
          return {
            ...prev,
            pages: prev.pages.map((p) =>
              p.id === input.id ? { ...p, ...input, updatedAt: 'Dec 28, 2026' } : p,
            ),
          };
        }
        return {
          ...prev,
          pages: [
            {
              ...input,
              id: `pg-${Date.now()}`,
              storeId: prev.activeStoreId,
              updatedAt: 'Dec 28, 2026',
            },
            ...prev.pages,
          ],
        };
      });
      showToast('Page saved');
    },
    [showToast],
  );

  const deletePage = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, pages: prev.pages.filter((p) => p.id !== id) }));
      showToast('Page deleted', 'info');
    },
    [showToast],
  );

  const addNavLink = useCallback(
    (link: Omit<NavLinkItem, 'id'>) => {
      setState((prev) => ({
        ...prev,
        navLinks: [...prev.navLinks, { ...link, id: `nav-${Date.now()}` }],
      }));
      showToast('Navigation link added');
    },
    [showToast],
  );

  const deleteNavLink = useCallback((id: string) => {
    setState((prev) => ({ ...prev, navLinks: prev.navLinks.filter((n) => n.id !== id) }));
  }, []);

  const addDiscount = useCallback(
    (d: Omit<DiscountCoupon, 'id' | 'usedCount'>) => {
      setState((prev) => ({
        ...prev,
        discounts: [{ ...d, id: `disc-${Date.now()}`, usedCount: 0 }, ...prev.discounts],
      }));
      showToast(`Coupon ${d.code} created`);
    },
    [showToast],
  );

  const toggleDiscount = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      discounts: prev.discounts.map((d) => (d.id === id ? { ...d, active: !d.active } : d)),
    }));
  }, []);

  const deleteDiscount = useCallback((id: string) => {
    setState((prev) => ({ ...prev, discounts: prev.discounts.filter((d) => d.id !== id) }));
  }, []);

  const addShippingZone = useCallback(
    (z: Omit<ShippingZone, 'id'>) => {
      setState((prev) => ({
        ...prev,
        shippingZones: [...prev.shippingZones, { ...z, id: `zone-${Date.now()}` }],
      }));
      showToast(`Shipping zone "${z.name}" added`);
    },
    [showToast],
  );

  const deleteShippingZone = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shippingZones: prev.shippingZones.filter((z) => z.id !== id),
    }));
  }, []);

  const addCustomDomain = useCallback(
    (record: Omit<DomainRecord, 'id' | 'storeId'>) => {
      setState((prev) => ({
        ...prev,
        domains: [{ ...record, id: `dom-${Date.now()}`, storeId: prev.activeStoreId }, ...prev.domains],
      }));
      appendAudit('Added custom domain', record.hostname);
      showToast(`Added ${record.hostname} (pending DNS verification)`);
    },
    [appendAudit, showToast],
  );

  const removeDomain = useCallback((id: string) => {
    setState((prev) => ({ ...prev, domains: prev.domains.filter((d) => d.id !== id) }));
  }, []);

  const inviteStaff = useCallback(
    (name: string, email: string, role: StaffMember['role']) => {
      if (state.staff.length >= activePlan.staffLimit) {
        showToast(`Staff limit (${activePlan.staffLimit}) reached on ${activePlan.name} plan.`, 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        staff: [...prev.staff, { id: `st-${Date.now()}`, name, email, role, status: 'Invited' }],
      }));
      showToast(`Invitation recorded for ${email}`);
    },
    [activePlan.name, activePlan.staffLimit, showToast, state.staff.length],
  );

  const removeStaff = useCallback((id: string) => {
    setState((prev) => ({ ...prev, staff: prev.staff.filter((s) => s.id !== id) }));
  }, []);

  const createTicket = useCallback(
    (subject: string, message: string, priority: SupportTicket['priority']) => {
      const ticket: SupportTicket = {
        id: `TKT-${Date.now().toString().slice(-4)}`,
        storeId: state.activeStoreId,
        storeName: activeStore.name,
        subject,
        message,
        priority,
        status: 'Open',
        createdAt: 'Dec 28, 2026',
      };
      setState((prev) => ({ ...prev, tickets: [ticket, ...prev.tickets] }));
      showToast(`Support ticket ${ticket.id} submitted`);
    },
    [activeStore.name, showToast, state.activeStoreId],
  );

  const updateTicket = useCallback(
    (id: string, status: SupportTicket['status'], reply?: string) => {
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === id ? { ...t, status, ...(reply !== undefined ? { reply } : {}) } : t,
        ),
      }));
      showToast(`Ticket ${id} updated`);
    },
    [showToast],
  );

  const updateBrandTokens = useCallback((patch: Partial<StoreBrandTokens>) => {
    setState((prev) => ({ ...prev, brandTokens: { ...prev.brandTokens, ...patch } }));
  }, []);

  const updateDraftSections = useCallback((next: StoreSection[], recordHistory = true) => {
    setState((prev) => {
      if (recordHistory) {
        setHistoryPast((past) => [...past.slice(-24), prev.draftSections]);
        setHistoryFuture([]);
      }
      return { ...prev, draftSections: next };
    });
  }, []);

  const undoDraft = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setState((curr) => {
        setHistoryFuture((future) => [curr.draftSections, ...future]);
        return { ...curr, draftSections: previous };
      });
      return past.slice(0, -1);
    });
  }, []);

  const redoDraft = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setState((curr) => {
        setHistoryPast((past) => [...past, curr.draftSections]);
        return { ...curr, draftSections: next };
      });
      return future.slice(1);
    });
  }, []);

  const saveDraft = useCallback(() => {
    showToast('Draft saved locally');
  }, [showToast]);

  const publishDraft = useCallback(() => {
    setState((prev) => {
      const version: BuilderVersion = {
        id: `ver-${Date.now()}`,
        label: `Published v${prev.builderVersions.length + 1}`,
        timestamp: new Date().toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        sections: prev.draftSections,
        brand: prev.brandTokens,
      };
      return {
        ...prev,
        publishedSections: prev.draftSections,
        publishedBrandTokens: prev.brandTokens,
        builderVersions: [version, ...prev.builderVersions].slice(0, 12),
      };
    });
    appendAudit('Published storefront revision', activeStore.domain);
    showToast('Storefront changes published live');
  }, [activeStore.domain, appendAudit, showToast]);

  const restoreBuilderVersion = useCallback(
    (versionId: string) => {
      const ver = state.builderVersions.find((v) => v.id === versionId);
      if (!ver) return;
      setState((prev) => ({
        ...prev,
        draftSections: ver.sections,
        brandTokens: ver.brand,
      }));
      showToast(`Restored ${ver.label} to editor draft`);
    },
    [showToast, state.builderVersions],
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      setState((prev) => {
        const exists = prev.wishlist.includes(productId);
        return {
          ...prev,
          wishlist: exists
            ? prev.wishlist.filter((id) => id !== productId)
            : [...prev.wishlist, productId],
        };
      });
    },
    [],
  );

  const addToCart = useCallback(
    (productId: string, qty = 1, variant?: string) => {
      const product = state.products.find((p) => p.id === productId);
      setState((prev) => {
        const existing = prev.cart.find((item) => item.productId === productId);
        const nextCart = existing
          ? prev.cart.map((item) =>
              item.productId === productId ? { ...item, qty: item.qty + qty, variant: variant || item.variant } : item,
            )
          : [...prev.cart, { productId, qty, variant }];
        return { ...prev, cart: nextCart };
      });
      if (product) showToast(`Added ${product.title} to bag`);
    },
    [showToast, state.products],
  );

  const updateCartQty = useCallback((productId: string, qty: number) => {
    setState((prev) => ({
      ...prev,
      cart:
        qty <= 0
          ? prev.cart.filter((i) => i.productId !== productId)
          : prev.cart.map((i) => (i.productId === productId ? { ...i, qty } : i)),
    }));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setState((prev) => ({ ...prev, cart: prev.cart.filter((i) => i.productId !== productId) }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const placeOrder = useCallback(
    (input: {
      customerName: string;
      customerEmail: string;
      customerPhone?: string;
      customerCity?: string;
      customerAddress?: string;
      paymentProvider: PaymentProviderId;
      paymentReference?: string;
      paymentStatus: Order['paymentStatus'];
      discountAmount?: number;
      couponCode?: string;
      shippingCost?: number;
    }): Order => {
      const orderNum = 4822 + state.orders.length;
      const items = state.cart
        .map((c) => {
          const prod = state.products.find((p) => p.id === c.productId);
          if (!prod) return null;
          return {
            productId: prod.id,
            title: prod.title,
            qty: c.qty,
            price: prod.salePrice ?? prod.price,
            variant: c.variant,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const discount = input.discountAmount || 0;
      const shipping = input.shippingCost || 0;
      const total = Math.max(0, subtotal - discount + shipping);

      const newOrder: Order = {
        id: `#SL-${orderNum}`,
        storeId: state.activeStoreId,
        customer: input.customerName.trim() || 'Guest Customer',
        email: input.customerEmail.trim() || 'guest@example.com',
        customerPhone: input.customerPhone?.trim() || undefined,
        customerCity: input.customerCity?.trim() || undefined,
        customerAddress: input.customerAddress?.trim() || undefined,
        date: 'Dec 28, 2026',
        items,
        subtotal,
        discount,
        shipping,
        total,
        couponCode: input.couponCode,
        status: 'New',
        paymentProvider: input.paymentProvider,
        paymentStatus: input.paymentStatus,
        paymentReference: input.paymentReference,
        channel: 'Online Store',
      };

      setState((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        cart: [],
        discounts: input.couponCode
          ? prev.discounts.map((d) =>
              d.code === input.couponCode ? { ...d, usedCount: d.usedCount + 1 } : d,
            )
          : prev.discounts,
        products: prev.products.map((p) => {
          const line = items.find((i) => i.productId === p.id);
          if (!line) return p;
          const nextStock = Math.max(0, p.stock - line.qty);
          return {
            ...p,
            stock: nextStock,
            sold: p.sold + line.qty,
            status: nextStock <= 12 ? 'Low stock' : p.status,
          };
        }),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `New order ${newOrder.id}`,
            detail: `${newOrder.customer} · $${total.toFixed(2)} (${input.paymentStatus})`,
            time: 'Just now',
            read: false,
            route: 'orders',
          },
          ...prev.notifications,
        ],
      }));

      appendAudit('Order created', `${newOrder.id} (${input.paymentProvider})`);
      return newOrder;
    },
    [appendAudit, state.activeStoreId, state.cart, state.orders.length, state.products],
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const activeTheme = useMemo(
    () => state.themes.find((t) => t.id === state.activeThemeId) || state.themes[0],
    [state.activeThemeId, state.themes],
  );

  const unfulfilledCount = useMemo(
    () =>
      state.orders.filter(
        (o) => o.status === 'New' || o.status === 'Confirmed' || o.status === 'Processing',
      ).length,
    [state.orders],
  );

  const cartCount = useMemo(() => state.cart.reduce((sum, i) => sum + i.qty, 0), [state.cart]);
  const cartSubtotal = useMemo(
    () =>
      state.cart.reduce((sum, item) => {
        const prod = state.products.find((p) => p.id === item.productId);
        return sum + (prod ? (prod.salePrice ?? prod.price) * item.qty : 0);
      }, 0),
    [state.cart, state.products],
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  );

  const isSuperAdmin = useMemo(
    () => Boolean(authUser?.emailVerified && authUser.email === SUPER_ADMIN_EMAIL),
    [authUser],
  );

  const value: SelloraContextValue = {
    route,
    navigate,
    authUser,
    authReady,
    isSuperAdmin,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendResetEmail,
    signOutUser,
    stores: state.stores,
    activeStore,
    setActiveStoreId,
    createStoreOnboarding,
    registerCustomer,
    toggleStoreStatus,
    plans: state.plans,
    updatePlanPrice,
    changeStorePlan,
    globalSearch,
    setGlobalSearch,
    themes: state.themes,
    updateThemePricing,
    updateTheme,
    resetThemeToDefault,
    activeThemeId: state.activeThemeId,
    installedThemeIds: state.installedThemeIds,
    activeTheme,
    canUseTheme,
    installTheme,
    activateTheme,
    importThemePackage,
    duplicateTheme,
    uninstallTheme,
    launchCountries: state.launchCountries || INITIAL_LAUNCH_COUNTRIES,
    setCountryLaunchStatus,
    addLaunchCountry,
    removeLaunchCountry,
    shopReviews: state.shopReviews || INITIAL_SHOP_REVIEWS,
    addShopReview,
    toggleShopReviewStatus,
    deleteShopReview,
    paymentSubmissions: state.paymentSubmissions || INITIAL_PAYMENT_SUBMISSIONS,
    unlockedThemeIds: state.unlockedThemeIds || [],
    platformSettings: state.platformSettings || INITIAL_PLATFORM_SETTINGS,
    submitManualPayment,
    approveManualPayment,
    rejectManualPayment,
    updatePlatformSettings,
    adIntegrations: state.adIntegrations || INITIAL_AD_INTEGRATIONS,
    adCampaigns: state.adCampaigns || INITIAL_AD_CAMPAIGNS,
    updateAdIntegrations,
    saveAdCampaign,
    updateAdCampaignStatus,
    deleteAdCampaign,
    selectedAdProductId,
    setSelectedAdProductId,
    openAdStudioForProduct,
    displayCurrency: state.displayCurrency || 'USD',
    setDisplayCurrency,
    formatMoney,
    courierConfigs: state.courierConfigs || DEFAULT_COURIER_CONFIGS,
    toggleCourierEnabled,
    updateCourierConfig,
    addCourierConfig,
    deleteCourierConfig,
    shipments: state.shipments || DEFAULT_SHIPMENTS,
    addShipmentBooking,
    updateShipmentStatus,
    dropshipProviders: state.dropshipProviders || DEFAULT_DROPSHIP_PROVIDERS,
    dropshipLogs: state.dropshipLogs || [],
    supplierForwards: state.supplierForwards || [],
    toggleDropshipConnected,
    updateDropshipProvider,
    addDropshipProvider,
    deleteDropshipProvider,
    recordDropshipSyncLog,
    addSupplierForward,
    updateSupplierForwardStatus,
    products: state.products,
    addProduct,
    updateProduct,
    deleteProduct,
    importProductsCsv,
    updateProductStock,
    collections: state.collections,
    addCollection,
    deleteCollection,
    orders: state.orders,
    unfulfilledCount,
    updateOrderStatus,
    updateOrderTracking,
    addOrderRefund,
    fulfillOrder,
    fulfillAllPending,
    customers: state.customers,
    pages: state.pages,
    savePage,
    deletePage,
    navLinks: state.navLinks,
    addNavLink,
    deleteNavLink,
    discounts: state.discounts,
    addDiscount,
    toggleDiscount,
    deleteDiscount,
    shippingZones: state.shippingZones,
    addShippingZone,
    deleteShippingZone,
    domains: state.domains,
    addCustomDomain,
    removeDomain,
    staff: state.staff,
    inviteStaff,
    removeStaff,
    invoices: state.invoices,
    tickets: state.tickets,
    createTicket,
    updateTicket,
    auditLogs: state.auditLogs,
    publishedSections: state.publishedSections,
    draftSections: state.draftSections,
    brandTokens: state.brandTokens,
    publishedBrandTokens: state.publishedBrandTokens,
    updateBrandTokens,
    builderVersions: state.builderVersions,
    restoreBuilderVersion,
    updateDraftSections,
    canUndo: historyPast.length > 0,
    canRedo: historyFuture.length > 0,
    undoDraft,
    redoDraft,
    saveDraft,
    publishDraft,
    cart: state.cart,
    cartCount,
    cartSubtotal,
    wishlist: state.wishlist,
    toggleWishlist,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    notifications: state.notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    addProductModalOpen,
    setAddProductModalOpen,
    editingProduct,
    setEditingProduct,
    showToast,
  };

  return (
    <SelloraContext.Provider value={value}>
      {children}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </SelloraContext.Provider>
  );
}

export function useSellora() {
  const ctx = useContext(SelloraContext);
  if (!ctx) throw new Error('useSellora must be used inside SelloraProvider');
  return ctx;
}
