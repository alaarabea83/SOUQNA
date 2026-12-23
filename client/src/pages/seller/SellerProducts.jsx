import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { formatPrice } from '../../lib/api.js';
import { fetchShopForSeller, getShopOverride, mergeProductsWithOverride, upsertCustomProduct, deleteProduct, setEditedProduct, newCustomProductId } from '../../lib/seller.js';
import './SellerProducts.css';

const EMPTY_FORM = { name: '', price: '', description: '', image_url: '', is_available: true };

export default function SellerProducts() {
  const { user, showToast } = useApp();
  const { shopInfo, setShopInfo } = useOutletContext() || {};
  const shopId = shopInfo?.shopId || shopInfo?.shop?.id;
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null); // null | 'new' | productId
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!user || user.role !== 'seller') return;
    setLoading(true);
    try {
      const data = await fetchShopForSeller(user);
      const ov = getShopOverride(data.shop.id);
      const merged = mergeProductsWithOverride(data.products || [], ov, data.shop.id);
      setProducts(merged);
      if (setShopInfo) setShopInfo((prev) => ({ ...(prev || {}), ...data }));
    } catch (e) {
      showToast(e.message || 'تعذّر تحميل المنتجات.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user?.id]);

  const openNew = () => {
    setEditing('new');
    setForm({ ...EMPTY_FORM });
  };
  const openEdit = (p) => {
    setEditing(String(p.id));
    setForm({
      name: p.name || '',
      price: String(p.price ?? ''),
      description: p.description || '',
      image_url: p.image_url || '',
      is_available: !!p.is_available,
    });
  };
  const closeForm = () => { setEditing(null); setForm(EMPTY_FORM); };

  const onSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) { showToast('يرجى إدخال اسم المنتج.', 'error'); return; }
    const price = Number(form.price);
    if (!Number.isFinite(price) || price <= 0) { showToast('يرجى إدخال سعر صحيح.', 'error'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        price,
        description: form.description.trim(),
        image_url: form.image_url.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&h=900&fit=crop&auto=format&q=70',
        is_available: !!form.is_available,
      };
      if (editing === 'new') {
        const product = {
          id: newCustomProductId(),
          shop_id: shopId,
          name: payload.name,
          description: payload.description,
          price: payload.price,
          image_url: payload.image_url,
          image_thumb_url: payload.image_url,
          is_available: payload.is_available ? 1 : 0,
          is_offer: 0,
          offer_price: null,
          sort_order: 0,
          created_at: new Date().toISOString(),
          _custom: true,
        };
        upsertCustomProduct(shopId, product);
        setProducts((prev) => [product, ...prev]);
        showToast('تمت إضافة المنتج بنجاح.', 'success');
      } else {
        const target = products.find((p) => String(p.id) === String(editing));
        if (!target) return;
        if (target._custom || String(target.id).startsWith('c-')) {
          const updated = { ...target, ...payload, is_available: payload.is_available ? 1 : 0 };
          upsertCustomProduct(shopId, updated);
          setProducts((prev) => prev.map((p) => String(p.id) === String(editing) ? updated : p));
        } else {
          setEditedProduct(shopId, editing, { ...payload, is_available: payload.is_available ? 1 : 0 });
          setProducts((prev) => prev.map((p) => String(p.id) === String(editing) ? { ...p, ...payload, is_available: payload.is_available ? 1 : 0 } : p));
        }
        showToast('تم حفظ تعديلات المنتج.', 'success');
      }
      closeForm();
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = (p) => {
    const next = !p.is_available;
    if (p._custom || String(p.id).startsWith('c-')) {
      const updated = { ...p, is_available: next ? 1 : 0 };
      upsertCustomProduct(shopId, updated);
    } else {
      setEditedProduct(shopId, p.id, { is_available: next ? 1 : 0 });
    }
    setProducts((prev) => prev.map((x) => String(x.id) === String(p.id) ? { ...x, is_available: next ? 1 : 0 } : x));
    showToast(next ? 'تم تفعيل المنتج.' : 'تم إيقاف المنتج مؤقتاً.', 'info');
  };

  const onDelete = (p) => {
    const ok = window.confirm(`هل تريد حذف "${p.name}" من قائمة المنتجات؟`);
    if (!ok) return;
    deleteProduct(shopId, p.id, p._custom || String(p.id).startsWith('c-'));
    setProducts((prev) => prev.filter((x) => String(x.id) !== String(p.id)));
    showToast('تم حذف المنتج.', 'info');
  };

  const stats = useMemo(() => {
    const total = products.length;
    const available = products.filter((p) => !!p.is_available).length;
    return { total, available, unavailable: total - available };
  }, [products]);

  return (
    <div className="seller-products-page">
      <div className="s-page-head">
        <div>
          <h2 className="s-page-title">منتجاتي</h2>
          <p className="s-page-sub">أضف منتجات محلك وعدّل أسعارها وحالة توفرها. التعديلات تظهر للعملاء مباشرة.</p>
        </div>
        <button type="button" className="s-btn s-btn-primary" onClick={openNew}>+ إضافة منتج جديد</button>
      </div>

      <div className="sp-stats">
        <div className="sp-stat s-card"><span className="sp-stat-label">إجمالي المنتجات</span><strong className="sp-stat-value">{stats.total}</strong></div>
        <div className="sp-stat s-card"><span className="sp-stat-label">متوفر</span><strong className="sp-stat-value ok">{stats.available}</strong></div>
        <div className="sp-stat s-card"><span className="sp-stat-label">غير متوفر</span><strong className="sp-stat-value muted">{stats.unavailable}</strong></div>
      </div>

      {editing && (
        <div className="s-card s-card-pad sp-form-card">
          <div className="sp-form-head">
            <div>
              <h3 className="sp-form-title">{editing === 'new' ? 'إضافة منتج جديد' : 'تعديل المنتج'}</h3>
              <p className="sp-form-sub">املأ البيانات التالية ثم احفظ التغييرات.</p>
            </div>
            <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={closeForm}>إلغاء</button>
          </div>
          <form className="sp-form" onSubmit={onSave}>
            <div className="sp-form-grid">
              <label className="s-field">
                <span className="s-label">اسم المنتج *</span>
                <input className="s-input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="مثال: قميص قطني" />
              </label>
              <label className="s-field">
                <span className="s-label">السعر (ج.م) *</span>
                <input className="s-input" type="number" min="1" step="0.5" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} placeholder="0" />
              </label>
              <label className="s-field sp-field-full">
                <span className="s-label">رابط الصورة</span>
                <input className="s-input" value={form.image_url} onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))} placeholder="https://..." dir="ltr" />
                <span className="s-field-hint">يمكنك لصق رابط صورة. إذا تُرك فارغاً سيتم استخدام صورة افتراضية.</span>
              </label>
              <label className="s-field sp-field-full">
                <span className="s-label">وصف المنتج</span>
                <textarea className="s-textarea" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="وصف مختصر وواضح للمنتج..." />
              </label>
            </div>
            <label className="sp-check">
              <input type="checkbox" checked={!!form.is_available} onChange={(e) => setForm((p) => ({ ...p, is_available: e.target.checked }))} />
              <span>المنتج متوفر للطلب</span>
            </label>
            <div className="sp-form-actions">
              <button type="submit" className="s-btn s-btn-primary" disabled={saving}>{saving ? 'جارٍ الحفظ...' : 'حفظ المنتج'}</button>
              <button type="button" className="s-btn s-btn-ghost" onClick={closeForm}>إلغاء</button>
            </div>
          </form>
        </div>
      )}

      <div className="s-card">
        {loading ? (
          <div className="s-empty"><p>جارٍ تحميل المنتجات...</p></div>
        ) : products.length === 0 ? (
          <div className="s-empty">
            <div className="s-empty-icon">📦</div>
            <h3>لا توجد منتجات بعد</h3>
            <p>ابدأ بإضافة أول منتج لمحلّك ليظهر للعملاء.</p>
            <button type="button" className="s-btn s-btn-primary" style={{marginTop: 14}} onClick={openNew}>إضافة منتج</button>
          </div>
        ) : (
          <div className="sp-list">
            {products.map((p) => (
              <div key={p.id} className={`sp-row ${!p.is_available ? 'is-unavailable' : ''}`}>
                <div className="sp-row-media">
                  <img src={p.image_url} alt={p.name} loading="lazy" />
                </div>
                <div className="sp-row-main">
                  <div className="sp-row-top">
                    <div>
                      <h3 className="sp-row-name">{p.name}</h3>
                      <p className="sp-row-desc">{p.description || 'بدون وصف.'}</p>
                    </div>
                    <div className="sp-row-price-wrap">
                      <span className="sp-row-price">{formatPrice(p.price)}</span>
                      <span className={`s-badge ${p.is_available ? 's-badge-ok' : 's-badge-muted'}`}>{p.is_available ? 'متوفر' : 'غير متوفر'}</span>
                    </div>
                  </div>
                  <div className="sp-row-actions">
                    <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={() => toggleAvailability(p)}>
                      {p.is_available ? 'تعطيل مؤقت' : 'تفعيل'}
                    </button>
                    <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={() => openEdit(p)}>تعديل</button>
                    <button type="button" className="s-btn s-btn-danger s-btn-sm" onClick={() => onDelete(p)}>حذف</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
