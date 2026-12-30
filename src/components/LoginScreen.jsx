import React, { useEffect, useRef, useState } from 'react';
import {
  clearFirebaseConfig,
  clearRecaptcha,
  formatFirebaseAuthError,
  getFirebaseConfig,
  getFirebaseConfigSource,
  isRealSmsConfigured,
  saveFirebaseConfig,
  sendRealSmsOtp,
} from '../utils/firebaseAuth.js';
import {
  extractIndiaDigits,
  formatIndiaPhone,
  isValidIndiaPhone,
} from '../utils/geo.js';
import { IconShield } from './Icons.jsx';

export default function LoginScreen({ onLogin }) {
  const [configSource, setConfigSource] = useState(() => getFirebaseConfigSource());
  const [realSmsEnabled, setRealSmsEnabled] = useState(() => isRealSmsConfigured());
  const [showSetup, setShowSetup] = useState(false);

  const [fbConfig, setFbConfig] = useState(() => getFirebaseConfig());
  const [setupError, setSetupError] = useState('');

  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [digits, setDigits] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const confirmationRef = useRef(null);

  useEffect(() => {
    return () => clearRecaptcha();
  }, []);

  useEffect(() => {
    if (step !== 'otp' || resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [step, resendIn]);

  const phoneIsValid = isValidIndiaPhone(digits);
  const startsWithInvalid = digits.length > 0 && !/^[6-9]/.test(digits);

  const handlePhoneChange = (e) => {
    const cleaned = extractIndiaDigits(e.target.value);
    setDigits(cleaned);
    if (error) setError('');
  };

  const handleSaveConfig = (e) => {
    e.preventDefault();
    try {
      const saved = saveFirebaseConfig(fbConfig);
      setFbConfig(saved);
      setConfigSource(getFirebaseConfigSource());
      setRealSmsEnabled(isRealSmsConfigured());
      setSetupError('');
      setShowSetup(false);
      setError('');
    } catch (err) {
      setSetupError(err.message);
    }
  };

  const handleResetConfig = () => {
    clearFirebaseConfig();
    setFbConfig(getFirebaseConfig());
    setConfigSource(getFirebaseConfigSource());
    setRealSmsEnabled(isRealSmsConfigured());
    setStep('phone');
    setOtpInput('');
    setError('');
  };

  const dispatchRealSms = async () => {
    if (!isRealSmsConfigured()) {
      setError(
        'Real SMS is not configured yet. Tap "Set up Firebase SMS" below to connect your Firebase Phone Auth project.'
      );
      return;
    }

    const e164 = `+91${digits}`;
    setIsBusy(true);
    setError('');
    try {
      const confirmation = await sendRealSmsOtp(e164, 'pac-recaptcha-container');
      confirmationRef.current = confirmation;
      setOtpInput('');
      setResendIn(30);
      setStep('otp');
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (digits.length < 10) {
      setError(
        `Only ${digits.length} digits entered. Enter a full 10-digit Indian mobile number.`
      );
      return;
    }
    if (!phoneIsValid) {
      setError('Indian mobile numbers must start with 6, 7, 8, or 9.');
      return;
    }
    await dispatchRealSms();
  };

  const handleResendOtp = async () => {
    if (resendIn > 0 || isBusy) return;
    await dispatchRealSms();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otpInput.length !== 6) {
      setError('Please enter the full 6-digit SMS OTP.');
      return;
    }
    if (!confirmationRef.current) {
      setError('OTP session expired. Please resend a new SMS OTP.');
      return;
    }
    setIsBusy(true);
    setError('');
    try {
      await confirmationRef.current.confirm(otpInput);
      clearRecaptcha();
      onLogin(formatIndiaPhone(digits));
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-badge">
            <IconShield width={24} height={24} />
          </div>
          <h1>Pac</h1>
          <p className="login-subtitle">
            {step === 'phone'
              ? 'Enter your 10-digit Indian mobile number to receive a real SMS OTP.'
              : `Enter the 6-digit SMS OTP sent to ${formatIndiaPhone(digits)}.`}
          </p>
        </div>

        {!realSmsEnabled && !showSetup && (
          <div className="sms-setup-alert" role="alert">
            <strong>Real SMS not connected yet</strong>
            <p>
              Demo OTP has been removed. Connect your Firebase Phone Auth project
              to send real SMS to Indian (<code>+91</code>) numbers.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowSetup(true)}
            >
              Set up Firebase SMS
            </button>
          </div>
        )}

        {showSetup ? (
          <form onSubmit={handleSaveConfig} className="login-form">
            <p className="setup-guide">
              From Firebase Console &rarr; Project Settings &rarr; Web App (also
              enable <strong>Phone</strong> under Authentication &rarr; Sign-in
              method):
            </p>

            <label htmlFor="fb-api-key" className="field-label">
              API Key (<code>VITE_FIREBASE_API_KEY</code>)
            </label>
            <input
              id="fb-api-key"
              type="text"
              placeholder="AIzaSy..."
              value={fbConfig.apiKey}
              onChange={(e) =>
                setFbConfig((prev) => ({ ...prev, apiKey: e.target.value }))
              }
              className="text-input setup-input"
              required
            />

            <label htmlFor="fb-auth-domain" className="field-label">
              Auth Domain (<code>VITE_FIREBASE_AUTH_DOMAIN</code>)
            </label>
            <input
              id="fb-auth-domain"
              type="text"
              placeholder="your-project.firebaseapp.com"
              value={fbConfig.authDomain}
              onChange={(e) =>
                setFbConfig((prev) => ({ ...prev, authDomain: e.target.value }))
              }
              className="text-input setup-input"
              required
            />

            <label htmlFor="fb-project-id" className="field-label">
              Project ID (<code>VITE_FIREBASE_PROJECT_ID</code>)
            </label>
            <input
              id="fb-project-id"
              type="text"
              placeholder="your-project-id"
              value={fbConfig.projectId}
              onChange={(e) =>
                setFbConfig((prev) => ({ ...prev, projectId: e.target.value }))
              }
              className="text-input setup-input"
              required
            />

            <label htmlFor="fb-app-id" className="field-label">
              App ID (<code>VITE_FIREBASE_APP_ID</code>)
            </label>
            <input
              id="fb-app-id"
              type="text"
              placeholder="1:123456:web:abcdef"
              value={fbConfig.appId}
              onChange={(e) =>
                setFbConfig((prev) => ({ ...prev, appId: e.target.value }))
              }
              className="text-input setup-input"
              required
            />

            {setupError && <p className="field-error">{setupError}</p>}

            <div className="setup-btn-row">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSetupError('');
                  setShowSetup(false);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save &amp; Enable SMS
              </button>
            </div>
          </form>
        ) : step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="login-form" noValidate>
            <label htmlFor="pac-login-phone" className="field-label">
              Indian mobile number (10 digits)
            </label>
            <div className="phone-input-group">
              <span className="phone-prefix" aria-hidden="true">
                +91
              </span>
              <input
                id="pac-login-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="9876543210"
                value={digits}
                onChange={handlePhoneChange}
                className="text-input phone-field"
                disabled={isBusy}
                autoFocus
              />
            </div>
            <p className={`field-helper ${startsWithInvalid ? 'is-warn' : ''}`}>
              {startsWithInvalid
                ? 'Indian numbers must start with 6, 7, 8, or 9.'
                : `${digits.length}/10 digits · India (+91) only`}
            </p>

            {/* Visible Firebase reCAPTCHA widget mount point */}
            <div id="pac-recaptcha-container" className="recaptcha-slot" />

            {error && <p className="field-error">{error}</p>}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={!phoneIsValid || !realSmsEnabled || isBusy}
            >
              {isBusy ? 'Sending Real SMS...' : 'Send Real SMS OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="login-form" noValidate>
            <label htmlFor="pac-login-otp" className="field-label">
              Enter 6-digit SMS OTP
            </label>
            <input
              id="pac-login-otp"
              type="tel"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                if (error) setError('');
              }}
              className="text-input otp-input"
              disabled={isBusy}
              autoFocus
            />

            {/* Keep reCAPTCHA container mounted for Resend OTP */}
            <div id="pac-recaptcha-container" className="recaptcha-slot" />

            {error && <p className="field-error">{error}</p>}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={otpInput.length !== 6 || isBusy}
            >
              {isBusy ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <div className="otp-actions-row">
              <button
                type="button"
                className="link-btn"
                disabled={isBusy}
                onClick={() => {
                  clearRecaptcha();
                  confirmationRef.current = null;
                  setStep('phone');
                  setOtpInput('');
                  setError('');
                }}
              >
                Change number
              </button>
              <button
                type="button"
                className="link-btn"
                onClick={handleResendOtp}
                disabled={resendIn > 0 || isBusy}
              >
                {resendIn > 0 ? `Resend OTP in ${resendIn}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <div className="login-footer-meta">
          <p className="login-footnote">
            Version 1.0.5 &middot;{' '}
            {realSmsEnabled
              ? `Real SMS OTP enabled (${configSource === 'env' ? 'build config' : 'device config'}).`
              : 'Real SMS only — Firebase setup required.'}
          </p>
          {realSmsEnabled && configSource === 'local' && !showSetup && (
            <div className="footer-config-links">
              <button
                type="button"
                className="link-btn"
                onClick={() => setShowSetup(true)}
              >
                Edit SMS keys
              </button>
              <button
                type="button"
                className="link-btn"
                onClick={handleResetConfig}
              >
                Clear keys
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
