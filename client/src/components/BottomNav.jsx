import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import {
  HomeIcon,
  StoreIcon,
  BadgePercentIcon,
  ShoppingCartIcon,
  UserIcon,
} from './Icons.jsx';

const ITEMS = [
  { to: '/', label: 'الرئيسية', icon: HomeIcon, end: true },
  { to: '/shops', label: 'المحلات', icon: StoreIcon },
  { to: '/offers', label: 'العروض', icon: BadgePercentIcon },
  { to: '/cart', label: 'السلة', icon: ShoppingCartIcon, badge: true },
  { to: '/account', label: 'حسابي', icon: UserIcon },
];

export default function BottomNav() {
  const { cartCount } = useApp();

  return (
    <nav
      aria-label="التنقل السفلي"
      className="bottom-nav fixed bottom-0 inset-x-0 z-40 block lg:hidden bg-white border-t border-gray-200"
    >
      <div className="h-[68px] flex flex-row justify-around items-center px-2 pb-safe">
        {ITEMS.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 min-w-[60px] text-xs font-bold transition-colors ${
                isActive ? 'text-green-600 bg-green-50 rounded-xl px-3 py-1' : 'text-gray-500'
              }`
            }
          >
            <span className="relative inline-flex items-center justify-center">
              <Icon size={22} />
              {badge && cartCount > 0 && (
                <span className="absolute -top-1.5 -left-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center leading-none border-2 border-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </span>
            <span className="leading-none">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
