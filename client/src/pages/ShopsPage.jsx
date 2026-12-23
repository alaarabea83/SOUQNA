import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import CategoryChips, { categoryLabel, isCategoryMatch, useCategories } from '../components/CategoryChips.jsx';
import { ClockIcon, SearchIcon, StarIcon, XIcon } from '../components/Icons.jsx';

export default function ShopsPage() {
  const { selectedArea } = useApp();
  const categories = useCategories();
  const [activeCategory, setActiveCategory] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (selectedArea) params.set('areaId', selectedArea.id);
    if (typeof activeCategory === 'number') params.set('categoryId', activeCategory);
    if (query) params.set('q', query);
    params.set('limit', '50');

    api.get(`/api/shops?${params.toString()}`)
      .then((res) => { if (mounted) setShops(res.data || []); })
      .catch((e) => {
        if (mounted) setError(e.message || 'تعذّر تحميل المحلات حالياً. يرجى المحاولة مرة أخرى.');
      })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [selectedArea, activeCategory, query]);

  const visibleShops = useMemo(
    () => (typeof activeCategory === 'string' ? shops.filter((s) => isCategoryMatch(s, activeCategory)) : shops),
    [shops, activeCategory],
  );

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setQuery(searchInput.trim());
  };

  const clearFilters = () => {
    setActiveCategory(null);
    setQuery('');
    setSearchInput('');
  };

  return (
    <div className="shops-page">
      <div className="max-w-5xl mx-auto px-4 py-5">
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <p className="section-kicker">تصفّح المحلات</p>
            <h1 className="section-title">المحلات</h1>
            <p className="section-sub text-sm">
              {selectedArea
                ? `المحلات التي توصّل إلى ${selectedArea.name}`
                : 'اكتشف أفضل المحلات والخدمات في الشيخ زايد.'}
            </p>
          </div>
        </div>

        <form onSubmit={onSearchSubmit} className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <SearchIcon size={19} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ابحث عن محل أو منتج..."
              aria-label="البحث في المحلات"
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pr-10 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-green-600"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => { setSearchInput(''); setQuery(''); }}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <XIcon size={17} />
              </button>
            )}
          </div>
          <button type="submit" className="rounded-xl bg-green-600 text-white font-bold px-5 py-2.5 text-sm hover:bg-green-700 transition-colors">
            بحث
          </button>
        </form>
      </div>

      <div className="border-y border-gray-200 bg-white">
        <CategoryChips categories={categories} activeValue={activeCategory} onSelect={setActiveCategory} />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-5">
        {(query || activeCategory) && (
          <div className="flex items-center justify-between mb-4 text-sm">
            <span className="text-gray-500">
              {query ? `نتائج البحث عن «${query}»` : `قسم ${categoryLabel(activeCategory, categories)}`}
              {visibleShops.length > 0 && ` (${visibleShops.length})`}
            </span>
            <button type="button" onClick={clearFilters} className="text-green-700 font-bold hover:underline">
              مسح التصفية
            </button>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="h-36 skeleton" />
                <div className="p-4 space-y-2">
                  <div className="h-5 skeleton w-2/3" />
                  <div className="h-4 skeleton w-1/2" />
                  <div className="h-4 skeleton w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleShops.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏪</div>
            <h3>لا توجد محلات مطابقة حالياً</h3>
            <p>جرّب كلمة بحث مختلفة أو اختر قسماً آخر.</p>
            {(query || activeCategory) && (
              <button type="button" onClick={clearFilters} className="btn btn-primary" style={{ marginTop: 16 }}>
                عرض كل المحلات
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleShops.map((shop) => {
              const deliveryTime = shop.effective_delivery_time_min ?? shop.delivery_time_min;
              const image = shop.cover_url || shop.logo_url;
              return (
                <Link
                  key={shop.id}
                  to={`/shop/${shop.id}`}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="relative h-36 bg-gray-100">
                    {image ? (
                      <img src={image} alt={shop.name} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">🏪</div>
                    )}
                    <span
                      className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-xs font-bold ${
                        shop.is_open
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-800/80 text-white'
                      }`}
                    >
                      {shop.is_open ? 'مفتوح' : 'مغلق'}
                    </span>
                    {shop.logo_url && (
                      <img
                        src={shop.logo_url}
                        alt=""
                        loading="lazy"
                        className="absolute bottom-3 left-3 w-12 h-12 rounded-xl object-cover border-2 border-white bg-white shadow-sm"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <h2 className="font-bold text-base text-gray-900 truncate">{shop.name}</h2>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      {shop.category_name && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold px-2.5 py-1">
                          {shop.category_icon && <span>{shop.category_icon}</span>}
                          {shop.category_name}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-gray-800">
                        <StarIcon size={15} className="text-amber-500" />
                        {Number(shop.rating_avg || 0).toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-3 text-xs text-gray-500">
                      <ClockIcon size={15} />
                      <span>{deliveryTime ? `${deliveryTime} دقيقة` : 'توصيل سريع'}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
