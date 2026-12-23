import { Link, NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import './Header.css';

function Logo() {
  return (
    <Link to="/" className="brand" aria-label="سوقنا - الصفحة الرئيسية">
      <span className="brand-mark" aria-hidden="true">
        <span className="brand-s">S</span>
        <span className="brand-z">ز</span>
      </span>
      <span className="brand-text">
        <span className="brand-name">سوقنا</span>
        <span className="brand-tag">سوق الشيخ زايد</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const { selectedArea, areaChosen, user, openAreaPicker, cartCount } = useApp();

  const goToDelivery = () => {
    openAreaPicker();
  };

  return (
    <header className="header">
      <div className="container header-inner">
        <div className="header-right">
          <Logo />
        </div>

        <div className="header-center">
          <button className="delivery-pill" onClick={goToDelivery} title="تغيير منطقة التوصيل">
            <span className="delivery-pill-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 21s-7.2-6.2-7.2-11.2a7.2 7.2 0 1 1 14.4 0C19.2 14.8 12 21 12 21Z" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="10" r="2.7" stroke="currentColor" strokeWidth="1.7"/></svg>
            </span>
            <span className="delivery-pill-text">
              <span className="delivery-pill-label">التوصيل إلى</span>
              <span className="delivery-pill-value">
                {selectedArea ? selectedArea.name : (areaChosen ? 'كل مناطق الشيخ زايد' : 'اختر المنطقة')}
              </span>
            </span>
            <span className="delivery-pill-caret" aria-hidden="true">▾</span>
          </button>
        </div>

        <div className="header-left">
          <Link to="/cart" className="cart-icon-btn" aria-label="السلة" title="السلة">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 5h2l1.2 9.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.7L18.5 9H7.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="9.2" cy="18.2" r="1.2" fill="currentColor"/>
              <circle cx="15.8" cy="18.2" r="1.2" fill="currentColor"/>
            </svg>
            {cartCount > 0 && <span className="cart-icon-badge">{cartCount}</span>}
          </Link>

          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            <NavLink to="/" className="desktop-nav-link" end>الرئيسية</NavLink>
            <NavLink to="/shops" className="desktop-nav-link">المحلات</NavLink>
            <NavLink to="/offers" className="desktop-nav-link">العروض</NavLink>
            <NavLink to={user ? '/account' : '/login'} className="desktop-nav-link">حسابي</NavLink>
          </nav>
        </div>
      </div>
    </header>
  );
}
