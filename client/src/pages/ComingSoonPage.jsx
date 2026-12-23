import { Link } from 'react-router-dom';

export default function ComingSoonPage({
  title = 'قريباً',
  description = 'نعمل على توفير هذه الميزة لك قريباً. شكراً لثقتك في سوقنا.',
  backTo = '/account',
}) {
  return (
    <div className="min-h-[55vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
        <div className="inline-flex items-center justify-center rounded-full bg-green-100 text-green-700 text-sm font-bold px-4 py-1.5 mb-4">
          قريباً
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">{title}</h1>
        <p className="text-sm text-gray-500 leading-relaxed mb-6">{description}</p>
        <Link
          to={backTo}
          className="inline-flex items-center justify-center rounded-xl bg-green-600 text-white font-bold px-6 py-3 hover:bg-green-700 transition-colors"
        >
          العودة
        </Link>
      </div>
    </div>
  );
}
