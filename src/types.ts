export type AppRoute =
  | 'home'
  | 'login'
  | 'signup'
  | 'shop-login'
  | 'shop-register'
  | 'reset-password'
  | 'onboarding'
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'collections'
  | 'inventory'
  | 'customers'
  | 'themes'
  | 'builder'
  | 'pages'
  | 'navigation'
  | 'discounts'
  | 'marketing'
  | 'analytics'
  | 'payments'
  | 'shipping'
  | 'dropshipping'
  | 'domains'
  | 'staff'
  | 'subscription'
  | 'settings'
  | 'support'
  | 'storefront'
  | 'mobile'
  | 'super-admin';

export type OrderStatus =
  | 'New'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentProviderId =
  | 'cod'
  | 'easypaisa'
  | 'jazzcash'
  | 'bank_transfer'
  | 'paypal'
  | 'stripe';

export type ManualPaymentMethod = 'easypaisa' | 'jazzcash' | 'bank_transfer';
export type ManualPaymentTargetType = 'registration' | 'plan' | 'theme';
export type ManualPaymentStatus = 'Pending' | 'Approved' | 'Rejected';

export interface ManualPaymentSubmission {
  id: string;
  storeId: string;
  storeName: string;
  method: ManualPaymentMethod;
  targetType: ManualPaymentTargetType;
  targetId: string;
  targetLabel: string;
  amountUsd: number;
  amountPkr: number;
  transactionId: string;
  senderName: string;
  senderPhone: string;
  receiptImage: string;
  status: ManualPaymentStatus;
  adminNote?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface PlatformSettings {
  supportPhone: string;
  supportWhatsApp: string;
  supportEmail: string;
  easypaisaNumber: string;
  easypaisaTitle: string;
  jazzcashNumber: string;
  jazzcashTitle: string;
  bankName: string;
  bankAccountTitle: string;
  bankAccountNumber: string;
  bankIban: string;
  pkrRate: number;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  stock: number;
  price?: number;
}

export interface Product {
  id: string;
  storeId: string;
  title: string;
  subtitle: string;
  category: 'Objects' | 'Lighting' | 'Textiles' | 'Tableware' | string;
  collectionId?: string;
  sku: string;
  barcode?: string;
  price: number;
  salePrice?: number;
  stock: number;
  sold: number;
  status: 'Published' | 'Draft' | 'Low stock';
  image: string;
  videoUrl?: string;
  description: string;
  seoTitle?: string;
  seoDescription?: string;
  variants?: ProductVariant[];
}

export interface Collection {
  id: string;
  storeId: string;
  title: string;
  slug: string;
  description: string;
  image?: string;
  featured: boolean;
}

export interface RefundRecord {
  id: string;
  amount: number;
  reason: string;
  date: string;
  status: 'Pending' | 'Processed';
}

export interface Order {
  id: string;
  storeId: string;
  customer: string;
  email: string;
  customerPhone?: string;
  customerCity?: string;
  customerAddress?: string;
  date: string;
  items: { productId: string; title: string; qty: number; price: number; variant?: string }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode?: string;
  status: OrderStatus;
  paymentProvider: PaymentProviderId;
  paymentStatus: 'Pending' | 'Sandbox Pending' | 'Paid' | 'Refunded';
  paymentReference?: string;
  trackingNumber?: string;
  courier?: string;
  channel: 'Online Store' | 'Mobile App' | 'POS';
  refunds?: RefundRecord[];
}

export interface Customer {
  id: string;
  storeId: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  location: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderDate: string;
  segment: 'VIP' | 'Returning' | 'New';
}

export type ThemeCategory = 'all' | 'home' | 'fashion' | 'electronics' | 'beauty';

export type ThemeTier = 'free' | 'essential' | 'growth' | 'signature';

export interface StoreTheme {
  id: string;
  name: string;
  category: Exclude<ThemeCategory, 'all'>;
  categoryLabel: string;
  tags: string[];
  price: number;
  isPremium: boolean;
  tier?: ThemeTier;
  description: string;
  image?: string;
  accentColor: string;
  styleTag: string;
  version?: string;
  author?: string;
  source?: 'builtin' | 'imported';
  fontFamily?: 'Inter' | 'Plus Jakarta Sans' | 'DM Sans' | 'Georgia';
  primaryColor?: string;
}

export type SectionType =
  | 'announcement'
  | 'hero'
  | 'featured_collection'
  | 'product_grid'
  | 'image_text'
  | 'testimonials'
  | 'video'
  | 'newsletter';

export interface StoreSection {
  id: string;
  type: SectionType;
  label: string;
  visible: boolean;
  settings: {
    announcementText?: string;
    heading?: string;
    subheading?: string;
    badge?: string;
    buttonLabel?: string;
    alignment?: 'left' | 'center' | 'right';
    scrimOpacity?: number;
    columns?: 3 | 4;
    image?: string;
    videoUrl?: string;
    body?: string;
  };
}

export interface StoreBrandTokens {
  logoText: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: 'Inter' | 'Plus Jakarta Sans' | 'Georgia';
  footerNote: string;
}

export interface BuilderVersion {
  id: string;
  label: string;
  timestamp: string;
  sections: StoreSection[];
  brand: StoreBrandTokens;
}

export interface StorePageItem {
  id: string;
  storeId: string;
  title: string;
  slug: string;
  body: string;
  published: boolean;
  updatedAt: string;
}

export interface NavLinkItem {
  id: string;
  location: 'header' | 'footer';
  label: string;
  url: string;
}

export interface DiscountCoupon {
  id: string;
  storeId: string | null; // null = platform coupon (Super Admin)
  code: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  minSpend: number;
  usageLimit: number;
  usedCount: number;
  active: boolean;
}

export interface ShippingZone {
  id: string;
  name: string;
  regions: string;
  flatRate: number;
  freeThreshold: number;
  courier: string;
}

export type CourierMarket = 'PK' | 'US' | 'UK' | 'UAE' | 'CA' | 'GLOBAL';

export interface CourierIntegrationConfig {
  id: string;
  name: string;
  country?: CourierMarket;
  region: string;
  enabled: boolean;
  mode: 'sandbox' | 'live';
  accountCode: string;
  pickupCity: string;
  codFeePkr: number;
  baseRatePkr: number;
  perKgPkr: number;
  slaDays: string;
  trackingTemplate: string;
  envHint: string;
  isCustom?: boolean;
}

export interface ShipmentBooking {
  id: string;
  orderId: string;
  storeId: string;
  courierId: string;
  courierName: string;
  trackingNumber: string;
  consigneeName: string;
  consigneeEmail?: string;
  consigneePhone?: string;
  consigneeAddress?: string;
  city: string;
  codAmountPkr: number;
  shippingFeePkr: number;
  weightKg: number;
  bookedAt: string;
  mode: 'sandbox' | 'live';
  status: 'Booked' | 'Picked Up' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'Returned';
}

export type DropshipRegion = 'GLOBAL' | 'GCC';
export type DropshipSyncInterval = '15m' | '1h' | '6h' | '24h';

export interface DropshipPlatformConfig {
  id: string;
  name: string;
  region: DropshipRegion;
  tagline: string;
  connected: boolean;
  mode: 'sandbox' | 'live';
  sellerAccountId: string;
  autoSyncEnabled: boolean;
  autoSyncPrice: boolean;
  autoSyncInventory: boolean;
  autoForwardOrders: boolean;
  syncInterval: DropshipSyncInterval;
  defaultMarkupPercent: number;
  syncedProductsCount: number;
  lastSyncedAt?: string;
  envHint: string;
  supportsCod: boolean;
  isCustom?: boolean;
}

export interface DropshipCatalogItem {
  id: string;
  providerId: string;
  providerName: string;
  sku: string;
  title: string;
  category: string;
  supplierCostUsd: number;
  stock: number;
  image: string;
  description: string;
  shippingEta: string;
  codAvailable: boolean;
}

export interface DropshipSyncLog {
  id: string;
  providerId: string;
  providerName: string;
  trigger: 'manual' | 'auto';
  mode: 'sandbox' | 'live';
  itemsChecked: number;
  pricesUpdated: number;
  stockRefreshed: number;
  timestamp: string;
  notice: string;
}

export interface SupplierOrderForward {
  id: string;
  orderId: string;
  providerId: string;
  providerName: string;
  supplierRef: string;
  customerName: string;
  city: string;
  mode: 'sandbox' | 'live';
  status: 'Queued' | 'Forwarded' | 'Processing' | 'Dispatched';
  forwardedAt: string;
}

export interface DomainRecord {
  id: string;
  storeId: string;
  hostname: string;
  isPrimary: boolean;
  isCustom: boolean;
  status: 'active' | 'pending_dns' | 'failed';
  sslStatus: 'active' | 'pending';
  records?: { type: string; host: string; value: string }[];
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Fulfillment' | 'Marketing';
  status: 'Active' | 'Invited';
}

export type PlanId = 'free' | 'starter' | 'business' | 'pro';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  productLimit: number;
  staffLimit: number;
  premiumThemesIncluded: boolean;
  customDomainIncluded: boolean;
  trialDays: number;
  tagline?: string;
  promoPrice?: number;
  promoMonths?: number;
  creditsValue?: string;
  features: string[];
}

export interface InvoiceRecord {
  id: string;
  storeId: string;
  date: string;
  amount: number;
  planName: string;
  status: 'Paid' | 'Trial' | 'Open';
}

export interface SupportTicket {
  id: string;
  storeId: string;
  storeName: string;
  subject: string;
  message: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved';
  createdAt: string;
  reply?: string;
}

export interface AuditLogItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface CartItem {
  productId: string;
  qty: number;
  variant?: string;
}

export interface StoreProfile {
  id: string;
  name: string;
  subdomain: string;
  domain: string;
  category: string;
  country: string;
  city?: string;
  address?: string;
  currency: string;
  planId: PlanId;
  status: 'Active' | 'Trial' | 'Suspended';
  ownerEmail: string;
  ownerName?: string;
  phone?: string;
  revenueMultiplier: number;
  ordersCountBaseline: number;
  gmvBaseline: number;
  registrationPaid?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  route: AppRoute;
}

export type LaunchCountryStatus = 'online' | 'offline' | 'beta';

export interface LaunchCountry {
  code: string;
  name: string;
  currency: string;
  region: string;
  status: LaunchCountryStatus;
  cities: string[];
}

export interface ShopReview {
  id: string;
  storeId: string;
  productId?: string;
  productTitle?: string;
  customerName: string;
  rating: number;
  title?: string;
  comment: string;
  images: string[];
  verifiedBuyer: boolean;
  status: 'Published' | 'Hidden';
  createdAt: string;
}

export type AdPlatform = 'meta' | 'tiktok' | 'both';
export type AdObjective = 'sales' | 'traffic' | 'awareness' | 'cod_leads';
export type AdCampaignStatus = 'Draft' | 'Ready' | 'Active (Sandbox)' | 'Paused';

export interface AdVideoScene {
  scene: string;
  timing: string;
  visualPrompt: string;
  voiceover: string;
  onScreenText: string;
}

export interface AdCreativeResult {
  campaignName: string;
  hook: string;
  primaryText: string;
  headline: string;
  description: string;
  cta: string;
  hashtags: string[];
  visualPrompt: string;
  videoStoryboard: AdVideoScene[];
  targeting: {
    ageRange: string;
    gender: string;
    locations: string;
    interests: string[];
  };
  placementTip: string;
  budgetSplit: string;
}

export interface AdCampaign {
  id: string;
  storeId: string;
  productId: string;
  productTitle: string;
  platform: 'meta' | 'tiktok';
  objective: AdObjective;
  name: string;
  dailyBudgetUsd: number;
  status: AdCampaignStatus;
  headline: string;
  primaryText: string;
  hook: string;
  cta: string;
  hashtags: string[];
  visualPrompt: string;
  audience: string;
  createdAt: string;
}

export interface AdIntegrationSettings {
  metaBusinessId: string;
  metaAdAccountId: string;
  metaPixelId: string;
  metaCapiEnabled: boolean;
  metaDomainVerified: boolean;
  tiktokBusinessId: string;
  tiktokAdvertiserId: string;
  tiktokPixelId: string;
  tiktokEventsApiEnabled: boolean;
  tiktokSparkAdsEnabled: boolean;
}

