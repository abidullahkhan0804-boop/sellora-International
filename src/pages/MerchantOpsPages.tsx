import { useEffect, useState, type FormEvent } from 'react';
import {
  Calculator,
  Check,
  CreditCard,
  Download,
  ExternalLink,
  Globe,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Plus,
  Printer,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  UserPlus,
} from 'lucide-react';
import { MerchantShell } from '../components/MerchantShell';
import { ManualPaymentModal, type ManualPaymentTarget } from '../components/ManualPaymentModal';
import { Modal } from '../components/Modal';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import {
  COUNTRY_HUB_CITIES,
  MARKET_LABELS,
  filterCouriersForStore,
  getHubCitiesForStore,
  storeCountryToMarket,
} from '../lib/courierCountry';
import {
  downloadBillingInvoicePdf,
  downloadShippingLabelPdf,
  printBillingInvoice,
  printDispatchManifest,
  printShippingLabel,
} from '../lib/invoicePdf';
import type {
  CourierIntegrationConfig,
  CourierMarket,
  PlanId,
  ShipmentBooking,
  StaffMember,
  SupportTicket,
} from '../types';

const COURIER_MARKETS: { id: 'ALL' | CourierMarket; label: string; badge: string }[] = [
  { id: 'PK', label: 'Pakistan', badge: 'PK' },
  { id: 'US', label: 'USA', badge: 'US' },
  { id: 'UK', label: 'UK', badge: 'UK' },
  { id: 'UAE', label: 'UAE / GCC', badge: 'UAE' },
  { id: 'CA', label: 'Canada', badge: 'CA' },
  { id: 'GLOBAL', label: 'Global', badge: 'GLOBAL' },
  { id: 'ALL', label: 'All Markets', badge: 'ALL' },
];

export function PaymentsPage() {
  const [providers, setProviders] = useState<
    { id: string; name: string; mode: string; configured: boolean; region: string; note: string }[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    selloraApi
      .getPaymentProviders()
      .then((res) => setProviders(res.providers))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load payment providers'));
  }, []);

  return (
    <MerchantShell activeRoute="payments">
      <div>
        <h1 className="font-headline text-headline-lg">Payments</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Payment provider abstraction. Online gateways remain in explicit Sandbox mode until server
          credentials are configured — no real payment captures are simulated.
        </p>
      </div>

      {error && (
        <div className="rounded bg-red-50 border border-red-200 p-3 text-body-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {providers.map((p) => (
          <article
            key={p.id}
            className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-md bg-light-surface-container text-light-primary flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="font-title text-title-md">{p.name}</h2>
                  <p className="text-[11px] text-light-outline">{p.region}</p>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-label-sm capitalize ${
                  p.mode === 'manual'
                    ? 'bg-light-success-container text-light-on-success-container'
                    : p.mode === 'live'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-light-warning-container text-light-on-warning-container'
                }`}
              >
                {p.mode === 'manual' ? 'Active (Manual)' : p.mode === 'live' ? 'Live' : 'Sandbox Ready'}
              </span>
            </div>
            <p className="text-body-sm text-light-on-surface-variant">{p.note}</p>
          </article>
        ))}
      </div>
    </MerchantShell>
  );
}

export function ShippingPage() {
  const {
    activeStore,
    shippingZones,
    addShippingZone,
    deleteShippingZone,
    courierConfigs,
    toggleCourierEnabled,
    updateCourierConfig,
    addCourierConfig,
    deleteCourierConfig,
    orders,
    customers,
    shipments,
    addShipmentBooking,
    updateShipmentStatus,
    formatMoney,
    showToast,
  } = useSellora();

  const storeMarket = storeCountryToMarket(activeStore.country);
  const countryCouriers = filterCouriersForStore(courierConfigs, activeStore.country);
  const countryCities = getHubCitiesForStore(activeStore.country, activeStore.city);

  const [tab, setTab] = useState<'couriers' | 'book' | 'shipments' | 'zones'>('couriers');
  const [showOtherMarkets, setShowOtherMarkets] = useState(false);
  const [marketFilter, setMarketFilter] = useState<'ALL' | CourierMarket>(storeMarket);
  const [addCourierOpen, setAddCourierOpen] = useState(false);
  const [newCourierName, setNewCourierName] = useState('');
  const [newCourierCountry, setNewCourierCountry] = useState<CourierMarket>(storeMarket);
  const [newCourierRegion, setNewCourierRegion] = useState('');
  const [newCourierCity, setNewCourierCity] = useState(activeStore.city || countryCities[0] || 'Karachi');
  const [newCourierAccount, setNewCourierAccount] = useState('');
  const [newCourierSla, setNewCourierSla] = useState('2–4 working days');
  const [newCourierBase, setNewCourierBase] = useState(storeMarket === 'PK' ? '1.25' : '9.5');
  const [newCourierPerKg, setNewCourierPerKg] = useState(storeMarket === 'PK' ? '0.65' : '3.2');
  const [newCourierCodFee, setNewCourierCodFee] = useState(storeMarket === 'PK' ? '0.2' : '0');
  const [newCourierTrackUrl, setNewCourierTrackUrl] = useState('https://carrier.example.com/track/{tracking}');
  const [newCourierEnvHint, setNewCourierEnvHint] = useState('CARRIER_API_KEY');

  const [editingCourier, setEditingCourier] = useState<CourierIntegrationConfig | null>(null);
  const [editAccount, setEditAccount] = useState('');
  const [editCity, setEditCity] = useState(activeStore.city || countryCities[0] || 'Karachi');
  const [editBaseRate, setEditBaseRate] = useState('1.25');
  const [editPerKg, setEditPerKg] = useState('0.65');
  const [editCodFee, setEditCodFee] = useState('0.2');

  // Booking form state
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?.id || '');
  const [bookCourierId, setBookCourierId] = useState(
    countryCouriers.find((c) => c.enabled)?.id || countryCouriers[0]?.id || 'tcs',
  );
  const initialCustomer = customers.find(
    (c) => orders[0] && c.email.toLowerCase() === orders[0].email.toLowerCase(),
  );
  const [bookCity, setBookCity] = useState(activeStore.city || countryCities[0] || 'Karachi');
  const [bookPhone, setBookPhone] = useState(orders[0]?.customerPhone || initialCustomer?.phone || '');
  const [bookAddress, setBookAddress] = useState(
    orders[0]?.customerAddress || initialCustomer?.address || initialCustomer?.location || '',
  );
  const [bookWeight, setBookWeight] = useState('1.0');
  const [bookCodPkr, setBookCodPkr] = useState(
    String((orders[0]?.total || 45).toFixed(2)),
  );
  const [bookingBusy, setBookingBusy] = useState(false);
  const [labelShipment, setLabelShipment] = useState<ShipmentBooking | null>(null);

  // Zone form state
  const [zoneName, setZoneName] = useState('');
  const [zoneRegions, setZoneRegions] = useState('');
  const [zoneFlatRate, setZoneFlatRate] = useState(storeMarket === 'PK' ? '1.5' : '9');
  const [zoneFreeThreshold, setZoneFreeThreshold] = useState(storeMarket === 'PK' ? '25' : '120');
  const [zoneCourier, setZoneCourier] = useState(countryCouriers[0]?.name || 'TCS Express');

  // Rate estimator state
  const [estOrigin, setEstOrigin] = useState(activeStore.city || countryCities[0] || 'Karachi');
  const [estDest, setEstDest] = useState(countryCities[1] || countryCities[0] || 'Lahore');
  const [estWeight, setEstWeight] = useState('1.5');
  const [estCod, setEstCod] = useState('0');
  const [estResult, setEstResult] = useState<{
    sameCity: boolean;
    chargeableKg: number;
    totalPkr: number;
    breakdown: { basePkr: number; extraWeightPkr: number; codHandlingPkr: number };
  } | null>(null);
  const [estBusy, setEstBusy] = useState(false);

  // Keep couriers, cities, and defaults strictly synced to activeStore's country
  useEffect(() => {
    const nextMarket = storeCountryToMarket(activeStore.country);
    const nextCouriers = filterCouriersForStore(courierConfigs, activeStore.country);
    const nextCities = getHubCitiesForStore(activeStore.country, activeStore.city);
    setMarketFilter(nextMarket);
    setNewCourierCountry(nextMarket);
    setNewCourierCity(activeStore.city || nextCities[0] || 'Karachi');
    setBookCity(activeStore.city || nextCities[0] || 'Karachi');
    setEstOrigin(activeStore.city || nextCities[0] || 'Karachi');
    setEstDest(nextCities[1] || nextCities[0] || 'Lahore');
    if (nextCouriers.length > 0 && !nextCouriers.some((c) => c.id === bookCourierId)) {
      setBookCourierId(nextCouriers.find((c) => c.enabled)?.id || nextCouriers[0].id);
    }
    if (nextCouriers.length > 0 && !nextCouriers.some((c) => c.name === zoneCourier)) {
      setZoneCourier(nextCouriers[0].name);
    }
  }, [activeStore.id, activeStore.country, activeStore.city]); // eslint-disable-line react-hooks/exhaustive-deps

  const enabledCouriers = countryCouriers.filter((c) => c.enabled);
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || orders[0];
  const selectedOrderCustomer = selectedOrder
    ? customers.find((c) => c.email.toLowerCase() === selectedOrder.email.toLowerCase())
    : undefined;
  const selectedCourier =
    countryCouriers.find((c) => c.id === bookCourierId) || enabledCouriers[0] || countryCouriers[0] || courierConfigs[0];

  const getShipmentDetails = (s: ShipmentBooking) => {
    const order = orders.find((o) => o.id === s.orderId);
    const customer = customers.find(
      (c) =>
        (order && c.email.toLowerCase() === order.email.toLowerCase()) ||
        c.name.toLowerCase() === s.consigneeName.toLowerCase(),
    );
    const courier = courierConfigs.find((c) => c.id === s.courierId);
    return { order, customer, courier };
  };

  const openConfigModal = (c: CourierIntegrationConfig) => {
    setEditingCourier(c);
    setEditAccount(c.accountCode);
    setEditCity(c.pickupCity);
    setEditBaseRate(String(c.baseRatePkr));
    setEditPerKg(String(c.perKgPkr));
    setEditCodFee(String(c.codFeePkr));
  };

  const handleSaveConfig = (e: FormEvent) => {
    e.preventDefault();
    if (!editingCourier) return;
    updateCourierConfig(editingCourier.id, {
      accountCode: editAccount.trim(),
      pickupCity: editCity,
      baseRatePkr: Math.max(0, Number(editBaseRate) || 0),
      perKgPkr: Math.max(0, Number(editPerKg) || 0),
      codFeePkr: Math.max(0, Number(editCodFee) || 0),
    });
    setEditingCourier(null);
  };

  const handleAddCourier = (e: FormEvent) => {
    e.preventDefault();
    if (!newCourierName.trim()) return;
    addCourierConfig({
      name: newCourierName.trim(),
      country: newCourierCountry,
      region: newCourierRegion.trim() || `${MARKET_LABELS[newCourierCountry]} Domestic & Express`,
      enabled: true,
      accountCode: newCourierAccount.trim(),
      pickupCity: newCourierCity.trim() || COUNTRY_HUB_CITIES[newCourierCountry]?.[0] || countryCities[0] || 'Karachi',
      baseRatePkr: Math.max(0, Number(newCourierBase) || 0),
      perKgPkr: Math.max(0, Number(newCourierPerKg) || 0),
      codFeePkr: Math.max(0, Number(newCourierCodFee) || 0),
      slaDays: newCourierSla.trim() || '2–4 business days',
      trackingTemplate:
        newCourierTrackUrl.trim() || 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={tracking}',
      envHint: newCourierEnvHint.trim() || 'CUSTOM_COURIER_API_KEY',
    });
    setAddCourierOpen(false);
    setNewCourierName('');
    setNewCourierRegion('');
    setNewCourierAccount('');
    setMarketFilter(newCourierCountry);
  };

  const filteredCouriers =
    marketFilter === 'ALL'
      ? courierConfigs
      : courierConfigs.filter((c) => (c.country || 'GLOBAL') === marketFilter);

  const handleBookConsignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !selectedCourier) return;
    setBookingBusy(true);
    try {
      const res = await selloraApi.bookShipment({
        courierId: selectedCourier.id,
        courierName: selectedCourier.name,
        orderId: selectedOrder.id,
        consigneeName: selectedOrder.customer,
        city: bookCity,
        pickupCity: selectedCourier.pickupCity,
        weightKg: Math.max(0.25, Number(bookWeight) || 1),
        codAmountPkr: Math.max(0, Number(bookCodPkr) || 0),
        baseRatePkr: selectedCourier.baseRatePkr,
        perKgPkr: selectedCourier.perKgPkr,
        codFeePkr: selectedCourier.codFeePkr,
      });
      const booked = addShipmentBooking({
        orderId: selectedOrder.id,
        courierId: selectedCourier.id,
        courierName: selectedCourier.name,
        trackingNumber: res.trackingNumber,
        consigneeName: selectedOrder.customer,
        consigneeEmail: selectedOrder.email,
        consigneePhone: bookPhone.trim() || selectedOrder.customerPhone || selectedOrderCustomer?.phone,
        consigneeAddress: bookAddress.trim() || selectedOrder.customerAddress || selectedOrderCustomer?.address,
        city: bookCity,
        codAmountPkr: Math.max(0, Number(bookCodPkr) || 0),
        shippingFeePkr: res.shippingFeePkr,
        weightKg: Math.max(0.25, Number(bookWeight) || 1),
        mode: res.mode,
        status: 'Booked',
      });
      setLabelShipment(booked);
      showToast(res.notice, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to book consignment', 'info');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleZoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) return;
    addShippingZone({
      name: zoneName.trim(),
      regions: zoneRegions.trim() || 'Global / Worldwide',
      flatRate: Math.max(0, Number(zoneFlatRate) || 0),
      freeThreshold: Math.max(0, Number(zoneFreeThreshold) || 0),
      courier: zoneCourier,
    });
    setZoneName('');
    setZoneRegions('');
  };

  const handleEstimate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCourier) return;
    setEstBusy(true);
    try {
      const res = await selloraApi.estimateShippingRate({
        originCity: estOrigin,
        destinationCity: estDest,
        weightKg: Math.max(0.5, Number(estWeight) || 1),
        codAmountPkr: Math.max(0, Number(estCod) || 0),
        courierBasePkr: selectedCourier.baseRatePkr,
        perKgPkr: selectedCourier.perKgPkr,
        codFeePkr: selectedCourier.codFeePkr,
      });
      setEstResult(res);
    } catch {
      showToast('Could not calculate shipping rate', 'info');
    } finally {
      setEstBusy(false);
    }
  };

  const handleExportManifestCsv = () => {
    const header = [
      'ShipmentID',
      'OrderID',
      'Courier',
      'AccountID',
      'Tracking',
      'Consignee',
      'Phone',
      'Email',
      'Address',
      'City',
      'WeightKg',
      'COD_USD',
      'ShippingFee_USD',
      'Status',
    ];
    const rows = shipments.map((s) => {
      const { order, customer, courier } = getShipmentDetails(s);
      return [
        s.id,
        s.orderId,
        s.courierName,
        `"${courier?.accountCode || ''}"`,
        s.trackingNumber,
        `"${s.consigneeName}"`,
        `"${s.consigneePhone || order?.customerPhone || customer?.phone || ''}"`,
        `"${s.consigneeEmail || order?.email || customer?.email || ''}"`,
        `"${s.consigneeAddress || order?.customerAddress || customer?.address || ''}"`,
        s.city,
        s.weightKg,
        s.codAmountPkr,
        s.shippingFeePkr,
        s.status,
      ];
    });
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sellora-dispatch-manifest-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Dispatch manifest exported as CSV');
  };

  const totalCodPendingPkr = shipments
    .filter((s) => s.status !== 'Delivered' && s.status !== 'Returned')
    .reduce((sum, s) => sum + s.codAmountPkr, 0);

  return (
    <MerchantShell activeRoute="shipping">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg">
            {activeStore.country} Courier Services &amp; Delivery
          </h1>
          <p className="text-body-md text-light-on-surface-variant">
            Domestic delivery only within <strong>{activeStore.country}</strong>. Showing courier
            services matched to your shop country ({MARKET_LABELS[storeMarket]}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-body-sm tabular-nums text-light-on-surface-variant">
          <span>Active {MARKET_LABELS[storeMarket]} couriers: <strong className="text-light-on-surface">{enabledCouriers.length}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Pending COD: <strong className="text-light-primary">{formatMoney(totalCodPendingPkr, { decimals: 2 })}</strong></span>
          <button
            type="button"
            onClick={() => setAddCourierOpen(true)}
            className="px-3.5 py-1.5 rounded bg-light-primary text-white font-label text-label-sm inline-flex items-center gap-1.5 hover:opacity-95"
          >
            <Plus className="w-4 h-4" /> Add Custom Courier
          </button>
        </div>
      </div>

      {/* Interactive Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant self-start">
        {(
          [
            { id: 'couriers', label: `${MARKET_LABELS[storeMarket]} Couriers (${countryCouriers.length})`, icon: Truck },
            { id: 'book', label: 'Book Consignment', icon: PackageCheck },
            { id: 'shipments', label: `Manifest (${shipments.length})`, icon: Printer },
            { id: 'zones', label: 'Zones & Rates', icon: Calculator },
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

      {tab === 'couriers' && (
        <div className="flex flex-col gap-4">
          {/* Country Match Banner (strictly scoped to shop country by default) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-light-surface-container border border-lavender-border px-4 py-2.5 text-body-sm">
            <span className="text-light-on-surface">
              <strong>Domestic Delivery Mode:</strong> Only courier services for{' '}
              <strong>{activeStore.country} ({MARKET_LABELS[storeMarket]})</strong> are enabled for your checkout, orders, and airway bills.
            </span>
            <button
              type="button"
              onClick={() => {
                setShowOtherMarkets((v) => !v);
                setMarketFilter(showOtherMarkets ? storeMarket : 'ALL');
              }}
              className="text-[12px] font-label text-light-primary hover:underline whitespace-nowrap"
            >
              {showOtherMarkets ? `Show only ${MARKET_LABELS[storeMarket]}` : 'View other country markets'}
            </button>
          </div>

          {showOtherMarkets && (
            <div className="flex flex-wrap items-center gap-1.5">
              {COURIER_MARKETS.map((m) => {
                const count =
                  m.id === 'ALL'
                    ? courierConfigs.length
                    : courierConfigs.filter((c) => (c.country || 'GLOBAL') === m.id).length;
                const active = marketFilter === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMarketFilter(m.id)}
                    className={`px-3 py-1.5 rounded-full text-label-sm font-label inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-dark-navy text-white'
                        : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                    }`}
                  >
                    <span>{m.label}</span>
                    <span className={active ? 'text-white/75' : 'text-light-outline'}>({count})</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCouriers.map((c) => {
              const market = c.country || 'GLOBAL';
              return (
                <article
                  key={c.id}
                  className={`rounded-md bg-light-surface border p-5 flex flex-col gap-3 transition-colors ${
                    c.enabled ? 'border-light-primary/60' : 'border-light-outline-variant'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-title text-title-md text-light-on-surface">{c.name}</h2>
                        <span className="px-1.5 py-0.5 rounded bg-light-surface-container text-[10px] font-mono font-semibold text-light-primary">
                          {market}
                        </span>
                      </div>
                      <p className="text-[12px] text-light-on-surface-variant">{c.region}</p>
                    </div>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        c.enabled ? 'text-light-success' : 'text-light-outline'
                      }`}
                    >
                      {c.enabled ? 'Enabled · Sandbox' : 'Inactive'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-light-outline-variant text-[12px] tabular-nums">
                    <div>
                      <span className="text-light-outline block">Base</span>
                      <span className="font-label text-light-on-surface">{formatMoney(c.baseRatePkr, { decimals: 2 })}</span>
                    </div>
                    <div>
                      <span className="text-light-outline block">+ / kg</span>
                      <span className="font-label text-light-on-surface">{formatMoney(c.perKgPkr, { decimals: 2 })}</span>
                    </div>
                    <div>
                      <span className="text-light-outline block">COD fee</span>
                      <span className="font-label text-light-on-surface">
                        {c.codFeePkr > 0 ? formatMoney(c.codFeePkr, { decimals: 2 }) : 'Prepaid'}
                      </span>
                    </div>
                  </div>

                  <div className="text-[12px] text-light-on-surface-variant flex flex-col gap-1">
                    <span>Pickup Hub: <strong className="text-light-on-surface">{c.pickupCity}</strong> · SLA: {c.slaDays}</span>
                    <span>Account ID: <span className="font-mono text-light-on-surface">{c.accountCode || 'Not assigned'}</span></span>
                    <span className="text-[11px] text-light-outline">Server env: <span className="font-mono">{c.envHint}</span></span>
                  </div>

                  <div className="mt-auto pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCourierEnabled(c.id)}
                      className={`flex-1 py-2 rounded font-label text-label-sm ${
                        c.enabled
                          ? 'border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                          : 'bg-light-primary text-white hover:opacity-95'
                      }`}
                    >
                      {c.enabled ? 'Disable' : 'Enable courier'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openConfigModal(c)}
                      className="px-3 py-2 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary inline-flex items-center gap-1"
                    >
                      <Settings2 className="w-3.5 h-3.5" /> Configure
                    </button>
                    {c.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteCourierConfig(c.id)}
                        title="Remove custom courier"
                        aria-label={`Remove ${c.name}`}
                        className="p-2 rounded border border-light-outline-variant text-light-outline hover:text-light-error hover:border-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'book' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleBookConsignment}
            className="lg:col-span-7 rounded-md bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4"
          >
            <h2 className="font-title text-title-md">Book Express / COD Consignment</h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Generate a tracking number, attach it to the customer order, and print a ready-to-stick airway bill label.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Order</span>
                <select
                  value={selectedOrderId}
                  onChange={(e) => {
                    setSelectedOrderId(e.target.value);
                    const ord = orders.find((o) => o.id === e.target.value);
                    if (ord) {
                      const cust = customers.find((c) => c.email.toLowerCase() === ord.email.toLowerCase());
                      setBookCodPkr(String(ord.total.toFixed(2)));
                      setBookPhone(ord.customerPhone || cust?.phone || '');
                      setBookAddress(ord.customerAddress || cust?.address || cust?.location || '');
                    }
                  }}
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
                <span className="font-label text-label-md">Courier Partner ({MARKET_LABELS[storeMarket]})</span>
                <select
                  value={bookCourierId}
                  onChange={(e) => setBookCourierId(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
                >
                  {countryCouriers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.enabled ? '(Active)' : '(Inactive)'} — ${c.baseRatePkr.toFixed(2)} base
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Destination City ({activeStore.country} only)</span>
                <select
                  value={bookCity}
                  onChange={(e) => setBookCity(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
                >
                  {countryCities.map((ct) => (
                    <option key={ct} value={ct}>{ct}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Parcel Weight (kg)</span>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={bookWeight}
                  onChange={(e) => setBookWeight(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Customer Phone / WhatsApp</span>
                <input
                  type="tel"
                  value={bookPhone}
                  onChange={(e) => setBookPhone(e.target.value)}
                  placeholder="e.g. +1 212 555 0198"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Delivery Address</span>
                <input
                  type="text"
                  value={bookAddress}
                  onChange={(e) => setBookAddress(e.target.value)}
                  placeholder="House, Street, Apt / Area"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Cash on Delivery Amount (USD)</span>
                <input
                  type="number"
                  min="0"
                  value={bookCodPkr}
                  onChange={(e) => setBookCodPkr(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
                />
                <span className="text-[11px] text-light-outline">Enter 0 for prepaid orders (Bank Transfer / Card / Wallet).</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={bookingBusy}
              className="mt-1 py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
            >
              {bookingBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
              <span>Book Consignment &amp; Generate Label</span>
            </button>
          </form>

          <aside className="lg:col-span-5 rounded-md bg-light-surface-container-low border border-light-outline-variant p-5 flex flex-col gap-3">
            <h3 className="font-title text-title-md">Consignment Summary</h3>
            {selectedOrder && selectedCourier && (
              <div className="flex flex-col gap-2 text-body-sm">
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Shipper</span>
                  <span className="font-label">{activeStore.name} ({selectedCourier.pickupCity})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Consignee</span>
                  <span className="font-label text-right">{selectedOrder.customer}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Email</span>
                  <span className="text-right text-[12px]">{selectedOrder.email}</span>
                </div>
                {bookPhone && (
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">Phone</span>
                    <span className="font-mono text-[12px]">{bookPhone}</span>
                  </div>
                )}
                {bookAddress && (
                  <div className="flex justify-between gap-4">
                    <span className="text-light-on-surface-variant">Address</span>
                    <span className="text-right text-[12px]">{bookAddress}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Route</span>
                  <span className="font-label">{selectedCourier.pickupCity} → {bookCity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Carrier &amp; Account</span>
                  <span className="font-label text-right">
                    {selectedCourier.name}
                    {selectedCourier.accountCode ? ` (${selectedCourier.accountCode})` : ''}
                  </span>
                </div>
                <div className="flex justify-between border-t border-light-outline-variant pt-2 tabular-nums">
                  <span className="text-light-on-surface-variant">COD Collection</span>
                  <span className="font-headline text-title-md text-light-primary">
                    ${Math.max(0, Number(bookCodPkr) || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
            <p className="text-[12px] text-light-outline pt-2 border-t border-light-outline-variant">
              Sandbox airway bills are logged locally with an <span className="font-mono">SBX-</span> prefix. Set live carrier tokens in your server environment to enable live courier pickups.
            </p>
          </aside>
        </div>
      )}

      {tab === 'shipments' && (
        <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
          <div className="px-5 py-3.5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md">Booked Consignments &amp; Dispatch Manifest</h2>
              <p className="text-[12px] text-light-outline">Track COD parcels, update delivery states, or print airway bills.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportManifestCsv}
                className="px-3 py-1.5 rounded border border-light-outline-variant text-label-sm font-label hover:border-light-primary inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  printDispatchManifest(shipments, orders, customers, courierConfigs, activeStore);
                  showToast('Opened printable courier dispatch manifest');
                }}
                className="px-3 py-1.5 rounded bg-dark-navy text-white text-label-sm font-label inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Manifest
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body-sm">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-2.5 font-label">Tracking #</th>
                  <th className="px-4 py-2.5 font-label">Order / Customer Details</th>
                  <th className="px-4 py-2.5 font-label">Linked Courier</th>
                  <th className="px-4 py-2.5 font-label">City</th>
                  <th className="px-4 py-2.5 font-label text-right">COD (USD)</th>
                  <th className="px-4 py-2.5 font-label text-right">Fee</th>
                  <th className="px-4 py-2.5 font-label">Status</th>
                  <th className="px-4 py-2.5 font-label text-right">Print / PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant tabular-nums">
                {shipments.map((s) => {
                  const details = getShipmentDetails(s);
                  const cfg = details.courier;
                  const trackUrl = cfg?.trackingTemplate.replace('{tracking}', s.trackingNumber);
                  const phone = s.consigneePhone || details.order?.customerPhone || details.customer?.phone;
                  const email = s.consigneeEmail || details.order?.email || details.customer?.email;
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-mono text-mono-sm text-light-primary">{s.trackingNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-label">{s.orderId} · {s.consigneeName}</p>
                        <p className="text-[11px] text-light-outline">
                          {[phone, email].filter(Boolean).join(' · ') || 'No contact added'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-label">{s.courierName}</p>
                        <p className="text-[11px] text-light-outline font-mono">
                          {cfg?.accountCode || cfg?.pickupCity || 'Linked'}
                        </p>
                      </td>
                      <td className="px-4 py-3">{s.city}</td>
                      <td className="px-4 py-3 text-right font-label">${s.codAmountPkr.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right text-light-outline">${s.shippingFeePkr.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={s.status}
                          onChange={(e) => updateShipmentStatus(s.id, e.target.value as ShipmentBooking['status'])}
                          className="rounded border border-light-outline-variant px-2 py-1 text-[12px] bg-light-surface"
                        >
                          {(['Booked', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Returned'] as const).map(
                            (st) => (
                              <option key={st} value={st}>{st}</option>
                            ),
                          )}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              printShippingLabel(s, activeStore, details);
                              showToast(`Opened airway bill print for ${s.trackingNumber}`);
                            }}
                            title="Print Courier Label & Customer Details"
                            className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              downloadShippingLabelPdf(s, activeStore, details);
                              showToast(`Downloaded label PDF for ${s.trackingNumber}`);
                            }}
                            title="Download Label PDF"
                            className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setLabelShipment(s)}
                            className="px-2 py-1 rounded border border-light-outline-variant text-[11px] font-label hover:border-light-primary"
                          >
                            Preview
                          </button>
                          {trackUrl && (
                            <a
                              href={trackUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-[11px] text-light-primary hover:underline ml-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'zones' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <form
              onSubmit={handleZoneSubmit}
              className="rounded-md bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
            >
              <input
                type="text"
                required
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                placeholder="Zone name (e.g. Europe Express)"
                className="sm:col-span-2 rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
              <input
                type="text"
                value={zoneRegions}
                onChange={(e) => setZoneRegions(e.target.value)}
                placeholder="Cities / Regions"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
              <input
                type="number"
                value={zoneFlatRate}
                onChange={(e) => setZoneFlatRate(e.target.value)}
                placeholder="Flat USD"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
              />
              <input
                type="number"
                value={zoneFreeThreshold}
                onChange={(e) => setZoneFreeThreshold(e.target.value)}
                placeholder="Free over"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm tabular-nums"
              />
              <button
                type="submit"
                className="rounded bg-light-primary text-white font-label text-label-md py-2 inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
              <label className="sm:col-span-6 text-[11px] text-light-outline">
                Default courier for this zone:
                <select
                  value={zoneCourier}
                  onChange={(e) => setZoneCourier(e.target.value)}
                  className="ml-2 rounded border border-light-outline-variant px-2 py-1 text-body-sm bg-light-surface"
                >
                  {countryCouriers.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>
            </form>

            <section className="rounded-md bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant">
              {shippingZones.map((z) => (
                <div key={z.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-label text-label-lg">{z.name}</p>
                    <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                      {z.regions} · Flat {formatMoney(z.flatRate)} · Free over {formatMoney(z.freeThreshold)} · {z.courier}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteShippingZone(z.id)}
                    className="text-light-outline hover:text-light-error"
                    aria-label="Delete zone"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </section>
          </div>

          <form
            onSubmit={handleEstimate}
            className="lg:col-span-5 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
          >
            <h2 className="font-title text-title-md flex items-center gap-2">
              <MapPin className="w-4 h-4 text-light-primary" />
              <span>{activeStore.country} Domestic Rate Estimator</span>
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-[12px]">
                Origin City
                <select value={estOrigin} onChange={(e) => setEstOrigin(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm bg-light-surface">
                  {countryCities.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[12px]">
                Destination City
                <select value={estDest} onChange={(e) => setEstDest(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm bg-light-surface">
                  {countryCities.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[12px]">
                Weight (kg)
                <input type="number" step="0.5" min="0.5" value={estWeight} onChange={(e) => setEstWeight(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
              </label>
              <label className="flex flex-col gap-1 text-[12px]">
                COD Amount (USD)
                <input type="number" min="0" value={estCod} onChange={(e) => setEstCod(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-[12px]">
              Courier ({MARKET_LABELS[storeMarket]})
              <select value={bookCourierId} onChange={(e) => setBookCourierId(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm bg-light-surface">
                {countryCouriers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.slaDays})</option>)}
              </select>
            </label>
            <button
              type="submit"
              disabled={estBusy}
              className="py-2 rounded bg-light-primary text-white font-label text-label-md hover:opacity-95 disabled:opacity-60"
            >
              {estBusy ? 'Calculating...' : 'Estimate Delivery Fee'}
            </button>

            {estResult && (
              <div className="rounded bg-light-surface-container border border-lavender-border p-4 text-body-sm tabular-nums flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>Zone</span>
                  <span className="font-label">{estResult.sameCity ? 'Intra-City' : 'Inter-City'} ({estResult.chargeableKg} kg)</span>
                </div>
                <div className="flex justify-between">
                  <span>Base rate</span>
                  <span>{formatMoney(estResult.breakdown.basePkr, { decimals: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span>Additional weight</span>
                  <span>{formatMoney(estResult.breakdown.extraWeightPkr, { decimals: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span>COD handling</span>
                  <span>{formatMoney(estResult.breakdown.codHandlingPkr, { decimals: 2 })}</span>
                </div>
                <div className="flex justify-between border-t border-lavender-border pt-2 font-headline text-title-md text-light-primary">
                  <span>Estimated Total</span>
                  <span>{formatMoney(estResult.totalPkr, { decimals: 2 })}</span>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Courier Configuration Modal (NO raw secret API key inputs!) */}
      <Modal
        open={Boolean(editingCourier)}
        onClose={() => setEditingCourier(null)}
        title={editingCourier ? `Configure ${editingCourier.name}` : ''}
        subtitle="Manage pickup city, account code, and USD tariff slabs. Secret API keys belong in server environment variables."
      >
        {editingCourier && (
          <form onSubmit={handleSaveConfig} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Merchant Account / Cost Center Code</span>
              <input type="text" value={editAccount} onChange={(e) => setEditAccount(e.target.value)} placeholder="e.g. UPS-NYC-1104 / ARX-DXB-3104" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Default Pickup Hub City</span>
              <select value={editCity} onChange={(e) => setEditCity(e.target.value)} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface">
                {(editingCourier.country ? COUNTRY_HUB_CITIES[editingCourier.country] : countryCities).map((ct) => <option key={ct} value={ct}>{ct}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Base USD</span>
                <input type="number" step="0.01" value={editBaseRate} onChange={(e) => setEditBaseRate(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Per Kg USD</span>
                <input type="number" step="0.01" value={editPerKg} onChange={(e) => setEditPerKg(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">COD Fee</span>
                <input type="number" step="0.01" value={editCodFee} onChange={(e) => setEditCodFee(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
              </label>
            </div>
            <p className="rounded bg-light-surface-container-low border border-light-outline-variant p-2.5 text-[12px] text-light-on-surface-variant">
              To switch from Sandbox to Live carrier booking, configure <span className="font-mono">{editingCourier.envHint}</span> on your backend server.
            </p>
            <button type="submit" className="py-2 rounded bg-light-primary text-white font-label text-label-md">
              Save courier settings
            </button>
          </form>
        )}
      </Modal>

      {/* Add Custom Global Courier Modal */}
      <Modal
        open={addCourierOpen}
        onClose={() => setAddCourierOpen(false)}
        title="Add Custom Courier Service"
        subtitle="Add a domestic or international carrier for USA, UK, UAE, Canada, or Worldwide."
      >
        <form onSubmit={handleAddCourier} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Courier Name *</span>
              <input
                type="text"
                required
                value={newCourierName}
                onChange={(e) => setNewCourierName(e.target.value)}
                placeholder="e.g. DHL eCommerce US / DPD EU"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Country / Market</span>
              <select
                value={newCourierCountry}
                onChange={(e) => setNewCourierCountry(e.target.value as CourierMarket)}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
              >
                {COURIER_MARKETS.filter((m) => m.id !== 'ALL').map((m) => (
                  <option key={m.id} value={m.id}>{m.label} ({m.badge})</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Service Region</span>
              <input
                type="text"
                value={newCourierRegion}
                onChange={(e) => setNewCourierRegion(e.target.value)}
                placeholder="e.g. USA Ground & Express"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Pickup Hub City</span>
              <input
                type="text"
                value={newCourierCity}
                onChange={(e) => setNewCourierCity(e.target.value)}
                list="sellora-global-cities"
                placeholder={`e.g. ${(COUNTRY_HUB_CITIES[newCourierCountry] || countryCities).slice(0, 3).join(' / ')}`}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
              <datalist id="sellora-global-cities">
                {(COUNTRY_HUB_CITIES[newCourierCountry] || countryCities).map((ct) => <option key={ct} value={ct} />)}
              </datalist>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Account / Cost Center Code</span>
              <input
                type="text"
                value={newCourierAccount}
                onChange={(e) => setNewCourierAccount(e.target.value)}
                placeholder="e.g. UPS-NYC-8841"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Estimated SLA</span>
              <input
                type="text"
                value={newCourierSla}
                onChange={(e) => setNewCourierSla(e.target.value)}
                placeholder="e.g. 2–5 business days"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Base (USD)</span>
              <input type="number" step="0.01" min="0" value={newCourierBase} onChange={(e) => setNewCourierBase(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Per Kg (USD)</span>
              <input type="number" step="0.01" min="0" value={newCourierPerKg} onChange={(e) => setNewCourierPerKg(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">COD Fee</span>
              <input type="number" min="0" value={newCourierCodFee} onChange={(e) => setNewCourierCodFee(e.target.value)} className="rounded border border-light-outline-variant px-2.5 py-2 text-body-sm tabular-nums" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Tracking URL Template</span>
            <input
              type="text"
              value={newCourierTrackUrl}
              onChange={(e) => setNewCourierTrackUrl(e.target.value)}
              placeholder="https://carrier.com/track/{tracking}"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Server Env Variable Hint (No secret keys here)</span>
            <input
              type="text"
              value={newCourierEnvHint}
              onChange={(e) => setNewCourierEnvHint(e.target.value)}
              placeholder="e.g. MYCARRIER_API_KEY"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-sm font-mono"
            />
          </label>
          <button type="submit" className="mt-1 py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Courier in Sandbox
          </button>
        </form>
      </Modal>

      {/* Printable Airway Bill Label Modal */}
      <Modal
        open={Boolean(labelShipment)}
        onClose={() => setLabelShipment(null)}
        title="Courier Airway Bill & Customer Details"
      >
        {labelShipment && (() => {
          const details = getShipmentDetails(labelShipment);
          const phone = labelShipment.consigneePhone || details.order?.customerPhone || details.customer?.phone || 'Not provided';
          const email = labelShipment.consigneeEmail || details.order?.email || details.customer?.email || '';
          const address = labelShipment.consigneeAddress || details.order?.customerAddress || details.customer?.address || '';
          return (
            <div className="flex flex-col gap-4">
              <div className="rounded border-2 border-dashed border-dark-navy p-4 bg-white text-dark-navy flex flex-col gap-3">
                <div className="flex items-start justify-between border-b border-dark-navy pb-2">
                  <div>
                    <p className="font-headline text-title-lg">{labelShipment.courierName}</p>
                    <p className="text-[11px] uppercase tracking-wider">
                      Domestic Delivery ({activeStore.country}) · COD Express · {labelShipment.mode}
                      {details.courier?.accountCode ? ` · AC: ${details.courier.accountCode}` : ''}
                    </p>
                  </div>
                  <p className="font-mono text-title-md font-bold">{labelShipment.city.toUpperCase()}</p>
                </div>
                <div className="text-center py-2 border-b border-light-outline-variant">
                  <p className="font-mono text-headline-md tracking-widest font-bold">{labelShipment.trackingNumber}</p>
                  <div className="h-8 mt-2 mx-auto max-w-[220px] bg-[repeating-linear-gradient(90deg,#111827_0px,#111827_2px,#fff_2px,#fff_4px,#111827_4px,#111827_7px,#fff_7px,#fff_9px)]" aria-hidden="true" />
                  <p className="text-[11px] text-light-outline mt-1.5">
                    {details.courier?.pickupCity || activeStore.city || countryCities[0] || 'Karachi'} → {labelShipment.city}
                    {details.courier?.slaDays ? ` · SLA: ${details.courier.slaDays}` : ''}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-light-primary">Consignee / Customer</p>
                    <p className="font-label">{labelShipment.consigneeName}</p>
                    <p className="text-[12px]">Phone: {phone}</p>
                    {email && <p className="text-[12px]">{email}</p>}
                    {address && <p className="text-[12px]">{address}</p>}
                    <p className="text-[12px] font-medium">{labelShipment.city}, {activeStore.country || 'Pakistan'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-light-outline">Shipper / Return</p>
                    <p className="font-label">{activeStore.name}</p>
                    <p className="text-[12px]">{activeStore.domain}</p>
                    {activeStore.phone && <p className="text-[12px]">{activeStore.phone}</p>}
                    {activeStore.ownerEmail && <p className="text-[12px]">{activeStore.ownerEmail}</p>}
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-light-outline">Order / Weight / Fee</p>
                    <p className="font-mono text-[12px]">{labelShipment.orderId} · {labelShipment.weightKg} kg · ${labelShipment.shippingFeePkr.toFixed(2)}</p>
                    {details.order && (
                      <p className="text-[11px] text-light-outline mt-0.5">
                        {details.order.items.map((it) => `${it.qty}× ${it.title}`).join(', ')}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-light-outline">COD Amount</p>
                    <p className="font-headline text-title-md tabular-nums">
                      {labelShipment.codAmountPkr > 0
                        ? `$${labelShipment.codAmountPkr.toFixed(2)}`
                        : 'PREPAID / $0.00'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    printShippingLabel(labelShipment, activeStore, details);
                    showToast(`Opened print view for ${labelShipment.trackingNumber}`);
                  }}
                  className="py-2.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-md inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low"
                >
                  <Printer className="w-4 h-4" /> Print Label
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadShippingLabelPdf(labelShipment, activeStore, details);
                    showToast(`Downloaded PDF label for ${labelShipment.trackingNumber}`);
                  }}
                  className="py-2.5 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-95"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </MerchantShell>
  );
}

export function DomainsPage() {
  const { domains, activeStore, addCustomDomain, removeDomain, showToast } = useSellora();
  const [hostname, setHostname] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async (e: FormEvent) => {
    e.preventDefault();
    if (!hostname.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await selloraApi.verifyDomain(hostname.trim());
      addCustomDomain({
        hostname: res.hostname,
        isPrimary: false,
        isCustom: true,
        status: res.status,
        sslStatus: res.sslStatus,
        records: res.records,
      });
      setHostname('');
      showToast(res.message, 'info');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid domain name');
    } finally {
      setBusy(false);
    }
  };

  return (
    <MerchantShell activeRoute="domains">
      <div>
        <h1 className="font-headline text-headline-lg">Domains</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Every store includes a free <span className="font-mono">.sellora.shop</span> subdomain.
          Connect custom domains with DNS CNAME/TXT verification.
        </p>
      </div>

      <form
        onSubmit={handleConnect}
        className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <input
          type="text"
          required
          value={hostname}
          onChange={(e) => setHostname(e.target.value)}
          placeholder="shop.yourbrand.com"
          className="flex-1 rounded border border-light-outline-variant px-3.5 py-2 font-mono text-mono-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-5 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
          <span>Generate DNS records</span>
        </button>
      </form>
      {error && (
        <div className="rounded bg-red-50 border border-red-200 p-3 text-body-sm text-red-800">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {domains.map((dom) => (
          <article
            key={dom.id}
            className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-title-md text-light-on-surface">{dom.hostname}</p>
                <p className="text-body-sm text-light-outline">
                  {dom.isPrimary ? 'Primary subdomain' : 'Custom domain'} · Store: {activeStore.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                    dom.status === 'active'
                      ? 'bg-light-success-container text-light-on-success-container'
                      : 'bg-light-warning-container text-light-on-warning-container'
                  }`}
                >
                  {dom.status === 'active' ? 'Active' : 'Pending DNS'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-primary-container text-label-sm">
                  SSL: {dom.sslStatus}
                </span>
                {dom.isCustom && (
                  <button
                    type="button"
                    onClick={() => removeDomain(dom.id)}
                    className="text-light-outline hover:text-light-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            {dom.records && dom.records.length > 0 && (
              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm font-mono flex flex-col gap-1.5">
                {dom.records.map((r) => (
                  <div key={`${r.type}-${r.host}`} className="flex flex-wrap gap-3">
                    <span className="text-light-primary font-semibold w-14">{r.type}</span>
                    <span className="text-light-on-surface">{r.host}</span>
                    <span className="text-light-outline">→ {r.value}</span>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </MerchantShell>
  );
}

export function StaffPage() {
  const { staff, inviteStaff, removeStaff } = useSellora();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffMember['role']>('Fulfillment');

  const handleInvite = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    inviteStaff(name.trim(), email.trim(), role);
    setName('');
    setEmail('');
  };

  return (
    <MerchantShell activeRoute="staff">
      <div>
        <h1 className="font-headline text-headline-lg">Staff & Permissions</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Invite team members and manage role-based access (RBAC) across your store workspace.
        </p>
      </div>

      <form
        onSubmit={handleInvite}
        className="rounded-md bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="colleague@brand.com"
          className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as StaffMember['role'])}
          className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
        >
          <option value="Admin">Admin</option>
          <option value="Fulfillment">Fulfillment</option>
          <option value="Marketing">Marketing</option>
        </select>
        <button
          type="submit"
          className="rounded bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-1.5 py-2"
        >
          <UserPlus className="w-4 h-4" /> Invite staff
        </button>
      </form>

      <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th className="px-5 py-3 font-label">Member</th>
              <th className="px-5 py-3 font-label">Role</th>
              <th className="px-5 py-3 font-label">Status</th>
              <th className="px-5 py-3 font-label text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {staff.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3">
                  <p className="font-label text-label-md">{m.name}</p>
                  <p className="text-[11px] text-light-outline">{m.email}</p>
                </td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-1 text-light-primary font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" /> {m.role}
                  </span>
                </td>
                <td className="px-5 py-3">{m.status}</td>
                <td className="px-5 py-3 text-right">
                  {m.role !== 'Owner' && (
                    <button
                      type="button"
                      onClick={() => removeStaff(m.id)}
                      className="text-light-outline hover:text-light-error"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </MerchantShell>
  );
}

export function SubscriptionPage() {
  const {
    plans,
    activeStore,
    invoices,
    changeStorePlan,
    paymentSubmissions,
    platformSettings,
    formatMoney,
    displayCurrency,
    showToast,
  } = useSellora();
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [paymentTarget, setPaymentTarget] = useState<ManualPaymentTarget | null>(null);

  const activePlanObj = plans.find((p) => p.id === activeStore.planId) || plans[0];
  const storeSubmissions = paymentSubmissions.filter((p) => p.storeId === activeStore.id);

  return (
    <MerchantShell activeRoute="subscription">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg">Subscription & Billing</h1>
          <p className="text-body-md text-light-on-surface-variant">
            Current workspace: <strong>{activeStore.name}</strong> —{' '}
            <span className="font-medium text-light-primary">{activePlanObj?.name || 'Basic'}</span>{' '}
            plan ({activeStore.status}) · Free shop registration ($0 fee) · Basic starts at{' '}
            <strong className="tabular-nums">{formatMoney(2)}/mo for 6 months</strong>, then{' '}
            {formatMoney(9.9, { decimals: 1 })}/mo.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={billing === 'annual'}
          onClick={() => setBilling((b) => (b === 'annual' ? 'monthly' : 'annual'))}
          className="inline-flex items-center gap-2.5 text-label-sm font-label cursor-pointer"
        >
          <span
            className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
              billing === 'annual' ? 'bg-emerald-600 justify-end' : 'bg-light-outline-variant justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow" />
          </span>
          <span>Pay yearly (Save 18%)</span>
        </button>
      </div>

      {/* Pakistan Manual Payment Banner for Plans & Paid Themes */}
      <section className="rounded-lg border border-lavender-border bg-light-surface-container/60 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-title text-title-sm text-light-on-surface">
            Pakistan Payment Options: EasyPaisa · JazzCash · Bank Account
          </p>
          <p className="text-body-sm text-light-on-surface-variant">
            Shop registration is completely <strong>FREE ($0)</strong>. Upload your receipt screenshot
            &amp; TID below to pay for any plan or paid theme — Admin approval unlocks it automatically.
            {platformSettings.pkrRate ? ` (1 USD ≈ ${platformSettings.pkrRate} PKR)` : ''}
          </p>
        </div>
        <span className="px-3 py-1.5 rounded bg-emerald-100 text-emerald-800 font-label text-label-sm whitespace-nowrap">
          Free Shop Registration Active
        </span>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const isCurrent = activeStore.planId === plan.id;
          const displayPrice = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
          const hasPendingPlan = storeSubmissions.some(
            (p) => p.targetType === 'plan' && p.targetId === plan.id && p.status === 'Pending',
          );
          const hasPromo = plan.promoPrice !== undefined && plan.promoMonths !== undefined;
          const payAmountUsd = hasPromo ? plan.promoPrice! : displayPrice;
          const needsDecimal = !Number.isInteger(displayPrice);
          return (
            <article
              key={plan.id}
              className={`rounded-lg bg-light-surface border p-5 flex flex-col justify-between gap-4 ${
                isCurrent ? 'border-light-primary ring-2 ring-light-primary/20' : 'border-light-outline-variant'
              }`}
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-md">{plan.name}</h2>
                    {plan.tagline && (
                      <p className="text-[12px] text-emerald-700 font-medium">{plan.tagline}</p>
                    )}
                  </div>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded-full bg-light-primary text-white text-[10px] shrink-0">
                      Current
                    </span>
                  )}
                </div>
                <p className="font-headline text-headline-lg tabular-nums">
                  {formatMoney(displayPrice, needsDecimal ? { decimals: 1 } : undefined)}
                  <span className="text-body-sm font-normal text-light-outline">/mo</span>
                </p>
                {hasPromo ? (
                  <p className="text-[12px] font-medium text-emerald-700 tabular-nums">
                    {formatMoney(plan.promoPrice!)}/mo for first {plan.promoMonths} mos · Then{' '}
                    {formatMoney(displayPrice, needsDecimal ? { decimals: 1 } : undefined)}/mo
                  </p>
                ) : (
                  <p className="text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                    {plan.trialDays}-day free trial · Free registration
                  </p>
                )}
                <ul className="flex flex-col divide-y divide-light-outline-variant/60 text-body-sm text-light-on-surface-variant pt-2">
                  {plan.features.map((f) => (
                    <li key={f} className="py-2 flex items-start gap-2">
                      <Check className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => changeStorePlan(plan.id as PlanId)}
                  className={`w-full py-2 rounded font-label text-label-md inline-flex items-center justify-center gap-1.5 ${
                    isCurrent
                      ? 'bg-light-surface-container text-light-on-primary-container'
                      : 'bg-light-primary text-white hover:opacity-95'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isCurrent ? 'Active plan' : `Start ${plan.trialDays}d Free Trial`}</span>
                </button>
                {!isCurrent &&
                  (hasPendingPlan ? (
                    <span className="w-full py-1.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-center text-[11px] font-medium">
                      Receipt pending approval
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentTarget({
                          targetType: 'plan',
                          targetId: plan.id,
                          targetLabel: hasPromo
                            ? `${plan.name} Plan (${formatMoney(plan.promoPrice!)}/mo for first ${plan.promoMonths} mos)`
                            : `${plan.name} Plan (${billing === 'annual' ? 'Annual' : 'Monthly'})`,
                          amountUsd: payAmountUsd,
                        })
                      }
                      className="w-full py-1.5 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 font-label text-[12px] hover:bg-emerald-100 transition-colors"
                    >
                      Pay via EasyPaisa / JazzCash / Bank
                    </button>
                  ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Manual Payment Submissions History */}
      {storeSubmissions.length > 0 && (
        <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
          <div className="px-5 py-3 border-b border-light-outline-variant font-title text-title-md">
            Your Manual Payment Proofs &amp; Approval Status
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body-sm">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-5 py-2.5 font-label">Ref</th>
                  <th className="px-5 py-2.5 font-label">Method</th>
                  <th className="px-5 py-2.5 font-label">Paid Step / Item</th>
                  <th className="px-5 py-2.5 font-label">TID</th>
                  <th className="px-5 py-2.5 font-label">Status</th>
                  <th className="px-5 py-2.5 font-label text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {storeSubmissions.map((pay) => (
                  <tr key={pay.id}>
                    <td className="px-5 py-2.5 font-mono text-mono-sm text-light-primary">{pay.id}</td>
                    <td className="px-5 py-2.5 capitalize">
                      {pay.method === 'easypaisa'
                        ? 'EasyPaisa'
                        : pay.method === 'jazzcash'
                          ? 'JazzCash'
                          : 'Bank Account'}
                    </td>
                    <td className="px-5 py-2.5">
                      <p>{pay.targetLabel}</p>
                      {pay.adminNote && (
                        <p className="text-[11px] text-light-outline">{pay.adminNote}</p>
                      )}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-[12px]">{pay.transactionId}</td>
                    <td className="px-5 py-2.5">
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
                    </td>
                    <td className="px-5 py-2.5 text-right tabular-nums">
                      PKR {pay.amountPkr.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="rounded-md bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="px-5 py-3 border-b border-light-outline-variant font-title text-title-md">
          Billing history
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-5 py-2.5 font-label">Invoice</th>
                <th className="px-5 py-2.5 font-label">Date</th>
                <th className="px-5 py-2.5 font-label">Plan</th>
                <th className="px-5 py-2.5 font-label">Status</th>
                <th className="px-5 py-2.5 font-label text-right">Amount</th>
                <th className="px-5 py-2.5 font-label text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-light-surface-container-low/50">
                  <td className="px-5 py-2.5 font-mono text-mono-sm text-light-primary">{inv.id}</td>
                  <td className="px-5 py-2.5">{inv.date}</td>
                  <td className="px-5 py-2.5">{inv.planName}</td>
                  <td className="px-5 py-2.5">{inv.status}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">
                    {formatMoney(inv.amount, { decimals: 2 })}
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          printBillingInvoice(inv, activeStore, displayCurrency);
                          showToast(`Opened print view for ${inv.id}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary hover:text-light-primary"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadBillingInvoicePdf(inv, activeStore, displayCurrency);
                          showToast(`Downloaded PDF for ${inv.id}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-primary text-white text-label-sm hover:opacity-95"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ManualPaymentModal target={paymentTarget} onClose={() => setPaymentTarget(null)} />
    </MerchantShell>
  );
}

export function SupportPage() {
  const { tickets, createTicket, platformSettings } = useSellora();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<SupportTicket['priority']>('Medium');
  const cleanWa = platformSettings.supportWhatsApp.replace(/[^0-9]/g, '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    createTicket(subject.trim(), message.trim(), priority);
    setSubject('');
    setMessage('');
  };

  return (
    <MerchantShell activeRoute="support">
      <div>
        <h1 className="font-headline text-headline-lg">Support Center</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Reach us by phone, WhatsApp, email, live AI Support Chat (bottom-right), or open a ticket below.
        </p>
      </div>

      {/* Direct Support Contact Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <a
          href={`tel:${platformSettings.supportPhone.replace(/\s+/g, '')}`}
          className="rounded-md bg-light-surface border border-light-outline-variant p-4 flex items-center gap-3 hover:border-light-primary transition-colors"
        >
          <span className="w-10 h-10 rounded-md bg-light-surface-container text-light-primary flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-light-outline">Support Phone</p>
            <p className="font-label text-label-md text-light-on-surface truncate">
              {platformSettings.supportPhone}
            </p>
          </div>
        </a>
        <a
          href={`mailto:${platformSettings.supportEmail}`}
          className="rounded-md bg-light-surface border border-light-outline-variant p-4 flex items-center gap-3 hover:border-light-primary transition-colors"
        >
          <span className="w-10 h-10 rounded-md bg-light-surface-container text-light-primary flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-light-outline">Support Email</p>
            <p className="font-label text-label-md text-light-on-surface truncate">
              {platformSettings.supportEmail}
            </p>
          </div>
        </a>
        <a
          href={cleanWa ? `https://wa.me/${cleanWa}` : `mailto:${platformSettings.supportEmail}`}
          target={cleanWa ? '_blank' : undefined}
          rel={cleanWa ? 'noreferrer' : undefined}
          className="rounded-md bg-light-surface border border-emerald-200 p-4 flex items-center gap-3 hover:border-emerald-500 transition-colors"
        >
          <span className="w-10 h-10 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-light-outline">WhatsApp Helpline</p>
            <p className="font-label text-label-md text-emerald-800 truncate">
              +{cleanWa || '923000000000'}
            </p>
          </div>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3 self-start"
        >
          <h2 className="font-title text-title-md flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-light-primary" /> Open a ticket
          </h2>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as SupportTicket['priority'])}
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
          >
            <option value="Low">Low priority</option>
            <option value="Medium">Medium priority</option>
            <option value="High">High priority</option>
            <option value="Urgent">Urgent</option>
          </select>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question or issue..."
            className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
          />
          <button
            type="submit"
            className="py-2 rounded bg-light-primary text-white font-label text-label-md"
          >
            Submit ticket
          </button>
        </form>

        <section className="lg:col-span-7 flex flex-col gap-3">
          {tickets.map((t) => (
            <article
              key={t.id}
              className="rounded-md bg-light-surface border border-light-outline-variant p-4 flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-label text-label-lg">
                  <span className="font-mono text-light-primary mr-2">{t.id}</span>
                  {t.subject}
                </p>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                    t.status === 'Resolved'
                      ? 'bg-light-success-container text-light-on-success-container'
                      : 'bg-light-warning-container text-light-on-warning-container'
                  }`}
                >
                  {t.status}
                </span>
              </div>
              <p className="text-body-sm text-light-on-surface-variant">{t.message}</p>
              {t.reply && (
                <div className="rounded bg-light-surface-container p-3 text-body-sm text-light-on-primary-container border border-lavender-border">
                  <strong>Admin reply:</strong> {t.reply}
                </div>
              )}
              <p className="text-[11px] text-light-outline">
                {t.priority} priority · {t.createdAt}
              </p>
            </article>
          ))}
        </section>
      </div>
    </MerchantShell>
  );
}
