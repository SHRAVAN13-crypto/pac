import React, { useEffect, useRef, useState } from 'react';
import {
  clearRecaptcha,
  formatFirebaseAuthError,
  isRealSmsConfigured,
  sendRealSmsOtp,
} from '../utils/firebaseAuth.js';
import {
  extractIndiaDigits,
  formatIndiaPhone,
  isValidIndiaPhone,
} from '../utils/geo.js';
import { IconShield } from './Icons.jsx';

function generateDemoOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function LoginScreen({ onLogin }) {
  const realSmsEnabled = isRealSmsConfigured();

  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [digits, setDigits] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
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

  const dispatchOtp = async () => {
    const e164 = `+91${digits}`;
    if (realSmsEnabled) {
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
      return;
    }

    // Fallback when Firebase secrets have not been configured yet.
    setError('');
    setGeneratedOtp(generateDemoOtp());
    setOtpInput('');
    setResendIn(30);
    setStep('otp');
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
    await dispatchOtp();
  };

  const handleResendOtp = async () => {
    if (resendIn > 0 || isBusy) return;
    await dispatchOtp();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otpInput.length !== 6) {
      setError('Please enter the full 6-digit OTP.');
      return;
    }

    if (realSmsEnabled) {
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
      return;
    }

    if (otpInput !== generatedOtp) {
      setError('Incorrect OTP. Please enter the 6-digit demo OTP shown above.');
      return;
    }
    setError('');
    onLogin(formatIndiaPhone(digits));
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
              ? realSmsEnabled
                ? 'Enter your 10-digit Indian mobile number to receive a real SMS OTP.'
                : 'Enter your 10-digit Indian mobile number to verify with OTP.'
              : `Enter the 6-digit ${realSmsEnabled ? 'SMS ' : ''}OTP sent to ${formatIndiaPhone(digits)}.`}
          </p>
        </div>

        {/* Invisible Firebase reCAPTCHA mount point */}
        <div id="pac-recaptcha-container" />

        {!realSmsEnabled && step === 'phone' && (
          <div className="sms-mode-note" role="note">
            Real SMS requires Firebase Phone Auth keys (<code>VITE_FIREBASE_*</code>).
            Showing demo OTP until configured.
          </div>
        )}

        {step === 'phone' ? (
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
            {error && <p className="field-error">{error}</p>}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={!phoneIsValid || isBusy}
            >
              {isBusy ? 'Sending SMS...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="login-form" noValidate>
            {!realSmsEnabled && (
              <div className="otp-demo-box" role="status">
                <span className="otp-demo-label">Demo OTP (Firebase not configured)</span>
                <strong className="otp-demo-code">{generatedOtp}</strong>
              </div>
            )}

            <label htmlFor="pac-login-otp" className="field-label">
              Enter 6-digit {realSmsEnabled ? 'SMS ' : ''}OTP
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

        <p className="login-footnote">
          Version 1.0.4 one-phone demo &middot;{' '}
          {realSmsEnabled ? 'Real SMS OTP via Firebase.' : 'All data stays in this browser.'}
        </p>
      </div>
    </div>
  );
}
