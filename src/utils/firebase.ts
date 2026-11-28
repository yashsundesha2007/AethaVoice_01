import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type Auth,
  type ConfirmationResult,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured: boolean = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let activeVerifier: RecaptchaVerifier | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
    cachedAuth.languageCode = 'en';
  }
  return cachedAuth;
}

function formatFirebasePhoneError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code === 'auth/billing-not-enabled') {
    return 'Firebase Spark (free) plan blocks live SMS for India (+91). Upgrade to Blaze plan in Firebase Console OR add your number under Phone → "Phone numbers for testing" for free testing.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not authorized. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Phone sign-in is disabled or region-blocked in Firebase Console → Authentication → Sign-in method → Phone.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many SMS attempts for this number. Wait a few minutes or use a Firebase Test Phone Number.';
  }
  if (code === 'auth/invalid-phone-number') {
    return 'Invalid 10-digit Indian mobile number.';
  }
  return msg || 'SMS OTP bhejne mein samasya aayi.';
}

export async function sendPhoneOtpSms(
  mobile10Digits: string,
  recaptchaContainerId: string,
): Promise<ConfirmationResult> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      'Firebase Phone Auth is not configured. Add your VITE_FIREBASE_* keys to .env and restart the dev server.',
    );
  }

  if (activeVerifier) {
    try {
      activeVerifier.clear();
    } catch {
      // ignore cleanup error
    }
    activeVerifier = null;
  }

  const host = document.getElementById(recaptchaContainerId);
  if (!host) {
    throw new Error('reCAPTCHA container element not found on page.');
  }
  host.innerHTML = '';
  const slotId = `recaptcha-slot-${Date.now()}`;
  const slot = document.createElement('div');
  slot.id = slotId;
  host.appendChild(slot);

  const verifier = new RecaptchaVerifier(auth, slotId, {
    size: 'invisible',
  });
  activeVerifier = verifier;

  const e164Phone = `+91${mobile10Digits.replace(/\D/g, '').slice(-10)}`;
  try {
    return await signInWithPhoneNumber(auth, e164Phone, verifier);
  } catch (err) {
    try {
      verifier.clear();
    } catch {
      // ignore
    }
    activeVerifier = null;
    throw new Error(formatFirebasePhoneError(err));
  }
}
