import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Loader2,
  PackagePlus,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Trash2,
  Upload,
} from 'lucide-react';
import { MerchantShell } from '../components/MerchantShell';
import { Modal } from '../components/Modal';
import { SafeImage } from '../components/SafeImage';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import { getHubCitiesForStore } from '../lib/courierCountry';
import { DESIGN_IMAGES } from '../data/seedData';
import type {
  DropshipCatalogItem,
  DropshipPlatformConfig,
  DropshipRegion,
  DropshipSyncInterval,
  SupplierOrderForward,
} from '../types';

const REGION_FILTERS: { id: 'ALL' | DropshipRegion; label: string }[] = [
  { id: 'ALL', label: 'All Platforms' },
  { id: 'GLOBAL', label: 'Global' },
  { id: 'GCC', label: 'UAE / GCC' },
];

const REGION_BADGE: Record<DropshipRegion, string> = {
  GLOBAL: 'GLOBAL',
  GCC: 'UAE / GCC',
};

const STARTER_SUPPLIER_CATALOG: DropshipCatalogItem[] = [
  {
    id: 'cat-amz-1',
    providerId: 'amazon',
    providerName: 'Amazon SP-API',
    sku: 'AMZ-US-8841',
    title: 'Smart ANC Studio Headphones',
    category: 'Lighting',
    supplierCostUsd: 29.0,
    stock: 220,
    image: DESIGN_IMAGES.themeElectronics,
    description: 'Bluetooth 5.3 active noise-cancelling headphones synced via Amazon catalog feed.',
    shippingEta: '2–5 days (US / UK / CA)',
    codAvailable: false,
  },
  {
    id: 'cat-cj-1',
    providerId: 'cjdropshipping',
    providerName: 'CJdropshipping',
    sku: 'CJ-GLB-301',
    title: 'Cordless Ceramic Desk Lamp',
    category: 'Lighting',
    supplierCostUsd: 11.5,
    stock: 84,
    image: DESIGN_IMAGES.brassLamp,
    description: 'Rechargeable touch-dimmer lamp stocked in US, UK & EU fulfillment hubs.',
    shippingEta: '3–7 days (Global)',
    codAvailable: false,
  },
  {
    id: 'cat-ali-1',
    providerId: 'aliexpress',
    providerName: 'AliExpress Dropshipping',
    sku: 'ALI-GLB-302',
    title: 'Minimal Matte Ceramic Vase Set',
    category: 'Objects',
    supplierCostUsd: 8.2,
    stock: 112,
    image: DESIGN_IMAGES.ceramicVase,
    description: 'Two-piece sculptural home decor vase set ready for international ePacket dispatch.',
    shippingEta: '5–10 days (Global)',
    codAvailable: false,
  },
  {
    id: 'cat-eba-1',
    providerId: 'ebay',
    providerName: 'eBay Fulfillment',
    sku: 'EBY-UK-510',
    title: 'Woven Linen Table Runner',
    category: 'Textiles',
    supplierCostUsd: 9.8,
    stock: 140,
    image: DESIGN_IMAGES.themeFashion,
    description: 'Scandinavian-style woven textile runner shipped directly from regional hubs.',
    shippingEta: '2–5 days (UK / EU / US)',
    codAvailable: false,
  },
  {
    id: 'cat-zmb-1',
    providerId: 'zambeel',
    providerName: 'Zambeel (UAE / GCC)',
    sku: 'ZMB-DXB-410',
    title: 'Botanical Glow Skincare Kit',
    category: 'Objects',
    supplierCostUsd: 13.4,
    stock: 95,
    image: DESIGN_IMAGES.themeBeauty,
    description: 'Four-step daily skincare bundle warehoused in Dubai for UAE & GCC COD dispatch.',
    shippingEta: '1–3 days (UAE / GCC COD)',
    codAvailable: true,
  },
  {
    id: 'cat-amz-1',
    providerId: 'amazon',
    providerName: 'Amazon SP-API',
    sku: 'AMZ-US-8841',
    title: 'Smart ANC Studio Headphones',
    category: 'Lighting',
    supplierCostUsd: 29.0,
    stock: 220,
    image: DESIGN_IMAGES.themeElectronics,
    description: 'Bluetooth 5.3 active noise-cancelling headphones synced via Amazon catalog feed.',
    shippingEta: '2–5 days (US / UK / CA)',
    codAvailable: false,
  },
  {
    id: 'cat-cj-1',
    providerId: 'cjdropshipping',
    providerName: 'CJdropshipping',
    sku: 'CJ-GLB-550',
    title: 'Architectural Living Accent Set',
    category: 'Tableware',
    supplierCostUsd: 16.5,
    stock: 150,
    image: DESIGN_IMAGES.heroStorefront,
    description: 'Global warehouse stocked home & tableware collection with auto-tracking push.',
    shippingEta: '4–7 days (US / UK / CA / UAE / IN)',
    codAvailable: false,
  },
];

export function DropshippingPage() {
  const {
    activeStore,
    dropshipProviders,
    dropshipLogs,
    supplierForwards,
    toggleDropshipConnected,
    updateDropshipProvider,
    addDropshipProvider,
    deleteDropshipProvider,
    recordDropshipSyncLog,
    addSupplierForward,
    updateSupplierForwardStatus,
    addProduct,
    orders,
    customers,
    formatMoney,
    showToast,
  } = useSellora();

  const [tab, setTab] = useState<'platforms' | 'catalog' | 'logs'>('platforms');
  const [regionFilter, setRegionFilter] = useState<'ALL' | DropshipRegion>('ALL');
  const [catalogFilter, setCatalogFilter] = useState<string>('all');
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [importedSkus, setImportedSkus] = useState<string[]>([]);

  // Edit config modal
  const [editing, setEditing] = useState<DropshipPlatformConfig | null>(null);
  const [editAccountId, setEditAccountId] = useState('');
  const [editMarkup, setEditMarkup] = useState('35');
  const [editInterval, setEditInterval] = useState<DropshipSyncInterval>('1h');
  const [editAutoSync, setEditAutoSync] = useState(true);
  const [editSyncPrice, setEditSyncPrice] = useState(true);
  const [editSyncStock, setEditSyncStock] = useState(true);
  const [editAutoForward, setEditAutoForward] = useState(false);

  // Add custom supplier modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRegion, setNewRegion] = useState<DropshipRegion>('GLOBAL');
  const [newTagline, setNewTagline] = useState('');
  const [newAccountId, setNewAccountId] = useState('');
  const [newMarkup, setNewMarkup] = useState('35');
  const [newEnvHint, setNewEnvHint] = useState('SUPPLIER_API_KEY');
  const [newCod, setNewCod] = useState(true);

  // JSON Feed Import Modal
  const [feedModalOpen, setFeedModalOpen] = useState(false);
  const [feedJson, setFeedJson] = useState(
    JSON.stringify(
      [
        {
          sku: 'AMZ-NEW-901',
          title: 'Handwoven Cotton Throw Blanket',
          category: 'Textiles',
          supplierCostUsd: 12.5,
          stock: 45,
          providerId: 'amazon',
        },
      ],
      null,
      2,
    ),
  );

  // Forward order form
  const [fwdOrderId, setFwdOrderId] = useState(orders[0]?.id || '');
  const [fwdProviderId, setFwdProviderId] = useState(
    dropshipProviders.find((p) => p.connected)?.id || dropshipProviders[0]?.id || 'amazon',
  );
  const [fwdBusy, setFwdBusy] = useState(false);

  const connectedProviders = useMemo(
    () => dropshipProviders.filter((p) => p.connected),
    [dropshipProviders],
  );
  const autoSyncCount = useMemo(
    () => dropshipProviders.filter((p) => p.connected && p.autoSyncEnabled).length,
    [dropshipProviders],
  );

  const filteredProviders = useMemo(
    () =>
      regionFilter === 'ALL'
        ? dropshipProviders
        : dropshipProviders.filter((p) => p.region === regionFilter),
    [dropshipProviders, regionFilter],
  );

  const filteredCatalog = useMemo(
    () =>
      catalogFilter === 'all'
        ? STARTER_SUPPLIER_CATALOG
        : STARTER_SUPPLIER_CATALOG.filter((item) => item.providerId === catalogFilter),
    [catalogFilter],
  );

  const openConfig = (p: DropshipPlatformConfig) => {
    setEditing(p);
    setEditAccountId(p.sellerAccountId);
    setEditMarkup(String(p.defaultMarkupPercent));
    setEditInterval(p.syncInterval);
    setEditAutoSync(p.autoSyncEnabled);
    setEditSyncPrice(p.autoSyncPrice);
    setEditSyncStock(p.autoSyncInventory);
    setEditAutoForward(p.autoForwardOrders);
  };

  const handleSaveConfig = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateDropshipProvider(editing.id, {
      sellerAccountId: editAccountId.trim(),
      defaultMarkupPercent: Math.max(0, Math.min(500, Number(editMarkup) || 0)),
      syncInterval: editInterval,
      autoSyncEnabled: editAutoSync,
      autoSyncPrice: editSyncPrice,
      autoSyncInventory: editSyncStock,
      autoForwardOrders: editAutoForward,
    });
    setEditing(null);
  };

  const handleSyncProvider = async (p: DropshipPlatformConfig, trigger: 'manual' | 'auto' = 'manual') => {
    setSyncingId(p.id);
    try {
      const res = await selloraApi.syncDropshipProvider({
        providerId: p.id,
        providerName: p.name,
        markupPercent: p.defaultMarkupPercent,
        autoSyncPrice: p.autoSyncPrice,
        autoSyncInventory: p.autoSyncInventory,
        trigger,
        catalogSize: Math.max(8, p.syncedProductsCount || 12),
      });
      recordDropshipSyncLog({
        providerId: p.id,
        providerName: p.name,
        trigger,
        mode: res.mode,
        itemsChecked: res.itemsChecked,
        pricesUpdated: res.pricesUpdated,
        stockRefreshed: res.stockRefreshed,
        notice: res.notice,
      });
      updateDropshipProvider(p.id, {
        syncedProductsCount: Math.max(p.syncedProductsCount, res.itemsChecked),
      });
      showToast(`${p.name}: checked ${res.itemsChecked} item(s) · ${res.pricesUpdated} price update(s)`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sync failed', 'info');
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAllConnected = async () => {
    if (connectedProviders.length === 0) {
      showToast('Connect at least one dropshipping platform first', 'info');
      return;
    }
    setSyncingAll(true);
    try {
      for (const p of connectedProviders) {
        await handleSyncProvider(p, 'auto');
      }
      showToast(`Completed auto-sync cycle for ${connectedProviders.length} platform(s)`);
    } finally {
      setSyncingAll(false);
    }
  };

  const handleImportCatalogItem = (item: DropshipCatalogItem) => {
    const provider = dropshipProviders.find((p) => p.id === item.providerId);
    const markup = provider?.defaultMarkupPercent ?? 35;
    const retailPrice = Number((item.supplierCostUsd * (1 + markup / 100)).toFixed(2));
    const added = addProduct({
      title: item.title,
      subtitle: `Synced from ${item.providerName} · ${item.shippingEta}`,
      category: item.category,
      sku: item.sku,
      price: retailPrice,
      stock: item.stock,
      image: item.image,
      description: item.description,
      status: 'Published',
    });
    if (added) {
      setImportedSkus((prev) => (prev.includes(item.sku) ? prev : [...prev, item.sku]));
      if (provider) {
        updateDropshipProvider(provider.id, {
          syncedProductsCount: provider.syncedProductsCount + 1,
        });
      }
    }
  };

  const handleImportFeedJson = (e: FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(feedJson);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      let count = 0;
      for (const row of list) {
        if (!row?.title || !row?.supplierCostUsd) continue;
        const prov = dropshipProviders.find((p) => p.id === row.providerId) || dropshipProviders[0];
        const markup = prov?.defaultMarkupPercent ?? 35;
        const price = Number((Number(row.supplierCostUsd) * (1 + markup / 100)).toFixed(2));
        const ok = addProduct({
          title: String(row.title),
          subtitle: `Imported feed from ${prov?.name || 'Supplier'}`,
          category: String(row.category || 'Objects'),
          sku: String(row.sku || `SUP-${Date.now().toString().slice(-4)}`),
          price,
          stock: Math.max(1, Number(row.stock) || 25),
          image: String(row.image || DESIGN_IMAGES.ceramicVase),
          description: String(row.description || `Supplier feed item from ${prov?.name || 'Dropship Partner'}.`),
          status: 'Published',
        });
        if (ok) count += 1;
      }
      setFeedModalOpen(false);
      showToast(`Imported ${count} product(s) from supplier JSON feed`);
    } catch {
      showToast('Invalid JSON format — check your supplier feed syntax', 'info');
    }
  };

  const handleAddSupplier = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addDropshipProvider({
      name: newName.trim(),
      region: newRegion,
      tagline: newTagline.trim() || 'Custom dropshipping supplier catalog & order sync',
      connected: true,
      sellerAccountId: newAccountId.trim(),
      autoSyncEnabled: true,
      autoSyncPrice: true,
      autoSyncInventory: true,
      autoForwardOrders: false,
      syncInterval: '1h',
      defaultMarkupPercent: Math.max(0, Math.min(500, Number(newMarkup) || 35)),
      envHint: newEnvHint.trim() || 'CUSTOM_SUPPLIER_API_KEY',
      supportsCod: newCod,
    });
    setAddOpen(false);
    setNewName('');
    setNewTagline('');
    setNewAccountId('');
  };

  const handleForwardOrder = async (e: FormEvent) => {
    e.preventDefault();
    const order = orders.find((o) => o.id === fwdOrderId) || orders[0];
    const provider = dropshipProviders.find((p) => p.id === fwdProviderId) || dropshipProviders[0];
    if (!order || !provider) return;
    const cust = customers.find((c) => c.email.toLowerCase() === order.email.toLowerCase());
    const fallbackCity =
      activeStore.city || getHubCitiesForStore(activeStore.country, activeStore.city)[0] || 'Karachi';
    const city = order.customerCity || cust?.location?.split(',')[0]?.trim() || fallbackCity;

    setFwdBusy(true);
    try {
      const res = await selloraApi.forwardOrderToSupplier({
        providerId: provider.id,
        providerName: provider.name,
        orderId: order.id,
        customerName: order.customer,
        city,
      });
      addSupplierForward({
        orderId: order.id,
        providerId: provider.id,
        providerName: provider.name,
        supplierRef: res.supplierRef,
        customerName: order.customer,
        city,
        mode: res.mode,
        status: res.status,
      });
      showToast(res.notice, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to forward order', 'info');
    } finally {
      setFwdBusy(false);
    }
  };

  return (
    <MerchantShell activeRoute="dropshipping">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Dropshipping &amp; Auto-Sync Hub
          </h1>
          <p className="text-body-md text-light-on-surface-variant">
            Connect <strong>Amazon SP-API, AliExpress, CJdropshipping, Zambeel (UAE/GCC), Temu, eBay &amp; Shopify Supplier Bridge</strong> with automated pricing markup, stock sync, and supplier order routing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFeedModalOpen(true)}
            className="px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface text-label-sm font-label inline-flex items-center gap-1.5 hover:border-light-primary"
          >
            <Upload className="w-4 h-4" /> Import JSON Feed
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface text-label-sm font-label inline-flex items-center gap-1.5 hover:border-light-primary"
          >
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
          <button
            type="button"
            disabled={syncingAll}
            onClick={handleSyncAllConnected}
            className="px-4 py-2 rounded bg-light-primary text-white text-label-sm font-label inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${syncingAll ? 'animate-spin' : ''}`} />
            <span>Sync All ({connectedProviders.length})</span>
          </button>
        </div>
      </div>

      {/* Concise Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Connected platforms', value: `${connectedProviders.length} / ${dropshipProviders.length}` },
          { label: 'Auto-sync schedules', value: String(autoSyncCount) },
          { label: 'Sync runs logged', value: String(dropshipLogs.length) },
          { label: 'Orders routed', value: String(supplierForwards.length) },
        ].map((st) => (
          <div
            key={st.label}
            className="rounded-md bg-light-surface border border-light-outline-variant p-4"
          >
            <p className="text-[12px] text-light-on-surface-variant">{st.label}</p>
            <p className="font-headline text-headline-md text-light-on-surface tabular-nums mt-0.5">
              {st.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant self-start">
        {(
          [
            { id: 'platforms', label: `Platforms (${dropshipProviders.length})`, icon: RefreshCw },
            { id: 'catalog', label: 'Supplier Catalog & Import', icon: PackagePlus },
            { id: 'logs', label: `Sync Logs & Forwarding (${dropshipLogs.length + supplierForwards.length})`, icon: Send },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded text-label-md font-label inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-light-surface text-light-on-surface shadow-sm border border-light-outline-variant'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Platforms */}
      {tab === 'platforms' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {REGION_FILTERS.map((rf) => {
              const count =
                rf.id === 'ALL'
                  ? dropshipProviders.length
                  : dropshipProviders.filter((p) => p.region === rf.id).length;
              const active = regionFilter === rf.id;
              return (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => setRegionFilter(rf.id)}
                  className={`px-3 py-1.5 rounded-full text-label-sm font-label transition-colors ${
                    active
                      ? 'bg-dark-navy text-white'
                      : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                  }`}
                >
                  {rf.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProviders.map((p) => (
              <article
                key={p.id}
                className={`rounded-md bg-light-surface border p-5 flex flex-col gap-3 transition-colors ${
                  p.connected ? 'border-light-primary/60' : 'border-light-outline-variant'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-title text-title-md text-light-on-surface">{p.name}</h2>
                      <span className="px-1.5 py-0.5 rounded bg-light-surface-container text-[10px] font-mono font-semibold text-light-primary">
                        {REGION_BADGE[p.region]}
                      </span>
                      {p.supportsCod && (
                        <span className="text-[10px] font-semibold text-light-success">COD</span>
                      )}
                    </div>
                    <p className="text-[12px] text-light-on-surface-variant mt-0.5">{p.tagline}</p>
                  </div>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap ${
                      p.connected ? 'text-light-success' : 'text-light-outline'
                    }`}
                  >
                    {p.connected ? 'Connected · Sandbox' : 'Disconnected'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-light-outline-variant text-[12px] tabular-nums">
                  <div>
                    <span className="text-light-outline block">Markup</span>
                    <span className="font-label">+{p.defaultMarkupPercent}%</span>
                  </div>
                  <div>
                    <span className="text-light-outline block">Interval</span>
                    <span className="font-label">{p.autoSyncEnabled ? p.syncInterval : 'Manual'}</span>
                  </div>
                  <div>
                    <span className="text-light-outline block">Items</span>
                    <span className="font-label">{p.syncedProductsCount}</span>
                  </div>
                </div>

                <div className="text-[11.5px] text-light-on-surface-variant flex flex-col gap-1">
                  <span>
                    Seller ID:{' '}
                    <span className="font-mono text-light-on-surface">
                      {p.sellerAccountId || 'Not assigned'}
                    </span>
                  </span>
                  <span>
                    Auto rules:{' '}
                    {[
                      p.autoSyncPrice ? 'Price' : null,
                      p.autoSyncInventory ? 'Stock' : null,
                      p.autoForwardOrders ? 'Order push' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'None'}
                  </span>
                  <span>Last sync: {p.lastSyncedAt || 'Never run'}</span>
                  <span className="text-[11px] text-light-outline">
                    Server env: <span className="font-mono">{p.envHint}</span>
                  </span>
                </div>

                <div className="mt-auto pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDropshipConnected(p.id)}
                    className={`flex-1 py-2 rounded font-label text-label-sm ${
                      p.connected
                        ? 'border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                        : 'bg-light-primary text-white hover:opacity-95'
                    }`}
                  >
                    {p.connected ? 'Disconnect' : 'Connect'}
                  </button>
                  {p.connected && (
                    <button
                      type="button"
                      disabled={syncingId === p.id}
                      onClick={() => handleSyncProvider(p, 'manual')}
                      className="px-3 py-2 rounded bg-dark-navy text-white font-label text-label-sm inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      {syncingId === p.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>Sync</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openConfig(p)}
                    aria-label={`Configure ${p.name}`}
                    className="p-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                  </button>
                  {p.isCustom && (
                    <button
                      type="button"
                      onClick={() => deleteDropshipProvider(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="p-2 rounded border border-light-outline-variant text-light-outline hover:text-light-error"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Supplier Catalog */}
      {tab === 'catalog' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'amazon', 'cjdropshipping', 'zambeel', 'aliexpress', 'ebay'].map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCatalogFilter(id)}
                  className={`px-3 py-1.5 rounded-full text-label-sm font-label capitalize ${
                    catalogFilter === id
                      ? 'bg-dark-navy text-white'
                      : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {id === 'all' ? 'All Suppliers' : id}
                </button>
              ))}
            </div>
            <p className="text-[12px] text-light-outline">
              Sample starter catalog (Sandbox feed) — import directly into your store Products with auto-markup.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCatalog.map((item) => {
              const prov = dropshipProviders.find((p) => p.id === item.providerId);
              const markup = prov?.defaultMarkupPercent ?? 35;
              const retailUsd = item.supplierCostUsd * (1 + markup / 100);
              const profitUsd = retailUsd - item.supplierCostUsd;
              const alreadyImported = importedSkus.includes(item.sku);
              return (
                <article
                  key={item.id}
                  className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col"
                >
                  <div className="relative h-44 bg-light-surface-container-low">
                    <SafeImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={item.title}
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-dark-navy/85 text-white text-[10px] font-label">
                      {item.providerName}
                    </span>
                  </div>
                  <div className="p-4 flex flex-col gap-2 flex-1">
                    <h3 className="font-title text-title-md text-light-on-surface">{item.title}</h3>
                    <p className="text-[12px] text-light-on-surface-variant">{item.description}</p>
                    <div className="grid grid-cols-3 gap-2 py-2 border-y border-light-outline-variant text-[12px] tabular-nums">
                      <div>
                        <span className="text-light-outline block">Cost</span>
                        <span className="font-label">{formatMoney(item.supplierCostUsd)}</span>
                      </div>
                      <div>
                        <span className="text-light-outline block">Sell (+{markup}%)</span>
                        <span className="font-label text-light-primary">{formatMoney(retailUsd)}</span>
                      </div>
                      <div>
                        <span className="text-light-outline block">Profit</span>
                        <span className="font-label text-light-success">{formatMoney(profitUsd)}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-light-outline font-mono">
                      SKU: {item.sku} · Stock: {item.stock} · {item.shippingEta}
                    </p>
                    <button
                      type="button"
                      disabled={alreadyImported}
                      onClick={() => handleImportCatalogItem(item)}
                      className={`mt-auto w-full py-2 rounded font-label text-label-sm inline-flex items-center justify-center gap-1.5 ${
                        alreadyImported
                          ? 'bg-light-surface-container text-light-on-primary-container'
                          : 'bg-light-primary text-white hover:opacity-95'
                      }`}
                    >
                      {alreadyImported ? (
                        <>
                          <Check className="w-4 h-4" /> Imported to Store
                        </>
                      ) : (
                        <>
                          <PackagePlus className="w-4 h-4" /> Import to Products
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Sync Logs & Order Forwarding */}
      {tab === 'logs' && (
        <div className="flex flex-col gap-5">
          <form
            onSubmit={handleForwardOrder}
            className="rounded-md bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-sm">Select Order to Forward</span>
              <select
                value={fwdOrderId}
                onChange={(e) => setFwdOrderId(e.target.value)}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} — {o.customer} ({formatMoney(o.total)})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Dropship Supplier</span>
              <select
                value={fwdProviderId}
                onChange={(e) => setFwdProviderId(e.target.value)}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
              >
                {dropshipProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.connected ? '(Connected)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={fwdBusy}
              className="py-2 rounded bg-light-primary text-white font-label text-label-sm inline-flex items-center justify-center gap-1.5"
            >
              {fwdBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              <span>Forward Order</span>
            </button>
          </form>

          {/* Forwarded orders table */}
          <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
            <div className="px-5 py-3 border-b border-light-outline-variant font-title text-title-md">
              Supplier Order Forwards
            </div>
            {supplierForwards.length === 0 ? (
              <p className="p-5 text-body-sm text-light-outline">
                No orders forwarded yet. Use the form above to route any order to Amazon SP-API, CJdropshipping, Zambeel, AliExpress, or eBay.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-body-sm">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-4 py-2.5 font-label">Order</th>
                      <th className="px-4 py-2.5 font-label">Supplier</th>
                      <th className="px-4 py-2.5 font-label">Supplier Ref</th>
                      <th className="px-4 py-2.5 font-label">Customer</th>
                      <th className="px-4 py-2.5 font-label">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {supplierForwards.map((f) => (
                      <tr key={f.id}>
                        <td className="px-4 py-2.5 font-mono text-light-primary">{f.orderId}</td>
                        <td className="px-4 py-2.5 font-label">{f.providerName}</td>
                        <td className="px-4 py-2.5 font-mono text-[12px]">{f.supplierRef}</td>
                        <td className="px-4 py-2.5">{f.customerName} ({f.city})</td>
                        <td className="px-4 py-2.5">
                          <select
                            value={f.status}
                            onChange={(e) =>
                              updateSupplierForwardStatus(
                                f.id,
                                e.target.value as SupplierOrderForward['status'],
                              )
                            }
                            className="rounded border border-light-outline-variant px-2 py-1 text-[12px] bg-light-surface"
                          >
                            {(['Queued', 'Forwarded', 'Processing', 'Dispatched'] as const).map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Sync logs table */}
          <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
            <div className="px-5 py-3 border-b border-light-outline-variant font-title text-title-md">
              Auto-Sync &amp; Manual Sync Logs
            </div>
            {dropshipLogs.length === 0 ? (
              <p className="p-5 text-body-sm text-light-outline">
                No sync logs yet. Click <strong>Sync All</strong> or <strong>Sync</strong> on any connected platform to run a sync cycle.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-body-sm">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-4 py-2.5 font-label">Time</th>
                      <th className="px-4 py-2.5 font-label">Platform</th>
                      <th className="px-4 py-2.5 font-label">Trigger</th>
                      <th className="px-4 py-2.5 font-label text-right">Checked</th>
                      <th className="px-4 py-2.5 font-label text-right">Prices</th>
                      <th className="px-4 py-2.5 font-label text-right">Stock</th>
                      <th className="px-4 py-2.5 font-label">Mode</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant tabular-nums">
                    {dropshipLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2.5 text-[12px] text-light-outline">{l.timestamp}</td>
                        <td className="px-4 py-2.5 font-label">{l.providerName}</td>
                        <td className="px-4 py-2.5 capitalize">{l.trigger}</td>
                        <td className="px-4 py-2.5 text-right">{l.itemsChecked}</td>
                        <td className="px-4 py-2.5 text-right">{l.pricesUpdated}</td>
                        <td className="px-4 py-2.5 text-right">{l.stockRefreshed}</td>
                        <td className="px-4 py-2.5 uppercase font-mono text-[11px]">{l.mode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Configure Platform Modal (NO raw secret API key inputs!) */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Configure ${editing.name} Auto-Sync` : ''}
        subtitle="Set markup rules, sync schedule, and order forwarding. Secret API credentials belong only in server environment variables."
      >
        {editing && (
          <form onSubmit={handleSaveConfig} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Seller / Partner Account ID</span>
              <input
                type="text"
                value={editAccountId}
                onChange={(e) => setEditAccountId(e.target.value)}
                placeholder="e.g. MSH-IN-4821 / ZMB-UAE-2094"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Default Profit Markup (%)</span>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={editMarkup}
                  onChange={(e) => setEditMarkup(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Auto-Sync Interval</span>
                <select
                  value={editInterval}
                  onChange={(e) => setEditInterval(e.target.value as DropshipSyncInterval)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
                >
                  <option value="15m">Every 15 minutes</option>
                  <option value="1h">Every hour</option>
                  <option value="6h">Every 6 hours</option>
                  <option value="24h">Once daily</option>
                </select>
              </label>
            </div>
            <div className="flex flex-col gap-2 py-2 border-y border-light-outline-variant text-body-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editAutoSync} onChange={(e) => setEditAutoSync(e.target.checked)} />
                <span>Enable scheduled auto-sync</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editSyncPrice} onChange={(e) => setEditSyncPrice(e.target.checked)} />
                <span>Auto-sync supplier price changes with markup</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editSyncStock} onChange={(e) => setEditSyncStock(e.target.checked)} />
                <span>Auto-sync stock / out-of-stock alerts</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editAutoForward} onChange={(e) => setEditAutoForward(e.target.checked)} />
                <span>Auto-queue new matching orders for supplier forwarding</span>
              </label>
            </div>
            <p className="rounded bg-light-surface-container-low border border-light-outline-variant p-2.5 text-[12px] text-light-on-surface-variant">
              Live API sync activates when <span className="font-mono">{editing.envHint}</span> is configured in server environment secrets.
            </p>
            <button type="submit" className="py-2 rounded bg-light-primary text-white font-label text-label-md">
              Save auto-sync settings
            </button>
          </form>
        )}
      </Modal>

      {/* Add Custom Supplier Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Custom Dropshipping Supplier"
        subtitle="Connect any global or UAE/GCC wholesale feed in Sandbox mode."
      >
        <form onSubmit={handleAddSupplier} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Platform / Supplier Name *</span>
              <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Spocket / Zendrop" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Region</span>
              <select value={newRegion} onChange={(e) => setNewRegion(e.target.value as DropshipRegion)} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface">
                <option value="GLOBAL">Global</option>
                <option value="GCC">UAE / GCC</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Description</span>
            <input type="text" value={newTagline} onChange={(e) => setNewTagline(e.target.value)} placeholder="e.g. Global apparel & homeware warehouse fulfillment feed" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Partner / Seller ID</span>
              <input type="text" value={newAccountId} onChange={(e) => setNewAccountId(e.target.value)} placeholder="Optional" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Markup %</span>
              <input type="number" min="0" max="500" value={newMarkup} onChange={(e) => setNewMarkup(e.target.value)} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Server Env Variable Hint (No secret keys)</span>
            <input type="text" value={newEnvHint} onChange={(e) => setNewEnvHint(e.target.value)} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono" />
          </label>
          <label className="flex items-center gap-2 text-body-sm cursor-pointer">
            <input type="checkbox" checked={newCod} onChange={(e) => setNewCod(e.target.checked)} />
            <span>Supports Cash on Delivery (COD)</span>
          </label>
          <button type="submit" className="py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Supplier Platform
          </button>
        </form>
      </Modal>

      {/* JSON Supplier Feed Import Modal */}
      <Modal
        open={feedModalOpen}
        onClose={() => setFeedModalOpen(false)}
        title="Import Supplier JSON Feed"
        subtitle="Paste a product array from Amazon SP-API, CJdropshipping, Zambeel, AliExpress, or any custom supplier feed. Markup applies automatically."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleImportFeedJson} className="flex flex-col gap-3">
          <textarea
            rows={10}
            value={feedJson}
            onChange={(e) => setFeedJson(e.target.value)}
            className="w-full rounded border border-light-outline-variant p-3 font-mono text-[12px] bg-light-surface-container-low"
          />
          <button type="submit" className="py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-1.5">
            <Upload className="w-4 h-4" /> Import Products with Auto-Markup
          </button>
        </form>
      </Modal>
    </MerchantShell>
  );
}
