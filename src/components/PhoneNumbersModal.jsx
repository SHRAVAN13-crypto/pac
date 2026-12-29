import React, { useState } from 'react';
import {
  extractIndiaDigits,
  formatIndiaPhone,
  isValidIndiaPhone,
} from '../utils/geo.js';

export default function PhoneNumbersModal({
  parentPhone,
  childPhone,
  onSave,
  onClose,
  hint,
}) {
  const [parentDigits, setParentDigits] = useState(() =>
    extractIndiaDigits(parentPhone)
  );
  const [childDigits, setChildDigits] = useState(() =>
    extractIndiaDigits(childPhone)
  );
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (parentDigits && !isValidIndiaPhone(parentDigits)) {
      setError('Parent number must be a valid 10-digit Indian mobile number (starts with 6-9).');
      return;
    }
    if (childDigits && !isValidIndiaPhone(childDigits)) {
      setError('Child number must be a valid 10-digit Indian mobile number (starts with 6-9).');
      return;
    }
    setError('');
    onSave({
      parentPhone: parentDigits ? formatIndiaPhone(parentDigits) : '',
      childPhone: childDigits ? formatIndiaPhone(childDigits) : '',
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Saved phone numbers</h2>
          <button
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {hint && <p className="modal-hint">{hint}</p>}

        <form onSubmit={handleSubmit} className="modal-form">
          <label className="field-label" htmlFor="pac-parent-phone">
            Parent number (+91, 10 digits)
          </label>
          <div className="phone-input-group">
            <span className="phone-prefix" aria-hidden="true">
              +91
            </span>
            <input
              id="pac-parent-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="9876500001"
              value={parentDigits}
              onChange={(e) => {
                setParentDigits(extractIndiaDigits(e.target.value));
                if (error) setError('');
              }}
              className="text-input phone-field"
            />
          </div>

          <label className="field-label" htmlFor="pac-child-phone">
            Child number (+91, 10 digits)
          </label>
          <div className="phone-input-group">
            <span className="phone-prefix" aria-hidden="true">
              +91
            </span>
            <input
              id="pac-child-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="9876500002"
              value={childDigits}
              onChange={(e) => {
                setChildDigits(extractIndiaDigits(e.target.value));
                if (error) setError('');
              }}
              className="text-input phone-field"
            />
          </div>

          <p className="field-helper">India (+91) 10-digit mobile numbers only.</p>
          {error && <p className="field-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Numbers
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
