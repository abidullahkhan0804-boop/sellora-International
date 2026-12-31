import { jsPDF } from 'jspdf';
import { formatCurrencyAmount, formatCurrencyRate, getCurrencyInfo } from './currencies';
import { getHubCitiesForStore } from './courierCountry';
import type {
  CourierIntegrationConfig,
  Customer,
  InvoiceRecord,
  Order,
  ShipmentBooking,
  StoreProfile,
} from '../types';

export type InvoiceCurrency = string;

export interface LinkedOrderDetails {
  customer?: Customer;
  shipment?: ShipmentBooking;
  courier?: CourierIntegrationConfig;
}

export interface LinkedLabelDetails {
  order?: Order;
  customer?: Customer;
  courier?: CourierIntegrationConfig;
}

function fmtInvoiceMoney(amountUsd: number, currency: InvoiceCurrency, forPdf = false): string {
  const info = getCurrencyInfo(currency);
  return formatCurrencyAmount(amountUsd, info.code, {
    decimals: info.decimals,
    asciiSymbol: forPdf,
  });
}

function fmtAlternateMoney(amountUsd: number, currency: InvoiceCurrency, forPdf = false): string {
  const info = getCurrencyInfo(currency);
  if (info.code === 'USD') {
    return `${formatCurrencyAmount(amountUsd, 'EUR', { decimals: 2, asciiSymbol: forPdf })} EUR`;
  }
  return `$${amountUsd.toFixed(2)} USD`;
}

function conversionNote(currency: InvoiceCurrency): string {
  const info = getCurrencyInfo(currency);
  return info.code === 'USD' ? formatCurrencyRate('EUR') : formatCurrencyRate(info.code);
}

function safeFilePart(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'document';
}

function escapeHtml(value: string | number | undefined | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function paymentLabel(provider: string): string {
  switch (provider) {
    case 'cod':
      return 'Cash on Delivery (COD)';
    case 'easypaisa':
      return 'EasyPaisa';
    case 'jazzcash':
      return 'JazzCash';
    case 'bank_transfer':
      return 'Bank Account Transfer';
    case 'paypal':
      return 'PayPal Checkout';
    case 'stripe':
      return 'Card / Stripe';
    default:
      return provider.replace(/_/g, ' ').toUpperCase();
  }
}

function statusPillColors(status: string): { bg: string; fg: string } {
  const s = status.toLowerCase();
  if (s === 'paid' || s === 'delivered') {
    return { bg: '#DCFCE7', fg: '#166534' };
  }
  if (s === 'cancelled' || s === 'returned' || s === 'refunded') {
    return { bg: '#FEE2E2', fg: '#991B1B' };
  }
  if (s === 'shipped' || s === 'confirmed' || s === 'picked up' || s === 'in transit') {
    return { bg: '#DBEAFE', fg: '#1E40AF' };
  }
  return { bg: '#F3E8FF', fg: '#6D28D9' };
}

/**
 * Deterministic visual barcode pattern from a tracking number for PDF/print labels.
 */
function buildBarcodeBars(code: string): number[] {
  const bars: number[] = [2, 1, 2, 1];
  const src = code || 'SELLORA';
  for (let i = 0; i < src.length; i += 1) {
    const ch = src.charCodeAt(i);
    bars.push((ch % 3) + 1, ((ch >> 2) % 2) + 1, ((ch >> 4) % 3) + 1, 1);
  }
  bars.push(2, 1, 3);
  return bars;
}

/**
 * Print HTML inside a hidden iframe so we never call window.open()
 * and never print the surrounding Sellora navigation shell.
 */
function printHtmlDocument(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  iframe.setAttribute('aria-hidden', 'true');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  iframe.onload = () => {
    try {
      const win = iframe.contentWindow;
      if (!win) {
        cleanup();
        return;
      }
      win.onafterprint = cleanup;
      win.focus();
      win.print();
      setTimeout(cleanup, 30000);
    } catch {
      cleanup();
    }
  };

  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}

const PRINT_BASE_CSS = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #111827;
    background: #ffffff;
    font-size: 13px;
    line-height: 1.45;
  }
  .sheet {
    max-width: 780px;
    margin: 0 auto;
    border: 1px solid #E5E7EB;
    border-radius: 8px;
    overflow: hidden;
  }
  .accent-bar { height: 7px; background: linear-gradient(90deg, #6D28D9, #8B5CF6); }
  .content { padding: 28px 32px; }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 24px;
    padding-bottom: 20px;
    border-bottom: 1px solid #E5E7EB;
  }
  .brand { font-size: 22px; font-weight: 800; color: #111827; margin: 0 0 4px; letter-spacing: -0.02em; }
  .muted { color: #6B7280; font-size: 12px; margin: 2px 0; }
  .inv-title { font-size: 20px; font-weight: 800; color: #6D28D9; margin: 0 0 4px; letter-spacing: 0.04em; text-align: right; }
  .mono { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  .badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    margin-top: 6px;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    padding: 16px 0;
  }
  .meta-box {
    border: 1px solid #E5E7EB;
    border-radius: 6px;
    padding: 12px 14px;
    background: #F8FAFC;
  }
  .section-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #6B7280;
    margin: 0 0 6px;
  }
  .strong { font-weight: 600; color: #111827; margin: 0 0 2px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  thead th {
    background: #111827;
    color: #ffffff;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 10px 12px;
    text-align: left;
  }
  thead th.num, tbody td.num { text-align: right; font-variant-numeric: tabular-nums; }
  tbody td { padding: 10px 12px; border-bottom: 1px solid #E5E7EB; font-size: 12.5px; }
  tbody tr:nth-child(even) { background: #F8FAFC; }
  .totals-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
  .totals { width: 290px; }
  .tot-row { display: flex; justify-content: space-between; padding: 5px 0; font-size: 12.5px; color: #374151; font-variant-numeric: tabular-nums; }
  .tot-row.discount { color: #15803D; }
  .tot-row.grand {
    margin-top: 8px;
    padding: 10px 12px;
    background: #F5F3FF;
    border: 1px solid #DDD6FE;
    border-radius: 6px;
    font-size: 15px;
    font-weight: 800;
    color: #6D28D9;
  }
  .alt-note { text-align: right; font-size: 11px; color: #6B7280; margin-top: 6px; }
  .refunds {
    margin-top: 18px;
    padding: 12px 14px;
    border-radius: 6px;
    background: #FEF2F2;
    border: 1px solid #FECACA;
    font-size: 12px;
    color: #991B1B;
  }
  .footer {
    margin-top: 26px;
    padding-top: 14px;
    border-top: 1px solid #E5E7EB;
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: #6B7280;
  }
  @media print {
    .sheet { border: none; border-radius: 0; }
    .content { padding: 12px 0; }
  }
`;

export function downloadOrderInvoicePdf(
  order: Order,
  store: StoreProfile,
  currency: InvoiceCurrency,
  linked?: LinkedOrderDetails,
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 16;
  const contentW = pageW - margin * 2;
  const rightX = pageW - margin;

  const cust = linked?.customer;
  const ship = linked?.shipment;
  const cour = linked?.courier;

  const custPhone = order.customerPhone || ship?.consigneePhone || cust?.phone || '';
  const custCity = order.customerCity || ship?.city || cust?.location || '';
  const custAddr = order.customerAddress || ship?.consigneeAddress || cust?.address || '';
  const courierName = ship?.courierName || cour?.name || order.courier || '';
  const trackingNo = ship?.trackingNumber || order.trackingNumber || '';

  // Top brand accent strip
  doc.setFillColor(109, 40, 217);
  doc.rect(0, 0, pageW, 5.5, 'F');

  let y = 18;

  // Store info (left)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text(store.name, margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(store.domain || `${store.subdomain}.sellora.shop`, margin, y + 6);
  const locLine = [store.city, store.country].filter(Boolean).join(', ');
  let storeY = y + 11;
  if (locLine) {
    doc.text(locLine, margin, storeY);
    storeY += 5;
  }
  if (store.ownerEmail) {
    doc.text(store.ownerEmail, margin, storeY);
    storeY += 5;
  }
  if (store.phone) {
    doc.text(store.phone, margin, storeY);
  }

  // Invoice header (right)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(109, 40, 217);
  doc.text('ORDER INVOICE', rightX, y, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text(order.id, rightX, y + 6.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Date: ${order.date}`, rightX, y + 12, { align: 'right' });
  doc.text(`Status: ${order.status}`, rightX, y + 17, { align: 'right' });
  doc.text(`Currency: ${currency}`, rightX, y + 22, { align: 'right' });

  y = 46;
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.4);
  doc.line(margin, y, rightX, y);
  y += 7;

  // Two boxed cards: Customer Details & Linked Courier Service
  const boxGap = 6;
  const boxW = (contentW - boxGap) / 2;
  const col2X = margin + boxW + boxGap;

  const leftLines: string[] = [order.email];
  if (custPhone) leftLines.push(`Phone: ${custPhone}`);
  if (custAddr) {
    const addrWrapped = doc.splitTextToSize(`Address: ${custAddr}`, boxW - 8);
    leftLines.push(...addrWrapped);
  }
  if (custCity) leftLines.push(`Location: ${custCity}`);
  if (cust?.segment) leftLines.push(`Customer Tier: ${cust.segment} (${cust.ordersCount} orders)`);
  leftLines.push(`Channel: ${order.channel}`);

  const rightLines: string[] = [
    `Method: ${paymentLabel(order.paymentProvider)}`,
    `Payment Status: ${order.paymentStatus}`,
  ];
  if (order.paymentReference) rightLines.push(`Ref: ${order.paymentReference}`);
  if (courierName) rightLines.push(`Courier: ${courierName}`);
  if (cour?.accountCode) rightLines.push(`Account ID: ${cour.accountCode}`);
  if (cour?.pickupCity) rightLines.push(`Pickup Hub: ${cour.pickupCity}${cour.slaDays ? ` · ${cour.slaDays}` : ''}`);
  if (trackingNo) rightLines.push(`Tracking #: ${trackingNo}`);
  if (ship) {
    rightLines.push(`Dispatch: ${ship.status} · ${ship.weightKg} kg (${ship.mode.toUpperCase()})`);
    rightLines.push(`Courier Fee: $${ship.shippingFeePkr.toFixed(2)} · COD: $${ship.codAmountPkr.toFixed(2)}`);
  }

  const cardH = Math.max(leftLines.length, rightLines.length) * 4.6 + 16;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(margin, y, boxW, cardH, 1.5, 1.5, 'FD');
  doc.roundedRect(col2X, y, boxW, cardH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text('CUSTOMER DETAILS (BILL & SHIP TO)', margin + 4, y + 5.5);
  doc.text('LINKED COURIER & PAYMENT', col2X + 4, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text(order.customer, margin + 4, y + 11);
  doc.text(courierName || paymentLabel(order.paymentProvider), col2X + 4, y + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.setTextColor(55, 65, 81);
  leftLines.forEach((line, idx) => {
    doc.text(line, margin + 4, y + 16 + idx * 4.5);
  });
  rightLines.forEach((line, idx) => {
    doc.text(line, col2X + 4, y + 16 + idx * 4.5);
  });

  y += cardH + 7;

  // Table Header
  const drawTableHeader = (topY: number) => {
    doc.setFillColor(17, 24, 39);
    doc.rect(margin, topY, contentW, 8.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('ITEM', margin + 3, topY + 5.7);
    doc.text('QTY', margin + contentW - 62, topY + 5.7, { align: 'right' });
    doc.text('UNIT PRICE', margin + contentW - 32, topY + 5.7, { align: 'right' });
    doc.text('AMOUNT', rightX - 3, topY + 5.7, { align: 'right' });
  };

  drawTableHeader(y);
  y += 8.5;

  // Items
  order.items.forEach((item, idx) => {
    const label = item.variant ? `${item.title} (${item.variant})` : item.title;
    const wrapped = doc.splitTextToSize(label, contentW - 76);
    const rowH = Math.max(8.5, wrapped.length * 4.5 + 4);

    if (y + rowH > 250) {
      doc.addPage();
      y = 18;
      drawTableHeader(y);
      y += 8.5;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentW, rowH, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(17, 24, 39);
    doc.text(wrapped, margin + 3, y + 5.5);
    doc.text(String(item.qty), margin + contentW - 62, y + 5.5, { align: 'right' });
    doc.text(fmtInvoiceMoney(item.price, currency, true), margin + contentW - 32, y + 5.5, {
      align: 'right',
    });
    doc.text(fmtInvoiceMoney(item.price * item.qty, currency, true), rightX - 3, y + 5.5, {
      align: 'right',
    });

    y += rowH;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.25);
    doc.line(margin, y, rightX, y);
  });

  // Totals Box
  y += 8;
  if (y > 235) {
    doc.addPage();
    y = 20;
  }

  const labelX = rightX - 72;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text('Subtotal', labelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(fmtInvoiceMoney(order.subtotal, currency, true), rightX - 3, y, { align: 'right' });
  y += 6;

  if (order.discount > 0) {
    doc.setTextColor(21, 128, 61);
    doc.text(`Discount (${order.couponCode || 'Coupon'})`, labelX, y);
    doc.text(`-${fmtInvoiceMoney(order.discount, currency, true)}`, rightX - 3, y, { align: 'right' });
    y += 6;
  }

  doc.setTextColor(75, 85, 99);
  doc.text('Shipping', labelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(fmtInvoiceMoney(order.shipping, currency, true), rightX - 3, y, { align: 'right' });
  y += 4;

  // Grand total box
  doc.setFillColor(245, 243, 255);
  doc.setDrawColor(221, 214, 254);
  doc.roundedRect(labelX - 3, y, 78, 11, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(109, 40, 217);
  doc.text('TOTAL', labelX, y + 7.2);
  doc.text(fmtInvoiceMoney(order.total, currency, true), rightX - 3, y + 7.2, { align: 'right' });

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Approx. equivalent: ${fmtAlternateMoney(order.total, currency, true)} (${conversionNote(currency)})`,
    rightX - 3,
    y,
    { align: 'right' },
  );

  // Refund records if any
  if (order.refunds && order.refunds.length > 0) {
    y += 10;
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(254, 202, 202);
    const boxH = 9 + order.refunds.length * 5.2;
    doc.roundedRect(margin, y, contentW, boxH, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(153, 27, 27);
    doc.text('REFUND RECORDS', margin + 4, y + 5.5);
    doc.setFont('helvetica', 'normal');
    order.refunds.forEach((r, idx) => {
      doc.text(
        `${r.id} · ${fmtInvoiceMoney(r.amount, currency, true)} · ${r.reason} (${r.status}, ${r.date})`,
        margin + 4,
        y + 10.5 + idx * 5,
      );
    });
  }

  // Footer
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, 276, rightX, 276);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Thank you for shopping with ${store.name} · Powered by Sellora`, margin, 282);
  doc.text(`Generated ${new Date().toLocaleDateString('en-US')}`, rightX, 282, { align: 'right' });

  doc.save(`invoice-${safeFilePart(order.id)}.pdf`);
}

export function printOrderInvoice(
  order: Order,
  store: StoreProfile,
  currency: InvoiceCurrency,
  linked?: LinkedOrderDetails,
): void {
  const pill = statusPillColors(order.status);
  const locLine = [store.city, store.country].filter(Boolean).join(', ');
  const cust = linked?.customer;
  const ship = linked?.shipment;
  const cour = linked?.courier;

  const custPhone = order.customerPhone || ship?.consigneePhone || cust?.phone || '';
  const custCity = order.customerCity || ship?.city || cust?.location || '';
  const custAddr = order.customerAddress || ship?.consigneeAddress || cust?.address || '';
  const courierName = ship?.courierName || cour?.name || order.courier || '';
  const trackingNo = ship?.trackingNumber || order.trackingNumber || '';

  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td>
          <strong>${escapeHtml(item.title)}</strong>
          ${item.variant ? `<span class="muted"> (${escapeHtml(item.variant)})</span>` : ''}
        </td>
        <td class="num">${escapeHtml(item.qty)}</td>
        <td class="num">${escapeHtml(fmtInvoiceMoney(item.price, currency))}</td>
        <td class="num">${escapeHtml(fmtInvoiceMoney(item.price * item.qty, currency))}</td>
      </tr>`,
    )
    .join('');

  const refundSection =
    order.refunds && order.refunds.length > 0
      ? `<div class="refunds">
          <div style="font-weight:700;margin-bottom:4px;font-size:11px;letter-spacing:0.06em;">REFUND RECORDS</div>
          ${order.refunds
            .map(
              (r) =>
                `<div>${escapeHtml(r.id)} · ${escapeHtml(fmtInvoiceMoney(r.amount, currency))} — ${escapeHtml(r.reason)} (${escapeHtml(r.status)}, ${escapeHtml(r.date)})</div>`,
            )
            .join('')}
        </div>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escapeHtml(order.id)} - ${escapeHtml(store.name)}</title>
  <style>${PRINT_BASE_CSS}</style>
</head>
<body>
  <div class="sheet">
    <div class="accent-bar"></div>
    <div class="content">
      <div class="header">
        <div>
          <h1 class="brand">${escapeHtml(store.name)}</h1>
          <p class="muted">${escapeHtml(store.domain || `${store.subdomain}.sellora.shop`)}</p>
          ${locLine ? `<p class="muted">${escapeHtml(locLine)}</p>` : ''}
          ${store.ownerEmail ? `<p class="muted">${escapeHtml(store.ownerEmail)}</p>` : ''}
          ${store.phone ? `<p class="muted">${escapeHtml(store.phone)}</p>` : ''}
        </div>
        <div style="text-align:right;">
          <h2 class="inv-title">ORDER INVOICE</h2>
          <p class="mono" style="margin:0;font-weight:700;">${escapeHtml(order.id)}</p>
          <p class="muted">Date: ${escapeHtml(order.date)}</p>
          <p class="muted">Currency: ${escapeHtml(currency)}</p>
          <span class="badge" style="background:${pill.bg};color:${pill.fg};">${escapeHtml(order.status)}</span>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-box">
          <p class="section-label">Customer Details (Bill &amp; Ship To)</p>
          <p class="strong">${escapeHtml(order.customer)}</p>
          <p class="muted">${escapeHtml(order.email)}</p>
          ${custPhone ? `<p class="muted">Phone: ${escapeHtml(custPhone)}</p>` : ''}
          ${custAddr ? `<p class="muted">Address: ${escapeHtml(custAddr)}</p>` : ''}
          ${custCity ? `<p class="muted">Location: ${escapeHtml(custCity)}</p>` : ''}
          ${cust?.segment ? `<p class="muted">Tier: ${escapeHtml(cust.segment)} · ${escapeHtml(cust.ordersCount)} order(s)</p>` : ''}
          <p class="muted">Channel: ${escapeHtml(order.channel)}</p>
        </div>
        <div class="meta-box">
          <p class="section-label">Linked Courier &amp; Payment</p>
          <p class="strong">${escapeHtml(courierName || paymentLabel(order.paymentProvider))}</p>
          <p class="muted">Payment: ${escapeHtml(paymentLabel(order.paymentProvider))} (${escapeHtml(order.paymentStatus)})</p>
          ${order.paymentReference ? `<p class="muted mono">Ref: ${escapeHtml(order.paymentReference)}</p>` : ''}
          ${cour?.accountCode ? `<p class="muted mono">Account ID: ${escapeHtml(cour.accountCode)}</p>` : ''}
          ${
            cour?.pickupCity
              ? `<p class="muted">Pickup Hub: ${escapeHtml(cour.pickupCity)}${cour.slaDays ? ` · SLA: ${escapeHtml(cour.slaDays)}` : ''}</p>`
              : ''
          }
          ${trackingNo ? `<p class="muted mono"><strong>Tracking: ${escapeHtml(trackingNo)}</strong></p>` : ''}
          ${
            ship
              ? `<p class="muted">Dispatch: ${escapeHtml(ship.status)} · ${escapeHtml(ship.weightKg)} kg · Fee $${escapeHtml(ship.shippingFeePkr.toFixed(2))} · COD $${escapeHtml(ship.codAmountPkr.toFixed(2))}</p>`
              : ''
          }
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th class="num" style="width:70px;">Qty</th>
            <th class="num" style="width:125px;">Unit Price</th>
            <th class="num" style="width:130px;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <div class="totals-wrap">
        <div class="totals">
          <div class="tot-row"><span>Subtotal</span><span>${escapeHtml(fmtInvoiceMoney(order.subtotal, currency))}</span></div>
          ${
            order.discount > 0
              ? `<div class="tot-row discount"><span>Discount (${escapeHtml(order.couponCode || 'Coupon')})</span><span>-${escapeHtml(fmtInvoiceMoney(order.discount, currency))}</span></div>`
              : ''
          }
          <div class="tot-row"><span>Shipping</span><span>${escapeHtml(fmtInvoiceMoney(order.shipping, currency))}</span></div>
          <div class="tot-row grand"><span>Total</span><span>${escapeHtml(fmtInvoiceMoney(order.total, currency))}</span></div>
          <div class="alt-note">Approx. equivalent: ${escapeHtml(fmtAlternateMoney(order.total, currency))} (${escapeHtml(conversionNote(currency))})</div>
        </div>
      </div>

      ${refundSection}

      <div class="footer">
        <span>Thank you for shopping with ${escapeHtml(store.name)} · Powered by Sellora</span>
        <span>Printed ${escapeHtml(new Date().toLocaleDateString('en-US'))}</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  printHtmlDocument(html);
}

/**
 * Generates a thermal/A6-ready Courier Airway Bill PDF (105mm × 165mm)
 * with complete linked courier service & customer/consignee details.
 */
export function downloadShippingLabelPdf(
  shipment: ShipmentBooking,
  store: StoreProfile,
  details?: LinkedLabelDetails,
): void {
  const doc = new jsPDF({ unit: 'mm', format: [105, 165] });
  const W = 105;
  const m = 6;
  const innerW = W - m * 2;
  const order = details?.order;
  const cust = details?.customer;
  const cour = details?.courier;

  const phone = shipment.consigneePhone || order?.customerPhone || cust?.phone || 'Not provided';
  const email = shipment.consigneeEmail || order?.email || cust?.email || '';
  const address =
    shipment.consigneeAddress || order?.customerAddress || cust?.address || cust?.location || '';
  const storeCountry = store.country || 'Pakistan';
  const pickupCity = cour?.pickupCity || store.city || getHubCitiesForStore(storeCountry, store.city)[0] || 'Karachi';

  // Outer dashed shipping border
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.5);
  doc.rect(m, m, innerW, 165 - m * 2);

  // Header band
  doc.setFillColor(17, 24, 39);
  doc.rect(m, m, innerW, 17, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(shipment.courierName.toUpperCase(), m + 3.5, m + 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(209, 213, 219);
  doc.text(
    `DOMESTIC (${storeCountry.toUpperCase()}) · COD · ${shipment.mode.toUpperCase()}${cour?.accountCode ? ` · ${cour.accountCode}` : ''}`,
    m + 3.5,
    m + 12.5,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(shipment.city.toUpperCase().slice(0, 12), W - m - 3.5, m + 10, { align: 'right' });

  // Tracking & Barcode block
  let y = m + 23;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(17, 24, 39);
  doc.text(shipment.trackingNumber, W / 2, y, { align: 'center' });

  y += 3;
  const bars = buildBarcodeBars(shipment.trackingNumber);
  const totalBarUnits = bars.reduce((s, b) => s + b, 0);
  const unitW = Math.min(0.9, (innerW - 14) / totalBarUnits);
  let bx = (W - totalBarUnits * unitW) / 2;
  bars.forEach((bw, idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(17, 24, 39);
      doc.rect(bx, y, bw * unitW, 11, 'F');
    }
    bx += bw * unitW;
  });

  y += 14.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Route: ${pickupCity} -> ${shipment.city}   |   SLA: ${cour?.slaDays || '2–4 working days'}`,
    W / 2,
    y,
    { align: 'center' },
  );

  y += 3.5;
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.35);
  doc.line(m, y, W - m, y);

  // Consignee / Customer box
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(109, 40, 217);
  doc.text('DELIVER TO (CONSIGNEE / CUSTOMER)', m + 3.5, y);

  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(shipment.consigneeName, m + 3.5, y);

  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(55, 65, 81);
  doc.text(`Phone: ${phone}`, m + 3.5, y);
  y += 4.2;
  if (email) {
    doc.text(`Email: ${email}`, m + 3.5, y);
    y += 4.2;
  }
  if (address) {
    const wrapped = doc.splitTextToSize(`Address: ${address}`, innerW - 7);
    doc.text(wrapped.slice(0, 3), m + 3.5, y);
    y += Math.min(3, wrapped.length) * 3.8 + 1;
  }
  doc.setFont('helvetica', 'bold');
  doc.text(`City: ${shipment.city}, ${storeCountry}`, m + 3.5, y);
  y += 4.5;

  doc.setDrawColor(209, 213, 219);
  doc.line(m, y, W - m, y);

  // Shipper / Return To
  y += 4.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(107, 114, 128);
  doc.text('FROM (SHIPPER / RETURN ADDRESS)', m + 3.5, y);

  y += 4.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text(store.name, m + 3.5, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(75, 85, 99);
  doc.text(`${pickupCity} Hub · ${store.domain || `${store.subdomain}.sellora.shop`}`, m + 3.5, y + 4);
  const shipperContact = [store.phone, store.ownerEmail].filter(Boolean).join(' · ');
  if (shipperContact) {
    doc.text(shipperContact, m + 3.5, y + 7.8);
    y += 11.5;
  } else {
    y += 8;
  }

  doc.setDrawColor(209, 213, 219);
  doc.line(m, y, W - m, y);

  // Order & Parcel Specs
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(107, 114, 128);
  doc.text('ORDER ID', m + 3.5, y);
  doc.text('WEIGHT', m + 36, y);
  doc.text('SHIP FEE', m + 60, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text(shipment.orderId, m + 3.5, y + 4.5);
  doc.text(`${shipment.weightKg} kg`, m + 36, y + 4.5);
  doc.text(`$${shipment.shippingFeePkr.toFixed(2)}`, m + 60, y + 4.5);

  y += 9;
  if (order && order.items.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(55, 65, 81);
    const itemsSummary = order.items.map((it) => `${it.qty}x ${it.title}`).join(', ');
    const wrapped = doc.splitTextToSize(`Items: ${itemsSummary}`, innerW - 7);
    doc.text(wrapped.slice(0, 2), m + 3.5, y);
    y += Math.min(2, wrapped.length) * 3.8 + 2.5;
  }

  // COD Collection Highlight Box
  const codBoxY = Math.max(y, 125);
  doc.setFillColor(shipment.codAmountPkr > 0 ? 245 : 236, shipment.codAmountPkr > 0 ? 243 : 253, shipment.codAmountPkr > 0 ? 255 : 245);
  doc.setDrawColor(shipment.codAmountPkr > 0 ? 109 : 22, shipment.codAmountPkr > 0 ? 40 : 163, shipment.codAmountPkr > 0 ? 217 : 74);
  doc.setLineWidth(0.5);
  doc.roundedRect(m + 3, codBoxY, innerW - 6, 17, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(shipment.codAmountPkr > 0 ? 109 : 22, shipment.codAmountPkr > 0 ? 40 : 101, shipment.codAmountPkr > 0 ? 217 : 52);
  doc.text(
    shipment.codAmountPkr > 0 ? 'CASH ON DELIVERY — COLLECT FROM CUSTOMER' : 'PREPAID ORDER — DO NOT COLLECT CASH',
    W / 2,
    codBoxY + 5.5,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  doc.text(
    shipment.codAmountPkr > 0 ? `$${shipment.codAmountPkr.toFixed(2)}` : 'PAID / $0.00',
    W / 2,
    codBoxY + 12.8,
    { align: 'center' },
  );

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Status: ${shipment.status} · Booked: ${shipment.bookedAt} · Powered by Sellora`,
    W / 2,
    154.5,
    { align: 'center' },
  );

  doc.save(`airway-bill-${safeFilePart(shipment.trackingNumber)}.pdf`);
}

/**
 * Clean thermal/A6 airway bill printing inside hidden iframe with linked courier & customer details.
 */
export function printShippingLabel(
  shipment: ShipmentBooking,
  store: StoreProfile,
  details?: LinkedLabelDetails,
): void {
  const order = details?.order;
  const cust = details?.customer;
  const cour = details?.courier;

  const phone = shipment.consigneePhone || order?.customerPhone || cust?.phone || 'Not provided';
  const email = shipment.consigneeEmail || order?.email || cust?.email || '';
  const address =
    shipment.consigneeAddress || order?.customerAddress || cust?.address || cust?.location || '';
  const storeCountry = store.country || 'Pakistan';
  const pickupCity = cour?.pickupCity || store.city || getHubCitiesForStore(storeCountry, store.city)[0] || 'Karachi';
  const bars = buildBarcodeBars(shipment.trackingNumber);
  const barHtml = bars
    .map(
      (bw, idx) =>
        `<span style="display:inline-block;width:${bw * 2}px;height:42px;background:${
          idx % 2 === 0 ? '#111827' : '#ffffff'
        };"></span>`,
    )
    .join('');

  const itemsText =
    order && order.items.length > 0
      ? order.items.map((it) => `${it.qty}× ${it.title}${it.variant ? ` (${it.variant})` : ''}`).join(', ')
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Airway Bill ${escapeHtml(shipment.trackingNumber)}</title>
  <style>
    @page { size: 105mm 165mm; margin: 5mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; background: #fff; font-size: 12px; }
    .label { width: 100%; max-width: 390px; margin: 0 auto; border: 2px solid #111827; border-radius: 4px; overflow: hidden; }
    .head { background: #111827; color: #fff; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; }
    .head h1 { margin: 0; font-size: 18px; letter-spacing: 0.02em; }
    .head .sub { font-size: 10px; color: #D1D5DB; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 2px; }
    .city { font-size: 16px; font-weight: 800; font-family: "JetBrains Mono", monospace; }
    .barcode-sec { text-align: center; padding: 12px 10px; border-bottom: 1.5px solid #111827; }
    .track { font-family: "JetBrains Mono", monospace; font-size: 17px; font-weight: 800; letter-spacing: 0.08em; margin: 0 0 8px; }
    .bars { display: inline-flex; align-items: center; justify-content: center; }
    .route { font-size: 10px; color: #4B5563; margin-top: 6px; }
    .block { padding: 10px 14px; border-bottom: 1px solid #D1D5DB; }
    .lbl { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #6D28D9; margin: 0 0 4px; }
    .lbl.gray { color: #6B7280; }
    .name { font-size: 15px; font-weight: 800; margin: 0 0 3px; }
    .line { margin: 1.5px 0; font-size: 11.5px; color: #374151; }
    .specs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
    .cod {
      margin: 12px 14px;
      padding: 10px;
      text-align: center;
      border-radius: 5px;
      border: 2px solid ${shipment.codAmountPkr > 0 ? '#6D28D9' : '#16A34A'};
      background: ${shipment.codAmountPkr > 0 ? '#F5F3FF' : '#ECFDF5'};
    }
    .cod .cap { font-size: 9px; font-weight: 700; letter-spacing: 0.06em; color: ${shipment.codAmountPkr > 0 ? '#6D28D9' : '#166534'}; }
    .cod .amt { font-size: 20px; font-weight: 800; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .foot { text-align: center; font-size: 9.5px; color: #6B7280; padding: 0 10px 10px; }
  </style>
</head>
<body>
  <div class="label">
    <div class="head">
      <div>
        <h1>${escapeHtml(shipment.courierName.toUpperCase())}</h1>
        <div class="sub">Domestic Delivery (${escapeHtml(storeCountry)}) · COD Express · ${escapeHtml(shipment.mode)}${cour?.accountCode ? ` · AC: ${escapeHtml(cour.accountCode)}` : ''}</div>
      </div>
      <div class="city">${escapeHtml(shipment.city.toUpperCase())}</div>
    </div>

    <div class="barcode-sec">
      <p class="track">${escapeHtml(shipment.trackingNumber)}</p>
      <div class="bars">${barHtml}</div>
      <div class="route">Route: ${escapeHtml(pickupCity)} → ${escapeHtml(shipment.city)} · SLA: ${escapeHtml(cour?.slaDays || '2–4 working days')}</div>
    </div>

    <div class="block">
      <p class="lbl">Deliver To (Consignee / Customer)</p>
      <p class="name">${escapeHtml(shipment.consigneeName)}</p>
      <p class="line"><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      ${email ? `<p class="line"><strong>Email:</strong> ${escapeHtml(email)}</p>` : ''}
      ${address ? `<p class="line"><strong>Address:</strong> ${escapeHtml(address)}</p>` : ''}
      <p class="line"><strong>City:</strong> ${escapeHtml(shipment.city)}, ${escapeHtml(storeCountry)}</p>
    </div>

    <div class="block">
      <p class="lbl gray">From (Shipper / Return Address)</p>
      <p style="font-weight:700;margin:0 0 2px;">${escapeHtml(store.name)}</p>
      <p class="line">${escapeHtml(pickupCity)} Hub · ${escapeHtml(store.domain || `${store.subdomain}.sellora.shop`)}</p>
      ${store.phone || store.ownerEmail ? `<p class="line">${escapeHtml([store.phone, store.ownerEmail].filter(Boolean).join(' · '))}</p>` : ''}
    </div>

    <div class="block">
      <div class="specs">
        <div><p class="lbl gray">Order ID</p><div style="font-family:monospace;font-weight:700;">${escapeHtml(shipment.orderId)}</div></div>
        <div><p class="lbl gray">Weight</p><div style="font-weight:700;">${escapeHtml(shipment.weightKg)} kg</div></div>
        <div><p class="lbl gray">Ship Fee</p><div style="font-weight:700;">$${escapeHtml(shipment.shippingFeePkr.toFixed(2))}</div></div>
      </div>
      ${itemsText ? `<p class="line" style="margin-top:8px;"><strong>Items:</strong> ${escapeHtml(itemsText)}</p>` : ''}
    </div>

    <div class="cod">
      <div class="cap">${shipment.codAmountPkr > 0 ? 'CASH ON DELIVERY — COLLECT FROM CUSTOMER' : 'PREPAID ORDER — DO NOT COLLECT CASH'}</div>
      <div class="amt">${shipment.codAmountPkr > 0 ? `$${escapeHtml(shipment.codAmountPkr.toFixed(2))}` : 'PAID / $0.00'}</div>
    </div>

    <div class="foot">Status: ${escapeHtml(shipment.status)} · Booked: ${escapeHtml(shipment.bookedAt)} · Powered by Sellora</div>
  </div>
</body>
</html>`;

  printHtmlDocument(html);
}

/**
 * Print a clean landscape A4 Dispatch Manifest containing all linked courier & customer details.
 */
export function printDispatchManifest(
  shipments: ShipmentBooking[],
  orders: Order[],
  customers: Customer[],
  courierConfigs: CourierIntegrationConfig[],
  store: StoreProfile,
): void {
  const totalCod = shipments.reduce((sum, s) => sum + s.codAmountPkr, 0);
  const totalFee = shipments.reduce((sum, s) => sum + s.shippingFeePkr, 0);

  const rows = shipments
    .map((s) => {
      const ord = orders.find((o) => o.id === s.orderId);
      const cust = customers.find(
        (c) =>
          (ord && c.email.toLowerCase() === ord.email.toLowerCase()) ||
          c.name.toLowerCase() === s.consigneeName.toLowerCase(),
      );
      const cour = courierConfigs.find((c) => c.id === s.courierId);
      const phone = s.consigneePhone || ord?.customerPhone || cust?.phone || '—';
      const email = s.consigneeEmail || ord?.email || cust?.email || '';
      const addr = s.consigneeAddress || ord?.customerAddress || cust?.address || '';
      return `
      <tr>
        <td class="mono">${escapeHtml(s.trackingNumber)}</td>
        <td>
          <strong>${escapeHtml(s.courierName)}</strong>
          ${cour?.accountCode ? `<div class="muted mono">${escapeHtml(cour.accountCode)}</div>` : ''}
        </td>
        <td>
          <strong>${escapeHtml(s.orderId)}</strong>
          <div class="muted">${escapeHtml(s.weightKg)} kg · ${escapeHtml(s.bookedAt)}</div>
        </td>
        <td>
          <strong>${escapeHtml(s.consigneeName)}</strong>
          <div class="muted">${escapeHtml(phone)}${email ? ` · ${escapeHtml(email)}` : ''}</div>
          ${addr ? `<div class="muted">${escapeHtml(addr)}</div>` : ''}
        </td>
        <td>${escapeHtml(s.city)}</td>
        <td class="num">$${escapeHtml(s.codAmountPkr.toFixed(2))}</td>
        <td class="num">$${escapeHtml(s.shippingFeePkr.toFixed(2))}</td>
        <td>${escapeHtml(s.status)}</td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Dispatch Manifest - ${escapeHtml(store.name)}</title>
  <style>
    ${PRINT_BASE_CSS}
    @page { size: A4 landscape; margin: 12mm; }
    .sheet { max-width: 100%; border: none; }
    .content { padding: 8px 0; }
    .summary { display: flex; gap: 24px; margin: 12px 0; font-size: 12.5px; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="accent-bar"></div>
    <div class="content">
      <div class="header" style="padding-bottom:12px;">
        <div>
          <h1 class="brand">${escapeHtml(store.name)} — Courier Dispatch Manifest</h1>
          <p class="muted">${escapeHtml(store.domain || `${store.subdomain}.sellora.shop`)} · ${escapeHtml([store.city, store.country].filter(Boolean).join(', '))}</p>
        </div>
        <div style="text-align:right;">
          <p class="mono" style="margin:0;font-weight:700;">${escapeHtml(shipments.length)} Consignment(s)</p>
          <p class="muted">Printed ${escapeHtml(new Date().toLocaleDateString('en-US'))}</p>
        </div>
      </div>

      <div class="summary">
        <span>Total Parcels: <strong>${escapeHtml(shipments.length)}</strong></span>
        <span>Total COD to Collect: <strong>$${escapeHtml(totalCod.toFixed(2))}</strong></span>
        <span>Total Courier Fees: <strong>$${escapeHtml(totalFee.toFixed(2))}</strong></span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Tracking #</th>
            <th>Linked Courier</th>
            <th>Order</th>
            <th>Customer / Consignee Details</th>
            <th>City</th>
            <th class="num">COD (USD)</th>
            <th class="num">Fee</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <div class="footer">
        <span>Handover Signature (Merchant): ______________________</span>
        <span>Pickup Rider Signature &amp; Stamp: ______________________</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  printHtmlDocument(html);
}

export function downloadBillingInvoicePdf(
  invoice: InvoiceRecord,
  store: StoreProfile,
  currency: InvoiceCurrency,
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 16;
  const contentW = pageW - margin * 2;
  const rightX = pageW - margin;

  doc.setFillColor(109, 40, 217);
  doc.rect(0, 0, pageW, 5.5, 'F');

  let y = 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text('Sellora', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text('Build. Launch. Sell. · Multi-Tenant Commerce SaaS', margin, y + 6);
  doc.text('billing@sellora.shop', margin, y + 11);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(109, 40, 217);
  doc.text('BILLING INVOICE', rightX, y, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text(invoice.id, rightX, y + 6.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Issued: ${invoice.date}`, rightX, y + 12, { align: 'right' });
  doc.text(`Status: ${invoice.status}`, rightX, y + 17, { align: 'right' });
  doc.text(`Currency: ${currency}`, rightX, y + 22, { align: 'right' });

  y = 46;
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.4);
  doc.line(margin, y, rightX, y);
  y += 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('BILLED TO', margin, y);
  y += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(store.name, margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  doc.text(store.domain || `${store.subdomain}.sellora.shop`, margin, y + 5.5);
  if (store.ownerEmail) doc.text(store.ownerEmail, margin, y + 10.5);
  const loc = [store.city, store.country].filter(Boolean).join(', ');
  if (loc) doc.text(loc, margin, y + 15.5);

  y += 28;
  doc.setFillColor(17, 24, 39);
  doc.rect(margin, y, contentW, 8.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DESCRIPTION', margin + 3, y + 5.7);
  doc.text('STATUS', margin + contentW - 44, y + 5.7, { align: 'right' });
  doc.text('AMOUNT', rightX - 3, y + 5.7, { align: 'right' });
  y += 8.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);
  doc.text(`Sellora ${invoice.planName} Plan — Subscription Billing`, margin + 3, y + 6.5);
  doc.text(invoice.status, margin + contentW - 44, y + 6.5, { align: 'right' });
  doc.text(fmtInvoiceMoney(invoice.amount, currency, true), rightX - 3, y + 6.5, { align: 'right' });
  y += 11;
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, y, rightX, y);

  y += 10;
  const labelX = rightX - 72;
  doc.setTextColor(75, 85, 99);
  doc.text('Subtotal', labelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(fmtInvoiceMoney(invoice.amount, currency, true), rightX - 3, y, { align: 'right' });
  y += 6;
  doc.setTextColor(75, 85, 99);
  doc.text('Tax (0%)', labelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(fmtInvoiceMoney(0, currency, true), rightX - 3, y, { align: 'right' });
  y += 5;

  doc.setFillColor(245, 243, 255);
  doc.setDrawColor(221, 214, 254);
  doc.roundedRect(labelX - 3, y, 78, 11, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(109, 40, 217);
  doc.text('TOTAL', labelX, y + 7.2);
  doc.text(fmtInvoiceMoney(invoice.amount, currency, true), rightX - 3, y + 7.2, { align: 'right' });

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Approx. equivalent: ${fmtAlternateMoney(invoice.amount, currency, true)} (${conversionNote(currency)})`,
    rightX - 3,
    y,
    { align: 'right' },
  );

  doc.setDrawColor(229, 231, 235);
  doc.line(margin, 276, rightX, 276);
  doc.text('Sellora Subscription Billing · Thank you for building with us.', margin, 282);
  doc.text(`Generated ${new Date().toLocaleDateString('en-US')}`, rightX, 282, { align: 'right' });

  doc.save(`sellora-billing-${safeFilePart(invoice.id)}.pdf`);
}

export function printBillingInvoice(
  invoice: InvoiceRecord,
  store: StoreProfile,
  currency: InvoiceCurrency,
): void {
  const pill = statusPillColors(invoice.status);
  const loc = [store.city, store.country].filter(Boolean).join(', ');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Billing Invoice ${escapeHtml(invoice.id)} - Sellora</title>
  <style>${PRINT_BASE_CSS}</style>
</head>
<body>
  <div class="sheet">
    <div class="accent-bar"></div>
    <div class="content">
      <div class="header">
        <div>
          <h1 class="brand">Sellora</h1>
          <p class="muted">Build. Launch. Sell. · Multi-Tenant Commerce SaaS</p>
          <p class="muted">billing@sellora.shop</p>
        </div>
        <div style="text-align:right;">
          <h2 class="inv-title">BILLING INVOICE</h2>
          <p class="mono" style="margin:0;font-weight:700;">${escapeHtml(invoice.id)}</p>
          <p class="muted">Issued: ${escapeHtml(invoice.date)}</p>
          <p class="muted">Currency: ${escapeHtml(currency)}</p>
          <span class="badge" style="background:${pill.bg};color:${pill.fg};">${escapeHtml(invoice.status)}</span>
        </div>
      </div>

      <div class="meta-grid" style="grid-template-columns:1fr;">
        <div class="meta-box">
          <p class="section-label">Billed To</p>
          <p class="strong">${escapeHtml(store.name)}</p>
          <p class="muted">${escapeHtml(store.domain || `${store.subdomain}.sellora.shop`)}</p>
          ${store.ownerEmail ? `<p class="muted">${escapeHtml(store.ownerEmail)}</p>` : ''}
          ${loc ? `<p class="muted">${escapeHtml(loc)}</p>` : ''}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th class="num" style="width:110px;">Status</th>
            <th class="num" style="width:140px;">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Sellora ${escapeHtml(invoice.planName)} Plan</strong> — Subscription Billing</td>
            <td class="num">${escapeHtml(invoice.status)}</td>
            <td class="num">${escapeHtml(fmtInvoiceMoney(invoice.amount, currency))}</td>
          </tr>
        </tbody>
      </table>

      <div class="totals-wrap">
        <div class="totals">
          <div class="tot-row"><span>Subtotal</span><span>${escapeHtml(fmtInvoiceMoney(invoice.amount, currency))}</span></div>
          <div class="tot-row"><span>Tax (0%)</span><span>${escapeHtml(fmtInvoiceMoney(0, currency))}</span></div>
          <div class="tot-row grand"><span>Total</span><span>${escapeHtml(fmtInvoiceMoney(invoice.amount, currency))}</span></div>
          <div class="alt-note">Approx. equivalent: ${escapeHtml(fmtAlternateMoney(invoice.amount, currency))} (${escapeHtml(conversionNote(currency))})</div>
        </div>
      </div>

      <div class="footer">
        <span>Sellora Subscription Billing · Thank you for building with us.</span>
        <span>Printed ${escapeHtml(new Date().toLocaleDateString('en-US'))}</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  printHtmlDocument(html);
}
