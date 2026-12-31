import { useState, type FormEvent } from 'react';
import {
  FileText,
  FolderKanban,
  Link2,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MerchantShell } from '../components/MerchantShell';
import { AdStudioWorkspace } from '../components/AdStudioWorkspace';
import { useSellora } from '../context/SelloraContext';
import { DESIGN_IMAGES } from '../data/seedData';
import type { DiscountCoupon } from '../types';

export function CollectionsPage() {
  const { collections, products, addCollection, deleteCollection } = useSellora();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCollection({
      title: title.trim(),
      slug: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: description.trim() || 'Curated collection',
      featured,
      image: DESIGN_IMAGES.linenThrow,
    });
    setTitle('');
    setDescription('');
  };

  return (
    <MerchantShell activeRoute="collections">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Collections</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Group products into curated collections for your storefront and seasonal drops.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-md bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <label className="md:col-span-4 flex flex-col gap-1">
          <span className="font-label text-label-sm">Collection title</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Autumn Dining"
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
          />
        </label>
        <label className="md:col-span-5 flex flex-col gap-1">
          <span className="font-label text-label-sm">Description</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short editorial summary"
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
          />
        </label>
        <div className="md:col-span-3 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 text-label-sm cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="accent-[#6D28D9]"
            />
            Featured
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {collections.map((col) => {
          const itemCount = products.filter((p) => p.collectionId === col.id).length;
          return (
            <article
              key={col.id}
              className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded bg-light-surface-container text-light-primary flex items-center justify-center">
                    <FolderKanban className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-title text-title-md">{col.title}</h2>
                    <p className="font-mono text-[11px] text-light-outline">/{col.slug}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCollection(col.id)}
                  aria-label={`Delete ${col.title}`}
                  className="text-light-outline hover:text-light-error"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-body-sm text-light-on-surface-variant">{col.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant text-label-sm">
                <span className="tabular-nums text-light-on-surface-variant">
                  {itemCount} product(s)
                </span>
                {col.featured && (
                  <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container">
                    Featured
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </MerchantShell>
  );
}

export function PagesManagerPage() {
  const { pages, savePage, deletePage } = useSellora();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [body, setBody] = useState('');
  const [published, setPublished] = useState(true);

  const loadForEdit = (id: string) => {
    const pg = pages.find((p) => p.id === id);
    if (!pg) return;
    setEditingId(pg.id);
    setTitle(pg.title);
    setSlug(pg.slug);
    setBody(pg.body);
    setPublished(pg.published);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setBody('');
    setPublished(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    savePage({
      id: editingId || undefined,
      title: title.trim(),
      slug: (slug.trim() || title.trim()).toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      body: body.trim(),
      published,
    });
    resetForm();
  };

  return (
    <MerchantShell activeRoute="pages">
      <div>
        <h1 className="font-headline text-headline-lg">Pages</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Manage About, Contact, Shipping, and Return Policy pages rendered on your storefront.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <section className="lg:col-span-5 rounded-md bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant self-start">
          {pages.map((pg) => (
            <div key={pg.id} className="p-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => loadForEdit(pg.id)}
                className="flex items-center gap-2.5 text-left min-w-0"
              >
                <FileText className="w-4 h-4 text-light-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-label text-label-md truncate">{pg.title}</p>
                  <p className="font-mono text-[11px] text-light-outline">
                    /{pg.slug} · {pg.published ? 'Published' : 'Draft'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => deletePage(pg.id)}
                className="text-light-outline hover:text-light-error"
                aria-label={`Delete ${pg.title}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </section>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md">
              {editingId ? 'Edit page' : 'Create new page'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-label-sm text-light-primary hover:underline"
              >
                + New page
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Page title (e.g. Return Policy)"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
            />
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="URL slug (e.g. returns)"
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
            />
          </div>
          <textarea
            rows={7}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write storefront policy or story copy..."
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm leading-relaxed"
          />
          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-label-sm cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="accent-[#6D28D9]"
              />
              Published on storefront
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md"
            >
              {editingId ? 'Update page' : 'Save page'}
            </button>
          </div>
        </form>
      </div>
    </MerchantShell>
  );
}

export function NavigationPage() {
  const { navLinks, addNavLink, deleteNavLink } = useSellora();
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('#catalog');
  const [location, setLocation] = useState<'header' | 'footer'>('header');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    addNavLink({ location, label: label.trim(), url: url.trim() || '#' });
    setLabel('');
  };

  return (
    <MerchantShell activeRoute="navigation">
      <div>
        <h1 className="font-headline text-headline-lg">Navigation</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Configure header and footer links displayed inside your live Customer Storefront.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-md bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Menu</span>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value as 'header' | 'footer')}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
          >
            <option value="header">Header menu</option>
            <option value="footer">Footer menu</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Label</span>
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Shipping Policy"
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Target / slug</span>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="#shipping"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
          />
        </label>
        <button
          type="submit"
          className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add link</span>
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['header', 'footer'] as const).map((loc) => (
          <section
            key={loc}
            className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-light-outline-variant bg-light-surface-container-low font-title text-title-md capitalize">
              {loc} links
            </div>
            <div className="divide-y divide-light-outline-variant">
              {navLinks
                .filter((n) => n.location === loc)
                .map((link) => (
                  <div key={link.id} className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Link2 className="w-4 h-4 text-light-primary" />
                      <div>
                        <p className="font-label text-label-md">{link.label}</p>
                        <p className="font-mono text-[11px] text-light-outline">{link.url}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteNavLink(link.id)}
                      className="text-light-outline hover:text-light-error"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </MerchantShell>
  );
}

export function DiscountsPage() {
  const { discounts, activeStore, addDiscount, toggleDiscount, deleteDiscount } = useSellora();
  const [code, setCode] = useState('');
  const [type, setType] = useState<DiscountCoupon['type']>('percentage');
  const [value, setValue] = useState('15');
  const [minSpend, setMinSpend] = useState('50');
  const [usageLimit, setUsageLimit] = useState('200');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    addDiscount({
      storeId: activeStore.id,
      code: code.trim().toUpperCase(),
      type,
      value: type === 'free_shipping' ? 0 : Math.max(1, Number(value) || 0),
      minSpend: Math.max(0, Number(minSpend) || 0),
      usageLimit: Math.max(1, Number(usageLimit) || 100),
      active: true,
    });
    setCode('');
  };

  return (
    <MerchantShell activeRoute="discounts">
      <div>
        <h1 className="font-headline text-headline-lg">Discounts & Coupons</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Active storefront coupons are validated live during customer checkout.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-md bg-light-surface border border-light-outline-variant p-5 grid grid-cols-2 md:grid-cols-6 gap-3 items-end"
      >
        <label className="flex flex-col gap-1 col-span-2 md:col-span-1">
          <span className="font-label text-label-sm">Coupon code</span>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="WINTER15"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm uppercase"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Type</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as DiscountCoupon['type'])}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
          >
            <option value="percentage">% Off</option>
            <option value="fixed">Fixed $</option>
            <option value="free_shipping">Free shipping</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Value</span>
          <input
            type="number"
            disabled={type === 'free_shipping'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums disabled:opacity-50"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Min spend ($)</span>
          <input
            type="number"
            value={minSpend}
            onChange={(e) => setMinSpend(e.target.value)}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Limit</span>
          <input
            type="number"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
          />
        </label>
        <button
          type="submit"
          className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md"
        >
          Create
        </button>
      </form>

      <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-5 py-3 font-label">Code</th>
                <th className="px-5 py-3 font-label">Offer</th>
                <th className="px-5 py-3 font-label">Scope</th>
                <th className="px-5 py-3 font-label">Usage</th>
                <th className="px-5 py-3 font-label">Status</th>
                <th className="px-5 py-3 font-label text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {discounts.map((d) => (
                <tr key={d.id}>
                  <td className="px-5 py-3 font-mono font-semibold text-light-primary flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5" /> {d.code}
                  </td>
                  <td className="px-5 py-3">
                    {d.type === 'percentage'
                      ? `${d.value}% off`
                      : d.type === 'fixed'
                        ? `$${d.value} off`
                        : 'Free shipping'}{' '}
                    <span className="text-light-outline">(min ${d.minSpend})</span>
                  </td>
                  <td className="px-5 py-3">{d.storeId ? 'Store' : 'Platform'}</td>
                  <td className="px-5 py-3 tabular-nums">
                    {d.usedCount} / {d.usageLimit}
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleDiscount(d.id)}
                      className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                        d.active
                          ? 'bg-light-success-container text-light-on-success-container'
                          : 'bg-light-surface-container-high text-light-on-surface-variant'
                      }`}
                    >
                      {d.active ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => deleteDiscount(d.id)}
                      className="text-light-outline hover:text-light-error"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </MerchantShell>
  );
}

export function MarketingPage() {
  return (
    <MerchantShell activeRoute="marketing">
      <AdStudioWorkspace />
    </MerchantShell>
  );
}

const CHANNEL_DATA = [
  { name: 'Online Store', value: 68, color: '#6D28D9' },
  { name: 'Mobile Web', value: 24, color: '#8B5CF6' },
  { name: 'Social / Direct', value: 8, color: '#111827' },
];

const CATEGORY_BAR = [
  { name: 'Objects', sales: 18400 },
  { name: 'Lighting', sales: 14200 },
  { name: 'Textiles', sales: 11800 },
  { name: 'Tableware', sales: 8900 },
];

const FUNNEL_DATA = [
  { stage: 'Sessions', value: 11318 },
  { stage: 'Add to cart', value: 1480 },
  { stage: 'Checkout', value: 642 },
  { stage: 'Purchased', value: 412 },
];

export function AnalyticsFullPage() {
  const { activeStore } = useSellora();
  const mult = activeStore.revenueMultiplier;

  return (
    <MerchantShell activeRoute="analytics">
      <div>
        <h1 className="font-headline text-headline-lg">Analytics & Reports</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Channel split, category performance, and checkout funnel for {activeStore.name} (demo metrics)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article className="lg:col-span-7 rounded-md bg-light-surface border border-light-outline-variant p-5">
          <h2 className="font-title text-title-md mb-4">Sales by category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={CATEGORY_BAR.map((c) => ({ ...c, sales: Math.round(c.sales * mult) }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Sales']} />
                <Bar dataKey="sales" fill="#6D28D9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="lg:col-span-5 rounded-md bg-light-surface border border-light-outline-variant p-5">
          <h2 className="font-title text-title-md mb-4">Channel mix (%)</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={CHANNEL_DATA} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3}>
                  {CHANNEL_DATA.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${v}%`, '']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-body-sm">
            {CHANNEL_DATA.map((c) => (
              <span key={c.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name} ({c.value}%)
              </span>
            ))}
          </div>
        </article>

        <article className="lg:col-span-12 rounded-md bg-light-surface border border-light-outline-variant p-5">
          <h2 className="font-title text-title-md mb-4">Conversion funnel</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={FUNNEL_DATA.map((f) => ({ ...f, value: Math.round(f.value * mult) }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="stage" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#8B5CF6" fill="#EDE9FE" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
    </MerchantShell>
  );
}
