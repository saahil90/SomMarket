import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { HomePage } from './components/shop/HomePage';
import { ShopPage } from './components/shop/ShopPage';
import { ProductDetailPage } from './components/shop/ProductDetailPage';
import { ComparePage } from './components/shop/ComparePage';
import { ContactPage } from './components/shop/ContactPage';
import { CartPage } from './components/shop/CartPage';
import { CheckoutPage } from './components/shop/CheckoutPage';
import { OrderConfirmationPage } from './components/shop/OrderConfirmationPage';
import { OrderTrackingPage } from './components/shop/OrderTrackingPage';
import { WishlistPage } from './components/shop/WishlistPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from './components/auth/AuthPages';
import { AccountPage } from './components/account/AccountPage';
import { AdminDashboard } from './components/admin/AdminDashboard';

const AppRouter: React.FC = () => {
  const { route } = useStore();

  // Separate full-screen layout for Admin & Staff Dashboard
  if (route.page === 'admin') {
    return <AdminDashboard initialSection={route.section} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF9]">
      <Navbar />
      <main className="flex-1">
        {route.page === 'home' && <HomePage />}
        {route.page === 'shop' && (
          <ShopPage
            initialCategory={route.category}
            initialSubcategory={route.subcategory}
            initialBrand={route.brand}
            initialSearch={route.search}
            initialFilter={route.filter}
          />
        )}
        {route.page === 'product' && <ProductDetailPage productId={route.productId} />}
        {route.page === 'compare' && <ComparePage />}
        {route.page === 'contact' && <ContactPage initialOrderNumber={route.orderNumber} />}
        {route.page === 'cart' && <CartPage />}
        {route.page === 'checkout' && <CheckoutPage />}
        {route.page === 'order-confirmation' && (
          <OrderConfirmationPage orderId={route.orderId} />
        )}
        {route.page === 'track-order' && (
          <OrderTrackingPage initialOrderNumber={route.orderNumber} />
        )}
        {route.page === 'wishlist' && <WishlistPage />}
        {route.page === 'login' && <LoginPage />}
        {route.page === 'register' && <RegisterPage />}
        {route.page === 'forgot-password' && <ForgotPasswordPage />}
        {route.page === 'reset-password' && (
          <ResetPasswordPage initialCode={route.oobCode} />
        )}
        {route.page === 'account' && <AccountPage initialTab={route.tab} />}
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}
