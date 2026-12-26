import { useState } from 'react';
import { UserRound, ImageOff } from 'lucide-react';

interface ResilientImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackType?: 'avatar' | 'photo';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackType = 'photo',
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 border border-slate-200 ${className}`}
      >
        {fallbackType === 'avatar' ? (
          <UserRound className="w-6 h-6 text-slate-400" strokeWidth={1.75} />
        ) : (
          <div className="flex flex-col items-center gap-1.5 p-3 text-center">
            <ImageOff className="w-5 h-5 text-slate-400" strokeWidth={1.75} />
            <span className="text-xs text-slate-500 max-w-[160px] truncate">{alt}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
