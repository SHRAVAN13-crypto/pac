import React, { useState } from 'react';

export default function PhoneNumbersModal({
  parentPhone,
  childPhone,
  onSave,
  onClose,
  hint,
}) {
  const [parent, setParent] = useState(parentPhone || '');
  const [child, setChild] = useState(childPhone || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ parentPhone: parent.trim(), childPhone: child.trim() });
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
            Parent number (for Call Parent)
          </label>
          <input
            id="pac-parent-phone"
            type="tel"
            inputMode="tel"
            placeholder="e.g. +91 98765 00001"
            value={parent}
            onChange={(e) => setParent(e.target.value)}
            className="text-input"
          />

          <label className="field-label" htmlFor="pac-child-phone">
            Child number (for Call Child)
          </label>
          <input
            id="pac-child-phone"
            type="tel"
            inputMode="tel"
            placeholder="e.g. +91 98765 00002"
            value={child}
            onChange={(e) => setChild(e.target.value)}
            className="text-input"
          />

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
