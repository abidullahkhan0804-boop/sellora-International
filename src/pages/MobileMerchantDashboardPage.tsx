import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  ChevronsUpDown,
  ExternalLink,
  Package,
  PlusSquare,
  ReceiptText,
  Store,
  Truck,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { SafeImage } from '../components/SafeImage';
import { statusBadgeClass } from './AnalyticsDashboardPage';

type MobileTab = 'home' | 'orders' | 'products' | 'store';

export function MobileMerchantDashboardPage() {
  const {
    navigate,
    stores,
    activeStore,
    setActiveStoreId,
    activeTheme,
    products,
    orders,
    unfulfilledCount,
    fulfillOrder,
    fulfillAllPending,
    unreadNotificationsCount,
    markAllNotificationsRead,
    setAddProductModalOpen,
  } = useSellora();

  const [tab, setTab] = useState<MobileTab>('home');
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);

  const mult = activeStore.revenueMultiplier;
  const extraToday = orders
    .filter((o) => Number(o.id.replace('#SL-', '')) > 4821)
    .reduce((sum, o) => sum + o.total, 0);
  const todaySales = 3480 * mult + extraToday;

  const isPending = (status: string) =>
    status === 'New' || status === 'Confirmed' || status === 'Processing';

  return (
    <div className="min-h-screen bg-light-surface-dim text-light-on-surface font-body antialiased flex flex-col">
      <div className="hidden md:flex items-center justify-between px-6 py-3 bg-light-surface border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-2 font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to desktop dashboard
        </button>
        <div className="flex items-center gap-4">
          <span className="text-body-sm text-light-outline">
            Mobile merchant companion preview
          </span>
          <button
            type="button"
            onClick={() => navigate('storefront')}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
          >
            Open storefront <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-start md:items-center justify-center md:p-6">
        <div className="w-full md:w-[390px] md:h-[780px] min-h-screen md:min-h-0 bg-light-background md:rounded-[28px] md:border md:border-light-outline-variant md:shadow-xl flex flex-col relative overflow-hidden">
          <header className="sticky top-0 z-20 h-14 bg-light-surface border-b border-light-outline-variant px-4 flex items-center justify-between gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setStoreMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2"
              >
                <span className="w-7 h-7 rounded bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-label-lg">
                  S
                </span>
                <span className="font-title text-title-md text-light-on-surface truncate max-w-[160px]">
                  {activeStore.name}
                </span>
                <ChevronsUpDown className="w-4 h-4 text-light-outline" />
              </button>
              {storeMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-52 rounded-md bg-light-surface border border-light-outline-variant shadow-lg py-1 z-30">
                  {stores.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveStoreId(s.id);
                        setStoreMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left font-label text-label-md hover:bg-light-surface-container-low ${
                        s.id === activeStore.id ? 'text-light-primary bg-light-surface-container' : ''
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                  <div className="my-1 border-t border-light-outline-variant" />
                  <button
                    type="button"
                    onClick={() => {
                      setStoreMenuOpen(false);
                      navigate('dashboard');
                    }}
                    className="w-full px-3 py-2 text-left text-body-sm text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    Desktop admin
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={markAllNotificationsRead}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-on-surface-variant"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-primary" />
                )}
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 pb-24 flex flex-col gap-4">
            {tab === 'home' && (
              <>
                <section className="rounded-md bg-light-surface border border-light-outline-variant p-4 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Today&apos;s net sales
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm tabular-nums">
                      +14.2%
                    </span>
                  </div>
                  <p className="font-display text-display-md-mobile text-light-on-surface tabular-nums">
                    ${todaySales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-light-outline-variant">
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface-variant">Orders</p>
                      <p className="font-title text-title-md tabular-nums">{23 + orders.length}</p>
                    </div>
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface-variant">Conversion</p>
                      <p className="font-title text-title-md tabular-nums">3.8%</p>
                    </div>
                  </div>
                </section>

                <section className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAddProductModalOpen(true)}
                    className="rounded-md bg-light-primary text-light-on-primary p-3.5 flex items-center gap-2 shadow-sm hover:opacity-95"
                  >
                    <PlusSquare className="w-5 h-5 shrink-0" />
                    <span className="font-label text-label-md whitespace-nowrap">Add product</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface p-3.5 flex items-center gap-2 shadow-sm"
                  >
                    <Truck className="w-5 h-5 text-light-primary shrink-0" />
                    <span className="font-label text-label-md whitespace-nowrap tabular-nums">
                      Pending ({unfulfilledCount})
                    </span>
                  </button>
                </section>

                <section className="rounded-md bg-light-surface border border-light-outline-variant shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-light-outline-variant flex items-center justify-between">
                    <h1 className="font-title text-title-md">Recent orders</h1>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="font-label text-label-md text-light-primary"
                    >
                      See all
                    </button>
                  </div>
                  <div className="divide-y divide-light-outline-variant">
                    {orders.slice(0, 4).map((order) => (
                      <div key={order.id} className="px-4 py-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-mono-sm text-light-primary">{order.id}</p>
                          <p className="text-body-md">{order.customer}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-label text-label-lg tabular-nums">${order.total.toFixed(2)}</p>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-label text-label-sm ${statusBadgeClass(
                              order.status,
                            )}`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === 'orders' && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h1 className="font-title text-title-lg">Orders queue</h1>
                  {orders.some((o) => isPending(o.status)) && (
                    <button
                      type="button"
                      onClick={fulfillAllPending}
                      className="font-label text-label-md text-light-primary"
                    >
                      Ship all pending
                    </button>
                  )}
                </div>
                <div className="rounded-md bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant shadow-sm">
                  {orders.map((order) => (
                    <div key={order.id} className="p-4 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-mono-sm text-light-primary">{order.id}</p>
                        <p className="font-label text-label-lg">{order.customer}</p>
                        <p className="text-body-sm text-light-outline tabular-nums">
                          ${order.total.toFixed(2)} · {order.date}
                        </p>
                      </div>
                      {isPending(order.status) ? (
                        <button
                          type="button"
                          onClick={() => fulfillOrder(order.id)}
                          className="px-3 py-1.5 rounded bg-light-primary text-white font-label text-label-sm"
                        >
                          Deliver
                        </button>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-full font-label text-label-sm ${statusBadgeClass(
                            order.status,
                          )}`}
                        >
                          {order.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {tab === 'products' && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h1 className="font-title text-title-lg">Catalog</h1>
                  <button
                    type="button"
                    onClick={() => setAddProductModalOpen(true)}
                    className="px-3 py-1.5 rounded bg-light-primary text-white font-label text-label-sm"
                  >
                    Add new
                  </button>
                </div>
                <div className="rounded-md bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant shadow-sm">
                  {products.map((prod) => (
                    <div key={prod.id} className="p-3.5 flex items-center gap-3">
                      <SafeImage
                        src={prod.image}
                        alt={prod.title}
                        className="w-12 h-12 rounded object-cover border border-light-outline-variant shrink-0"
                        fallbackLabel={prod.title}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-label text-label-lg truncate">{prod.title}</p>
                        <p className="text-body-sm text-light-outline tabular-nums">
                          {prod.stock} in stock
                        </p>
                      </div>
                      <span className="font-label text-label-md tabular-nums">
                        ${(prod.salePrice ?? prod.price).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {tab === 'store' && (
              <section className="flex flex-col gap-3">
                <h1 className="font-title text-title-lg">Online store</h1>
                <div className="rounded-md bg-light-surface border border-light-outline-variant p-4 shadow-sm flex flex-col gap-3">
                  <div>
                    <p className="font-label text-label-sm text-light-outline">Active theme</p>
                    <p className="font-title text-title-md">{activeTheme.name}</p>
                    <p className="text-body-sm text-light-on-surface-variant">{activeStore.domain}</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('storefront')}
                      className="w-full py-2.5 rounded bg-light-primary text-white font-label text-label-md"
                    >
                      Open live storefront
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('builder')}
                      className="w-full py-2.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-md"
                    >
                      Edit in Store Builder
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('themes')}
                      className="w-full py-2.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-md"
                    >
                      Browse themes
                    </button>
                  </div>
                </div>
              </section>
            )}
          </main>

          <nav
            aria-label="Mobile navigation"
            className="fixed md:absolute bottom-0 inset-x-0 z-20 h-16 bg-light-surface border-t border-light-outline-variant grid grid-cols-4"
          >
            {(
              [
                { id: 'home', label: 'Home', icon: BarChart3 },
                { id: 'orders', label: 'Orders', icon: ReceiptText },
                { id: 'products', label: 'Products', icon: Package },
                { id: 'store', label: 'Store', icon: Store },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 ${
                    active ? 'text-light-primary' : 'text-light-on-surface-variant'
                  }`}
                >
                  <Icon className="w-[20px] h-[20px]" />
                  <span className="font-label text-label-sm">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
