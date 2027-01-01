import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  label?: string;
  fullScreen?: boolean;
}

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }: LoadingSpinnerProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-400 ${
        fullScreen ? 'min-h-[60vh]' : 'py-16'
      }`}
    >
      <Loader2 className="w-7 h-7 animate-spin text-blue-600 dark:text-blue-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
