import { useEffect, useMemo, useRef, useState } from 'react';
import Carousel from '../components/Carousel.jsx';
import CategoryStrip from '../components/CategoryStrip.jsx';
import CategoryChips, { buildShopCategoryMap, categoryLabel, isCategoryMatch } from '../components/CategoryChips.jsx';
import ShopCard from '../components/ShopCard.jsx';
import AreaPicker from '../components/AreaPicker.jsx';
import { useApp } from '../context/AppContext.jsx';
import { api, formatPrice } from '../lib/api.js';
import './HomePage.css';

function useReveal(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const els = node.querySelectorAll('.reveal');
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

export default function HomePage() {
  const { areas, selectedArea, setSelectedArea, showToast, areaPickerOpen, openAreaPicker, closeAreaPicker } = useApp();

  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [shops, setShops] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [offers, setOffers] = useState([]);
  const [shopCategoryMap, setShopCategoryMap] = useState({});

  const [loading, setLoading] = useState(true);
  const [shopsLoading, setShopsLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);

  const pageRef = useReveal([loading, shopsLoading, shops.length, featured.length, offers.length, categories.length, activeCategory]);

  // initial load
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      api.get('/api/banners'),
      api.get('/api/categories'),
      api.get('/api/offers?limit=30' + (selectedArea ? `&areaId=${selectedArea.id}` : '')),
      api.get('/api/shops?limit=50'),
    ]).then(([b, c, o, allShops]) => {
      if (!mounted) return;
      setBanners(b.data || []);
      setCategories(c.data || []);
      setOffers(o.data || []);
      setShopCategoryMap(buildShopCategoryMap(allShops.data || []));
    }).catch((e) => {
      if (!mounted) return;
      setError(e.message || 'تعذّر تحميل الصفحة حالياً. يرجى المحاولة مرة أخرى.');
    }).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [selectedArea]);

  // shops load (depends on area/category/query)
  useEffect(() => {
    let mounted = true;
    setShopsLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (selectedArea) params.set('areaId', selectedArea.id);
    if (typeof activeCategory === 'number') params.set('categoryId', activeCategory);
    if (query) params.set('q', query);
    params.set('limit', typeof activeCategory === 'string' ? '50' : '12');

    const fParams = new URLSearchParams();
    if (selectedArea) fParams.set('areaId', selectedArea.id);
    fParams.set('featured', '1');
    fParams.set('limit', '10');

    Promise.all([
      api.get(`/api/shops?${params.toString()}`),
      api.get(`/api/shops?${fParams.toString()}`),
    ]).then(([all, feat]) => {
      if (!mounted) return;
      setShops(all.data || []);
      setFeatured(feat.data || []);
    }).catch((e) => {
      if (!mounted) return;
      setError(e.message || 'تعذّر تحميل المحلات حالياً. يرجى المحاولة مرة أخرى.');
    }).finally(() => mounted && setShopsLoading(false));
    return () => { mounted = false; };
  }, [selectedArea, activeCategory, query]);

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setQuery(searchInput.trim());
  };

  const clearFilters = () => {
    setQuery('');
    setSearchInput('');
    setActiveCategory(null);
  };

  const activeCategoryName = useMemo(
    () => (activeCategory == null ? null : categoryLabel(activeCategory, categories)),
    [categories, activeCategory],
  );
  const visibleShops = useMemo(
    () => (typeof activeCategory === 'string' ? shops.filter((s) => isCategoryMatch(s, activeCategory)) : shops),
    [shops, activeCategory],
  );
  const visibleOffers = useMemo(
    () => offers.filter((p) => isCategoryMatch(p, activeCategory, shopCategoryMap)),
    [offers, activeCategory, shopCategoryMap],
  );

  return (
    <div className="home-page" ref={pageRef} id="delivery">
      <div className="bg-white border-b border-gray-200">
        <CategoryChips categories={categories} activeValue={activeCategory} onSelect={setActiveCategory} />
      </div>

      <Carousel slides={banners.length ? banners : [
        { id: 'fallback', title: 'سوقنا — كل ما تحتاجه في الشيخ زايد', subtitle: 'اكتشف أفضل المحلات والخدمات بالقرب منك، واطلب بسهولة وأمان.', image_url: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1400&h=700&fit=crop&auto=format&q=75', cta_label: 'تصفّح المحلات', cta_link: '#shops' }
      ]} />

      <section className="search-section">
        <div className="container">
          <div className="search-panel reveal">
            <div className="search-panel-top">
              <div>
                <p className="search-panel-kicker">ابدأ التسوّق</p>
                <h2 className="search-panel-title">ماذا تريد أن تطلب اليوم؟</h2>
              </div>
              <button className="delivery-select-btn" onClick={openAreaPicker}>
                <span className="delivery-select-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-6.2-7-11.2a7 7 0 1 1 14 0C19 14.8 12 21 12 21Z" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="10" r="2.7" stroke="currentColor" strokeWidth="1.7"/></svg>
                </span>
                <span className="delivery-select-text">
                  <span className="delivery-select-label">التوصيل إلى</span>
                  <span className="delivery-select-value">{selectedArea ? selectedArea.name : 'اختر منطقة التوصيل'}</span>
                </span>
                <span className="delivery-select-caret">تغيير</span>
              </button>
            </div>

            <form className="search-bar" onSubmit={onSearchSubmit}>
              <div className="search-input-wrap">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="search-icon" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7"/><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
                </svg>
                <input
                  type="search"
                  className="search-input"
                  placeholder="ابحث عن محل أو منتج... مثل: لبن، شاورما، صيدلية"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="بحث ذكي عن المحلات والمنتجات"
                />
                {searchInput && (
                  <button type="button" className="search-clear" onClick={() => { setSearchInput(''); setQuery(''); }} aria-label="مسح البحث">×</button>
                )}
              </div>
              <button type="submit" className="btn btn-primary search-submit">بحث</button>
            </form>

            <div className="search-suggestions">
              <span className="suggestions-label">بحث سريع:</span>
              {['لبن', 'شاورما', 'صيدلية', 'ملابس', 'خضروات'].map((s) => (
                <button key={s} className="suggestion-chip" onClick={() => { setSearchInput(s); setQuery(s); }}>{s}</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="categories">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <p className="section-kicker">الأقسام</p>
              <h2 className="section-title">تسوّق حسب القسم</h2>
              <p className="section-sub">اختر القسم المناسب لتصل بسرعة إلى ما تبحث عنه.</p>
            </div>
          </div>
          <div className="reveal">
            {loading ? (
              <div className="h-scroll">
                {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton cat-skel" />)}
              </div>
            ) : (
              <CategoryStrip categories={categories} activeId={typeof activeCategory === 'number' ? activeCategory : null} onSelect={setActiveCategory} />
            )}
          </div>
        </div>
      </section>

      {error && (
        <div className="container">
          <div className="error-banner reveal visible">
            <span className="error-banner-icon">!</span>
            <span>{error}</span>
            <button className="error-banner-retry" onClick={() => window.location.reload()}>إعادة المحاولة</button>
          </div>
        </div>
      )}

      <section className="section section-soft" id="shops">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <p className="section-kicker">المحلات</p>
              <h2 className="section-title">
                {query ? `نتائج البحث عن "${query}"` : activeCategoryName ? `محلات ${activeCategoryName}` : selectedArea ? `محلات توصّل إلى ${selectedArea.name}` : 'اكتشف محلات الشيخ زايد'}
              </h2>
              <p className="section-sub">
                {selectedArea
                  ? `نعرض لك المحلات التي تقدّم خدمة التوصيل إلى ${selectedArea.name}.`
                  : 'اختر منطقة التوصيل لعرض المحلات المتاحة بالقرب منك.'}
              </p>
            </div>
            {(query || activeCategory) && (
              <button className="link-more" onClick={clearFilters}>مسح التصفية ×</button>
            )}
          </div>

          {shopsLoading ? (
            <div className="shops-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="shop-skel-card">
                  <div className="skeleton shop-skel-media" />
                  <div className="shop-skel-body">
                    <div className="skeleton" style={{height: 20, width: '60%'}} />
                    <div className="skeleton" style={{height: 14, width: '90%'}} />
                    <div className="skeleton" style={{height: 14, width: '70%'}} />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleShops.length === 0 ? (
            <div className="empty-state reveal visible">
              <div className="empty-icon">🏪</div>
              <h3>لا توجد محلات مطابقة حالياً</h3>
              <p>
                {query
                  ? 'لم نعثر على نتائج مطابقة لبحثك. جرّب كلمة مختلفة أو امسح التصفية.'
                  : selectedArea
                    ? 'لا توجد محلات توصّل إلى هذه المنطقة حالياً. يمكنك اختيار منطقة أخرى.'
                    : 'لا توجد محلات متاحة حالياً.'}
              </p>
              {(query || activeCategory || selectedArea) && (
                <button className="btn btn-primary" style={{marginTop: 16}} onClick={() => { clearFilters(); }}>
                  عرض كل المحلات
                </button>
              )}
            </div>
          ) : (
            <div className="shops-grid">
              {visibleShops.map((shop) => (
                <div key={shop.id} className="reveal">
                  <ShopCard shop={shop} areaSelected={!!selectedArea} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section" id="featured">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <p className="section-kicker">مختارات سوقنا</p>
              <h2 className="section-title">محلات مميزة في الشيخ زايد</h2>
              <p className="section-sub">محلات موثوقة اختارها سوقنا لتجربة تسوّق أفضل.</p>
            </div>
          </div>

          {shopsLoading ? (
            <div className="h-scroll">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="featured-skel skeleton" />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="empty-state reveal visible">
              <div className="empty-icon">⭐</div>
              <h3>لا توجد محلات مميزة حالياً</h3>
              <p>سنضيف محلات مميزة قريباً. تابعنا للاطلاع على الجديد.</p>
            </div>
          ) : (
            <div className="h-scroll featured-scroll reveal">
              {featured.map((shop) => (
                <div key={shop.id} className="featured-card-wrap">
                  <ShopCard shop={shop} areaSelected={!!selectedArea} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-soft" id="offers">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <p className="section-kicker">عروض اليوم</p>
              <h2 className="section-title">عروض مختارة لك</h2>
              <p className="section-sub">منتجات بأسعار مميزة من محلات موثوقة في الشيخ زايد.</p>
            </div>
          </div>

          {loading ? (
            <div className="h-scroll">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton offer-skel" />)}
            </div>
          ) : visibleOffers.length === 0 ? (
            <div className="empty-state reveal visible">
              <div className="empty-icon">🎁</div>
              <h3>لا توجد عروض متاحة حالياً</h3>
              <p>عروض جديدة تُضاف باستمرار. تفقد هذه الصفحة لاحقاً.</p>
            </div>
          ) : (
            <div className="h-scroll offers-scroll reveal">
              {visibleOffers.map((p) => (
                <a key={p.id} href={`/shop/${p.shop_id}`} className="offer-card">
                  <div className="offer-media">
                    <img src={p.image_url} alt={p.name} loading="lazy" />
                    <span className="offer-badge">عرض</span>
                  </div>
                  <div className="offer-body">
                    <p className="offer-shop">{p.shop_name}</p>
                    <h3 className="offer-name">{p.name}</h3>
                    <div className="offer-prices">
                      <span className="offer-price">{formatPrice(p.offer_price)}</span>
                      <span className="offer-old">{formatPrice(p.price)}</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section trust-section">
        <div className="container">
          <div className="trust-grid reveal">
            <div className="trust-card">
              <div className="trust-icon">📍</div>
              <h3>مخصص للشيخ زايد</h3>
              <p>محلات وخدمات قريبة منك داخل الشيخ زايد فقط، لتجربة أسرع وأدق.</p>
            </div>
            <div className="trust-card">
              <div className="trust-icon">🛍️</div>
              <h3>تسوّق بسهولة</h3>
              <p>تصفّح المحلات والمنتجات بواجهة واضحة، واختر ما يناسبك دون تعقيد.</p>
            </div>
            <div className="trust-card">
              <div className="trust-icon">🤝</div>
              <h3>تواصل مباشر مع المحل</h3>
              <p>كل طلب يذهب مباشرة إلى المحل المسؤول عنه لمتابعة أدق وخدمة أفضل.</p>
            </div>
          </div>
        </div>
      </section>

      <AreaPicker
        open={areaPickerOpen}
        areas={areas}
        selectedArea={selectedArea}
        onSelect={(area) => {
          setSelectedArea(area);
          showToast(area ? `تم تحديد منطقة التوصيل: ${area.name}` : 'تم عرض كل مناطق الشيخ زايد.', 'success');
        }}
        onClose={closeAreaPicker}
      />
    </div>
  );
}
