import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../lib/format';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  dismissible?: boolean;
  headerExtra?: ReactNode;
}

const containerWidths = {
  sm: 'max-w-xl',
  md: 'max-w-2xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  dismissible = true,
  headerExtra,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissible) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-end lg:left-64">
      <div
        className="absolute inset-0 bg-ink/20 transition-opacity"
        onClick={dismissible ? onClose : undefined}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative flex h-full w-full flex-col bg-white shadow-xl outline-none"
      >
        <div className="border-b border-line bg-white px-6 py-5">
          <div className={cn('mx-auto flex w-full items-start justify-between gap-4', containerWidths[size])}>
            <div className="min-w-0 flex-1">
              {dismissible && (
                <button
                  type="button"
                  onClick={onClose}
                  className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-brand"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Kembali
                </button>
              )}
              <h2 className="text-xl font-bold text-ink">{title}</h2>
              {description && <p className="mt-1 text-sm leading-snug text-muted">{description}</p>}
            </div>
            {headerExtra}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto bg-slate-50/70 px-6 py-8">
          <div
            className={cn(
              'mx-auto w-full rounded-xl border border-slate-200 bg-white p-6 shadow-xs',
              containerWidths[size],
            )}
          >
            {children}
          </div>
        </div>
        {footer && (
          <div className="safe-bottom border-t border-line bg-slate-50/70 px-6 py-4">
            <div className={cn('mx-auto w-full', containerWidths[size])}>{footer}</div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
