import { useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Palette,
  Pencil,
  Plus,
  ReceiptText,
  Settings,
  Shield,
  Star,
  Store,
  Tag,
  Trash2,
  UserCog,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSellora } from '../context/SelloraContext';
import { THEME_TIER_META, getThemeTier } from '../data/seedData';
import { EditThemeModal } from '../components/EditThemeModal';
import { Modal } from '../components/Modal';
import { SafeImage } from '../components/SafeImage';
import type { LaunchCountryStatus, StoreTheme } from '../types';
import { statusBadgeClass } from './AnalyticsDashboardPage';

type AdminTab =
  | 'overview'
  | 'payments'
  | 'countries'
  | 'stores'
  | 'plans'
  | 'themes'
  | 'reviews'
  | 'orders'
  | 'tickets'
  | 'roles'
  | 'coupons'
  | 'audit'
  | 'settings';

const ADMIN_NAV: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
  { id: 'payments', label: 'Payment Approvals', icon: BadgeCheck },
  { id: 'countries', label: 'Launch Countries', icon: Globe },
  { id: 'stores', label: 'Merchants & Stores', icon: Store },
  { id: 'plans', label: 'Subscription Plans', icon: CreditCard },
  { id: 'themes', label: 'Theme Catalog', icon: Palette },
  { id: 'reviews', label: 'Shop Reviews', icon: Star },
  { id: 'orders', label: 'Platform Orders', icon: ReceiptText },
  { id: 'tickets', label: 'Support Tickets', icon: HelpCircle },
  { id: 'roles', label: 'Staff Roles', icon: UserCog },
  { id: 'coupons', label: 'Platform Coupons', icon: Tag },
  { id: 'audit', label: 'Audit Logs', icon: Activity },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
];

const PLATFORM_MRR_DATA = [
  { month: 'Jul', mrr: 14200 },
  { month: 'Aug', mrr: 18900 },
  { month: 'Sep', mrr: 22400 },
  { month: 'Oct', mrr: 26800 },
  { month: 'Nov', mrr: 31500 },
  { month: 'Dec', mrr: 38200 },
];

export function SuperAdminPage() {
  const {
    navigate,
    stores,
    toggleStoreStatus,
    plans,
    updatePlanPrice,
    themes,
    updateThemePricing,
    updateTheme,
    resetThemeToDefault,
    launchCountries,
    setCountryLaunchStatus,
    addLaunchCountry,
    removeLaunchCountry,
    shopReviews,
    toggleShopReviewStatus,
    deleteShopReview,
    paymentSubmissions,
    approveManualPayment,
    rejectManualPayment,
    platformSettings,
    updatePlatformSettings,
    orders,
    tickets,
    updateTicket,
    discounts,
    addDiscount,
    toggleDiscount,
    auditLogs,
    isSuperAdmin,
  } = useSellora();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [paymentNotes, setPaymentNotes] = useState<Record<string, string>>({});
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [couponCode, setCouponCode] = useState('');
  const [couponVal, setCouponVal] = useState('20');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Editable platform settings state
  const [settingsForm, setSettingsForm] = useState(platformSettings);

  // Edit theme modal
  const [editingTheme, setEditingTheme] = useState<StoreTheme | null>(null);

  // Review / receipt photo lightbox
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState('Customer Photo');

  // Add Launch Country form
  const [newCountryName, setNewCountryName] = useState('');
  const [newCountryCode, setNewCountryCode] = useState('');
  const [newCountryCurrency, setNewCountryCurrency] = useState('USD');
  const [newCountryRegion, setNewCountryRegion] = useState('Global');
  const [newCountryCities, setNewCountryCities] = useState('');
  const [newCountryStatus, setNewCountryStatus] = useState<LaunchCountryStatus>('offline');

  const onlineCountriesCount = launchCountries.filter((c) => c.status === 'online').length;
  const betaCountriesCount = launchCountries.filter((c) => c.status === 'beta').length;
  const offlineCountriesCount = launchCountries.filter((c) => c.status === 'offline').length;

  const handleAddCountry = (e: FormEvent) => {
    e.preventDefault();
    if (!newCountryName.trim() || !newCountryCode.trim()) return;
    addLaunchCountry({
      name: newCountryName.trim(),
      code: newCountryCode.trim().toUpperCase(),
      currency: newCountryCurrency.trim().toUpperCase() || 'USD',
      region: newCountryRegion.trim() || 'Global',
      cities: newCountryCities
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      status: newCountryStatus,
    });
    setNewCountryName('');
    setNewCountryCode('');
    setNewCountryCities('');
    setNewCountryStatus('offline');
  };

  const totalGmv = stores.reduce((sum, s) => sum + s.gmvBaseline, 0) + orders.reduce((s, o) => s + o.total, 0);

  const handleAddPlatformCoupon = (e: FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    addDiscount({
      storeId: null,
      code: couponCode.trim().toUpperCase(),
      type: 'percentage',
      value: Math.max(1, Number(couponVal) || 10),
      minSpend: 0,
      usageLimit: 500,
      active: true,
    });
    setCouponCode('');
  };

  return (
    <div className="min-h-screen bg-light-background text-light-on-surface font-body flex">
      {/* Dark Super Admin Sidebar */}
      <aside className="w-64 shrink-0 bg-dark-navy text-dark-on-surface flex flex-col border-r border-white/10">
        <div className="h-16 px-4 border-b border-white/10 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded bg-light-primary text-white flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </span>
          <div>
            <p className="font-headline text-title-md leading-none">SELLORA</p>
            <p className="text-[10px] text-accent-lavender tracking-wider uppercase mt-0.5">
              Super Admin
            </p>
          </div>
        </div>

        <nav className="p-3 flex flex-col gap-0.5 flex-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            const pendingPayCount =
              item.id === 'payments'
                ? paymentSubmissions.filter((p) => p.status === 'Pending').length
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'settings') setSettingsForm(platformSettings);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded font-label text-label-md text-left transition-colors ${
                  active
                    ? 'bg-light-primary text-white'
                    : 'text-dark-on-surface-variant hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {pendingPayCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500 text-dark-navy text-[10px] font-bold tabular-nums shrink-0">
                    {pendingPayCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="w-full flex items-center gap-2 px-3 py-2 rounded text-label-md text-dark-on-surface-variant hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Merchant Dashboard</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-light-surface border-b border-light-outline-variant px-6 flex items-center justify-between">
          <div>
            <h1 className="font-title text-title-lg">
              {ADMIN_NAV.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-1 rounded-full text-label-sm ${
                isSuperAdmin
                  ? 'bg-light-success-container text-light-on-success-container'
                  : 'bg-light-surface-container text-light-on-primary-container'
              }`}
            >
              {isSuperAdmin ? 'Verified Super Admin' : 'Demo Admin Preview'}
            </span>
          </div>
        </header>

        <main className="p-6 flex flex-col gap-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Platform MRR', value: '$38,200', note: '+21.2% MoM' },
                  { label: 'Total Stores', value: String(stores.length), note: `${stores.filter((s) => s.status !== 'Suspended').length} active` },
                  { label: 'Platform GMV', value: `$${Math.round(totalGmv).toLocaleString()}`, note: 'Across tenants' },
                  { label: 'Open Tickets', value: String(tickets.filter((t) => t.status !== 'Resolved').length), note: 'Support queue' },
                ].map((kpi) => (
                  <article
                    key={kpi.label}
                    className="rounded-md bg-light-surface border border-light-outline-variant p-5"
                  >
                    <p className="text-label-md text-light-on-surface-variant">{kpi.label}</p>
                    <p className="font-headline text-headline-lg tabular-nums mt-1">{kpi.value}</p>
                    <p className="text-body-sm text-light-primary mt-1">{kpi.note}</p>
                  </article>
                ))}
              </div>
              <section className="rounded-md bg-light-surface border border-light-outline-variant p-5">
                <h2 className="font-title text-title-md mb-4">Monthly Recurring Revenue (demo)</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={PLATFORM_MRR_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                      <Tooltip formatter={(v) => [`$${Number(v).toLocaleString()}`, 'MRR']} />
                      <Bar dataKey="mrr" fill="#6D28D9" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}

          {tab === 'payments' && (() => {
            const pendingCount = paymentSubmissions.filter((p) => p.status === 'Pending').length;
            const approvedCount = paymentSubmissions.filter((p) => p.status === 'Approved').length;
            const rejectedCount = paymentSubmissions.filter((p) => p.status === 'Rejected').length;
            const filtered =
              paymentFilter === 'all'
                ? paymentSubmissions
                : paymentSubmissions.filter((p) => p.status === paymentFilter);

            const methodLabel = (m: string) =>
              m === 'easypaisa' ? 'EasyPaisa' : m === 'jazzcash' ? 'JazzCash' : 'Bank Account';

            return (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <article className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                    <p className="text-label-sm text-light-on-surface-variant">Pending Approval</p>
                    <p className="font-headline text-headline-md tabular-nums mt-1 text-amber-700">
                      {pendingCount}
                    </p>
                    <p className="text-[12px] text-light-outline mt-0.5">
                      Approving unlocks the paid step automatically
                    </p>
                  </article>
                  <article className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                    <p className="text-label-sm text-light-on-surface-variant">Approved &amp; Unlocked</p>
                    <p className="font-headline text-headline-md tabular-nums mt-1 text-emerald-700">
                      {approvedCount}
                    </p>
                    <p className="text-[12px] text-light-outline mt-0.5">
                      Registrations, plans, and themes activated
                    </p>
                  </article>
                  <article className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                    <p className="text-label-sm text-light-on-surface-variant">Rejected</p>
                    <p className="font-headline text-headline-md tabular-nums mt-1 text-red-700">
                      {rejectedCount}
                    </p>
                    <p className="text-[12px] text-light-outline mt-0.5">
                      Merchant notified to resubmit valid receipt
                    </p>
                  </article>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPaymentFilter(st)}
                      className={`px-3 py-1.5 rounded border text-label-sm font-label capitalize ${
                        paymentFilter === st
                          ? 'bg-dark-navy text-white border-dark-navy'
                          : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-3">
                  {filtered.length === 0 ? (
                    <div className="rounded-md bg-light-surface border border-light-outline-variant p-8 text-center text-light-outline">
                      No payment submissions in this view.
                    </div>
                  ) : (
                    filtered.map((pay) => (
                      <article
                        key={pay.id}
                        className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-mono-sm font-semibold text-light-primary">
                                {pay.id}
                              </span>
                              <span className="font-label text-label-md text-light-on-surface">
                                {pay.storeName}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-light-surface-container text-[11px] font-medium capitalize">
                                {pay.targetType}
                              </span>
                              <span className="px-2 py-0.5 rounded border border-light-outline-variant text-[11px] font-medium">
                                {methodLabel(pay.method)}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                  pay.status === 'Approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : pay.status === 'Rejected'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {pay.status}
                              </span>
                            </div>
                            <p className="text-body-sm text-light-on-surface mt-1">
                              <strong>Unlock Target:</strong> {pay.targetLabel}
                            </p>
                            <p className="text-[12px] text-light-outline tabular-nums">
                              Amount: <strong>PKR {pay.amountPkr.toLocaleString()}</strong> (${pay.amountUsd.toFixed(2)} USD) · TID:{' '}
                              <span className="font-mono text-light-on-surface">{pay.transactionId}</span> · Sender:{' '}
                              {pay.senderName} ({pay.senderPhone || 'N/A'}) · {pay.submittedAt}
                            </p>
                          </div>

                          {pay.receiptImage ? (
                            <button
                              type="button"
                              onClick={() => {
                                setLightboxTitle(`Payment Receipt — ${pay.id} (${pay.transactionId})`);
                                setLightboxImage(pay.receiptImage);
                              }}
                              className="w-20 h-20 rounded border border-light-outline-variant overflow-hidden hover:border-light-primary shrink-0"
                              title="Click to zoom receipt"
                            >
                              <img
                                src={pay.receiptImage}
                                alt={`Receipt ${pay.id}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <div className="w-20 h-20 rounded border border-dashed border-light-outline-variant flex items-center justify-center text-[10px] text-light-outline text-center px-1 shrink-0">
                              No image attached
                            </div>
                          )}
                        </div>

                        {pay.adminNote && pay.status !== 'Pending' && (
                          <p className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[12px] text-light-on-surface-variant">
                            <strong>Admin note:</strong> {pay.adminNote}
                            {pay.reviewedAt ? ` · ${pay.reviewedAt}` : ''}
                          </p>
                        )}

                        {pay.status === 'Pending' && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant">
                            <input
                              type="text"
                              value={paymentNotes[pay.id] || ''}
                              onChange={(e) =>
                                setPaymentNotes((prev) => ({ ...prev, [pay.id]: e.target.value }))
                              }
                              placeholder="Optional verification note..."
                              className="flex-1 min-w-[200px] rounded border border-light-outline-variant px-3 py-1.5 text-body-sm"
                            />
                            <button
                              type="button"
                              onClick={() => approveManualPayment(pay.id, paymentNotes[pay.id])}
                              className="px-4 py-1.5 rounded bg-emerald-700 text-white font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Approve &amp; Unlock
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectManualPayment(pay.id, paymentNotes[pay.id])}
                              className="px-3.5 py-1.5 rounded border border-red-300 text-red-700 font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4" /> Reject
                            </button>
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </div>
            );
          })()}

          {tab === 'countries' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <article className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                  <p className="text-label-sm text-light-on-surface-variant">Online (Live Now)</p>
                  <p className="font-headline text-headline-md tabular-nums mt-1 text-emerald-700">
                    {onlineCountriesCount}
                  </p>
                  <p className="text-[12px] text-light-outline mt-0.5">
                    Open for merchant registration
                  </p>
                </article>
                <article className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                  <p className="text-label-sm text-light-on-surface-variant">Beta Access</p>
                  <p className="font-headline text-headline-md tabular-nums mt-1 text-amber-700">
                    {betaCountriesCount}
                  </p>
                  <p className="text-[12px] text-light-outline mt-0.5">
                    Soft-launch countries enabled
                  </p>
                </article>
                <article className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                  <p className="text-label-sm text-light-on-surface-variant">Offline (Coming Soon)</p>
                  <p className="font-headline text-headline-md tabular-nums mt-1 text-light-on-surface">
                    {offlineCountriesCount}
                  </p>
                  <p className="text-[12px] text-light-outline mt-0.5">
                    Hidden/disabled at registration until activated
                  </p>
                </article>
              </div>

              <form
                onSubmit={handleAddCountry}
                className="rounded-md bg-light-surface border border-light-outline-variant p-4 flex flex-col gap-3"
              >
                <h2 className="font-title text-title-md">Add country to rollout list</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newCountryName}
                    onChange={(e) => setNewCountryName(e.target.value)}
                    placeholder="Country name"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                  />
                  <input
                    type="text"
                    required
                    maxLength={3}
                    value={newCountryCode}
                    onChange={(e) => setNewCountryCode(e.target.value.toUpperCase())}
                    placeholder="Code (e.g. KW)"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono uppercase"
                  />
                  <input
                    type="text"
                    maxLength={3}
                    value={newCountryCurrency}
                    onChange={(e) => setNewCountryCurrency(e.target.value.toUpperCase())}
                    placeholder="Currency (USD)"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono uppercase"
                  />
                  <input
                    type="text"
                    value={newCountryRegion}
                    onChange={(e) => setNewCountryRegion(e.target.value)}
                    placeholder="Region"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                  />
                  <input
                    type="text"
                    value={newCountryCities}
                    onChange={(e) => setNewCountryCities(e.target.value)}
                    placeholder="Cities (comma sep.)"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                  />
                  <select
                    value={newCountryStatus}
                    onChange={(e) => setNewCountryStatus(e.target.value as LaunchCountryStatus)}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm"
                  >
                    <option value="offline">Offline</option>
                    <option value="beta">Beta</option>
                    <option value="online">Online</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="self-start px-4 py-2 rounded bg-light-primary text-white font-label text-label-sm inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Country
                </button>
              </form>

              <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-x-auto">
                <table className="w-full text-left text-body-sm">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-5 py-3 font-label">Country</th>
                      <th className="px-5 py-3 font-label">Code</th>
                      <th className="px-5 py-3 font-label">Currency</th>
                      <th className="px-5 py-3 font-label">Region</th>
                      <th className="px-5 py-3 font-label">Status</th>
                      <th className="px-5 py-3 font-label text-right">Launch Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {launchCountries.map((c) => (
                      <tr key={c.code}>
                        <td className="px-5 py-3">
                          <p className="font-label text-label-md text-light-on-surface">{c.name}</p>
                          <p className="text-[11px] text-light-outline">
                            {c.cities.slice(0, 4).join(', ')}
                          </p>
                        </td>
                        <td className="px-5 py-3 font-mono text-mono-sm">{c.code}</td>
                        <td className="px-5 py-3 font-mono text-mono-sm">{c.currency}</td>
                        <td className="px-5 py-3 text-light-on-surface-variant">{c.region}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded text-label-sm font-medium capitalize ${
                              c.status === 'online'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'beta'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-light-surface-variant text-light-on-surface-variant'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {(['online', 'beta', 'offline'] as LaunchCountryStatus[]).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setCountryLaunchStatus(c.code, st)}
                                className={`px-2.5 py-1 rounded border text-[11px] font-medium capitalize transition-colors ${
                                  c.status === st
                                    ? st === 'online'
                                      ? 'bg-emerald-700 text-white border-emerald-700'
                                      : st === 'beta'
                                        ? 'bg-amber-600 text-white border-amber-600'
                                        : 'bg-dark-navy text-white border-dark-navy'
                                    : 'border-light-outline-variant hover:border-light-primary text-light-on-surface-variant'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                            {launchCountries.length > 1 && c.code !== 'PK' && (
                              <button
                                type="button"
                                onClick={() => removeLaunchCountry(c.code)}
                                aria-label={`Remove ${c.name}`}
                                className="p-1.5 rounded border border-light-outline-variant text-light-outline hover:text-red-700 hover:border-red-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'stores' && (
            <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-5 py-3 font-label">Store</th>
                    <th className="px-5 py-3 font-label">Domain</th>
                    <th className="px-5 py-3 font-label">Owner</th>
                    <th className="px-5 py-3 font-label">Plan</th>
                    <th className="px-5 py-3 font-label">Status</th>
                    <th className="px-5 py-3 font-label text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {stores.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3">
                        <p className="font-label text-label-md text-light-on-surface">{s.name}</p>
                        <p className="text-[11px] text-light-outline">
                          {s.city ? `${s.city}, ` : ''}
                          {s.country} · {s.category}
                        </p>
                      </td>
                      <td className="px-5 py-3 font-mono text-mono-sm text-light-primary">{s.domain}</td>
                      <td className="px-5 py-3 text-light-on-surface-variant">
                        <p className="font-medium text-light-on-surface">{s.ownerName || s.ownerEmail}</p>
                        <p className="text-[11px] text-light-outline">
                          {s.ownerName ? s.ownerEmail : ''}
                          {s.phone ? `${s.ownerName ? ' · ' : ''}${s.phone}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3 capitalize">{s.planId}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                            s.status === 'Suspended'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-light-success-container text-light-on-success-container'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleStoreStatus(s.id)}
                          className="px-3 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary"
                        >
                          {s.status === 'Suspended' ? 'Activate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {tab === 'plans' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((p) => (
                <article
                  key={p.id}
                  className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
                >
                  <div>
                    <h2 className="font-title text-title-md">{p.name}</h2>
                    {p.tagline && (
                      <p className="text-[12px] text-emerald-700 font-medium">{p.tagline}</p>
                    )}
                  </div>
                  <label className="flex flex-col gap-1">
                    <span className="text-label-sm text-light-outline">Monthly price (USD)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      defaultValue={p.monthlyPrice}
                      key={`${p.id}-${p.monthlyPrice}`}
                      onBlur={(e) => updatePlanPrice(p.id, Math.max(0, Number(e.target.value) || 0))}
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-md tabular-nums"
                    />
                  </label>
                  <p className="text-[12px] font-medium text-light-primary tabular-nums">
                    {p.promoPrice !== undefined && p.promoMonths !== undefined
                      ? `$${p.promoPrice}/mo for first ${p.promoMonths} mos · ${p.trialDays}-day free trial`
                      : `${p.trialDays}-day free trial · Regular monthly billing`}
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                    Products: {p.productLimit.toLocaleString()} · Staff:{' '}
                    {p.staffLimit >= 999 ? 'Unlimited' : p.staffLimit}
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant">
                    Premium Themes: {p.premiumThemesIncluded ? 'Included' : 'Locked'}
                  </p>
                  <ul className="border-t border-light-outline-variant pt-2 flex flex-col gap-1 text-[12px] text-light-on-surface-variant">
                    {p.features.map((f) => (
                      <li key={f}>· {f}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}

          {tab === 'themes' && (
            <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-5 py-3 font-label">Theme</th>
                    <th className="px-5 py-3 font-label">Category</th>
                    <th className="px-5 py-3 font-label">Tier</th>
                    <th className="px-5 py-3 font-label text-right">Price ($)</th>
                    <th className="px-5 py-3 font-label text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {themes.map((t) => {
                    const tier = getThemeTier(t);
                    const tierMeta = THEME_TIER_META[tier];
                    return (
                    <tr key={t.id}>
                      <td className="px-5 py-2.5 font-label text-label-md">{t.name}</td>
                      <td className="px-5 py-2.5">{t.categoryLabel}</td>
                      <td className="px-5 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-label-sm ${tierMeta.badgeClass}`}>
                          {tierMeta.label}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <input
                          type="number"
                          min="0"
                          max="500"
                          defaultValue={t.price}
                          key={`${t.id}-${t.price}`}
                          onBlur={(e) => {
                            const nextPrice = Math.max(0, Math.round(Number(e.target.value) || 0));
                            updateThemePricing(t.id, nextPrice, nextPrice > 0);
                          }}
                          className="w-20 rounded border border-light-outline-variant px-2 py-1 text-right text-body-sm tabular-nums"
                        />
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingTheme(t)}
                            className="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateThemePricing(t.id, t.isPremium ? 0 : 9, !t.isPremium)
                            }
                            className="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary"
                          >
                            Set {t.isPremium ? 'Free ($0)' : 'Pro ($9)'}
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          {tab === 'reviews' && (
            <div className="flex flex-col gap-3">
              {shopReviews.length === 0 ? (
                <div className="rounded-md bg-light-surface border border-light-outline-variant p-8 text-center text-light-outline">
                  No customer reviews submitted yet.
                </div>
              ) : (
                shopReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-label text-label-md text-light-on-surface">
                            {rev.customerName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400 text-amber-500' : 'text-light-outline-variant'}`}
                              />
                            ))}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              rev.status === 'Published'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-light-surface-variant text-light-on-surface-variant'
                            }`}
                          >
                            {rev.status}
                          </span>
                        </div>
                        <p className="text-[12px] text-light-outline mt-0.5">
                          Store: <span className="font-mono">{rev.storeId}</span>
                          {rev.productTitle ? ` · ${rev.productTitle}` : ''} · {rev.createdAt}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleShopReviewStatus(rev.id)}
                          className="px-3 py-1.5 rounded border border-light-outline-variant text-label-sm hover:border-light-primary inline-flex items-center gap-1"
                        >
                          {rev.status === 'Published' ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Hide
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Publish
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteShopReview(rev.id)}
                          className="px-2.5 py-1.5 rounded border border-light-outline-variant text-label-sm text-red-700 hover:border-red-300 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                    {rev.title && (
                      <p className="font-label text-label-md text-light-on-surface">{rev.title}</p>
                    )}
                    <p className="text-body-sm text-light-on-surface-variant">{rev.comment}</p>
                    {rev.images.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {rev.images.map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setLightboxTitle('Customer Review Photo');
                              setLightboxImage(img);
                            }}
                            className="w-16 h-16 rounded overflow-hidden border border-light-outline-variant hover:border-light-primary"
                          >
                            <SafeImage
                              src={img}
                              alt={`Review photo ${idx + 1}`}
                              className="w-full h-full object-cover"
                              fallbackLabel="Photo"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          )}

          {tab === 'orders' && (
            <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-5 py-3 font-label">Order</th>
                    <th className="px-5 py-3 font-label">Store ID</th>
                    <th className="px-5 py-3 font-label">Customer</th>
                    <th className="px-5 py-3 font-label">Status</th>
                    <th className="px-5 py-3 font-label text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-5 py-3 font-mono text-mono-sm text-light-primary">{o.id}</td>
                      <td className="px-5 py-3 font-mono text-mono-sm">{o.storeId}</td>
                      <td className="px-5 py-3">{o.customer}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-label-sm ${statusBadgeClass(o.status)}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">${o.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {tab === 'tickets' && (
            <div className="flex flex-col gap-3">
              {tickets.map((t) => (
                <article
                  key={t.id}
                  className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-label text-label-lg">
                        <span className="font-mono text-light-primary mr-2">{t.id}</span>
                        {t.subject}
                      </p>
                      <p className="text-[11px] text-light-outline">
                        {t.storeName} · {t.priority} priority · {t.createdAt}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-label-sm">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-body-sm text-light-on-surface-variant">{t.message}</p>
                  {t.reply && (
                    <p className="rounded bg-light-surface-container p-2.5 text-body-sm">
                      <strong>Sent reply:</strong> {t.reply}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={replyDrafts[t.id] || ''}
                      onChange={(e) => setReplyDrafts((d) => ({ ...d, [t.id]: e.target.value }))}
                      placeholder="Write admin reply..."
                      className="flex-1 min-w-[200px] rounded border border-light-outline-variant px-3 py-1.5 text-body-sm"
                    />
                    <button
                      type="button"
                      onClick={() => updateTicket(t.id, 'Resolved', replyDrafts[t.id] || 'Resolved by platform team.')}
                      className="px-4 py-1.5 rounded bg-light-primary text-white font-label text-label-sm"
                    >
                      Reply & Resolve
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {tab === 'roles' && (
            <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-5 py-3 font-label">Role</th>
                    <th className="px-5 py-3 font-label">Scope</th>
                    <th className="px-5 py-3 font-label">Permissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  <tr>
                    <td className="px-5 py-3 font-label">super_admin</td>
                    <td className="px-5 py-3">Platform-wide</td>
                    <td className="px-5 py-3">All tenants, plans, themes, tickets, audit logs</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-label">merchant_owner</td>
                    <td className="px-5 py-3">Tenant store_id</td>
                    <td className="px-5 py-3">Full catalog, builder, billing, staff invites</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-label">store_staff_fulfillment</td>
                    <td className="px-5 py-3">Tenant store_id</td>
                    <td className="px-5 py-3">Orders, shipments, inventory counts</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-label">store_staff_marketing</td>
                    <td className="px-5 py-3">Tenant store_id</td>
                    <td className="px-5 py-3">Discounts, campaigns, pages, SEO</td>
                  </tr>
                </tbody>
              </table>
            </section>
          )}

          {tab === 'coupons' && (
            <div className="flex flex-col gap-4">
              <form
                onSubmit={handleAddPlatformCoupon}
                className="rounded-md bg-light-surface border border-light-outline-variant p-4 flex flex-wrap gap-3 items-center"
              >
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Platform code e.g. LAUNCH20"
                  className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm uppercase"
                />
                <input
                  type="number"
                  value={couponVal}
                  onChange={(e) => setCouponVal(e.target.value)}
                  className="w-24 rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary text-white font-label text-label-md"
                >
                  Create % coupon
                </button>
              </form>
              <section className="rounded-md bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant">
                {discounts.map((d) => (
                  <div key={d.id} className="px-5 py-3 flex items-center justify-between text-body-sm">
                    <span className="font-mono font-semibold text-light-primary">
                      {d.code} ({d.storeId ? `Store: ${d.storeId}` : 'Platform-wide'})
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleDiscount(d.id)}
                      className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-label-sm"
                    >
                      {d.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </section>
            </div>
          )}

          {tab === 'audit' && (
            <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-5 py-3 font-label">ID</th>
                    <th className="px-5 py-3 font-label">Actor</th>
                    <th className="px-5 py-3 font-label">Action</th>
                    <th className="px-5 py-3 font-label">Target</th>
                    <th className="px-5 py-3 font-label">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-5 py-2.5 font-mono text-mono-sm text-light-primary">{log.id}</td>
                      <td className="px-5 py-2.5">{log.actor}</td>
                      <td className="px-5 py-2.5">{log.action}</td>
                      <td className="px-5 py-2.5 font-mono text-mono-sm">{log.target}</td>
                      <td className="px-5 py-2.5 text-light-outline">{log.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {tab === 'settings' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updatePlatformSettings({
                  ...settingsForm,
                  pkrRate: Math.max(1, Number(settingsForm.pkrRate) || 278),
                });
              }}
              className="max-w-3xl flex flex-col gap-5"
            >
              <section className="rounded-md bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
                <div>
                  <h2 className="font-title text-title-md">Support Contact Details</h2>
                  <p className="text-[12px] text-light-outline">
                    Shown in Support Center, AI Chatbot header, and website footer.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Support Phone Number</span>
                    <input
                      type="text"
                      value={settingsForm.supportPhone}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, supportPhone: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">WhatsApp Number (digits only)</span>
                    <input
                      type="text"
                      value={settingsForm.supportWhatsApp}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, supportWhatsApp: e.target.value }))
                      }
                      placeholder="923001234567"
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-sm">Support Email</span>
                    <input
                      type="email"
                      value={settingsForm.supportEmail}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, supportEmail: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-md bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
                <div>
                  <h2 className="font-title text-title-md">
                    Pakistan Manual Payment Accounts (EasyPaisa / JazzCash / Bank)
                  </h2>
                  <p className="text-[12px] text-light-outline">
                    Displayed to merchants when uploading receipts for subscription plans or paid
                    themes (shop registration is free).
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">EasyPaisa Number</span>
                    <input
                      type="text"
                      value={settingsForm.easypaisaNumber}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, easypaisaNumber: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">EasyPaisa Account Title</span>
                    <input
                      type="text"
                      value={settingsForm.easypaisaTitle}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, easypaisaTitle: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">JazzCash Number</span>
                    <input
                      type="text"
                      value={settingsForm.jazzcashNumber}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, jazzcashNumber: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">JazzCash Account Title</span>
                    <input
                      type="text"
                      value={settingsForm.jazzcashTitle}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, jazzcashTitle: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Bank Name</span>
                    <input
                      type="text"
                      value={settingsForm.bankName}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, bankName: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Bank Account Title</span>
                    <input
                      type="text"
                      value={settingsForm.bankAccountTitle}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, bankAccountTitle: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Bank Account Number</span>
                    <input
                      type="text"
                      value={settingsForm.bankAccountNumber}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, bankAccountNumber: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">IBAN</span>
                    <input
                      type="text"
                      value={settingsForm.bankIban}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, bankIban: e.target.value }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">USD → PKR Conversion Rate</span>
                    <input
                      type="number"
                      min="1"
                      value={settingsForm.pkrRate}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, pkrRate: Number(e.target.value) || 278 }))
                      }
                      className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-md bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="font-label text-label-md">Maintenance mode banner</p>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Displays a scheduled maintenance notice to new signups.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="w-4 h-4 accent-[#6D28D9]"
                  />
                </label>
                <button
                  type="submit"
                  className="self-start px-5 py-2.5 rounded bg-light-primary text-white font-label text-label-md"
                >
                  Save Support &amp; Payment Settings
                </button>
              </section>
            </form>
          )}
        </main>
      </div>

      <EditThemeModal
        theme={editingTheme}
        onClose={() => setEditingTheme(null)}
        onSave={updateTheme}
        onResetDefault={resetThemeToDefault}
        allowPricingEdit
      />

      <Modal
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxTitle}
        maxWidthClass="max-w-2xl"
      >
        {lightboxImage && (
          <img
            src={lightboxImage}
            alt={lightboxTitle}
            className="w-full max-h-[70vh] object-contain rounded border border-light-outline-variant bg-light-surface-container-low"
          />
        )}
      </Modal>
    </div>
  );
}
