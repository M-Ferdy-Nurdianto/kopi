import { useState } from 'react';
import { Coffee } from 'lucide-react';
import { cn } from '../../lib/format';

interface MenuImageProps {
  src: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}

/** Menu photo with a graceful, on-brand fallback when the image is missing. */
export function MenuImage({ src, alt, className, iconClassName }: MenuImageProps) {
  const [failed, setFailed] = useState(false);
  const showFallback = !src || failed;

  return (
    <div className={cn('relative overflow-hidden bg-brand-50', className)}>
      {showFallback ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 via-brand-50 to-white">
          <Coffee className={cn('h-8 w-8 text-brand/40', iconClassName)} aria-hidden />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
}
