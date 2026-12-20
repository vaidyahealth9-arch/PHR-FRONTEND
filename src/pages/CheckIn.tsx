import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmationResult, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { AlertCircle, Building2, Check, Loader2, Phone, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { authApi, checkinApi, profilesApi } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { auth as firebaseAuth } from '../utils/firebase';
import { PwaInstallGate } from '../components/PwaInstallGate';

type Step = 'phone' | 'otp' | 'profile' | 'done';

interface ProfileOption {
  id: number;
  full_name: string;
  relationship_type: string;
  gender?: string | null;
  date_of_birth?: string | null;
}

const getTodayIso = () => new Date().toISOString().split('T')[0];

const computeAgeFromDob = (dobStr: string): number | undefined => {
  if (!dobStr) return undefined;
  const dob = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return undefined;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : undefined;
};

export default function CheckIn() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  const orgIdParam = Number(searchParams.get('org') || searchParams.get('branch') || '0');
  const [labName, setLabName] = useState('Diagnostic Lab');
  const [labCity, setLabCity] = useState('');
  const [labError, setLabError] = useState('');

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [phoneExists, setPhoneExists] = useState(false);
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('male');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [relationship, setRelationship] = useState('other');
  const todayIso = getTodayIso();
  const calculatedAge = computeAgeFromDob(dateOfBirth);

  const [profiles, setProfiles] = useState<ProfileOption[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<number | 'new' | null>(null);
  const [queueResult, setQueueResult] = useState<{ tokenNumber: string; patientName: string; organizationName: string } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orgIdParam || Number.isNaN(orgIdParam)) {
      setLabError('Invalid lab QR code. Please scan the reception QR banner again.');
      return;
    }
    checkinApi
      .getLabInfo(orgIdParam)
      .then((res) => {
        setLabName(res.data.organizationName || 'Diagnostic Lab');
        setLabCity([res.data.city, res.data.state].filter(Boolean).join(', '));
      })
      .catch(() => setLabError('Unable to load lab details. Please check with reception.'));
  }, [orgIdParam]);

  const sendOtp = async (tenDigits: string) => {
    const isLocalEnv = import.meta.env.DEV || import.meta.env.VITE_ALLOW_MOCK_OTP === 'true';
    const useMock =
      isLocalEnv &&
      (!import.meta.env.VITE_FIREBASE_API_KEY ||
        import.meta.env.VITE_FIREBASE_API_KEY.includes('your_firebase') ||
        !firebaseAuth ||
        tenDigits === '9800122899' ||
        tenDigits === '1231231231');

    if (useMock) {
      setConfirmation({
        verificationId: 'mock-verification-id',
        confirm: async (code: string) => {
          if (code !== '123456') throw new Error('Invalid OTP. Use 123456 in local dev.');
          return { user: { getIdToken: async () => `mock-firebase-token:${tenDigits}` } } as any;
        },
      } as ConfirmationResult);
      return;
    }

    if (!firebaseAuth) throw new Error('Phone verification is not configured.');
    const container = document.getElementById('checkin-recaptcha');
    if (container) container.innerHTML = '';
    const verifier = new RecaptchaVerifier(firebaseAuth, 'checkin-recaptcha', { size: 'invisible' });
    await verifier.render();
    const res = await signInWithPhoneNumber(firebaseAuth, `+91${tenDigits}`, verifier);
    setConfirmation(res);
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      const statusRes = await checkinApi.checkPhoneStatus(digits);
      setPhoneExists(Boolean(statusRes.data?.exists));
      await sendOtp(digits);
      setPhone(digits);
      setStep('otp');
    } catch (err: any) {
      setError(err?.response?.data?.detail?.message || err?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const submitToLims = async (payload: Parameters<typeof checkinApi.submit>[0], displayName: string) => {
    const res = await checkinApi.submit(payload);
    setQueueResult({
      tokenNumber: res.data.tokenNumber,
      organizationName: res.data.organizationName || labName,
      patientName: displayName,
    });
    setStep('done');
  };

  const handleOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!confirmation) {
      setError('OTP session expired. Please request a new OTP.');
      return;
    }
    if (!phoneExists && !firstName.trim()) {
      setError('Please enter your first name.');
      return;
    }
    if (!phoneExists && !dateOfBirth) {
      setError('Please enter your date of birth.');
      return;
    }
    setLoading(true);
    try {
      const cred = await confirmation.confirm(otp.trim());
      const idToken = await cred.user.getIdToken();

      if (!phoneExists) {
        await authApi.signup({
          first_name: firstName.trim(),
          last_name: lastName.trim() || '',
          contact_phone: phone,
          gender,
          date_of_birth: dateOfBirth,
          country: 'India',
        });
      }

      const tokenRes = await authApi.verifyFirebaseToken(idToken);
      login(tokenRes.data.access_token, tokenRes.data.refresh_token, 7);

      if (!phoneExists) {
        await submitToLims(
          {
            organization_id: orgIdParam,
            first_name: firstName.trim(),
            last_name: lastName.trim() || undefined,
            gender,
            date_of_birth: dateOfBirth,
            age_years: calculatedAge,
            relationship: 'self',
          },
          `${firstName.trim()} ${lastName.trim()}`.trim()
        );
      } else {
        const profRes = await profilesApi.list();
        const list: ProfileOption[] = Array.isArray(profRes.data) ? profRes.data : [];
        setProfiles(list);
        setSelectedProfileId(list[0]?.id ?? 'new');
        setStep('profile');
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail?.message || err?.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (selectedProfileId && selectedProfileId !== 'new') {
        const chosen = profiles.find((p) => p.id === selectedProfileId);
        const resolvedDob = chosen?.date_of_birth || dateOfBirth;
        if (!resolvedDob) {
          setError('Date of birth is required for check-in. Please enter it below.');
          setLoading(false);
          return;
        }
        await submitToLims(
          {
            organization_id: orgIdParam,
            profile_id: selectedProfileId,
            date_of_birth: resolvedDob,
            age_years: computeAgeFromDob(resolvedDob),
          },
          chosen?.full_name || 'Patient'
        );
      } else {
        if (!firstName.trim()) {
          setError('Please enter patient first name.');
          setLoading(false);
          return;
        }
        if (!dateOfBirth) {
          setError('Please enter patient date of birth.');
          setLoading(false);
          return;
        }
        await submitToLims(
          {
            organization_id: orgIdParam,
            first_name: firstName.trim(),
            last_name: lastName.trim() || undefined,
            gender,
            date_of_birth: dateOfBirth,
            age_years: calculatedAge,
            relationship: relationship || 'other',
          },
          `${firstName.trim()} ${lastName.trim()}`.trim()
        );
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail?.message || 'Could not complete check-in.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'done' && queueResult) {
    return (
      <PwaInstallGate
        tokenNumber={queueResult.tokenNumber}
        labName={queueResult.organizationName}
        patientName={queueResult.patientName}
        onOpenDashboard={() => navigate('/')}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col items-center justify-center p-4">
      <div id="checkin-recaptcha" />
      <div className="w-full max-w-md bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
        <div className="bg-primary-800 text-white px-6 py-5">
          <div className="flex items-center gap-2 text-primary-200 text-xs font-semibold uppercase tracking-wider">
            <Building2 size={14} />
            <span>Lab Reception Check-In</span>
          </div>
          <h1 className="text-xl font-bold mt-1">{labName}</h1>
          {labCity && <p className="text-xs text-primary-200 mt-0.5">{labCity}</p>}
        </div>

        <div className="p-6 space-y-4">
          {(labError || error) && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{labError || error}</span>
            </div>
          )}

          {!labError && step === 'phone' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  We&apos;ll send an OTP to verify your number and link your Vaidya PHR account.
                </p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary-700 hover:bg-primary-800 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                Continue with OTP
              </button>
            </form>
          )}

          {!labError && step === 'otp' && (
            <form onSubmit={handleOtpVerify} className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                <ShieldCheck size={16} />
                <span>OTP sent to +91 {phone}</span>
              </div>

              {!phoneExists && (
                <div className="space-y-3 pt-1">
                  <p className="text-xs font-semibold text-slate-700">Your Details (New PHR Account)</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="First name *"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Last name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Date of Birth *{calculatedAge !== undefined ? ` (${calculatedAge}y)` : ''}
                      </label>
                      <input
                        type="date"
                        max={todayIso}
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Gender *
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Enter 6-digit OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-center tracking-widest font-bold text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary-700 hover:bg-primary-800 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                Verify & Join Queue
              </button>
            </form>
          )}

          {!labError && step === 'profile' && (
            <form onSubmit={handleProfileCheckIn} className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Users size={15} />
                <span>Who is visiting today?</span>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProfileId(p.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-colors ${
                      selectedProfileId === p.id
                        ? 'border-primary-600 bg-primary-50 text-primary-900'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{p.full_name}</p>
                      <p className="text-[11px] text-slate-500 capitalize">{p.relationship_type}</p>
                    </div>
                    {selectedProfileId === p.id && <Check size={16} className="text-primary-700" />}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedProfileId('new')}
                  className={`w-full flex items-center gap-2 p-3 rounded-xl border text-left text-sm font-medium ${
                    selectedProfileId === 'new'
                      ? 'border-primary-600 bg-primary-50 text-primary-900'
                      : 'border-dashed border-slate-300 text-slate-600'
                  }`}
                >
                  <UserPlus size={16} />
                  <span>Add New Family Member</span>
                </button>
              </div>

              {selectedProfileId &&
                selectedProfileId !== 'new' &&
                !profiles.find((p) => p.id === selectedProfileId)?.date_of_birth && (
                  <div className="pt-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Date of Birth *{calculatedAge !== undefined ? ` (${calculatedAge}y)` : ''}
                    </label>
                    <input
                      type="date"
                      max={todayIso}
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      required
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Required by the lab to complete check-in.
                    </p>
                  </div>
                )}

              {selectedProfileId === 'new' && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="First name *"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Last name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Date of Birth *{calculatedAge !== undefined ? ` (${calculatedAge}y)` : ''}
                    </label>
                    <input
                      type="date"
                      max={todayIso}
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="px-2 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    <select
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value)}
                      className="px-2 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="spouse">Spouse</option>
                      <option value="child">Child</option>
                      <option value="father">Father</option>
                      <option value="mother">Mother</option>
                      <option value="parent">Parent</option>
                      <option value="sibling">Sibling</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary-700 hover:bg-primary-800 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                Join Reception Queue
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
