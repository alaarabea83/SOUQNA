import './Footer.css';

function LogoMark() {
  return (
    <span className="footer-mark" aria-hidden="true">
      <span className="brand-s">S</span>
      <span className="brand-z">ز</span>
    </span>
  );
}

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-brand-top">
            <LogoMark />
            <div>
              <div className="footer-name">سوقنا</div>
              <div className="footer-tag">سوق الشيخ زايد</div>
            </div>
          </div>
          <p className="footer-desc">
            منصّة تجمع أفضل المحلات والخدمات في الشيخ زايد، لتتسوّق وتطلب بسهولة من مكان واحد.
          </p>
        </div>
        <div className="footer-cols">
          <div className="footer-col">
            <h4>سوقنا</h4>
            <a href="/#shops">المحلات</a>
            <a href="/#categories">الأقسام</a>
            <a href="/#offers">العروض</a>
          </div>
          <div className="footer-col">
            <h4>انضم إلينا</h4>
            <span className="footer-muted">سجّل محلك في سوقنا</span>
            <span className="footer-muted">شراكات تجارية</span>
          </div>
          <div className="footer-col">
            <h4>تواصل معنا</h4>
            <span className="footer-muted">الشيخ زايد، الجيزة</span>
            <span className="footer-muted">support@souqna.com</span>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} سوقنا. جميع الحقوق محفوظة.</span>
        <span className="footer-made">صُنع بعناية لخدمة أهل زايد</span>
      </div>
    </footer>
  );
}
