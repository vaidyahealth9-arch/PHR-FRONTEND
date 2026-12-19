import { useState, useMemo } from 'react';
import { Activity, Beaker, Loader2, ArrowLeftRight, FileDown } from 'lucide-react';
import { useAnalyteHistory, useProfiles } from '../hooks/useApi';
import { useActiveProfile } from '../context/ProfileContext';
import AnalyteHistoryCard, { AnalyteHistoryData } from '../components/AnalyteHistoryCard';
import { motion } from 'framer-motion';
import { exportTrendsToPdf } from '../utils/pdfExport';
import TrendReportPdf from '../components/TrendReportPdf';
import ProfileSwitcher from '../components/ProfileSwitcher';
import EmptyState from '../components/EmptyState';

interface TestGroup {
  test_name: string;
  analytes: AnalyteHistoryData[];
}

type TimeRange = '3M' | '6M' | '1Y' | 'ALL';

const RANGE_MONTHS: Record<TimeRange, number | null> = {
  '3M': 3,
  '6M': 6,
  '1Y': 12,
  ALL: null,
};

export default function SmartTrack() {
  const { profiles, activeProfileId } = useActiveProfile();
  const validActiveProfileId =
    activeProfileId && profiles.some((p) => p.id === activeProfileId) ? activeProfileId : '';

  const { data: historyData, isLoading, isError, refetch } = useAnalyteHistory(
    validActiveProfileId || undefined,
    !!validActiveProfileId
  );
  const { data: profilesList } = useProfiles();
  const [exporting, setExporting] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRange>('ALL');

  const tests: TestGroup[] = useMemo(() => {
    if (!historyData?.tests) return [];
    const months = RANGE_MONTHS[timeRange];
    const cutoff = months ? Date.now() - months * 30 * 24 * 60 * 60 * 1000 : null;

    return historyData.tests
      .map((group: any) => {
        const filteredAnalytes = group.analytes
          .map((analyte: any) => {
            const rawHistory = analyte.history || [];
            const filteredHistory = cutoff
              ? rawHistory.filter((pt: any) => new Date(pt.date).getTime() >= cutoff)
              : rawHistory;
            const currentPoint = filteredHistory[0] || null;
            const previousPoint = filteredHistory[1] || null;

            return {
              ...analyte,
              current_value: currentPoint ? currentPoint.value : '0',
              previous_value: previousPoint ? previousPoint.value : null,
              history: filteredHistory,
            };
          })
          .filter((analyte: any) => analyte.history.length > 0);

        return { ...group, analytes: filteredAnalytes };
      })
      .filter((group: any) => group.analytes.length > 0);
  }, [historyData, timeRange]);

  const activeProfile =
    profilesList?.find((p: any) => String(p.id) === String(validActiveProfileId)) ||
    profilesList?.find((p: any) => p.is_primary) ||
    profilesList?.[0];
  const patientName = activeProfile?.full_name || 'Patient';

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 100));
      await exportTrendsToPdf('trend-report-pdf-content', patientName);
    } catch (err) {
      console.error('PDF Export failed:', err);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const totalAnalytes = tests.reduce((sum, g) => sum + g.analytes.length, 0);
  const outOfRange = tests.reduce(
    (sum, g) => sum + g.analytes.filter((a) => a.status_color !== 'GREEN').length,
    0
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--phr-brand)' }} />
      </div>
    );
  }

  return (
    <div className="py-2 pb-6 space-y-4 print:pb-4 print:space-y-4">
      {/* Light Airy Header */}
      <div className="flex items-start justify-between gap-3 px-0.5 min-w-0">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight truncate" style={{ color: 'var(--phr-text)' }}>
            Smart Track
          </h1>
          <p className="text-[11px] sm:text-xs font-medium mt-0.5" style={{ color: 'var(--phr-text-muted)' }}>
            {totalAnalytes > 0
              ? `${totalAnalytes} biomarkers tracked • ${outOfRange > 0 ? `${outOfRange} outside range` : 'all normal'}`
              : 'Biomarker history from your connected lab'}
          </p>
        </div>
        {tests.length > 0 && (
          <button
            onClick={handleExportPdf}
            disabled={exporting}
            className="btn btn-secondary shrink-0 text-[11px] px-3 py-1.5 min-h-[2.1rem] print:hidden"
            title="Export all trends as PDF"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
            <span>PDF</span>
          </button>
        )}
      </div>

      {/* Controls: Profile Switcher + Time Range Pills */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 print:hidden">
        <div className="flex-1 min-w-0">
          <ProfileSwitcher label="Tracking biomarkers for" />
        </div>
        <div
          className="inline-flex p-1 rounded-full shrink-0 self-start sm:self-end"
          style={{ backgroundColor: 'var(--phr-surface-subtle)' }}
          role="group"
          aria-label="Time range"
        >
          {(['3M', '6M', '1Y', 'ALL'] as TimeRange[]).map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setTimeRange(range)}
              className="px-3 py-1.5 rounded-full text-[11px] font-bold transition-all"
              style={
                timeRange === range
                  ? { backgroundColor: 'var(--phr-surface)', color: 'var(--phr-text)', boxShadow: '0 1px 4px rgba(15,23,42,0.08)' }
                  : { color: 'var(--phr-text-muted)' }
              }
            >
              {range === 'ALL' ? 'All' : range}
            </button>
          ))}
        </div>
      </div>

      {/* Test Groups */}
      <div className="space-y-5 print:space-y-4">
        {isError ? (
          <div
            className="p-6 rounded-2xl border text-center space-y-3"
            style={{ backgroundColor: 'var(--phr-danger-soft)', borderColor: 'var(--phr-border)' }}
          >
            <p className="text-sm font-bold" style={{ color: 'var(--phr-danger-ink)' }}>
              Failed to load biomarker trends.
            </p>
            <button type="button" onClick={() => refetch()} className="btn btn-secondary h-9 px-5 text-xs font-bold uppercase">
              Retry
            </button>
          </div>
        ) : tests.length === 0 ? (
          <EmptyState
            icon={<Activity size={24} />}
            title="No tracking data available"
            subtitle={
              timeRange === 'ALL'
                ? 'Connect your lab account or upload LIMS-linked records to start tracking biomarkers.'
                : `No results found in the last ${timeRange}. Try selecting "All".`
            }
          />
        ) : (
          tests.map((testGroup, groupIdx) => (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: groupIdx * 0.05 }}
              key={testGroup.test_name}
              className="space-y-2.5 print:break-inside-avoid"
            >
              <h2
                className="text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 px-1"
                style={{ color: 'var(--phr-text-muted)' }}
              >
                <Beaker className="w-3.5 h-3.5" style={{ color: 'var(--phr-brand)' }} />
                {testGroup.test_name}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {testGroup.analytes.map((analyte, idx) => (
                  <AnalyteHistoryCard key={`${analyte.name}-${idx}`} analyte={analyte} />
                ))}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Usage Tip */}
      {tests.length > 0 && (
        <div
          className="rounded-2xl p-3.5 print:hidden"
          style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
        >
          <p className="text-[11px] font-medium flex items-center gap-2 leading-relaxed">
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
            Tap any biomarker card to view its clinical summary and full trend chart.
          </p>
        </div>
      )}

      {/* Off-screen PDF content */}
      <TrendReportPdf tests={tests} patientName={patientName} />
    </div>
  );
}
