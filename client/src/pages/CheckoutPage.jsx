import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { formatPrice } from '../lib/api.js';
import './CheckoutPage.css';

export default function CheckoutPage() {
  const { shopId } = useParams();
  const sid = Number(shopId);
  const navigate = useNavigate();
  const { cart, selectedArea, user, placeOrder, clearShopCart, showToast } = useApp();

  const group = useMemo(() => {
    const items = cart.filter((it) => it.shopId === sid);
    if (!items.length) return null;
    return {
      shopId: sid,
      shopName: items[0].shopName,
      shopLogo: items[0].shopLogo,
      deliveryFee: Number(items[0].deliveryFee || 0),
      items,
    };
  }, [cart, sid]);

  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!group) {
    return (
      <div className="checkout-page page-enter">
        <div className="container">
          <div className="page-hero-block">
            <p className="section-kicker">إتمام الطلب</p>
            <h1 className="page-title">لا توجد منتجات لهذا المحل</h1>
            <p className="section-sub">يبدو أن سلة هذا المحل فارغة. يمكنك العودة إلى السلة أو متابعة التصفح.</p>
          </div>
          <div className="empty-state">
            <div className="empty-icon">🧾</div>
            <h3>السلة فارغة</h3>
            <p>أضف منتجات من المحل أولاً ثم عُد لإتمام الطلب.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
              <Link to="/cart" className="btn btn-primary">العودة إلى السلة</Link>
              <Link to="/" className="btn btn-ghost">تصفّح المحلات</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const subtotal = group.items.reduce((s, it) => s + it.price * it.quantity, 0);
  const total = subtotal + group.deliveryFee;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('يرجى تسجيل الدخول أولاً لإتمام الطلب.');
      showToast('يرجى تسجيل الدخول قبل إتمام الطلب.', 'error');
      return;
    }
    if (!address.trim()) {
      setError('يرجى إدخال عنوان التوصيل.');
      return;
    }
    const phoneClean = phone.trim();
    if (!phoneClean || phoneClean.length < 8) {
      setError('يرجى إدخال رقم موبايل صحيح.');
      return;
    }

    setSubmitting(true);
    try {
      const order = placeOrder({
        shopId: group.shopId,
        shopName: group.shopName,
        shopLogo: group.shopLogo,
        customerId: user.id,
        customerName: user.name,
        phone: phoneClean,
        address: address.trim(),
        areaName: selectedArea?.name || 'الشيخ زايد',
        notes: notes.trim(),
        paymentMethod: 'cash',
        deliveryFee: group.deliveryFee,
        subtotal,
        total,
        items: group.items.map((it) => ({
          productId: it.productId,
          name: it.name,
          price: it.price,
          quantity: it.quantity,
          image: it.image,
          lineTotal: it.price * it.quantity,
        })),
      });
      clearShopCart(group.shopId);
      showToast('تم استلام طلبك بنجاح. شكراً لثقتك في سوقنا.', 'success');
      navigate('/orders', { state: { placedOrderId: order.id } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page page-enter">
      <div className="container">
        <div className="page-hero-block">
          <p className="section-kicker">إتمام الطلب</p>
          <h1 className="page-title">تأكيد طلبك من {group.shopName}</h1>
          <p className="section-sub">راجع تفاصيل الطلب وأكمل بيانات التوصيل. يتم إنشاء الطلب لهذا المحل فقط.</p>
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">
            {!user && (
              <div className="checkout-notice">
                <div className="checkout-notice-icon">!</div>
                <div className="checkout-notice-body">
                  <strong>تسجيل الدخول مطلوب</strong>
                  <p>يمكنك تصفح السلة الآن، لكن يلزم تسجيل الدخول لإتمام الطلب.</p>
                </div>
                <Link to="/login" className="btn btn-primary checkout-notice-btn">تسجيل الدخول</Link>
              </div>
            )}

            <form className="checkout-card" onSubmit={handleSubmit}>
              <div className="checkout-card-head">
                <h2>بيانات التوصيل</h2>
                <p>أدخل البيانات بدقة ليصل طلبك إليك دون تأخير.</p>
              </div>

              {error && <div className="form-error" role="alert">{error}</div>}

              <div className="form-grid">
                <label className="field field-full">
                  <span className="field-label">عنوان التوصيل داخل الشيخ زايد <span className="req">*</span></span>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="مثال: الحي الثامن، مجاورة 3، فيلا 12"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="street-address"
                  />
                  <span className="field-hint">
                    منطقة التوصيل المحددة: <strong>{selectedArea?.name || 'لم يتم تحديد منطقة بعد'}</strong>
                  </span>
                </label>

                <label className="field">
                  <span className="field-label">رقم الموبايل <span className="req">*</span></span>
                  <input
                    type="tel"
                    className="field-input"
                    placeholder="01xxxxxxxxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    dir="ltr"
                  />
                </label>

                <label className="field">
                  <span className="field-label">طريقة الدفع</span>
                  <div className="payment-option selected">
                    <span className="payment-radio" aria-hidden="true"><span /></span>
                    <div>
                      <span className="payment-title">الدفع عند الاستلام</span>
                      <span className="payment-sub">ادفع نقداً عند استلام طلبك من المحل.</span>
                    </div>
                  </div>
                </label>

                <label className="field field-full">
                  <span className="field-label">ملاحظات الطلب (اختياري)</span>
                  <textarea
                    className="field-input field-textarea"
                    placeholder="أي ملاحظات للتاجر أو للتوصيل..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                  />
                </label>
              </div>

              <div className="checkout-form-actions">
                <Link to="/cart" className="btn btn-ghost">العودة إلى السلة</Link>
                <button type="submit" className="btn btn-primary checkout-submit" disabled={submitting}>
                  {submitting ? 'جارٍ تأكيد الطلب...' : 'تأكيد الطلب'}
                </button>
              </div>
            </form>
          </div>

          <aside className="checkout-summary">
            <div className="summary-card">
              <div className="summary-shop">
                {group.shopLogo ? <img src={group.shopLogo} alt="" className="summary-shop-logo" /> : <div className="summary-shop-logo summary-shop-logo-fallback">🏪</div>}
                <div>
                  <p className="summary-shop-label">ملخص الطلب</p>
                  <h3 className="summary-shop-name">{group.shopName}</h3>
                </div>
              </div>

              <div className="summary-items">
                {group.items.map((item) => (
                  <div key={`${item.shopId}-${item.productId}`} className="summary-item">
                    <div className="summary-item-main">
                      <span className="summary-item-qty">{item.quantity}×</span>
                      <span className="summary-item-name">{item.name}</span>
                    </div>
                    <span className="summary-item-price">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="summary-totals">
                <div className="summary-row">
                  <span>مجموع المنتجات</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>رسوم التوصيل</span>
                  <span>{group.deliveryFee > 0 ? formatPrice(group.deliveryFee) : 'مجاناً'}</span>
                </div>
                <div className="summary-row summary-row-total">
                  <span>الإجمالي</span>
                  <strong>{formatPrice(total)}</strong>
                </div>
              </div>

              <div className="summary-note">
                <span className="summary-note-icon">ℹ</span>
                <p>هذا الطلب خاص بـ <strong>{group.shopName}</strong> فقط. المحل هو المسؤول عن التوصيل وتحصيل المبلغ.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
