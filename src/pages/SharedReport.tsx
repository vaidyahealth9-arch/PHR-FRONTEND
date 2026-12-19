import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileText, ShieldCheck, Clock, Building2, User, Loader2, AlertCircle } from 'lucide-react';
import apiClient from '../api/client';
import { groupAnalytesByTest } from '../utils/analyteGrouping';

interface SharedReportPayload {
  record: {
    id: number;
    title: string;
    record_type: string;
    issued_date?: string | null;
    source_facility?: string | null;
    source_doctor?: string | null;
  };
  summary?: {
    title?: string;
    summary_text?: string;
    clinical_significance?: string;
    disclaimer?: string;
    key_findings?: Array<{
      analyte: string;
      value: string | number;
      unit?: string;
      status?: string;
      clinical_note?: string;
      test_name?: string | null;
    }>;
  };
  shared_by?: string;
  expires_at?: string;
}

export default function SharedReport() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    apiClient
      .get<SharedReportPayload>(`/api/v1/share/${encodeURIComponent(token)}`, {
        timeout: 15000,
      })
      .then((res) => {
        if (active) {
          setData(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.response?.data?.error?.message ||
              'This share link is invalid, expired, or has been revoked.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3 p-6">
        <Loader2 className="w-8 h-8 text-primary-700 animate-spin" />
        <p className="text-sm font-semibold text-slate-500">Loading shared health record...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-lg border border-slate-100 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle size={24} />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Share Link Unavailable</h1>
          <p className="text-sm text-slate-500">{error}</p>
          <Link to="/login" className="inline-block btn btn-primary px-6 py-2.5 rounded-xl text-xs font-bold">
            Go to Vaidya Health
          </Link>
        </div>
      </div>
    );
  }

  const { record, summary, shared_by, expires_at } = data;
  const { groups: findingGroups, showTestGroups } = groupAnalytesByTest(summary?.key_findings || []);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.png" alt="VaidyaOne" className="w-9 h-9 object-contain shrink-0" />
            <div className="flex flex-col min-w-0">
              <span className="text-base font-lexend font-black text-slate-900 tracking-tight leading-none truncate">
                VaidyaOne
              </span>
              <span className="text-[11px] font-medium text-slate-500 mt-1 truncate">
                Personal Health Record
              </span>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-primary-700 bg-primary-50 border border-primary-100 px-3 py-1 rounded-full shrink-0">
            Shared via VaidyaOne
          </span>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <ShieldCheck size={14} /> Shared Health Record
            </span>
            {expires_at && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Clock size={12} /> Expires {new Date(expires_at).toLocaleString('en-IN')}
              </span>
            )}
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center shrink-0">
              <FileText size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{record.title}</h1>
              <p className="text-xs text-slate-500 uppercase tracking-wider mt-0.5">
                {record.record_type.replace(/_/g, ' ')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <User size={14} className="text-slate-400" />
              <span>Shared by: <strong className="text-slate-900">{shared_by || 'Vaidya User'}</strong></span>
            </div>
            {record.source_facility && (
              <div className="flex items-center gap-2 text-slate-600">
                <Building2 size={14} className="text-slate-400" />
                <span>{record.source_facility}</span>
              </div>
            )}
            {record.issued_date && (
              <div className="flex items-center gap-2 text-slate-600">
                <Clock size={14} className="text-slate-400" />
                <span>{new Date(record.issued_date).toLocaleDateString('en-IN')}</span>
              </div>
            )}
          </div>
        </div>

        {summary?.summary_text && (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Report Summary</h2>
            <p className="text-sm text-slate-700 leading-relaxed bg-primary-50/50 p-4 rounded-2xl border border-primary-100">
              {summary.summary_text}
            </p>
            {summary.key_findings && summary.key_findings.length > 0 && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Key Findings</h3>
                  <span className="text-[10px] font-bold text-primary-700 uppercase tracking-wider">
                    {summary.key_findings.length} {summary.key_findings.length === 1 ? 'Result' : 'Results'}
                  </span>
                </div>
                {findingGroups.map((group, gIdx) => (
                  <div key={group.testName || `group-${gIdx}`} className="space-y-2.5">
                    {showTestGroups && (
                      <div className="flex items-center justify-between px-1 pt-1">
                        <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
                          {group.testName}
                        </h4>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          {group.items.length} {group.items.length === 1 ? 'parameter' : 'parameters'}
                        </span>
                      </div>
                    )}
                    {group.items.map(({ item: f, flatIdx }) => {
                      const status = (f.status || 'normal').toLowerCase();
                      const badgeClass =
                        status === 'high'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : status === 'low'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                      const accentClass =
                        status === 'high'
                          ? 'border-l-rose-500'
                          : status === 'low'
                          ? 'border-l-amber-500'
                          : 'border-l-emerald-500';
                      return (
                        <div
                          key={flatIdx}
                          className={`p-3.5 rounded-2xl bg-slate-50 border border-slate-100 border-l-4 ${accentClass} space-y-1`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{f.analyte}</span>
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${badgeClass}`}>
                              {status}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-black text-slate-900 tabular-nums">
                              {f.value} <span className="text-xs font-semibold text-slate-500">{f.unit || ''}</span>
                            </span>
                            {f.clinical_note && (
                              <span className="text-[11px] font-medium text-slate-500 text-right">
                                {f.clinical_note}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
            {summary.clinical_significance && (
              <div className="pt-2 text-xs text-slate-600 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <strong className="text-slate-800">Clinical Guidance:</strong> {summary.clinical_significance}
              </div>
            )}
            {summary.disclaimer && (
              <p className="text-[11px] text-slate-400 leading-relaxed pt-1">{summary.disclaimer}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
