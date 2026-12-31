import { useState, type DragEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Columns2,
  ExternalLink,
  Eye,
  EyeOff,
  Grid,
  GripVertical,
  History,
  LayoutGrid,
  LayoutTemplate,
  Mail,
  MessageSquareQuote,
  Monitor,
  Palette,
  PanelTop,
  PlusCircle,
  Redo2,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Video,
} from 'lucide-react';
import { DESIGN_IMAGES } from '../data/seedData';
import { useSellora } from '../context/SelloraContext';
import { SafeImage } from '../components/SafeImage';
import { Modal } from '../components/Modal';
import type { SectionType, StoreSection } from '../types';

const SECTION_ICONS: Record<SectionType, typeof PanelTop> = {
  announcement: PanelTop,
  hero: LayoutTemplate,
  featured_collection: LayoutGrid,
  product_grid: Grid,
  image_text: Columns2,
  testimonials: MessageSquareQuote,
  video: Video,
  newsletter: Mail,
};

const SECTION_TEMPLATES: { type: SectionType; label: string; description: string }[] = [
  { type: 'hero', label: 'Hero Banner', description: 'Full-width editorial banner with CTA.' },
  { type: 'featured_collection', label: 'Featured Collection', description: '3- or 4-column catalog showcase.' },
  { type: 'product_grid', label: 'Product Grid', description: 'Compact merchandise grid with quick prices.' },
  { type: 'image_text', label: 'Image with Text', description: 'Split storytelling block for brand craft.' },
  { type: 'testimonials', label: 'Testimonials', description: 'Customer quotes with clearly labeled demo badges.' },
  { type: 'video', label: 'Video Section', description: 'Studio film / campaign embed spotlight.' },
  { type: 'newsletter', label: 'Newsletter', description: 'Email capture block for new drops.' },
];

export function StoreBuilderPage() {
  const {
    navigate,
    activeStore,
    activeTheme,
    products,
    draftSections,
    updateDraftSections,
    brandTokens,
    updateBrandTokens,
    builderVersions,
    restoreBuilderVersion,
    canUndo,
    canRedo,
    undoDraft,
    redoDraft,
    saveDraft,
    publishDraft,
  } = useSellora();

  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [leftTab, setLeftTab] = useState<'sections' | 'brand'>('sections');
  const [selectedId, setSelectedId] = useState<string>(draftSections[1]?.id || draftSections[0]?.id);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const selectedSection =
    draftSections.find((s) => s.id === selectedId) || draftSections[0] || null;

  const updateSectionSettings = (id: string, patch: Partial<StoreSection['settings']>) => {
    const next = draftSections.map((s) =>
      s.id === id ? { ...s, settings: { ...s.settings, ...patch } } : s,
    );
    updateDraftSections(next, true);
  };

  const toggleVisibility = (id: string) => {
    const next = draftSections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s));
    updateDraftSections(next, true);
  };

  const deleteSection = (id: string) => {
    if (draftSections.length <= 1) return;
    const next = draftSections.filter((s) => s.id !== id);
    updateDraftSections(next, true);
    if (selectedId === id) setSelectedId(next[0].id);
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draftSections.length) return;
    const next = [...draftSections];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updateDraftSections(next, true);
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    if (id !== draggedId) setDragOverId(id);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    setDraggedId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId) return;
    const fromIdx = draftSections.findIndex((s) => s.id === sourceId);
    const toIdx = draftSections.findIndex((s) => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...draftSections];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateDraftSections(next, true);
  };

  const addSection = (type: SectionType) => {
    const id = `sec-${type}-${Date.now()}`;
    const defaults: Record<SectionType, StoreSection> = {
      announcement: {
        id,
        type: 'announcement',
        label: 'Announcement Bar',
        visible: true,
        settings: { announcementText: 'Free shipping on qualifying orders' },
      },
      hero: {
        id,
        type: 'hero',
        label: 'Hero Banner',
        visible: true,
        settings: {
          badge: 'New Release',
          heading: 'Sculpted for calm interiors',
          subheading: 'Limited stoneware and lighting editions now available.',
          buttonLabel: 'Explore pieces',
          alignment: 'center',
          scrimOpacity: 55,
          image: DESIGN_IMAGES.heroStorefront,
        },
      },
      featured_collection: {
        id,
        type: 'featured_collection',
        label: 'Featured Collection',
        visible: true,
        settings: { heading: 'New arrivals', subheading: 'Curated seasonal objects', columns: 3 },
      },
      product_grid: {
        id,
        type: 'product_grid',
        label: 'Product Grid',
        visible: true,
        settings: { heading: 'Best sellers', subheading: 'Most loved by customers', columns: 3 },
      },
      image_text: {
        id,
        type: 'image_text',
        label: 'Image with Text',
        visible: true,
        settings: {
          badge: 'Studio Story',
          heading: 'Natural materials, enduring craft.',
          body: 'Each piece is hand-finished by independent workshops.',
          buttonLabel: 'Read our story',
          image: DESIGN_IMAGES.oakTray,
        },
      },
      testimonials: {
        id,
        type: 'testimonials',
        label: 'Testimonials',
        visible: true,
        settings: { heading: 'Customer notes', subheading: 'Demo reviews for storefront preview' },
      },
      video: {
        id,
        type: 'video',
        label: 'Video Spotlight',
        visible: true,
        settings: {
          heading: 'Inside the studio',
          subheading: 'Watch how our winter pieces are wheel-thrown and glazed.',
          videoUrl: '',
        },
      },
      newsletter: {
        id,
        type: 'newsletter',
        label: 'Newsletter',
        visible: true,
        settings: {
          heading: 'Stay in touch',
          subheading: 'Early access to small-batch drops.',
          buttonLabel: 'Subscribe',
        },
      },
    };
    const next = [...draftSections, defaults[type]];
    updateDraftSections(next, true);
    setSelectedId(id);
    setAddModalOpen(false);
  };

  const previewWidthClass =
    viewport === 'desktop' ? 'max-w-4xl' : viewport === 'tablet' ? 'max-w-md' : 'max-w-xs';

  const previewProducts = products.slice(0, 3);
  const accent = brandTokens.accentColor || activeTheme.accentColor || '#6D28D9';

  return (
    <div
      className="min-h-screen bg-light-surface-dim text-light-on-surface flex flex-col"
      style={{ fontFamily: brandTokens.fontFamily }}
    >
      {/* Top Builder Chrome */}
      <header className="sticky top-0 z-30 min-h-14 py-2 bg-light-surface border-b border-light-outline-variant px-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low font-label text-label-md"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit</span>
          </button>
          <div className="h-5 w-px bg-light-outline-variant" />
          <span className="font-title text-title-md">{activeStore.name}</span>
          <button
            type="button"
            onClick={() => navigate('themes')}
            className="hidden sm:inline px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-primary-container font-label text-label-sm"
          >
            {activeTheme.name}
          </button>
        </div>

        <div className="hidden md:flex items-center gap-1 p-1 rounded bg-light-surface-container-low border border-light-outline-variant">
          {(
            [
              { id: 'desktop', label: 'Desktop', icon: Monitor },
              { id: 'tablet', label: 'Tablet', icon: Tablet },
              { id: 'mobile', label: 'Mobile', icon: Smartphone },
            ] as const
          ).map((vp) => {
            const Icon = vp.icon;
            return (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewport(vp.id)}
                className={`px-2.5 py-1 rounded font-label text-label-sm inline-flex items-center gap-1 ${
                  viewport === vp.id ? 'bg-light-surface text-light-primary shadow-sm' : 'text-light-on-surface-variant'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {vp.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!canUndo}
            onClick={undoDraft}
            aria-label="Undo"
            className="hidden sm:inline-flex w-8 h-8 rounded border border-light-outline-variant bg-light-surface disabled:opacity-40 items-center justify-center"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={redoDraft}
            aria-label="Redo"
            className="hidden sm:inline-flex w-8 h-8 rounded border border-light-outline-variant bg-light-surface disabled:opacity-40 items-center justify-center"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
            title="Version history"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Versions</span>
          </button>
          <button
            type="button"
            onClick={saveDraft}
            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={publishDraft}
            className="px-3.5 py-1.5 rounded bg-light-primary text-white font-label text-label-sm"
          >
            Publish
          </button>
          <button
            type="button"
            onClick={() => navigate('storefront')}
            aria-label="Open live storefront"
            className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface flex items-center justify-center hover:text-light-primary"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 3-Pane Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Rail: Sections & Brand Settings */}
        <aside className="lg:col-span-3 bg-light-surface border-b lg:border-b-0 lg:border-r border-light-outline-variant p-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container-low border border-light-outline-variant">
            <button
              type="button"
              onClick={() => setLeftTab('sections')}
              className={`py-1.5 rounded font-label text-label-sm ${
                leftTab === 'sections' ? 'bg-light-surface text-light-primary shadow-sm' : 'text-light-on-surface-variant'
              }`}
            >
              Sections
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('brand')}
              className={`py-1.5 rounded font-label text-label-sm inline-flex items-center justify-center gap-1 ${
                leftTab === 'brand' ? 'bg-light-surface text-light-primary shadow-sm' : 'text-light-on-surface-variant'
              }`}
            >
              <Palette className="w-3.5 h-3.5" /> Brand
            </button>
          </div>

          {leftTab === 'sections' ? (
            <div className="flex flex-col gap-1.5">
              {draftSections.map((section, idx) => {
                const Icon = SECTION_ICONS[section.type];
                const isSelected = selectedSection?.id === section.id;
                const isDragOver = dragOverId === section.id;
                return (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, section.id)}
                    onDragOver={(e) => handleDragOver(e, section.id)}
                    onDragLeave={() => setDragOverId(null)}
                    onDrop={(e) => handleDrop(e, section.id)}
                    onClick={() => setSelectedId(section.id)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border cursor-pointer ${
                      isSelected
                        ? 'border-light-primary bg-light-surface-container'
                        : 'border-light-outline-variant hover:bg-light-surface-container-low'
                    } ${isDragOver ? 'ring-2 ring-light-primary' : ''} ${!section.visible ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 shrink-0 text-light-outline cursor-grab" />
                      <Icon className="w-3.5 h-3.5 shrink-0 text-light-primary" />
                      <span className="font-label text-label-sm truncate">{section.label}</span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); moveSection(idx, -1); }}
                        disabled={idx === 0}
                        className="p-0.5 text-light-outline hover:text-light-on-surface disabled:opacity-25"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); moveSection(idx, 1); }}
                        disabled={idx === draftSections.length - 1}
                        className="p-0.5 text-light-outline hover:text-light-on-surface disabled:opacity-25"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleVisibility(section.id); }}
                        className="p-0.5 text-light-outline hover:text-light-primary"
                      >
                        {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="mt-2 w-full py-2 rounded border border-dashed border-lavender-border bg-light-surface-container text-light-primary font-label text-label-sm inline-flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" /> Add section
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Logo wordmark</span>
                <input
                  type="text"
                  value={brandTokens.logoText}
                  onChange={(e) => updateBrandTokens({ logoText: e.target.value })}
                  className="rounded border border-light-outline-variant px-3 py-1.5 text-body-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Primary</span>
                  <input
                    type="color"
                    value={brandTokens.primaryColor}
                    onChange={(e) => updateBrandTokens({ primaryColor: e.target.value })}
                    className="w-full h-9 rounded border border-light-outline-variant"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Accent</span>
                  <input
                    type="color"
                    value={brandTokens.accentColor}
                    onChange={(e) => updateBrandTokens({ accentColor: e.target.value })}
                    className="w-full h-9 rounded border border-light-outline-variant"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Typography</span>
                <select
                  value={brandTokens.fontFamily}
                  onChange={(e) =>
                    updateBrandTokens({
                      fontFamily: e.target.value as 'Inter' | 'Plus Jakarta Sans' | 'Georgia',
                    })
                  }
                  className="rounded border border-light-outline-variant px-3 py-1.5 text-body-sm bg-light-surface"
                >
                  <option value="Inter">Inter (Modern Sans)</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Georgia">Georgia (Editorial Serif)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Footer note</span>
                <textarea
                  rows={2}
                  value={brandTokens.footerNote}
                  onChange={(e) => updateBrandTokens({ footerNote: e.target.value })}
                  className="rounded border border-light-outline-variant px-3 py-1.5 text-body-sm"
                />
              </label>
            </div>
          )}
        </aside>

        {/* Center Preview */}
        <main className="lg:col-span-6 p-6 flex flex-col items-center justify-start overflow-y-auto">
          <div
            className={`w-full ${previewWidthClass} rounded-md border border-light-outline-variant bg-light-surface shadow-md overflow-hidden transition-all`}
          >
            {draftSections.map((section) => {
              if (!section.visible) return null;
              const isSelected = selectedSection?.id === section.id;

              if (section.type === 'announcement') {
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedId(section.id)}
                    className={`cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                  >
                    <div className="px-4 py-2 bg-dark-navy text-white text-center text-label-sm">
                      {section.settings.announcementText}
                    </div>
                    <div className="px-5 h-12 border-b border-light-outline-variant flex items-center justify-between">
                      <span
                        className="font-headline text-title-md tracking-tight uppercase"
                        style={{ color: brandTokens.primaryColor }}
                      >
                        {brandTokens.logoText || activeStore.name}
                      </span>
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                  </div>
                );
              }

              if (section.type === 'hero') {
                const scrimAlpha = (section.settings.scrimOpacity ?? 55) / 100;
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedId(section.id)}
                    className={`relative h-56 cursor-pointer overflow-hidden ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                  >
                    <SafeImage
                      src={section.settings.image || DESIGN_IMAGES.heroStorefront}
                      alt="Hero"
                      className="w-full h-full object-cover"
                      fallbackLabel={activeStore.name}
                    />
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 gap-2.5"
                      style={{ backgroundColor: `rgba(17,24,39,${scrimAlpha})` }}
                    >
                      <h2 className="font-display text-display-md-mobile text-white">
                        {section.settings.heading}
                      </h2>
                      <p className="text-body-sm text-white/90 max-w-md">
                        {section.settings.subheading}
                      </p>
                      <span
                        className="px-4 py-1.5 rounded text-white text-label-sm"
                        style={{ backgroundColor: accent }}
                      >
                        {section.settings.buttonLabel}
                      </span>
                    </div>
                  </div>
                );
              }

              if (section.type === 'featured_collection' || section.type === 'product_grid') {
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedId(section.id)}
                    className={`p-5 flex flex-col gap-3 cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                  >
                    <h3 className="font-title text-title-md">{section.settings.heading}</h3>
                    <div className={`grid gap-3 ${viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                      {previewProducts.map((p) => (
                        <div key={p.id} className="flex flex-col gap-1">
                          <SafeImage
                            src={p.image}
                            alt={p.title}
                            className="w-full h-24 object-cover rounded border border-light-outline-variant"
                            fallbackLabel={p.title}
                          />
                          <p className="text-label-sm truncate">{p.title}</p>
                          <p className="text-[11px] text-light-outline tabular-nums">
                            ${(p.salePrice ?? p.price).toFixed(2)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              if (section.type === 'image_text') {
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedId(section.id)}
                    className={`p-5 bg-light-surface-container-low cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                  >
                    <div className={`grid gap-4 items-center ${viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      <SafeImage
                        src={section.settings.image || DESIGN_IMAGES.oakTray}
                        alt={section.settings.heading || 'Story'}
                        className="w-full h-32 object-cover rounded"
                        fallbackLabel="Story"
                      />
                      <div>
                        <p className="text-[11px] font-medium" style={{ color: accent }}>
                          {section.settings.badge}
                        </p>
                        <h3 className="font-title text-title-md">{section.settings.heading}</h3>
                        <p className="text-body-sm text-light-on-surface-variant mt-1">{section.settings.body}</p>
                      </div>
                    </div>
                  </div>
                );
              }

              if (section.type === 'testimonials') {
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedId(section.id)}
                    className={`p-5 border-t border-light-outline-variant cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                  >
                    <p className="font-title text-title-md text-center">{section.settings.heading}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                      <div className="p-3 rounded bg-light-surface-container-low text-body-sm">
                        &ldquo;Fast delivery and gorgeous stoneware quality.&rdquo; — Demo Buyer
                      </div>
                      <div className="p-3 rounded bg-light-surface-container-low text-body-sm">
                        &ldquo;Clean checkout and responsive support.&rdquo; — Demo Buyer
                      </div>
                    </div>
                  </div>
                );
              }

              if (section.type === 'video') {
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedId(section.id)}
                    className={`p-6 bg-dark-navy text-white text-center cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                  >
                    <Video className="w-8 h-8 mx-auto text-accent-lavender mb-2" />
                    <p className="font-title text-title-md">{section.settings.heading}</p>
                    <p className="text-body-sm text-white/75 mt-1">{section.settings.subheading}</p>
                  </div>
                );
              }

              return (
                <div
                  key={section.id}
                  onClick={() => setSelectedId(section.id)}
                  className={`p-5 text-center border-t border-light-outline-variant cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-light-primary' : ''}`}
                >
                  <p className="font-title text-title-md">{section.settings.heading}</p>
                  <p className="text-body-sm text-light-on-surface-variant">{section.settings.subheading}</p>
                </div>
              );
            })}
            <div className="px-5 py-4 bg-light-surface-container-low border-t border-light-outline-variant text-center text-[11px] text-light-outline">
              {brandTokens.footerNote}
            </div>
          </div>
        </main>

        {/* Right Inspector */}
        <aside className="lg:col-span-3 bg-light-surface border-t lg:border-t-0 lg:border-l border-light-outline-variant p-4 flex flex-col gap-4">
          {selectedSection ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
                <div>
                  <h2 className="font-title text-title-md">{selectedSection.label}</h2>
                  <p className="text-[11px] text-light-outline">Inspector</p>
                </div>
                <SlidersHorizontal className="w-4 h-4 text-light-outline" />
              </div>

              {selectedSection.type === 'announcement' ? (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Announcement text</span>
                  <input
                    type="text"
                    value={selectedSection.settings.announcementText || ''}
                    onChange={(e) =>
                      updateSectionSettings(selectedSection.id, { announcementText: e.target.value })
                    }
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                  />
                </label>
              ) : (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Heading</span>
                    <input
                      type="text"
                      value={selectedSection.settings.heading || ''}
                      onChange={(e) =>
                        updateSectionSettings(selectedSection.id, { heading: e.target.value })
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Subheading</span>
                    <textarea
                      rows={2}
                      value={selectedSection.settings.subheading || ''}
                      onChange={(e) =>
                        updateSectionSettings(selectedSection.id, { subheading: e.target.value })
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                </>
              )}

              {selectedSection.type === 'video' && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Video URL</span>
                  <input
                    type="url"
                    value={selectedSection.settings.videoUrl || ''}
                    onChange={(e) =>
                      updateSectionSettings(selectedSection.id, { videoUrl: e.target.value })
                    }
                    placeholder="https://..."
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                  />
                </label>
              )}

              {selectedSection.type === 'hero' && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    Overlay opacity ({selectedSection.settings.scrimOpacity ?? 55}%)
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={85}
                    value={selectedSection.settings.scrimOpacity ?? 55}
                    onChange={(e) =>
                      updateSectionSettings(selectedSection.id, { scrimOpacity: Number(e.target.value) })
                    }
                    className="accent-[#6D28D9]"
                  />
                </label>
              )}

              <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => toggleVisibility(selectedSection.id)}
                  className="text-label-sm text-light-on-surface-variant hover:text-light-on-surface"
                >
                  {selectedSection.visible ? 'Hide' : 'Show'}
                </button>
                {draftSections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteSection(selectedSection.id)}
                    className="inline-flex items-center gap-1 text-label-sm text-light-error"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
            </>
          ) : null}
        </aside>
      </div>

      {/* Add Section Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add storefront section"
      >
        <div className="grid grid-cols-1 gap-2">
          {SECTION_TEMPLATES.map((tpl) => {
            const Icon = SECTION_ICONS[tpl.type];
            return (
              <button
                key={tpl.type}
                type="button"
                onClick={() => addSection(tpl.type)}
                className="w-full text-left p-3 rounded border border-light-outline-variant hover:border-light-primary flex items-start gap-3"
              >
                <Icon className="w-5 h-5 text-light-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-label text-label-md">{tpl.label}</p>
                  <p className="text-[11px] text-light-on-surface-variant">{tpl.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Version History Modal */}
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Revision history"
        subtitle="Restore any previously published storefront layout and brand tokens."
      >
        <div className="divide-y divide-light-outline-variant">
          {builderVersions.map((ver) => (
            <div key={ver.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-label text-label-md">{ver.label}</p>
                <p className="text-[11px] text-light-outline">{ver.timestamp}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  restoreBuilderVersion(ver.id);
                  setHistoryOpen(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant text-label-sm hover:border-light-primary"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore
              </button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
