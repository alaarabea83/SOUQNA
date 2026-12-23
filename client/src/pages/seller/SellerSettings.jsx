import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { fetchShopForSeller, getShopOverride, setShopOverride, ensureOverride, mergeShopWithOverride } from '../../lib/seller.js';
import './SellerSettings.css';

export default function SellerSettings() {
  const { areas, showToast, user } = useApp();
  const { shopInfo, setShopInfo } = useOutletContext() || {};
  const shopId = shopInfo?.shopId || shopInfo?.shop?.id;
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    delivery_fee: '',
    opens_at: '09:00',
    closes_at: '23:00',
    is_open: true,
  });
  const [deliveryAreas, setDeliveryAreas] = useState([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!user || user.role !== 'seller') return;
      setLoading(true);
      try {
        const data = await fetchShopForSeller(user);
        if (!mounted) return;
        const ov = ensureOverride(data.shop.id, data.shop, areas, data.deliversTo);
        const merged = mergeShopWithOverride(data.shop, ov);
        setForm({
          name: merged.name || '',
          description: merged.description || '',
          delivery_fee: String(merged.delivery_fee ?? 0),
          opens_at: merged.opens_at || '09:00',
          closes_at: merged.closes_at || '23:00',
          is_open: !!merged.is_open,
        });
        // normalize deliveryAreas against full areas list
        const ovAreas = Array.isArray(ov.deliveryAreas) && ov.deliveryAreas.length
          ? ov.deliveryAreas
          : (areas || []).map((a) => ({ id: a.id, name: a.name, enabled: (data.deliversTo || []).some((d) => d.id === a.id), fee: Number(merged.delivery_fee ?? 0), time: 30 }));
        // ensure all current areas exist
        const byId = new Map(ovAreas.map((a) => [Number(a.id), a]));
        const normalized = (areas || []).map((a) => {
          const ex = byId.get(Number(a.id));
          return {
            id: a.id,
            name: a.name,
            enabled: ex ? !!ex.enabled : false,
            fee: ex?.fee ?? Number(merged.delivery_fee ?? 0),
            time: ex?.time ?? 30,
          };
        });
        setDeliveryAreas(normalized);
        setInitialized(true);
        if (setShopInfo) setShopInfo((prev) => ({ ...(prev || {}), ...data, shop: merged }));
      } catch (e) {
        if (mounted) showToast(e.message || 'تعذّر تحميل إعدادات المحل.', 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (areas.length || !loading) load();
    return () => { mounted = false; };
    // eslint-disable-next-line
  }, [user?.id, areas.length]);

  const enabledCount = useMemo(() => deliveryAreas.filter((a) => a.enabled).length, [deliveryAreas]);

  const toggleArea = (id) => {
    setDeliveryAreas((prev) => prev.map((a) => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };
  const setAllAreas = (enabled) => {
    setDeliveryAreas((prev) => prev.map((a) => ({ ...a, enabled })));
  };

  const onSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { showToast('يرجى إدخال اسم المحل.', 'error'); return; }
    const fee = Number(form.delivery_fee);
    if (!Number.isFinite(fee) || fee < 0) { showToast('يرجى إدخال رسوم توصيل صحيحة.', 'error'); return; }
    if (enabledCount === 0) { showToast('يرجى اختيار منطقة توصيل واحدة على الأقل.', 'error'); return; }

    setSaving(true);
    try {
      const patch = {
        name: form.name.trim(),
        description: form.description.trim(),
        delivery_fee: fee,
        opens_at: form.opens_at,
        closes_at: form.closes_at,
        is_open: !!form.is_open,
        deliveryAreas: deliveryAreas.map((a) => ({ ...a, fee, time: a.time ?? 30 })),
      };
      const ov = setShopOverride(shopId, patch);
      if (setShopInfo) {
        setShopInfo((prev) => {
          const baseShop = prev?.shop || {};
          return { ...(prev || {}), shop: mergeShopWithOverride({ ...baseShop, ...patch, delivery_fee: fee, is_open: form.is_open ? 1 : 0 }, ov) };
        });
      }
      showToast('تم حفظ إعدادات المحل بنجاح.', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="seller-settings-page">
      <div className="s-page-head">
        <div>
          <h2 className="s-page-title">إعدادات المحل</h2>
          <p className="s-page-sub">عدّل بيانات محلك ومناطق التوصيل ومواعيد العمل. سيتم حفظ التغييرات على هذا الجهاز.</p>
        </div>
        <div className={`ss-open-state ${form.is_open ? 'open' : 'closed'}`}>
          <span className="dot" />
          {form.is_open ? 'المحل مفتوح' : 'المحل مغلق'}
        </div>
      </div>

      <form className="ss-layout" onSubmit={onSave}>
        <div className="ss-main">
          <section className="s-card s-card-pad">
            <div className="ss-section-head">
              <h3>بيانات المحل</h3>
              <p>الاسم الذي يظهر للعملاء داخل سوقنا.</p>
            </div>
            <div className="ss-grid">
              <label className="s-field">
                <span className="s-label">اسم المحل *</span>
                <input className="s-input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="اسم المحل" />
              </label>
              <label className="s-field">
                <span className="s-label">رسوم التوصيل (ج.م) *</span>
                <input className="s-input" type="number" min="0" step="1" value={form.delivery_fee} onChange={(e) => setForm((p) => ({ ...p, delivery_fee: e.target.value }))} placeholder="0" />
              </label>
              <label className="s-field ss-field-full">
                <span className="s-label">وصف المحل</span>
                <textarea className="s-textarea" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="وصف مختصر يظهر في صفحة المحل..." />
              </label>
            </div>
          </section>

          <section className="s-card s-card-pad">
            <div className="ss-section-head ss-section-head-row">
              <div>
                <h3>مناطق التوصيل</h3>
                <p>حدد المناطق التي يصل إليها محلك داخل الشيخ زايد. ({enabledCount} منطقة مفعّلة)</p>
              </div>
              <div className="ss-areas-actions">
                <button type="button" className="ss-link-btn" onClick={() => setAllAreas(true)}>تحديد الكل</button>
                <button type="button" className="ss-link-btn muted" onClick={() => setAllAreas(false)}>إلغاء الكل</button>
              </div>
            </div>
            {loading && !initialized ? (
              <div className="ss-loading">جارٍ تحميل المناطق...</div>
            ) : (
              <div className="ss-areas">
                {deliveryAreas.map((area) => (
                  <label key={area.id} className={`ss-area ${area.enabled ? 'enabled' : ''}`}>
                    <input type="checkbox" checked={!!area.enabled} onChange={() => toggleArea(area.id)} />
                    <span className="ss-area-name">{area.name}</span>
                  </label>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="ss-side">
          <section className="s-card s-card-pad">
            <div className="ss-section-head">
              <h3>مواعيد العمل</h3>
              <p>حدد وقت الفتح والإغلاق.</p>
            </div>
            <div className="ss-grid ss-grid-1">
              <label className="s-field">
                <span className="s-label">يفتح من</span>
                <input className="s-input" type="time" value={form.opens_at} onChange={(e) => setForm((p) => ({ ...p, opens_at: e.target.value }))} />
              </label>
              <label className="s-field">
                <span className="s-label">يغلق في</span>
                <input className="s-input" type="time" value={form.closes_at} onChange={(e) => setForm((p) => ({ ...p, closes_at: e.target.value }))} />
              </label>
            </div>
          </section>

          <section className="s-card s-card-pad">
            <div className="ss-section-head">
              <h3>حالة المحل</h3>
              <p>عند إغلاق المحل سيظهر للعملاء أنه مغلق حالياً.</p>
            </div>
            <label className="ss-toggle-row">
              <div className="ss-toggle-meta">
                <span className="ss-toggle-title">{form.is_open ? 'المحل مفتوح الآن' : 'المحل مغلق مؤقتاً'}</span>
                <span className="ss-toggle-sub">{form.is_open ? 'يمكن للعملاء تصفح المنتجات وإضافة طلبات.' : 'يمكنك إعادة فتح المحل في أي وقت.'}</span>
              </div>
              <button
                type="button"
                className={`ss-switch ${form.is_open ? 'on' : ''}`}
                onClick={() => setForm((p) => ({ ...p, is_open: !p.is_open }))}
                aria-pressed={form.is_open}
                aria-label="تبديل حالة المحل"
              >
                <span className="ss-switch-knob" />
              </button>
            </label>
          </section>

          <div className="ss-save-bar s-card s-card-pad">
            <p className="ss-save-note">التغييرات تُحفظ محلياً (localStorage) وتظهر للعميل عند فتح صفحة المحل.</p>
            <button type="submit" className="s-btn s-btn-primary ss-save-btn" disabled={saving || loading}>
              {saving ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
