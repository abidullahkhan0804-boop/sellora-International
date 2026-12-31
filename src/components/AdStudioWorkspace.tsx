import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Film,
  Loader2,
  Megaphone,
  Save,
  Share2,
  Sparkles,
  Target,
  Trash2,
  Video,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import { SafeImage } from './SafeImage';
import { SocialShareModal } from './SocialShareModal';
import type {
  AdCampaign,
  AdCampaignStatus,
  AdCreativeResult,
  AdObjective,
  AdPlatform,
  Product,
} from '../types';

type StudioTab = 'studio' | 'meta' | 'tiktok' | 'captions';

const STATUS_STYLES: Record<AdCampaignStatus, string> = {
  Draft: 'bg-light-surface-container-high text-light-on-surface-variant',
  Ready: 'bg-sky-100 text-sky-800',
  'Active (Sandbox)': 'bg-emerald-100 text-emerald-800',
  Paused: 'bg-amber-100 text-amber-800',
};

export function AdStudioWorkspace() {
  const {
    activeStore,
    products,
    adIntegrations,
    adCampaigns,
    updateAdIntegrations,
    saveAdCampaign,
    updateAdCampaignStatus,
    deleteAdCampaign,
    selectedAdProductId,
    setSelectedAdProductId,
    formatMoney,
    showToast,
  } = useSellora();

  const [tab, setTab] = useState<StudioTab>('studio');
  const [productId, setProductId] = useState<string>(selectedAdProductId || products[0]?.id || '');
  const [platform, setPlatform] = useState<AdPlatform>('both');
  const [objective, setObjective] = useState<AdObjective>('sales');
  const [language, setLanguage] = useState<'en' | 'roman_urdu' | 'bilingual'>('bilingual');
  const [budgetUsd, setBudgetUsd] = useState('15');
  const [audience, setAudience] = useState('Pakistan online shoppers (Karachi, Lahore, Islamabad), age 18–45');
  const [generating, setGenerating] = useState(false);
  const [creative, setCreative] = useState<AdCreativeResult | null>(null);
  const [adError, setAdError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);

  // Meta & TikTok integration setup forms
  const [metaForm, setMetaForm] = useState({
    metaBusinessId: adIntegrations.metaBusinessId,
    metaAdAccountId: adIntegrations.metaAdAccountId,
    metaPixelId: adIntegrations.metaPixelId,
    metaCapiEnabled: adIntegrations.metaCapiEnabled,
    metaDomainVerified: adIntegrations.metaDomainVerified,
  });
  const [tiktokForm, setTiktokForm] = useState({
    tiktokBusinessId: adIntegrations.tiktokBusinessId,
    tiktokAdvertiserId: adIntegrations.tiktokAdvertiserId,
    tiktokPixelId: adIntegrations.tiktokPixelId,
    tiktokEventsApiEnabled: adIntegrations.tiktokEventsApiEnabled,
    tiktokSparkAdsEnabled: adIntegrations.tiktokSparkAdsEnabled,
  });

  // Caption generator tab state
  const [topic, setTopic] = useState('');
  const [channel, setChannel] = useState<'Instagram' | 'Email' | 'WhatsApp' | 'X'>('Instagram');
  const [caption, setCaption] = useState<string | null>(null);
  const [capError, setCapError] = useState<string | null>(null);
  const [capBusy, setCapBusy] = useState(false);

  useEffect(() => {
    if (selectedAdProductId) {
      setProductId(selectedAdProductId);
      setTab('studio');
      setSelectedAdProductId(null);
    } else if (!productId && products[0]) {
      setProductId(products[0].id);
    }
  }, [selectedAdProductId, products, productId, setSelectedAdProductId]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId) || products[0] || null,
    [products, productId],
  );

  const metaCampaigns = useMemo(
    () => adCampaigns.filter((c) => c.storeId === activeStore.id && c.platform === 'meta'),
    [adCampaigns, activeStore.id],
  );
  const tiktokCampaigns = useMemo(
    () => adCampaigns.filter((c) => c.storeId === activeStore.id && c.platform === 'tiktok'),
    [adCampaigns, activeStore.id],
  );

  const catalogFeedUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sellora.shop';
    return `${origin}/feeds/${activeStore.subdomain}/catalog.xml`;
  }, [activeStore.subdomain]);

  const copyText = (text: string, key: string, label: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(`${label} copied`);
    window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
  };

  const handleGenerateAd = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setGenerating(true);
    setAdError(null);
    setCreative(null);
    try {
      const result = await selloraApi.generateAdCreative({
        productTitle: selectedProduct.title,
        category: selectedProduct.category,
        price: selectedProduct.salePrice ?? selectedProduct.price,
        currency: activeStore.currency || 'USD',
        description: selectedProduct.description || selectedProduct.subtitle,
        storeName: activeStore.name,
        platform,
        objective,
        audience: audience.trim(),
        language,
        budgetUsd: Math.max(1, Number(budgetUsd) || 15),
      });
      setCreative(result);
      showToast('Google Flow AI Ad & campaign plan ready!');
    } catch (err) {
      setAdError(
        err instanceof Error
          ? err.message
          : 'Could not generate AI ad. Add GEMINI_API_KEY in Settings > Secrets.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToCampaign = (target: 'meta' | 'tiktok') => {
    if (!selectedProduct || !creative) return;
    const isReady =
      target === 'meta'
        ? Boolean(adIntegrations.metaPixelId && adIntegrations.metaAdAccountId)
        : Boolean(adIntegrations.tiktokPixelId && adIntegrations.tiktokAdvertiserId);
    saveAdCampaign({
      productId: selectedProduct.id,
      productTitle: selectedProduct.title,
      platform: target,
      objective,
      name: `${creative.campaignName} (${target === 'meta' ? 'Meta' : 'TikTok'})`,
      dailyBudgetUsd: Math.max(1, Number(budgetUsd) || 15),
      status: isReady ? 'Ready' : 'Draft',
      headline: creative.headline,
      primaryText: creative.primaryText,
      hook: creative.hook,
      cta: creative.cta,
      hashtags: creative.hashtags,
      visualPrompt: creative.visualPrompt,
      audience: `${creative.targeting.locations} · ${creative.targeting.ageRange}`,
    });
  };

  const handleCaptionGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setCapBusy(true);
    setCapError(null);
    setCaption(null);
    try {
      const res = await selloraApi.generateMarketingCaption({
        topic: topic.trim(),
        channel,
        storeName: activeStore.name,
      });
      setCaption(res.caption);
      showToast('Marketing caption generated');
    } catch (err) {
      setCapError(
        err instanceof Error
          ? err.message
          : 'Caption generator unavailable. Configure GEMINI_API_KEY in Settings > Secrets.',
      );
    } finally {
      setCapBusy(false);
    }
  };

  const renderCampaignTable = (items: AdCampaign[], label: 'Meta' | 'TikTok') => (
    <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
      <div className="px-5 py-3.5 border-b border-light-outline-variant flex items-center justify-between">
        <div>
          <h3 className="font-title text-title-md">Saved {label} Campaigns ({items.length})</h3>
          <p className="text-[12px] text-light-outline">
            Sandbox / launch-ready queue. Connect live {label} API credentials on server for automatic ad spend deployment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTab('studio')}
          className="px-3 py-1.5 rounded bg-light-primary text-white font-label text-label-sm inline-flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>New AI Ad</span>
        </button>
      </div>
      {items.length === 0 ? (
        <div className="p-8 text-center text-body-sm text-light-on-surface-variant">
          No {label} campaigns saved yet. Generate an ad in <strong>AI Ad Studio (Google Flow)</strong> and click &ldquo;Save to {label} Ads&rdquo;.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-4 py-2.5 font-label">Campaign / Product</th>
                <th className="px-4 py-2.5 font-label">Objective</th>
                <th className="px-4 py-2.5 font-label">Audience</th>
                <th className="px-4 py-2.5 font-label text-right">Daily Budget</th>
                <th className="px-4 py-2.5 font-label">Status</th>
                <th className="px-4 py-2.5 font-label text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-light-surface-container-low/50">
                  <td className="px-4 py-3">
                    <p className="font-label text-label-md text-light-on-surface">{c.name}</p>
                    <p className="text-[11px] text-light-outline">{c.productTitle} · {c.createdAt}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">{c.objective.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-[12px] text-light-on-surface-variant max-w-[180px] truncate">{c.audience}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">${c.dailyBudgetUsd}/day</td>
                  <td className="px-4 py-3">
                    <select
                      value={c.status}
                      onChange={(e) => updateAdCampaignStatus(c.id, e.target.value as AdCampaignStatus)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border-0 cursor-pointer ${STATUS_STYLES[c.status]}`}
                    >
                      {(['Draft', 'Ready', 'Active (Sandbox)', 'Paused'] as AdCampaignStatus[]).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => copyText(`${c.headline}\n\n${c.primaryText}\n\n${c.hashtags.join(' ')}\n\nGoogle Flow Prompt:\n${c.visualPrompt}`, c.id, 'Campaign copy & Flow prompt')}
                        className="p-1.5 rounded border border-light-outline-variant hover:border-light-primary"
                        title="Copy ad copy & Google Flow prompt"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAdCampaign(c.id)}
                        className="p-1.5 rounded border border-light-outline-variant hover:border-red-400 hover:text-red-600"
                        title="Delete campaign"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg">Marketing, AI Ad Studio &amp; Campaign Setup</h1>
          <p className="text-body-md text-light-on-surface-variant">
            Share products, generate Google Flow AI video ad creatives, and set up Meta &amp; TikTok campaigns for {activeStore.name}.
          </p>
        </div>
        <a
          href="https://labs.google/fx/tools/flow"
          target="_blank"
          rel="noreferrer"
          className="px-3.5 py-2 rounded-md border border-lavender-border bg-light-surface-container text-light-on-primary-container font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-light-primary-container/60 whitespace-nowrap"
        >
          <Film className="w-4 h-4 text-light-primary" />
          <span>Open Google Flow</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-light-outline-variant pb-2">
        {(
          [
            { id: 'studio', label: 'AI Ad Studio (Google Flow)', icon: Sparkles },
            { id: 'meta', label: `Meta Ads Setup (${metaCampaigns.length})`, icon: Target },
            { id: 'tiktok', label: `TikTok Ads Setup (${tiktokCampaigns.length})`, icon: Video },
            { id: 'captions', label: 'Quick Caption Generator', icon: Megaphone },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-md font-label text-label-sm inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-light-primary text-white'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GOOGLE FLOW AI AD STUDIO */}
      {tab === 'studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <form
            onSubmit={handleGenerateAd}
            className="lg:col-span-5 rounded-md bg-light-surface border border-lavender-border p-5 flex flex-col gap-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded bg-light-surface-container text-light-primary flex items-center justify-center shrink-0">
                <Film className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-title text-title-md">Google Flow AI Ad Creator</h2>
                <p className="text-[12px] text-light-on-surface-variant">
                  Select a listed product to generate full video storyboard, Google Flow prompt &amp; ad copy.
                </p>
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Select Listed Product</span>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {formatMoney(p.salePrice ?? p.price, { decimals: 2 })} ({p.category})
                  </option>
                ))}
              </select>
            </label>

            {selectedProduct && (
              <div className="flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-2.5">
                <SafeImage
                  src={selectedProduct.image}
                  alt={selectedProduct.title}
                  className="w-12 h-12 rounded object-cover border border-light-outline-variant shrink-0"
                  fallbackLabel={selectedProduct.title}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-label text-label-sm truncate">{selectedProduct.title}</p>
                  <p className="text-[11px] text-light-outline truncate">
                    {selectedProduct.category} · {formatMoney(selectedProduct.salePrice ?? selectedProduct.price, { decimals: 2 })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareProduct(selectedProduct)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface text-[11px] font-label inline-flex items-center gap-1 hover:border-light-primary shrink-0"
                >
                  <Share2 className="w-3 h-3" /> Share
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Ad Platform</span>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as AdPlatform)}
                  className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm bg-light-surface"
                >
                  <option value="both">Meta + TikTok (Both)</option>
                  <option value="meta">Meta (Facebook &amp; IG)</option>
                  <option value="tiktok">TikTok Ads</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Campaign Objective</span>
                <select
                  value={objective}
                  onChange={(e) => setObjective(e.target.value as AdObjective)}
                  className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm bg-light-surface"
                >
                  <option value="sales">Conversions / Sales</option>
                  <option value="cod_leads">COD Orders / Messages</option>
                  <option value="traffic">Store Traffic</option>
                  <option value="awareness">Video Views / Awareness</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Ad Copy Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as typeof language)}
                  className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm bg-light-surface"
                >
                  <option value="bilingual">English + Roman Urdu</option>
                  <option value="roman_urdu">Roman Urdu</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Daily Budget (USD)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={budgetUsd}
                  onChange={(e) => setBudgetUsd(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Target Audience &amp; Cities</span>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g. Pakistan (Lahore, Karachi, Islamabad), 18-40"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
            </label>

            <button
              type="submit"
              disabled={generating || !selectedProduct}
              className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{generating ? 'Generating Google Flow Ad...' : 'Generate AI Advertisement'}</span>
            </button>

            {adError && (
              <div className="rounded bg-red-50 border border-red-200 p-3 text-body-sm text-red-800">
                {adError}
              </div>
            )}
          </form>

          {/* Generated Google Flow Ad Output */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {!creative ? (
              <section className="rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-8 text-center flex flex-col items-center gap-3">
                <Film className="w-10 h-10 text-light-primary opacity-75" />
                <h3 className="font-title text-title-md">Ready to direct your next winning ad</h3>
                <p className="text-body-sm text-light-on-surface-variant max-w-md">
                  Pick any product on the left and click <strong>Generate AI Advertisement</strong> to create a ready-to-paste <strong>Google Flow video prompt</strong>, 4-scene storyboard, Meta/TikTok copy, hashtags, and targeting plan.
                </p>
              </section>
            ) : (
              <>
                <section className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant pb-3">
                    <div>
                      <span className="text-[11px] font-label uppercase tracking-wider text-light-primary">
                        AI Generated Creative Package
                      </span>
                      <h3 className="font-headline text-title-lg">{creative.campaignName}</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveToCampaign('meta')}
                        className="px-3 py-1.5 rounded bg-[#1877F2] text-white font-label text-label-sm hover:opacity-95"
                      >
                        Save to Meta Ads
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveToCampaign('tiktok')}
                        className="px-3 py-1.5 rounded bg-[#0F172A] text-white font-label text-label-sm hover:opacity-95"
                      >
                        Save to TikTok Ads
                      </button>
                    </div>
                  </div>

                  {/* Google Flow Prompt Box */}
                  <div className="rounded-md bg-[#0F172A] text-white p-4 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-emerald-400 inline-flex items-center gap-1.5">
                        <Film className="w-4 h-4" /> Google Flow (Veo) Video Prompt
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyText(creative.visualPrompt, 'flow', 'Google Flow prompt')}
                          className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-label inline-flex items-center gap-1"
                        >
                          {copiedKey === 'flow' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedKey === 'flow' ? 'Copied' : 'Copy Prompt'}</span>
                        </button>
                        <a
                          href="https://labs.google/fx/tools/flow"
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded bg-light-primary text-white text-[11px] font-label inline-flex items-center gap-1"
                        >
                          <span>Paste in Flow</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <p className="text-body-sm text-white/90 leading-relaxed">{creative.visualPrompt}</p>
                  </div>

                  {/* Ad Copy Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                    <div className="rounded border border-light-outline-variant p-3">
                      <p className="text-[11px] uppercase text-light-outline font-label">Scroll-Stopping Hook</p>
                      <p className="font-medium mt-1">{creative.hook}</p>
                    </div>
                    <div className="rounded border border-light-outline-variant p-3">
                      <p className="text-[11px] uppercase text-light-outline font-label">Headline &amp; CTA</p>
                      <p className="font-medium mt-1">{creative.headline}</p>
                      <p className="text-[12px] text-light-primary mt-0.5">CTA: {creative.cta}</p>
                    </div>
                  </div>
                  <div className="rounded border border-light-outline-variant p-3 text-body-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase text-light-outline font-label">Primary Ad Text &amp; Hashtags</span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `${creative.primaryText}\n\n${creative.hashtags.join(' ')}`,
                            'copy',
                            'Ad text & hashtags',
                          )
                        }
                        className="text-[11px] font-label text-light-primary hover:underline"
                      >
                        {copiedKey === 'copy' ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">{creative.primaryText}</p>
                    <p className="mt-2 text-[12px] text-light-primary font-medium">
                      {creative.hashtags.join(' ')}
                    </p>
                  </div>

                  {/* 4-Scene Video Storyboard */}
                  <div>
                    <h4 className="font-label text-label-md mb-2">4-Scene Commercial Storyboard</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {creative.videoStoryboard.map((sc, i) => (
                        <div key={i} className="rounded border border-light-outline-variant bg-light-surface-container-low p-3 text-[12px] flex flex-col gap-1">
                          <div className="flex items-center justify-between font-label text-light-primary">
                            <span>{sc.scene}</span>
                            <span className="font-mono text-[11px]">{sc.timing}</span>
                          </div>
                          <p className="text-light-on-surface"><strong>Shot:</strong> {sc.visualPrompt}</p>
                          <p className="text-light-on-surface-variant"><strong>VO:</strong> {sc.voiceover}</p>
                          <p className="text-light-outline"><strong>Text:</strong> {sc.onScreenText}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Targeting & Budget Recommendation */}
                  <div className="rounded border border-lavender-border bg-light-surface-container/50 p-3.5 text-[12px] flex flex-col gap-1.5">
                    <p className="font-label text-label-sm text-light-on-surface">Targeting &amp; Budget Plan</p>
                    <p>
                      <strong>Audience:</strong> {creative.targeting.locations} · {creative.targeting.gender} · Age {creative.targeting.ageRange}
                    </p>
                    <p><strong>Interests:</strong> {creative.targeting.interests.join(', ')}</p>
                    <p><strong>Placement:</strong> {creative.placementTip}</p>
                    <p><strong>Budget Split:</strong> {creative.budgetSplit}</p>
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: META ADS SETUP (FACEBOOK & INSTAGRAM) */}
      {tab === 'meta' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateAdIntegrations(metaForm);
              }}
              className="lg:col-span-7 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                <div>
                  <h2 className="font-title text-title-md">Meta Ads Manager Setup (Facebook &amp; Instagram)</h2>
                  <p className="text-[12px] text-light-on-surface-variant">
                    Configure your Meta Business Manager, Pixel ID, and Conversions API for Pakistan &amp; global campaigns.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-medium shrink-0">
                  {metaForm.metaPixelId && metaForm.metaAdAccountId ? 'Setup Ready (Sandbox)' : 'Needs Setup'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Meta Business Manager ID</span>
                  <input
                    type="text"
                    value={metaForm.metaBusinessId}
                    onChange={(e) => setMetaForm((s) => ({ ...s, metaBusinessId: e.target.value }))}
                    placeholder="e.g. 1049283746501"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Meta Ad Account ID</span>
                  <input
                    type="text"
                    value={metaForm.metaAdAccountId}
                    onChange={(e) => setMetaForm((s) => ({ ...s, metaAdAccountId: e.target.value }))}
                    placeholder="e.g. act_9823741234"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-sm">Meta Pixel / Dataset ID</span>
                  <input
                    type="text"
                    value={metaForm.metaPixelId}
                    onChange={(e) => setMetaForm((s) => ({ ...s, metaPixelId: e.target.value }))}
                    placeholder="e.g. 847362910293847"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 text-body-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={metaForm.metaCapiEnabled}
                    onChange={(e) => setMetaForm((s) => ({ ...s, metaCapiEnabled: e.target.checked }))}
                    className="accent-[#6D28D9] w-4 h-4"
                  />
                  <span>Enable Conversions API (CAPI) server event mapping (requires META_ACCESS_TOKEN on server)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={metaForm.metaDomainVerified}
                    onChange={(e) => setMetaForm((s) => ({ ...s, metaDomainVerified: e.target.checked }))}
                    className="accent-[#6D28D9] w-4 h-4"
                  />
                  <span>Store domain verified in Meta Business Settings ({activeStore.domain})</span>
                </label>
              </div>

              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0 flex-1">
                  <p className="font-label text-light-on-surface">Meta Commerce Catalog Feed URL</p>
                  <p className="font-mono text-light-outline truncate">{catalogFeedUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(catalogFeedUrl, 'meta-feed', 'Meta Catalog Feed URL')}
                  className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface font-label hover:border-light-primary"
                >
                  {copiedKey === 'meta-feed' ? 'Copied' : 'Copy Feed URL'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save Meta Setup
                </button>
                <a
                  href="https://business.facebook.com/adsmanager"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-sm inline-flex items-center gap-1.5 hover:border-light-primary"
                >
                  <span>Open Meta Ads Manager</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </form>

            <section className="lg:col-span-5 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-title text-title-md">Meta Campaign Launch Checklist</h3>
              {[
                { label: 'Connect Business Manager & Ad Account ID', done: Boolean(adIntegrations.metaBusinessId && adIntegrations.metaAdAccountId) },
                { label: 'Install Meta Pixel / Dataset ID', done: Boolean(adIntegrations.metaPixelId) },
                { label: 'Verify domain in Meta Brand Safety', done: adIntegrations.metaDomainVerified },
                { label: 'Enable Conversions API (CAPI) mapping', done: adIntegrations.metaCapiEnabled },
                { label: 'Create at least 1 Meta campaign via AI Ad Studio', done: metaCampaigns.length > 0 },
              ].map((step) => (
                <div key={step.label} className="flex items-center gap-2.5 text-body-sm py-1.5 border-b border-light-outline-variant/60 last:border-0">
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${step.done ? 'text-emerald-600' : 'text-light-outline'}`} />
                  <span className={step.done ? 'text-light-on-surface' : 'text-light-on-surface-variant'}>{step.label}</span>
                </div>
              ))}
              <p className="text-[11px] text-light-outline pt-1">
                Tip: In Pakistan, start with Advantage+ Sales or Messages (WhatsApp/COD) at $10–$20/day across Karachi, Lahore, Islamabad &amp; Rawalpindi.
              </p>
            </section>
          </div>
          {renderCampaignTable(metaCampaigns, 'Meta')}
        </div>
      )}

      {/* TAB 3: TIKTOK ADS SETUP */}
      {tab === 'tiktok' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateAdIntegrations(tiktokForm);
              }}
              className="lg:col-span-7 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                <div>
                  <h2 className="font-title text-title-md">TikTok Ads Manager Setup</h2>
                  <p className="text-[12px] text-light-on-surface-variant">
                    Configure TikTok Business Center, Advertiser ID, Pixel, Events API &amp; Spark Ads.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-medium shrink-0">
                  {tiktokForm.tiktokPixelId && tiktokForm.tiktokAdvertiserId ? 'Setup Ready (Sandbox)' : 'Needs Setup'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">TikTok Business Center ID</span>
                  <input
                    type="text"
                    value={tiktokForm.tiktokBusinessId}
                    onChange={(e) => setTiktokForm((s) => ({ ...s, tiktokBusinessId: e.target.value }))}
                    placeholder="e.g. 7291827364512"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">TikTok Advertiser ID</span>
                  <input
                    type="text"
                    value={tiktokForm.tiktokAdvertiserId}
                    onChange={(e) => setTiktokForm((s) => ({ ...s, tiktokAdvertiserId: e.target.value }))}
                    placeholder="e.g. 730192837465"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-sm">TikTok Pixel ID</span>
                  <input
                    type="text"
                    value={tiktokForm.tiktokPixelId}
                    onChange={(e) => setTiktokForm((s) => ({ ...s, tiktokPixelId: e.target.value }))}
                    placeholder="e.g. C9ABCD1234EFGH5678"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 text-body-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tiktokForm.tiktokEventsApiEnabled}
                    onChange={(e) => setTiktokForm((s) => ({ ...s, tiktokEventsApiEnabled: e.target.checked }))}
                    className="accent-[#6D28D9] w-4 h-4"
                  />
                  <span>Enable TikTok Events API mapping (requires TIKTOK_ACCESS_TOKEN on server)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tiktokForm.tiktokSparkAdsEnabled}
                    onChange={(e) => setTiktokForm((s) => ({ ...s, tiktokSparkAdsEnabled: e.target.checked }))}
                    className="accent-[#6D28D9] w-4 h-4"
                  />
                  <span>Allow Spark Ads authorization from organic TikTok product posts</span>
                </label>
              </div>

              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0 flex-1">
                  <p className="font-label text-light-on-surface">TikTok Product Catalog Feed URL</p>
                  <p className="font-mono text-light-outline truncate">{catalogFeedUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(catalogFeedUrl, 'tt-feed', 'TikTok Catalog Feed URL')}
                  className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface font-label hover:border-light-primary"
                >
                  {copiedKey === 'tt-feed' ? 'Copied' : 'Copy Feed URL'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save TikTok Setup
                </button>
                <a
                  href="https://ads.tiktok.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-sm inline-flex items-center gap-1.5 hover:border-light-primary"
                >
                  <span>Open TikTok Ads Manager</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </form>

            <section className="lg:col-span-5 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-title text-title-md">TikTok Campaign Launch Checklist</h3>
              {[
                { label: 'Connect Business Center & Advertiser ID', done: Boolean(adIntegrations.tiktokBusinessId && adIntegrations.tiktokAdvertiserId) },
                { label: 'Install TikTok Pixel ID', done: Boolean(adIntegrations.tiktokPixelId) },
                { label: 'Enable Events API server tracking', done: adIntegrations.tiktokEventsApiEnabled },
                { label: 'Enable Spark Ads boost workflow', done: adIntegrations.tiktokSparkAdsEnabled },
                { label: 'Create at least 1 TikTok campaign via AI Ad Studio', done: tiktokCampaigns.length > 0 },
              ].map((step) => (
                <div key={step.label} className="flex items-center gap-2.5 text-body-sm py-1.5 border-b border-light-outline-variant/60 last:border-0">
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${step.done ? 'text-emerald-600' : 'text-light-outline'}`} />
                  <span className={step.done ? 'text-light-on-surface' : 'text-light-on-surface-variant'}>{step.label}</span>
                </div>
              ))}
              <p className="text-[11px] text-light-outline pt-1">
                Tip: Upload your Google Flow 9:16 vertical video clip (first 3 seconds hook!) and start with Website Conversions or Complete Payment event.
              </p>
            </section>
          </div>
          {renderCampaignTable(tiktokCampaigns, 'TikTok')}
        </div>
      )}

      {/* TAB 4: QUICK CAPTION GENERATOR */}
      {tab === 'captions' && (
        <section className="max-w-3xl rounded-md bg-light-surface border border-lavender-border p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded bg-light-surface-container text-light-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-title text-title-md">AI Marketing Caption Generator</h2>
              <p className="text-body-sm text-light-on-surface-variant">
                Server-side Gemini copywriting for Instagram, Email, WhatsApp, and X.
              </p>
            </div>
          </div>
          <form onSubmit={handleCaptionGenerate} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Campaign topic e.g. 15% off winter ceramics"
                className="sm:col-span-2 rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as typeof channel)}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
              >
                <option value="Instagram">Instagram</option>
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="X">X</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={capBusy}
              className="self-start px-4 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center gap-2 disabled:opacity-60"
            >
              {capBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
              <span>Generate caption</span>
            </button>
          </form>
          {capError && (
            <div className="rounded bg-red-50 border border-red-200 p-3 text-body-sm text-red-800">
              {capError}
            </div>
          )}
          {caption && (
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-4 text-body-sm whitespace-pre-wrap leading-relaxed flex flex-col gap-2">
              <p>{caption}</p>
              <button
                type="button"
                onClick={() => copyText(caption, 'cap', 'Caption')}
                className="self-start inline-flex items-center gap-1 text-label-sm text-light-primary hover:underline"
              >
                <Check className="w-3.5 h-3.5" /> Copy caption
              </button>
            </div>
          )}
        </section>
      )}

      <SocialShareModal
        product={shareProduct}
        onClose={() => setShareProduct(null)}
        onCreateAd={(p) => {
          setProductId(p.id);
          setTab('studio');
        }}
      />
    </div>
  );
}
