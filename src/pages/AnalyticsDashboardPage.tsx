import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brush,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Megaphone,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Truck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MerchantShell } from '../components/MerchantShell';
import { SafeImage } from '../components/SafeImage';
import { Modal } from '../components/Modal';
import { useSellora } from '../context/SelloraContext';
import type { Order, OrderStatus } from '../types';

const REVENUE_SERIES = [
  { date: 'Dec 1', current: 1120, prior: 980 },
  { date: 'Dec 5', current: 1380, prior: 1160 },
  { date: 'Dec 10', current: 1520, prior: 1090 },
  { date: 'Dec 14', current: 1410, prior: 1460 },
  { date: 'Dec 18', current: 1790, prior: 1380 },
  { date: 'Dec 22', current: 2010, prior: 1620 },
  { date: 'Dec 25', current: 1920, prior: 1540 },
  { date: 'Dec 28', current: 2340, prior: 1760 },
];

export function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-light-success-container text-light-on-success-container';
    case 'Shipped':
      return 'bg-blue-100 text-blue-800';
    case 'Confirmed':
    case 'Processing':
      return 'bg-light-primary-container text-light-on-primary-container';
    case 'Cancelled':
    case 'Returned':
      return 'bg-red-100 text-red-800';
    case 'New':
    default:
      return 'bg-light-warning-container text-light-on-warning-container';
  }
}

export function AnalyticsDashboardPage() {
  const {
    navigate,
    activeStore,
    activeTheme,
    products,
    orders,
    customers,
    courierConfigs,
    adCampaigns,
    supplierForwards,
    unfulfilledCount,
    updateOrderStatus,
    setAddProductModalOpen,
    setEditingProduct,
    globalSearch,
    showToast,
  } = useSellora();

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const mult = activeStore.revenueMultiplier;
  const extraOrdersRevenue = orders
    .filter((o) => Number(o.id.replace('#SL-', '')) > 4821)
    .reduce((sum, o) => sum + o.total, 0);

  const netRevenue = 48920 * mult + extraOrdersRevenue;
  const totalOrders = Math.round(412 * mult) + Math.max(0, orders.length - 6);
  const avgOrderValue = totalOrders > 0 ? netRevenue / totalOrders : 118.74;

  const chartData = useMemo(
    () =>
      REVENUE_SERIES.map((pt) => ({
        date: pt.date,
        current: Math.round(pt.current * mult),
        prior: Math.round(pt.prior * mult),
      })),
    [mult],
  );

  const topProducts = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return [...products]
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .sort((a, b) => b.sold * b.price - a.sold * a.price)
      .slice(0, 4);
  }, [products, globalSearch]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 12).slice(0, 4),
    [products],
  );

  const recentOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders
      .filter(
        (o) =>
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [orders, globalSearch]);

  const handleExportCsv = () => {
    const header = 'Order ID,Customer,Date,Status,Payment,Total\n';
    const rows = orders
      .map(
        (o) =>
          `${o.id},"${o.customer}","${o.date}",${o.status},${o.paymentProvider},${o.total.toFixed(2)}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeStore.id}-analytics-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${activeStore.name} report as CSV`);
  };

  return (
    <MerchantShell activeRoute="dashboard">
      {/* Header + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Merchant overview
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Performance overview for {activeStore.name} ({activeStore.domain}) — Last 30 days
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => navigate('storefront')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-light-surface text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 text-light-primary" />
            <span>Store preview</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-light-surface text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('builder')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-light-surface text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
          >
            <Brush className="w-4 h-4 text-light-primary" />
            <span>Customize store</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setAddProductModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add product</span>
          </button>
        </div>
      </div>

      {/* Easy Quick-Launch Strip (Simpler than Shopify) */}
      <section className="rounded-lg bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-primary">
              <Sparkles className="w-3.5 h-3.5" />
              Easy Launch Checklist
            </p>
            <h2 className="font-title text-title-md text-light-on-surface">
              Launch &amp; grow {activeStore.name} in 1-click steps ({activeStore.country} ready)
            </h2>
          </div>
          <span className="text-[12px] text-light-on-surface-variant">
            No extra paid apps needed — couriers, AI ads, reviews &amp; dropshipping are built in.
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              title: '1. Add Products',
              desc: `${products.length} listed · 1-click social share`,
              done: products.length > 0,
              icon: Plus,
              actionLabel: 'Add product',
              onClick: () => {
                setEditingProduct(null);
                setAddProductModalOpen(true);
              },
            },
            {
              title: '2. Design Store',
              desc: 'Edit theme sections live',
              done: Boolean(activeTheme?.id),
              icon: Brush,
              actionLabel: 'Open builder',
              onClick: () => navigate('builder'),
            },
            {
              title: '3. Domestic Couriers',
              desc: `${activeStore.country} airway bills ready`,
              done: courierConfigs.some((c) => c.enabled),
              icon: Truck,
              actionLabel: 'Shipping & labels',
              onClick: () => navigate('shipping'),
            },
            {
              title: '4. AI Video Ads',
              desc: 'Google Flow, Meta & TikTok',
              done: adCampaigns.length > 0,
              icon: Megaphone,
              actionLabel: 'Open AI Ad Studio',
              onClick: () => navigate('marketing'),
            },
            {
              title: '5. Dropshipping',
              desc: '7 built-in supplier feeds',
              done: supplierForwards.length > 0,
              icon: RefreshCw,
              actionLabel: 'Import products',
              onClick: () => navigate('dropshipping'),
            },
          ].map((step) => {
            const StepIcon = step.icon;
            return (
              <button
                key={step.title}
                type="button"
                onClick={step.onClick}
                className="text-left rounded-md border border-light-outline-variant bg-light-surface-container-low/50 hover:border-light-primary hover:bg-light-surface p-3.5 transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <StepIcon className="w-4 h-4 text-light-primary shrink-0" />
                  {step.done && <CheckCircle2 className="w-4 h-4 text-light-success shrink-0" />}
                </div>
                <div>
                  <p className="font-label text-label-md text-light-on-surface">{step.title}</p>
                  <p className="text-[11px] text-light-on-surface-variant">{step.desc}</p>
                </div>
                <span className="mt-auto text-[11px] font-semibold text-light-primary">
                  {step.actionLabel} →
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <article className="rounded-md bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total sales</h2>
            <CreditCard className="w-4 h-4 text-light-primary" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              ${netRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm tabular-nums">
              +14.2%
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            AOV ${avgOrderValue.toFixed(2)}
          </p>
        </article>

        <article className="rounded-md bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total orders</h2>
            <ShoppingBag className="w-4 h-4 text-light-primary" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {totalOrders}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm tabular-nums">
              +9.8%
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            {unfulfilledCount} awaiting shipment
          </p>
        </article>

        <article className="rounded-md bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Total customers
            </h2>
            <Receipt className="w-4 h-4 text-light-primary" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {Math.round(customers.length * 48 * mult)}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm tabular-nums">
              +6.1%
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            {customers.filter((c) => c.segment === 'VIP').length} active VIP buyers
          </p>
        </article>

        <article className="rounded-md bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Conversion rate
            </h2>
            <TrendingUp className="w-4 h-4 text-light-primary" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              3.64%
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm tabular-nums">
              +0.4%
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            {Math.round(11318 * mult).toLocaleString()} store sessions
          </p>
        </article>
      </section>

      {/* Recharts Revenue Chart + Best-selling & Low-stock Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-8 rounded-md bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Revenue over time</h2>
              <p className="text-body-sm text-light-on-surface-variant">
                Current 30 days vs. prior period (demo analytics)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('analytics')}
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Open full analytics
            </button>
          </header>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6D28D9" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6D28D9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(value) => [`$${Number(value).toLocaleString()}`, '']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="prior"
                  name="Prior"
                  stroke="#9CA3AF"
                  strokeDasharray="4 4"
                  strokeWidth={1.8}
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="current"
                  name="Current"
                  stroke="#6D28D9"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <div className="lg:col-span-4 flex flex-col gap-gutter-md">
          <article className="rounded-md bg-light-surface border border-light-outline-variant p-5 shadow-sm flex flex-col gap-3 flex-1">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">
                Best-selling products
              </h2>
              <button
                type="button"
                onClick={() => navigate('products')}
                className="font-label text-label-sm text-light-primary hover:underline"
              >
                Catalog
              </button>
            </header>
            <div className="divide-y divide-light-outline-variant">
              {topProducts.map((prod) => (
                <div key={prod.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SafeImage
                      src={prod.image}
                      alt={prod.title}
                      className="w-9 h-9 rounded object-cover border border-light-outline-variant shrink-0"
                      fallbackLabel={prod.title}
                    />
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-light-on-surface truncate">
                        {prod.title}
                      </p>
                      <p className="text-[11px] text-light-on-surface-variant tabular-nums">
                        {prod.sold} sold
                      </p>
                    </div>
                  </div>
                  <span className="font-label text-label-md tabular-nums shrink-0">
                    ${Math.round(prod.sold * (prod.salePrice ?? prod.price)).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-md bg-amber-50/60 border border-amber-200 p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="font-label text-label-md text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Low stock alerts ({lowStockProducts.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate('inventory')}
                className="text-label-sm text-amber-900 underline"
              >
                Restock
              </button>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="text-body-sm text-amber-800">All SKUs have healthy inventory.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {lowStockProducts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-body-sm text-amber-950">
                    <span className="truncate pr-2">{p.title}</span>
                    <span className="font-mono text-[11px] tabular-nums shrink-0">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="rounded-md bg-light-surface border border-light-outline-variant shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between">
          <h2 className="font-title text-title-lg text-light-on-surface">Recent orders</h2>
          <button
            type="button"
            onClick={() => navigate('orders')}
            className="font-label text-label-md text-light-primary hover:underline"
          >
            Manage all orders
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Order</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Customer</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Payment</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {recentOrders.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="hover:bg-light-surface-container-low cursor-pointer"
                >
                  <td className="px-5 py-3 font-mono text-mono-sm text-light-primary">{order.id}</td>
                  <td className="px-5 py-3 font-body text-body-md text-light-on-surface">{order.customer}</td>
                  <td className="px-5 py-3 text-body-sm text-light-on-surface-variant uppercase">
                    {order.paymentProvider.replace('_', ' ')} · {order.paymentStatus}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusBadgeClass(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-body text-body-md text-right tabular-nums">
                    ${order.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.id}` : ''}
        subtitle={selectedOrder ? `${selectedOrder.customer} · ${selectedOrder.date}` : ''}
      >
        {selectedOrder && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between text-body-sm">
              <span className="text-light-on-surface-variant">{selectedOrder.email}</span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusBadgeClass(
                  selectedOrder.status,
                )}`}
              >
                {selectedOrder.status}
              </span>
            </div>
            <div className="border-t border-b border-light-outline-variant py-3 divide-y divide-light-outline-variant">
              {selectedOrder.items.map((item) => (
                <div key={item.productId} className="py-2 flex items-center justify-between text-body-md">
                  <span>
                    {item.title} <span className="text-light-outline">× {item.qty}</span>
                  </span>
                  <span className="tabular-nums font-medium">
                    ${(item.price * item.qty).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md">Total</span>
              <span className="font-headline text-title-lg tabular-nums">
                ${selectedOrder.total.toFixed(2)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['Confirmed', 'Processing', 'Shipped', 'Delivered'] as OrderStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    updateOrderStatus(selectedOrder.id, st);
                    setSelectedOrder({ ...selectedOrder, status: st });
                  }}
                  className="px-3 py-1.5 rounded border border-light-outline-variant text-label-md hover:border-light-primary hover:text-light-primary"
                >
                  Mark {st}
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </MerchantShell>
  );
}
