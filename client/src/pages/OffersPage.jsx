import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api, formatPrice } from '../lib/api.js';
import CategoryChips, {
  buildShopCategoryMap,
  categoryLabel,
  isCategoryMatch,
  useCategories,
} from '../components/CategoryChips.jsx';

export default function OffersPage() {
  const { selectedArea } = useApp();
  const categories = useCategories();
  const [activeCategory, setActiveCategory] = useState(null);
  const [offers, setOffers] = useState([]);
  const [shopCategories, setShopCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ limit: '30' });
    if (selectedArea) params.set('areaId', selectedArea.id);

    Promise.all([
      api.get(`/api/offers?${params.toString()}`),
      api.get('/api/shops?limit=50'),
    ]).then(([offersRes, shopsRes]) => {
      if (!mounted) return;
      setOffers(offersRes.data || []);
      setShopCategories(buildShopCategoryMap(shopsRes.data || []));
    }).catch((e) => {
      if (mounted) setError(e.message || 'تعذّر تحميل العروض حالياً. يرجى المحاولة مرة أخرى.');
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [selectedArea]);

  const visibleOffers = useMemo(() => offers
    .map((offer) => {
      const price = Number(offer.price || 0);
      const offerPrice = Number(offer.offer_price || 0);
      const discount = price > 0 && offerPrice > 0 && offerPrice < price
        ? Math.round((1 - offerPrice / price) * 100)
        : 0;
      return { ...offer, discount };
    })
    .filter((offer) => offer.discount > 0 && isCategoryMatch(offer, activeCategory, shopCategories)),
  [offers, activeCategory, shopCategories]);

  return (
    <div className="offers-page">
      <div className="max-w-5xl mx-auto px-4 py-5">
        <p className="section-kicker">عروض سوقنا</p>
        <h1 className="section-title">العروض والخصومات</h1>
        <p className="section-sub text-sm">اكتشف منتجات بأسعار مميزة من محلات الشيخ زايد.</p>
      </div>

      <div className="border-y border-gray-200 bg-white">
        <CategoryChips categories={categories} activeValue={activeCategory} onSelect={setActiveCategory} />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-5">
        {activeCategory && (
          <div className="flex items-center justify-between mb-4 text-sm">
            <span className="text-gray-500">
              عروض قسم {categoryLabel(activeCategory, categories)}
              {visibleOffers.length > 0 && ` (${visibleOffers.length})`}
            </span>
            <button type="button" onClick={() => setActiveCategory(null)} className="text-green-700 font-bold hover:underline">
              عرض كل الأقسام
            </button>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="h-40 skeleton" />
                <div className="p-3 space-y-2">
                  <div className="h-4 skeleton w-2/3" />
                  <div className="h-4 skeleton w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleOffers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎁</div>
            <h3>لا توجد عروض مطابقة حالياً</h3>
            <p>عروض جديدة تُضاف باستمرار. تفقد هذه الصفحة لاحقاً أو اختر قسماً آخر.</p>
            {activeCategory && (
              <button type="button" onClick={() => setActiveCategory(null)} className="btn btn-primary" style={{ marginTop: 16 }}>
                عرض كل العروض
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {visibleOffers.map((offer) => (
              <Link
                key={offer.id}
                to={`/shop/${offer.shop_id}`}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
              >
                <div className="relative h-40 bg-gray-100">
                  {offer.image_url || offer.image_thumb_url ? (
                    <img
                      src={offer.image_url || offer.image_thumb_url}
                      alt={offer.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">🎁</div>
                  )}
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-green-600 text-white text-xs font-bold px-2.5 py-1 shadow-sm">
                    {offer.discount}% خصم
                  </span>
                </div>
                <div className="p-3 flex flex-col flex-1">
                  {offer.shop_name && (
                    <p className="text-xs text-gray-500 truncate mb-1">{offer.shop_name}</p>
                  )}
                  <h2 className="text-sm font-bold text-gray-900 line-clamp-2 flex-1">{offer.name}</h2>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-3">
                    <span className="text-green-600 font-extrabold text-base">{formatPrice(offer.offer_price)}</span>
                    <span className="text-gray-400 text-xs line-through">{formatPrice(offer.price)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
