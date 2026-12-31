import { useRef, useState, type FormEvent } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from './Modal';
import { useSellora } from '../context/SelloraContext';
import { compressImageToDataUrl } from '../lib/imageUtils';
import type { ManualPaymentMethod, ManualPaymentTargetType } from '../types';

export interface ManualPaymentTarget {
  targetType: ManualPaymentTargetType;
  targetId: string;
  targetLabel: string;
  amountUsd: number;
  storeId?: string;
  storeName?: string;
}

interface ManualPaymentModalProps {
  target: ManualPaymentTarget | null;
  onClose: () => void;
}

const METHOD_META: {
  id: ManualPaymentMethod;
  label: string;
  shortDesc: string;
  badgeClass: string;
  icon: typeof Smartphone;
}[] = [
  {
    id: 'easypaisa',
    label: 'EasyPaisa',
    shortDesc: 'Mobile Wallet (PKR)',
    badgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: Smartphone,
  },
  {
    id: 'jazzcash',
    label: 'JazzCash',
    shortDesc: 'Mobile Wallet (PKR)',
    badgeClass: 'text-amber-800 bg-amber-50 border-amber-200',
    icon: Smartphone,
  },
  {
    id: 'bank_transfer',
    label: 'Bank Account',
    shortDesc: 'IBAN / Online Transfer',
    badgeClass: 'text-sky-800 bg-sky-50 border-sky-200',
    icon: Building2,
  },
];

export function ManualPaymentModal({ target, onClose }: ManualPaymentModalProps) {
  const { platformSettings, submitManualPayment, activeStore, showToast } = useSellora();

  const [method, setMethod] = useState<ManualPaymentMethod>('easypaisa');
  const [senderName, setSenderName] = useState(activeStore.ownerName || '');
  const [senderPhone, setSenderPhone] = useState(activeStore.phone || '');
  const [transactionId, setTransactionId] = useState('');
  const [receiptImage, setReceiptImage] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!target) return null;

  const pkrAmount = Math.round(target.amountUsd * (platformSettings.pkrRate || 278));

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast('Copied to clipboard');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast('Could not copy automatically', 'info');
    }
  };

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a JPG, PNG, or WebP screenshot of your payment receipt.');
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 900, 0.72);
      setReceiptImage(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process receipt image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleClose = () => {
    setSubmittedRef(null);
    setUploadError(null);
    setTransactionId('');
    setReceiptImage('');
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!transactionId.trim()) {
      setUploadError('Please enter your Transaction ID (TID / Reference #).');
      return;
    }
    if (!receiptImage) {
      setUploadError('Please upload your payment receipt screenshot before submitting.');
      return;
    }
    const created = submitManualPayment({
      storeId: target.storeId,
      storeName: target.storeName,
      method,
      targetType: target.targetType,
      targetId: target.targetId,
      targetLabel: target.targetLabel,
      amountUsd: target.amountUsd,
      transactionId: transactionId.trim(),
      senderName: senderName.trim() || 'Merchant',
      senderPhone: senderPhone.trim(),
      receiptImage,
    });
    setSubmittedRef(created.id);
  };

  const accountNumber =
    method === 'easypaisa'
      ? platformSettings.easypaisaNumber
      : method === 'jazzcash'
        ? platformSettings.jazzcashNumber
        : platformSettings.bankAccountNumber;

  const accountTitle =
    method === 'easypaisa'
      ? platformSettings.easypaisaTitle
      : method === 'jazzcash'
        ? platformSettings.jazzcashTitle
        : platformSettings.bankAccountTitle;

  return (
    <Modal
      open={Boolean(target)}
      onClose={handleClose}
      title="Pay via EasyPaisa, JazzCash or Bank Transfer"
      subtitle={`Pakistan manual payment · ${target.targetLabel}`}
      maxWidthClass="max-w-xl"
    >
      {submittedRef ? (
        <div className="flex flex-col items-center text-center gap-4 py-4">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-title-lg text-light-on-surface">
              Payment Proof Submitted ({submittedRef})
            </h3>
            <p className="text-body-sm text-light-on-surface-variant max-w-md">
              Your receipt for <strong>{target.targetLabel}</strong> is now pending review. Once
              Admin approves it in <strong>Super Admin &gt; Payment Approvals</strong>, this paid
              step will unlock automatically.
            </p>
          </div>
          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-4 py-3 text-[12px] text-light-on-surface-variant w-full">
            Need faster approval? Contact Support at{' '}
            <strong className="text-light-on-surface">{platformSettings.supportPhone}</strong> or{' '}
            <strong className="text-light-on-surface">{platformSettings.supportEmail}</strong>.
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="px-6 py-2 rounded-md bg-light-primary text-white font-label text-label-md"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Amount Summary */}
          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-light-outline">Amount Due</p>
              <p className="font-label text-label-md text-light-on-surface">{target.targetLabel}</p>
            </div>
            <div className="text-right tabular-nums">
              <p className="font-headline text-title-lg text-light-primary">
                PKR {pkrAmount.toLocaleString()}
              </p>
              <p className="text-[11px] text-light-outline">
                ≈ ${target.amountUsd.toFixed(2)} USD (@ {platformSettings.pkrRate}/USD)
              </p>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="grid grid-cols-3 gap-2">
            {METHOD_META.map((m) => {
              const Icon = m.icon;
              const selected = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`rounded-md border p-2.5 text-left transition-colors flex flex-col gap-1 ${
                    selected
                      ? 'border-light-primary bg-light-surface-container ring-1 ring-light-primary/25'
                      : 'border-light-outline-variant bg-light-surface hover:border-light-outline'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <Icon className={`w-4 h-4 ${selected ? 'text-light-primary' : 'text-light-outline'}`} />
                    {selected && <Check className="w-3.5 h-3.5 text-light-primary" />}
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface">{m.label}</span>
                  <span className="text-[10px] text-light-outline leading-tight">{m.shortDesc}</span>
                </button>
              );
            })}
          </div>

          {/* Account Details Box */}
          <div className="rounded-md border border-lavender-border bg-light-surface-container/60 p-3.5 flex flex-col gap-2 text-body-sm">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-light-primary">
              Send PKR {pkrAmount.toLocaleString()} to this {method === 'easypaisa' ? 'EasyPaisa' : method === 'jazzcash' ? 'JazzCash' : 'Bank'} account:
            </p>
            {method === 'bank_transfer' && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-light-on-surface-variant">Bank Name</span>
                <span className="font-label text-light-on-surface">{platformSettings.bankName}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-light-on-surface-variant">Account Title</span>
              <span className="font-label text-light-on-surface">{accountTitle}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-light-on-surface-variant">
                {method === 'bank_transfer' ? 'Account Number' : 'Mobile Number'}
              </span>
              <div className="inline-flex items-center gap-1.5">
                <span className="font-mono font-semibold text-light-on-surface">
                  {accountNumber}
                </span>
                <button
                  type="button"
                  onClick={() => copyValue('num', accountNumber)}
                  className="p-1 rounded border border-light-outline-variant bg-light-surface hover:border-light-primary"
                  aria-label="Copy account number"
                >
                  {copiedKey === 'num' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-light-outline" />
                  )}
                </button>
              </div>
            </div>
            {method === 'bank_transfer' && platformSettings.bankIban && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-light-on-surface-variant">IBAN</span>
                <div className="inline-flex items-center gap-1.5">
                  <span className="font-mono text-[12px] text-light-on-surface">
                    {platformSettings.bankIban}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyValue('iban', platformSettings.bankIban)}
                    className="p-1 rounded border border-light-outline-variant bg-light-surface hover:border-light-primary"
                    aria-label="Copy IBAN"
                  >
                    {copiedKey === 'iban' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-light-outline" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sender Info + TID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Sender Name *</span>
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. Ali Raza"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Sender Phone / Account # *</span>
              <input
                type="tel"
                required
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-sm">Transaction ID (TID / Reference #) *</span>
              <input
                type="text"
                required
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="e.g. 123456789012"
                className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </label>
          </div>

          {/* Receipt Screenshot Upload */}
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm">Upload Payment Receipt Screenshot *</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
            {receiptImage ? (
              <div className="relative rounded-md border border-light-outline-variant bg-light-surface-container-low p-2 flex items-center gap-3">
                <img
                  src={receiptImage}
                  alt="Uploaded payment receipt"
                  className="w-20 h-20 object-cover rounded border border-light-outline-variant"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-label text-label-sm text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Receipt attached
                  </p>
                  <p className="text-[11px] text-light-outline">
                    Compressed for quick upload &amp; admin verification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptImage('')}
                  className="p-1.5 rounded border border-light-outline-variant text-light-outline hover:text-red-700 hover:border-red-300"
                  aria-label="Remove receipt"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low hover:border-light-primary p-4 flex flex-col items-center justify-center gap-1.5 text-center transition-colors"
              >
                <ImagePlus className="w-5 h-5 text-light-primary" />
                <span className="font-label text-label-sm text-light-on-surface">
                  {uploading ? 'Processing image...' : 'Click to upload receipt screenshot'}
                </span>
                <span className="text-[11px] text-light-outline">JPG, PNG, or WebP</span>
              </button>
            )}
          </div>

          {uploadError && (
            <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-body-sm text-red-800">
              {uploadError}
            </p>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            <span>Submit Receipt for Admin Approval</span>
          </button>
        </form>
      )}
    </Modal>
  );
}
