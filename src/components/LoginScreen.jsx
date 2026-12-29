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

  const handleChange = (e) => {
    const cleaned = extractIndiaDigits(e.target.value);
    setDigits(cleaned);
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidIndiaPhone(digits)) {
      setError('Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8, or 9).');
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
            Simple child location &amp; safety demo. No password or OTP needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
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
              onChange={handleChange}
              className="text-input phone-field"
              autoFocus
            />
          </div>
          <p className="field-helper">
            {digits.length}/10 digits &middot; India (+91) only
          </p>
          {error && <p className="field-error">{error}</p>}

          <button type="submit" className="btn btn-primary btn-lg">
            Continue
          </button>
        </form>

        <p className="login-footnote">
          Version 1 one-phone demo &middot; All data stays in this browser.
        </p>
      </div>
    </div>
  );
}
