import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-20 text-center">
      <div className="max-w-md">
        <p className="text-sm font-mono font-semibold text-blue-600 dark:text-blue-400">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/cars"
            className="px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-[#24324d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#131d33] transition-colors"
          >
            Explore Cars
          </Link>
        </div>
      </div>
    </div>
  );
}
