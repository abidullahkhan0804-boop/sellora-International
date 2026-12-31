import { useEffect, useState, type FormEvent } from 'react';
import { Palette, RotateCcw, Save } from 'lucide-react';
import { Modal } from './Modal';
import { ALL_THEMES, THEME_TIER_META, getThemeTier } from '../data/seedData';
import type { StoreTheme, ThemeCategory } from '../types';

interface EditThemeModalProps {
  theme: StoreTheme | null;
  onClose: () => void;
  onSave: (themeId: string, patch: Partial<StoreTheme>) => void;
  onResetDefault?: (themeId: string) => void;
  onOpenBuilder?: (themeId: string) => void;
  allowPricingEdit?: boolean;
}

const FONT_OPTIONS: NonNullable<StoreTheme['fontFamily']>[] = [
  'Inter',
  'Plus Jakarta Sans',
  'DM Sans',
  'Georgia',
];

const CATEGORY_LABELS: Record<Exclude<ThemeCategory, 'all'>, string> = {
  home: 'Home & Living',
  fashion: 'Fashion & Apparel',
  electronics: 'Electronics & Tech',
  beauty: 'Beauty & Skincare',
};

export function EditThemeModal({
  theme,
  onClose,
  onSave,
  onResetDefault,
  onOpenBuilder,
  allowPricingEdit = true,
}: EditThemeModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Exclude<ThemeCategory, 'all'>>('home');
  const [categoryLabel, setCategoryLabel] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#6D28D9');
  const [primaryColor, setPrimaryColor] = useState('#111827');
  const [fontFamily, setFontFamily] = useState<NonNullable<StoreTheme['fontFamily']>>('Inter');
  const [styleTag, setStyleTag] = useState('');
  const [tags, setTags] = useState('');
  const [price, setPrice] = useState(0);

  useEffect(() => {
    if (!theme) return;
    setName(theme.name);
    setCategory(theme.category);
    setCategoryLabel(theme.categoryLabel);
    setDescription(theme.description);
    setAccentColor(/^#[0-9a-fA-F]{6}$/.test(theme.accentColor) ? theme.accentColor : '#6D28D9');
    setPrimaryColor(
      theme.primaryColor && /^#[0-9a-fA-F]{6}$/.test(theme.primaryColor)
        ? theme.primaryColor
        : '#111827',
    );
    setFontFamily(theme.fontFamily || 'Inter');
    setStyleTag(theme.styleTag || '');
    setTags((theme.tags || []).join(', '));
    setPrice(theme.isPremium ? theme.price : 0);
  }, [theme]);

  if (!theme) return null;

  const isBuiltIn = ALL_THEMES.some((t) => t.id === theme.id);
  const normalizedPrice = Math.max(0, Math.min(500, Math.round(Number(price) || 0)));
  const previewTier = getThemeTier({ isPremium: normalizedPrice > 0, price: normalizedPrice });
  const tierMeta = THEME_TIER_META[previewTier];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    const parsedTags = tags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    onSave(theme.id, {
      name: name.trim(),
      category,
      categoryLabel: categoryLabel.trim() || CATEGORY_LABELS[category],
      description: description.trim(),
      accentColor: /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : theme.accentColor,
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(primaryColor) ? primaryColor : theme.primaryColor,
      fontFamily,
      styleTag: styleTag.trim() || theme.styleTag,
      tags: parsedTags.length > 0 ? parsedTags : theme.tags,
      ...(allowPricingEdit
        ? {
            price: normalizedPrice,
            isPremium: normalizedPrice > 0,
            tier: previewTier,
          }
        : {}),
    });
    onClose();
  };

  return (
    <Modal
      open={Boolean(theme)}
      onClose={onClose}
      title={`Edit Theme — ${theme.name}`}
      subtitle="Customize colors, typography, category, tags, description, and pricing."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div
          className="rounded-md border border-light-outline-variant p-4 flex items-center justify-between gap-4"
          style={{
            background: `linear-gradient(120deg, ${accentColor}16 0%, #FFFFFF 60%, ${primaryColor}10 100%)`,
          }}
        >
          <div>
            <p
              className="text-[11px] uppercase tracking-wider font-medium"
              style={{ color: accentColor }}
            >
              {styleTag || 'Template Preview'}
            </p>
            <p
              className="text-title-lg font-semibold mt-0.5"
              style={{ fontFamily, color: primaryColor }}
            >
              {name || theme.name}
            </p>
            <p className="text-[12px] text-light-on-surface-variant">
              {categoryLabel || CATEGORY_LABELS[category]} · {fontFamily}
            </p>
          </div>
          <span className={`px-2.5 py-1 rounded text-[11px] font-medium shrink-0 ${tierMeta.badgeClass}`}>
            {tierMeta.label} · ${normalizedPrice}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Theme / Template Name *</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Category</span>
            <select
              value={category}
              onChange={(e) => {
                const next = e.target.value as Exclude<ThemeCategory, 'all'>;
                setCategory(next);
                setCategoryLabel(CATEGORY_LABELS[next]);
              }}
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            >
              <option value="home">Home &amp; Living</option>
              <option value="fashion">Fashion &amp; Apparel</option>
              <option value="electronics">Electronics &amp; Tech</option>
              <option value="beauty">Beauty &amp; Skincare</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Category Label</span>
            <input
              type="text"
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="e.g. Modern Streetwear"
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Style Tag</span>
            <input
              type="text"
              value={styleTag}
              onChange={(e) => setStyleTag(e.target.value)}
              placeholder="e.g. Editorial Grid"
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Accent Color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#6D28D9'}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-10 h-9 rounded border border-light-outline-variant cursor-pointer"
              />
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="flex-1 rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono focus:border-light-primary focus:outline-none"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Primary Text / Surface Color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(primaryColor) ? primaryColor : '#111827'}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-10 h-9 rounded border border-light-outline-variant cursor-pointer"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1 rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono focus:border-light-primary focus:outline-none"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Font Family</span>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as NonNullable<StoreTheme['fontFamily']>)}
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            >
              {FONT_OPTIONS.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>
          </label>

          {allowPricingEdit && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Price (USD — 0 for Free, 5–30 Pro)
              </span>
              <input
                type="number"
                min="0"
                max="500"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums focus:border-light-primary focus:outline-none"
              />
            </label>
          )}
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface">Tags (comma separated)</span>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Minimal, Fast, Mobile First"
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface">Description</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant">
          <div className="flex items-center gap-2">
            {isBuiltIn && onResetDefault && (
              <button
                type="button"
                onClick={() => {
                  onResetDefault(theme.id);
                  onClose();
                }}
                className="px-3 py-2 rounded border border-light-outline-variant text-label-sm font-label hover:border-light-primary inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset default
              </button>
            )}
            {onOpenBuilder && (
              <button
                type="button"
                onClick={() => {
                  onOpenBuilder(theme.id);
                  onClose();
                }}
                className="px-3 py-2 rounded border border-lavender-border bg-light-surface-container text-light-on-primary-container text-label-sm font-label inline-flex items-center gap-1.5"
              >
                <Palette className="w-3.5 h-3.5" /> Edit layout in Builder
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-light-outline-variant text-label-md font-label"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded bg-light-primary text-white text-label-md font-label inline-flex items-center gap-1.5 hover:opacity-95"
            >
              <Save className="w-4 h-4" /> Save changes
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
