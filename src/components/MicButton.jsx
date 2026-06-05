/**
 * MicButton.jsx
 * Circular microphone toggle with ripple animation while listening.
 *
 * Props:
 *   isListening {boolean}
 *   supported   {boolean}
 *   onToggle    {() => void}
 */
import React from 'react';

export default function MicButton({ isListening, supported, onToggle }) {
  if (!supported) {
    return (
      <div className="mic-wrap">
        <button
          className="mic-btn mic-btn--unsupported"
          disabled
          title="Web Speech API no soportada en este navegador"
        >
          <MicIcon />
        </button>
        <span className="mic-label mic-label--warn">NO SOPORTADO</span>
      </div>
    );
  }

  return (
    <div className="mic-wrap">
      <button
        className={`mic-btn ${isListening ? 'mic-btn--active' : ''}`}
        onClick={onToggle}
        title={isListening ? 'Detener escucha' : 'Activar micrófono'}
        aria-label={isListening ? 'Detener escucha' : 'Activar micrófono'}
      >
        {isListening && <span className="mic-ripple" />}
        {isListening && <span className="mic-ripple mic-ripple--delay" />}
        <MicIcon active={isListening} />
      </button>
      <span className={`mic-label ${isListening ? 'mic-label--active' : ''}`}>
        {isListening ? 'ESCUCHANDO...' : 'MIC'}
      </span>
    </div>
  );
}

function MicIcon({ active }) {
  const color = active ? 'var(--green)' : 'var(--cyan)';
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}
