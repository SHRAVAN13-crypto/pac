import React, { useState } from 'react';
import {
  extractIndiaDigits,
  formatIndiaPhone,
  isValidIndiaPhone,
} from '../utils/geo.js';
import { IconShield } from './Icons.jsx';

export default function LoginScreen({ onLogin }) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  const phoneIsValid = isValidIndiaPhone(digits);
  const startsWithInvalid = digits.length > 0 && !/^[6-9]/.test(digits);

  const handlePhoneChange = (e) => {
    const cleaned = extractIndiaDigits(e.target.value);
    setDigits(cleaned);
    if (error) setError('');
  };

  const handleSubmit = (e) => {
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
            Simple child location &amp; safety demo. No OTP or password needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="login-form" noValidate>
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
            Continue
          </button>
        </form>

        <p className="login-footnote">
          Version 1.0.6 one-phone demo &middot; All data stays on this device.
        </p>
      </div>
    </div>
  );
}
