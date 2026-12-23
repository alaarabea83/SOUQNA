import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { formatPrice } from '../lib/api.js';
import './OrdersPage.css';

const STATUS_MAP = {
  new: { label: 'جديد', className: 'status-new' },
  preparing: { label: 'قيد التجهيز', className: 'status-preparing' },
  delivered: { label: 'تم التوصيل', className: 'status-delivered' },
  cancelled: { label: 'ملغي', className: 'status-cancelled' },
};

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  } catch {
    return iso;
  }
}

export default function OrdersPage() {
  const { orders, user } = useApp();
  const location = useLocation();
  const placedOrderId = location.state?.placedOrderId;
  const [expandedId, setExpandedId] = useState(placedOrderId || null);

  const myOrders = user ? orders.filter((o) => o.customerId === user.id) : orders;

  return (
    <div className="orders-page page-enter">
      <div className="container">
        <div className="page-hero-block orders-hero">
          <div>
            <p className="section-kicker">طلباتي</p>
            <h1 className="page-title">متابعة طلباتك</h1>
            <p className="section-sub">هنا تجد الطلبات التي قمت بها، مع حالة كل طلب وتفاصيله.</p>
          </div>
          {user && <div className="orders-user-pill">حساب: {user.name}</div>}
        </div>

        {placedOrderId && (
          <div className="order-success-banner">
            <span className="order-success-icon">✓</span>
            <div>
              <strong>تم استلام طلبك بنجاح</strong>
              <p>رقم الطلب: <span dir="ltr" className="order-id-inline">{placedOrderId}</span>. يمكنك متابعة حالته من هنا.</p>
            </div>
          </div>
        )}

        {myOrders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <h3>لا توجد طلبات بعد</h3>
            <p>عندما تقوم بإتمام طلب من أي محل، سيظهر هنا مع حالته وتفاصيله كاملة.</p>
            <Link to="/" className="btn btn-primary" style={{ marginTop: 18 }}>ابدأ التسوّق</Link>
          </div>
        ) : (
          <div className="orders-list">
            {myOrders.map((order) => {
              const status = STATUS_MAP[order.status] || STATUS_MAP.new;
              const isOpen = expandedId === order.id;
              const itemsCount = (order.items || []).reduce((s, it) => s + (it.quantity || 0), 0);
              return (
                <article key={order.id} className={`order-card ${isOpen ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="order-card-head"
                    onClick={() => setExpandedId(isOpen ? null : order.id)}
                    aria-expanded={isOpen}
                  >
                    <div className="order-head-right">
                      {order.shopLogo ? (
                        <img src={order.shopLogo} alt="" className="order-shop-logo" />
                      ) : (
                        <div className="order-shop-logo order-shop-logo-fallback">🏪</div>
                      )}
                      <div className="order-head-main">
                        <div className="order-head-topline">
                          <h2 className="order-shop-name">{order.shopName}</h2>
                          <span className={`order-status ${status.className}`}>{status.label}</span>
                        </div>
                        <div className="order-meta">
                          <span className="order-meta-item">رقم الطلب: <span dir="ltr">{order.id}</span></span>
                          <span className="meta-dot" aria-hidden="true" />
                          <span className="order-meta-item">{formatDate(order.createdAt)}</span>
                          <span className="meta-dot" aria-hidden="true" />
                          <span className="order-meta-item">{itemsCount} {itemsCount === 1 ? 'منتج' : 'منتجات'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="order-head-left">
                      <span className="order-total">{formatPrice(order.total)}</span>
                      <span className="order-toggle">{isOpen ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="order-details">
                      <div className="order-details-grid">
                        <div className="order-detail-block">
                          <h3>المنتجات</h3>
                          <div className="order-items">
                            {(order.items || []).map((item, idx) => (
                              <div key={`${item.productId}-${idx}`} className="order-item">
                                <div className="order-item-main">
                                  <span className="order-item-qty">{item.quantity}×</span>
                                  <span className="order-item-name">{item.name}</span>
                                </div>
                                <span className="order-item-price">{formatPrice(item.lineTotal ?? item.price * item.quantity)}</span>
                              </div>
                            ))}
                          </div>
                          <div className="order-totals">
                            <div className="order-total-row">
                              <span>مجموع المنتجات</span>
                              <span>{formatPrice(order.subtotal)}</span>
                            </div>
                            <div className="order-total-row">
                              <span>رسوم التوصيل</span>
                              <span>{order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : 'مجاناً'}</span>
                            </div>
                            <div className="order-total-row order-total-row-main">
                              <span>الإجمالي</span>
                              <strong>{formatPrice(order.total)}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="order-detail-block">
                          <h3>تفاصيل التوصيل</h3>
                          <div className="order-info-list">
                            <div className="order-info-row">
                              <span className="order-info-label">الاسم</span>
                              <span className="order-info-value">{order.customerName || '-'}</span>
                            </div>
                            <div className="order-info-row">
                              <span className="order-info-label">رقم الموبايل</span>
                              <span className="order-info-value" dir="ltr">{order.phone || '-'}</span>
                            </div>
                            <div className="order-info-row">
                              <span className="order-info-label">المنطقة</span>
                              <span className="order-info-value">{order.areaName || 'الشيخ زايد'}</span>
                            </div>
                            <div className="order-info-row">
                              <span className="order-info-label">العنوان</span>
                              <span className="order-info-value">{order.address || '-'}</span>
                            </div>
                            <div className="order-info-row">
                              <span className="order-info-label">طريقة الدفع</span>
                              <span className="order-info-value">الدفع عند الاستلام</span>
                            </div>
                            {order.notes && (
                              <div className="order-info-row">
                                <span className="order-info-label">ملاحظات</span>
                                <span className="order-info-value">{order.notes}</span>
                              </div>
                            )}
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
    </div>
  );
}
