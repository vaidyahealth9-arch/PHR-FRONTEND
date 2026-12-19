import { ReactNode } from 'react';

interface StatItem {
  label: string;
  value: string;
}

interface PageHeaderProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  stats?: StatItem[];
  action?: ReactNode;
  /** Optional extra content below stats */
  children?: ReactNode;
}

/**
 * Light, airy unified page header backed by semantic theme variables.
 * Keeps Records, Billing, and Profile consistent with Dashboard and SmartTrack.
 */
export default function PageHeader({ icon, title, subtitle, stats, action, children }: PageHeaderProps) {
  return (
    <div className="space-y-3 px-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h1
              className="text-lg sm:text-xl font-extrabold tracking-tight truncate leading-tight"
              style={{ color: 'var(--phr-text)' }}
            >
              {title}
            </h1>
            {subtitle && (
              <p className="text-[11px] sm:text-xs font-medium mt-0.5 truncate" style={{ color: 'var(--phr-text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {stats && stats.length > 0 && (
        <div
          className={`grid gap-2 ${
            stats.length === 1 ? 'grid-cols-1' : stats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          {stats.map((stat, i) => (
            <div
              key={i}
              className="rounded-xl border px-2.5 py-2 min-w-0"
              style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
            >
              <p
                className="text-[9.5px] font-bold uppercase tracking-wider truncate"
                style={{ color: 'var(--phr-text-muted)' }}
              >
                {stat.label}
              </p>
              <p
                className="font-lexend text-[15px] sm:text-base font-extrabold tabular-nums truncate mt-0.5"
                style={{ color: 'var(--phr-text)' }}
                title={stat.value}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {children}
    </div>
  );
}
