import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DESIGN_IMAGES } from '../data/seedData';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import type { Product, ProductVariant } from '../types';
import { Modal } from './Modal';

const IMAGE_PRESETS = [
  { label: 'Stoneware Vase', url: DESIGN_IMAGES.ceramicVase },
  { label: 'Brass Lamp', url: DESIGN_IMAGES.brassLamp },
  { label: 'Linen Throw', url: DESIGN_IMAGES.linenThrow },
  { label: 'White Oak Tray', url: DESIGN_IMAGES.oakTray },
];

export function AddProductModal() {
  const {
    addProductModalOpen,
    setAddProductModalOpen,
    editingProduct,
    setEditingProduct,
    addProduct,
    updateProduct,
    collections,
    showToast,
  } = useSellora();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<Product['category']>('Objects');
  const [collectionId, setCollectionId] = useState('');
  const [sku, setSku] = useState('KH-OBJ-042');
  const [barcode, setBarcode] = useState('');
  const [price, setPrice] = useState('84');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState('25');
  const [status, setStatus] = useState<Product['status']>('Published');
  const [image, setImage] = useState<string>(DESIGN_IMAGES.ceramicVase);
  const [videoUrl, setVideoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [aiLoading, setAiLoading] = useState<'desc' | 'seo' | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (editingProduct) {
      setTitle(editingProduct.title);
      setSubtitle(editingProduct.subtitle);
      setCategory(editingProduct.category);
      setCollectionId(editingProduct.collectionId || '');
      setSku(editingProduct.sku);
      setBarcode(editingProduct.barcode || '');
      setPrice(String(editingProduct.price));
      setSalePrice(editingProduct.salePrice ? String(editingProduct.salePrice) : '');
      setStock(String(editingProduct.stock));
      setStatus(editingProduct.status);
      setImage(editingProduct.image);
      setVideoUrl(editingProduct.videoUrl || '');
      setDescription(editingProduct.description);
      setSeoTitle(editingProduct.seoTitle || '');
      setSeoDescription(editingProduct.seoDescription || '');
      setVariants(editingProduct.variants || []);
    } else if (addProductModalOpen) {
      setTitle('');
      setSubtitle('');
      setCategory('Objects');
      setCollectionId(collections[0]?.id || '');
      setSku(`KH-${Date.now().toString().slice(-4)}`);
      setBarcode('');
      setPrice('84');
      setSalePrice('');
      setStock('25');
      setStatus('Published');
      setImage(DESIGN_IMAGES.ceramicVase);
      setVideoUrl('');
      setDescription('');
      setSeoTitle('');
      setSeoDescription('');
      setVariants([]);
    }
    setAiError(null);
  }, [addProductModalOpen, collections, editingProduct]);

  const close = () => {
    setAddProductModalOpen(false);
    setEditingProduct(null);
  };

  const handleGenerateDescription = async () => {
    if (!title.trim()) {
      setAiError('Enter a product title first so Gemini can write a tailored description.');
      return;
    }
    setAiError(null);
    setAiLoading('desc');
    try {
      const res = await selloraApi.generateProductDescription({
        title: title.trim(),
        category,
        highlights: subtitle.trim() || undefined,
        tone: 'editorial',
      });
      setDescription(res.description);
      showToast('AI description generated');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not generate description. Check GEMINI_API_KEY in Settings > Secrets.',
      );
    } finally {
      setAiLoading(null);
    }
  };

  const handleGenerateSeo = async () => {
    if (!title.trim()) {
      setAiError('Enter a product title first to generate SEO metadata.');
      return;
    }
    setAiError(null);
    setAiLoading('seo');
    try {
      const res = await selloraApi.generateSeo({
        title: title.trim(),
        category,
        description: description.trim() || undefined,
      });
      setSeoTitle(res.seoTitle);
      setSeoDescription(res.metaDescription);
      showToast('AI SEO metadata generated');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not generate SEO. Check GEMINI_API_KEY in Settings > Secrets.',
      );
    } finally {
      setAiLoading(null);
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      { id: `var-${Date.now()}`, size: 'Standard', color: 'Natural', stock: 10 },
    ]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || `${category} · Small batch edition`,
      category,
      collectionId: collectionId || undefined,
      sku: sku.trim() || `KH-${Date.now().toString().slice(-4)}`,
      barcode: barcode.trim() || undefined,
      price: Math.max(1, Number(price) || 0),
      salePrice: salePrice.trim() ? Math.max(0, Number(salePrice) || 0) : undefined,
      stock: Math.max(0, Number(stock) || 0),
      status,
      image,
      videoUrl: videoUrl.trim() || undefined,
      description:
        description.trim() || 'Crafted in limited runs using natural, enduring materials.',
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
      variants: variants.length > 0 ? variants : undefined,
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, payload);
      close();
    } else {
      const ok = addProduct(payload);
      if (ok) close();
    }
  };

  return (
    <Modal
      open={addProductModalOpen || Boolean(editingProduct)}
      onClose={close}
      title={editingProduct ? 'Edit product' : 'Add product'}
      subtitle="Manage catalog details, media, variants, SEO, and AI copy."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-h-[75vh] overflow-y-auto pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="font-label text-label-md text-light-on-surface">Product title</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cast Iron Tea Kettle"
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Product['status'])}
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
            >
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Low stock">Low stock</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
            >
              <option value="Objects">Objects</option>
              <option value="Lighting">Lighting</option>
              <option value="Textiles">Textiles</option>
              <option value="Tableware">Tableware</option>
              <option value="Apparel">Apparel</option>
              <option value="Electronics">Electronics</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Collection</span>
            <select
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
            >
              <option value="">None</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Price ($)</span>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md tabular-nums focus:border-light-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Sale price ($)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="Optional"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md tabular-nums focus:border-light-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Stock</span>
            <input
              type="number"
              min="0"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md tabular-nums focus:border-light-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">SKU</span>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm focus:border-light-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Barcode / GTIN</span>
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. 896100048291"
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm focus:border-light-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Product video URL (optional)</span>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://..."
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md">Short material detail</span>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g. Matte charcoal iron · 800ml"
            className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
          />
        </label>

        {/* AI-assisted Description */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md">Description</span>
            <button
              type="button"
              disabled={aiLoading !== null}
              onClick={handleGenerateDescription}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-light-surface-container text-light-on-primary-container border border-lavender-border font-label text-label-sm hover:bg-light-primary-container/60 disabled:opacity-50"
            >
              {aiLoading === 'desc' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-light-primary" />
              )}
              <span>AI Write Description</span>
            </button>
          </div>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe craftsmanship, dimensions, and care..."
            className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
          />
        </div>

        {aiError && (
          <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-body-sm text-red-800">
            {aiError}
          </div>
        )}

        {/* Variants */}
        <div className="rounded-md border border-light-outline-variant p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md">Size & Color Variants</span>
            <button
              type="button"
              onClick={addVariantRow}
              className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add variant</span>
            </button>
          </div>
          {variants.length === 0 ? (
            <p className="text-body-sm text-light-on-surface-variant">
              No variants added — product sells as a single SKU.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {variants.map((v, idx) => (
                <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={v.size}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, size: e.target.value } : item)),
                      )
                    }
                    placeholder="Size"
                    className="col-span-4 rounded border border-light-outline-variant px-2 py-1.5 text-body-sm"
                  />
                  <input
                    type="text"
                    value={v.color}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item)),
                      )
                    }
                    placeholder="Color"
                    className="col-span-4 rounded border border-light-outline-variant px-2 py-1.5 text-body-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    value={v.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stock: Math.max(0, Number(e.target.value) || 0) } : item,
                        ),
                      )
                    }
                    placeholder="Qty"
                    className="col-span-3 rounded border border-light-outline-variant px-2 py-1.5 text-body-sm tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove variant"
                    className="col-span-1 flex items-center justify-center text-light-outline hover:text-light-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SEO */}
        <div className="rounded-md border border-light-outline-variant p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md">Search Engine Optimization (SEO)</span>
            <button
              type="button"
              disabled={aiLoading !== null}
              onClick={handleGenerateSeo}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-light-surface-container text-light-on-primary-container border border-lavender-border font-label text-label-sm hover:bg-light-primary-container/60 disabled:opacity-50"
            >
              {aiLoading === 'seo' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-light-primary" />
              )}
              <span>AI Generate SEO</span>
            </button>
          </div>
          <input
            type="text"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="SEO Title (max 60 chars)"
            className="rounded border border-light-outline-variant px-3 py-1.5 text-body-sm focus:border-light-primary focus:outline-none"
          />
          <textarea
            rows={2}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="Meta description (max 155 chars)"
            className="rounded border border-light-outline-variant px-3 py-1.5 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </div>

        {/* Image selector */}
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-light-on-surface">Product image</span>
          <div className="grid grid-cols-4 gap-2">
            {IMAGE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setImage(preset.url)}
                className={`rounded overflow-hidden border-2 transition-colors ${
                  image === preset.url
                    ? 'border-light-primary'
                    : 'border-light-outline-variant hover:border-light-outline'
                }`}
                title={preset.label}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-14 object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant sticky bottom-0 bg-light-surface">
          <button
            type="button"
            onClick={close}
            className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95"
          >
            {editingProduct ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
