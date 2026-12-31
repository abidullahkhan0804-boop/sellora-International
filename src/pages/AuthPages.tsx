import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LayoutDashboard,
  Mail,
  MapPin,
  Palette,
  Phone,
  ShieldCheck,
  Sparkles,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { CurrencySelect } from '../components/CurrencySelect';
import { THEME_TIER_META, getThemeTier } from '../data/seedData';
import type { PlanId, StoreProfile } from '../types';

const CATEGORIES = [
  'Fashion & Apparel',
  'Home & Living',
  'Electronics & Tech',
  'Beauty & Skincare',
  'Jewelry & Accessories',
  'Specialty Food & Coffee',
  'Health & Wellness',
  'Kids & Toys',
  'Sports & Outdoor',
  'Digital Products & Services',
];

function slugifySubdomain(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function AuthLayout({
  title,
  subtitle,
  wide = false,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  wide?: boolean;
  badge?: string;
  children: React.ReactNode;
}) {
  const { navigate } = useSellora();

  return (
    <div className="min-h-screen bg-light-background text-light-on-surface font-body flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div
        className={`${
          wide ? 'lg:w-[34%] xl:w-[36%]' : 'lg:w-[44%]'
        } bg-dark-navy text-dark-on-surface p-7 lg:p-12 flex flex-col justify-between relative overflow-hidden shrink-0`}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(109,40,217,0.45), transparent 55%), radial-gradient(circle at 80% 80%, rgba(139,92,246,0.3), transparent 50%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-md">
              S
            </span>
            <div>
              <span className="font-headline text-title-md tracking-tight block leading-none">
                SELLORA
              </span>
              <span className="text-[11px] text-dark-on-surface-variant tracking-wide">
                Build. Launch. Sell.
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-label-md text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        <div className="relative z-10 my-10 lg:my-0 flex flex-col gap-5">
          {badge && (
            <span className="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 border border-white/15 text-[11px] font-medium text-accent-lavender uppercase tracking-wider">
              <Store className="w-3.5 h-3.5" />
              {badge}
            </span>
          )}
          <h1 className="font-headline text-display-md text-white leading-tight">
            Multi-tenant commerce built for modern shops.
          </h1>
          <p className="text-body-md text-dark-on-surface-variant max-w-md">
            Register your online shop on a free .sellora.shop subdomain with COD, Bank Transfer,
            drag-and-drop themes, and isolated merchant dashboards.
          </p>
          <div className="grid grid-cols-1 gap-2.5 pt-2">
            {[
              '20 Original Free & Premium Storefront Themes',
              'Visual Drag-and-Drop Store Builder',
              'COD, Bank Transfer & Sandbox Payment Ready',
              'Dedicated Shop Dashboard & Live Storefront',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 rounded-md bg-white/5 border border-white/10 px-3.5 py-2.5 text-body-sm text-white/90"
              >
                <Check className="w-4 h-4 text-accent-lavender shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-body-sm text-dark-on-surface-variant flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <span>Tenant-isolated workspaces</span>
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <ShieldCheck className="w-4 h-4 text-accent-lavender" />
            <span>Secure Auth</span>
          </span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-start lg:items-center justify-center p-5 sm:p-8 lg:p-12 overflow-y-auto">
        <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} flex flex-col gap-5`}>
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-lg text-light-on-surface">{title}</h2>
            <p className="text-body-md text-light-on-surface-variant">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const {
    navigate,
    signInWithEmail,
    authUser,
    stores,
    setActiveStoreId,
    showToast,
  } = useSellora();

  const [loginMode, setLoginMode] = useState<'credentials' | 'directory'>('credentials');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [notice, setNotice] = useState<{ tone: 'error' | 'info' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const matchedShopByInput = useMemo(() => {
    const q = identifier.trim().toLowerCase();
    if (!q) return null;
    return (
      stores.find(
        (s) =>
          s.ownerEmail.toLowerCase() === q ||
          s.subdomain.toLowerCase() === q.replace('.sellora.shop', '') ||
          s.domain.toLowerCase() === q ||
          s.name.toLowerCase() === q,
      ) || null
    );
  }, [identifier, stores]);

  const handleCredentialsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId || !password.trim()) {
      setNotice({ tone: 'error', text: 'Please enter your shop email or subdomain and password.' });
      return;
    }

    const emailToAuth = cleanId.includes('@')
      ? cleanId
      : matchedShopByInput?.ownerEmail || '';

    if (matchedShopByInput) {
      setActiveStoreId(matchedShopByInput.id);
    }

    if (!emailToAuth) {
      setNotice({
        tone: 'error',
        text: 'No registered shop matches that subdomain. Enter your registered shop email or register a new shop.',
      });
      return;
    }

    setBusy(true);
    setNotice(null);
    const res = await signInWithEmail(emailToAuth, password);
    setBusy(false);

    if (res.ok) {
      navigate('dashboard');
      return;
    }

    if (res.code === 'auth/operation-not-allowed') {
      setNotice({
        tone: 'info',
        text: matchedShopByInput
          ? `Found shop "${matchedShopByInput.name}". Email/Password sign-in is not yet enabled in Firebase Console — click "Open ${matchedShopByInput.name}" below to enter your workspace directly.`
          : 'Email/Password sign-in is not yet enabled in Firebase Console. Pick a registered shop under "Registered Shops" to enter directly.',
      });
      return;
    }

    setNotice({
      tone: 'error',
      text: res.message || 'Unable to sign in with those credentials. Please check and try again.',
    });
  };

  const handleOpenShopDirect = (shop: StoreProfile) => {
    if (shop.status === 'Suspended') {
      showToast(`${shop.name} is currently suspended by Super Admin.`, 'info');
      return;
    }
    setActiveStoreId(shop.id);
    showToast(`Opened ${shop.name} (${shop.domain})`);
    navigate('dashboard');
  };

  return (
    <AuthLayout
      badge="Shop Owner Portal"
      title="Shop Login"
      subtitle="Sign in with your registered shop email or .sellora.shop subdomain."
    >
      {authUser && (
        <div className="rounded-md bg-light-surface-container border border-lavender-border p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-on-primary-container truncate">
              Signed in as {authUser.displayName || authUser.email}
            </p>
            <p className="text-body-sm text-light-on-surface-variant">
              Continue straight to your shop dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-3 py-1.5 rounded bg-light-primary text-white font-label text-label-md shrink-0"
          >
            Open
          </button>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
        <button
          type="button"
          onClick={() => setLoginMode('credentials')}
          className={`py-2 rounded text-label-md font-label transition-colors ${
            loginMode === 'credentials'
              ? 'bg-light-surface text-light-on-surface shadow-sm border border-light-outline-variant'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Email / Subdomain
        </button>
        <button
          type="button"
          onClick={() => setLoginMode('directory')}
          className={`py-2 rounded text-label-md font-label transition-colors ${
            loginMode === 'directory'
              ? 'bg-light-surface text-light-on-surface shadow-sm border border-light-outline-variant'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Registered Shops ({stores.length})
        </button>
      </div>

      {loginMode === 'credentials' ? (
        <>
          <form onSubmit={handleCredentialsSubmit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">
                Shop Email or Subdomain
              </span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="owner@yourshop.com or yourshop.sellora.shop"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
              {matchedShopByInput && (
                <span className="text-[12px] text-light-success inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Matched shop: <strong>{matchedShopByInput.name}</strong> ({matchedShopByInput.domain})
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface">Password</span>
                <button
                  type="button"
                  onClick={() => navigate('reset-password')}
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 pr-10 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-light-outline hover:text-light-on-surface"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] text-light-on-surface-variant">
                Target shop workspace (optional)
              </span>
              <select
                value={selectedShopId}
                onChange={(e) => {
                  setSelectedShopId(e.target.value);
                  const found = stores.find((s) => s.id === e.target.value);
                  if (found && !identifier) setIdentifier(found.ownerEmail);
                }}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
              >
                <option value="">Auto-detect from email / subdomain</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.domain}
                  </option>
                ))}
              </select>
            </label>

            {notice && (
              <div
                className={`rounded-md p-3 text-body-sm flex items-start gap-2 border ${
                  notice.tone === 'error'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : notice.tone === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notice.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {busy ? 'Signing in...' : 'Sign in to Shop Dashboard'}
            </button>

            {matchedShopByInput && (
              <button
                type="button"
                onClick={() => handleOpenShopDirect(matchedShopByInput)}
                className="w-full py-2 rounded-md border border-lavender-border bg-light-surface-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary-container/50 inline-flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Open {matchedShopByInput.name} Workspace</span>
              </button>
            )}
          </form>
        </>
      ) : (
        <div className="flex flex-col gap-2.5 max-h-[360px] overflow-y-auto pr-1">
          <p className="text-body-sm text-light-on-surface-variant">
            Select a registered shop below to open its merchant dashboard or view its storefront.
          </p>
          {stores.map((shop) => (
            <div
              key={shop.id}
              className="rounded-md border border-light-outline-variant bg-light-surface p-3.5 flex flex-col gap-2.5 hover:border-light-primary/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-title text-title-md text-light-on-surface truncate">
                    {shop.name}
                  </p>
                  <p className="font-mono text-mono-sm text-light-primary truncate">
                    {shop.domain}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant truncate mt-0.5">
                    {shop.ownerName ? `${shop.ownerName} · ` : ''}
                    {shop.ownerEmail}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                    shop.status === 'Suspended'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-light-success-container text-light-on-success-container'
                  }`}
                >
                  {shop.status}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenShopDirect(shop)}
                  className="flex-1 py-1.5 px-3 rounded bg-light-primary text-white font-label text-label-sm hover:opacity-95"
                >
                  Open Shop Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStoreId(shop.id);
                    navigate('storefront');
                  }}
                  className="py-1.5 px-3 rounded border border-light-outline-variant text-label-sm font-label hover:border-light-primary inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Storefront
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2 text-center">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="w-full py-2.5 rounded-md border border-lavender-border bg-light-surface-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary-container/50 transition-colors flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>Explore Active Demo Shop Workspace</span>
        </button>

        <p className="text-body-sm text-light-on-surface-variant">
          Want to open a new shop?{' '}
          <button
            type="button"
            onClick={() => navigate('shop-register')}
            className="font-label text-light-primary hover:underline"
          >
            Register your shop (Free — $0 fee)
          </button>
        </p>
      </div>
    </AuthLayout>
  );
}

export function SignupPage() {
  const {
    navigate,
    signInWithGoogle,
    signUpWithEmail,
    createStoreOnboarding,
    stores,
    themes,
    plans,
    launchCountries,
    authUser,
    formatMoney,
    showToast,
  } = useSellora();

  const liveCountries = useMemo(
    () => launchCountries.filter((c) => c.status !== 'offline'),
    [launchCountries],
  );
  const defaultLaunchCountry = liveCountries[0] || launchCountries[0];

  const [ownerName, setOwnerName] = useState(authUser?.displayName || '');
  const [ownerEmail, setOwnerEmail] = useState(authUser?.email || '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [shopName, setShopName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [country, setCountry] = useState(defaultLaunchCountry?.name || 'Pakistan');
  const [city, setCity] = useState(defaultLaunchCountry?.cities[0] || 'Karachi');
  const [currency, setCurrency] = useState(defaultLaunchCountry?.currency || 'PKR');
  const [address, setAddress] = useState('');

  const [planId, setPlanId] = useState<PlanId>('business');
  const [themeId, setThemeId] = useState(themes[0]?.id || 'atelier-home');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [registeredShop, setRegisteredShop] = useState<StoreProfile | null>(null);

  const activeCountryObj =
    launchCountries.find((c) => c.name === country) || defaultLaunchCountry;
  const computedSubdomain = slugifySubdomain(subdomain || shopName) || 'my-shop';
  const isSubdomainTaken = useMemo(
    () => stores.some((s) => s.subdomain.toLowerCase() === computedSubdomain),
    [stores, computedSubdomain],
  );

  const handleGoogleFill = async () => {
    setBusy(true);
    setErrorMsg(null);
    const user = await signInWithGoogle();
    setBusy(false);
    if (user) {
      if (user.displayName && !ownerName) setOwnerName(user.displayName);
      if (user.email) setOwnerEmail(user.email);
      showToast('Google account connected — complete your shop details below.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setAuthNotice(null);

    if (!ownerName.trim() || !shopName.trim() || !ownerEmail.trim() || !phone.trim()) {
      setErrorMsg('Please fill in Owner Name, Shop Name, Phone/WhatsApp, and Business Email.');
      return;
    }

    if (!authUser) {
      if (password.length < 8) {
        setErrorMsg('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Password and Confirm Password do not match.');
        return;
      }
    }

    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms of Service and Merchant Agreement to register.');
      return;
    }

    setBusy(true);
    let emailNotice: string | null = null;

    if (!authUser && password) {
      const authRes = await signUpWithEmail(ownerName.trim(), ownerEmail.trim(), password);
      if (!authRes.ok) {
        if (authRes.code === 'auth/operation-not-allowed') {
          emailNotice =
            'Your shop workspace has been registered! Direct Email/Password login requires enabling Email/Password in Firebase Console — until then, sign in with Google or open your shop directly from Shop Login.';
        } else if (authRes.code === 'auth/email-already-in-use') {
          emailNotice =
            'That email already has an auth account, so we created your new shop workspace linked to it.';
        } else {
          setBusy(false);
          setErrorMsg(authRes.message || 'Could not create auth account. Please verify your email and password.');
          return;
        }
      }
    }

    const created = createStoreOnboarding({
      name: shopName.trim(),
      subdomain: computedSubdomain,
      category,
      country,
      city: city.trim(),
      address: address.trim(),
      currency,
      themeId,
      ownerName: ownerName.trim(),
      ownerEmail: ownerEmail.trim(),
      phone: phone.trim(),
      planId,
    });

    setBusy(false);
    setAuthNotice(emailNotice);
    setRegisteredShop(created);
  };

  if (registeredShop) {
    return (
      <AuthLayout
        badge="Registration Complete"
        title="Your shop is live!"
        subtitle="Your independent storefront, subdomain, and merchant workspace are ready."
      >
        <div className="rounded-lg border border-light-success/40 bg-light-surface p-5 flex flex-col gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </span>
            <div>
              <h3 className="font-headline text-title-lg text-light-on-surface">
                {registeredShop.name}
              </h3>
              <p className="font-mono text-mono-sm text-light-primary">{registeredShop.domain}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-md bg-light-surface-container-low border border-light-outline-variant p-3.5 text-body-sm">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-light-outline block">Owner</span>
              <span className="font-label text-label-md">{registeredShop.ownerName}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-light-outline block">Phone</span>
              <span className="font-label text-label-md">{registeredShop.phone}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-light-outline block">Location</span>
              <span className="font-label text-label-md">
                {registeredShop.city ? `${registeredShop.city}, ` : ''}
                {registeredShop.country}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-light-outline block">Plan / Currency</span>
              <span className="font-label text-label-md capitalize">
                {registeredShop.planId} · {registeredShop.currency}
              </span>
            </div>
            <div className="col-span-2 pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
              <span className="text-[12px] text-light-on-surface-variant">
                Shop Registration Fee
              </span>
              <span className="font-label text-label-md text-emerald-700">
                FREE ($0 USD) · 3-Day Trial Active
              </span>
            </div>
          </div>

          {authNotice && (
            <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-body-sm text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Open Shop Dashboard</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate('storefront')}
                className="py-2 rounded-md border border-light-outline-variant font-label text-label-md hover:border-light-primary inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Live Storefront</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('builder')}
                className="py-2 rounded-md border border-lavender-border bg-light-surface-container text-light-on-primary-container font-label text-label-md inline-flex items-center justify-center gap-1.5"
              >
                <Palette className="w-4 h-4" />
                <span>Store Builder</span>
              </button>
            </div>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide
      badge="Shop Registration"
      title="Register Your Shop"
      subtitle="Create your merchant account, claim a unique .sellora.shop URL, and launch in minutes."
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleFill}
          className="flex-1 py-2.5 px-4 rounded-md border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          <Globe className="w-4 h-4 text-light-primary" />
          <span>{authUser ? `Connected: ${authUser.email}` : 'Auto-fill with Google Account'}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('shop-login')}
          className="py-2.5 px-4 rounded-md border border-lavender-border bg-light-surface-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary-container/50 whitespace-nowrap"
        >
          Already registered? Shop Login
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-lg bg-light-surface border border-light-outline-variant p-5 sm:p-6 flex flex-col gap-5 shadow-sm"
      >
        {/* Section 1: Owner Account */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
            <UserIcon className="w-4 h-4 text-light-primary" />
            <h3 className="font-title text-title-md text-light-on-surface">1. Owner Account Details</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Owner Full Name *</span>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
                className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Phone / WhatsApp *
              </span>
              <div className="relative">
                <Phone className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface pl-9 pr-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md text-light-on-surface">Business Email *</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="owner@yourshop.com"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface pl-9 pr-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>
            </label>
            {!authUser && (
              <>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Password *</span>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3 pr-9 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-outline hover:text-light-on-surface"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    Confirm Password *
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`rounded-md border bg-light-surface px-3 py-2 text-body-md focus:outline-none ${
                      confirmPassword && password !== confirmPassword
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary'
                    }`}
                  />
                </label>
              </>
            )}
          </div>
        </div>

        {/* Section 2: Shop Profile */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
            <Building2 className="w-4 h-4 text-light-primary" />
            <h3 className="font-title text-title-md text-light-on-surface">2. Shop Profile & Location</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Shop / Business Name *
              </span>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Atelier Studio / Northcraft Goods"
                className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Business Category *</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md text-light-on-surface">
                Unique Shop Subdomain *
              </span>
              <div className="flex items-stretch rounded-md border border-light-outline-variant overflow-hidden focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <input
                  type="text"
                  value={subdomain}
                  onChange={(e) => setSubdomain(e.target.value)}
                  placeholder={computedSubdomain}
                  className="flex-1 px-3 py-2 text-body-md focus:outline-none"
                />
                <span className="px-3 py-2 bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm flex items-center border-l border-light-outline-variant">
                  .sellora.shop
                </span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-mono text-light-outline">
                  Preview: https://{computedSubdomain}.sellora.shop
                </span>
                {isSubdomainTaken ? (
                  <span className="text-amber-700 font-medium">
                    Already taken — a unique suffix will be added automatically
                  </span>
                ) : (
                  <span className="text-light-success font-medium inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Available
                  </span>
                )}
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Country (Launch Rollout)</span>
              <select
                value={country}
                onChange={(e) => {
                  const match = launchCountries.find((c) => c.name === e.target.value);
                  if (!match || match.status === 'offline') return;
                  setCountry(e.target.value);
                  setCurrency(match.currency);
                  setCity(match.cities[0] || '');
                }}
                className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
              >
                {launchCountries.map((c) => (
                  <option key={c.code} value={c.name} disabled={c.status === 'offline'}>
                    {c.name}
                    {c.status === 'online'
                      ? ' (Live)'
                      : c.status === 'beta'
                        ? ' (Beta)'
                        : ' — Coming soon (Offline)'}
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-light-outline">
                Currently live: {liveCountries.map((c) => c.name).join(', ') || 'None'}. Admins can activate more countries in Super Admin &gt; Launch Countries.
              </span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">City</span>
                <input
                  type="text"
                  list="sellora-city-suggestions"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
                <datalist id="sellora-city-suggestions">
                  {(activeCountryObj?.cities || []).map((ct) => (
                    <option key={ct} value={ct} />
                  ))}
                </datalist>
              </label>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">Currency (all countries)</span>
                <CurrencySelect
                  value={currency}
                  onChange={setCurrency}
                  fullWidth
                  align="right"
                />
              </div>
            </div>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md text-light-on-surface">
                Shop / Warehouse Address <span className="text-light-outline font-normal">(optional)</span>
              </span>
              <div className="relative">
                <MapPin className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Plaza / Market, Sector"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface pl-9 pr-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
                />
              </div>
            </label>
          </div>
        </div>

        {/* Section 3: Plan & Theme */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
            <Palette className="w-4 h-4 text-light-primary" />
            <h3 className="font-title text-title-md text-light-on-surface">3. Plan & Starting Theme</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {plans.map((p) => {
              const selected = planId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanId(p.id)}
                  className={`rounded-md border p-2.5 text-left transition-colors ${
                    selected
                      ? 'border-light-primary bg-light-surface-container ring-1 ring-light-primary/25'
                      : 'border-light-outline-variant bg-light-surface hover:border-light-outline'
                  }`}
                >
                  <p className="font-label text-label-md text-light-on-surface">{p.name}</p>
                  {p.tagline && (
                    <p className="text-[10px] text-light-outline">{p.tagline}</p>
                  )}
                  <p className="font-headline text-title-md tabular-nums mt-0.5">
                    {formatMoney(p.monthlyPrice, Number.isInteger(p.monthlyPrice) ? undefined : { decimals: 1 })}
                    <span className="text-[11px] font-normal text-light-outline">/mo</span>
                  </p>
                  {p.promoPrice !== undefined && p.promoMonths !== undefined ? (
                    <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                      {formatMoney(p.promoPrice)}/mo x {p.promoMonths} mos
                    </p>
                  ) : (
                    <p className="text-[11px] text-light-outline font-medium mt-0.5">
                      {p.trialDays}-day free trial
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface">
              Starting Storefront Theme (Free or Pro {formatMoney(5)}–{formatMoney(30)})
            </span>
            <select
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md focus:border-light-primary focus:outline-none"
            >
              {themes.map((t) => {
                const tierLabel = THEME_TIER_META[getThemeTier(t)].label;
                return (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.categoryLabel} ({t.isPremium ? `${tierLabel} · ${formatMoney(t.price)}` : 'Free'})
                  </option>
                );
              })}
            </select>
          </label>

          {/* Free Shop Registration Summary */}
          <div className="rounded-md bg-emerald-50/70 border border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-body-sm">
            <div>
              <p className="font-label text-label-md text-emerald-900">
                Shop registration fee — FREE
              </p>
              <p className="text-[12px] text-emerald-800/80">
                No registration fee! Start with a 3-day free trial (Basic is $2/mo for 6 months, then $9.9/mo).
              </p>
            </div>
            <span className="font-headline text-title-lg text-emerald-700 tabular-nums whitespace-nowrap">
              {formatMoney(0, { decimals: 2 })}
              <span className="text-[11px] font-normal text-emerald-700/80 ml-1">(Free)</span>
            </span>
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-body-sm text-light-on-surface-variant cursor-pointer">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#6D28D9]"
          />
          <span>
            I agree to the Sellora Merchant Terms, multi-tenant data isolation policy, and
            understand that online payment gateways run in Sandbox mode until merchant keys are
            configured.
          </span>
        </label>

        {errorMsg && (
          <div className="rounded-md bg-red-50 border border-red-200 p-3 text-body-sm text-red-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-md bg-light-primary text-white font-label text-label-lg hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {busy ? 'Creating your shop...' : 'Register Shop (Free — $0 Fee)'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant pt-1">
          <span>
            Prefer the guided step-by-step setup?{' '}
            <button
              type="button"
              onClick={() => navigate('onboarding')}
              className="font-label text-light-primary hover:underline"
            >
              Open Setup Wizard
            </button>
          </span>
          <button
            type="button"
            onClick={() => navigate('shop-login')}
            className="font-label text-light-primary hover:underline"
          >
            Back to Shop Login
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const { navigate, sendResetEmail } = useSellora();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    const res = await sendResetEmail(email.trim());
    setBusy(false);

    if (res.ok) {
      setResult({
        ok: true,
        text: `If ${email.trim()} is registered with Email/Password auth, Firebase has sent a password reset link to your inbox.`,
      });
    } else if (res.code === 'auth/operation-not-allowed') {
      setResult({
        ok: true,
        text: 'Reset request noted. To send live reset emails, enable Email/Password inside Firebase Authentication Console. Accounts using Google Sign-In manage passwords directly through Google.',
      });
    } else {
      setResult({
        ok: false,
        text: res.message || 'Could not send reset email. Please verify your email address.',
      });
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      title="Reset your password"
      subtitle="Enter the business email linked to your Sellora shop."
    >
      {result && result.ok ? (
        <div className="rounded-md bg-light-surface-container border border-lavender-border p-5 flex flex-col gap-3">
          <div className="w-10 h-10 rounded-full bg-light-primary/10 text-light-primary flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <p className="font-title text-title-md text-light-on-surface">Reset link requested</p>
          <p className="text-body-sm text-light-on-surface-variant">{result.text}</p>
          <button
            type="button"
            onClick={() => navigate('shop-login')}
            className="mt-1 self-start px-4 py-2 rounded-md bg-light-primary text-white font-label text-label-md"
          >
            Return to Shop Login
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Shop Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@yourshop.com"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </label>
          {result && !result.ok && (
            <div className="rounded-md bg-red-50 border border-red-200 p-3 text-body-sm text-red-900">
              {result.text}
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg hover:opacity-95 disabled:opacity-60"
          >
            {busy ? 'Sending...' : 'Send reset instructions'}
          </button>
          <button
            type="button"
            onClick={() => navigate('shop-login')}
            className="text-label-md text-light-on-surface-variant hover:text-light-on-surface text-center"
          >
            Back to Shop Login
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export function OnboardingWizardPage() {
  const { themes, launchCountries, createStoreOnboarding, formatMoney, navigate } = useSellora();
  const liveCountries = useMemo(
    () => launchCountries.filter((c) => c.status !== 'offline'),
    [launchCountries],
  );
  const defaultLaunchCountry = liveCountries[0] || launchCountries[0];

  const [step, setStep] = useState(1);
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [country, setCountry] = useState(defaultLaunchCountry?.name || 'Pakistan');
  const [city, setCity] = useState(defaultLaunchCountry?.cities[0] || 'Karachi');
  const [currency, setCurrency] = useState(defaultLaunchCountry?.currency || 'PKR');
  const [selectedThemeId, setSelectedThemeId] = useState(themes[0]?.id || 'atelier-home');

  const computedSubdomain = slugifySubdomain(subdomain || storeName) || 'my-brand';

  const handleLaunch = () => {
    createStoreOnboarding({
      name: storeName.trim() || 'My Sellora Store',
      subdomain: computedSubdomain,
      category,
      country,
      city: city.trim() || undefined,
      currency,
      themeId: selectedThemeId,
      ownerName: ownerName.trim() || undefined,
      ownerEmail: ownerEmail.trim() || undefined,
      phone: phone.trim() || undefined,
    });
    navigate('dashboard');
  };

  return (
    <div className="min-h-screen bg-light-background text-light-on-surface font-body flex flex-col">
      <header className="h-16 bg-light-surface border-b border-light-outline-variant px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-2.5"
        >
          <span className="w-8 h-8 rounded bg-light-primary text-white flex items-center justify-center font-headline text-title-md">
            S
          </span>
          <span className="font-headline text-title-md">SELLORA Setup</span>
        </button>
        <div className="flex items-center gap-3 text-label-md text-light-on-surface-variant">
          <span className="tabular-nums">Step {step} of 3</span>
          <button
            type="button"
            onClick={() => navigate('shop-register')}
            className="text-light-primary hover:underline hidden sm:inline"
          >
            Full registration form
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="text-light-on-surface hover:underline"
          >
            Skip
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center p-6 sm:p-10">
        <div className="w-full max-w-3xl flex flex-col gap-6">
          <div className="grid grid-cols-3 gap-3">
            {[
              { n: 1, label: 'Store details', icon: Store },
              { n: 2, label: 'Choose theme', icon: Palette },
              { n: 3, label: 'Subdomain & launch', icon: Globe },
            ].map((item) => {
              const Icon = item.icon;
              const done = step > item.n;
              const active = step === item.n;
              return (
                <div
                  key={item.n}
                  className={`rounded-md border px-4 py-3 flex items-center gap-3 ${
                    active
                      ? 'bg-light-surface-container border-light-primary text-light-on-primary-container'
                      : done
                        ? 'bg-light-surface border-light-success text-light-on-surface'
                        : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-light-success text-white'
                        : active
                          ? 'bg-light-primary text-white'
                          : 'bg-light-surface-container-low text-light-outline'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                  </span>
                  <span className="font-label text-label-md hidden sm:inline">{item.label}</span>
                </div>
              );
            })}
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 sm:p-8 flex flex-col gap-6">
            {step === 1 && (
              <>
                <div>
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Tell us about your store
                  </h1>
                  <p className="text-body-md text-light-on-surface-variant mt-1">
                    We will configure your catalog defaults, currency, and shipping presets.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className="font-label text-label-md">Store name</span>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="e.g. Indus Craft House"
                      className="rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md">Owner name</span>
                    <input
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Bilal Ahmed"
                      className="rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md focus:border-light-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md">Phone / WhatsApp</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 0000000"
                      className="rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md focus:border-light-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md">Business email</span>
                    <input
                      type="email"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="owner@yourshop.com"
                      className="rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md focus:border-light-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md">Business category</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md bg-light-surface focus:border-light-primary focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md">Country (Launch Rollout)</span>
                    <select
                      value={country}
                      onChange={(e) => {
                        const match = launchCountries.find((c) => c.name === e.target.value);
                        if (!match || match.status === 'offline') return;
                        setCountry(e.target.value);
                        setCurrency(match.currency);
                        setCity(match.cities[0] || '');
                      }}
                      className="rounded-md border border-light-outline-variant px-3.5 py-2.5 text-body-md bg-light-surface focus:border-light-primary focus:outline-none"
                    >
                      {launchCountries.map((c) => (
                        <option key={c.code} value={c.name} disabled={c.status === 'offline'}>
                          {c.name}
                          {c.status === 'online'
                            ? ' (Live)'
                            : c.status === 'beta'
                              ? ' (Beta)'
                              : ' — Coming soon'}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md">City</span>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="rounded-md border border-light-outline-variant px-3 py-2.5 text-body-md focus:border-light-primary focus:outline-none"
                      />
                    </label>
                    <div className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md">Currency (all countries)</span>
                      <CurrencySelect
                        value={currency}
                        onChange={setCurrency}
                        fullWidth
                        align="right"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg inline-flex items-center gap-2 hover:opacity-95"
                  >
                    <span>Next: Choose theme</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Select a starting theme
                  </h1>
                  <p className="text-body-md text-light-on-surface-variant mt-1">
                    Your 3-day free trial (then {formatMoney(1)}/mo for 3 months) includes both Free and Premium themes. You can switch anytime.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {themes.slice(0, 9).map((theme) => {
                    const selected = selectedThemeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setSelectedThemeId(theme.id)}
                        className={`text-left rounded-md border overflow-hidden transition-all ${
                          selected
                            ? 'border-light-primary ring-2 ring-light-primary/20'
                            : 'border-light-outline-variant hover:border-light-outline'
                        }`}
                      >
                        <div
                          className="h-24 p-3 flex flex-col justify-between"
                          style={{
                            background: `linear-gradient(135deg, ${theme.accentColor}22, ${theme.accentColor}44)`,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: theme.accentColor }}
                            />
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                theme.isPremium
                                  ? 'bg-dark-navy text-white'
                                  : 'bg-light-success/15 text-light-success'
                              }`}
                            >
                              {theme.isPremium ? `${THEME_TIER_META[getThemeTier(theme)].label} · ${formatMoney(theme.price)}` : 'Free'}
                            </span>
                          </div>
                          <span className="font-headline text-title-md text-light-on-surface truncate">
                            {theme.name}
                          </span>
                        </div>
                        <div className="p-3 bg-light-surface">
                          <p className="text-body-sm text-light-on-surface-variant line-clamp-2">
                            {theme.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-md border border-light-outline-variant font-label text-label-lg"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg inline-flex items-center gap-2 hover:opacity-95"
                  >
                    <span>Next: Claim subdomain</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Claim your unique subdomain
                  </h1>
                  <p className="text-body-md text-light-on-surface-variant mt-1">
                    You can connect a custom domain later in Dashboard &gt; Domains.
                  </p>
                </div>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md">Store subdomain</span>
                  <div className="flex items-stretch rounded-md border border-light-outline-variant overflow-hidden focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                    <input
                      type="text"
                      value={subdomain}
                      onChange={(e) => setSubdomain(e.target.value)}
                      placeholder={computedSubdomain}
                      className="flex-1 px-3.5 py-2.5 text-body-md focus:outline-none"
                    />
                    <span className="px-3.5 py-2.5 bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm flex items-center border-l border-light-outline-variant">
                      .sellora.shop
                    </span>
                  </div>
                </label>

                <div className="rounded-md bg-light-surface-container border border-lavender-border p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <p className="text-label-sm text-light-outline">STORE</p>
                    <p className="font-label text-label-lg mt-0.5 truncate">
                      {storeName.trim() || 'My Sellora Store'}
                    </p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-outline">CATEGORY</p>
                    <p className="font-label text-label-lg mt-0.5 truncate">{category}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-outline">REGION</p>
                    <p className="font-label text-label-lg mt-0.5">
                      {country} ({currency})
                    </p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-outline">URL</p>
                    <p className="font-mono text-mono-sm text-light-primary mt-0.5 truncate">
                      {computedSubdomain}.sellora.shop
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-4 pt-3 border-t border-lavender-border flex flex-wrap items-center justify-between gap-2 text-body-sm">
                    <span className="text-light-on-surface-variant">
                      Shop registration fee (3-day free trial included)
                    </span>
                    <span className="font-label text-label-md text-emerald-700">
                      FREE ($0 USD)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2 rounded-md border border-light-outline-variant font-label text-label-lg"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleLaunch}
                    className="px-6 py-2.5 rounded-md bg-light-primary text-white font-label text-label-lg inline-flex items-center gap-2 hover:opacity-95"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Launch store workspace</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
