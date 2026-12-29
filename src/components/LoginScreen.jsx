import React, { useState } from 'react';
import { IconShield } from './Icons.jsx';

export default function LoginScreen({ onLogin }) {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = phone.trim();
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 4) {
      setError('Please enter a valid phone number to continue.');
      return;
    }
    setError('');
    onLogin(trimmed);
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
            Phone number
          </label>
          <input
            id="pac-login-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="e.g. +91 98765 43210"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError('');
            }}
            className="text-input"
            autoFocus
          />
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
