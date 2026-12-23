import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, formatPrice } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';
import { getShopOverride, mergeShopWithOverride, mergeProductsWithOverride, mergeDeliveryAreas } from '../lib/seller.js';
import './ShopPage.css';

export default function ShopPage() {
  const { id } = useParams();
  const { selectedArea, showToast, addToCart } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    const q = selectedArea ? `?areaId=${selectedArea.id}` : '';
    api.get(`/api/shops/${id}${q}`)
      .then((res) => {
        if (!mounted) return;
        const ov = getShopOverride(id);
        const mergedShop = mergeShopWithOverride(res.data.shop, ov);
        // apply delivery fee override consistently
        if (ov && ov.delivery_fee != null) {
          mergedShop.delivery_fee = Number(ov.delivery_fee);
          mergedShop.effective_delivery_fee = Number(ov.delivery_fee);
        }
        const mergedProducts = mergeProductsWithOverride(res.data.products, ov, id);
        const mergedAreas = mergeDeliveryAreas(res.data.deliversTo, ov);
        const deliversToSelected = selectedArea ? mergedAreas.some((a) => Number(a.id) === Number(selectedArea.id)) : true;
        setData({
          ...res.data,
          shop: mergedShop,
          products: mergedProducts,
          deliversTo: mergedAreas,
          deliversToSelected,
        });
      })
      .catch((e) => { if (mounted) setError(e.message || 'تعذّر تحميل صفحة المحل.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [id, selectedArea]);

  if (loading) {
    return (
      <div className="shop-page">
        <div className="shop-hero-skel skeleton" />
        <div className="container shop-page-body">
          <div className="skeleton" style={{height: 32, width: 280, marginBottom: 12}} />
          <div className="skeleton" style={{height: 16, width: '60%', marginBottom: 24}} />
          <div className="products-grid">
            {Array.from({length: 4}).map((_,i) => <div key={i} className="skeleton" style={{height: 280, borderRadius: 18}} />)}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container" style={{padding: '48px 0'}}>
        <div className="empty-state">
          <div className="empty-icon">🏪</div>
          <h3>تعذّر عرض المحل</h3>
          <p>{error || 'المحل غير موجود.'}</p>
          <Link to="/" className="btn btn-primary" style={{marginTop: 16}}>العودة للرئيسية</Link>
        </div>
      </div>
    );
  }

  const { shop, products, deliversTo, deliversToSelected } = data;
  const deliveryFee = shop.effective_delivery_fee ?? shop.delivery_fee;
  const deliveryTime = shop.effective_delivery_time_min ?? shop.delivery_time_min;

  const handleAdd = (product) => {
    if (!product.is_available) {
      showToast('هذا المنتج غير متوفر حالياً.', 'error');
      return;
    }
    addToCart(product, shop);
    showToast('تمت إضافة المنتج إلى السلة.', 'success');
  };

  return (
    <div className="shop-page page-enter">
      <div className="shop-hero">
        <img src={shop.cover_url || shop.logo_url} alt="" className="shop-hero-img" />
        <div className="shop-hero-overlay" />
        <div className="container shop-hero-content">
          <Link to="/" className="back-link">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{transform:'scaleX(-1)'}}><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            العودة للرئيسية
          </Link>
        </div>
      </div>

      <div className="container shop-page-body">
        <div className="shop-profile-card">
          <div className="shop-profile-logo-wrap">
            <img src={shop.logo_url || shop.cover_url} alt={shop.name} className="shop-profile-logo" />
          </div>
          <div className="shop-profile-main">
            <div className="shop-profile-top">
              <div>
                <p className="shop-profile-cat">{shop.category_icon} {shop.category_name || 'متجر'}</p>
                <h1 className="shop-profile-name">{shop.name}</h1>
                <p className="shop-profile-desc">{shop.description}</p>
              </div>
              <div className="shop-profile-rating">
                <span className="shop-profile-rating-value">★ {Number(shop.rating_avg).toFixed(1)}</span>
                <span className="shop-profile-rating-count">({shop.rating_count} تقييم)</span>
              </div>
            </div>
            <div className="shop-profile-meta">
              <span className={`status-pill ${shop.is_open ? 'open' : 'closed'}`}>
                <span className="status-dot" />
                {shop.is_open ? 'مفتوح الآن' : 'مغلق حالياً'}
              </span>
              <span className="meta-chip">⏱ {deliveryTime} دقيقة</span>
              <span className="meta-chip">🚚 توصيل {Number(deliveryFee) === 0 ? 'مجاني' : `${Number(deliveryFee)} ج.م`}</span>
              {Number(shop.min_order) > 0 && <span className="meta-chip">الحد الأدنى {Number(shop.min_order)} ج.م</span>}
              <span className="meta-chip">🕒 {shop.opens_at} - {shop.closes_at}</span>
            </div>
            {selectedArea && !deliversToSelected && (
              <div className="shop-warning">
                هذا المحل لا يوصّل إلى <strong>{selectedArea.name}</strong> حالياً. يمكنك اختيار منطقة أخرى من الصفحة الرئيسية.
              </div>
            )}
          </div>
        </div>

        <div className="shop-section-head">
          <div>
            <p className="section-kicker">المنتجات</p>
            <h2 className="section-title">قائمة المنتجات</h2>
            <p className="section-sub">تصفّح منتجات {shop.name} واختر ما يناسبك.</p>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <h3>لا توجد منتجات متاحة حالياً</h3>
            <p>سيقوم التاجر بإضافة المنتجات قريباً. تابع هذا المحل لاحقاً.</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((p) => {
              const price = p.is_offer && p.offer_price ? p.offer_price : p.price;
              return (
                <div key={p.id} className={`product-card ${!p.is_available ? 'unavailable' : ''}`}>
                  <div className="product-media">
                    <img src={p.image_url} alt={p.name} loading="lazy" />
                    {p.is_offer && p.is_available && <span className="product-offer-badge">عرض</span>}
                    {!p.is_available && <span className="product-unavailable-badge">غير متوفر حالياً</span>}
                  </div>
                  <div className="product-body">
                    <h3 className="product-name">{p.name}</h3>
                    <p className="product-desc">{p.description || 'منتج مميز من هذا المتجر.'}</p>
                    <div className="product-footer">
                      <div className="product-prices">
                        <span className="product-price">{formatPrice(price)}</span>
                        {p.is_offer && p.offer_price && <span className="product-old-price">{formatPrice(p.price)}</span>}
                      </div>
                      <button
                        className="add-btn"
                        onClick={() => handleAdd(p)}
                        disabled={!p.is_available}
                        aria-label={`إضافة ${p.name}`}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                        <span>إضافة</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {deliversTo.length > 0 && (
          <div className="delivery-areas-box">
            <h3>مناطق التوصيل</h3>
            <p className="delivery-areas-sub">يوصّل {shop.name} إلى المناطق التالية داخل الشيخ زايد:</p>
            <div className="delivery-areas-list">
              {deliversTo.map((a) => (
                <span key={a.id} className={`delivery-area-chip ${selectedArea?.id === a.id ? 'active' : ''}`}>{a.name}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
