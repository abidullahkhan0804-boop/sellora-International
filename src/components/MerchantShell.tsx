import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  ChevronDown,
  ChevronsUpDown,
  CreditCard,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Link2,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Palette,
  PanelLeft,
  ReceiptText,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Truck,
  UserCog,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useSellora } from '../context/SelloraContext';
import { CurrencySelect } from './CurrencySelect';
import type { AppRoute } from '../types';

interface MerchantShellProps {
  activeRoute: AppRoute;
  children: ReactNode;
}

interface NavItem {
  route: AppRoute;
  label: string;
  icon: typeof BarChart3;
  badge?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Core',
    items: [
      { route: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { route: 'orders', label: 'Orders', icon: ReceiptText, badge: true },
      { route: 'products', label: 'Products', icon: Package },
      { route: 'collections', label: 'Collections', icon: FolderKanban },
      { route: 'inventory', label: 'Inventory', icon: Warehouse },
      { route: 'customers', label: 'Customers', icon: Users },
    ],
  },
  {
    title: 'Online Store',
    items: [
      { route: 'builder', label: 'Store Builder', icon: Store },
      { route: 'themes', label: 'Theme Library', icon: Palette },
      { route: 'pages', label: 'Pages', icon: FileText },
      { route: 'navigation', label: 'Navigation', icon: Link2 },
    ],
  },
  {
    title: 'Growth & Ops',
    items: [
      { route: 'discounts', label: 'Discounts', icon: Tag },
      { route: 'marketing', label: 'Marketing', icon: Megaphone },
      { route: 'analytics', label: 'Analytics', icon: BarChart3 },
      { route: 'payments', label: 'Payments', icon: CreditCard },
      { route: 'shipping', label: 'Shipping', icon: Truck },
      { route: 'dropshipping', label: 'Dropshipping', icon: RefreshCw },
      { route: 'domains', label: 'Domains', icon: Globe },
    ],
  },
  {
    title: 'System',
    items: [
      { route: 'staff', label: 'Staff', icon: UserCog },
      { route: 'subscription', label: 'Subscription', icon: Sparkles },
      { route: 'settings', label: 'Settings', icon: Settings },
      { route: 'support', label: 'Support', icon: HelpCircle },
    ],
  },
];

export function MerchantShell({ activeRoute, children }: MerchantShellProps) {
  const {
    navigate,
    stores,
    activeStore,
    setActiveStoreId,
    globalSearch,
    setGlobalSearch,
    unfulfilledCount,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    authUser,
    isSuperAdmin,
    signOutUser,
    displayCurrency,
    setDisplayCurrency,
  } = useSellora();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setStoreMenuOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (target: AppRoute) => {
    setMobileNavOpen(false);
    navigate(target);
  };

  const userDisplayName = authUser?.displayName || 'Maya Lin';
  const userEmail = authUser?.email || activeStore.ownerEmail;
  const userInitials = userDisplayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarNav = (isCollapsed: boolean) => (
    <nav aria-label="Merchant admin" className="p-3 flex flex-col gap-4 overflow-y-auto flex-1">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="flex flex-col gap-0.5">
          {!isCollapsed && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-light-outline">
              {group.title}
            </p>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavClick(item.route)}
                aria-current={isActive ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded font-label text-label-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-light-surface-container text-light-on-primary-container font-semibold'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-light-primary' : ''}`}
                    aria-hidden="true"
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && item.badge && unfulfilledCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-light-surface-container text-light-on-primary-container font-label text-[10px] tabular-nums">
                    {unfulfilledCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}

      <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => handleNavClick('storefront')}
          title={isCollapsed ? 'Live storefront' : undefined}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span className="truncate">Live storefront</span>}
        </button>
        <button
          type="button"
          onClick={() => handleNavClick('mobile')}
          title={isCollapsed ? 'Mobile dashboard' : undefined}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span className="truncate">Mobile view</span>}
        </button>
        <button
          type="button"
          onClick={() => handleNavClick('super-admin')}
          title={isCollapsed ? 'Super Admin' : undefined}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded font-label text-label-md text-light-primary hover:bg-light-surface-container transition-colors whitespace-nowrap"
        >
          <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!isCollapsed && (
            <span className="truncate">{isSuperAdmin ? 'Super Admin' : 'Admin Console'}</span>
          )}
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-light-background text-light-on-surface font-body antialiased flex">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden md:flex h-screen sticky top-0 shrink-0 bg-light-surface border-r border-light-outline-variant flex-col transition-[width] duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="h-16 px-4 border-b border-light-outline-variant flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 overflow-hidden text-left"
            title="Back to SELLORA Homepage"
          >
            <span className="w-8 h-8 shrink-0 rounded bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-md">
              S
            </span>
            {!collapsed && (
              <span className="font-headline text-title-md text-light-on-surface whitespace-nowrap">
                SELLORA
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
          >
            <PanelLeft className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>

        {renderSidebarNav(collapsed)}

        {!collapsed && (
          <div className="p-3 border-t border-light-outline-variant shrink-0">
            <button
              type="button"
              onClick={() => navigate('subscription')}
              className="w-full text-left rounded-md bg-light-surface-container p-2.5 border border-lavender-border flex flex-col gap-1 hover:border-light-primary transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-primary-container capitalize">
                  {activeStore.planId} plan · {activeStore.status}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeStore.status === 'Suspended' ? 'bg-light-error' : 'bg-light-success'
                  }`}
                />
              </div>
              <p className="font-body text-[11px] text-light-on-surface-variant truncate">
                {activeStore.domain}
              </p>
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden bg-dark-navy/50"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-64 h-full bg-light-surface border-r border-light-outline-variant flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-light-outline-variant flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => handleNavClick('home')}
                className="flex items-center gap-2.5"
              >
                <span className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-md">
                  S
                </span>
                <span className="font-headline text-title-md text-light-on-surface">SELLORA</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderSidebarNav(false)}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 min-h-16 py-2 bg-light-surface border-b border-light-outline-variant px-gutter-lg flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="relative flex items-center w-full max-w-md min-w-0">
              <Search
                className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                aria-label="Global search"
                placeholder="Search orders, products, customers..."
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-low pl-9 pr-3 py-1.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:bg-light-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </div>
          </div>

          <div ref={dropdownRef} className="flex items-center gap-gutter-sm shrink-0 relative">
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
              onClick={() => navigate('storefront')}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-light-primary" />
              <span>Preview store</span>
            </button>

            {/* Store Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setStoreMenuOpen((o) => !o);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-label-lg text-light-on-surface whitespace-nowrap"
              >
                <span className="w-2 h-2 rounded-full bg-light-success" />
                <span className="hidden sm:inline">{activeStore.name}</span>
                <ChevronsUpDown className="w-4 h-4 text-light-outline" aria-hidden="true" />
              </button>
              {storeMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-md bg-light-surface border border-light-outline-variant shadow-lg py-1.5 z-30">
                  <div className="px-3 py-1.5 flex items-center justify-between">
                    <p className="font-label text-label-sm text-light-outline">Switch store</p>
                    <button
                      type="button"
                      onClick={() => {
                        setStoreMenuOpen(false);
                        navigate('onboarding');
                      }}
                      className="text-label-sm text-light-primary hover:underline"
                    >
                      + New store
                    </button>
                  </div>
                  {stores.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveStoreId(s.id);
                        setStoreMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-light-surface-container-low ${
                        s.id === activeStore.id ? 'bg-light-surface-container' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-light-on-surface truncate">
                          {s.name}
                        </p>
                        <p className="font-body text-[11px] text-light-on-surface-variant truncate">
                          {s.domain}
                        </p>
                      </div>
                      {s.id === activeStore.id && (
                        <span className="w-2 h-2 rounded-full bg-light-primary shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Icon */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setStoreMenuOpen(false);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              >
                <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-primary" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-md bg-light-surface border border-light-outline-variant shadow-lg overflow-hidden z-30">
                  <div className="px-4 py-3 border-b border-light-outline-variant flex items-center justify-between">
                    <span className="font-title text-title-md text-light-on-surface">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="font-label text-label-md text-light-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-light-outline-variant max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate(n.route);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-light-surface-container-low transition-colors ${
                          !n.read ? 'bg-light-surface-container/50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-light-on-surface">
                            {n.title}
                          </span>
                          <span className="font-body text-body-sm text-light-outline shrink-0">
                            {n.time}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                          {n.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setStoreMenuOpen(false);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md flex items-center justify-center">
                  {userInitials}
                </span>
                <span className="font-label text-label-lg text-light-on-surface hidden sm:inline">
                  {userDisplayName}
                </span>
                <ChevronDown className="w-4 h-4 text-light-outline" aria-hidden="true" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-md bg-light-surface border border-light-outline-variant shadow-lg py-1.5 z-30">
                  <div className="px-3 py-2 border-b border-light-outline-variant">
                    <p className="font-label text-label-md text-light-on-surface truncate">
                      {userDisplayName}
                    </p>
                    <p className="font-body text-[11px] text-light-on-surface-variant truncate">
                      {userEmail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('super-admin');
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-md text-light-on-surface hover:bg-light-surface-container-low"
                  >
                    <Shield className="w-4 h-4 text-light-primary" />
                    <span>Super Admin console</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('home');
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-md text-light-on-surface hover:bg-light-surface-container-low"
                  >
                    <Globe className="w-4 h-4 text-light-outline" />
                    <span>Marketing homepage</span>
                  </button>
                  {authUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        void signOutUser();
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-md text-light-error hover:bg-light-surface-container-low"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('login');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-md text-light-primary hover:bg-light-surface-container-low"
                    >
                      <Users className="w-4 h-4" />
                      <span>Sign in with Google</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="p-gutter-lg flex flex-col gap-gutter-lg">{children}</main>
      </div>
    </div>
  );
}
