import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Loader2,
  Lock,
  Monitor,
  Pencil,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { MerchantShell } from '../components/MerchantShell';
import { SafeImage } from '../components/SafeImage';
import { Modal } from '../components/Modal';
import { EditThemeModal } from '../components/EditThemeModal';
import { ManualPaymentModal, type ManualPaymentTarget } from '../components/ManualPaymentModal';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import { THEME_TIER_META, getThemeTier } from '../data/seedData';
import type { StoreTheme, ThemeCategory, ThemeTier } from '../types';

function ThemeThumbnail({ theme }: { theme: StoreTheme }) {
  if (theme.image) {
    return (
      <SafeImage
        src={theme.image}
        alt={`${theme.name} theme preview`}
        className="w-full h-full object-cover"
        fallbackLabel={theme.name}
        accentColor={theme.accentColor}
      />
    );
  }
  return (
    <div
      className="w-full h-full p-4 flex flex-col gap-2.5 select-none"
      style={{
        background: `linear-gradient(135deg, ${theme.accentColor}16 0%, #FFFFFF 55%, ${theme.accentColor}0D 100%)`,
      }}
    >
      <div className="h-3 flex items-center justify-between">
        <span
          className="font-headline text-[10px] tracking-[0.14em] uppercase font-semibold truncate"
          style={{ color: theme.accentColor }}
        >
          {theme.name}
        </span>
        <div className="flex gap-1 shrink-0">
          <span className="w-5 h-1.5 rounded-full bg-light-outline-variant" />
          <span className="w-5 h-1.5 rounded-full bg-light-outline-variant" />
        </div>
      </div>
      <div className="flex-1 rounded border border-light-outline-variant/80 p-3 flex flex-col justify-between bg-white/85">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium text-light-outline">{theme.styleTag}</span>
          <span className="font-headline text-title-md leading-tight text-light-on-surface">
            {theme.categoryLabel}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-2">
          <div className="h-8 rounded-sm" style={{ backgroundColor: `${theme.accentColor}26` }} />
          <div className="h-8 rounded-sm bg-light-surface-variant" />
          <div className="h-8 rounded-sm" style={{ backgroundColor: `${theme.accentColor}14` }} />
        </div>
      </div>
    </div>
  );
}

const SAMPLE_THEME_JSON = {
  schema: 'sellora-theme-v1',
  name: 'Atelier Global Luxe',
  category: 'fashion',
  categoryLabel: 'Global Fashion & Editorial',
  version: '1.2.0',
  author: 'Sellora Community Studio',
  accentColor: '#6D28D9',
  primaryColor: '#111827',
  fontFamily: 'Inter',
  styleTag: 'Editorial Lookbook',
  tags: ['Global', 'Multi-Currency', 'USD / EUR', 'Mobile First'],
  description:
    'Built for global DTC apparel and independent labels with multi-currency USD/EUR display, Stripe/PayPal checkout cues, and fast mobile galleries.',
};

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ThemeMarketplacePage() {
  const {
    navigate,
    themes,
    activeStore,
    activeTheme,
    activeThemeId,
    installedThemeIds,
    publishedSections,
    canUseTheme,
    installTheme,
    activateTheme,
    importThemePackage,
    duplicateTheme,
    uninstallTheme,
    updateTheme,
    resetThemeToDefault,
    paymentSubmissions,
    formatMoney,
    globalSearch,
    showToast,
  } = useSellora();

  const [categoryFilter, setCategoryFilter] = useState<ThemeCategory>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'installed' | ThemeTier>('all');
  const [previewTheme, setPreviewTheme] = useState<StoreTheme | null>(null);
  const [editingTheme, setEditingTheme] = useState<StoreTheme | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<ManualPaymentTarget | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  // Import Theme Modal State
  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<'json' | 'manual'>('json');
  const [jsonInput, setJsonInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [autoPublish, setAutoPublish] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual theme builder import fields
  const [mName, setMName] = useState('');
  const [mCategory, setMCategory] = useState<Exclude<ThemeCategory, 'all'>>('fashion');
  const [mAccent, setMAccent] = useState('#6D28D9');
  const [mVersion, setMVersion] = useState('1.0.0');
  const [mAuthor, setMAuthor] = useState('My Studio');
  const [mDescription, setMDescription] = useState('');
  const [mTags, setMTags] = useState('Global, Multi-Currency, Responsive');

  // AI Theme Finder
  const [aiVibe, setAiVibe] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<{ themeId: string; reason: string }[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const filteredThemes = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return themes.filter((theme) => {
      const catOk = categoryFilter === 'all' || theme.category === categoryFilter;
      const isInstalled = installedThemeIds.includes(theme.id);
      const tier = getThemeTier(theme);
      const priceOk =
        priceFilter === 'all' ||
        (priceFilter === 'installed' ? isInstalled : tier === priceFilter);
      const searchOk =
        !q ||
        theme.name.toLowerCase().includes(q) ||
        theme.categoryLabel.toLowerCase().includes(q) ||
        THEME_TIER_META[tier].label.toLowerCase().includes(q) ||
        theme.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        theme.description.toLowerCase().includes(q);
      return catOk && priceOk && searchOk;
    });
  }, [themes, installedThemeIds, categoryFilter, priceFilter, globalSearch]);

  const freeCount = themes.filter((t) => getThemeTier(t) === 'free').length;
  const essentialCount = themes.filter((t) => getThemeTier(t) === 'essential').length;
  const growthCount = themes.filter((t) => getThemeTier(t) === 'growth').length;
  const signatureCount = themes.filter((t) => getThemeTier(t) === 'signature').length;
  const premiumCount = essentialCount + growthCount + signatureCount;

  const handleExportTheme = (theme: StoreTheme) => {
    const pkg = {
      schema: 'sellora-theme-v1',
      name: theme.name,
      category: theme.category,
      categoryLabel: theme.categoryLabel,
      version: theme.version || '1.0.0',
      author: theme.author || 'Sellora Studio',
      accentColor: theme.accentColor,
      primaryColor: theme.primaryColor || '#111827',
      fontFamily: theme.fontFamily || 'Inter',
      styleTag: theme.styleTag,
      tags: theme.tags,
      description: theme.description,
      ...(theme.id === activeThemeId ? { sections: publishedSections } : {}),
    };
    downloadJsonFile(
      `${theme.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.sellora-theme.json`,
      pkg,
    );
    showToast(`Exported ${theme.name} JSON package`);
  };

  const handleFileUpload = (file?: File | null) => {
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setJsonInput(content);
      setImportMode('json');
      showToast(`Loaded "${file.name}" — click Import & Install`);
    };
    reader.onerror = () => setImportError('Unable to read the selected file.');
    reader.readAsText(file);
  };

  const handleImportJsonSubmit = (e: FormEvent) => {
    e.preventDefault();
    setImportError(null);
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonInput.trim()) as Record<string, unknown>;
    } catch {
      setImportError('Invalid JSON format. Please check syntax or load the sample theme JSON.');
      return;
    }

    const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';
    if (name.length < 2) {
      setImportError('Theme JSON must include a "name" field (at least 2 characters).');
      return;
    }

    const allowedCategories: Exclude<ThemeCategory, 'all'>[] = [
      'home',
      'fashion',
      'electronics',
      'beauty',
    ];
    const rawCat = typeof parsed.category === 'string' ? parsed.category.toLowerCase() : 'home';
    const category = (allowedCategories.includes(rawCat as Exclude<ThemeCategory, 'all'>)
      ? rawCat
      : 'home') as Exclude<ThemeCategory, 'all'>;

    const imported = importThemePackage({
      name,
      category,
      categoryLabel: typeof parsed.categoryLabel === 'string' ? parsed.categoryLabel : undefined,
      description: typeof parsed.description === 'string' ? parsed.description : undefined,
      accentColor: typeof parsed.accentColor === 'string' ? parsed.accentColor : '#6D28D9',
      primaryColor: typeof parsed.primaryColor === 'string' ? parsed.primaryColor : '#111827',
      styleTag: typeof parsed.styleTag === 'string' ? parsed.styleTag : undefined,
      version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
      author: typeof parsed.author === 'string' ? parsed.author : 'Merchant Import',
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.filter((x): x is string => typeof x === 'string')
        : undefined,
      sections: Array.isArray(parsed.sections) ? (parsed.sections as typeof publishedSections) : undefined,
    });

    if (autoPublish) {
      activateTheme(imported.id);
    }
    setJsonInput('');
    setImportOpen(false);
  };

  const handleManualImportSubmit = (e: FormEvent) => {
    e.preventDefault();
    setImportError(null);
    if (mName.trim().length < 2) {
      setImportError('Enter a theme name (at least 2 characters).');
      return;
    }
    const imported = importThemePackage({
      name: mName.trim(),
      category: mCategory,
      accentColor: mAccent,
      version: mVersion.trim() || '1.0.0',
      author: mAuthor.trim() || 'Merchant Studio',
      description: mDescription.trim(),
      tags: mTags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    if (autoPublish) activateTheme(imported.id);
    setMName('');
    setMDescription('');
    setImportOpen(false);
  };

  const handleAiSuggest = async () => {
    setAiBusy(true);
    setAiError(null);
    setAiSuggestions([]);
    try {
      const res = await selloraApi.suggestThemes({
        businessType: activeStore.category,
        vibe: aiVibe.trim() || 'clean high-converting modern editorial',
        themes: themes.map((t) => ({
          id: t.id,
          name: t.name,
          category: t.categoryLabel,
          price: t.price,
          description: t.description,
        })),
      });
      setAiSuggestions(res.recommendations || []);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'AI suggestions unavailable. Configure GEMINI_API_KEY in Settings > Secrets.',
      );
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <MerchantShell activeRoute="themes">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Theme library, import &amp; marketplace
          </h1>
          <p className="text-body-md text-light-on-surface-variant">
            {themes.length} themes ({freeCount} free · {premiumCount} professional themes categorized from {formatMoney(5)}–{formatMoney(30)} · {installedThemeIds.length} installed).
            Import custom <span className="font-mono">.json</span> theme packages or publish live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportTheme(activeTheme)}
            className="px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm hover:border-light-primary inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" /> Export active
          </button>
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setImportOpen(true);
            }}
            className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-sm hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" /> Import &amp; Install Theme
          </button>
        </div>
      </div>

      {/* AI Theme Recommender Bar */}
      <section className="rounded-md bg-light-surface border border-lavender-border p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="w-4 h-4 text-light-primary" />
          <span className="font-label text-label-md">AI Theme Finder</span>
          <input
            type="text"
            value={aiVibe}
            onChange={(e) => setAiVibe(e.target.value)}
            placeholder={`Describe your vibe for ${activeStore.category} (e.g. minimalist global DTC or modern luxury editorial)...`}
            className="flex-1 min-w-[200px] rounded border border-light-outline-variant px-3 py-1.5 text-body-sm"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={handleAiSuggest}
            className="px-3.5 py-1.5 rounded bg-dark-navy text-white font-label text-label-sm inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Suggest themes</span>
          </button>
        </div>
        {aiError && <p className="text-body-sm text-red-700">{aiError}</p>}
        {aiSuggestions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {aiSuggestions.map((s) => {
              const found = themes.find((t) => t.id === s.themeId);
              if (!found) return null;
              return (
                <button
                  key={s.themeId}
                  type="button"
                  onClick={() => {
                    setPreviewMode('desktop');
                    setPreviewTheme(found);
                  }}
                  className="text-left rounded bg-light-surface-container-low border border-light-outline-variant p-2.5 hover:border-light-primary"
                >
                  <p className="font-label text-label-md text-light-primary">{found.name}</p>
                  <p className="text-[11px] text-light-on-surface-variant">{s.reason}</p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-light-outline-variant">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
          {(
            [
              { id: 'all', label: `All (${themes.length})` },
              { id: 'home', label: 'Home' },
              { id: 'fashion', label: 'Fashion' },
              { id: 'electronics', label: 'Electronics' },
              { id: 'beauty', label: 'Beauty' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded font-label text-label-md whitespace-nowrap ${
                categoryFilter === tab.id
                  ? 'bg-light-surface text-light-on-surface shadow-sm border border-light-outline-variant'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-body-sm">
          <span className="text-light-on-surface-variant hidden sm:inline">
            Published: <strong className="text-light-on-surface">{activeTheme.name}</strong>
          </span>
        </div>
      </div>

      {/* Professional Theme Price Tier Filter Pills ($0 / $5–$9 / $12–$18 / $20–$30) */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${themes.length})` },
            { id: 'free', label: `Free · ${formatMoney(0)} (${freeCount})` },
            { id: 'essential', label: `Essential Pro · ${formatMoney(5)}–${formatMoney(9)} (${essentialCount})` },
            { id: 'growth', label: `Growth Pro · ${formatMoney(12)}–${formatMoney(18)} (${growthCount})` },
            { id: 'signature', label: `Signature Pro · ${formatMoney(20)}–${formatMoney(30)} (${signatureCount})` },
            { id: 'installed', label: `Installed (${installedThemeIds.length})` },
          ] as const
        ).map((tierBtn) => (
          <button
            key={tierBtn.id}
            type="button"
            onClick={() => setPriceFilter(tierBtn.id)}
            className={`px-3 py-1.5 rounded-md font-label text-label-sm border transition-colors whitespace-nowrap tabular-nums ${
              priceFilter === tierBtn.id
                ? 'bg-dark-navy text-white border-dark-navy'
                : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-light-primary hover:text-light-on-surface'
            }`}
          >
            {tierBtn.label}
          </button>
        ))}
      </div>

      {/* Theme Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        {filteredThemes.map((theme) => {
          const isPublished = theme.id === activeThemeId;
          const isInstalled = installedThemeIds.includes(theme.id);
          const entitled = canUseTheme(theme);
          const tier = getThemeTier(theme);
          const tierMeta = THEME_TIER_META[tier];

          return (
            <article
              key={theme.id}
              className={`rounded-md bg-light-surface overflow-hidden flex flex-col h-full ${
                isPublished
                  ? 'border-2 border-light-primary'
                  : 'border border-light-outline-variant'
              }`}
            >
              <div className="relative h-48 bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden">
                <ThemeThumbnail theme={theme} />
                <span
                  className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium shadow-sm ${tierMeta.badgeClass}`}
                >
                  {tierMeta.label}
                </span>
              </div>

              <div className="p-5 flex flex-col gap-2.5 flex-1">
                <div className="text-[12px] text-light-on-surface-variant flex flex-wrap items-center gap-1.5">
                  <span className={isPublished ? 'text-light-primary font-semibold' : ''}>
                    {isPublished ? 'Published Live' : isInstalled ? 'Installed' : tierMeta.label}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{theme.categoryLabel}</span>
                  {theme.source === 'imported' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Imported v{theme.version || '1.0.0'}</span>
                    </>
                  )}
                </div>

                <header className="flex items-start justify-between gap-2">
                  <h2 className="font-title text-title-md text-light-on-surface">{theme.name}</h2>
                  <span className="font-label text-label-md tabular-nums shrink-0 text-light-primary">
                    {theme.isPremium ? formatMoney(theme.price) : 'Free'}
                  </span>
                </header>
                <p className="text-body-sm text-light-on-surface-variant">{theme.description}</p>
                <p className="text-[12px] text-light-outline">
                  {theme.tags.slice(0, 3).join(' · ')}
                </p>

                <footer className="pt-3 mt-auto flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    {isPublished ? (
                      <button
                        type="button"
                        onClick={() => navigate('builder')}
                        className="flex-1 px-3 py-2 rounded bg-light-primary text-white font-label text-label-md"
                      >
                        Customize
                      </button>
                    ) : isInstalled ? (
                      <button
                        type="button"
                        onClick={() => activateTheme(theme.id)}
                        className="flex-1 px-3 py-2 rounded bg-light-primary text-white font-label text-label-md"
                      >
                        Publish
                      </button>
                    ) : entitled ? (
                      <button
                        type="button"
                        onClick={() => installTheme(theme.id)}
                        className="flex-1 px-3 py-2 rounded bg-light-primary text-white font-label text-label-md"
                      >
                        Install theme
                      </button>
                    ) : (() => {
                      const hasPendingPayment = paymentSubmissions.some(
                        (p) =>
                          p.targetType === 'theme' &&
                          p.targetId === theme.id &&
                          p.status === 'Pending',
                      );
                      return hasPendingPayment ? (
                        <span className="flex-1 px-3 py-2 rounded bg-amber-100 text-amber-800 border border-amber-200 font-label text-label-sm text-center">
                          Pending approval
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPaymentTarget({
                              targetType: 'theme',
                              targetId: theme.id,
                              targetLabel: `${theme.name} Theme Unlock`,
                              amountUsd: theme.price,
                            })
                          }
                          className="flex-1 px-3 py-2 rounded bg-dark-navy text-white font-label text-label-sm inline-flex items-center justify-center gap-1 hover:bg-light-primary transition-colors"
                        >
                          <Lock className="w-3.5 h-3.5" /> Pay &amp; Unlock ({formatMoney(theme.price)})
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewMode('desktop');
                        setPreviewTheme(theme);
                      }}
                      className="px-3 py-2 rounded border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low"
                    >
                      Preview
                    </button>
                  </div>

                  {/* Lifecycle Utility Row */}
                  <div className="flex items-center justify-between text-[12px] text-light-outline pt-1 border-t border-light-outline-variant/60">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingTheme(theme)}
                        className="hover:text-light-primary inline-flex items-center gap-1 font-medium text-light-on-surface-variant"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportTheme(theme)}
                        className="hover:text-light-primary inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Export
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateTheme(theme.id)}
                        className="hover:text-light-primary inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> Duplicate
                      </button>
                    </div>
                    {isInstalled && !isPublished && (
                      <button
                        type="button"
                        onClick={() => uninstallTheme(theme.id)}
                        className="hover:text-red-700 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Uninstall
                      </button>
                    )}
                  </div>
                </footer>
              </div>
            </article>
          );
        })}
      </section>

      {/* Import & Install Theme Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import & Install Theme Package"
        subtitle="Upload a Sellora .json theme package, paste theme JSON, or register a custom theme preset."
        maxWidthClass="max-w-2xl"
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <button
              type="button"
              onClick={() => { setImportMode('json'); setImportError(null); }}
              className={`py-1.5 rounded font-label text-label-md ${
                importMode === 'json'
                  ? 'bg-light-surface shadow-sm border border-light-outline-variant text-light-on-surface'
                  : 'text-light-on-surface-variant'
              }`}
            >
              Upload / Paste JSON
            </button>
            <button
              type="button"
              onClick={() => { setImportMode('manual'); setImportError(null); }}
              className={`py-1.5 rounded font-label text-label-md ${
                importMode === 'manual'
                  ? 'bg-light-surface shadow-sm border border-light-outline-variant text-light-on-surface'
                  : 'text-light-on-surface-variant'
              }`}
            >
              Quick Custom Theme
            </button>
          </div>

          {importMode === 'json' ? (
            <form onSubmit={handleImportJsonSubmit} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-4">
                <div className="flex items-center gap-2.5">
                  <FileJson className="w-5 h-5 text-light-primary" />
                  <div className="text-body-sm">
                    <p className="font-label text-light-on-surface">Upload theme .json file</p>
                    <p className="text-[12px] text-light-outline">Validated locally — zero executable scripts allowed.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => handleFileUpload(e.target.files?.[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-label-sm font-label hover:border-light-primary"
                  >
                    Choose file
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonInput(JSON.stringify(SAMPLE_THEME_JSON, null, 2))}
                    className="px-3 py-1.5 rounded text-label-sm font-label text-light-primary hover:underline"
                  >
                    Load sample
                  </button>
                </div>
              </div>

              <textarea
                rows={8}
                required
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"name": "My Custom Theme", "category": "fashion", "accentColor": "#6D28D9", "description": "..."}'
                className="w-full rounded-md border border-light-outline-variant bg-light-surface p-3 font-mono text-[12px] focus:border-light-primary focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPublish}
                    onChange={(e) => setAutoPublish(e.target.checked)}
                    className="w-4 h-4 accent-[#6D28D9]"
                  />
                  <span>Publish immediately after installing</span>
                </label>
                <button
                  type="button"
                  onClick={() => downloadJsonFile('sellora-starter-theme.json', SAMPLE_THEME_JSON)}
                  className="text-light-primary font-label text-label-sm hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Download starter template
                </button>
              </div>

              {importError && (
                <div className="rounded bg-red-50 border border-red-200 p-2.5 text-body-sm text-red-900 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" /> Validate, Import &amp; Install Theme
              </button>
            </form>
          ) : (
            <form onSubmit={handleManualImportSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Theme Name *</span>
                  <input type="text" required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="e.g. Nordic Streetwear" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Category</span>
                  <select value={mCategory} onChange={(e) => setMCategory(e.target.value as Exclude<ThemeCategory, 'all'>)} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface">
                    <option value="fashion">Fashion &amp; Apparel</option>
                    <option value="home">Home &amp; Living</option>
                    <option value="electronics">Electronics &amp; Tech</option>
                    <option value="beauty">Beauty &amp; Skincare</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Accent Color</span>
                  <div className="flex items-center gap-2">
                    <input type="color" value={mAccent} onChange={(e) => setMAccent(e.target.value)} className="w-10 h-9 rounded border border-light-outline-variant cursor-pointer" />
                    <input type="text" value={mAccent} onChange={(e) => setMAccent(e.target.value)} className="flex-1 rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono" />
                  </div>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Version</span>
                    <input type="text" value={mVersion} onChange={(e) => setMVersion(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm font-mono" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Author</span>
                    <input type="text" value={mAuthor} onChange={(e) => setMAuthor(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm" />
                  </label>
                </div>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Tags (comma separated)</span>
                <input type="text" value={mTags} onChange={(e) => setMTags(e.target.value)} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Description</span>
                <textarea rows={3} value={mDescription} onChange={(e) => setMDescription(e.target.value)} placeholder="Describe layout focus and target market..." className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
              </label>
              <label className="inline-flex items-center gap-2 text-body-sm cursor-pointer">
                <input type="checkbox" checked={autoPublish} onChange={(e) => setAutoPublish(e.target.checked)} className="w-4 h-4 accent-[#6D28D9]" />
                <span>Publish immediately after installing</span>
              </label>
              {importError && <p className="text-body-sm text-red-700">{importError}</p>}
              <button type="submit" className="w-full py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2">
                <Check className="w-4 h-4" /> Create &amp; Install Theme
              </button>
            </form>
          )}
        </div>
      </Modal>

      {/* Desktop / Mobile Live Preview Modal */}
      <Modal
        open={Boolean(previewTheme)}
        onClose={() => setPreviewTheme(null)}
        title={previewTheme ? `${previewTheme.name} — Live Preview` : ''}
        subtitle={previewTheme ? `${previewTheme.categoryLabel} · ${previewTheme.tags.join(' · ')}` : ''}
        maxWidthClass="max-w-3xl"
      >
        {previewTheme && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`px-3 py-1.5 rounded text-label-sm inline-flex items-center gap-1.5 border ${
                  previewMode === 'desktop'
                    ? 'border-light-primary bg-light-surface-container text-light-on-primary-container'
                    : 'border-light-outline-variant'
                }`}
              >
                <Monitor className="w-4 h-4" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`px-3 py-1.5 rounded text-label-sm inline-flex items-center gap-1.5 border ${
                  previewMode === 'mobile'
                    ? 'border-light-primary bg-light-surface-container text-light-on-primary-container'
                    : 'border-light-outline-variant'
                }`}
              >
                <Smartphone className="w-4 h-4" /> Mobile
              </button>
            </div>
            <div className="flex justify-center bg-light-surface-container-low p-4 rounded-md border border-light-outline-variant">
              <div
                className={`${
                  previewMode === 'desktop' ? 'w-full h-72' : 'w-64 h-80'
                } rounded-md overflow-hidden border border-light-outline-variant transition-all`}
              >
                <ThemeThumbnail theme={previewTheme} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
              <span className="font-headline text-title-lg tabular-nums">
                {previewTheme.isPremium
                  ? `${formatMoney(previewTheme.price)} · ${THEME_TIER_META[getThemeTier(previewTheme)].label} (Included on Advanced ${formatMoney(199)}/mo+)`
                  : `Free (${formatMoney(0)})`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewTheme;
                    setPreviewTheme(null);
                    setEditingTheme(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant font-label text-label-md hover:border-light-primary"
                >
                  <Pencil className="w-4 h-4" />
                  Edit theme
                </button>
                <button
                  type="button"
                  onClick={() => {
                    installTheme(previewTheme.id);
                    activateTheme(previewTheme.id);
                    setPreviewTheme(null);
                    navigate('storefront');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
                >
                  <ExternalLink className="w-4 h-4" />
                  Publish &amp; view
                </button>
                <button
                  type="button"
                  onClick={() => {
                    installTheme(previewTheme.id);
                    activateTheme(previewTheme.id);
                    setPreviewTheme(null);
                    navigate('builder');
                  }}
                  className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md"
                >
                  Install &amp; customize
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <EditThemeModal
        theme={editingTheme}
        onClose={() => setEditingTheme(null)}
        onSave={updateTheme}
        onResetDefault={resetThemeToDefault}
        onOpenBuilder={(themeId) => {
          installTheme(themeId);
          activateTheme(themeId);
          navigate('builder');
        }}
        allowPricingEdit
      />

      <ManualPaymentModal target={paymentTarget} onClose={() => setPaymentTarget(null)} />
    </MerchantShell>
  );
}
