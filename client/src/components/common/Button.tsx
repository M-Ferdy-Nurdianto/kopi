import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold' | 'white';
type Size = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-500 active:bg-brand-700 shadow-sm',
  secondary: 'border border-line bg-white text-ink hover:border-brand-200 hover:bg-skysoft',
  ghost: 'text-muted hover:bg-skysoft hover:text-ink',
  danger: 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm',
  gold: 'bg-gold text-ink hover:brightness-95 shadow-sm',
  white: 'bg-white text-brand hover:bg-brand-50 shadow-sm',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 min-h-[36px] px-3 text-sm',
  md: 'h-11 min-h-[44px] px-4 text-sm',
  lg: 'h-12 min-h-[48px] px-6 text-base',
  icon: 'h-11 min-h-[44px] w-11 p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : leftIcon}
      {children}
    </button>
  );
}
