import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, ChevronDown, Activity, Info } from 'lucide-react';
import TrendChart from './TrendChart';

export interface AnalyteHistoryRecord {
  date: string;
  value: string;
  status: string;
}

export interface AnalyteHistoryData {
  name: string;
  unit: string;
  reference_range: string;
  current_value: string;
  previous_value: string | null;
  current_date: string;
  previous_date: string | null;
  status_color: string;
  trend: 'up' | 'down' | 'stable';
  history: AnalyteHistoryRecord[];
}

function parseRange(raw?: string): { low: number; high: number; domainLow: number; domainHigh: number; upperOnly: boolean } | null {
  if (!raw) return null;
  const cleaned = raw.replace(/–|—/g, '-').trim();

  // Match interval like "12.0 - 15.5"
  const between = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)/);
  if (between) {
    const low = parseFloat(between[1]);
    const high = parseFloat(between[2]);
    if (Number.isFinite(low) && Number.isFinite(high) && high > low) {
      const span = high - low;
      return { low, high, domainLow: Math.max(0, low - span * 0.45), domainHigh: high + span * 0.45, upperOnly: false };
    }
  }

  // Match upper-bound like "< 100" or "<= 100"
  const upper = cleaned.match(/^<=?\s*(\d+(?:\.\d+)?)/);
  if (upper) {
    const high = parseFloat(upper[1]);
    if (Number.isFinite(high) && high > 0) {
      return { low: 0, high, domainLow: 0, domainHigh: high * 1.6, upperOnly: true };
    }
  }

  return null;
}

function MiniSparkline({ history, color }: { history: AnalyteHistoryRecord[]; color: string }) {
  const nums = [...history]
    .reverse()
    .map((h) => parseFloat(h.value))
    .filter((v) => Number.isFinite(v));
  if (nums.length < 2) return null;

  const w = 72;
  const h = 28;
  const pad = 4;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const pts = nums.map((v, i) => [
    pad + (i / (nums.length - 1)) * (w - pad * 2),
    h - pad - ((v - min) / span) * (h - pad * 2),
  ]);
  const d = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(' ');
  const last = pts[pts.length - 1];

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0 overflow-visible w-14 h-6 sm:w-[72px] sm:h-[28px]"
      aria-hidden="true"
    >
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="3" fill={color} stroke="var(--phr-surface)" strokeWidth="1.5" />
    </svg>
  );
}

function buildSummary(analyte: AnalyteHistoryData): string {
  const name = analyte.name;
  const curr = parseFloat(analyte.current_value);
  const prev = analyte.previous_value ? parseFloat(analyte.previous_value) : null;
  const unit = analyte.unit;
  const isNormal = analyte.status_color === 'GREEN';
  const isHigh = analyte.trend === 'up' && !isNormal;
  const isLow = analyte.trend === 'down' && !isNormal;

  let summary = '';
  if (prev !== null && !isNaN(prev) && !isNaN(curr) && prev !== 0) {
    const delta = curr - prev;
    const pct = ((Math.abs(delta) / prev) * 100).toFixed(1);
    const dir = delta > 0 ? 'increased' : delta < 0 ? 'decreased' : 'unchanged';
    summary = `${name} has ${dir} from ${prev.toFixed(2)} to ${curr.toFixed(2)} ${unit} (${pct}% change). `;
  } else {
    summary = `Current ${name} is ${Number.isFinite(curr) ? curr.toFixed(2) : analyte.current_value} ${unit}. `;
  }

  if (isNormal) {
    summary += 'This is within the normal reference range.';
  } else if (isHigh) {
    summary += `Result is above normal range${analyte.reference_range ? ` (${analyte.reference_range})` : ''}. Consider consulting your physician.`;
  } else if (isLow) {
    summary += `Result is below normal range${analyte.reference_range ? ` (${analyte.reference_range})` : ''}. Consider consulting your physician.`;
  } else {
    summary += 'Result is outside normal range. Discuss with your healthcare provider.';
  }
  return summary;
}

export default function AnalyteHistoryCard({ analyte, forceExpand = false }: { analyte: AnalyteHistoryData; forceExpand?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const isExpanded = expanded || forceExpand;

  const isNormal = analyte.status_color === 'GREEN';
  const isAmber = analyte.status_color === 'AMBER';
  const statusLabel = isNormal ? 'Normal' : isAmber ? 'Borderline' : 'Out of Range';

  const statusStyle = isNormal
    ? { bg: 'var(--phr-normal-soft)', fg: 'var(--phr-normal-ink)', dot: 'var(--phr-normal)' }
    : isAmber
    ? { bg: 'var(--phr-warn-soft)', fg: 'var(--phr-warn-ink)', dot: 'var(--phr-warn)' }
    : { bg: 'var(--phr-danger-soft)', fg: 'var(--phr-danger-ink)', dot: 'var(--phr-danger)' };

  const currNum = parseFloat(analyte.current_value);
  const prevNum = analyte.previous_value ? parseFloat(analyte.previous_value) : null;
  const delta = prevNum !== null && !isNaN(currNum) && !isNaN(prevNum) ? currNum - prevNum : null;
  const deltaPct = delta !== null && prevNum ? ((Math.abs(delta) / prevNum) * 100).toFixed(1) : null;

  const summary = buildSummary(analyte);
  const parsedRange = parseRange(analyte.reference_range);
  const markerPct =
    parsedRange && Number.isFinite(currNum)
      ? Math.max(4, Math.min(96, ((currNum - parsedRange.domainLow) / (parsedRange.domainHigh - parsedRange.domainLow)) * 100))
      : null;

  const rangeGradient = parsedRange
    ? (() => {
        const ns = Math.max(0, Math.min(100, ((parsedRange.low - parsedRange.domainLow) / (parsedRange.domainHigh - parsedRange.domainLow)) * 100));
        const ne = Math.max(0, Math.min(100, ((parsedRange.high - parsedRange.domainLow) / (parsedRange.domainHigh - parsedRange.domainLow)) * 100));
        const lowCol = parsedRange.upperOnly ? 'var(--phr-normal)' : 'var(--phr-warn)';
        return `linear-gradient(90deg, ${lowCol} 0%, ${lowCol} ${ns}%, var(--phr-normal) ${ns}%, var(--phr-normal) ${ne}%, var(--phr-danger) ${ne}%, var(--phr-danger) 100%)`;
      })()
    : null;

  const TrendIcon = analyte.trend === 'up' ? TrendingUp : analyte.trend === 'down' ? TrendingDown : Minus;

  return (
    <div
      className="rounded-[20px] border overflow-hidden transition-all duration-200 hover:shadow-sm"
      style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-3.5 space-y-2.5 no-pdf min-w-0"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: statusStyle.dot }} />
              <span className="font-lexend font-bold text-[13px] truncate max-w-full" style={{ color: 'var(--phr-text)' }}>
                {analyte.name}
              </span>
              <span
                className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold shrink-0"
                style={{ backgroundColor: statusStyle.bg, color: statusStyle.fg }}
              >
                {statusLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1">
              <span className="font-lexend text-[17px] font-extrabold tabular-nums leading-tight" style={{ color: 'var(--phr-text)' }}>
                {isNaN(currNum) ? analyte.current_value : currNum.toFixed(2)}
              </span>
              <span className="text-[10.5px] font-semibold" style={{ color: 'var(--phr-text-muted)' }}>
                {analyte.unit}
              </span>
              {delta !== null && deltaPct && (
                <span
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold tabular-nums"
                  style={{ color: isNormal ? 'var(--phr-text-muted)' : statusStyle.fg }}
                >
                  <TrendIcon className="w-3 h-3" />
                  {delta > 0 ? '+' : ''}
                  {delta.toFixed(2)} ({deltaPct}%)
                </span>
              )}
            </div>
          </div>

          <MiniSparkline history={analyte.history} color={statusStyle.dot} />

          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
            style={{ color: 'var(--phr-text-muted)' }}
          />
        </div>

        {/* Visual Horizontal Reference Range Bar (DB-driven only) */}
        {parsedRange && markerPct !== null && rangeGradient && (
          <div className="pt-0.5">
            <div className="relative h-[3px] rounded-full" style={{ background: rangeGradient }}>
              <span
                className="absolute top-1/2 w-3 h-3 rounded-full -translate-x-1/2 -translate-y-1/2 shadow-sm transition-all duration-300"
                style={{
                  left: `${markerPct}%`,
                  backgroundColor: 'var(--phr-surface)',
                  border: `2.5px solid ${statusStyle.dot}`,
                }}
              />
            </div>
            <div className="flex justify-between gap-2 text-[9.5px] font-semibold tabular-nums mt-1.5" style={{ color: 'var(--phr-text-muted)' }}>
              <span className="shrink-0">{parsedRange.domainLow.toFixed(0)}</span>
              <span className="truncate text-center">
                Normal: {analyte.reference_range} {analyte.unit}
              </span>
              <span className="shrink-0">{parsedRange.domainHigh.toFixed(0)}</span>
            </div>
          </div>
        )}
      </button>

      {/* PDF Header */}
      <div className="hidden hidden-in-pdf px-4 py-3 border-b border-slate-50">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-slate-900 text-base">{analyte.name}</h4>
          <span className="text-xs font-semibold text-slate-500 uppercase">
            {analyte.reference_range ? `Ref: ${analyte.reference_range} ${analyte.unit}` : ''}
          </span>
        </div>
      </div>

      {/* Expandable Detail Panel */}
      <AnimatePresence initial={forceExpand}>
        {isExpanded && (
          <motion.div
            initial={forceExpand ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: 'var(--phr-border)' }}>
              <div
                className="flex items-start gap-2.5 mt-3 p-3 rounded-xl text-[11.5px] leading-relaxed font-medium"
                style={{ backgroundColor: statusStyle.bg, color: statusStyle.fg }}
              >
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                <p>{summary}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--phr-surface-subtle)' }}>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--phr-text-muted)' }}>
                    Current
                  </p>
                  <p className="text-sm font-bold tabular-nums" style={{ color: 'var(--phr-text)' }}>
                    {isNaN(currNum) ? '—' : currNum.toFixed(2)}
                  </p>
                </div>
                <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--phr-surface-subtle)' }}>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--phr-text-muted)' }}>
                    Previous
                  </p>
                  <p className="text-sm font-bold tabular-nums" style={{ color: 'var(--phr-text)' }}>
                    {prevNum !== null && !isNaN(prevNum) ? prevNum.toFixed(2) : '—'}
                  </p>
                </div>
                <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--phr-surface-subtle)' }}>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--phr-text-muted)' }}>
                    Change
                  </p>
                  <p className="text-sm font-bold tabular-nums" style={{ color: delta === null ? 'var(--phr-text-muted)' : statusStyle.fg }}>
                    {delta === null ? '—' : `${delta > 0 ? '+' : ''}${delta.toFixed(2)}`}
                  </p>
                </div>
              </div>

              {analyte.history.length > 1 ? (
                <div
                  className={`${forceExpand ? 'h-40' : 'h-48'} rounded-xl border p-2`}
                  style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
                >
                  <TrendChart data={analyte.history} unit={analyte.unit} />
                </div>
              ) : (
                <div
                  className="py-5 text-center rounded-xl border border-dashed"
                  style={{ backgroundColor: 'var(--phr-surface-subtle)', borderColor: 'var(--phr-border-strong)' }}
                >
                  <Activity className="w-5 h-5 mx-auto mb-1.5" style={{ color: 'var(--phr-text-muted)' }} />
                  <p className="text-[11px] font-medium" style={{ color: 'var(--phr-text-muted)' }}>
                    Only one data point — trend available after next test.
                  </p>
                </div>
              )}

              {analyte.history.length > 0 && (
                <p className="text-center text-[10px] font-medium" style={{ color: 'var(--phr-text-muted)' }}>
                  Data from {new Date(analyte.history[analyte.history.length - 1].date).toLocaleDateString('en-IN')} to{' '}
                  {new Date(analyte.history[0].date).toLocaleDateString('en-IN')}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
