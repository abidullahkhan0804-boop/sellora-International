import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Globe,
  LayoutGrid,
  Printer,
  RefreshCw,
  Shield,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { THEME_TIER_META, getThemeTier } from '../data/seedData';
import type { ThemeTier } from '../types';
import { SafeImage } from '../components/SafeImage';
import { Modal } from '../components/Modal';
import { CurrencySelect } from '../components/CurrencySelect';

const HERO_IMAGE = '/src/assets/images/sellora_global_hero_1798541975346.jpg';
const FOUNDER_STUDIO_IMAGE = '/src/assets/images/sellora_founder_studio_1798541975462.jpg';
const FULFILLMENT_IMAGE = '/src/assets/images/sellora_global_fulfillment_1798541975650.jpg';
const DESIGN_SHOWCASE_IMAGE = '/src/assets/images/sellora_design_showcase_1798541975532.jpg';

const GLOBAL_COURIERS = [
  { name: 'TCS Express', coverage: 'Pakistan Nationwide COD', baseUsd: 1.0 },
  { name: 'Leopards Courier', coverage: 'Pakistan COD Express', baseUsd: 0.9 },
  { name: 'Trax Logistics', coverage: 'Pakistan Domestic', baseUsd: 0.85 },
  { name: 'PostEx', coverage: 'Pakistan Fast COD', baseUsd: 0.95 },
  { name: 'M&P', coverage: 'Pakistan Air & Overland', baseUsd: 1.05 },
  { name: 'Call Courier', coverage: 'Pakistan E-Commerce', baseUsd: 0.8 },
  { name: 'UPS', coverage: 'USA & Global', baseUsd: 10 },
  { name: 'FedEx', coverage: 'USA Express', baseUsd: 10.6 },
  { name: 'USPS', coverage: 'USA Priority', baseUsd: 7 },
  { name: 'Royal Mail', coverage: 'UK Tracked 24/48', baseUsd: 6 },
  { name: 'Evri (UK)', coverage: 'UK Parcels', baseUsd: 5 },
  { name: 'DPD UK', coverage: 'UK & Europe', baseUsd: 6.85 },
  { name: 'Aramex', coverage: 'UAE & GCC COD', baseUsd: 5.25 },
  { name: 'Quiqup UAE', coverage: 'Dubai & Sharjah', baseUsd: 4.5 },
  { name: 'SMSA Express', coverage: 'UAE & KSA', baseUsd: 5.6 },
  { name: 'Canada Post', coverage: 'Canada Nationwide', baseUsd: 8.6 },
  { name: 'Purolator', coverage: 'Canada Express', baseUsd: 9.5 },
  { name: 'DHL Express', coverage: '220+ Countries', baseUsd: 17.25 },
];

const DROPSHIP_SUPPLIERS = [
  { name: 'Amazon SP-API', region: 'Global catalog & stock mirror' },
  { name: 'CJdropshipping', region: 'USA, EU & worldwide warehouses' },
  { name: 'Zambeel', region: 'UAE & GCC COD fulfillment' },
  { name: 'AliExpress', region: 'Automated markup & price sync' },
  { name: 'Temu Marketplace', region: 'Cross-border product imports' },
  { name: 'eBay Fulfillment', region: 'Multi-region inventory sync' },
  { name: 'Shopify Bridge', region: 'Direct supplier JSON feeds' },
];

const GLOBAL_CATEGORIES = [
  { name: 'Contemporary Apparel & Fashion', hub: 'New York · London · Paris', avgUsd: 68 },
  { name: 'Homeware, Textiles & Ceramics', hub: 'Toronto · Berlin · Dubai', avgUsd: 94 },
  { name: 'Consumer Tech & Accessories', hub: 'San Francisco · London · Singapore', avgUsd: 82 },
  { name: 'Beauty, Skincare & Wellness', hub: 'Los Angeles · Dubai · Sydney', avgUsd: 46 },
];

const LAUNCH_STEPS = [
  {
    num: '01',
    title: 'Free registration & 3-day free trial',
    desc: 'Pick your unique .sellora.shop domain with $0 registration fee. Start with a 3-day free trial — Basic is just $2 USD/mo for your first 6 months, then $9.9/mo.',
  },
  {
    num: '02',
    title: 'Design with Free or Pro themes',
    desc: 'Start with 5 Free themes, import custom JSON packages, edit any template live, or pick from 15 categorized Pro themes priced fairly between $5 and $30 USD.',
  },
  {
    num: '03',
    title: 'AI Ads, Social Share & Global Couriers',
    desc: 'Share products to TikTok, Instagram & Facebook, create Google Flow AI video ad prompts, launch Meta & TikTok ad setups, and accept EasyPaisa, JazzCash, Bank or COD.',
  },
];

const MERCHANT_STORIES = [
  {
    quote: 'We launched our ceramic studio storefront with zero registration fee, locked in Basic at $2/month for 6 months, and fulfilled our first 120 orders with zero spreadsheets.',
    name: 'Hannah Lindqvist',
    role: 'Founder, Nordik Ceramics',
    city: 'Stockholm',
    outcome: '+38% faster dispatch in 60 days',
  },
  {
    quote: 'Having Aramex, Quiqup, Royal Mail, and UPS under one shipping desk saved us hours every afternoon. Customers see prices in their own currency automatically.',
    name: 'Tariq Al-Mansoor',
    role: 'Operations Lead, Solstice Home',
    city: 'Dubai',
    outcome: '18 carriers in one queue',
  },
  {
    quote: 'The built-in Google Flow AI Ad Studio and one-click TikTok & Instagram product sharing cut our marketing prep from hours down to minutes.',
    name: 'Claire Beaumont',
    role: 'Creative Director, Maison Beaumont',
    city: 'Lyon',
    outcome: 'Ads ready in under 60 seconds',
  },
];

const PLAN_COMPARISON_ROWS: { label: string; basic: string; starter: string; advanced: string; plus: string }[] = [
  { label: 'Shop registration fee', basic: 'Free ($0)', starter: 'Free ($0)', advanced: 'Free ($0)', plus: 'Free ($0)' },
  { label: 'Free trial', basic: '3 days free', starter: '3 days free', advanced: '3 days free', plus: '3 days free' },
  { label: 'Intro promo (first 6 months)', basic: '$2 USD/mo', starter: '—', advanced: '—', plus: '—' },
  { label: 'Regular monthly price', basic: '$9.9/mo', starter: '$29.9/mo', advanced: '$199/mo', plus: '$999/mo' },
  { label: 'Staff accounts', basic: '1 owner', starter: 'Up to 5', advanced: 'Up to 15', plus: 'Unlimited' },
  { label: 'Products limit', basic: '250', starter: '1,000', advanced: '5,000', plus: '50,000' },
  { label: 'Partner credits', basic: 'Up to $3,500', starter: 'Up to $5,000', advanced: 'Up to $7,000', plus: 'Custom' },
  { label: 'TikTok, IG & FB product sharing', basic: 'Included', starter: 'Included', advanced: 'Included', plus: 'Included' },
  { label: 'Google Flow AI Ad Studio prompts', basic: 'Included', starter: 'Included', advanced: 'Included', plus: 'Included' },
  { label: 'Meta & TikTok Pixel campaign setup', basic: 'Basic', starter: 'Included', advanced: 'Included', plus: 'Included' },
  { label: 'All 20 free & pro themes ($5–$30)', basic: 'Upgrade', starter: 'Essential ready', advanced: 'Included', plus: 'Included' },
  { label: 'Live 3rd-party shipping rates', basic: '—', starter: '—', advanced: 'Included', plus: 'Included' },
  { label: 'Tailor store by region (155+ currencies)', basic: '—', starter: '—', advanced: 'Included', plus: 'Included' },
  { label: 'Schedule launches & discounts', basic: '—', starter: '—', advanced: '—', plus: 'Included' },
  { label: 'Priority 24/7 phone support', basic: '—', starter: '—', advanced: '—', plus: 'Included' },
  { label: 'Unlimited B2B catalogs', basic: '—', starter: '—', advanced: '—', plus: 'Included' },
  { label: 'Fully customizable checkout', basic: '—', starter: '—', advanced: '—', plus: 'Included' },
];

const FAQS = [
  {
    q: 'Is there any shop registration fee? How does the Basic $2/mo offer work?',
    a: 'Shop registration is completely FREE ($0 fee). Every new merchant gets a 3-day free trial. On the Basic plan, you pay just $2 USD/month for your first 6 months, and after 6 months it continues at $9.9/mo (save 18% with yearly billing).',
  },
  {
    q: 'What are all the Sellora monthly plans and theme prices?',
    a: 'Basic is $2/mo for 6 months then $9.9/mo (solo entrepreneurs), Starter is $29.9/mo (up to 5 staff & Pixel setups), Advanced is $199/mo (up to 15 staff, all 20 themes & live 3rd-party shipping rates), and Plus is $999/mo (unlimited staff, scheduled launches, 24/7 priority support, B2B catalogs & custom checkout). Individually, 5 themes are Free ($0) and 15 professional themes are $5–$30 USD.',
  },
  {
    q: 'Can I share products and run AI ads on Meta (Facebook/Instagram) and TikTok?',
    a: 'Yes! Every listed product includes one-click sharing for Facebook, WhatsApp, Instagram, and TikTok. Inside Marketing > AI Ad Studio (Google Flow), you can generate full ad copy, scene-by-scene video storyboards, and Google Flow prompts for any listed product, plus configure your Meta Pixel/CAPI and TikTok Pixel/Events API campaigns.',
  },
  {
    q: 'Which payment methods are active for Pakistan launch?',
    a: 'Merchants can pay subscription plans or paid theme unlocks via EasyPaisa, JazzCash, or Bank Account transfer by uploading a receipt screenshot and Transaction ID (TID). Once Admin approves the receipt, the paid plan or theme unlocks automatically. Cash on Delivery (COD) is active for storefront orders.',
  },
];

function previewSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'your-brand'
  );
}

export function MarketingHomePage() {
  const {
    navigate,
    showToast,
    themes,
    plans,
    displayCurrency,
    setDisplayCurrency,
    formatMoney,
    stores,
    launchCountries,
    platformSettings,
  } = useSellora();

  const liveCountryNames = useMemo(
    () => launchCountries.filter((c) => c.status !== 'offline').map((c) => c.name),
    [launchCountries],
  );

  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [themeTierTab, setThemeTierTab] = useState<ThemeTier>('free');
  const [brandPreviewInput, setBrandPreviewInput] = useState('');

  // Interactive Global Margin Estimator (USD base)
  const [calcOrders, setCalcOrders] = useState(180);
  const [calcAovUsd, setCalcAovUsd] = useState(55);
  const [calcShippingUsd, setCalcShippingUsd] = useState(6);
  const [calcReturnPct, setCalcReturnPct] = useState(6);

  // Walkthrough modal
  const [demoName, setDemoName] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoCity, setDemoCity] = useState('London');
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  const grossUsd = calcOrders * calcAovUsd;
  const deliveredOrders = Math.round(calcOrders * (1 - calcReturnPct / 100));
  const deliveredRevenueUsd = deliveredOrders * calcAovUsd;
  const shippingCostUsd = calcOrders * calcShippingUsd;
  const netBeforeCogsUsd = Math.max(0, deliveredRevenueUsd - shippingCostUsd);

  const filteredTierThemes = useMemo(
    () => themes.filter((t) => getThemeTier(t) === themeTierTab).slice(0, 4),
    [themes, themeTierTab],
  );

  const slug = previewSlug(brandPreviewInput);

  const handleDemoSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!demoEmail.trim()) return;
    setDemoSubmitted(true);
    showToast('Walkthrough request received. Check your email soon.');
  };

  const handleQuickTrialSubmit = (e: FormEvent) => {
    e.preventDefault();
    showToast(`Starting free registration ($2/mo Basic x 6 mos) for ${slug}.sellora.shop`);
    navigate('shop-register');
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display font-bold text-title-lg tracking-tight text-light-on-surface whitespace-nowrap shrink-0"
          >
            SELLORA
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-label-md font-label text-light-on-surface-variant"
          >
            <a href="#global-market" className="hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0">
              Global Market
            </a>
            <a href="#themes" className="hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0">
              Themes
            </a>
            <a href="#couriers" className="hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0">
              Couriers
            </a>
            <a href="#compare-shopify" className="hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0">
              vs Shopify
            </a>
            <a href="#pricing" className="hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => navigate('shop-login')}
              className="hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Shop Login
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('shop-register')}
              className="px-4 py-2 rounded-md bg-light-primary text-white font-label text-label-md hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              Start Free Trial
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Inspiring Architectural Split Hero + Prominent 30-Day Free Trial */}
        <section className="border-b border-light-outline-variant bg-light-surface">
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center gap-6">
              <p className="text-body-sm text-light-on-surface-variant">
                Currently live: {liveCountryNames.length > 0 ? liveCountryNames.join(', ') : 'Global rollout'} · Free registration ($0 fee) · Basic {formatMoney(2)}/mo for 6 mos
              </p>

              <h1
                className="font-display font-bold tracking-tight text-light-on-surface text-balance"
                style={{ fontSize: 'clamp(2.4rem, 4.4vw, 3.85rem)', lineHeight: 1.06 }}
              >
                Turn your vision into a global brand.
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-xl leading-relaxed">
                Launch an independent storefront on a free .sellora.shop domain with zero
                registration fee. Start Basic at {formatMoney(2)}/mo for 6 months (then{' '}
                {formatMoney(9.9, { decimals: 1 })}/mo) — with Google Flow AI ad prompts, Meta &amp;
                TikTok campaign setup, and EasyPaisa/JazzCash payments.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('shop-register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-light-primary text-white font-label text-label-lg hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <span>Start 3-Day Free Trial</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('storefront')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors whitespace-nowrap"
                >
                  <span>Explore Live Storefront</span>
                  <ArrowUpRight className="w-4 h-4 text-light-primary" />
                </button>
              </div>

              <p className="text-body-sm text-light-outline pt-1">
                Free shop registration ($0 fee) · 3-day free trial ·{' '}
                <button
                  type="button"
                  onClick={() => {
                    setDemoSubmitted(false);
                    setDemoModalOpen(true);
                  }}
                  className="text-light-on-surface underline underline-offset-4 hover:text-light-primary"
                >
                  Request guided walkthrough
                </button>
              </p>
            </div>

            <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low min-h-[360px] lg:min-h-[460px]">
              <SafeImage
                src={HERO_IMAGE}
                alt="Independent founder managing a global e-commerce brand in a sunlit studio"
                className="w-full h-full object-cover"
                fallbackLabel="Sellora Global Founder Studio"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 sm:p-7 text-white">
                <p className="font-title text-title-lg">Designed for independent founders</p>
                <p className="text-body-sm text-white/85 tabular-nums mt-1">
                  Now live in {liveCountryNames.length > 0 ? liveCountryNames.join(', ') : 'launching soon'} · Expanding globally · {stores.length} live demo storefronts
                </p>
              </div>
            </div>
          </div>

          {/* Quiet 4-Column Platform Index Strip below Hero */}
          <div className="border-t border-light-outline-variant bg-light-surface-container-low">
            <div className="max-w-7xl mx-auto px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 tabular-nums">
              <div>
                <p className="font-display font-bold text-headline-lg text-light-on-surface">{formatMoney(2)}/mo × 6m</p>
                <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                  Free registration · Basic then {formatMoney(9.9, { decimals: 1 })}/mo
                </p>
              </div>
              <div>
                <p className="font-display font-bold text-headline-lg text-light-on-surface">155+ Currencies</p>
                <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                  ISO 4217 live conversion on stores &amp; PDFs
                </p>
              </div>
              <div>
                <p className="font-display font-bold text-headline-lg text-light-on-surface">12 Couriers</p>
                <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                  UPS, FedEx, Royal Mail, Aramex &amp; DHL
                </p>
              </div>
              <div>
                <p className="font-display font-bold text-headline-lg text-light-on-surface">
                  {formatMoney(5)}–{formatMoney(30)}
                </p>
                <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                  15 Pro themes + 5 Free templates included
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 01. Global Market + Interactive Cashflow Estimator */}
        <section id="global-market" className="py-16 lg:py-24 border-b border-light-outline-variant bg-light-surface">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-body-sm text-light-primary font-medium">01. Global Market</p>
                <h2 className="font-display font-bold text-display-md text-light-on-surface mt-2 text-balance">
                  Built for brands selling across borders from day one.
                </h2>
              </div>

              <CurrencySelect
                value={displayCurrency}
                onChange={setDisplayCurrency}
                align="right"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 flex flex-col gap-6">
                <div className="rounded-lg overflow-hidden border border-light-outline-variant h-64 sm:h-80 bg-light-surface-container-low">
                  <SafeImage
                    src={FOUNDER_STUDIO_IMAGE}
                    alt="Creative director inspecting minimalist amber skincare packaging in a studio"
                    className="w-full h-full object-cover"
                    fallbackLabel="Independent Brand Studio"
                  />
                </div>
                <div className="divide-y divide-light-outline-variant border-y border-light-outline-variant">
                  {GLOBAL_CATEGORIES.map((cat) => (
                    <div
                      key={cat.name}
                      className="py-4 flex flex-wrap items-center justify-between gap-2 text-body-md"
                    >
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">{cat.name}</p>
                        <p className="text-body-sm text-light-outline mt-0.5">{cat.hub}</p>
                      </div>
                      <span className="font-mono text-label-md text-light-on-surface tabular-nums">
                        Avg order {formatMoney(cat.avgUsd)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Revenue & Margin Estimator */}
              <div className="lg:col-span-5 rounded-lg bg-dark-navy text-white p-6 sm:p-8 flex flex-col gap-6 justify-between">
                <div>
                  <p className="text-body-sm text-light-inverse-primary">Interactive estimator</p>
                  <h3 className="font-headline text-headline-md mt-1.5 tracking-wide">
                    Model your monthly store cashflow
                  </h3>
                  <p className="text-body-sm text-dark-on-surface-variant mt-1.5 leading-relaxed">
                    Preview freight costs and returns in any world currency before your 3-day free trial begins.
                  </p>
                </div>

                <div className="flex flex-col gap-4 text-body-sm">
                  <label className="flex flex-col gap-1.5">
                    <div className="flex justify-between">
                      <span className="text-dark-on-surface-variant">Monthly orders</span>
                      <span className="font-mono tabular-nums">{calcOrders} parcels</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={1500}
                      step={10}
                      value={calcOrders}
                      onChange={(e) => setCalcOrders(Number(e.target.value))}
                      className="accent-[#8B5CF6] w-full"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <div className="flex justify-between">
                      <span className="text-dark-on-surface-variant">Average order value</span>
                      <span className="font-mono tabular-nums">{formatMoney(calcAovUsd)}</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={250}
                      step={5}
                      value={calcAovUsd}
                      onChange={(e) => setCalcAovUsd(Number(e.target.value))}
                      className="accent-[#8B5CF6] w-full"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-dark-on-surface-variant text-[12px]">Carrier tier</span>
                      <select
                        value={calcShippingUsd}
                        onChange={(e) => setCalcShippingUsd(Number(e.target.value))}
                        className="rounded-md bg-white/10 border border-white/15 px-3 py-2 text-white text-body-sm"
                      >
                        <option value={5} className="text-dark-navy">UAE / Aramex (~$5)</option>
                        <option value={6} className="text-dark-navy">Royal Mail UK (~$6)</option>
                        <option value={7} className="text-dark-navy">USPS Priority (~$7)</option>
                        <option value={10} className="text-dark-navy">UPS / FedEx USA (~$10)</option>
                        <option value={17} className="text-dark-navy">DHL Express (~$17)</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-dark-on-surface-variant text-[12px]">Est. return %</span>
                      <select
                        value={calcReturnPct}
                        onChange={(e) => setCalcReturnPct(Number(e.target.value))}
                        className="rounded-md bg-white/10 border border-white/15 px-3 py-2 text-white text-body-sm"
                      >
                        <option value={3} className="text-dark-navy">3% (Prepaid Global)</option>
                        <option value={6} className="text-dark-navy">6% (Blended Average)</option>
                        <option value={12} className="text-dark-navy">12% (High COD)</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="border-t border-white/15 pt-4 flex flex-col gap-2 text-body-sm tabular-nums">
                  <div className="flex justify-between text-dark-on-surface-variant">
                    <span>Gross booked value</span>
                    <span>{formatMoney(grossUsd)}</span>
                  </div>
                  <div className="flex justify-between text-dark-on-surface-variant">
                    <span>Delivered ({deliveredOrders} parcels)</span>
                    <span>{formatMoney(deliveredRevenueUsd)}</span>
                  </div>
                  <div className="flex justify-between text-dark-on-surface-variant">
                    <span>Courier freight cost</span>
                    <span>− {formatMoney(shippingCostUsd)}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2.5 border-t border-white/15">
                    <span className="font-label text-white">Net cashflow (before COGS)</span>
                    <span className="font-display font-bold text-headline-md text-light-inverse-primary">
                      {formatMoney(netBeforeCogsUsd)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('shop-register')}
                  className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-md hover:opacity-95 transition-opacity"
                >
                  Start Free ($0 Registration)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 02. Editorial Theme Showcase & Live Tier Explorer */}
        <section id="themes" className="py-16 lg:py-24 border-b border-light-outline-variant bg-light-surface-container-low">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-body-sm text-light-primary font-medium">02. Storefront Design</p>
                <h2 className="font-display font-bold text-display-md text-light-on-surface mt-2 text-balance">
                  Editorial themes priced for real founders, not agencies.
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface border border-light-outline-variant">
                {(
                  [
                    { id: 'free', label: 'Free ($0)' },
                    { id: 'essential', label: 'Essential ($5–$9)' },
                    { id: 'growth', label: 'Growth ($12–$18)' },
                    { id: 'signature', label: 'Signature ($20–$30)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setThemeTierTab(tab.id)}
                    className={`px-3 py-1.5 rounded text-label-sm font-label whitespace-nowrap shrink-0 transition-colors ${
                      themeTierTab === tab.id
                        ? 'bg-dark-navy text-white'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface min-h-[300px] relative">
                <SafeImage
                  src={DESIGN_SHOWCASE_IMAGE}
                  alt="Minimalist luxury ceramic vase, oatmeal linen throw, and brass object on stone"
                  className="w-full h-full object-cover"
                  fallbackLabel="Editorial Theme Showcase"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 text-white">
                  <p className="font-title text-title-md">Import, export &amp; customize freely</p>
                  <p className="text-body-sm text-white/85 mt-0.5">
                    Upload custom JSON theme packages or edit sections inside the live visual builder.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between gap-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredTierThemes.map((t) => {
                    const tierMeta = THEME_TIER_META[getThemeTier(t)];
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => navigate('themes')}
                        className="group text-left rounded-lg bg-light-surface border border-light-outline-variant p-5 hover:border-light-primary transition-colors flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[12px] text-light-outline">
                          <span className="truncate">{t.categoryLabel}</span>
                          <span className="font-mono font-medium text-light-primary tabular-nums whitespace-nowrap shrink-0">
                            {t.isPremium ? formatMoney(t.price) : 'Free'}
                          </span>
                        </div>
                        <p className="font-title text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors">
                          {t.name}
                        </p>
                        <p className="text-body-sm text-light-on-surface-variant line-clamp-2 flex-1">
                          {t.description}
                        </p>
                        <p className="text-[12px] text-light-outline pt-1">
                          {tierMeta.label} · {t.styleTag}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-light-outline-variant">
                  <p className="text-body-sm text-light-on-surface-variant">
                    All 20 themes unlock immediately on Advanced ({formatMoney(199)}/mo) and Plus ({formatMoney(999)}/mo).
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('builder')}
                      className="px-4 py-2 rounded-md border border-light-outline-variant bg-light-surface font-label text-label-md inline-flex items-center gap-1.5 hover:border-light-primary whitespace-nowrap"
                    >
                      <LayoutGrid className="w-4 h-4" /> Visual Builder
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('themes')}
                      className="px-4 py-2 rounded-md bg-light-primary text-white font-label text-label-md hover:opacity-95 whitespace-nowrap"
                    >
                      Browse All {themes.length} Themes
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03. Global Logistics, Payments & Dropshipping Auto-Sync */}
        <section id="couriers" className="py-16 lg:py-24 border-b border-light-outline-variant bg-light-surface">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-12">
            <div className="max-w-2xl">
              <p className="text-body-sm text-light-primary font-medium">03. Fulfillment &amp; Automation</p>
              <h2 className="font-display font-bold text-display-md text-light-on-surface mt-2 text-balance">
                Every parcel, payment rail, and supplier connected in one desk.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col">
                <div className="h-60 sm:h-72 overflow-hidden bg-light-surface-container-low">
                  <SafeImage
                    src={FULFILLMENT_IMAGE}
                    alt="Minimalist parcel dispatch desk prepared for global courier collection"
                    className="w-full h-full object-cover"
                    fallbackLabel="Global Courier Dispatch"
                  />
                </div>
                <div className="p-6 sm:p-7 flex flex-col gap-5 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-headline text-headline-md text-light-on-surface">
                      18 country-scoped courier adapters
                    </h3>
                    <span className="text-body-sm text-light-outline">
                      Printable airway bills &amp; CSV manifests
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3 text-body-sm">
                    {GLOBAL_COURIERS.map((c) => (
                      <div key={c.name} className="border-b border-light-outline-variant pb-2.5">
                        <p className="font-label text-light-on-surface">{c.name}</p>
                        <p className="text-[12px] text-light-outline tabular-nums">
                          {c.coverage} · {formatMoney(c.baseUsd, { decimals: 2 })}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('shipping')}
                      className="px-4 py-2 rounded-md bg-light-primary text-white font-label text-label-md inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Truck className="w-4 h-4" /> Open Courier Desk
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('orders')}
                      className="px-4 py-2 rounded-md border border-light-outline-variant font-label text-label-md inline-flex items-center gap-1.5 hover:border-light-primary whitespace-nowrap"
                    >
                      <Printer className="w-4 h-4" /> Invoices &amp; Labels
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-headline text-headline-md text-light-on-surface">
                      Global payment rails
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate('payments')}
                      className="text-label-sm font-label text-light-primary hover:underline whitespace-nowrap"
                    >
                      View adapters
                    </button>
                  </div>
                  <div className="divide-y divide-light-outline-variant text-body-sm">
                    {[
                      { name: 'EasyPaisa & JazzCash', mode: 'Active', desc: 'Pakistan wallet transfers with receipt upload & auto-unlock after approval.' },
                      { name: 'Bank Account Transfer', mode: 'Active', desc: 'Direct bank / IBAN transfer with receipt screenshot verification.' },
                      { name: 'Cash on Delivery (COD)', mode: 'Active', desc: 'Doorstep cash collection for eligible zones.' },
                      { name: 'Stripe & PayPal', mode: 'Sandbox Ready', desc: 'Global cards and express wallets ready for live keys.' },
                    ].map((pay) => (
                      <div key={pay.name} className="py-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-label text-label-md text-light-on-surface">{pay.name}</p>
                          <p className="text-light-on-surface-variant">{pay.desc}</p>
                        </div>
                        <span
                          className={`text-[12px] font-medium shrink-0 whitespace-nowrap ${
                            pay.mode === 'Active' ? 'text-light-success' : 'text-light-outline'
                          }`}
                        >
                          {pay.mode}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-headline text-headline-md text-light-on-surface">
                      7 dropshipping suppliers
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate('dropshipping')}
                      className="text-label-sm font-label text-light-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Auto-sync
                    </button>
                  </div>
                  <div className="divide-y divide-light-outline-variant text-body-sm">
                    {DROPSHIP_SUPPLIERS.map((s) => (
                      <div key={s.name} className="py-2 flex items-center justify-between gap-2">
                        <span className="font-label text-light-on-surface">{s.name}</span>
                        <span className="text-[12px] text-light-outline text-right">{s.region}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 04. Three-Step Launch Path & Founder Stories */}
        <section className="py-16 lg:py-24 border-b border-light-outline-variant bg-light-surface-container-low">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-14">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-body-sm text-light-primary font-medium">04. Built to inspire action</p>
                <h2 className="font-display font-bold text-display-md text-light-on-surface mt-2 text-balance">
                  From first idea to global checkout in three quiet steps.
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('mobile')}
                  className="px-4 py-2 rounded-md border border-light-outline-variant bg-light-surface font-label text-label-md inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Smartphone className="w-4 h-4" /> Mobile View
                </button>
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="px-4 py-2 rounded-md border border-light-outline-variant bg-light-surface font-label text-label-md inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Globe className="w-4 h-4" /> Demo Dashboard
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-y border-light-outline-variant py-10">
              {LAUNCH_STEPS.map((step) => (
                <div key={step.num} className="flex flex-col gap-3">
                  <span className="font-mono text-label-md text-light-primary tabular-nums">{step.num}.</span>
                  <h3 className="font-headline text-title-lg text-light-on-surface">{step.title}</h3>
                  <p className="text-body-md text-light-on-surface-variant leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {MERCHANT_STORIES.map((story) => (
                <article
                  key={story.name}
                  className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col justify-between gap-5"
                >
                  <p className="text-body-md text-light-on-surface leading-relaxed">
                    “{story.quote}”
                  </p>
                  <div className="border-t border-light-outline-variant pt-4 flex flex-col gap-1">
                    <p className="font-title text-title-md text-light-on-surface">{story.name}</p>
                    <p className="text-[12px] text-light-outline">
                      {story.role} · {story.city}
                    </p>
                    <p className="text-[12px] font-medium text-light-primary mt-1">{story.outcome}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 04b. Sellora vs Shopify Comparison */}
        <section id="compare-shopify" className="py-16 lg:py-24 bg-light-surface border-b border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-8">
            <div className="max-w-3xl">
              <p className="text-label-md uppercase tracking-wider text-light-primary font-semibold">
                Why switch from Shopify
              </p>
              <h2 className="font-display font-bold text-display-md text-light-on-surface mt-2">
                Simpler than Shopify. More built-in tools from day one.
              </h2>
              <p className="text-body-md text-light-on-surface-variant mt-2">
                Shopify requires separate paid apps for couriers, reviews, dropshipping, and AI ads. Sellora includes everything in one clean dashboard at a fraction of the cost.
              </p>
            </div>
            <div className="overflow-x-auto rounded-lg border border-light-outline-variant bg-light-surface shadow-sm">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-5 py-3.5 font-label text-light-on-surface">Feature</th>
                    <th className="px-5 py-3.5 font-label text-light-primary">Sellora</th>
                    <th className="px-5 py-3.5 font-label text-light-outline">Shopify</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {[
                    { feature: 'Shop registration fee', sellora: 'Free ($0) · 3-day trial', shopify: 'Card required after trial' },
                    { feature: 'Basic monthly price', sellora: '$2/mo for 6 months, then $9.9/mo', shopify: '$22–$39/mo' },
                    { feature: 'Pakistan local payments', sellora: 'Built-in EasyPaisa, JazzCash & Bank + auto-unlock', shopify: 'External gateway + up to 2% fee' },
                    { feature: 'Domestic couriers & airway bills', sellora: '18 built-in (incl. TCS, Leopards, Trax, PostEx, M&P, Call Courier)', shopify: 'Requires paid 3rd-party apps' },
                    { feature: 'Country-locked delivery & checkout', sellora: 'Automatic per shop country & cities', shopify: 'Manual shipping profile setup' },
                    { feature: 'AI Video Ad Studio (Google Flow)', sellora: 'Built-in storyboards & prompts for every product', shopify: 'Not included (paid external apps)' },
                    { feature: 'Meta & TikTok campaign setup', sellora: 'Built-in Pixel, CAPI & launch checklist', shopify: 'Multiple separate channel apps' },
                    { feature: 'Social share (TikTok / IG / FB / WhatsApp)', sellora: '1-click from every product & storefront', shopify: 'Extra plugin needed' },
                    { feature: 'Customer photo reviews', sellora: 'Built-in (up to 3 photos per review)', shopify: '$15+/mo review app required' },
                    { feature: 'Dropshipping suppliers', sellora: '7 built-in (Amazon, CJ, Zambeel, AliExpress, Temu, eBay)', shopify: '$29+/mo app subscriptions' },
                    { feature: 'Store themes & live editing', sellora: '20 editable themes + custom JSON import', shopify: 'Paid themes $180–$400 each' },
                    { feature: 'Support (Urdu + English)', sellora: 'Built-in AI Chatbot + Phone, WhatsApp & Email', shopify: 'Email/chat ticket queue only' },
                  ].map((row) => (
                    <tr key={row.feature} className="hover:bg-light-surface-container-low/40">
                      <td className="px-5 py-3 font-medium text-light-on-surface">{row.feature}</td>
                      <td className="px-5 py-3 font-medium text-light-primary">{row.sellora}</td>
                      <td className="px-5 py-3 text-light-on-surface-variant">{row.shopify}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 05. Dark 4-Tier Pricing (Basic / Grow / Advanced / Plus) */}
        <section id="pricing" className="py-16 lg:py-24 bg-[#0B0E11] text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-body-sm text-emerald-400 font-medium">
                  Free shop registration ($0 fee) · Basic {formatMoney(2)}/mo for first 6 months
                </p>
                <h2 className="font-display font-bold text-display-md text-white mt-2">
                  Pick the plan that grows with your store.
                </h2>
                <p className="text-body-md text-white/65 mt-2 max-w-2xl">
                  Zero registration fee · Basic starts at{' '}
                  <strong className="text-white tabular-nums">{formatMoney(2)}/mo</strong> for 6
                  months, then {formatMoney(9.9, { decimals: 1 })}/mo. Starter{' '}
                  {formatMoney(29.9, { decimals: 1 })}/mo · Advanced {formatMoney(199)}/mo · Plus{' '}
                  {formatMoney(999)}/mo.
                </p>
              </div>
              <CurrencySelect
                value={displayCurrency}
                onChange={setDisplayCurrency}
                compact
                align="right"
              />
            </div>

            {/* Toggle Bar: Pay yearly + Compare all features */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
              <button
                type="button"
                role="switch"
                aria-checked={billing === 'annual'}
                onClick={() => setBilling((b) => (b === 'annual' ? 'monthly' : 'annual'))}
                className="inline-flex items-center gap-3 text-body-md text-white cursor-pointer"
              >
                <span
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    billing === 'annual' ? 'bg-emerald-500 justify-end' : 'bg-white/20 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </span>
                <span className="font-label text-label-md">
                  Pay yearly <span className="text-emerald-400 font-normal ml-1">(Save 18%)</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="text-label-md font-label text-white underline underline-offset-4 hover:text-emerald-400 transition-colors"
              >
                Compare all features
              </button>
            </div>

            {/* 4-Column Dark Card Grid matching screenshot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
              {plans.map((p) => {
                const isPlus = p.id === 'pro';
                const priceUsd = billing === 'annual' ? p.annualPrice : p.monthlyPrice;
                const hasPromo = p.promoPrice !== undefined && p.promoMonths !== undefined;
                const needsDecimal = !Number.isInteger(priceUsd);
                return (
                  <article
                    key={p.id}
                    className={`rounded-2xl p-6 flex flex-col gap-6 border transition-colors ${
                      isPlus
                        ? 'bg-[#11151A] border-white/25'
                        : p.id === 'free'
                          ? 'bg-[#14181D] border-emerald-500/40'
                          : 'bg-[#14181D] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display font-semibold text-title-xl text-white">
                          {p.name}
                        </h3>
                        <p className="font-display font-semibold text-title-lg tabular-nums text-white whitespace-nowrap">
                          {isPlus && (
                            <span className="text-[12px] font-normal text-white/60 mr-1">from</span>
                          )}
                          {formatMoney(priceUsd, needsDecimal ? { decimals: 1 } : undefined)}
                          <span className="text-[13px] font-normal text-white/60">/mo</span>
                        </p>
                      </div>
                      <p className="text-[13px] text-emerald-400">
                        {p.tagline || 'For growing brands'}
                      </p>
                      <p className="text-[12px] text-white/75 mt-2 tabular-nums">
                        {hasPromo
                          ? `${formatMoney(p.promoPrice!)}/mo for first ${p.promoMonths} mos · Then ${formatMoney(priceUsd, needsDecimal ? { decimals: 1 } : undefined)}/mo`
                          : `${p.trialDays}-day free trial · Free $0 registration`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('shop-register')}
                      className={`w-full py-2.5 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
                        isPlus
                          ? 'border border-white text-white hover:bg-white hover:text-[#0B0E11]'
                          : 'border border-white/80 text-white hover:bg-white hover:text-[#0B0E11]'
                      }`}
                    >
                      {isPlus ? 'Try Plus' : 'Start for free'}
                    </button>

                    <ul className="flex flex-col divide-y divide-white/10 text-[13px] text-white/85 flex-1">
                      {p.features.map((f) => {
                        const isCredit = f.toLowerCase().includes('credit');
                        return (
                          <li key={f} className="py-3 leading-snug">
                            <span className={isCredit ? 'underline underline-offset-4 decoration-white/40' : ''}>
                              {f}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <Modal
          open={compareOpen}
          onClose={() => setCompareOpen(false)}
          title="Compare all Sellora plans & features"
          subtitle="Free shop registration ($0 fee). Basic starts at $2 USD/mo for your first 6 months, then $9.9/mo."
          maxWidthClass="max-w-4xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body-sm">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label">Feature</th>
                  <th className="px-4 py-3 font-label">Basic ($9.9)</th>
                  <th className="px-4 py-3 font-label">Starter ($29.9)</th>
                  <th className="px-4 py-3 font-label">Advanced ($199)</th>
                  <th className="px-4 py-3 font-label">Plus ($999)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {PLAN_COMPARISON_ROWS.map((row) => (
                  <tr key={row.label}>
                    <td className="px-4 py-2.5 font-medium text-light-on-surface">{row.label}</td>
                    <td className="px-4 py-2.5 text-light-on-surface-variant">{row.basic}</td>
                    <td className="px-4 py-2.5 text-light-on-surface-variant">{row.starter}</td>
                    <td className="px-4 py-2.5 text-light-primary font-medium">{row.advanced}</td>
                    <td className="px-4 py-2.5 text-light-on-surface font-medium">{row.plus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>

        {/* FAQs */}
        <section id="faq" className="py-16 lg:py-20 bg-light-surface-container-low">
          <div className="max-w-3xl mx-auto px-6 flex flex-col gap-6">
            <h2 className="font-display font-bold text-display-md text-center">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden bg-light-surface">
              {FAQS.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left font-title text-title-md"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-light-outline transition-transform shrink-0 ml-3 ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-body-md text-light-on-surface-variant leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Inspiring Interactive Free Trial Claim Band */}
        <section className="py-16 lg:py-20 bg-dark-navy text-white">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-3">
              <p className="text-body-sm text-light-inverse-primary">Free registration ($0) · Basic {formatMoney(2)}/mo for 6 months</p>
              <h2 className="font-display font-bold text-display-md text-balance">
                Build the store your brand deserves.
              </h2>
              <p className="text-body-lg text-dark-on-surface-variant max-w-xl leading-relaxed">
                Start with a 3-day free trial and zero registration fee. Basic is just{' '}
                {formatMoney(2)}/mo for 6 months, complete with Google Flow AI ad prompts, Meta &amp;
                TikTok setups, and social product sharing.
              </p>
            </div>

            <form
              onSubmit={handleQuickTrialSubmit}
              className="lg:col-span-6 flex flex-col gap-3"
            >
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 flex items-stretch rounded-md overflow-hidden bg-white/10 border border-white/20 focus-within:border-light-inverse-primary">
                  <input
                    type="text"
                    value={brandPreviewInput}
                    onChange={(e) => setBrandPreviewInput(e.target.value)}
                    placeholder="Enter your brand name"
                    aria-label="Enter your brand name to preview subdomain"
                    className="flex-1 bg-transparent px-4 py-3 text-body-md text-white placeholder:text-white/55 focus:outline-none"
                  />
                  <span className="px-3 flex items-center text-[12px] font-mono text-white/70 border-l border-white/15 whitespace-nowrap">
                    .sellora.shop
                  </span>
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-md bg-light-primary text-white font-label text-label-lg hover:opacity-95 whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-dark-on-surface-variant">
                <span className="font-mono">Preview URL: https://{slug}.sellora.shop</span>
                <button
                  type="button"
                  onClick={() => navigate('shop-login')}
                  className="text-white underline underline-offset-4 hover:text-light-inverse-primary"
                >
                  Already have a shop? Sign in
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="bg-light-surface border-t border-light-outline-variant py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-title-md">SELLORA</span>
              <span className="text-body-sm text-light-outline">
                Build. Launch. Sell. · Pakistan Launch &amp; Global Commerce OS
              </span>
            </div>
            <p className="text-[12px] text-light-on-surface-variant">
              Support:{' '}
              <a
                href={`tel:${platformSettings.supportPhone.replace(/\s+/g, '')}`}
                className="font-medium text-light-primary hover:underline"
              >
                {platformSettings.supportPhone}
              </a>{' '}
              ·{' '}
              <a
                href={`mailto:${platformSettings.supportEmail}`}
                className="font-medium text-light-primary hover:underline"
              >
                {platformSettings.supportEmail}
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-body-sm text-light-on-surface-variant">
            <button type="button" onClick={() => navigate('storefront')} className="hover:text-light-on-surface">
              Customer Storefront
            </button>
            <button type="button" onClick={() => navigate('shipping')} className="hover:text-light-on-surface">
              Couriers
            </button>
            <button type="button" onClick={() => navigate('dropshipping')} className="hover:text-light-on-surface">
              Dropshipping
            </button>
            <button type="button" onClick={() => navigate('themes')} className="hover:text-light-on-surface">
              Theme Library
            </button>
            <button type="button" onClick={() => navigate('dashboard')} className="hover:text-light-on-surface">
              Merchant Dashboard
            </button>
            <button type="button" onClick={() => navigate('super-admin')} className="hover:text-light-on-surface inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" /> Super Admin
            </button>
            <button type="button" onClick={() => navigate('shop-login')} className="hover:text-light-on-surface">
              Shop Login
            </button>
            <button type="button" onClick={() => navigate('shop-register')} className="hover:text-light-on-surface">
              Start Free Trial
            </button>
          </div>
        </div>
      </footer>

      <Modal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="Request a Sellora walkthrough"
        subtitle="See free shop registration, Basic ($2/mo x 6 mos), Google Flow AI Ad Studio, and Meta & TikTok setup."
      >
        {demoSubmitted ? (
          <div className="flex flex-col items-center text-center gap-3 py-4">
            <div className="w-12 h-12 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <h3 className="font-title text-title-lg">Request confirmed</h3>
            <p className="text-body-md text-light-on-surface-variant">
              Thanks{demoName ? `, ${demoName}` : ''} ({demoCity}). Walkthrough details noted for{' '}
              <strong>{demoEmail}</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                setDemoModalOpen(false);
                navigate('dashboard');
              }}
              className="px-4 py-2 rounded-md bg-light-primary text-white font-label text-label-md"
            >
              Open Merchant Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleDemoSubmit} className="flex flex-col gap-3">
            <input
              type="text"
              required
              value={demoName}
              onChange={(e) => setDemoName(e.target.value)}
              placeholder="Full name"
              className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md"
            />
            <input
              type="email"
              required
              value={demoEmail}
              onChange={(e) => setDemoEmail(e.target.value)}
              placeholder="Business email"
              className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md"
            />
            <select
              value={demoCity}
              onChange={(e) => setDemoCity(e.target.value)}
              className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface"
            >
              {['Karachi', 'Lahore', 'Islamabad', 'Dubai', 'London', 'New York', 'Toronto', 'Singapore'].map(
                (ct) => (
                  <option key={ct} value={ct}>{ct}</option>
                ),
              )}
            </select>
            <button
              type="submit"
              className="py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg"
            >
              Request walkthrough
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
