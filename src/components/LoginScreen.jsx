import React, { useEffect, useState } from 'react';
import {
  extractIndiaDigits,
  formatIndiaPhone,
  isValidIndiaPhone,
} from '../utils/geo.js';
import { IconShield } from './Icons.jsx';

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function LoginScreen({ onLogin }) {
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [digits, setDigits] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [error, setError] = useState('');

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

  const handleSendOtp = (e) => {
    e.preventDefault();
    if (digits.length < 10) {
      setError(`Only ${digits.length} digits entered. Enter a full 10-digit Indian mobile number.`);
      return;
    }
    if (!phoneIsValid) {
      setError('Indian mobile numbers must start with 6, 7, 8, or 9.');
      return;
    }
    setError('');
    setGeneratedOtp(generateOtp());
    setOtpInput('');
    setResendIn(30);
    setStep('otp');
  };

  const handleResendOtp = () => {
    if (resendIn > 0) return;
    setGeneratedOtp(generateOtp());
    setOtpInput('');
    setResendIn(30);
    setError('');
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (otpInput.length !== 6) {
      setError('Please enter the full 6-digit OTP.');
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
              ? 'Enter your 10-digit Indian mobile number to get an OTP.'
              : `Enter the 6-digit OTP sent for ${formatIndiaPhone(digits)}.`}
          </p>
        </div>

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
              disabled={!phoneIsValid}
            >
              Send OTP
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="login-form" noValidate>
            <div className="otp-demo-box" role="status">
              <span className="otp-demo-label">Demo OTP (no SMS sent)</span>
              <strong className="otp-demo-code">{generatedOtp}</strong>
            </div>

            <label htmlFor="pac-login-otp" className="field-label">
              Enter 6-digit OTP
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
              autoFocus
            />
            {error && <p className="field-error">{error}</p>}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={otpInput.length !== 6}
            >
              Verify &amp; Continue
            </button>

            <div className="otp-actions-row">
              <button
                type="button"
                className="link-btn"
                onClick={() => {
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
                disabled={resendIn > 0}
              >
                {resendIn > 0 ? `Resend OTP in ${resendIn}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <p className="login-footnote">
          Version 1.0.3 one-phone demo &middot; All data stays in this browser.
        </p>
      </div>
    </div>
  );
}
