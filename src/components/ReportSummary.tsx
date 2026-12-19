import React, { useEffect, useState } from 'react';
import { Sparkles, X, AlertTriangle, Loader2 } from 'lucide-react';
import { useApi } from '../hooks/useApi';

interface ReportSummaryProps {
  recordId: number;
  onClose?: () => void;
}

export const ReportSummary: React.FC<ReportSummaryProps> = ({ recordId, onClose }) => {
  const { request } = useApi();
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatTwoDecimals = (value: string | number): string => {
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed.toFixed(2) : String(value);
  };

  const fetchSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await request(`/api/v1/records/${recordId}/summary`, { method: 'POST' });
      setSummary(response);
    } catch (err: any) {
      setError(err.message || 'Failed to generate summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [recordId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-2" style={{ color: 'var(--phr-text-muted)' }}>
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--phr-brand)' }} />
        <p className="text-xs font-medium">Generating plain-language summary...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="rounded-2xl border p-4 space-y-2"
        style={{ backgroundColor: 'var(--phr-danger-soft)', borderColor: 'var(--phr-border)', color: 'var(--phr-danger-ink)' }}
      >
        <p className="font-bold text-sm">Could not generate summary</p>
        <p className="text-xs opacity-90">{error}</p>
        <button onClick={fetchSummary} className="btn btn-secondary text-xs h-8 px-3 mt-1">
          Retry
        </button>
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div
      className="rounded-[22px] border p-5 space-y-5 shadow-sm"
      style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)', color: 'var(--phr-text)' }}
    >
      <div className="flex justify-between items-start gap-3">
        <div className="space-y-1">
          <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
          >
            <Sparkles size={11} />
            Plain-Language Summary
          </span>
          <h3 className="text-lg font-bold leading-snug">{summary.title}</h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-text-secondary)' }}
            aria-label="Close summary"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Summary Text */}
      <div
        className="rounded-2xl p-4 text-sm leading-relaxed font-medium"
        style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
      >
        {summary.summary_text}
      </div>

      {/* Key Findings */}
      {summary.key_findings && summary.key_findings.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--phr-text-muted)' }}>
            Key Findings
          </h4>
          <div className="space-y-2">
            {summary.key_findings.map((finding: any, idx: number) => {
              const status = String(finding.status || '').toLowerCase();
              const badgeStyle =
                status === 'high'
                  ? { bg: 'var(--phr-danger-soft)', fg: 'var(--phr-danger-ink)' }
                  : status === 'low'
                  ? { bg: 'var(--phr-warn-soft)', fg: 'var(--phr-warn-ink)' }
                  : { bg: 'var(--phr-normal-soft)', fg: 'var(--phr-normal-ink)' };
              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl border space-y-1"
                  style={{ backgroundColor: 'var(--phr-surface-subtle)', borderColor: 'var(--phr-border)' }}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-bold text-sm">{finding.analyte}</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase"
                      style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.fg }}
                    >
                      {finding.status}
                    </span>
                  </div>
                  {finding.clinical_note && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--phr-text-secondary)' }}>
                      {finding.clinical_note}
                    </p>
                  )}
                  <p className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--phr-text-muted)' }}>
                    {formatTwoDecimals(finding.value)} {finding.unit}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Clinical Significance */}
      {summary.clinical_significance && (
        <div className="space-y-1.5">
          <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--phr-text-muted)' }}>
            Clinical Significance
          </h4>
          <p
            className="p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed"
            style={{ backgroundColor: 'var(--phr-warn-soft)', color: 'var(--phr-warn-ink)' }}
          >
            {summary.clinical_significance}
          </p>
        </div>
      )}

      {/* Disclaimer */}
      <div
        className="rounded-2xl p-3.5 flex items-start gap-2.5 text-xs"
        style={{ backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-text-secondary)' }}
      >
        <AlertTriangle size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--phr-warn)' }} />
        <div>
          <p className="font-bold uppercase tracking-wider text-[10px] mb-0.5">Disclaimer</p>
          <p className="leading-relaxed">{summary.disclaimer}</p>
        </div>
      </div>

      {typeof summary.confidence === 'number' && (
        <p className="text-right text-[11px] font-medium tabular-nums" style={{ color: 'var(--phr-text-muted)' }}>
          Confidence: {Math.round(summary.confidence * 100)}%
        </p>
      )}
    </div>
  );
};

export default ReportSummary;
