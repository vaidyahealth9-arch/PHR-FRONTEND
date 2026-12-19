import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Activity,
  IndianRupee,
  Camera,
  QrCode,
  ChevronRight,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAnalyteHistory, useProfiles, useRecords } from '../hooks/useApi';
import { useActiveProfile } from '../context/ProfileContext';
import { Spinner } from '../components/Loading';
import { authApi, limsApi } from '../api/client';
import { getStorageItem } from '../utils/storage';
import EmptyState from '../components/EmptyState';
import ProfileSwitcher from '../components/ProfileSwitcher';

function decodeJWT(token: string) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function StatusRing({ ratio, color }: { ratio: number; color: string }) {
  const r = 31;
  const c = 2 * Math.PI * r;
  const offset = c - Math.max(0, Math.min(1, ratio)) * c;
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" className="-rotate-90 shrink-0">
      <circle cx="38" cy="38" r={r} fill="none" stroke="var(--phr-surface-subtle)" strokeWidth="7" />
      <circle
        cx="38"
        cy="38"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 500ms ease' }}
      />
    </svg>
  );
}

export default function Dashboard() {
  const { isLoading: profilesLoading } = useProfiles();
  const { profiles, activeProfile, activeProfileId } = useActiveProfile();
  const [userName, setUserName] = useState<string>('User');
  const [limsReportsCount, setLimsReportsCount] = useState<number>(0);
  const [limsBillsCount, setLimsBillsCount] = useState<number>(0);
  const realtimePollMs = Number(import.meta.env.VITE_REALTIME_POLL_MS || '20000');

  const validActiveProfileId =
    activeProfileId && profiles.some((profile) => profile.id === activeProfileId) ? activeProfileId : '';

  const recordsQuery = useRecords(
    validActiveProfileId,
    { page: 1, page_size: 5 },
    { refetchIntervalMs: realtimePollMs }
  );

  const historyQuery = useAnalyteHistory(validActiveProfileId || undefined, !!validActiveProfileId);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await authApi.me();
        if (response.data?.full_name) {
          setUserName(response.data.full_name);
          return;
        }
      } catch {
        // fallback to token decode
      }
      const token = getStorageItem('access_token');
      if (!token) return;
      const decoded = decodeJWT(token);
      if (decoded?.name) setUserName(decoded.name);
    };
    fetchUser();
  }, []);

  useEffect(() => {
    const fetchLimsCounts = async () => {
      try {
        const [reportsRes, billsRes] = await Promise.all([
          limsApi.getLinkedReports(validActiveProfileId || undefined),
          limsApi.getLinkedBills(validActiveProfileId || undefined),
        ]);
        setLimsReportsCount(Array.isArray(reportsRes.data) ? reportsRes.data.length : 0);
        setLimsBillsCount(Array.isArray(billsRes.data) ? billsRes.data.length : 0);
      } catch {
        setLimsReportsCount(0);
        setLimsBillsCount(0);
      }
    };
    fetchLimsCounts();
  }, [validActiveProfileId]);

  // Purely factual counts from lab-provided status_color (no invented clinical score)
  const labSummary = useMemo(() => {
    const tests = historyQuery.data?.tests;
    if (!Array.isArray(tests)) return { total: 0, normal: 0, flagged: [] as any[] };
    const allAnalytes: any[] = [];
    tests.forEach((group: any) => {
      (group.analytes || []).forEach((a: any) => {
        if (Array.isArray(a.history) && a.history.length > 0) {
          allAnalytes.push(a);
        }
      });
    });
    const flagged = allAnalytes.filter((a) => a.status_color !== 'GREEN');
    return { total: allAnalytes.length, normal: allAnalytes.length - flagged.length, flagged };
  }, [historyQuery.data]);

  const latestRecords = recordsQuery.data?.items ?? [];
  const recordsTotal = recordsQuery.data?.total ?? 0;

  const todayLabel = useMemo(
    () => new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' }),
    []
  );

  const firstName = (activeProfile?.full_name || userName).split(' ')[0];

  if (profilesLoading) {
    return (
      <div className="flex h-full items-center justify-center py-16">
        <Spinner size="lg" />
      </div>
    );
  }

  const normalRatio = labSummary.total > 0 ? labSummary.normal / labSummary.total : 0;
  const allNormal = labSummary.total > 0 && labSummary.flagged.length === 0;
  const ringColor = allNormal ? 'var(--phr-normal)' : 'var(--phr-warn)';

  const quickActions = [
    { label: 'Scan Report', icon: Camera, to: '/upload' },
    { label: 'Health ID', icon: QrCode, to: '/profile' },
    { label: 'Smart Track', icon: Activity, to: '/smart-track' },
    { label: 'Billing', icon: IndianRupee, to: '/billing' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="py-2 pb-6 space-y-5"
    >
      {/* Airy Greeting Header */}
      <div className="flex items-start justify-between gap-3 px-0.5 min-w-0">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight truncate" style={{ color: 'var(--phr-text)' }}>
            Namaste, {firstName}
          </h1>
          <p className="text-[11px] sm:text-xs font-medium mt-0.5 truncate" style={{ color: 'var(--phr-text-muted)' }}>
            {todayLabel} • {recordsTotal} records • {limsReportsCount} reports • {limsBillsCount} bills
          </p>
        </div>
      </div>

      {/* Unified Family Profile Switcher (3 pills + Others dropdown) */}
      <ProfileSwitcher />

      {/* Bento Grid: Health Pulse + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-4 items-start">
        {/* Factual Health Pulse Card */}
        <section
          className="rounded-[22px] border p-4 sm:p-5 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]"
          style={{
            backgroundColor: 'var(--phr-surface)',
            backgroundImage: labSummary.total === 0 ? undefined : allNormal ? 'var(--phr-pulse-ok)' : 'var(--phr-pulse-warn)',
            borderColor: 'var(--phr-border)',
          }}
        >
          {labSummary.total > 0 ? (
            <>
              <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center">
                  <StatusRing ratio={normalRatio} color={ringColor} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-lexend text-lg font-extrabold tabular-nums leading-none" style={{ color: 'var(--phr-text)' }}>
                      {labSummary.normal}/{labSummary.total}
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5" style={{ color: 'var(--phr-text-muted)' }}>
                      In range
                    </span>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base sm:text-lg font-bold leading-snug" style={{ color: 'var(--phr-text)' }}>
                    {allNormal
                      ? 'All tracked markers normal'
                      : `${labSummary.flagged.length} marker${labSummary.flagged.length > 1 ? 's' : ''} outside range`}
                  </h2>
                  <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--phr-text-secondary)' }}>
                    Based on {labSummary.total} latest biomarkers reported by your connected lab.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {labSummary.flagged.slice(0, 3).map((item: any, idx: number) => {
                  const isAmber = item.status_color === 'AMBER';
                  return (
                    <Link
                      key={`${item.name}-${idx}`}
                      to="/smart-track"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: isAmber ? 'var(--phr-warn-soft)' : 'var(--phr-danger-soft)',
                        color: isAmber ? 'var(--phr-warn-ink)' : 'var(--phr-danger-ink)',
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: isAmber ? 'var(--phr-warn)' : 'var(--phr-danger)' }}
                      />
                      {item.name}
                    </Link>
                  );
                })}
                <Link
                  to="/smart-track"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
                >
                  View trends →
                </Link>
              </div>
            </>
          ) : (
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
                >
                  <Sparkles size={11} />
                  Your Health Vault
                </span>
                <h2 className="text-base sm:text-lg font-bold" style={{ color: 'var(--phr-text)' }}>
                  Upload or connect your first lab report
                </h2>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--phr-text-secondary)' }}>
                  Once lab results arrive, VaidyaOne automatically tracks biomarker trends and normal ranges here.
                </p>
              </div>
              <Link
                to="/upload"
                className="phr-brand-btn shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Plus size={14} />
                Upload
              </Link>
            </div>
          )}
        </section>

        {/* Quick Actions Strip */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-sm font-bold" style={{ color: 'var(--phr-text)' }}>
              Quick Actions
            </h3>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.97]"
                style={{
                  backgroundColor: 'var(--phr-surface)',
                  borderColor: 'var(--phr-border)',
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }}
                >
                  <action.icon size={18} strokeWidth={2.2} />
                </div>
                <span className="text-[11px] font-semibold text-center leading-tight" style={{ color: 'var(--phr-text-secondary)' }}>
                  {action.label}
                </span>
              </Link>
            ))}
          </div>

          {/* Compact stats pills */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Records', value: recordsTotal, to: '/records' },
              { label: 'Lab Reports', value: limsReportsCount, to: '/records' },
              { label: 'Invoices', value: limsBillsCount, to: '/billing' },
            ].map((stat) => (
              <Link
                key={stat.label}
                to={stat.to}
                className="rounded-2xl border px-3 py-2.5 flex flex-col transition-all hover:shadow-sm"
                style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--phr-text-muted)' }}>
                  {stat.label}
                </span>
                <span className="font-lexend text-lg font-extrabold tabular-nums mt-0.5" style={{ color: 'var(--phr-text)' }}>
                  {stat.value}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-sm sm:text-base font-bold" style={{ color: 'var(--phr-text)' }}>
            Recent Reports
          </h3>
          <Link to="/records" className="text-xs font-semibold hover:underline" style={{ color: 'var(--phr-brand-ink)' }}>
            See all
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {latestRecords.length === 0 ? (
            <div className="lg:col-span-2">
              <EmptyState
                icon={<FileText size={20} />}
                title="No recent records"
                subtitle="Upload a document or connect your lab to get started."
              />
            </div>
          ) : (
            latestRecords.slice(0, 4).map((record: any) => (
              <Link
                key={record.order_id}
                to={`/records/view/${record.order_id}`}
                className="flex items-center gap-3 p-3.5 rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-sm group"
                style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-brand-ink)' }}
                >
                  <FileText size={17} strokeWidth={2.2} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate" style={{ color: 'var(--phr-text)' }}>
                    {(record.test_names || []).join(', ') || 'Medical Report'}
                  </p>
                  <p className="text-[11px] font-medium mt-0.5 truncate" style={{ color: 'var(--phr-text-muted)' }}>
                    {record.lab_name}
                    {record.date ? ` • ${new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
                  </p>
                </div>
                <ChevronRight size={16} style={{ color: 'var(--phr-text-muted)' }} className="shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            ))
          )}
        </div>
      </section>
    </motion.div>
  );
}
