import type { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  accentColor?: 'blue' | 'emerald' | 'amber' | 'slate';
}

const ACCENT_CLASSES: Record<
  NonNullable<StatsCardProps['accentColor']>,
  string
> = {
  blue: 'bg-blue-50 text-primary',
  emerald: 'bg-emerald-50 text-secondary',
  amber: 'bg-amber-50 text-accent',
  slate: 'bg-slate-100 text-slate-600',
};

/**
 * 데이터셋의 핵심 지표(행 수, 열 수 등)를 카드 형태로 표시하는 컴포넌트입니다.
 */
export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  accentColor = 'blue',
}: StatsCardProps) {
  const formattedValue =
    typeof value === 'number' ? value.toLocaleString('ko-KR') : value;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 tracking-tight truncate">
          {formattedValue}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-400 truncate">{subtitle}</p>
        )}
      </div>

      {icon && (
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${ACCENT_CLASSES[accentColor]}`}
        >
          {icon}
        </div>
      )}
    </div>
  );
}
