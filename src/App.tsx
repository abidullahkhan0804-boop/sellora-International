import { SelloraProvider, useSellora } from './context/SelloraContext';
import { AddProductModal } from './components/AddProductModal';
import { SupportChatWidget } from './components/SupportChatWidget';
import { MarketingHomePage } from './pages/MarketingHomePage';
import {
  LoginPage,
  OnboardingWizardPage,
  ResetPasswordPage,
  SignupPage,
} from './pages/AuthPages';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';
import { ThemeMarketplacePage } from './pages/ThemeMarketplacePage';
import { StoreBuilderPage } from './pages/StoreBuilderPage';
import { CustomerStorefrontPage } from './pages/CustomerStorefrontPage';
import { MobileMerchantDashboardPage } from './pages/MobileMerchantDashboardPage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import {
  CustomersPage,
  InventoryPage,
  OrdersPage,
  ProductsPage,
  SettingsPage,
} from './pages/AdminSecondaryPages';
import {
  AnalyticsFullPage,
  CollectionsPage,
  DiscountsPage,
  MarketingPage,
  NavigationPage,
  PagesManagerPage,
} from './pages/MerchantContentPages';
import {
  DomainsPage,
  PaymentsPage,
  ShippingPage,
  StaffPage,
  SubscriptionPage,
  SupportPage,
} from './pages/MerchantOpsPages';
import { DropshippingPage } from './pages/DropshippingPage';

function SelloraRouter() {
  const { route } = useSellora();

  switch (route) {
    case 'login':
    case 'shop-login':
      return <LoginPage />;
    case 'signup':
    case 'shop-register':
      return <SignupPage />;
    case 'reset-password':
      return <ResetPasswordPage />;
    case 'onboarding':
      return <OnboardingWizardPage />;
    case 'dashboard':
      return <AnalyticsDashboardPage />;
    case 'orders':
      return <OrdersPage />;
    case 'products':
      return <ProductsPage />;
    case 'collections':
      return <CollectionsPage />;
    case 'inventory':
      return <InventoryPage />;
    case 'customers':
      return <CustomersPage />;
    case 'themes':
      return <ThemeMarketplacePage />;
    case 'builder':
      return <StoreBuilderPage />;
    case 'pages':
      return <PagesManagerPage />;
    case 'navigation':
      return <NavigationPage />;
    case 'discounts':
      return <DiscountsPage />;
    case 'marketing':
      return <MarketingPage />;
    case 'analytics':
      return <AnalyticsFullPage />;
    case 'payments':
      return <PaymentsPage />;
    case 'shipping':
      return <ShippingPage />;
    case 'dropshipping':
      return <DropshippingPage />;
    case 'domains':
      return <DomainsPage />;
    case 'staff':
      return <StaffPage />;
    case 'subscription':
      return <SubscriptionPage />;
    case 'settings':
      return <SettingsPage />;
    case 'support':
      return <SupportPage />;
    case 'storefront':
      return <CustomerStorefrontPage />;
    case 'mobile':
      return <MobileMerchantDashboardPage />;
    case 'super-admin':
      return <SuperAdminPage />;
    case 'home':
    default:
      return <MarketingHomePage />;
  }
}

export default function App() {
  return (
    <SelloraProvider>
      <SelloraRouter />
      <AddProductModal />
      <SupportChatWidget />
    </SelloraProvider>
  );
}
