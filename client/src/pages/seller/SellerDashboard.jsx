import { useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { formatPrice } from '../../lib/api.js';
import { sellerStatsForShop, getShopOverride, mergeShopWithOverride } from '../../lib/seller.js';
import './SellerDashboard.css';

function StatIcon({ name }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    className: 'shrink-0',
  };
  if (name === 'sales') {
    return (
      <svg {...props}>
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    );
  }
  if (name === 'orders') {
    return (
      <svg {...props}>
        <path d="M6 2h9l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
        <path d="M14 2v6h6M9 13h6M9 17h4" />
      </svg>
    );
  }
  if (name === 'new') {
    return (
      <svg {...props}>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M21 8l-9-5-9 5 9 5 9-5z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </svg>
  );
}

const STAT_CARDS = [
  { key: 'salesToday', label: 'مبيعات اليوم', note: 'من الطلبات غير الملغاة اليوم', icon: 'sales', circle: 'bg-orange-50 text-orange-500' },
  { key: 'ordersToday', label: 'طلبات اليوم', note: 'إجمالي الطلبات المستلمة اليوم', icon: 'orders', circle: 'bg-green-50 text-green-600' },
  { key: 'newCount', label: 'طلبات جديدة', note: 'بانتظار المراجعة والتجهيز', icon: 'new', circle: 'bg-purple-50 text-purple-600' },
  { key: 'total', label: 'إجمالي الطلبات', note: 'كل الطلبات المسجلة لهذا المحل', icon: 'total', circle: 'bg-blue-50 text-blue-600' },
];

export default function SellerDashboard() {
  const { orders } = useApp();
  const { shopInfo } = useOutletContext() || {};
  const shopId = shopInfo?.shopId || shopInfo?.shop?.id;
  const shop = useMemo(() => {
    if (!shopInfo?.shop) return null;
    return mergeShopWithOverride(shopInfo.shop, getShopOverride(shopInfo.shop.id));
  }, [shopInfo]);

  const stats = useMemo(() => sellerStatsForShop(orders, shopId), [orders, shopId]);
  const recent = useMemo(() => (orders || []).filter(o => Number(o.shopId) === Number(shopId)).slice(0, 5), [orders, shopId]);

  return (
    <div className="seller-dashboard min-w-0 pb-[90px] lg:pb-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="m-0 text-2xl font-extrabold text-gray-800">نظرة عامة</h2>
          <p className="mt-1.5 text-sm text-gray-500">ملخص سريع لأداء {shop?.name || 'المحل'} اليوم.</p>
        </div>
        <Link
          to="/seller/orders"
          className="bg-green-600 !text-white hover:bg-green-700 px-4 py-2 rounded-xl font-semibold"
        >
          عرض الطلبات
        </Link>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STAT_CARDS.map((card) => (
          <div
            key={card.key}
            className="flex min-h-[150px] min-w-0 flex-col gap-3 overflow-visible rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${card.circle}`}>
              <StatIcon name={card.icon} />
            </div>
            <div className="min-w-0">
              <p className="m-0 text-sm text-gray-500">{card.label}</p>
              <p className="m-0 mt-1 text-2xl font-bold leading-tight text-gray-800 break-words">
                {card.key === 'salesToday' ? formatPrice(stats.salesToday) : stats[card.key]}
              </p>
            </div>
            <p className="m-0 text-xs leading-relaxed text-gray-400">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm xl:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <div className="min-w-0">
              <h3 className="m-0 text-base font-extrabold text-gray-800">آخر الطلبات</h3>
              <p className="mt-1 text-xs text-gray-400">أحدث الطلبات الواردة إلى المحل.</p>
            </div>
            <Link to="/seller/orders" className="text-sm font-bold text-green-600 hover:text-green-700">
              كل الطلبات
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="s-empty px-5 py-10">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-2xl">🧾</div>
              <h3>لا توجد طلبات بعد</h3>
              <p>عندما يطلب العملاء من محلك ستظهر الطلبات هنا.</p>
            </div>
          ) : (
            <div>
              <div className="hidden bg-gray-50 px-5 py-3 text-sm font-semibold text-gray-500 sm:grid sm:grid-cols-[0.8fr_1.2fr_1fr_auto] sm:items-center sm:gap-3">
                <span>رقم الطلب</span>
                <span>العميل</span>
                <span>الحالة</span>
                <span className="text-left">المبلغ</span>
              </div>
              <div className="divide-y divide-gray-100">
                {recent.map((o) => (
                  <div
                    key={o.id}
                    className="grid grid-cols-2 items-center gap-3 px-5 py-4 sm:grid-cols-[0.8fr_1.2fr_1fr_auto]"
                  >
                    <span className="min-w-0 truncate font-mono text-xs text-gray-400" dir="ltr">{o.id}</span>
                    <span className="min-w-0 truncate text-sm font-bold text-gray-800">{o.customerName || 'عميل'}</span>
                    <span className={`s-badge s-badge-${o.status || 'new'}`}>{statusLabel(o.status)}</span>
                    <span className="text-left text-sm font-bold text-gray-800 whitespace-nowrap">{formatPrice(o.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <div className="min-w-0">
              <h3 className="m-0 text-base font-extrabold text-gray-800">حالة المحل</h3>
              <p className="mt-1 text-xs text-gray-400">معلومات سريعة من إعدادات المحل.</p>
            </div>
            <Link to="/seller/settings" className="text-sm font-bold text-green-600 hover:text-green-700">
              تعديل الإعدادات
            </Link>
          </div>

          <div className="m-4 divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-gray-50/60">
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-gray-500">اسم المحل</span>
              <strong className="truncate text-left text-gray-800">{shop?.name || '-'}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-gray-500">الحالة</span>
              <strong className="text-left text-gray-800">{shop?.is_open ? 'مفتوح' : 'مغلق'}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-gray-500">مواعيد العمل</span>
              <strong className="text-left text-gray-800 whitespace-nowrap">{shop?.opens_at || '--:--'} - {shop?.closes_at || '--:--'}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-gray-500">رسوم التوصيل</span>
              <strong className="text-left text-gray-800">{formatPrice(shop?.delivery_fee ?? 0)}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-gray-500">المنطقة</span>
              <strong className="text-left text-gray-800">الشيخ زايد</strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 px-4 pb-4">
            <Link
              to="/seller/products"
              className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
            >
              إدارة المنتجات
            </Link>
            <Link
              to="/seller/orders"
              className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
            >
              متابعة الطلبات
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function statusLabel(status) {
  const map = { new: 'جديد', preparing: 'قيد التجهيز', delivered: 'تم التوصيل', cancelled: 'ملغي' };
  return map[status] || status;
}
