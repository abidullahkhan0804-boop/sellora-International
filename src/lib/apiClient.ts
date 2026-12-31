export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const selloraApi = {
  health: () => getJson<{ ok: boolean; geminiConfigured: boolean }>('/api/health'),
  generateProductDescription: (payload: {
    title: string;
    category: string;
    highlights?: string;
    tone?: 'editorial' | 'concise' | 'luxury' | 'playful';
  }) => postJson<{ description: string }>('/api/ai/product-description', payload),
  generateSeo: (payload: { title: string; category?: string; description?: string }) =>
    postJson<{ seoTitle: string; metaDescription: string; keywords: string[] }>(
      '/api/ai/seo',
      payload,
    ),
  generateMarketingCaption: (payload: {
    topic: string;
    channel: 'Instagram' | 'Email' | 'WhatsApp' | 'X';
    storeName?: string;
  }) => postJson<{ caption: string }>('/api/ai/marketing-caption', payload),
  askStoreAssistant: (payload: { prompt: string; storeContext?: string }) =>
    postJson<{ reply: string }>('/api/ai/store-assistant', payload),
  askSupportChat: (payload: {
    messages: { role: 'user' | 'assistant'; text: string }[];
    siteContext?: string;
  }) => postJson<{ reply: string }>('/api/ai/support-chat', payload),
  generateAdCreative: (payload: {
    productTitle: string;
    category?: string;
    price: number;
    currency?: string;
    description?: string;
    storeName?: string;
    platform: 'meta' | 'tiktok' | 'both';
    objective: 'sales' | 'traffic' | 'awareness' | 'cod_leads';
    audience?: string;
    language: 'en' | 'roman_urdu' | 'bilingual';
    budgetUsd: number;
  }) =>
    postJson<{
      campaignName: string;
      hook: string;
      primaryText: string;
      headline: string;
      description: string;
      cta: string;
      hashtags: string[];
      visualPrompt: string;
      videoStoryboard: {
        scene: string;
        timing: string;
        visualPrompt: string;
        voiceover: string;
        onScreenText: string;
      }[];
      targeting: {
        ageRange: string;
        gender: string;
        locations: string;
        interests: string[];
      };
      placementTip: string;
      budgetSplit: string;
    }>('/api/ai/ad-creative', payload),
  suggestThemes: (payload: {
    businessType: string;
    vibe?: string;
    themes: { id: string; name: string; category: string; price: number; description: string }[];
  }) =>
    postJson<{ recommendations: { themeId: string; reason: string }[] }>(
      '/api/ai/theme-suggestions',
      payload,
    ),
  getPaymentProviders: () =>
    getJson<{
      providers: {
        id: string;
        name: string;
        mode: 'manual' | 'sandbox' | 'live';
        configured: boolean;
        region: string;
        note: string;
      }[];
    }>('/api/payments/providers'),
  createPaymentIntent: (payload: {
    provider: 'cod' | 'easypaisa' | 'jazzcash' | 'bank_transfer' | 'paypal' | 'stripe';
    amount: number;
    currency: string;
    orderNumber: string;
  }) =>
    postJson<{
      provider: string;
      reference: string;
      mode: 'manual' | 'sandbox';
      paymentStatus: string;
      notice: string;
    }>('/api/payments/create-intent', payload),
  getCouriers: () =>
    getJson<{
      couriers: {
        id: string;
        name: string;
        region: string;
        status: string;
        mode: 'sandbox' | 'live';
        baseRatePkr: number;
        perKgPkr: number;
        codFeePkr: number;
        slaDays: string;
        trackingTemplate: string;
        envHint: string;
      }[];
    }>('/api/shipping/couriers'),
  bookShipment: (payload: {
    courierId: string;
    courierName: string;
    orderId: string;
    consigneeName: string;
    city: string;
    pickupCity?: string;
    weightKg: number;
    codAmountPkr: number;
    baseRatePkr?: number;
    perKgPkr?: number;
    codFeePkr?: number;
  }) =>
    postJson<{
      trackingNumber: string;
      mode: 'sandbox' | 'live';
      shippingFeePkr: number;
      estimatedZone: string;
      notice: string;
    }>('/api/shipping/book-shipment', payload),
  estimateShippingRate: (payload: {
    originCity: string;
    destinationCity: string;
    weightKg: number;
    codAmountPkr: number;
    courierBasePkr: number;
    perKgPkr: number;
    codFeePkr: number;
  }) =>
    postJson<{
      sameCity: boolean;
      chargeableKg: number;
      totalPkr: number;
      breakdown: { basePkr: number; extraWeightPkr: number; codHandlingPkr: number };
    }>('/api/shipping/estimate-rate', payload),
  verifyDomain: (hostname: string) =>
    postJson<{
      hostname: string;
      status: 'pending_dns';
      sslStatus: 'pending';
      records: { type: string; host: string; value: string }[];
      message: string;
    }>('/api/domains/verify', { hostname }),
  getDropshipProviders: () =>
    getJson<{
      providers: {
        id: string;
        name: string;
        region: 'GLOBAL' | 'GCC';
        tagline: string;
        mode: 'sandbox' | 'live';
        envHint: string;
        supportsCod: boolean;
      }[];
    }>('/api/dropshipping/providers'),
  syncDropshipProvider: (payload: {
    providerId: string;
    providerName: string;
    markupPercent: number;
    autoSyncPrice: boolean;
    autoSyncInventory: boolean;
    trigger?: 'manual' | 'auto';
    catalogSize?: number;
  }) =>
    postJson<{
      providerId: string;
      mode: 'sandbox' | 'live';
      itemsChecked: number;
      pricesUpdated: number;
      stockRefreshed: number;
      syncedAt: string;
      notice: string;
    }>('/api/dropshipping/sync', payload),
  forwardOrderToSupplier: (payload: {
    providerId: string;
    providerName: string;
    orderId: string;
    customerName: string;
    city: string;
  }) =>
    postJson<{
      supplierRef: string;
      mode: 'sandbox' | 'live';
      status: 'Forwarded';
      notice: string;
    }>('/api/dropshipping/forward-order', payload),
};
