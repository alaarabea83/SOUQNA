import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { formatPrice } from '../../lib/api.js';
import { nextStatus } from '../../lib/seller.js';
import './SellerOrders.css';

const STATUS_LABEL = { new: 'جديد', preparing: 'قيد التجهيز', delivered: 'تم التوصيل', cancelled: 'ملغي' };
const FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'new', label: 'جديد' },
  { id: 'preparing', label: 'قيد التجهيز' },
  { id: 'delivered', label: 'تم التوصيل' },
  { id: 'cancelled', label: 'ملغي' },
];

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
  } catch { return iso || '-'; }
}

export default function SellerOrders() {
  const { orders, updateOrderStatus, showToast } = useApp();
  const { shopInfo } = useOutletContext() || {};
  const shopId = shopInfo?.shopId || shopInfo?.shop?.id;
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);

  const shopOrders = useMemo(() => {
    return (orders || []).filter((o) => Number(o.shopId) === Number(shopId));
  }, [orders, shopId]);

  const counts = useMemo(() => {
    const c = { all: shopOrders.length, new: 0, preparing: 0, delivered: 0, cancelled: 0 };
    shopOrders.forEach((o) => { if (c[o.status] != null) c[o.status] += 1; });
    return c;
  }, [shopOrders]);

  const visible = useMemo(() => {
    if (filter === 'all') return shopOrders;
    return shopOrders.filter((o) => o.status === filter);
  }, [shopOrders, filter]);

  const moveNext = (order) => {
    const ns = nextStatus(order.status);
    if (!ns) return;
    updateOrderStatus(order.id, ns);
    showToast(ns === 'preparing' ? 'تم نقل الطلب إلى حالة "قيد التجهيز".' : 'تم تسجيل الطلب كـ "تم التوصيل".', 'success');
  };

  const cancel = (order) => {
    if (order.status === 'cancelled' || order.status === 'delivered') return;
    const ok = window.confirm(`هل تريد إلغاء الطلب ${order.id}؟`);
    if (!ok) return;
    updateOrderStatus(order.id, 'cancelled');
    showToast('تم إلغاء الطلب.', 'info');
  };

  return (
    <div className="seller-orders-page">
      <div className="s-page-head">
        <div>
          <h2 className="s-page-title">طلبات المحل</h2>
          <p className="s-page-sub">تابع الطلبات الواردة لمحلك وغيّر حالتها خطوة بخطوة.</p>
        </div>
        <div className="so-count-pill">{counts.all} طلب</div>
      </div>

      <div className="so-filters">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`so-filter ${filter === f.id ? 'active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            <span>{f.label}</span>
            <span className="so-filter-count">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="s-card s-empty">
          <div className="s-empty-icon">🧾</div>
          <h3>لا توجد طلبات في هذا القسم</h3>
          <p>{shopOrders.length === 0 ? 'عندما يطلب أحد العملاء من محلك ستظهر الطلبات هنا بكل التفاصيل.' : 'جرّب اختيار حالة أخرى لعرض الطلبات.'}</p>
        </div>
      ) : (
        <div className="so-list">
          {visible.map((order) => {
            const isOpen = expanded === order.id;
            const ns = nextStatus(order.status);
            const itemsCount = (order.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
            return (
              <article key={order.id} className={`s-card so-card ${isOpen ? 'is-open' : ''}`}>
                <div className="so-card-head" onClick={() => setExpanded(isOpen ? null : order.id)} role="button" tabIndex={0} onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' ')setExpanded(isOpen?null:order.id);}}>
                  <div className="so-head-main">
                    <div className="so-head-top">
                      <span className="so-order-id" dir="ltr">{order.id}</span>
                      <span className={`s-badge s-badge-${order.status || 'new'}`}>{STATUS_LABEL[order.status] || order.status}</span>
                    </div>
                    <div className="so-head-meta">
                      <span className="so-customer">{order.customerName || 'عميل'}</span>
                      <span className="so-dot" />
                      <span>{formatDate(order.createdAt)}</span>
                      <span className="so-dot" />
                      <span>{itemsCount} {itemsCount === 1 ? 'منتج' : 'منتجات'}</span>
                    </div>
                  </div>
                  <div className="so-head-side">
                    <span className="so-total">{formatPrice(order.total)}</span>
                    <span className="so-toggle">{isOpen ? 'إخفاء' : 'التفاصيل'}</span>
                  </div>
                </div>

                <div className="so-card-actions">
                  {ns && (
                    <button type="button" className="s-btn s-btn-primary s-btn-sm" onClick={() => moveNext(order)}>
                      {ns === 'preparing' ? 'بدء التجهيز' : 'تم التوصيل'}
                    </button>
                  )}
                  {order.status !== 'cancelled' && order.status !== 'delivered' && (
                    <button type="button" className="s-btn s-btn-danger s-btn-sm" onClick={() => cancel(order)}>إلغاء الطلب</button>
                  )}
                  {order.status === 'delivered' && <span className="so-done-note">تم تسليم هذا الطلب بنجاح.</span>}
                  {order.status === 'cancelled' && <span className="so-done-note muted">تم إلغاء هذا الطلب.</span>}
                </div>

                {isOpen && (
                  <div className="so-details">
                    <div className="so-details-grid">
                      <div className="so-detail-block">
                        <h3>بيانات العميل</h3>
                        <div className="so-info-box">
                          <div className="so-info-row"><span>الاسم</span><strong>{order.customerName || '-'}</strong></div>
                          <div className="so-info-row"><span>رقم الموبايل</span><strong dir="ltr">{order.phone || '-'}</strong></div>
                          <div className="so-info-row"><span>المنطقة</span><strong>{order.areaName || 'الشيخ زايد'}</strong></div>
                          <div className="so-info-row"><span>العنوان</span><strong>{order.address || '-'}</strong></div>
                          <div className="so-info-row"><span>طريقة الدفع</span><strong>الدفع عند الاستلام</strong></div>
                          {order.notes && <div className="so-info-row"><span>ملاحظات</span><strong>{order.notes}</strong></div>}
                        </div>
                      </div>
                      <div className="so-detail-block">
                        <h3>المنتجات</h3>
                        <div className="so-items">
                          {(order.items || []).map((item, idx) => (
                            <div key={`${item.productId}-${idx}`} className="so-item">
                              <div className="so-item-main">
                                <span className="so-item-qty">{item.quantity}×</span>
                                <span className="so-item-name">{item.name}</span>
                              </div>
                              <span className="so-item-price">{formatPrice(item.lineTotal ?? (Number(item.price) * Number(item.quantity || 0)))}</span>
                            </div>
                          ))}
                        </div>
                        <div className="so-totals">
                          <div className="so-total-row"><span>مجموع المنتجات</span><span>{formatPrice(order.subtotal)}</span></div>
                          <div className="so-total-row"><span>رسوم التوصيل</span><span>{Number(order.deliveryFee) > 0 ? formatPrice(order.deliveryFee) : 'مجاناً'}</span></div>
                          <div className="so-total-row main"><span>الإجمالي</span><strong>{formatPrice(order.total)}</strong></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
