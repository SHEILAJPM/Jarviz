/**
 * TitleBar.jsx — barra de título custom con modo compacto.
 * Ctrl+Shift+Space también oculta/muestra la ventana desde cualquier app.
 */
import React, { useState } from 'react';

const isElectron = Boolean(window.electron?.isElectron);

export default function TitleBar({ onCompactChange }) {
  const [pinned,   setPinned]   = useState(true);
  const [compact,  setCompact]  = useState(false);

  if (!isElectron) return null;

  const handlePin = () => {
    const next = !pinned;
    setPinned(next);
    window.electron.toggleTop(next);
  };

  const handleCompact = () => {
    const next = !compact;
    setCompact(next);
    window.electron.compact(next);
    onCompactChange?.(next);
  };

  return (
    <div className="titlebar">
      <div className="titlebar-drag">
        <span className="titlebar-icon">◈</span>
        <span className="titlebar-name">JARVIZ</span>
        {!compact && (
          <span className="titlebar-sub">Just A Really Versatile Intelligent Zone</span>
        )}
        {compact && (
          <span className="titlebar-sub" style={{ color: 'var(--orange)', opacity: 0.8 }}>
            MODO COMPACTO · Ctrl+Shift+Space para ocultar
          </span>
        )}
      </div>

      <div className="titlebar-controls">
        <button
          className={`tb-btn ${compact ? 'tb-btn--active' : ''}`}
          onClick={handleCompact}
          title={compact ? 'Modo normal' : 'Modo compacto'}
          style={{ fontSize: '11px' }}
        >
          {compact ? '⊞' : '⊟'}
        </button>
        <button
          className={`tb-btn tb-btn--pin ${pinned ? 'tb-btn--active' : ''}`}
          onClick={handlePin}
          title={pinned ? 'Desfijar ventana' : 'Fijar encima'}
        >
          {pinned ? '📌' : '📍'}
        </button>
        <button
          className="tb-btn tb-btn--min"
          onClick={() => window.electron.minimize()}
          title="Minimizar (Ctrl+Shift+Space para ocultar)"
        >
          ─
        </button>
        <button
          className="tb-btn tb-btn--close"
          onClick={() => window.electron.close()}
          title="Cerrar"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
