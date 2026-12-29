import React, { useState } from 'react';

const QUICK_MESSAGES = [
  "I'm safe here",
  'On my way home',
  'Reached school',
  'Call me please',
];

export default function MessageComposerModal({ onSend, onClose }) {
  const [text, setText] = useState('');

  const submit = (message) => {
    const clean = message.trim();
    if (!clean) return;
    onSend(clean);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Send message to parent</h2>
          <button
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <div className="quick-chips">
          {QUICK_MESSAGES.map((preset) => (
            <button
              key={preset}
              type="button"
              className="chip"
              onClick={() => submit(preset)}
            >
              {preset}
            </button>
          ))}
        </div>

        <form
          className="modal-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit(text);
          }}
        >
          <textarea
            rows={3}
            placeholder="Write a short message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="text-input text-area"
            autoFocus
          />
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!text.trim()}
            >
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
