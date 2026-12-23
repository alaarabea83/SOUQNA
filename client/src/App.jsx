import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import ShopsPage from './pages/ShopsPage.jsx';
import OffersPage from './pages/OffersPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';
import BottomNav from './components/BottomNav.jsx';
import SellerLayout from './pages/seller/SellerLayout.jsx';
import SellerDashboard from './pages/seller/SellerDashboard.jsx';
import SellerOrders from './pages/seller/SellerOrders.jsx';
import SellerProducts from './pages/seller/SellerProducts.jsx';
import SellerSettings from './pages/seller/SellerSettings.jsx';
import Toast from './components/Toast.jsx';
import { useApp } from './context/AppContext.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pathname]);
  return null;
}

function HomeGate() {
  const { user } = useApp();
  if (user?.role === 'seller') return <Navigate to="/seller" replace />;
  return <HomePage />;
}

export default function App() {
  const location = useLocation();
  const isSellerRoute = location.pathname.startsWith('/seller');

  if (isSellerRoute) {
    return (
      <div className="app">
        <ScrollToTop />
        <Routes location={location}>
          <Route path="/seller" element={<SellerLayout />}>
            <Route index element={<SellerDashboard />} />
            <Route path="orders" element={<SellerOrders />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="settings" element={<SellerSettings />} />
          </Route>
        </Routes>
        <Toast />
      </div>
    );
  }

  return (
    <div className="app">
      <Header />
      <main key={location.pathname} className="page-enter main-content pb-[90px] lg:pb-0">
        <ScrollToTop />
        <Routes location={location}>
          <Route path="/" element={<HomeGate />} />
          <Route path="/shops" element={<ShopsPage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/shop/:id" element={<ShopPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout/:shopId" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<ComingSoonPage title="إنشاء حساب" description="التسجيل بالاسم ورقم الموبايل سيكون متاحاً قريباً. يمكنك الآن استخدام الدخول التجريبي السريع من صفحة تسجيل الدخول." backTo="/login" />} />
          <Route path="/favorites" element={<ComingSoonPage title="المفضلة" description="احفظ منتجاتك ومحلاتك المفضلة لتجدها بسهولة هنا. هذه الميزة قريباً." />} />
          <Route path="/addresses" element={<ComingSoonPage title="عناويني" description="إدارة عناوين التوصيل داخل الشيخ زايد ستكون متاحة قريباً." />} />
          <Route path="/settings" element={<ComingSoonPage title="الإعدادات" description="إعدادات اللغة والإشعارات وتعديل البيانات الشخصية ستكون متاحة قريباً." />} />
          <Route path="/support" element={<ComingSoonPage title="تواصل معنا" description="للدعم والمساعدة راسلنا على support@souqna.com، ومحادثة الدعم المباشرة ستكون متاحة قريباً." />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <BottomNav />
      <Toast />
    </div>
  );
}
