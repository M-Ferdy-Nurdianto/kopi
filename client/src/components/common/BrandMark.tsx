import { cn } from '../../lib/format';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
  inverted?: boolean;
}

const tileSizes = { sm: 'h-9 w-9 rounded-xl', md: 'h-10 w-10 rounded-xl', lg: 'h-12 w-12 rounded-2xl' };
const titleSizes = { sm: 'text-sm', md: 'text-base', lg: 'text-xl' };

export function BrandMark({ size = 'md', showTagline = false, className, inverted = false }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center overflow-hidden shadow-sm',
          tileSizes[size],
        )}
      >
        <img
          src="/logo-kopiallin.jpg"
          alt="All In Kopi"
          className="h-full w-full object-cover"
        />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            'block font-display font-extrabold leading-tight',
            titleSizes[size],
            inverted ? 'text-white' : 'text-ink',
          )}
        >
          All In Kopi
        </span>
        {showTagline && (
          <span
            className={cn(
              'block text-[10px] font-semibold uppercase leading-tight tracking-[0.14em]',
              inverted ? 'text-brand-100' : 'text-muted',
            )}
          >
            Mojokerto &amp; Surabaya
          </span>
        )}
      </span>
    </div>
  );
}
