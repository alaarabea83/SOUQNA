import { Link } from 'react-router-dom';
import './ShopCard.css';

function StarRating({ value }) {
  const v = Number(value || 0);
  return (
    <span className="rating" aria-label={`التقييم ${v} من 5`}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="rating-star">
        <path d="M12 3.8l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.87 6.1 21.98l1.13-6.58L2.45 10.74l6.6-.96L12 3.8Z"/>
      </svg>
      <span className="rating-value">{v.toFixed(1)}</span>
    </span>
  );
}

export default function ShopCard({ shop, areaSelected }) {
  const deliveryFee = shop.effective_delivery_fee ?? shop.delivery_fee;
  const deliveryTime = shop.effective_delivery_time_min ?? shop.delivery_time_min;

  return (
    <Link to={`/shop/${shop.id}`} className="shop-card">
      <div className="shop-card-media">
        <img src={shop.cover_url || shop.logo_url} alt={shop.name} className="shop-card-cover" loading="lazy" />
        <div className="shop-card-media-overlay" />
        {shop.is_featured ? <span className="shop-badge featured">مميز</span> : null}
        {shop.category_name && <span className="shop-badge category">{shop.category_icon} {shop.category_name}</span>}
        <div className="shop-card-logo-wrap">
          <img src={shop.logo_url || shop.cover_url} alt="" className="shop-card-logo" loading="lazy" />
        </div>
      </div>
      <div className="shop-card-body">
        <div className="shop-card-top">
          <h3 className="shop-card-name">{shop.name}</h3>
          <StarRating value={shop.rating_avg} />
        </div>
        <p className="shop-card-desc">{shop.description || 'تسوّق من أفضل المنتجات المتاحة.'}</p>
        <div className="shop-card-meta">
          <span className="meta-item">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6"/><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            {deliveryTime} دقيقة
          </span>
          <span className="meta-dot" aria-hidden="true" />
          <span className="meta-item">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 10h11l2 3v4h-2.5M5 10l1-4h9l1 4M5 10v7h2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="9.5" cy="17" r="1.7" stroke="currentColor" strokeWidth="1.6"/><circle cx="15.5" cy="17" r="1.7" stroke="currentColor" strokeWidth="1.6"/></svg>
            توصيل {Number(deliveryFee) === 0 ? 'مجاني' : `${Number(deliveryFee)} ج.م`}
          </span>
          {Number(shop.min_order) > 0 && (
            <>
              <span className="meta-dot" aria-hidden="true" />
              <span className="meta-item muted">الحد الأدنى {Number(shop.min_order)} ج.م</span>
            </>
          )}
        </div>
        <div className="shop-card-footer">
          <span className={`status-pill ${shop.is_open ? 'open' : 'closed'}`}>
            <span className="status-dot" />
            {shop.is_open ? 'مفتوح الآن' : 'مغلق حالياً'}
          </span>
          {areaSelected && <span className="shop-card-cta">عرض المتجر</span>}
          {!areaSelected && <span className="shop-card-cta">عرض المتجر</span>}
        </div>
      </div>
    </Link>
  );
}
