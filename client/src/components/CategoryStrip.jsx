import './CategoryStrip.css';

export default function CategoryStrip({ categories, activeId, onSelect }) {
  return (
    <div className="cat-strip h-scroll" aria-label="الأقسام">
      <button
        className={`cat-pill ${!activeId ? 'active' : ''}`}
        onClick={() => onSelect(null)}
      >
        <span className="cat-pill-icon">✨</span>
        <span className="cat-pill-name">الكل</span>
      </button>
      {categories.map((c) => (
        <button
          key={c.id}
          className={`cat-pill ${activeId === c.id ? 'active' : ''}`}
          onClick={() => onSelect(c.id === activeId ? null : c.id)}
        >
          <span className="cat-pill-icon">{c.icon}</span>
          <span className="cat-pill-name">{c.name}</span>
          {c.shops_count > 0 && <span className="cat-pill-count">{c.shops_count}</span>}
        </button>
      ))}
    </div>
  );
}
