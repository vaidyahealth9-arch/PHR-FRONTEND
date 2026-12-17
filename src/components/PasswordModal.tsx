import { useEffect, useRef, useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Lock, RefreshCw, ShieldCheck, Smartphone, X } from 'lucide-react';
import { authApi } from '../api/client';
import {
  clearRecaptchaVerifier,
  extractOtpErrorMessage,
  sendPhoneOtp,
} from '../utils/phoneOtp';

interface PasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  phoneNumber?: string | null;
  hasPassword: boolean;
  onSuccess: () => void;
}

const RECAPTCHA_CONTAINER_ID = 'settings-password-recaptcha';
const VERIFIER_KEY = 'settingsPasswordRecaptchaVerifier';

export function PasswordModal({
  isOpen,
  onClose,
  phoneNumber,
  hasPassword,
  onSuccess,
}: PasswordModalProps) {
  const [step, setStep] = useState<'send' | 'otp' | 'password'>('send');
  const [targetPhone, setTargetPhone] = useState(phoneNumber || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verifiedIdToken, setVerifiedIdToken] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const resetState = () => {
    setStep('send');
    setTargetPhone(phoneNumber || '');
    setOtp('');
    setPassword('');
    setConfirmPassword('');
    setVerifiedIdToken('');
    setConfirmationResult(null);
    setResendCooldown(0);
    setLoading(false);
    setError('');
    if (cooldownRef.current) {
      clearInterval(cooldownRef.current);
      cooldownRef.current = null;
    }
    clearRecaptchaVerifier(VERIFIER_KEY);
  };

  useEffect(() => {
    if (isOpen) {
      setTargetPhone(phoneNumber || '');
    } else {
      resetState();
    }
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
      clearRecaptchaVerifier(VERIFIER_KEY);
    };
  }, [isOpen, phoneNumber]);

  if (!isOpen) return null;

  const startCooldown = () => {
    setResendCooldown(30);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async () => {
    const phoneToVerify = targetPhone.trim();
    if (phoneToVerify.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number to verify via OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const confirmation = await sendPhoneOtp(phoneToVerify, RECAPTCHA_CONTAINER_ID, VERIFIER_KEY);
      setConfirmationResult(confirmation);
      setStep('otp');
      startCooldown();
    } catch (err) {
      clearRecaptchaVerifier(VERIFIER_KEY);
      setError(extractOtpErrorMessage(err, 'Failed to send OTP. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) {
      setError('OTP session expired. Please request a new OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const credential = await confirmationResult.confirm(otp);
      const idToken = await credential.user.getIdToken();
      setVerifiedIdToken(idToken);
      setStep('password');
    } catch (err) {
      setError(extractOtpErrorMessage(err, 'Invalid OTP. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authApi.setPassword(password, verifiedIdToken || undefined);
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractOtpErrorMessage(err, 'Failed to update password. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const title = hasPassword ? 'Reset Password' : 'Add Password';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-primary-700 to-primary-600 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5" />
            <h2 id="password-modal-title" className="text-base font-bold">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close password modal"
            className="p-1 rounded-lg hover:bg-white/15 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="flex gap-2 items-start p-3 bg-danger-50 border border-danger-200 rounded-xl">
              <AlertCircle className="text-danger-600 shrink-0 mt-0.5" size={16} />
              <p className="text-xs text-danger-700 leading-5">{error}</p>
            </div>
          )}

          {step === 'send' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <Smartphone className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 leading-5">
                  <p className="font-semibold text-slate-800">Verify your identity via OTP</p>
                  <p className="mt-0.5">
                    {phoneNumber ? (
                      <>
                        We will send a 6-digit OTP to{' '}
                        <span className="font-semibold text-slate-900">{phoneNumber}</span>{' '}
                        before you {hasPassword ? 'reset' : 'add'} your password.
                      </>
                    ) : (
                      <>
                        Enter your registered 10-digit mobile number to receive a 6-digit OTP
                        before you {hasPassword ? 'reset' : 'add'} your password.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {!phoneNumber && (
                <div className="space-y-1.5">
                  <label htmlFor="settings-phone-input" className="block text-xs font-semibold text-slate-800">
                    Registered Mobile Number
                  </label>
                  <input
                    id="settings-phone-input"
                    type="tel"
                    inputMode="numeric"
                    value={targetPhone}
                    onChange={(e) => setTargetPhone(e.target.value)}
                    placeholder="Enter 10-digit mobile number"
                    className="input rounded-xl border-slate-300 w-full"
                    required
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading || targetPhone.replace(/\D/g, '').length < 10}
                className="w-full btn btn-primary btn-md rounded-xl font-semibold"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </div>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="settings-otp-input" className="block text-xs font-semibold text-slate-800">
                  Enter 6-digit OTP sent to {targetPhone}
                </label>
                <input
                  id="settings-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="input rounded-xl border-slate-300 w-full tracking-widest text-center font-semibold"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full btn btn-primary btn-md rounded-xl font-semibold"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={resendCooldown > 0 || loading}
                  className="inline-flex items-center gap-1 font-semibold text-primary-700 disabled:text-slate-400"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('send')}
                  className="text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {step === 'password' && (
            <form onSubmit={handleSavePassword} className="space-y-4">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-success-50 border border-success-200 text-xs font-semibold text-success-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Mobile number verified via OTP
              </div>

              <div className="space-y-1.5">
                <label htmlFor="settings-new-password" className="block text-xs font-semibold text-slate-800">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500" />
                  <input
                    id="settings-new-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="input pl-10 rounded-xl border-slate-300 w-full"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="settings-confirm-password" className="block text-xs font-semibold text-slate-800">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500" />
                  <input
                    id="settings-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="input pl-10 rounded-xl border-slate-300 w-full"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !password || !confirmPassword}
                className="w-full btn btn-primary btn-md rounded-xl font-semibold"
              >
                {loading ? 'Saving...' : hasPassword ? 'Reset Password' : 'Save Password'}
              </button>
            </form>
          )}

          <div id={RECAPTCHA_CONTAINER_ID} />
        </div>
      </div>
    </div>
  );
}
