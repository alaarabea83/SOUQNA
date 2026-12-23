import { useMemo, useState, useEffect, useRef } from 'react';
import './AreaPicker.css';

export default function AreaPicker({ open, areas, selectedArea, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return areas;
    return areas.filter(a => a.name.includes(q));
  }, [areas, query]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet area-modal" role="dialog" aria-modal="true" aria-label="اختيار منطقة التوصيل">
        <div className="modal-handle" />
        <div className="modal-head">
          <div>
            <p className="modal-kicker">منطقة التوصيل</p>
            <h2 className="modal-title">إلى أين نوصّل طلبك؟</h2>
            <p className="modal-sub">اختر منطقتك في الشيخ زايد لعرض المحلات التي تصل إليك.</p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="إغلاق">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        </div>

        <div className="area-search-wrap">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="area-search-icon"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7"/><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
          <input
            ref={inputRef}
            type="text"
            className="area-search"
            placeholder="ابحث عن منطقتك..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="area-list">
          <button
            className={`area-item ${!selectedArea ? 'selected' : ''}`}
            onClick={() => { onSelect(null); onClose(); }}
          >
            <span className="area-item-name">كل مناطق الشيخ زايد</span>
            <span className="area-item-radio" />
          </button>
          {filtered.map((area) => (
            <button
              key={area.id}
              className={`area-item ${selectedArea?.id === area.id ? 'selected' : ''}`}
              onClick={() => { onSelect(area); onClose(); }}
            >
              <span className="area-item-name">{area.name}</span>
              <span className="area-item-radio" />
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="area-empty">لم نعثر على منطقة بهذا الاسم. تأكد من كتابة الاسم بشكل صحيح.</div>
          )}
        </div>
      </div>
    </div>
  );
}
