import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// Chips shown in the mobile category bar (in display order).
export const QUICK_CATEGORIES = [
  'الكل',
  'مطاعم',
  'ملابس',
  'سوبر ماركت',
  'إلكترونيات',
  'صيدليات',
  'مستحضرات',
  'أثاث',
];

// Resolves a chip label to an API category id when it exists, otherwise to the label itself
// so categories that are not in the database yet can still filter client-side.
export function resolveCategoryValue(label, categories = []) {
  if (label === 'الكل') return null;
  const found = categories.find((c) => c.name === label || c.slug === label);
  return found ? found.id : label;
}

export function categoryLabel(value, categories = []) {
  if (value == null) return 'الكل';
  if (typeof value === 'number') {
    return categories.find((c) => c.id === value)?.name || 'الكل';
  }
  return String(value);
}

export function buildShopCategoryMap(shops = []) {
  return shops.reduce((acc, shop) => {
    acc[shop.id] = {
      category_id: shop.category_id,
      category_name: shop.category_name,
    };
    return acc;
  }, {});
}

// Matches a shop or offer against the active category value (id, keyword or null).
export function isCategoryMatch(item, value, shopCategories = {}) {
  if (value == null) return true;
  const mapped = shopCategories[item.shop_id] || {};
  const catId = item.category_id ?? mapped.category_id;
  const catName = item.category_name ?? mapped.category_name;

  if (typeof value === 'number') {
    return Number(catId) === Number(value);
  }

  const needle = String(value).trim();
  if (!needle) return true;
  return [catName, item.name, item.shop_name, item.description]
    .filter(Boolean)
    .some((text) => String(text).includes(needle));
}

export function useCategories() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let mounted = true;
    api.get('/api/categories')
      .then((res) => { if (mounted) setCategories(res.data || []); })
      .catch(() => { if (mounted) setCategories([]); });
    return () => { mounted = false; };
  }, []);

  return categories;
}

export default function CategoryChips({ categories = [], activeValue = null, onSelect }) {
  const extras = categories.filter((c) => !QUICK_CATEGORIES.includes(c.name));
  const chips = [
    ...QUICK_CATEGORIES.map((label) => ({ label, value: resolveCategoryValue(label, categories) })),
    ...extras.map((c) => ({ label: c.name, value: c.id })),
  ];

  return (
    <div className="flex overflow-x-auto whitespace-nowrap gap-2 py-3 px-4 no-scrollbar" aria-label="الأقسام">
      {chips.map((chip) => {
        const active = activeValue === chip.value;
        return (
          <button
            key={chip.label}
            type="button"
            onClick={() => onSelect(active ? null : chip.value)}
            aria-pressed={active}
            className={`flex-shrink-0 text-sm font-bold transition-colors rounded-full px-4 py-1.5 ${
              active
                ? 'bg-green-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
