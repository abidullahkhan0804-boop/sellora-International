import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Share2, Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import { SafeImage } from './SafeImage';
import { useSellora } from '../context/SelloraContext';
import type { Product } from '../types';

interface SocialShareModalProps {
  product: Product | null;
  onClose: () => void;
  onCreateAd?: (product: Product) => void;
}

export function SocialShareModal({ product, onClose, onCreateAd }: SocialShareModalProps) {
  const { activeStore, formatMoney, showToast } = useSellora();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const shareData = useMemo(() => {
    if (!product) return null;
    const priceVal = product.salePrice ?? product.price;
    const priceFormatted = formatMoney(priceVal, { decimals: 2 });
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sellora.shop';
    const url = `${origin}/#/storefront?product=${encodeURIComponent(product.id)}`;
    const tagSlug = (product.category || 'shop').toLowerCase().replace(/[^a-z0-9]/g, '');
    const storeTag = activeStore.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const igCaption = `${product.title} — ${priceFormatted} ✨\n${product.description || product.subtitle}\n\nOrder now from ${activeStore.name} (${activeStore.domain})\nLink: ${url}\n\n#${storeTag} #${tagSlug} #pakistanonlineshopping #shopnow #trending`;
    const tiktokCaption = `POV: You just found ${product.title} for ${priceFormatted} 😍🔥\n${product.subtitle || product.category} — Limited stock at ${activeStore.name}!\nLink in bio: ${url}\n\n#tiktokmademebuyit #pakistan #${storeTag} #${tagSlug} #fyp #onlineshopping`;
    const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(`${product.title} — ${priceFormatted} at ${activeStore.name}`)}`;
    const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`Check out ${product.title} (${priceFormatted}) from ${activeStore.name}: ${url}`)}`;
    return {
      priceFormatted,
      url,
      igCaption,
      tiktokCaption,
      facebookShareUrl,
      whatsappShareUrl,
    };
  }, [product, activeStore, formatMoney]);

  const copyText = (text: string, key: string, label: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(`${label} copied`);
    window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
  };

  return (
    <Modal
      open={Boolean(product && shareData)}
      onClose={onClose}
      title="Share Product on Social Media"
      subtitle="Share directly to Facebook, WhatsApp, Instagram, and TikTok — or launch an AI video ad."
      maxWidthClass="max-w-xl"
    >
      {product && shareData && (
        <div className="flex flex-col gap-4">
          {/* Product Header */}
          <div className="flex items-center gap-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
            <SafeImage
              src={product.image}
              alt={product.title}
              className="w-16 h-16 rounded object-cover border border-light-outline-variant shrink-0"
              fallbackLabel={product.title}
            />
            <div className="min-w-0 flex-1">
              <p className="font-title text-title-md text-light-on-surface truncate">
                {product.title}
              </p>
              <p className="text-body-sm text-light-on-surface-variant">
                {product.category} · <span className="font-semibold text-light-primary tabular-nums">{shareData.priceFormatted}</span>
              </p>
              <p className="text-[11px] font-mono text-light-outline truncate mt-0.5">
                {shareData.url}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(shareData.url, 'link', 'Product link')}
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm inline-flex items-center gap-1.5 hover:border-light-primary shrink-0"
            >
              {copiedKey === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'link' ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>

          {/* Direct Share Links */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <a
              href={shareData.facebookShareUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2.5 rounded-md bg-[#1877F2] text-white font-label text-label-sm flex items-center justify-center gap-1.5 hover:opacity-95"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Facebook</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
            <a
              href={shareData.whatsappShareUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2.5 rounded-md bg-[#16A34A] text-white font-label text-label-sm flex items-center justify-center gap-1.5 hover:opacity-95"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
            <button
              type="button"
              onClick={() => copyText(shareData.igCaption, 'ig', 'Instagram caption & hashtags')}
              className="px-3 py-2.5 rounded-md bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] text-white font-label text-label-sm flex items-center justify-center gap-1.5 hover:opacity-95"
            >
              {copiedKey === 'ig' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Instagram</span>
            </button>
            <button
              type="button"
              onClick={() => copyText(shareData.tiktokCaption, 'tt', 'TikTok caption & hashtags')}
              className="px-3 py-2.5 rounded-md bg-[#0F172A] text-white font-label text-label-sm flex items-center justify-center gap-1.5 hover:opacity-95"
            >
              {copiedKey === 'tt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>TikTok</span>
            </button>
          </div>

          {/* Ready-to-Post Captions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-md border border-light-outline-variant p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface">Instagram Caption</span>
                <button
                  type="button"
                  onClick={() => copyText(shareData.igCaption, 'ig-box', 'Instagram caption')}
                  className="text-[11px] font-label text-light-primary hover:underline"
                >
                  {copiedKey === 'ig-box' ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="text-[12px] text-light-on-surface-variant whitespace-pre-wrap leading-relaxed line-clamp-5">
                {shareData.igCaption}
              </p>
            </div>
            <div className="rounded-md border border-light-outline-variant p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface">TikTok Caption</span>
                <button
                  type="button"
                  onClick={() => copyText(shareData.tiktokCaption, 'tt-box', 'TikTok caption')}
                  className="text-[11px] font-label text-light-primary hover:underline"
                >
                  {copiedKey === 'tt-box' ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="text-[12px] text-light-on-surface-variant whitespace-pre-wrap leading-relaxed line-clamp-5">
                {shareData.tiktokCaption}
              </p>
            </div>
          </div>

          {/* Jump to Google Flow AI Ad Studio */}
          {onCreateAd && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateAd(product);
              }}
              className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create AI Ad (Google Flow) &amp; Launch Meta / TikTok Campaign</span>
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
