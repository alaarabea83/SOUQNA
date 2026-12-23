import { NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { fetchShopForSeller, getShopOverride, mergeShopWithOverride } from '../../lib/seller.js';
import './SellerLayout.css';

function NavIcon({ name, size = 18 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    className: 'shrink-0',
  };
  if (name === 'overview') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (name === 'orders') {
    return (
      <svg {...props}>
        <path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3z" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </svg>
    );
  }
  if (name === 'products') {
    return (
      <svg {...props}>
        <path d="M21 8l-9-5-9 5 9 5 9-5z" />
        <path d="M3 8v8l9 5 9-5V8" />
        <path d="M12 13v8" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.07a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.88 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.07a1.7 1.7 0 0 0 1.56-1.03 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.88.34h.08A1.7 1.7 0 0 0 10 3.07V3a2 2 0 1 1 4 0v.07a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.88v.08a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.07a1.7 1.7 0 0 0-1.53 1.03z" />
    </svg>
  );
}

export default function SellerLayout() {
  const { user, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [shopInfo, setShopInfo] = useState(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!user || user.role !== 'seller') { setLoadingShop(false); return; }
      try {
        const data = await fetchShopForSeller(user);
        if (!mounted) return;
        if (data?.shop) {
          const ov = getShopOverride(data.shop.id);
          setShopInfo({ ...data, shop: mergeShopWithOverride(data.shop, ov) });
        } else {
          setShopInfo(data);
        }
      } catch {
        if (mounted) setShopInfo(null);
      } finally {
        if (mounted) setLoadingShop(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [user]);

  useEffect(() => {
    if (!drawerOpen && !showLogoutConfirm) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showLogoutConfirm) setShowLogoutConfirm(false);
        else setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, showLogoutConfirm]);

  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'seller') {
    return <Navigate to="/" replace />;
  }

  const onLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    setDrawerOpen(false);
    logout();
    showToast('تم تسجيل الخروج.', 'info');
    navigate('/login');
  };

  const shopName = shopInfo?.shop?.name || 'محلّي';
  const isOpen = !!shopInfo?.shop?.is_open;

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 border-l-4 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
      isActive
        ? 'bg-[#E8F5E9] text-[#16A34A] border-[#16A34A]'
        : 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700'
    }`;

  const bottomNavLinkClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-semibold ${
      isActive ? 'bg-green-50 text-green-600' : 'text-gray-500'
    }`;

  return (
    <div className="seller-shell min-h-screen bg-[#F8FAFC] text-gray-700" dir="rtl">
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-[260px] flex-col border-l border-gray-100 bg-white shadow-sm transition-transform duration-200 lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="القائمة الجانبية"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5">
          <a className="flex items-center gap-3" href="/seller" onClick={() => setDrawerOpen(false)}>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600 text-xl font-extrabold text-white shadow-sm">
              س
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-extrabold text-gray-800">سوقنا</span>
              <span className="mt-0.5 text-[11px] font-semibold text-gray-400">لوحة التاجر</span>
            </span>
          </a>
          <button
            type="button"
            className="rounded-xl p-2 text-gray-500 hover:bg-gray-50 lg:hidden"
            onClick={() => setDrawerOpen(false)}
            aria-label="إغلاق القائمة"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-4 pt-4">
          <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-lg">🏪</div>
            <div className="min-w-0 flex-1">
              <span className="block text-[11px] text-gray-400">المحل</span>
              <span className="block truncate text-sm font-bold text-gray-800">{loadingShop ? '...' : shopName}</span>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${isOpen ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
              <span className="h-2 w-2 rounded-full bg-current" />
              {isOpen ? 'مفتوح' : 'مغلق'}
            </span>
          </div>
        </div>

        <nav className="flex-1 min-h-0 space-y-1 overflow-y-auto px-3 py-5" aria-label="أقسام لوحة التاجر">
          <NavLink end to="/seller" className={navLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="overview" />
            <span>نظرة عامة</span>
          </NavLink>
          <NavLink to="/seller/orders" className={navLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="orders" />
            <span>طلبات المحل</span>
          </NavLink>
          <NavLink to="/seller/products" className={navLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="products" />
            <span>المنتجات</span>
          </NavLink>
          <NavLink to="/seller/settings" className={navLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="settings" />
            <span>الإعدادات</span>
          </NavLink>
        </nav>

        <div className="mt-auto shrink-0 border-t border-gray-100 bg-white p-4 z-10">
          <div className="mb-3 flex items-center gap-3 px-1">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-600 text-sm font-extrabold text-white">
              {(user?.name || 'زايد ستايل').charAt(0)}
            </span>
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold text-gray-800">{user?.name || 'زايد ستايل'}</span>
              <span className="block truncate text-sm text-gray-500">{shopName}</span>
            </div>
          </div>
          <button
            type="button"
            className="w-full bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center gap-2 rounded-xl border border-red-100 px-4 py-2.5 text-sm font-bold transition-colors"
            onClick={onLogout}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col lg:mr-[260px]">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50 lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="فتح القائمة"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-gray-400">سوقنا / لوحة التاجر</p>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-extrabold text-gray-800 sm:text-lg">{user.name}</h1>
                <span className="text-gray-300">•</span>
                <span className="truncate text-sm font-semibold text-gray-500">{shopName}</span>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${isOpen ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                  <span className="h-2 w-2 rounded-full bg-current" />
                  {isOpen ? 'المحل مفتوح' : 'المحل مغلق'}
                </span>
              </div>
            </div>
          </div>

          <a
            className="inline-flex items-center justify-center rounded-xl border border-green-600 bg-white px-4 py-2 text-sm font-bold text-green-600 transition-colors hover:bg-green-50"
            href={shopInfo?.shop?.id ? `/shop/${shopInfo.shop.id}` : (user?.shop_id || user?.shopId ? `/shop/${user.shop_id || user.shopId}` : '#')}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              const shopId = shopInfo?.shop?.id || user?.shop_id || user?.shopId;
              if (!shopId) { e.preventDefault(); return; }
              e.preventDefault();
              window.open(`/shop/${shopId}`, '_blank');
            }}
          >
            عرض واجهة السوق ↗
          </a>
        </header>

        <main className="min-w-0 flex-1 bg-[#F8FAFC] px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto w-full max-w-7xl">
            {loadingShop && <p className="s-muted">جارِ تحميل بيانات المحل...</p>}
            {!loadingShop && !shopInfo && <p className="s-muted">لم يتم ربط حسابك بمحل بعد. تواصل مع الإدارة.</p>}
            {!loadingShop && shopInfo && <Outlet context={{ shopInfo, setShopInfo, loadingShop, refreshShop: () => window.location.reload() }} />}
          </div>
        </main>

        <nav
          className="seller-bottom-nav fixed bottom-0 inset-x-0 z-40 block flex h-[64px] flex-row items-center justify-around border-t border-gray-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
          aria-label="تنقل سريع للتاجر"
        >
          <NavLink end to="/seller" className={bottomNavLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="overview" size={22} />
            <span>الرئيسية</span>
          </NavLink>
          <NavLink to="/seller/orders" className={bottomNavLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="orders" size={22} />
            <span>الطلبات</span>
          </NavLink>
          <NavLink to="/seller/products" className={bottomNavLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="products" size={22} />
            <span>المنتجات</span>
          </NavLink>
          <NavLink to="/seller/settings" className={bottomNavLinkClass} onClick={() => setDrawerOpen(false)}>
            <NavIcon name="settings" size={22} />
            <span>الإعدادات</span>
          </NavLink>
        </nav>
      </div>

      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowLogoutConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد تسجيل الخروج"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>
            <h3 className="text-center text-lg font-extrabold text-gray-800">تسجيل الخروج؟</h3>
            <p className="mt-2 text-center text-sm leading-6 text-gray-500">
              هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50"
                onClick={() => setShowLogoutConfirm(false)}
              >
                إلغاء
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700"
                onClick={confirmLogout}
              >
                تأكيد الخروج
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
