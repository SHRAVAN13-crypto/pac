import { initializeApp, getApps, deleteApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';

const CONFIG_STORAGE_KEY = 'pac_firebase_config';

function readEnvConfig() {
  return {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
    appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
  };
}

function readStoredConfig() {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      apiKey: String(parsed.apiKey || '').trim(),
      authDomain: String(parsed.authDomain || '').trim(),
      projectId: String(parsed.projectId || '').trim(),
      appId: String(parsed.appId || '').trim(),
    };
  } catch {
    return null;
  }
}

export function isValidFirebaseConfig(cfg) {
  return Boolean(
    cfg &&
      cfg.apiKey &&
      cfg.authDomain &&
      cfg.projectId &&
      cfg.appId
  );
}

export function getFirebaseConfigSource() {
  const envCfg = readEnvConfig();
  if (isValidFirebaseConfig(envCfg)) return 'env';
  const storedCfg = readStoredConfig();
  if (isValidFirebaseConfig(storedCfg)) return 'local';
  return 'none';
}

export function getFirebaseConfig() {
  const envCfg = readEnvConfig();
  if (isValidFirebaseConfig(envCfg)) return envCfg;
  const storedCfg = readStoredConfig();
  if (isValidFirebaseConfig(storedCfg)) return storedCfg;
  return envCfg;
}

/**
 * Returns true when all required Firebase config values are set
 * (either via build-time VITE_FIREBASE_* env/GitHub Secrets or saved in-app).
 */
export function isRealSmsConfigured() {
  return isValidFirebaseConfig(getFirebaseConfig());
}

let cachedApp = null;
let cachedAuth = null;
let cachedKey = '';
let recaptchaVerifier = null;

function resetCachedFirebase() {
  clearRecaptcha();
  cachedAuth = null;
  cachedKey = '';
  if (cachedApp) {
    deleteApp(cachedApp).catch(() => {});
    cachedApp = null;
  }
}

export function saveFirebaseConfig(cfg) {
  const normalized = {
    apiKey: String(cfg?.apiKey || '').trim(),
    authDomain: String(cfg?.authDomain || '').trim(),
    projectId: String(cfg?.projectId || '').trim(),
    appId: String(cfg?.appId || '').trim(),
  };
  if (!isValidFirebaseConfig(normalized)) {
    throw new Error('Please fill in all 4 Firebase fields (API Key, Auth Domain, Project ID, App ID).');
  }
  window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  resetCachedFirebase();
  return normalized;
}

export function clearFirebaseConfig() {
  window.localStorage.removeItem(CONFIG_STORAGE_KEY);
  resetCachedFirebase();
}

function getFirebaseAuth() {
  const cfg = getFirebaseConfig();
  if (!isValidFirebaseConfig(cfg)) {
    throw new Error('Real SMS is not configured yet. Add your Firebase Phone Auth keys.');
  }
  const key = `${cfg.apiKey}|${cfg.authDomain}|${cfg.projectId}|${cfg.appId}`;
  if (!cachedAuth || cachedKey !== key) {
    resetCachedFirebase();
    const existing = getApps().find((a) => a.name === 'pac-sms-app');
    cachedApp = existing || initializeApp(cfg, 'pac-sms-app');
    cachedAuth = getAuth(cachedApp);
    cachedAuth.languageCode = 'en';
    cachedKey = key;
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
 * Uses a visible reCAPTCHA widget so it works reliably on both Android WebView and browsers.
 */
export async function sendRealSmsOtp(
  e164Phone,
  containerId = 'pac-recaptcha-container'
) {
  const auth = getFirebaseAuth();
  clearRecaptcha();

  const container = document.getElementById(containerId);
  if (container) container.innerHTML = '';

  recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
    size: 'normal',
  });

  try {
    await recaptchaVerifier.render();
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
      return 'Firebase SMS quota exceeded for today. Please try again later.';
    case 'auth/invalid-verification-code':
      return 'Incorrect OTP. Please check your SMS and try again.';
    case 'auth/code-expired':
      return 'OTP expired. Tap Resend OTP to get a new SMS.';
    case 'auth/captcha-check-failed':
      return 'Verification check failed. Please retry sending OTP.';
    case 'auth/operation-not-allowed':
      return 'Enable Phone sign-in in Firebase Console -> Authentication -> Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'Add this domain (and "localhost" for Android APK) in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API Key. Double-check your VITE_FIREBASE_API_KEY value.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/billing-not-enabled':
      return 'Firebase Phone Auth requires billing (Blaze plan) for real SMS outside test numbers. Add test numbers in Firebase Console or enable Blaze plan.';
    default:
      return err?.message || 'Could not send/verify SMS OTP. Please try again.';
  }
}
