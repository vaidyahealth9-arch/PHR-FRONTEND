import { useEffect, useState } from 'react';
import { ShieldCheck, Link2, Unlink, Plus, Loader2, XCircle } from 'lucide-react';
import { abhaApi } from '../api/client';

interface AbhaCardProps {
  profileId?: string | number | null;
}

interface AbhaStatus {
  linked: boolean;
  abha_address?: string;
  abha_number_masked?: string | null;
  kyc_verified?: boolean;
}

interface AbhaConsent {
  id: number;
  consent_artefact_id: string;
  hiu_name: string;
  purpose: string;
  hi_types: string[];
  status: string;
  expires_at: string;
}

export function AbhaCard({ profileId }: AbhaCardProps) {
  const [status, setStatus] = useState<AbhaStatus | null>(null);
  const [consents, setConsents] = useState<AbhaConsent[]>([]);
  const [loading, setLoading] = useState(false);
  const [abhaAddress, setAbhaAddress] = useState('');
  const [abhaNumber, setAbhaNumber] = useState('');
  const [hiuName, setHiuName] = useState('');
  const [showConsentForm, setShowConsentForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAbha = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const [profRes, consRes] = await Promise.all([
        abhaApi.getProfile(profileId),
        abhaApi.listConsents(profileId),
      ]);
      setStatus(profRes.data);
      setConsents(Array.isArray(consRes.data) ? consRes.data : []);
      setError(null);
    } catch {
      setStatus({ linked: false });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAbha();
  }, [profileId]);

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileId) return;
    setSaving(true);
    setError(null);
    try {
      await abhaApi.link({
        profile_id: Number(profileId),
        abha_address: abhaAddress.trim(),
        abha_number: abhaNumber.trim() || undefined,
      });
      setAbhaAddress('');
      setAbhaNumber('');
      await loadAbha();
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to link ABHA address');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlink = async () => {
    if (!profileId) return;
    setSaving(true);
    try {
      await abhaApi.unlink(profileId);
      await loadAbha();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileId || !hiuName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const today = new Date().toISOString().slice(0, 10);
      await abhaApi.createConsent({
        profile_id: Number(profileId),
        hiu_name: hiuName.trim(),
        purpose: 'Care Management',
        hi_types: ['DiagnosticReport', 'Prescription'],
        date_from: '2024-01-01',
        date_to: today,
        duration_hours: 24,
      });
      setHiuName('');
      setShowConsentForm(false);
      await loadAbha();
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to grant ABDM consent');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (consentId: number) => {
    await abhaApi.revokeConsent(consentId);
    await loadAbha();
  };

  if (!profileId) return null;

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-3 px-1">
        <ShieldCheck className="text-emerald-600" size={20} />
        ABHA / ABDM Health ID
      </h3>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-soft p-6 space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 text-primary-700 animate-spin" />
          </div>
        ) : status?.linked ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
              <div className="min-w-0">
                <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Linked ABHA Address</p>
                <p className="text-sm font-bold text-slate-900 truncate">{status.abha_address}</p>
                {status.abha_number_masked && (
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">{status.abha_number_masked}</p>
                )}
              </div>
              <button
                type="button"
                onClick={handleUnlink}
                disabled={saving}
                className="px-3 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-50"
              >
                <Unlink size={13} /> Unlink
              </button>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700">ABDM Consent Artefacts ({consents.length})</p>
              <button
                type="button"
                onClick={() => setShowConsentForm((v) => !v)}
                className="text-xs font-bold text-primary-700 flex items-center gap-1 hover:text-primary-800"
              >
                <Plus size={14} /> Grant Consent
              </button>
            </div>

            {showConsentForm && (
              <form onSubmit={handleCreateConsent} className="bg-slate-50 rounded-2xl p-4 space-y-3 border border-slate-100">
                <input
                  type="text"
                  value={hiuName}
                  onChange={(e) => setHiuName(e.target.value)}
                  placeholder="Hospital / Clinic / Doctor Name (HIU)"
                  className="input w-full rounded-xl text-xs"
                  required
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full btn btn-primary btn-sm rounded-xl text-xs font-bold"
                >
                  {saving ? 'Granting...' : 'Approve 24h Diagnostic & Rx Consent'}
                </button>
              </form>
            )}

            {consents.length > 0 && (
              <div className="space-y-2">
                {consents.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{c.hiu_name}</p>
                      <p className="text-[10px] text-slate-500">
                        {c.consent_artefact_id} · {c.status.toUpperCase()}
                      </p>
                    </div>
                    {c.status === 'granted' && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(c.id)}
                        className="text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 shrink-0"
                      >
                        <XCircle size={13} /> Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleLink} className="space-y-3">
            <p className="text-xs text-slate-500">
              Link your Ayushman Bharat Health Account (ABHA) to exchange verified records across ABDM hospitals and labs.
            </p>
            <input
              type="text"
              value={abhaAddress}
              onChange={(e) => setAbhaAddress(e.target.value)}
              placeholder="e.g. yourname@abdm or yourname@sbx"
              className="input w-full rounded-xl text-xs"
              required
            />
            <input
              type="text"
              value={abhaNumber}
              onChange={(e) => setAbhaNumber(e.target.value)}
              placeholder="14-digit ABHA Number (optional)"
              className="input w-full rounded-xl text-xs"
            />
            <button
              type="submit"
              disabled={saving || !abhaAddress.trim()}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
            >
              <Link2 size={14} /> {saving ? 'Linking...' : 'Link ABHA Address'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
