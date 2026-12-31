import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  Edit3,
  FileText,
  Loader2,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import { MerchantShell } from '../components/MerchantShell';
import { SafeImage } from '../components/SafeImage';
import { Modal } from '../components/Modal';
import { SocialShareModal } from '../components/SocialShareModal';
import { CurrencySelect } from '../components/CurrencySelect';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import {
  downloadOrderInvoicePdf,
  downloadShippingLabelPdf,
  printOrderInvoice,
  printShippingLabel,
} from '../lib/invoicePdf';
import { DESIGN_IMAGES } from '../data/seedData';
import {
  filterCouriersForStore,
  getHubCitiesForStore,
  storeCountryToMarket,
  MARKET_LABELS,
} from '../lib/courierCountry';
import { statusBadgeClass } from './AnalyticsDashboardPage';
import type { Order, OrderStatus, Product, ShipmentBooking } from '../types';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

const COURIERS = ['UPS', 'FedEx', 'USPS', 'DHL Express', 'Royal Mail', 'Evri', 'DPD UK', 'Aramex', 'Canada Post', 'Purolator'];

export function OrdersPage() {
  const {
    orders,
    customers,
    shipments,
    courierConfigs,
    activeStore,
    updateOrderStatus,
    updateOrderTracking,
    addOrderRefund,
    fulfillAllPending,
    globalSearch,
    displayCurrency,
    formatMoney,
    navigate,
    showToast,
  } = useSellora();

  const storeMarket = storeCountryToMarket(activeStore.country);
  const countryCouriers = useMemo(
    () => filterCouriersForStore(courierConfigs, activeStore.country),
    [courierConfigs, activeStore.country],
  );
  const countryCities = useMemo(
    () => getHubCitiesForStore(activeStore.country, activeStore.city),
    [activeStore.country, activeStore.city],
  );
  const courierNames = useMemo(() => {
    const fromConfig = countryCouriers.map((c) => c.name);
    return fromConfig.length > 0 ? fromConfig : COURIERS;
  }, [countryCouriers]);

  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [courierInput, setCourierInput] = useState(courierNames[0]);
  const [trackingInput, setTrackingInput] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const getOrderLinks = (order: Order) => {
    const customer = customers.find(
      (c) =>
        c.email.toLowerCase() === order.email.toLowerCase() ||
        c.name.toLowerCase() === order.customer.toLowerCase(),
    );
    const shipment = shipments.find((s) => s.orderId === order.id);
    const courier =
      (shipment && courierConfigs.find((c) => c.id === shipment.courierId)) ||
      (order.courier
        ? courierConfigs.find((c) => c.name.toLowerCase() === order.courier!.toLowerCase())
        : undefined);
    return { customer, shipment, courier };
  };

  const buildOrderLabelShipment = (order: Order): ShipmentBooking => {
    const { customer, shipment, courier } = getOrderLinks(order);
    if (shipment) return shipment;
    return {
      id: `LBL-${order.id}`,
      orderId: order.id,
      storeId: activeStore.id,
      courierId: courier?.id || countryCouriers[0]?.id || 'custom',
      courierName: order.courier || courier?.name || courierNames[0],
      trackingNumber: order.trackingNumber || `${storeMarket}-${order.id.replace(/[^A-Za-z0-9]/g, '')}`,
      consigneeName: order.customer,
      consigneeEmail: order.email,
      consigneePhone: order.customerPhone || customer?.phone,
      consigneeAddress: order.customerAddress || customer?.address,
      city: order.customerCity || customer?.location?.split(',')[0]?.trim() || activeStore.city || countryCities[0] || 'Karachi',
      codAmountPkr: order.paymentProvider === 'cod' ? Number(order.total.toFixed(2)) : 0,
      shippingFeePkr: Number(order.shipping.toFixed(2)),
      weightKg: 1,
      bookedAt: order.date,
      mode: courier?.mode || 'sandbox',
      status: order.status === 'Delivered' ? 'Delivered' : 'Booked',
    };
  };

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const fMatch = filter === 'all' || o.status === filter;
      const sMatch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q);
      return fMatch && sMatch;
    });
  }, [orders, filter, globalSearch]);

  const pendingCount = orders.filter(
    (o) => o.status === 'New' || o.status === 'Confirmed' || o.status === 'Processing',
  ).length;

  const openOrder = (order: Order) => {
    setSelectedOrder(order);
    setCourierInput(order.courier || courierNames[0] || COURIERS[0]);
    setTrackingInput(order.trackingNumber || '');
    setRefundAmount(String(order.total.toFixed(2)));
    setRefundReason('');
  };

  const handleExportCsv = () => {
    const header = 'Order ID,Customer,Email,Date,Status,Payment Provider,Payment Status,Tracking,Total\n';
    const rows = filtered
      .map(
        (o) =>
          `${o.id},"${o.customer}","${o.email}","${o.date}",${o.status},${o.paymentProvider},"${o.paymentStatus}","${o.trackingNumber || ''}",${o.total.toFixed(2)}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeStore.id}-orders.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filtered.length} order(s) to CSV`);
  };

  const handlePrintInvoice = (order: Order) => {
    printOrderInvoice(order, activeStore, displayCurrency, getOrderLinks(order));
    showToast(`Opened print view for invoice ${order.id}`);
  };

  const handleDownloadInvoicePdf = (order: Order) => {
    downloadOrderInvoicePdf(order, activeStore, displayCurrency, getOrderLinks(order));
    showToast(`Downloaded PDF invoice for ${order.id}`);
  };

  const handlePrintCourierLabel = (order: Order) => {
    const links = getOrderLinks(order);
    const labelData = buildOrderLabelShipment(order);
    printShippingLabel(labelData, activeStore, {
      order,
      customer: links.customer,
      courier: links.courier,
    });
    showToast(`Opened courier label & customer print for ${order.id}`);
  };

  const handleDownloadCourierLabelPdf = (order: Order) => {
    const links = getOrderLinks(order);
    const labelData = buildOrderLabelShipment(order);
    downloadShippingLabelPdf(labelData, activeStore, {
      order,
      customer: links.customer,
      courier: links.courier,
    });
    showToast(`Downloaded courier label PDF for ${order.id}`);
  };

  return (
    <MerchantShell activeRoute="orders">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Orders</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage 7-stage fulfillment, courier tracking, invoices, and refund records
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface font-label text-label-md hover:bg-light-surface-container-low"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          {pendingCount > 0 && (
            <button
              type="button"
              onClick={fulfillAllPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-white font-label text-label-md hover:opacity-95"
            >
              <Truck className="w-4 h-4" />
              <span>Ship pending ({pendingCount})</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1 rounded-full font-label text-label-sm ${
            filter === 'all'
              ? 'bg-light-primary text-white'
              : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
          }`}
        >
          All ({orders.length})
        </button>
        {ALL_ORDER_STATUSES.map((st) => {
          const count = orders.filter((o) => o.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1 rounded-full font-label text-label-sm ${
                filter === st
                  ? 'bg-light-primary text-white'
                  : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      <section className="rounded-md bg-light-surface border border-light-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Order</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Customer</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Payment</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Tracking</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Total</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filtered.map((order) => {
                const links = getOrderLinks(order);
                const custContact = [
                  order.customerPhone || links.customer?.phone,
                  order.customerCity || links.shipment?.city || links.customer?.location,
                ]
                  .filter(Boolean)
                  .join(' · ');
                const linkedCourierName = links.shipment?.courierName || links.courier?.name || order.courier;
                const linkedTracking = links.shipment?.trackingNumber || order.trackingNumber;
                return (
                <tr key={order.id} className="hover:bg-light-surface-container-low/60">
                  <td className="px-4 py-3 font-mono text-mono-sm text-light-primary">{order.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-body text-body-md text-light-on-surface">{order.customer}</p>
                    <p className="text-[11px] text-light-outline">{order.email}</p>
                    {custContact && (
                      <p className="text-[11px] text-light-on-surface-variant">{custContact}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-body-sm text-light-on-surface-variant">
                    <span className="uppercase font-medium">{order.paymentProvider.replace('_', ' ')}</span>
                    <span className="block text-[11px] text-light-outline">{order.paymentStatus}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-light-on-surface-variant">
                    {linkedCourierName ? (
                      <div>
                        <span className="font-sans font-medium text-light-on-surface">{linkedCourierName}</span>
                        {links.courier?.accountCode && (
                          <span className="block text-[10px] text-light-outline">AC: {links.courier.accountCode}</span>
                        )}
                        <span className="block">{linkedTracking || 'Pending tracking #'}</span>
                      </div>
                    ) : (
                      'Unassigned'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusBadgeClass(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-body text-body-md tabular-nums">
                    {formatMoney(order.total, { decimals: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(order)}
                        title="Print invoice"
                        aria-label={`Print invoice ${order.id}`}
                        className="inline-flex items-center justify-center p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoicePdf(order)}
                        title="Download invoice PDF"
                        aria-label={`Download PDF invoice ${order.id}`}
                        className="inline-flex items-center justify-center p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrder(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:border-light-primary hover:text-light-primary"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order Invoice ${selectedOrder.id}` : ''}
        subtitle={
          selectedOrder
            ? `${selectedOrder.customer} (${selectedOrder.email}) · ${selectedOrder.date}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedOrder && (
          <div className="flex flex-col gap-4 max-h-[75vh] overflow-y-auto pr-1">
            {/* Status Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-2">
                <span className="font-label text-label-md">Order status:</span>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => {
                    const next = e.target.value as OrderStatus;
                    updateOrderStatus(selectedOrder.id, next);
                    setSelectedOrder({ ...selectedOrder, status: next });
                  }}
                  className="rounded border border-light-outline-variant px-2.5 py-1 text-body-sm bg-light-surface"
                >
                  {ALL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintInvoice(selectedOrder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadInvoicePdf(selectedOrder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-primary text-white text-label-sm hover:opacity-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Invoice PDF</span>
                </button>
              </div>
            </div>

            {/* Linked Courier & Customer Details Card */}
            {(() => {
              const links = getOrderLinks(selectedOrder);
              const custPhone =
                selectedOrder.customerPhone || links.shipment?.consigneePhone || links.customer?.phone;
              const custCity =
                selectedOrder.customerCity || links.shipment?.city || links.customer?.location;
              const custAddr =
                selectedOrder.customerAddress || links.shipment?.consigneeAddress || links.customer?.address;
              const activeCourierName =
                links.shipment?.courierName || links.courier?.name || selectedOrder.courier;
              const activeTracking =
                links.shipment?.trackingNumber || selectedOrder.trackingNumber;
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm">
                    <p className="text-[10px] font-label uppercase tracking-wider text-light-outline mb-1">
                      Customer Details
                    </p>
                    <p className="font-label text-label-md text-light-on-surface">{selectedOrder.customer}</p>
                    <p className="text-[12px] text-light-on-surface-variant">{selectedOrder.email}</p>
                    {custPhone && <p className="text-[12px] font-mono text-light-on-surface">{custPhone}</p>}
                    {custAddr && <p className="text-[12px] text-light-on-surface-variant">{custAddr}</p>}
                    {custCity && <p className="text-[12px] text-light-on-surface-variant">{custCity}</p>}
                    {links.customer && (
                      <p className="text-[11px] text-light-primary mt-1">
                        {links.customer.segment} · {links.customer.ordersCount} order(s)
                      </p>
                    )}
                  </div>
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-label uppercase tracking-wider text-light-outline mb-1">
                        Linked Courier Service
                      </p>
                      <p className="font-label text-label-md text-light-on-surface">
                        {activeCourierName || 'Not assigned yet'}
                      </p>
                      {links.courier?.accountCode && (
                        <p className="text-[11px] font-mono text-light-on-surface-variant">
                          Account: {links.courier.accountCode}
                        </p>
                      )}
                      {links.courier?.pickupCity && (
                        <p className="text-[12px] text-light-on-surface-variant">
                          Hub: {links.courier.pickupCity} · SLA: {links.courier.slaDays}
                        </p>
                      )}
                      {activeTracking && (
                        <p className="text-[12px] font-mono text-light-primary mt-0.5">
                          Tracking: {activeTracking}
                        </p>
                      )}
                      {links.shipment && (
                        <p className="text-[11px] text-light-outline">
                          {links.shipment.status} · {links.shipment.weightKg} kg · Fee {formatMoney(links.shipment.shippingFeePkr, { decimals: 2 })}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handlePrintCourierLabel(selectedOrder)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface text-[11px] font-label hover:border-light-primary hover:text-light-primary"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Print Label</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadCourierLabelPdf(selectedOrder)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-primary bg-light-surface text-light-primary text-[11px] font-label hover:bg-light-surface-container"
                      >
                        <Download className="w-3 h-3" />
                        <span>Label PDF</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Line Items */}
            <div className="rounded-md border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left text-body-sm">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-3 py-2 font-label">Item</th>
                    <th className="px-3 py-2 font-label text-right">Qty</th>
                    <th className="px-3 py-2 font-label text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {selectedOrder.items.map((item) => (
                    <tr key={`${item.productId}-${item.variant || 'std'}`}>
                      <td className="px-3 py-2">
                        {item.title}
                        {item.variant && (
                          <span className="text-light-outline ml-1">({item.variant})</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{item.qty}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatMoney(item.price * item.qty, { decimals: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-3 bg-light-surface-container-low/60 border-t border-light-outline-variant flex flex-col gap-1 text-body-sm">
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Subtotal</span>
                  <span className="tabular-nums">{formatMoney(selectedOrder.subtotal, { decimals: 2 })}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-light-success">
                    <span>Discount ({selectedOrder.couponCode || 'Coupon'})</span>
                    <span className="tabular-nums">-{formatMoney(selectedOrder.discount, { decimals: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Shipping</span>
                  <span className="tabular-nums">{formatMoney(selectedOrder.shipping, { decimals: 2 })}</span>
                </div>
                <div className="flex justify-between font-title text-title-md pt-1 border-t border-light-outline-variant">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(selectedOrder.total, { decimals: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Courier Tracking */}
            <div className="rounded-md border border-light-outline-variant p-3 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-label text-label-md">Link courier service &amp; tracking number</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrder(null);
                    navigate('shipping');
                  }}
                  className="text-[11px] text-light-primary hover:underline font-label"
                >
                  Manage couriers &amp; book consignment
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={courierInput}
                  onChange={(e) => setCourierInput(e.target.value)}
                  className="rounded border border-light-outline-variant px-2.5 py-1.5 text-body-sm bg-light-surface"
                >
                  {countryCouriers.length > 0
                    ? countryCouriers.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} ({MARKET_LABELS[c.country || 'GLOBAL']}) {c.enabled ? '· Active' : '· Inactive'}
                        </option>
                      ))
                    : COURIERS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                </select>
                <input
                  type="text"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="Tracking ID e.g. DLV-88412 / 1Z999AA1"
                  className="rounded border border-light-outline-variant px-2.5 py-1.5 font-mono text-mono-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!trackingInput.trim()) return;
                    updateOrderTracking(selectedOrder.id, courierInput, trackingInput.trim());
                    setSelectedOrder({
                      ...selectedOrder,
                      courier: courierInput,
                      trackingNumber: trackingInput.trim(),
                      status: 'Shipped',
                    });
                  }}
                  className="rounded bg-light-primary text-white font-label text-label-sm py-1.5"
                >
                  Save & mark Shipped
                </button>
              </div>
            </div>

            {/* Refund Record */}
            <div className="rounded-md border border-light-outline-variant p-3 flex flex-col gap-2">
              <p className="font-label text-label-md flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-light-outline" />
                <span>Log refund record</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="Amount"
                  className="rounded border border-light-outline-variant px-2.5 py-1.5 text-body-sm tabular-nums"
                />
                <input
                  type="text"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Reason (e.g. Damaged in transit)"
                  className="rounded border border-light-outline-variant px-2.5 py-1.5 text-body-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    const amt = Number(refundAmount) || 0;
                    if (amt <= 0) return;
                    addOrderRefund(selectedOrder.id, amt, refundReason || 'Customer return');
                    setSelectedOrder({
                      ...selectedOrder,
                      status: 'Returned',
                      paymentStatus: 'Refunded',
                      refunds: [
                        {
                          id: `REF-${Date.now().toString().slice(-3)}`,
                          amount: amt,
                          reason: refundReason || 'Customer return',
                          date: 'Dec 28, 2026',
                          status: 'Pending',
                        },
                        ...(selectedOrder.refunds || []),
                      ],
                    });
                    setRefundReason('');
                  }}
                  className="rounded border border-red-300 bg-red-50 text-red-800 font-label text-label-sm py-1.5 hover:bg-red-100"
                >
                  Record refund
                </button>
              </div>
              {selectedOrder.refunds && selectedOrder.refunds.length > 0 && (
                <div className="pt-1 flex flex-col gap-1">
                  {selectedOrder.refunds.map((r) => (
                    <p key={r.id} className="text-[11px] text-light-on-surface-variant">
                      {r.id}: {formatMoney(r.amount, { decimals: 2 })} — {r.reason} ({r.status})
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </MerchantShell>
  );
}

export function ProductsPage() {
  const {
    products,
    activeStore,
    setAddProductModalOpen,
    setEditingProduct,
    deleteProduct,
    importProductsCsv,
    globalSearch,
    navigate,
    openAdStudioForProduct,
    showToast,
  } = useSellora();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q),
    );
  }, [products, globalSearch]);

  const handleExportCsv = () => {
    const header = 'Title,Subtitle,Category,SKU,Price,Stock,Status\n';
    const rows = products
      .map(
        (p) =>
          `"${p.title.replace(/"/g, '""')}","${p.subtitle.replace(/"/g, '""')}",${p.category},${p.sku},${p.price},${p.stock},${p.status}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeStore.id}-products.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${products.length} products to CSV`);
  };

  const handleImportCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      showToast('CSV must contain a header row and at least one product row.', 'info');
      return;
    }
    const imported: Omit<Product, 'id' | 'sold' | 'storeId'>[] = lines.slice(1).map((line, i) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const price = Math.max(1, Number(cols[4]) || 45);
      const stock = Math.max(0, Number(cols[5]) || 10);
      return {
        title: cols[0] || `Imported Item ${i + 1}`,
        subtitle: cols[1] || 'CSV imported SKU',
        category: cols[2] || 'Objects',
        sku: cols[3] || `CSV-${Date.now().toString().slice(-4)}-${i}`,
        price,
        stock,
        status: stock <= 12 ? 'Low stock' : 'Published',
        image: DESIGN_IMAGES.ceramicVase,
        description: cols[1] || 'Imported product from CSV file.',
      };
    });
    importProductsCsv(imported);
    e.target.value = '';
  };

  return (
    <MerchantShell activeRoute="products">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Products</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {products.length} catalog items synced with your live storefront
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleImportCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-label text-label-md hover:bg-light-surface-container-low"
          >
            <Upload className="w-4 h-4" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-label text-label-md hover:bg-light-surface-container-low"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('storefront')}
            className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-label text-label-md hover:bg-light-surface-container-low"
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setAddProductModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-white font-label text-label-md hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add product</span>
          </button>
        </div>
      </div>

      <section className="rounded-md bg-light-surface border border-light-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Product</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">SKU</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Variants</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Stock</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Price</th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filtered.map((prod) => (
                <tr key={prod.id} className="hover:bg-light-surface-container-low/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={prod.image}
                        alt={prod.title}
                        className="w-10 h-10 rounded object-cover border border-light-outline-variant shrink-0"
                        fallbackLabel={prod.title}
                      />
                      <div>
                        <p className="font-label text-label-lg text-light-on-surface">{prod.title}</p>
                        <p className="text-[11px] text-light-on-surface-variant">{prod.category}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-light-on-surface-variant">{prod.sku}</td>
                  <td className="px-4 py-3 text-body-sm text-light-on-surface-variant">
                    {prod.variants && prod.variants.length > 0 ? `${prod.variants.length} variant(s)` : 'Single SKU'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        prod.status === 'Published'
                          ? 'bg-light-success-container text-light-on-success-container'
                          : prod.status === 'Draft'
                            ? 'bg-light-surface-container-high text-light-on-surface-variant'
                            : 'bg-light-warning-container text-light-on-warning-container'
                      }`}
                    >
                      {prod.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-body-md">{prod.stock}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-body-md">
                    {prod.salePrice ? (
                      <span>
                        <span className="text-light-primary font-semibold">${prod.salePrice.toFixed(2)}</span>{' '}
                        <span className="line-through text-light-outline text-[11px]">${prod.price.toFixed(2)}</span>
                      </span>
                    ) : (
                      `$${prod.price.toFixed(2)}`
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShareProduct(prod)}
                        aria-label={`Share ${prod.title} on social media`}
                        title="Share on TikTok, Instagram & Facebook"
                        className="p-1.5 rounded border border-light-outline-variant hover:border-light-primary hover:text-light-primary"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openAdStudioForProduct(prod.id)}
                        aria-label={`Create AI ad for ${prod.title}`}
                        title="Create AI Ad (Google Flow) for Meta & TikTok"
                        className="p-1.5 rounded border border-lavender-border bg-light-surface-container text-light-primary hover:bg-light-primary hover:text-white transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProduct(prod)}
                        aria-label={`Edit ${prod.title}`}
                        className="p-1.5 rounded border border-light-outline-variant hover:border-light-primary hover:text-light-primary"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(prod.id)}
                        aria-label={`Delete ${prod.title}`}
                        className="p-1.5 rounded border border-light-outline-variant hover:border-red-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <SocialShareModal
        product={shareProduct}
        onClose={() => setShareProduct(null)}
        onCreateAd={(p) => openAdStudioForProduct(p.id)}
      />
    </MerchantShell>
  );
}

export function InventoryPage() {
  const { products, updateProductStock, showToast } = useSellora();

  return (
    <MerchantShell activeRoute="inventory">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Inventory</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Adjust warehouse counts and resolve low-stock warnings
        </p>
      </div>

      <section className="rounded-md bg-light-surface border border-light-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Product</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">SKU</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Health</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant text-right">Available</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant text-right">Quick adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {products.map((prod) => (
                <tr key={prod.id} className="hover:bg-light-surface-container-low/60">
                  <td className="px-5 py-3.5 font-label text-label-lg">{prod.title}</td>
                  <td className="px-5 py-3.5 font-mono text-mono-sm text-light-on-surface-variant">{prod.sku}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        prod.stock <= 12
                          ? 'bg-light-warning-container text-light-on-warning-container'
                          : 'bg-light-success-container text-light-on-success-container'
                      }`}
                    >
                      {prod.stock <= 12 ? 'Low stock' : 'Healthy'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-label text-label-lg tabular-nums">{prod.stock}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateProductStock(prod.id, -5)}
                        className="p-1.5 rounded border border-light-outline-variant hover:bg-light-surface-container-low"
                        aria-label={`Remove 5 units of ${prod.title}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateProductStock(prod.id, 10);
                          showToast(`Restocked +10 units of ${prod.title}`);
                        }}
                        className="px-2.5 py-1 rounded border border-light-outline-variant hover:border-light-primary font-label text-label-md inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> 10
                      </button>
                    </div>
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

export function CustomersPage() {
  const { customers, globalSearch } = useSellora();

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q),
    );
  }, [customers, globalSearch]);

  return (
    <MerchantShell activeRoute="customers">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Customers</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Lifetime value and repeat-purchase segments across your storefronts
        </p>
      </div>

      <section className="rounded-md bg-light-surface border border-light-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Customer</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Location</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant">Segment</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant text-right">Orders</th>
                <th className="px-5 py-3 font-label text-label-md text-light-on-surface-variant text-right">Total spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filtered.map((cust) => (
                <tr key={cust.id} className="hover:bg-light-surface-container-low/60">
                  <td className="px-5 py-3.5">
                    <p className="font-label text-label-lg">{cust.name}</p>
                    <p className="text-body-sm text-light-outline">{cust.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-body-md text-light-on-surface-variant">{cust.location}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        cust.segment === 'VIP'
                          ? 'bg-light-primary-container text-light-on-primary-container'
                          : 'bg-light-surface-container-high text-light-on-surface'
                      }`}
                    >
                      {cust.segment}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums">{cust.ordersCount}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums">${cust.totalSpent.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </MerchantShell>
  );
}

export function SettingsPage() {
  const { activeStore, showToast } = useSellora();
  const [supportEmail, setSupportEmail] = useState(`support@${activeStore.domain}`);
  const [currency, setCurrency] = useState(activeStore.currency || 'USD');
  const [taxAuto, setTaxAuto] = useState(true);

  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [assistantBusy, setAssistantBusy] = useState(false);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    showToast('Store settings saved');
  };

  const handleAskAssistant = async (e: FormEvent) => {
    e.preventDefault();
    if (!assistantPrompt.trim()) return;
    setAssistantBusy(true);
    setAssistantError(null);
    setAssistantReply(null);
    try {
      const res = await selloraApi.askStoreAssistant({
        prompt: assistantPrompt.trim(),
        storeContext: `${activeStore.name} (${activeStore.category}, ${activeStore.country}, ${activeStore.currency})`,
      });
      setAssistantReply(res.reply);
    } catch (err) {
      setAssistantError(
        err instanceof Error
          ? err.message
          : 'AI assistant unavailable. Configure GEMINI_API_KEY in Settings > Secrets.',
      );
    } finally {
      setAssistantBusy(false);
    }
  };

  return (
    <MerchantShell activeRoute="settings">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Settings</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Configure domain, multi-currency checkout, and fulfillment defaults for {activeStore.name}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-md bg-light-surface border border-light-outline-variant p-6 shadow-sm flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Store name</span>
              <input
                type="text"
                defaultValue={activeStore.name}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Primary domain</span>
              <input
                type="text"
                defaultValue={activeStore.domain}
                className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm focus:border-light-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Support email</span>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Store currency (all countries)</span>
              <CurrencySelect
                value={currency}
                onChange={setCurrency}
                fullWidth
                align="left"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 pt-3 border-t border-light-outline-variant cursor-pointer">
            <div>
              <p className="font-label text-label-lg">Automatic tax calculation</p>
              <p className="text-body-sm text-light-on-surface-variant">
                Compute VAT, sales tax, and regional tax rules automatically at checkout.
              </p>
            </div>
            <input
              type="checkbox"
              checked={taxAuto}
              onChange={(e) => setTaxAuto(e.target.checked)}
              className="w-4 h-4 accent-[#6D28D9]"
            />
          </label>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded bg-light-primary text-white font-label text-label-lg hover:opacity-95"
            >
              Save changes
            </button>
          </div>
        </form>

        {/* Gemini Store Setup Assistant */}
        <section className="lg:col-span-5 rounded-md bg-light-surface border border-lavender-border p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded bg-light-surface-container text-light-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-title text-title-md">Store Setup Assistant</h2>
              <p className="text-[11px] text-light-on-surface-variant">
                Ask for return policies, COD rules, or launch checklists.
              </p>
            </div>
          </div>
          <form onSubmit={handleAskAssistant} className="flex flex-col gap-2.5">
            <textarea
              rows={3}
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              placeholder="e.g. Give me a 5-step launch checklist for a global DTC store selling to the US, UK, EU, UAE, and Canada."
              className="rounded border border-light-outline-variant px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={assistantBusy}
              className="self-start px-4 py-2 rounded bg-light-primary text-white font-label text-label-md inline-flex items-center gap-2 disabled:opacity-60"
            >
              {assistantBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Ask assistant</span>
            </button>
          </form>
          {assistantError && (
            <div className="rounded bg-red-50 border border-red-200 p-3 text-body-sm text-red-800">
              {assistantError}
            </div>
          )}
          {assistantReply && (
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm whitespace-pre-wrap leading-relaxed">
              {assistantReply}
            </div>
          )}
        </section>
      </div>
    </MerchantShell>
  );
}
