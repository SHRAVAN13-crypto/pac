import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

/**
 * Returns true when all required Firebase config env vars are set
 * (via .env locally or GitHub Repository Secrets during CI builds).
 */
export function isRealSmsConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedAuth = null;
let recaptchaVerifier = null;

function getFirebaseAuth() {
  if (!isRealSmsConfigured()) {
    throw new Error('Firebase Phone Auth is not configured.');
  }
  if (!cachedAuth) {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    cachedAuth = getAuth(app);
    cachedAuth.languageCode = 'en';
  }
  return cachedAuth;
}

export function clearRecaptcha() {
  if (recaptchaVerifier) {
    try {
      recaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors if the container was already unmounted.
    }
    recaptchaVerifier = null;
  }
}

/**
 * Sends a REAL SMS OTP to an E.164 Indian mobile number (e.g. "+919876543210")
 * using Firebase Phone Authentication.
 * Returns the Firebase ConfirmationResult object used to verify the 6-digit code.
 */
export async function sendRealSmsOtp(e164Phone, containerId = 'pac-recaptcha-container') {
  const auth = getFirebaseAuth();
  clearRecaptcha();

  recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });

  try {
    const confirmation = await signInWithPhoneNumber(
      auth,
      e164Phone,
      recaptchaVerifier
    );
    return confirmation;
  } catch (err) {
    clearRecaptcha();
    throw err;
  }
}

export function formatFirebaseAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Invalid Indian mobile number. Enter 10 digits starting with 6–9.';
    case 'auth/too-many-requests':
      return 'Too many OTP requests. Please wait a few minutes and try again.';
    case 'auth/quota-exceeded':
      return 'SMS quota exceeded for today. Please try again later.';
    case 'auth/invalid-verification-code':
      return 'Incorrect OTP. Please check your SMS and try again.';
    case 'auth/code-expired':
      return 'OTP expired. Tap Resend OTP to get a new SMS.';
    case 'auth/captcha-check-failed':
      return 'Verification check failed. Please retry sending OTP.';
    case 'auth/operation-not-allowed':
      return 'Enable Phone sign-in in Firebase Console -> Authentication -> Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'Add this domain to Firebase Console -> Authentication -> Settings -> Authorized domains.';
    default:
      return err?.message || 'Could not send/verify SMS OTP. Please try again.';
  }
}
