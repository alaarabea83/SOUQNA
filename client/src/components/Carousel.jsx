import { useCallback, useEffect, useRef, useState } from 'react';
import './Carousel.css';

export default function Carousel({ slides }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchDelta = useRef(0);
  const count = slides?.length || 0;

  const goTo = useCallback((i) => {
    if (!count) return;
    setIndex(((i % count) + count) % count);
  }, [count]);

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (paused || count <= 1) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 3000);
    return () => clearInterval(t);
  }, [paused, count]);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchDelta.current = 0;
  };
  const onTouchMove = (e) => {
    if (touchStartX.current == null) return;
    touchDelta.current = e.touches[0].clientX - touchStartX.current;
  };
  const onTouchEnd = () => {
    if (Math.abs(touchDelta.current) > 45) {
      // RTL: swipe left (negative delta) should go next visually
      if (touchDelta.current < 0) next();
      else prev();
    }
    touchStartX.current = null;
    touchDelta.current = 0;
  };

  if (!count) return null;

  return (
    <div
      className="hero-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className="hero-track" style={{ transform: `translateX(${index * 100}%)` }}>
        {slides.map((s, i) => (
          <div className="hero-slide" key={s.id || i} aria-hidden={i !== index}>
            <div className="hero-slide-bg">
              <img src={s.image_url} alt="" className="hero-slide-img" loading={i === 0 ? 'eager' : 'lazy'} />
              <div className="hero-slide-overlay" />
            </div>
            <div className="container hero-slide-content">
              <span className="hero-kicker">سوق الشيخ زايد</span>
              <h1 className="hero-title">{s.title}</h1>
              {s.subtitle && <p className="hero-sub">{s.subtitle}</p>}
              <div className="hero-actions">
                {s.cta_label && (
                  <a className="btn btn-primary hero-cta" href={s.cta_link || '#shops'}>
                    {s.cta_label}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{transform: 'scaleX(-1)'}}>
                      <path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </a>
                )}
                <a className="btn btn-ghost hero-ghost" href="#categories">استكشف الأقسام</a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button className="hero-arrow hero-arrow-prev" onClick={prev} aria-label="الشريحة السابقة">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <button className="hero-arrow hero-arrow-next" onClick={next} aria-label="الشريحة التالية">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="m15 6-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <div className="hero-dots" aria-label="مؤشر الشرائح">
            {slides.map((_, i) => (
              <button
                key={i}
                className={`hero-dot ${i === index ? 'active' : ''}`}
                onClick={() => goTo(i)}
                aria-label={`الانتقال إلى الشريحة ${i + 1}`}
                aria-pressed={i === index}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
