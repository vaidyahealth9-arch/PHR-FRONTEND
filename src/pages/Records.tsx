import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FileText, RefreshCw, Upload, Building2, Loader2,
  ChevronRight, Download, ShieldCheck, Clock, Search, X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { authApi, limsApi } from '../api/client';
import { useProfiles, useRecords } from '../hooks/useApi';
import { useActiveProfile } from '../context/ProfileContext';
import { downloadFile, extractFilenameFromDisposition } from '../utils/download';
import PageHeader from '../components/PageHeader';
import ProfileSwitcher from '../components/ProfileSwitcher';
import EmptyState from '../components/EmptyState';

const LIMS_RECORD_ID_OFFSET = 2_000_000_000;

const RECORD_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'lab_report', label: 'Lab Reports' },
  { value: 'prescription', label: 'Prescriptions' },
  { value: 'discharge_summary', label: 'Discharge' },
  { value: 'imaging', label: 'Imaging' },
];

export default function Records() {
  const { profiles, activeProfileId } = useActiveProfile();
  const { isLoading: profilesLoading } = useProfiles();

  const [userName, setUserName] = useState<string>('User');
  const [limsBillCount, setLimsBillCount] = useState<number>(0);
  const [openingReportId, setOpeningReportId] = useState<number | null>(null);
  const [openingType, setOpeningType] = useState<'regular' | 'smart' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [recordTypeFilter, setRecordTypeFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const realtimePollMs = Number(import.meta.env.VITE_REALTIME_POLL_MS || '20000');
  const validActiveProfileId =
    activeProfileId && profiles.some((p) => p.id === activeProfileId) ? activeProfileId : '';

  const recordsQuery = useRecords(
    validActiveProfileId,
    {
      page,
      page_size: pageSize,
      search: debouncedSearch || undefined,
      record_type: recordTypeFilter !== 'all' ? recordTypeFilter : undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      sort_by: 'date',
      sort_order: 'desc',
    },
    { refetchIntervalMs: realtimePollMs }
  );

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await authApi.me();
        const profile = response.data;
        if (profile.full_name) setUserName(profile.full_name);
        else if (profile.first_name)
          setUserName(`${profile.first_name}${profile.last_name ? ` ${profile.last_name}` : ''}`);
      } catch {
        setUserName('User');
      }
    };
    fetchUserProfile();
  }, []);

  useEffect(() => {
    const fetchBills = async () => {
      try {
        const billsRes = await limsApi.getLinkedBills(validActiveProfileId || undefined);
        setLimsBillCount(Array.isArray(billsRes.data) ? billsRes.data.length : 0);
      } catch {
        setLimsBillCount(0);
      }
    };
    fetchBills();
  }, [validActiveProfileId]);

  const records: any[] = recordsQuery.data?.items || [];
  const recordsTotal = recordsQuery.data?.total ?? 0;
  const totalPages = recordsQuery.data?.total_pages ?? 1;
  const hasActiveFilters = !!(debouncedSearch || recordTypeFilter !== 'all' || fromDate || toDate);

  const clearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setRecordTypeFilter('all');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const thisMonthCount = useMemo(() => {
    const now = new Date();
    return records.filter((r: any) => {
      const d = new Date(r.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
  }, [records]);

  const openSignedReport = async (encodedOrderId: number, type: 'regular' | 'smart') => {
    const realLimsId = encodedOrderId - LIMS_RECORD_ID_OFFSET;
    try {
      setOpeningReportId(encodedOrderId);
      setOpeningType(type);
      const response = await limsApi.downloadLinkedReportPdf(
        realLimsId, type, true, validActiveProfileId || undefined
      );
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const filename = extractFilenameFromDisposition(
        response.headers as Record<string, unknown>,
        `LabReport_${realLimsId}_${type}.pdf`
      );
      await downloadFile(blob, filename);
    } catch {
      alert('PDF not available yet. Please try again shortly.');
    } finally {
      setOpeningReportId(null);
      setOpeningType(null);
    }
  };

  if (profilesLoading) {
    return (
      <div className="flex h-full items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--phr-brand)' }} />
      </div>
    );
  }

  const headerStats = [
    { label: 'Total', value: String(recordsTotal) },
    { label: 'LIMS', value: String(records.filter((r: any) => r.metadata?.source === 'lims').length) },
    { label: 'This Month', value: String(thisMonthCount) },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="py-2 pb-6 space-y-4"
    >
      <PageHeader
        icon={<FileText size={20} strokeWidth={2.2} />}
        title={`${userName.split(' ')[0]}'s Records`}
        subtitle="All medical files in one place"
        stats={headerStats}
        action={
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => recordsQuery.refetch()}
              className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all active:scale-95"
              style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)', color: 'var(--phr-text-secondary)' }}
              title="Refresh records"
            >
              <RefreshCw className={`w-4 h-4 ${recordsQuery.isFetching ? 'animate-spin' : ''}`} />
            </button>
            <Link
              to="/upload"
              className="phr-brand-btn h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload</span>
            </Link>
          </div>
        }
      />

      <ProfileSwitcher label="Viewing records for" />

      {limsBillCount > 0 && (
        <Link
          to="/billing"
          className="rounded-2xl p-3 flex items-center gap-2.5 border transition-all hover:shadow-sm"
          style={{ backgroundColor: 'var(--phr-brand-soft)', borderColor: 'var(--phr-border)', color: 'var(--phr-brand-ink)' }}
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <p className="text-xs font-medium leading-tight flex-1">
            <strong>{limsBillCount} bill{limsBillCount > 1 ? 's' : ''}</strong> linked from your connected lab.
          </p>
          <ChevronRight size={14} className="shrink-0 opacity-75" />
        </Link>
      )}

      {/* Search & Wrapped Filter Chips (Zero horizontal scroll on mobile) */}
      <div className="space-y-2.5 min-w-0">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--phr-text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by test name, lab or ID..."
            className="w-full pl-9 pr-9 py-2 input rounded-2xl text-[13px]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--phr-text-muted)' }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full min-w-0">
          {RECORD_FILTERS.map((f) => {
            const active = recordTypeFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => {
                  setRecordTypeFilter(f.value);
                  setPage(1);
                }}
                className="px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap transition-all"
                style={
                  active
                    ? { backgroundColor: 'var(--phr-text)', borderColor: 'var(--phr-text)', color: 'var(--phr-surface)' }
                    : { backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)', color: 'var(--phr-text-secondary)' }
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 w-full min-w-0">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="input rounded-xl py-1.5 px-2.5 w-full min-w-0"
            style={{ fontSize: '12px' }}
            aria-label="From date"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="input rounded-xl py-1.5 px-2.5 w-full min-w-0"
            style={{ fontSize: '12px' }}
            aria-label="To date"
          />
        </div>
      </div>

      {/* Records List */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <p className="section-label mb-0">{hasActiveFilters ? 'Filtered Results' : 'Health Records'}</p>
          <span className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--phr-text-muted)' }}>
            {recordsTotal} total{totalPages > 1 ? ` · Page ${page}/${totalPages}` : ''}
          </span>
        </div>

        {recordsQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--phr-brand)' }} />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<FileText size={24} />}
            title={hasActiveFilters ? 'No matching records' : 'No health records found'}
            subtitle={hasActiveFilters ? 'Try adjusting your search or filters.' : 'Upload a document or connect your lab.'}
            action={
              hasActiveFilters ? (
                <button
                  onClick={clearFilters}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--phr-brand-ink)' }}
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {records.map((item: any) => {
              const isLims = item.metadata?.source === 'lims';
              const isOpening = openingReportId === item.order_id;
              const isFinal = ['completed', 'finished', 'final', 'approved'].includes(item.status?.toLowerCase());
              const rawLabName = (item.lab_name || '').trim();
              const labDisplayName = !rawLabName || rawLabName === 'LIMS Laboratory' ? 'Lab' : rawLabName;
              const recordTypeLabel = (item.metadata?.record_type || 'lab_report').replace(/_/g, ' ');
              const sourceTooltip = isLims
                ? `Fetched from Vaidya Health LIMS lab - ${labDisplayName}`
                : `Uploaded ${recordTypeLabel}${rawLabName ? ` - ${rawLabName}` : ''}`;

              return (
                <div
                  key={item.order_id}
                  className="rounded-[20px] border overflow-hidden transition-all hover:shadow-sm flex flex-col justify-between"
                  style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
                >
                  <Link
                    to={`/records/view/${item.order_id}`}
                    className="flex items-start gap-3 p-3.5 group"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: isLims ? 'var(--phr-brand-soft)' : 'var(--phr-surface-subtle)',
                        color: isLims ? 'var(--phr-brand-ink)' : 'var(--phr-text-secondary)',
                      }}
                    >
                      <FileText size={17} strokeWidth={2.2} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-0.5 min-w-0">
                        <p className="font-bold text-[13px] truncate leading-tight pt-0.5" style={{ color: 'var(--phr-text)' }}>
                          {(item.test_names || []).join(', ') || item.display_id || 'Health Document'}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            title={sourceTooltip}
                            aria-label={sourceTooltip}
                            className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
                            style={
                              isLims
                                ? { backgroundColor: 'var(--phr-brand-soft)', borderColor: 'var(--phr-border)', color: 'var(--phr-brand-ink)' }
                                : { backgroundColor: 'var(--phr-surface-subtle)', borderColor: 'var(--phr-border)', color: 'var(--phr-text-secondary)' }
                            }
                          >
                            {isLims ? (
                              <span className="text-[11px] font-black leading-none">V</span>
                            ) : (
                              <Upload size={12} strokeWidth={2.3} />
                            )}
                          </span>
                          <ChevronRight size={15} style={{ color: 'var(--phr-text-muted)' }} className="shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                      {(isLims || rawLabName) && (
                        <div className="flex items-center gap-1.5 text-[11px] font-medium truncate mb-0.5" style={{ color: 'var(--phr-text-secondary)' }}>
                          <Building2 size={11} className="shrink-0 opacity-75" />
                          <span className="truncate">{labDisplayName}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-[10.5px] font-medium truncate" style={{ color: 'var(--phr-text-muted)' }}>
                        <Clock size={10} />
                        <span>{new Date(item.date).toLocaleDateString('en-IN')}</span>
                        <span>•</span>
                        <span
                          className="font-semibold"
                          style={{
                            color: item.status?.toLowerCase() === 'active' || isFinal ? 'var(--phr-normal-ink)' : 'var(--phr-text-muted)',
                          }}
                        >
                          {(item.status || 'ACTIVE').toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </Link>

                  {isLims && (
                    <div className="px-3.5 pb-3 pt-1 flex gap-2 border-t" style={{ borderColor: 'var(--phr-border)' }}>
                      {isFinal ? (
                        <>
                          <button
                            onClick={() => openSignedReport(item.order_id, 'regular')}
                            disabled={isOpening}
                            className="btn btn-secondary flex-1 py-1.5 min-h-[2rem] text-[11px] rounded-xl"
                          >
                            {isOpening && openingType === 'regular' ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                            Regular PDF
                          </button>
                          <button
                            onClick={() => openSignedReport(item.order_id, 'smart')}
                            disabled={isOpening}
                            className="btn btn-primary flex-1 py-1.5 min-h-[2rem] text-[11px] rounded-xl"
                          >
                            {isOpening && openingType === 'smart' ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
                            Smart PDF
                          </button>
                        </>
                      ) : (
                        <p className="text-[10px] italic py-1" style={{ color: 'var(--phr-text-muted)' }}>
                          Report available once finalized by the lab.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={page <= 1 || recordsQuery.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn btn-secondary px-3 py-1.5 text-xs rounded-xl disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--phr-text-muted)' }}>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || recordsQuery.isFetching}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn btn-secondary px-3 py-1.5 text-xs rounded-xl disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Sync Footer */}
      <div className="pt-2 flex items-center justify-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--phr-normal)' }} />
        <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--phr-text-muted)' }}>
          Syncing every {Math.round(realtimePollMs / 1000)}s
        </span>
      </div>
    </motion.div>
  );
}
