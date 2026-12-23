import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { formatPrice } from '../lib/api.js';
import './CartPage.css';

export default function CartPage() {
  const { cart, updateCartQty, removeFromCart, clearShopCart } = useApp();
  const navigate = useNavigate();

  const groups = Object.values(cart.reduce((acc, item) => {
    if (!acc[item.shopId]) {
      acc[item.shopId] = {
        shopId: item.shopId,
        shopName: item.shopName,
        shopLogo: item.shopLogo,
        deliveryFee: Number(item.deliveryFee || 0),
        items: [],
      };
    }
    acc[item.shopId].items.push(item);
    return acc;
  }, {}));

  const grandTotal = groups.reduce((sum, g) => {
    const subtotal = g.items.reduce((s, it) => s + it.price * it.quantity, 0);
    return sum + subtotal + g.deliveryFee;
  }, 0);

  if (groups.length === 0) {
    return (
      <div className="cart-page page-enter">
        <div className="container">
          <div className="page-hero-block">
            <p className="section-kicker">سلة التسوق</p>
            <h1 className="page-title">سلتك فارغة حالياً</h1>
            <p className="section-sub">لم تقم بإضافة أي منتجات بعد. تصفّح المحلات واختر ما يناسبك.</p>
          </div>
          <div className="empty-state">
            <div className="empty-icon">🛒</div>
            <h3>ابدأ التسوّق الآن</h3>
            <p>المنتجات التي تضيفها ستظهر هنا، مقسّمة حسب كل محل.</p>
            <Link to="/" className="btn btn-primary" style={{ marginTop: 18 }}>تصفّح المحلات</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page page-enter">
      <div className="container">
        <div className="page-hero-block cart-hero">
          <div>
            <p className="section-kicker">سلة التسوق</p>
            <h1 className="page-title">سلتك</h1>
            <p className="section-sub">السلة مقسّمة حسب كل محل، ويمكنك إتمام طلب كل محل بشكل منفصل.</p>
          </div>
          <div className="cart-hero-summary">
            <span className="cart-hero-count">{groups.length} {groups.length === 1 ? 'محل' : 'محلات'}</span>
            <span className="cart-hero-total">الإجمالي التقديري: <strong>{formatPrice(grandTotal)}</strong></span>
          </div>
        </div>

        <div className="cart-groups">
          {groups.map((group) => {
            const subtotal = group.items.reduce((s, it) => s + it.price * it.quantity, 0);
            const total = subtotal + group.deliveryFee;
            return (
              <section key={group.shopId} className="cart-shop-card">
                <div className="cart-shop-head">
                  <div className="cart-shop-id">
                    {group.shopLogo ? (
                      <img src={group.shopLogo} alt="" className="cart-shop-logo" />
                    ) : (
                      <div className="cart-shop-logo cart-shop-logo-fallback">🏪</div>
                    )}
                    <div>
                      <p className="cart-shop-label">طلبات من</p>
                      <h2 className="cart-shop-name">{group.shopName}</h2>
                    </div>
                  </div>
                  <button type="button" className="cart-clear-shop" onClick={() => clearShopCart(group.shopId)}>
                    إفراغ منتجات المحل
                  </button>
                </div>

                <div className="cart-items">
                  {group.items.map((item) => (
                    <div key={`${item.shopId}-${item.productId}`} className="cart-item">
                      <div className="cart-item-media">
                        {item.image ? <img src={item.image} alt={item.name} /> : <div className="cart-item-img-fallback">📦</div>}
                      </div>
                      <div className="cart-item-body">
                        <div className="cart-item-top">
                          <div>
                            <h3 className="cart-item-name">{item.name}</h3>
                            <p className="cart-item-price">{formatPrice(item.price)}</p>
                          </div>
                          <button
                            type="button"
                            className="cart-remove"
                            onClick={() => removeFromCart(item.productId, item.shopId)}
                            aria-label={`حذف ${item.name}`}
                            title="حذف المنتج"
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path d="M6 7l1 12h10l1-12M9 7V5h6v2M4 7h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                        </div>

                        <div className="cart-item-bottom">
                          <div className="qty-control" aria-label={`كمية ${item.name}`}>
                            <button type="button" className="qty-btn" onClick={() => updateCartQty(item.productId, item.shopId, -1)} aria-label="تقليل الكمية">−</button>
                            <span className="qty-value">{item.quantity}</span>
                            <button type="button" className="qty-btn" onClick={() => updateCartQty(item.productId, item.shopId, 1)} aria-label="زيادة الكمية">+</button>
                          </div>
                          <div className="cart-item-line-total">
                            <span>الإجمالي</span>
                            <strong>{formatPrice(item.price * item.quantity)}</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-shop-footer">
                  <div className="cart-shop-totals">
                    <div className="cart-total-row">
                      <span>مجموع المنتجات</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="cart-total-row">
                      <span>رسوم التوصيل</span>
                      <span>{group.deliveryFee > 0 ? formatPrice(group.deliveryFee) : 'مجاناً'}</span>
                    </div>
                    <div className="cart-total-row cart-total-row-main">
                      <span>إجمالي {group.shopName}</span>
                      <strong>{formatPrice(total)}</strong>
                    </div>
                  </div>
                  <div className="cart-shop-actions">
                    <p className="cart-shop-note">يتم إتمام طلب هذا المحل بشكل منفصل.</p>
                    <button type="button" className="btn btn-primary" onClick={() => navigate(`/checkout/${group.shopId}`)}>
                      إتمام طلب هذا المحل
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <div className="cart-grand-total">
          <div>
            <p className="cart-grand-label">الإجمالي التقديري لجميع المحلات</p>
            <p className="cart-grand-note">يشمل مجموع المنتجات ورسوم التوصيل لكل محل على حدة.</p>
          </div>
          <div className="cart-grand-value">{formatPrice(grandTotal)}</div>
        </div>
      </div>
    </div>
  );
}
