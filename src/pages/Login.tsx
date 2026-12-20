import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api/client';
import { Phone, ArrowRight, CheckCircle, AlertCircle, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { TermsModal } from '../components/TermsModal';
import { PrivacyModal } from '../components/PrivacyModal';

import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { auth as firebaseAuth } from '../utils/firebase';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const isOtpRoute = location.pathname === '/otp';
  const [authMode, setAuthMode] = useState<'otp' | 'password'>(isOtpRoute ? 'otp' : 'password');
  const [step, setStep] = useState<'phone' | 'otp'>(isOtpRoute ? 'otp' : 'phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [passwordIdentifier, setPasswordIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotPasswordFlow, setForgotPasswordFlow] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const autoOtpSentRef = useRef(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const setupRecaptcha = async () => {
    if ((window as any).recaptchaVerifier) {
      try {
        (window as any).recaptchaVerifier.clear();
      } catch (e) {}
      (window as any).recaptchaVerifier = null;
    }
    const container = document.getElementById('recaptcha-container');
    if (container) {
      container.innerHTML = '';
    }
    if (!firebaseAuth) {
      throw new Error('Firebase Phone Auth is not configured for this environment.');
    }
    const verifier = new RecaptchaVerifier(firebaseAuth, 'recaptcha-container', {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved
      },
      'expired-callback': () => {
        try { verifier.clear(); } catch (e) {}
        (window as any).recaptchaVerifier = null;
      }
    });
    await verifier.render();
    (window as any).recaptchaVerifier = verifier;
    return verifier;
  };

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearInterval(cooldownTimerRef.current);
        cooldownTimerRef.current = null;
      }
      if ((window as any).recaptchaVerifier) {
        try {
          (window as any).recaptchaVerifier.clear();
        } catch (e) {}
        (window as any).recaptchaVerifier = null;
      }
    };
  }, []);

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    await handleSendOtpHelper(phoneNumber);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await authApi.passwordLogin(passwordIdentifier, password);
      login(response.data.access_token, response.data.refresh_token, rememberMe ? 7 : undefined);
      navigate('/');
    } catch (err: any) {
      console.error("Password login error:", err);
      setError(extractErrorMessage(err, "Invalid mobile number/email or password. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const signupState = location.state as
    | {
        phoneNumber?: string;
        autoSendOtp?: boolean;
        fromSignup?: boolean;
      }
    | null;

  const extractErrorMessage = (err: any, fallback: string) => {
    const firebaseCode = err?.code;
    if (firebaseCode === 'auth/invalid-phone-number') {
      return 'Please enter a valid mobile number.';
    }
    if (firebaseCode === 'auth/too-many-requests') {
      return 'Too many OTP requests. Please wait a few minutes and try again.';
    }
    if (firebaseCode === 'auth/captcha-check-failed' || firebaseCode === 'auth/unauthorized-domain') {
      return 'Verification check failed for this domain. Please contact support.';
    }
    return err?.response?.data?.error?.message || err?.response?.data?.detail || err?.message || fallback;
  };

  const handleSendOtpHelper = async (phone: string) => {
    setError('');
    setLoading(true);
    try {
      // Format phone number with country code (+91)
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10) {
        throw new Error('Please enter a valid 10-digit mobile number.');
      }
      const normalizedTenDigits = digits.slice(-10);
      const formattedPhone = digits.startsWith('91') && digits.length > 10
        ? `+${digits}`
        : `+91${normalizedTenDigits}`;

      const isLocalEnv = import.meta.env.DEV || import.meta.env.VITE_ALLOW_MOCK_OTP === 'true';

      const useMockAuth = isLocalEnv && (
        !import.meta.env.VITE_FIREBASE_API_KEY ||
        import.meta.env.VITE_FIREBASE_API_KEY.includes('your_firebase') ||
        !import.meta.env.VITE_FIREBASE_APP_ID ||
        !firebaseAuth
      );

      if (useMockAuth || (isLocalEnv && (normalizedTenDigits === '9800122899' || normalizedTenDigits === '1231231231'))) {
        setConfirmationResult({
          verificationId: 'mock-verification-id',
          confirm: async (code: string) => {
            if (code !== '123456') {
              throw { code: 'auth/invalid-verification-code' };
            }
            return {
              user: {
                getIdToken: async () => `mock-firebase-token:${normalizedTenDigits}`
              }
            } as any;
          }
        } as any);
      } else {
        const verifier = await setupRecaptcha();
        const confirmation = await signInWithPhoneNumber(firebaseAuth, formattedPhone, verifier);
        setConfirmationResult(confirmation);
      }
      
      setStep('otp');
      setResendCooldown(30);
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      cooldownTimerRef.current = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error("Send OTP failed:", err);
      setError(extractErrorMessage(err, 'Failed to send OTP. Please check your phone number.'));
      if ((window as any).recaptchaVerifier) {
        try { (window as any).recaptchaVerifier.clear(); } catch (e) {}
        (window as any).recaptchaVerifier = null;
      }
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    if (!signupState?.phoneNumber) {
      return;
    }

    setPhoneNumber(signupState.phoneNumber);
    setError('');

    if (!signupState.autoSendOtp || autoOtpSentRef.current) {
      return;
    }

    autoOtpSentRef.current = true;
    setAuthMode('otp');

    const sendOtpAfterSignup = async () => {
      await handleSendOtpHelper(signupState.phoneNumber as string);
    };

    void sendOtpAfterSignup();
  }, [signupState?.autoSendOtp, signupState?.phoneNumber]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSendOtpHelper(phoneNumber);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!confirmationResult) {
        setError('OTP session expired. Please request a new OTP.');
        return;
      }
      // 1. Verify code on Firebase
      const userCredential = await confirmationResult.confirm(otp);

      // 2. Exchange Firebase token for local JWT
      const idToken = await userCredential.user.getIdToken();
      const response = await authApi.verifyFirebaseToken(idToken);

      login(response.data.access_token, response.data.refresh_token, rememberMe ? 7 : undefined);

      if (forgotPasswordFlow) {
        navigate('/set-password', {
          replace: true,
          state: { fromForgotPassword: true, firebaseIdToken: idToken },
        });
      } else if (signupState?.fromSignup) {
        navigate('/set-password', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      console.error("Verification error:", err);
      const errMsg = err.code === 'auth/invalid-verification-code'
        ? 'Invalid OTP. Please enter the correct code.'
        : err.code === 'auth/code-expired'
        ? 'OTP has expired. Please request a new one.'
        : extractErrorMessage(err, 'Verification failed. Please try again.');
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };



  return (
    <div
      className="min-h-dvh flex items-center justify-center px-3.5 py-4 bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage:
          "linear-gradient(to bottom right, rgba(6, 54, 72, 0.78), rgba(20, 126, 163, 0.4)), url('/login-bg.png')",
      }}
    >
      <div id="recaptcha-container"></div>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-56 h-56 bg-primary-400/18 rounded-full blur-3xl -top-12 -left-16" />
        <div className="absolute w-48 h-48 bg-success-400/12 rounded-full blur-3xl -bottom-16 -right-16" />
      </div>

      <div className="auth-shell min-w-0">
        <div className="auth-brand-sticky sticky top-3 z-20 glass-panel rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-center">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/logo.png" alt="Vaidya" className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-[0_3px_8px_rgba(15,23,42,0.18)]" />
            <div className="flex flex-col min-w-0">
              <span className="text-base font-lexend font-black text-slate-900 tracking-tight leading-none truncate">VaidyaOne</span>
              <span className="text-[9px] font-medium text-slate-500 leading-none mt-1 truncate">Personal Health Record</span>
            </div>
          </div>
        </div>

        <div className="auth-card">
          {/* Card header */}
          <div className="bg-gradient-to-r from-primary-800 to-primary-700 text-white px-4 pt-3.5 pb-4">
            <div>
              <p className="text-[10px] font-semibold opacity-90">{isOtpRoute ? 'OTP Verification' : 'Secure Login'}</p>
              <h1 className="text-lg font-black leading-tight mt-0.5">
                {step === 'phone' ? 'Welcome back' : 'Enter your OTP'}
              </h1>
              <p className="text-[10px] text-primary-100 mt-0.5">
                {step === 'phone'
                  ? authMode === 'password'
                    ? 'Sign in with your phone or email'
                    : 'Sign in with your registered phone number'
                  : `Code sent to ${phoneNumber}`}
              </p>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className={`h-1 flex-1 rounded-full ${step === 'phone' ? 'bg-white' : 'bg-white/35'}`} />
              <div className={`h-1 flex-1 rounded-full ${step === 'otp' ? 'bg-white' : 'bg-white/35'}`} />
            </div>
          </div>

          {/* Card body */}
          <div className="px-4 py-4 space-y-4 bg-white">
            {step === 'phone' && (
              <div className="flex border-b border-slate-200 mb-1">
                <button
                  type="button"
                  onClick={() => { setAuthMode('password'); setError(''); }}
                  className={`flex-1 py-2 text-xs font-bold text-center border-b-2 transition-colors ${
                    authMode === 'password' ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  🔑 Password Login
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('otp'); setError(''); }}
                  className={`flex-1 py-2 text-xs font-bold text-center border-b-2 transition-colors ${
                    authMode === 'otp' ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  📱 Phone OTP
                </button>
              </div>
            )}

            {error && (
              <div className="flex gap-2.5 items-start p-3 bg-danger-50 border border-danger-200 rounded-xl">
                <AlertCircle className="text-danger-600 flex-shrink-0 mt-0.5" size={17} />
                <p className="text-xs text-danger-700 leading-5">{error}</p>
              </div>
            )}

            {authMode === 'password' && step === 'phone' ? (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-800">Phone or Email</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500" />
                    <input
                      type="text"
                      value={passwordIdentifier}
                      onChange={(e) => setPasswordIdentifier(e.target.value)}
                      placeholder="Mobile number or email"
                      className="input pl-10 rounded-xl border-slate-300"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-800">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotPasswordFlow(true);
                        setAuthMode('otp');
                        setStep('phone');
                        setError('');
                      }}
                      className="text-[11px] font-semibold text-primary-700 hover:text-primary-800"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="input pl-10 rounded-xl border-slate-300"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    By checking this box, you confirm that you have read and agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setShowTerms(true)}
                      className="text-primary-700 hover:text-primary-800 font-bold underline focus:outline-none"
                    >
                      Terms & Conditions
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setShowPrivacy(true)}
                      className="text-success-700 hover:text-success-800 font-bold underline focus:outline-none"
                    >
                      Privacy Policy
                    </button>{' '}
                    of VaidyaOne.
                  </p>
                  <label className="flex items-start gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
                      I agree to the Terms of Service and Privacy Policy
                    </span>
                  </label>
                </div>

                <RememberMeCheckbox checked={rememberMe} onChange={setRememberMe} />

                <button
                  type="submit"
                  disabled={loading || !passwordIdentifier || !password || !agreed}
                  className="w-full btn btn-primary btn-md rounded-xl"
                >

                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-600">
                  Don't have an account?{' '}
                  <Link to="/signup" className="font-semibold text-primary-700 hover:text-primary-800">
                    Sign up
                  </Link>
                </p>
              </form>
            ) : step === 'phone' ? (

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-800">Phone number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500" />
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="98765 43210"
                      className="input pl-10 rounded-xl border-slate-300"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 leading-4">Enter your 10-digit mobile number</p>
                </div>

                <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    By checking this box, you confirm that you have read, understood, and agree to the{" "}
                    <button
                      type="button"
                      onClick={() => setShowTerms(true)}
                      className="text-primary-700 hover:text-primary-800 font-bold underline focus:outline-none"
                    >
                      Terms & Conditions
                    </button>{" "}
                    and{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacy(true)}
                      className="text-success-700 hover:text-success-800 font-bold underline focus:outline-none"
                    >
                      Privacy Policy
                    </button>{" "}
                    of VaidyaOne.
                  </p>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
                      I agree to the Terms of Service and Privacy Policy
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading || !agreed}
                  className="w-full btn btn-primary btn-md rounded-xl"
                >
                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Continue <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-600">
                  Don't have an account?{' '}
                  <Link to="/signup" className="font-semibold text-primary-700 hover:text-primary-800">
                    Sign up
                  </Link>
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-800">Enter OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="input text-center text-2xl tracking-[0.3em] font-mono rounded-xl border-slate-300"
                    maxLength={6}
                    required
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] text-slate-500 leading-4">6-digit code sent to {phoneNumber}</p>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0 || loading}
                      className="text-[10px] font-semibold text-primary-700 hover:text-primary-800 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                </div>

                <RememberMeCheckbox checked={rememberMe} onChange={setRememberMe} />

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full btn btn-primary btn-md rounded-xl"
                >
                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" /> Sign in
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                    setError('');
                  }}
                  className="w-full btn btn-secondary btn-md rounded-xl"
                >
                  Use a different number
                </button>

                <p className="text-center text-xs text-slate-600">
                  Need a new account?{' '}
                  <Link to="/signup" className="font-semibold text-primary-700 hover:text-primary-800">
                    Create one
                  </Link>
                </p>
              </form>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500 pt-2 border-t border-slate-200">
              <Lock className="w-3 h-3" />
              <span>Your data is encrypted and private</span>
            </div>
          </div>
        </div>
      </div>
      
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
    </div>
  );
}

function RememberMeCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <div className="relative flex items-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="sr-only"
          />
          <div
            className={`w-4 h-4 rounded flex items-center justify-center border transition-all duration-200 ${
              checked
                ? 'bg-primary-700 border-primary-700'
                : 'bg-white border-slate-300 hover:border-primary-400'
            }`}
          >
            {checked && (
              <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12">
                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-primary-600" />
          <span className="text-xs font-semibold text-slate-700">Remember me</span>
        </div>
      </label>
    </div>
  );
}
