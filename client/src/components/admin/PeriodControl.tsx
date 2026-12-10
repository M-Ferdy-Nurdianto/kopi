import { cn, jakartaTodayKey, PERIOD_LABELS, type PeriodPreset } from '../../lib/format';

export type AdminPeriod = PeriodPreset | 'custom';

const defaultOptions: AdminPeriod[] = ['today', '7d', '30d', 'month', 'year', 'custom'];

const labels: Record<AdminPeriod, string> = {
  ...PERIOD_LABELS,
  custom: 'Custom',
};

interface PeriodControlProps {
  value: AdminPeriod;
  onChange: (value: AdminPeriod) => void;
  options?: AdminPeriod[];
  labelOverrides?: Partial<Record<AdminPeriod, string>>;
  customFrom: string;
  customTo: string;
  onCustomChange: (from: string, to: string) => void;
  className?: string;
}

export function PeriodControl({
  value,
  onChange,
  options = defaultOptions,
  labelOverrides,
  customFrom,
  customTo,
  onCustomChange,
  className,
}: PeriodControlProps) {
  const today = jakartaTodayKey();
  const resolvedLabels = { ...labels, ...labelOverrides };

  return (
    <div className={cn('space-y-3', className)}>
      <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-0.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={value === option}
            className={cn(
              'shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition-colors sm:text-sm',
              value === option
                ? 'border-brand bg-brand text-white'
                : 'border-line bg-white text-muted hover:border-brand-200 hover:text-ink',
            )}
          >
            {resolvedLabels[option]}
          </button>
        ))}
      </div>

      {value === 'custom' && (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-xs font-semibold text-muted">
            Dari
            <input
              type="date"
              value={customFrom}
              max={customTo || today}
              onChange={(event) => onCustomChange(event.target.value, customTo)}
              className="mt-1 h-9 w-full rounded-lg border border-line px-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </label>
          <label className="flex-1 text-xs font-semibold text-muted">
            Sampai
            <input
              type="date"
              value={customTo}
              min={customFrom}
              max={today}
              onChange={(event) => onCustomChange(customFrom, event.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-line px-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </label>
        </div>
      )}
    </div>
  );
}
