import { ConfirmationResult, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth as firebaseAuth } from './firebase';

const MOCK_DEV_NUMBERS = new Set(['9800122899', '1231231231']);

export function normalizeIndianPhone(phone: string): {
  tenDigits: string;
  formattedPhone: string;
} {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  const tenDigits = digits.slice(-10);
  const formattedPhone =
    digits.startsWith('91') && digits.length > 10 ? `+${digits}` : `+91${tenDigits}`;
  return { tenDigits, formattedPhone };
}

export function clearRecaptchaVerifier(verifierKey = 'settingsRecaptchaVerifier') {
  const win = window as unknown as Record<string, RecaptchaVerifier | null | undefined>;
  if (win[verifierKey]) {
    try {
      win[verifierKey]?.clear();
    } catch {
      // ignore cleanup errors
    }
    win[verifierKey] = null;
  }
}

export async function sendPhoneOtp(
  phone: string,
  containerId: string,
  verifierKey = 'settingsRecaptchaVerifier'
): Promise<ConfirmationResult> {
  const { tenDigits, formattedPhone } = normalizeIndianPhone(phone);

  const isLocalEnv = import.meta.env.DEV || import.meta.env.VITE_ALLOW_MOCK_OTP === 'true';

  const useMockAuth =
    isLocalEnv &&
    (!import.meta.env.VITE_FIREBASE_API_KEY ||
      import.meta.env.VITE_FIREBASE_API_KEY.includes('your_firebase') ||
      !import.meta.env.VITE_FIREBASE_APP_ID ||
      !firebaseAuth);

  if (useMockAuth || (isLocalEnv && MOCK_DEV_NUMBERS.has(tenDigits))) {
    return {
      verificationId: 'mock-verification-id',
      confirm: async (code: string) => {
        if (code !== '123456') {
          throw { code: 'auth/invalid-verification-code' };
        }
        return {
          user: {
            getIdToken: async () => `mock-firebase-token:${tenDigits}`,
          },
        } as unknown as Awaited<ReturnType<ConfirmationResult['confirm']>>;
      },
    } as ConfirmationResult;
  }

  clearRecaptchaVerifier(verifierKey);
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = '';
  }
  if (!firebaseAuth) {
    throw new Error('Firebase Phone Auth is not configured for this environment.');
  }

  const verifier = new RecaptchaVerifier(firebaseAuth, containerId, {
    size: 'invisible',
    callback: () => {},
    'expired-callback': () => {
      clearRecaptchaVerifier(verifierKey);
    },
  });
  await verifier.render();
  (window as unknown as Record<string, RecaptchaVerifier>)[verifierKey] = verifier;

  return signInWithPhoneNumber(firebaseAuth, formattedPhone, verifier);
}

export function extractOtpErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as {
    code?: string;
    message?: string;
    response?: { data?: { error?: { message?: string }; detail?: string | { message?: string } } };
  };
  const firebaseCode = anyErr?.code;
  if (firebaseCode === 'auth/invalid-phone-number') {
    return 'Please enter a valid mobile number.';
  }
  if (firebaseCode === 'auth/invalid-verification-code') {
    return 'Invalid OTP. Please enter the correct code.';
  }
  if (firebaseCode === 'auth/code-expired') {
    return 'OTP has expired. Please request a new one.';
  }
  if (firebaseCode === 'auth/too-many-requests') {
    return 'Too many OTP requests. Please wait a few minutes and try again.';
  }
  if (firebaseCode === 'auth/captcha-check-failed' || firebaseCode === 'auth/unauthorized-domain') {
    return 'Verification check failed for this domain. Please contact support.';
  }
  const detail = anyErr?.response?.data?.detail;
  if (typeof detail === 'object' && detail?.message) {
    return detail.message;
  }
  if (typeof detail === 'string') {
    return detail;
  }
  return anyErr?.response?.data?.error?.message || anyErr?.message || fallback;
}
