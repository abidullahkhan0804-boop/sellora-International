import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Download,
  Heart,
  Loader2,
  Minus,
  PackageSearch,
  Plus,
  Printer,
  Search,
  Share2,
  ShoppingBag,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { selloraApi } from '../lib/apiClient';
import { getHubCitiesForStore, storeCountryToMarket } from '../lib/courierCountry';
import { downloadOrderInvoicePdf, printOrderInvoice } from '../lib/invoicePdf';
import { SafeImage } from '../components/SafeImage';
import { Modal } from '../components/Modal';
import { SocialShareModal } from '../components/SocialShareModal';
import { CurrencySelect } from '../components/CurrencySelect';
import { statusBadgeClass } from './AnalyticsDashboardPage';
import type { Customer, Order, PaymentProviderId, Product, StorePageItem } from '../types';

function compressImageToDataUrl(file: File, maxWidth = 800, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize image canvas'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

const PAYMENT_OPTIONS: { id: PaymentProviderId; label: string; note: string }[] = [
  { id: 'cod', label: 'Cash on Delivery (COD)', note: 'Pay cash when your parcel arrives in eligible regions.' },
  { id: 'easypaisa', label: 'EasyPaisa (Pakistan)', note: 'Send payment via EasyPaisa app and share TID for verification.' },
  { id: 'jazzcash', label: 'JazzCash (Pakistan)', note: 'Send payment via JazzCash app and share TID for verification.' },
  { id: 'bank_transfer', label: 'Bank Account Transfer', note: 'Manual IBAN / Bank transfer confirmation by merchant.' },
  { id: 'stripe', label: 'Card / Stripe (Sandbox)', note: 'Global Visa, Mastercard & Apple Pay adapter — no real charge.' },
  { id: 'paypal', label: 'PayPal (Sandbox)', note: 'Global PayPal Express checkout adapter — no real charge.' },
];

export function CustomerStorefrontPage() {
  const {
    navigate,
    activeStore,
    activeTheme,
    publishedSections,
    publishedBrandTokens,
    navLinks,
    pages,
    products,
    orders,
    discounts,
    cart,
    cartCount,
    cartSubtotal,
    wishlist,
    toggleWishlist,
    addToCart,
    updateCartQty,
    removeFromCart,
    placeOrder,
    customers,
    registerCustomer,
    authUser,
    signInWithEmail,
    signUpWithEmail,
    signOutUser,
    displayCurrency,
    setDisplayCurrency,
    formatMoney,
    shopReviews,
    addShopReview,
    showToast,
  } = useSellora();

  const [categoryFilter, setCategoryFilter] = useState<'All' | Product['category']>('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentProvider, setPaymentProvider] = useState<PaymentProviderId>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; freeShip: boolean } | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'login' | 'register'>('login');
  const [acctName, setAcctName] = useState('');
  const [acctEmail, setAcctEmail] = useState('');
  const storeMarket = storeCountryToMarket(activeStore.country);
  const countryCities = useMemo(
    () => getHubCitiesForStore(activeStore.country, activeStore.city),
    [activeStore.country, activeStore.city],
  );
  const availablePaymentOptions = useMemo(
    () =>
      storeMarket === 'PK'
        ? PAYMENT_OPTIONS
        : PAYMENT_OPTIONS.filter((opt) => opt.id !== 'easypaisa' && opt.id !== 'jazzcash'),
    [storeMarket],
  );
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState(() => countryCities[0] || 'Karachi');
  const [customerAddress, setCustomerAddress] = useState('');
  const [acctLocation, setAcctLocation] = useState(() => `${countryCities[0] || 'Karachi'}, ${activeStore.country}`);
  const [acctPassword, setAcctPassword] = useState('');
  const [acctConfirm, setAcctConfirm] = useState('');

  // Customer Reviews with Photo Upload
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewProductId, setReviewProductId] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [reviewUploading, setReviewUploading] = useState(false);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [reviewLightbox, setReviewLightbox] = useState<string | null>(null);

  const publishedStoreReviews = useMemo(
    () =>
      shopReviews.filter(
        (r) =>
          r.status === 'Published' &&
          (r.storeId === activeStore.id || (!shopReviews.some((x) => x.storeId === activeStore.id) && r.storeId === 'kanso-home')),
      ),
    [shopReviews, activeStore.id],
  );

  const displayedReviews = useMemo(
    () => (photosOnly ? publishedStoreReviews.filter((r) => r.images.length > 0) : publishedStoreReviews),
    [publishedStoreReviews, photosOnly],
  );

  const avgRating = useMemo(() => {
    if (publishedStoreReviews.length === 0) return 0;
    const sum = publishedStoreReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / publishedStoreReviews.length;
  }, [publishedStoreReviews]);

  const handleReviewFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, 3 - reviewImages.length);
    if (remaining === 0) {
      showToast('You can upload up to 3 photos per review.', 'info');
      return;
    }
    setReviewUploading(true);
    try {
      const slice = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(slice.map((f) => compressImageToDataUrl(f)));
      setReviewImages((prev) => [...prev, ...compressed].slice(0, 3));
    } catch {
      showToast('Could not process one of the selected images.', 'info');
    } finally {
      setReviewUploading(false);
    }
  };

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) {
      showToast('Please enter your name and review comment.', 'info');
      return;
    }
    const prod = products.find((p) => p.id === reviewProductId);
    addShopReview({
      productId: prod?.id,
      productTitle: prod?.title,
      customerName: reviewName.trim(),
      rating: reviewRating,
      title: reviewTitle.trim() || undefined,
      comment: reviewComment.trim(),
      images: reviewImages,
      verifiedBuyer: Boolean(authUser),
    });
    setReviewName('');
    setReviewTitle('');
    setReviewComment('');
    setReviewProductId('');
    setReviewRating(5);
    setReviewImages([]);
    setReviewFormOpen(false);
  };
  const [acctError, setAcctError] = useState<string | null>(null);
  const [acctNotice, setAcctNotice] = useState<string | null>(null);
  const [acctBusy, setAcctBusy] = useState(false);
  const [signedInCustomer, setSignedInCustomer] = useState<Customer | null>(null);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingQuery, setTrackingQuery] = useState('');
  const [activePage, setActivePage] = useState<StorePageItem | null>(null);

  const handleCustomerLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAcctError(null);
    setAcctNotice(null);
    const cleanEmail = acctEmail.trim().toLowerCase();
    if (!cleanEmail || !acctPassword) {
      setAcctError('Please enter your email and password.');
      return;
    }
    setAcctBusy(true);
    const res = await signInWithEmail(cleanEmail, acctPassword);
    setAcctBusy(false);

    const existing = customers.find((c) => c.email.toLowerCase() === cleanEmail);
    if (res.ok) {
      const profile =
        existing ||
        registerCustomer({
          name: res.user?.displayName || cleanEmail.split('@')[0],
          email: cleanEmail,
          location: acctLocation.trim() || 'Online',
        });
      setSignedInCustomer(profile);
      setCustomerName(profile.name);
      setCustomerEmail(profile.email);
      setAcctPassword('');
      return;
    }

    if (res.code === 'auth/operation-not-allowed') {
      if (existing) {
        setSignedInCustomer(existing);
        setCustomerName(existing.name);
        setCustomerEmail(existing.email);
        setAcctNotice('Signed in locally for demo checkout (enable Email/Password in Firebase Console for live customer auth).');
        setAcctPassword('');
        return;
      }
      setAcctNotice(
        'Email/Password auth is not yet enabled in Firebase Console. Switch to "Create Account" to register a shopper profile for checkout.',
      );
      return;
    }

    setAcctError(res.message || 'Unable to sign in. Please check your credentials.');
  };

  const handleCustomerRegister = async (e: FormEvent) => {
    e.preventDefault();
    setAcctError(null);
    setAcctNotice(null);
    if (!acctName.trim() || !acctEmail.trim()) {
      setAcctError('Please enter your full name and email address.');
      return;
    }
    if (acctPassword.length < 8) {
      setAcctError('Password must be at least 8 characters.');
      return;
    }
    if (acctPassword !== acctConfirm) {
      setAcctError('Passwords do not match.');
      return;
    }

    setAcctBusy(true);
    const authRes = await signUpWithEmail(acctName.trim(), acctEmail.trim(), acctPassword);
    setAcctBusy(false);

    if (!authRes.ok && authRes.code !== 'auth/operation-not-allowed' && authRes.code !== 'auth/email-already-in-use') {
      setAcctError(authRes.message || 'Could not register account.');
      return;
    }

    const created = registerCustomer({
      name: acctName.trim(),
      email: acctEmail.trim().toLowerCase(),
      location: acctLocation.trim() || 'Online',
    });
    setSignedInCustomer(created);
    setCustomerName(created.name);
    setCustomerEmail(created.email);
    setAcctPassword('');
    setAcctConfirm('');
    if (authRes.code === 'auth/operation-not-allowed') {
      setAcctNotice(
        'Shopper profile created for checkout! Enable Email/Password in Firebase Console for persistent cloud login.',
      );
    }
  };

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.status === 'Draft') return false;
      const catMatch = categoryFilter === 'All' || p.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [products, categoryFilter, searchQuery]);

  const announcementSection = publishedSections.find((s) => s.type === 'announcement' && s.visible);
  const bodySections = publishedSections.filter((s) => s.type !== 'announcement' && s.visible);

  const shippingCost = appliedCoupon?.freeShip || cartSubtotal >= 150 || cartSubtotal === 0 ? 0 : 12;
  const discountAmount = appliedCoupon?.discount || 0;
  const finalTotal = Math.max(0, cartSubtotal - discountAmount + shippingCost);

  const trackedOrder = useMemo(() => {
    const q = trackingQuery.trim().toUpperCase();
    if (!q) return null;
    return orders.find((o) => o.id.toUpperCase() === q || o.id.replace('#', '').toUpperCase() === q) || null;
  }, [orders, trackingQuery]);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const match = discounts.find((d) => d.code.toUpperCase() === code && d.active);
    if (!match) {
      showToast('Coupon not found or inactive.', 'info');
      return;
    }
    if (cartSubtotal < match.minSpend) {
      showToast(`Minimum spend of $${match.minSpend} required for ${match.code}.`, 'info');
      return;
    }
    const discount =
      match.type === 'percentage'
        ? (cartSubtotal * match.value) / 100
        : match.type === 'fixed'
          ? Math.min(cartSubtotal, match.value)
          : 0;
    setAppliedCoupon({
      code: match.code,
      discount,
      freeShip: match.type === 'free_shipping',
    });
    showToast(`Applied coupon ${match.code}`);
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setPlacingOrder(true);
    try {
      const intent = await selloraApi.createPaymentIntent({
        provider: paymentProvider,
        amount: finalTotal,
        currency: activeStore.currency || 'USD',
        orderNumber: `#SL-${4822 + orders.length}`,
      });
      const order = placeOrder({
        customerName,
        customerEmail,
        customerPhone,
        customerCity: customerCity || countryCities[0] || activeStore.city,
        customerAddress,
        paymentProvider,
        paymentReference: intent.reference,
        paymentStatus: intent.mode === 'sandbox' ? 'Sandbox Pending' : 'Pending',
        discountAmount,
        couponCode: appliedCoupon?.code,
        shippingCost,
      });
      setConfirmedOrder(order);
      setCheckoutStep('confirmed');
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setCustomerAddress('');
      setAppliedCoupon(null);
      setCouponInput('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to initialize checkout', 'info');
    } finally {
      setPlacingOrder(false);
    }
  };

  const accent = publishedBrandTokens.accentColor || activeTheme.accentColor || '#6D28D9';
  const primary = publishedBrandTokens.primaryColor || '#111827';

  return (
    <div
      className="min-h-screen bg-light-surface text-light-on-surface flex flex-col"
      style={{ fontFamily: publishedBrandTokens.fontFamily }}
    >
      {announcementSection && (
        <div className="bg-dark-navy text-white py-2 px-4 text-center text-label-md">
          {announcementSection.settings.announcementText}
        </div>
      )}

      {/* Storefront Header */}
      <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-4">
          <nav className="hidden md:flex items-center gap-5">
            {(['Objects', 'Lighting', 'Textiles'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  document.getElementById('objects')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`font-label text-label-md ${
                  categoryFilter === cat ? 'text-light-primary' : 'text-light-on-surface-variant'
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTrackingOpen(true)}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              Track order
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className="font-headline text-headline-md tracking-tight uppercase"
            style={{ color: primary }}
          >
            {publishedBrandTokens.logoText || activeStore.name}
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden sm:block">
              <CurrencySelect
                value={displayCurrency}
                onChange={setDisplayCurrency}
                compact
                align="right"
              />
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search store"
              className="w-9 h-9 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Wishlist"
              className="relative w-9 h-9 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-primary" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Customer account"
              className="w-9 h-9 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <User className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCheckoutStep('cart');
                setCartOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container text-light-on-primary-container font-label text-label-md"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {bodySections.map((section) => {
          if (section.type === 'hero') {
            const scrimAlpha = (section.settings.scrimOpacity ?? 55) / 100;
            return (
              <section key={section.id} className="relative h-[430px] overflow-hidden border-b border-light-outline-variant">
                <SafeImage
                  src={section.settings.image}
                  alt={activeStore.name}
                  className="w-full h-full object-cover"
                  fallbackLabel={activeStore.name}
                />
                <div
                  className="absolute inset-0 flex items-center"
                  style={{ backgroundColor: `rgba(17,24,39,${scrimAlpha})` }}
                >
                  <div className="max-w-7xl mx-auto px-gutter-lg w-full">
                    <div className="max-w-xl flex flex-col gap-4 items-start">
                      {section.settings.badge && (
                        <span className="px-3 py-1 rounded-full bg-white text-dark-navy font-label text-label-sm">
                          {section.settings.badge}
                        </span>
                      )}
                      <h1 className="font-display text-display-lg-mobile md:text-display-lg text-white">
                        {section.settings.heading}
                      </h1>
                      <p className="text-body-lg text-white/90">{section.settings.subheading}</p>
                      <a
                        href="#objects"
                        style={{ backgroundColor: accent }}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded text-white font-label text-label-md"
                      >
                        {section.settings.buttonLabel || 'Shop now'} <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === 'featured_collection' || section.type === 'product_grid') {
            return (
              <section key={section.id} id="objects" className="py-14 bg-light-surface">
                <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="font-headline text-headline-lg">{section.settings.heading}</h2>
                      <p className="text-body-md text-light-on-surface-variant">{section.settings.subheading}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(['All', 'Objects', 'Lighting', 'Textiles', 'Tableware'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 py-1 rounded font-label text-label-sm ${
                            categoryFilter === cat
                              ? 'bg-light-primary text-white'
                              : 'border border-light-outline-variant text-light-on-surface-variant'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {visibleProducts.map((product) => {
                      const wished = wishlist.includes(product.id);
                      const effectivePrice = product.salePrice ?? product.price;
                      return (
                        <article
                          key={product.id}
                          className="rounded-md border border-light-outline-variant bg-light-surface overflow-hidden flex flex-col relative group"
                        >
                          <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleWishlist(product.id)}
                              aria-label="Toggle wishlist"
                              className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm"
                            >
                              <Heart className={`w-4 h-4 ${wished ? 'fill-red-500 text-red-500' : 'text-light-outline'}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setShareProduct(product)}
                              aria-label={`Share ${product.title}`}
                              title="Share on TikTok, Instagram & Facebook"
                              className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:text-light-primary"
                            >
                              <Share2 className="w-3.5 h-3.5 text-light-on-surface-variant" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProduct(product);
                              setSelectedVariant(product.variants?.[0] ? `${product.variants[0].size} / ${product.variants[0].color}` : '');
                            }}
                            className="h-56 bg-light-surface-container-low overflow-hidden block w-full"
                          >
                            <SafeImage
                              src={product.image}
                              alt={product.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                              fallbackLabel={product.title}
                            />
                          </button>
                          <div className="p-4 flex flex-col gap-2 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-title text-title-md">{product.title}</p>
                              <span className="font-label text-label-md tabular-nums shrink-0">
                                {formatMoney(effectivePrice, { decimals: 2 })}
                              </span>
                            </div>
                            <p className="text-[12px] text-light-on-surface-variant">{product.subtitle}</p>
                            <button
                              type="button"
                              onClick={() => addToCart(product.id)}
                              className="mt-auto w-full py-2 rounded border border-light-outline-variant hover:border-light-primary font-label text-label-sm"
                            >
                              Add to bag
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === 'image_text') {
            return (
              <section key={section.id} className="py-14 bg-light-surface-container-low border-t border-light-outline-variant">
                <div className="max-w-7xl mx-auto px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <SafeImage
                    src={section.settings.image}
                    alt="Story"
                    className="lg:col-span-6 w-full h-72 object-cover rounded-md border border-light-outline-variant"
                    fallbackLabel="Studio"
                  />
                  <div className="lg:col-span-6 flex flex-col gap-3">
                    <span className="font-label text-label-md" style={{ color: accent }}>
                      {section.settings.badge}
                    </span>
                    <h2 className="font-display text-display-md">{section.settings.heading}</h2>
                    <p className="text-body-lg text-light-on-surface-variant">{section.settings.body}</p>
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === 'newsletter') {
            return (
              <section key={section.id} className="py-14 bg-light-surface border-t border-light-outline-variant">
                <div className="max-w-lg mx-auto px-gutter-lg text-center flex flex-col gap-3">
                  <h2 className="font-headline text-headline-lg">{section.settings.heading}</h2>
                  <p className="text-body-md text-light-on-surface-variant">{section.settings.subheading}</p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      showToast(`Subscribed ${newsletterEmail}`);
                      setNewsletterEmail('');
                    }}
                    className="flex gap-2 mt-2"
                  >
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="flex-1 rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                    />
                    <button
                      type="submit"
                      style={{ backgroundColor: accent }}
                      className="px-4 py-2 rounded text-white font-label text-label-md"
                    >
                      {section.settings.buttonLabel || 'Subscribe'}
                    </button>
                  </form>
                </div>
              </section>
            );
          }

          return null;
        })}
        {/* Customer Reviews & Photos */}
        <section id="reviews" className="py-14 bg-light-surface border-t border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-light-outline-variant pb-5">
              <div>
                <p className="text-label-sm uppercase tracking-wider text-light-outline">
                  Customer feedback
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-1">
                  <h2 className="font-headline text-headline-lg text-light-on-surface">
                    Reviews &amp; Photos
                  </h2>
                  <div className="inline-flex items-center gap-1.5 text-body-md">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                    <span className="font-semibold tabular-nums">
                      {avgRating > 0 ? avgRating.toFixed(1) : 'New'}
                    </span>
                    <span className="text-light-outline tabular-nums">
                      ({publishedStoreReviews.length} review{publishedStoreReviews.length === 1 ? '' : 's'})
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPhotosOnly((v) => !v)}
                  className={`px-3.5 py-2 rounded border text-label-sm font-label transition-colors ${
                    photosOnly
                      ? 'bg-dark-navy text-white border-dark-navy'
                      : 'border-light-outline-variant text-light-on-surface hover:border-light-primary'
                  }`}
                >
                  With photos only
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFormOpen((v) => !v)}
                  style={{ backgroundColor: accent }}
                  className="px-4 py-2 rounded text-white font-label text-label-sm inline-flex items-center gap-1.5 hover:opacity-95"
                >
                  <Camera className="w-4 h-4" />
                  <span>{reviewFormOpen ? 'Close form' : 'Write a review'}</span>
                </button>
              </div>
            </div>

            {reviewFormOpen && (
              <form
                onSubmit={handleSubmitReview}
                className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-5 flex flex-col gap-4 max-w-2xl"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">Your rating</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            star <= reviewRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-light-outline-variant hover:text-amber-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-body-sm text-light-on-surface-variant tabular-nums">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Your name *</span>
                    <input
                      type="text"
                      required
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="e.g. Ayesha R."
                      className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Product (optional)</span>
                    <select
                      value={reviewProductId}
                      onChange={(e) => setReviewProductId(e.target.value)}
                      className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm"
                    >
                      <option value="">General shop experience</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Review title</span>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Short headline (optional)"
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Your review *</span>
                  <textarea
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share quality, sizing, delivery speed, or packaging details..."
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm"
                  />
                </label>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm">Upload photos (up to 3)</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded border border-dashed border-light-outline bg-light-surface text-label-sm font-label cursor-pointer hover:border-light-primary">
                      {reviewUploading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4 text-light-primary" />
                      )}
                      <span>{reviewUploading ? 'Compressing...' : 'Choose images'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={reviewUploading || reviewImages.length >= 3}
                        onChange={(e) => {
                          void handleReviewFiles(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                    <span className="text-[12px] text-light-outline">
                      JPG/PNG/WebP — resized automatically for fast loading.
                    </span>
                  </div>
                  {reviewImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {reviewImages.map((img, idx) => (
                        <div
                          key={idx}
                          className="relative w-20 h-20 rounded overflow-hidden border border-light-outline-variant"
                        >
                          <img src={img} alt={`Upload preview ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setReviewImages((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove photo"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={reviewUploading}
                    style={{ backgroundColor: accent }}
                    className="px-5 py-2 rounded text-white font-label text-label-sm disabled:opacity-60"
                  >
                    Submit review
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewFormOpen(false)}
                    className="px-4 py-2 rounded border border-light-outline-variant text-label-sm font-label"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {displayedReviews.length === 0 ? (
              <p className="text-body-md text-light-outline py-6">
                {photosOnly
                  ? 'No reviews with photos yet. Be the first to upload a photo review!'
                  : 'No reviews yet. Be the first customer to share your experience.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {displayedReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-label text-label-md text-light-on-surface">
                          {rev.customerName}
                        </p>
                        <p className="text-[11px] text-light-outline">
                          {rev.verifiedBuyer ? 'Verified buyer · ' : ''}
                          {rev.createdAt}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-0.5 shrink-0">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating ? 'fill-amber-400 text-amber-500' : 'text-light-outline-variant'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    {rev.productTitle && (
                      <p className="text-[12px] text-light-primary font-medium">{rev.productTitle}</p>
                    )}
                    {rev.title && (
                      <p className="font-title text-title-sm text-light-on-surface">{rev.title}</p>
                    )}
                    <p className="text-body-sm text-light-on-surface-variant leading-relaxed">
                      {rev.comment}
                    </p>
                    {rev.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1 mt-auto">
                        {rev.images.map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setReviewLightbox(img)}
                            className="w-16 h-16 rounded overflow-hidden border border-light-outline-variant hover:border-light-primary"
                          >
                            <SafeImage
                              src={img}
                              alt={`Customer photo ${idx + 1}`}
                              className="w-full h-full object-cover"
                              fallbackLabel="Photo"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <Modal
            open={Boolean(reviewLightbox)}
            onClose={() => setReviewLightbox(null)}
            title="Customer Photo"
            maxWidthClass="max-w-2xl"
          >
            {reviewLightbox && (
              <img
                src={reviewLightbox}
                alt="Customer review photo preview"
                className="w-full max-h-[70vh] object-contain rounded border border-light-outline-variant bg-light-surface-container-low"
              />
            )}
          </Modal>
        </section>
      </main>

      {/* Footer with CMS Policy Pages */}
      <footer className="bg-light-surface-container-low border-t border-light-outline-variant py-10">
        <div className="max-w-7xl mx-auto px-gutter-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="font-headline text-title-md uppercase">{publishedBrandTokens.logoText || activeStore.name}</p>
            <p className="text-[12px] text-light-outline">{publishedBrandTokens.footerNote}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-body-sm text-light-on-surface-variant">
            {pages.filter((p) => p.published).map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => setActivePage(pg)}
                className="hover:text-light-primary"
              >
                {pg.title}
              </button>
            ))}
            {navLinks.filter((l) => l.location === 'footer').slice(0, 2).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  const cleanSlug = l.url.replace(/^\//, '').toLowerCase();
                  const matchedPage = pages.find(
                    (pg) =>
                      pg.published &&
                      (pg.slug.toLowerCase() === cleanSlug ||
                        pg.title.toLowerCase() === l.label.toLowerCase() ||
                        pg.title.toLowerCase().includes(l.label.toLowerCase())),
                  );
                  if (matchedPage) {
                    setActivePage(matchedPage);
                  } else {
                    setTrackingOpen(true);
                  }
                }}
                className="hover:text-light-primary"
              >
                {l.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate('builder')}
              className="inline-flex items-center gap-1 hover:text-light-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Store Builder
            </button>
          </div>
        </div>
      </footer>

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-dark-navy/50" onMouseDown={(e) => e.target === e.currentTarget && setCartOpen(false)}>
          <div className="w-full max-w-md bg-light-surface h-full shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-title text-title-lg">
                {checkoutStep === 'cart' ? `Bag (${cartCount})` : checkoutStep === 'checkout' ? 'Checkout' : 'Order placed'}
              </h2>
              <button type="button" onClick={() => setCartOpen(false)} aria-label="Close bag">
                <X className="w-4 h-4" />
              </button>
            </div>

            {checkoutStep === 'cart' && (
              <>
                <div className="flex-1 overflow-y-auto p-5 divide-y divide-light-outline-variant">
                  {cart.length === 0 ? (
                    <p className="text-center text-light-outline py-12">Your bag is empty.</p>
                  ) : (
                    cart.map((item) => {
                      const prod = products.find((p) => p.id === item.productId);
                      if (!prod) return null;
                      const unit = prod.salePrice ?? prod.price;
                      return (
                        <div key={item.productId} className="py-3 flex gap-3">
                          <SafeImage src={prod.image} alt={prod.title} className="w-16 h-16 rounded object-cover" fallbackLabel={prod.title} />
                          <div className="flex-1 min-w-0">
                            <p className="font-label text-label-md truncate">{prod.title}</p>
                            {item.variant && <p className="text-[11px] text-light-outline">{item.variant}</p>}
                            <div className="flex items-center justify-between mt-2">
                              <div className="inline-flex items-center border border-light-outline-variant rounded">
                                <button type="button" onClick={() => updateCartQty(prod.id, item.qty - 1)} className="px-2 py-0.5"><Minus className="w-3 h-3" /></button>
                                <span className="px-2 text-label-sm tabular-nums">{item.qty}</span>
                                <button type="button" onClick={() => updateCartQty(prod.id, item.qty + 1)} className="px-2 py-0.5"><Plus className="w-3 h-3" /></button>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-label text-label-md tabular-nums">{formatMoney(unit * item.qty, { decimals: 2 })}</span>
                                <button type="button" onClick={() => removeFromCart(prod.id)} className="text-light-outline hover:text-light-error">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                {cart.length > 0 && (
                  <div className="p-5 border-t border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Coupon e.g. WELCOME10"
                        className="flex-1 rounded border border-light-outline-variant px-3 py-1.5 text-body-sm uppercase bg-light-surface"
                      />
                      <button type="button" onClick={applyCoupon} className="px-3 py-1.5 rounded border border-light-primary text-light-primary font-label text-label-sm">
                        Apply
                      </button>
                    </div>
                    <div className="text-body-sm flex flex-col gap-1">
                      <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatMoney(cartSubtotal, { decimals: 2 })}</span></div>
                      {discountAmount > 0 && <div className="flex justify-between text-light-success"><span>Discount ({appliedCoupon?.code})</span><span>−{formatMoney(discountAmount, { decimals: 2 })}</span></div>}
                      <div className="flex justify-between"><span>Shipping ({activeStore.country} only)</span><span className="tabular-nums">{shippingCost === 0 ? 'Free' : formatMoney(shippingCost, { decimals: 2 })}</span></div>
                      <div className="flex justify-between font-title text-title-md pt-1 border-t border-light-outline-variant"><span>Total</span><span className="tabular-nums">{formatMoney(finalTotal, { decimals: 2 })}</span></div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('checkout')}
                      style={{ backgroundColor: accent }}
                      className="w-full py-2.5 rounded text-white font-label text-label-md"
                    >
                      Continue to checkout
                    </button>
                  </div>
                )}
              </>
            )}

            {checkoutStep === 'checkout' && (
              <form onSubmit={handleCheckoutSubmit} className="p-5 flex-1 overflow-y-auto flex flex-col gap-3.5">
                <div className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-[12px] text-light-on-surface-variant">
                  Domestic delivery inside <span className="font-semibold text-light-on-surface">{activeStore.country}</span> only.
                </div>
                <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full name" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="Email address" className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
                  <input type="tel" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder={storeMarket === 'PK' ? 'Phone (03XX-XXXXXXX)' : 'Phone number'} className="rounded border border-light-outline-variant px-3 py-2 text-body-sm" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    required
                    value={countryCities.includes(customerCity) ? customerCity : countryCities[0] || ''}
                    onChange={(e) => setCustomerCity(e.target.value)}
                    aria-label="Delivery city"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-sm bg-light-surface"
                  >
                    {countryCities.map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    readOnly
                    value={activeStore.country}
                    aria-label="Delivery country"
                    className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm text-light-on-surface-variant"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Street address, area, house / apartment"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
                />
                <div className="flex flex-col gap-2">
                  <p className="font-label text-label-sm">Payment method</p>
                  {availablePaymentOptions.map((opt) => (
                    <label
                      key={opt.id}
                      className={`rounded border p-2.5 cursor-pointer flex items-start gap-2.5 text-body-sm ${
                        paymentProvider === opt.id ? 'border-light-primary bg-light-surface-container/50' : 'border-light-outline-variant'
                      }`}
                    >
                      <input type="radio" checked={paymentProvider === opt.id} onChange={() => setPaymentProvider(opt.id)} className="mt-1 accent-[#6D28D9]" />
                      <div>
                        <p className="font-label text-label-md">{opt.label}</p>
                        <p className="text-[11px] text-light-outline">{opt.note}</p>
                      </div>
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={placingOrder}
                  style={{ backgroundColor: accent }}
                  className="mt-auto w-full py-3 rounded text-white font-label text-label-md inline-flex items-center justify-center gap-2"
                >
                  {placingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Place order · {formatMoney(finalTotal, { decimals: 2 })}</span>
                </button>
              </form>
            )}

            {checkoutStep === 'confirmed' && confirmedOrder && (
              <div className="p-6 flex-1 flex flex-col items-center justify-center text-center gap-4">
                <div className="w-12 h-12 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="font-headline text-headline-md">Thank you, {confirmedOrder.customer}</h3>
                <p className="font-mono text-mono-sm text-light-primary">
                  {confirmedOrder.id} · {confirmedOrder.paymentStatus}
                </p>
                <p className="text-body-sm text-light-on-surface-variant">
                  Ref: {confirmedOrder.paymentReference || 'Manual'} — order logged in Merchant Admin.
                </p>
                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      printOrderInvoice(confirmedOrder, activeStore, displayCurrency);
                      showToast(`Opened print receipt for ${confirmedOrder.id}`);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded border border-light-outline-variant bg-light-surface text-label-md hover:bg-light-surface-container-low"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadOrderInvoicePdf(confirmedOrder, activeStore, displayCurrency);
                      showToast(`Downloaded PDF invoice for ${confirmedOrder.id}`);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded border border-light-primary text-light-primary bg-light-surface text-label-md hover:bg-light-surface-container-low"
                  >
                    <Download className="w-4 h-4" />
                    <span>Invoice PDF</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => { setCartOpen(false); navigate('orders'); }}
                  className="w-full py-2.5 rounded bg-light-primary text-white font-label text-label-md"
                >
                  View order in Admin
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search Modal */}
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title={`Search ${activeStore.name}`}>
        <input
          type="search"
          autoFocus
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search products..."
          className="w-full rounded border border-light-outline-variant px-3 py-2 text-body-md"
        />
      </Modal>

      {/* Wishlist Modal */}
      <Modal open={wishlistOpen} onClose={() => setWishlistOpen(false)} title={`Wishlist (${wishlist.length})`}>
        {wishlist.length === 0 ? (
          <p className="text-body-sm text-light-outline">Save items using the heart icon.</p>
        ) : (
          <div className="divide-y divide-light-outline-variant">
            {wishlist.map((id) => {
              const prod = products.find((p) => p.id === id);
              if (!prod) return null;
              return (
                <div key={id} className="py-3 flex items-center justify-between gap-3">
                  <span className="font-label text-label-md">{prod.title}</span>
                  <button
                    type="button"
                    onClick={() => { addToCart(prod.id); setWishlistOpen(false); setCartOpen(true); }}
                    className="px-3 py-1 rounded bg-light-primary text-white text-label-sm"
                  >
                    Move to bag
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Order Tracking Modal */}
      <Modal open={trackingOpen} onClose={() => setTrackingOpen(false)} title="Track your order">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <PackageSearch className="w-4 h-4 text-light-primary" />
            <input
              type="text"
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              placeholder="Enter Order ID e.g. #SL-4821"
              className="flex-1 rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
            />
          </div>
          {trackedOrder ? (
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-4 text-body-sm flex flex-col gap-2">
              <div className="flex justify-between">
                <span className="font-mono font-semibold text-light-primary">{trackedOrder.id}</span>
                <span className={`px-2 py-0.5 rounded-full text-label-sm ${statusBadgeClass(trackedOrder.status)}`}>
                  {trackedOrder.status}
                </span>
              </div>
              <p>Payment: {trackedOrder.paymentProvider.toUpperCase()} ({trackedOrder.paymentStatus})</p>
              <p>Total: <strong className="tabular-nums">{formatMoney(trackedOrder.total, { decimals: 2 })}</strong></p>
              {trackedOrder.trackingNumber && <p>Courier: {trackedOrder.courier} · {trackedOrder.trackingNumber}</p>}
              <div className="flex items-center gap-2 pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    printOrderInvoice(trackedOrder, activeStore, displayCurrency);
                    showToast(`Opened print view for ${trackedOrder.id}`);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded border border-light-outline-variant bg-light-surface text-label-sm hover:border-light-primary hover:text-light-primary"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadOrderInvoicePdf(trackedOrder, activeStore, displayCurrency);
                    showToast(`Downloaded PDF invoice for ${trackedOrder.id}`);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded bg-light-primary text-white text-label-sm hover:opacity-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          ) : trackingQuery.trim() ? (
            <p className="text-body-sm text-light-outline">No order matched &ldquo;{trackingQuery}&rdquo;.</p>
          ) : null}
        </div>
      </Modal>

      {/* Product Details Modal */}
      <Modal open={Boolean(selectedProduct)} onClose={() => setSelectedProduct(null)} title={selectedProduct?.title || ''} maxWidthClass="max-w-2xl">
        {selectedProduct && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <SafeImage src={selectedProduct.image} alt={selectedProduct.title} className="w-full h-64 object-cover rounded" fallbackLabel={selectedProduct.title} />
            <div className="flex flex-col gap-3">
              <p className="font-headline text-headline-lg tabular-nums">{formatMoney(selectedProduct.salePrice ?? selectedProduct.price, { decimals: 2 })}</p>
              <p className="text-body-sm text-light-on-surface-variant">{selectedProduct.description}</p>
              {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                <select
                  value={selectedVariant}
                  onChange={(e) => setSelectedVariant(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-1.5 text-body-sm bg-light-surface"
                >
                  {selectedProduct.variants.map((v) => {
                    const label = `${v.size} / ${v.color}`;
                    return <option key={v.id} value={label}>{label} ({v.stock} left)</option>;
                  })}
                </select>
              )}
              <div className="mt-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(selectedProduct.id, 1, selectedVariant || undefined);
                    setSelectedProduct(null);
                    setCartOpen(true);
                  }}
                  style={{ backgroundColor: accent }}
                  className="flex-1 py-2.5 rounded text-white font-label text-label-md"
                >
                  Add to bag
                </button>
                <button
                  type="button"
                  onClick={() => setShareProduct(selectedProduct)}
                  className="px-3.5 py-2.5 rounded border border-light-outline-variant font-label text-label-sm inline-flex items-center gap-1.5 hover:border-light-primary"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Storefront CMS Policy Page Modal */}
      <Modal open={Boolean(activePage)} onClose={() => setActivePage(null)} title={activePage?.title || ''}>
        <p className="text-body-md text-light-on-surface-variant leading-relaxed whitespace-pre-wrap">
          {activePage?.body}
        </p>
      </Modal>

      {/* Customer Login / Create Account Modal */}
      <Modal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={signedInCustomer ? 'Your Shopper Account' : 'Customer Account'}
        subtitle={activeStore.name}
      >
        {signedInCustomer || authUser ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-md bg-light-surface-container border border-lavender-border p-4 flex flex-col gap-1">
              <p className="font-label text-label-sm text-light-on-primary-container uppercase tracking-wider">
                Signed in
              </p>
              <p className="font-title text-title-md text-light-on-surface">
                {signedInCustomer?.name || authUser?.displayName || 'Customer'}
              </p>
              <p className="text-body-sm text-light-on-surface-variant">
                {signedInCustomer?.email || authUser?.email}
              </p>
              {signedInCustomer?.location && (
                <p className="text-[12px] text-light-outline">{signedInCustomer.location}</p>
              )}
            </div>
            {acctNotice && (
              <div className="rounded-md bg-amber-50 border border-amber-200 p-2.5 text-[12px] text-amber-900">
                {acctNotice}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                setTrackingOpen(true);
              }}
              className="w-full py-2 rounded border border-light-outline-variant font-label text-label-md hover:border-light-primary"
            >
              Track My Orders
            </button>
            <button
              type="button"
              onClick={async () => {
                setSignedInCustomer(null);
                setAcctNotice(null);
                if (authUser) await signOutUser();
                showToast('Signed out of customer account', 'info');
              }}
              className="w-full py-2 rounded border border-red-200 text-red-700 font-label text-label-md hover:bg-red-50"
            >
              Sign out
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <button
                type="button"
                onClick={() => { setAccountTab('login'); setAcctError(null); setAcctNotice(null); }}
                className={`py-1.5 rounded font-label text-label-md ${
                  accountTab === 'login'
                    ? 'bg-light-surface shadow-sm border border-light-outline-variant text-light-on-surface'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAccountTab('register'); setAcctError(null); setAcctNotice(null); }}
                className={`py-1.5 rounded font-label text-label-md ${
                  accountTab === 'register'
                    ? 'bg-light-surface shadow-sm border border-light-outline-variant text-light-on-surface'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Create Account
              </button>
            </div>

            {accountTab === 'login' ? (
              <form onSubmit={handleCustomerLogin} className="flex flex-col gap-3">
                <input
                  type="email"
                  required
                  value={acctEmail}
                  onChange={(e) => setAcctEmail(e.target.value)}
                  placeholder="Email address"
                  className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
                <input
                  type="password"
                  required
                  value={acctPassword}
                  onChange={(e) => setAcctPassword(e.target.value)}
                  placeholder="Password"
                  className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
                {acctError && (
                  <p className="rounded bg-red-50 border border-red-200 p-2 text-[12px] text-red-900">
                    {acctError}
                  </p>
                )}
                {acctNotice && (
                  <p className="rounded bg-amber-50 border border-amber-200 p-2 text-[12px] text-amber-900">
                    {acctNotice}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={acctBusy}
                  className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-md hover:opacity-95 disabled:opacity-60"
                >
                  {acctBusy ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCustomerRegister} className="flex flex-col gap-3">
                <input
                  type="text"
                  required
                  value={acctName}
                  onChange={(e) => setAcctName(e.target.value)}
                  placeholder="Full name"
                  className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={acctEmail}
                  onChange={(e) => setAcctEmail(e.target.value)}
                  placeholder="Email address"
                  className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
                <input
                  type="text"
                  value={acctLocation}
                  onChange={(e) => setAcctLocation(e.target.value)}
                  placeholder={`City, ${activeStore.country} (e.g. ${countryCities.slice(0, 2).join(' / ')})`}
                  className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={acctPassword}
                    onChange={(e) => setAcctPassword(e.target.value)}
                    placeholder="Password (8+)"
                    className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={acctConfirm}
                    onChange={(e) => setAcctConfirm(e.target.value)}
                    placeholder="Confirm"
                    className="rounded-md border border-light-outline-variant px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                  />
                </div>
                {acctError && (
                  <p className="rounded bg-red-50 border border-red-200 p-2 text-[12px] text-red-900">
                    {acctError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={acctBusy}
                  className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-md hover:opacity-95 disabled:opacity-60"
                >
                  {acctBusy ? 'Creating account...' : 'Create Customer Account'}
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-light-outline-variant flex flex-col gap-2">
          <p className="text-[11px] uppercase tracking-wider text-light-outline text-center">
            Shop Owners & Merchants
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => { setAccountOpen(false); navigate('shop-login'); }}
              className="py-2 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary"
            >
              Shop Login
            </button>
            <button
              type="button"
              onClick={() => { setAccountOpen(false); navigate('shop-register'); }}
              className="py-2 rounded bg-dark-navy text-white font-label text-label-sm hover:opacity-95"
            >
              Register Your Shop
            </button>
          </div>
          <button
            type="button"
            onClick={() => { setAccountOpen(false); navigate('dashboard'); }}
            className="w-full py-1.5 text-[12px] font-label text-light-primary hover:underline"
          >
            Open Merchant Dashboard
          </button>
        </div>
      </Modal>

      <SocialShareModal
        product={shareProduct}
        onClose={() => setShareProduct(null)}
      />
    </div>
  );
}
