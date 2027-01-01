import { useState } from 'react';
import { CarFront } from 'lucide-react';

interface CarImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CarImage({ src, alt, className = '' }: CarImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-[#111a2e] dark:via-[#0b1220] dark:to-[#132038] text-slate-500 dark:text-slate-400 p-4 text-center ${className}`}
      >
        <CarFront className="w-10 h-10 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium line-clamp-1 max-w-[200px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
