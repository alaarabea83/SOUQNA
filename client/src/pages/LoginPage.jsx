import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import './LoginPage.css';

const DEMO_ACCOUNTS = [
  { role: 'customer', label: 'عميل', name: 'حساب عميل', icon: '👤', hint: 'تصفح واطلب من المحلات' },
  { role: 'seller', label: 'تاجر', name: 'حساب تاجر', icon: '🏪', hint: 'إدارة المحل والمنتجات' },
  { role: 'admin', label: 'إدارة', name: 'حساب الإدارة', icon: '⚙️', hint: 'إدارة السوق بالكامل' },
];

export default function LoginPage() {
  const { login, showToast, user } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!phone.trim() || !password.trim()) {
      setError('يرجى إدخال رقم الموبايل وكلمة المرور.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', { phone: phone.trim(), password });
      login(res.data);
      showToast(`مرحباً بك، ${res.data.user.name.split(' ')[0]}.`, 'success');
      const role = res.data?.user?.role;
      if (role === 'seller') navigate('/seller', { replace: true });
      else navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (role) => {
    setError('');
    setDemoLoading(role);
    try {
      const res = await api.post('/api/auth/demo', { role });
      login(res.data);
      showToast(`تم الدخول بالحساب التجريبي (${res.data.user.name}).`, 'success');
      if (res.data?.user?.role === 'seller') navigate('/seller', { replace: true });
      else if (res.data?.user?.role === 'admin') navigate('/', { replace: true });
      else navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر الدخول بالحساب التجريبي.');
    } finally {
      setDemoLoading('');
    }
  };

  if (user) {
    const isSeller = user.role === 'seller';
    return (
      <div className="login-page">
        <div className="container">
          <div className="login-card login-card-center">
            <div className="login-brand-mark">
              <span className="brand-s">S</span>
              <span className="brand-z">ز</span>
            </div>
            <h1 className="login-title">أنت مسجّل الدخول بالفعل</h1>
            <p className="login-sub">مرحباً {user.name}. يمكنك المتابعة من المكان المناسب.</p>
            <div className="login-actions-row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <a href={isSeller ? '/seller' : '/'} className="btn btn-primary">{isSeller ? 'الذهاب إلى لوحة التاجر' : 'الذهاب إلى الرئيسية'}</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="container login-layout">
        <div className="login-side">
          <p className="login-kicker">مرحباً بك في سوقنا</p>
          <h1 className="login-hero-title">تسوّق من أفضل محلات الشيخ زايد</h1>
          <p className="login-hero-sub">
            سجّل دخولك لتتمكن من إتمام طلباتك ومتابعة حالتها بسهولة. الدخول التجريبي متاح الآن للتجربة السريعة.
          </p>
          <div className="login-perks">
            <div className="perk"><span className="perk-icon">✓</span><span>تجربة سريعة بدون تعقيد</span></div>
            <div className="perk"><span className="perk-icon">✓</span><span>متابعة طلباتك من مكان واحد</span></div>
            <div className="perk"><span className="perk-icon">✓</span><span>محلات موثوقة داخل الشيخ زايد</span></div>
          </div>
        </div>

        <div className="login-card">
          <div className="login-card-head">
            <div className="login-brand-mark small">
              <span className="brand-s">S</span>
              <span className="brand-z">ز</span>
            </div>
            <div>
              <h2 className="login-title">تسجيل الدخول</h2>
              <p className="login-sub">أدخل بياناتك أو استخدم الدخول التجريبي السريع.</p>
            </div>
          </div>

          {error && <div className="login-error" role="alert">{error}</div>}

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="field">
              <span className="field-label">رقم الموبايل</span>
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
              <span className="field-label">كلمة المرور</span>
              <input
                type="password"
                className="field-input"
                placeholder="أدخل كلمة المرور"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <div className="login-divider">
            <span>أو دخول تجريبي سريع</span>
          </div>

          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                className="demo-btn"
                onClick={() => handleDemo(acc.role)}
                disabled={!!demoLoading}
              >
                <span className="demo-icon">{acc.icon}</span>
                <span className="demo-text">
                  <span className="demo-label">{acc.name}</span>
                  <span className="demo-hint">{acc.hint}</span>
                </span>
                <span className="demo-action">{demoLoading === acc.role ? '...' : 'دخول'}</span>
              </button>
            ))}
          </div>

          <p className="login-note">
            هذه نسخة تجريبية. الدخول الحقيقي برقم الموبايل ورمز واتساب سيتم تفعيله لاحقاً.
          </p>
        </div>
      </div>
    </div>
  );
}
