import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import {
  UserIcon,
  PackageIcon,
  HeartIcon,
  MapPinIcon,
  SettingsIcon,
  MessageCircleIcon,
  LogOutIcon,
  ChevronLeftIcon,
} from '../components/Icons.jsx';

const MENU_ITEMS = [
  {
    title: 'طلباتي',
    subtitle: 'تابع حالة طلباتك',
    to: '/orders',
    icon: PackageIcon,
    circle: 'bg-green-50 text-green-600',
  },
  {
    title: 'المفضلة',
    subtitle: 'منتجاتك المحفوظة',
    to: '/favorites',
    icon: HeartIcon,
    circle: 'bg-red-50 text-red-500',
  },
  {
    title: 'عناويني',
    subtitle: 'إدارة عناوين التوصيل',
    to: '/addresses',
    icon: MapPinIcon,
    circle: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'الإعدادات',
    subtitle: 'اللغة، الإشعارات',
    to: '/settings',
    icon: SettingsIcon,
    circle: 'bg-gray-100 text-gray-600',
  },
  {
    title: 'تواصل معنا',
    subtitle: 'الدعم والمساعدة',
    to: '/support',
    icon: MessageCircleIcon,
    circle: 'bg-orange-50 text-orange-500',
  },
];

export default function AccountPage() {
  const { user, logout, selectedArea } = useApp();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    if (!logoutOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLogoutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [logoutOpen]);

  const handleConfirmLogout = () => {
    logout();
    setLogoutOpen(false);
    navigate('/login');
  };

  if (user?.role === 'seller') {
    return <Navigate to="/seller" replace />;
  }

  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto mb-4">
            <UserIcon size={30} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">سجل دخول لعرض حسابك</h1>
          <p className="text-sm text-gray-500 leading-relaxed mb-6">
            تابع طلباتك، ومنتجاتك المحفوظة، وعناوين التوصيل من مكان واحد.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              to="/login"
              className="w-full rounded-xl bg-green-600 text-white font-bold py-3 hover:bg-green-700 transition-colors"
            >
              تسجيل الدخول
            </Link>
            <Link
              to="/register"
              className="w-full rounded-xl border border-gray-200 text-gray-700 font-bold py-3 hover:bg-gray-50 transition-colors"
            >
              إنشاء حساب
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const addressText = user.address || (selectedArea ? `التوصيل إلى: ${selectedArea.name}` : 'الشيخ زايد، الجيزة');

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-5">حسابي</h1>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-2xl font-extrabold flex-shrink-0">
            {(user.name || 'م').trim().charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-lg text-gray-900 truncate">{user.name}</h2>
            <p className="text-gray-500 text-sm" dir="ltr">{user.phone || ''}</p>
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-3 flex items-center gap-1.5">
          <MapPinIcon size={15} className="flex-shrink-0" />
          <span>{addressText}</span>
        </p>
        <Link
          to="/settings"
          className="mt-4 inline-flex items-center justify-center rounded-xl border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          تعديل بياناتي
        </Link>
      </div>

      <div className="space-y-2.5 mt-5">
        {MENU_ITEMS.map(({ title, subtitle, to, icon: Icon, circle }) => (
          <Link
            key={title}
            to={to}
            className="flex items-center gap-3 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:bg-gray-50 transition-colors"
          >
            <span className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${circle}`}>
              <Icon size={20} />
            </span>
            <span className="flex-1 min-w-0 text-right">
              <span className="block font-bold text-gray-900 text-sm">{title}</span>
              <span className="block text-xs text-gray-500 mt-0.5">{subtitle}</span>
            </span>
            <ChevronLeftIcon size={18} className="text-gray-400 flex-shrink-0" />
          </Link>
        ))}

        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:bg-red-50/40 transition-colors text-right"
        >
          <span className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
            <LogOutIcon size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-red-600 text-sm">تسجيل الخروج</span>
            <span className="block text-xs text-gray-500 mt-0.5">الخروج من حسابك الحالي</span>
          </span>
          <ChevronLeftIcon size={18} className="text-gray-400 flex-shrink-0" />
        </button>
      </div>

      {logoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setLogoutOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-title"
        >
          <div
            className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <LogOutIcon size={22} />
            </div>
            <h3 id="logout-title" className="text-lg font-bold text-center text-gray-900">
              تسجيل الخروج؟
            </h3>
            <p className="text-sm text-gray-500 text-center mt-2 mb-6 leading-relaxed">
              هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setLogoutOpen(false)}
                className="flex-1 rounded-xl border border-gray-300 text-gray-700 font-bold py-2.5 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="flex-1 rounded-xl bg-red-600 text-white font-bold py-2.5 hover:bg-red-700 transition-colors"
              >
                تأكيد الخروج
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
