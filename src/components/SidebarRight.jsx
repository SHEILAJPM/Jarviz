/**
 * SidebarRight.jsx — Clock · Hardware · Historial · Groq API Key
 */
import React, { useState, useEffect } from 'react';
import useClock from '../hooks/useClock';

function StatRow({ label, value, unit }) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}<span className="stat-unit">{unit}</span></span>
    </div>
  );
}

export default function SidebarRight({ apiKey, onApiKey, connected, commandHistory }) {
  const { time, date } = useClock();
  const [inputKey, setInputKey] = useState(apiKey || '');
  const [temp, setTemp] = useState(40.2);
  const [ram,  setRam]  = useState(2.8);

  useEffect(() => {
    const id = setInterval(() => {
      setTemp(parseFloat((38 + Math.random() * 5).toFixed(1)));
      setRam(parseFloat((2.1 + Math.random() * 1.7).toFixed(2)));
    }, 2500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { setInputKey(apiKey || ''); }, [apiKey]);

  return (
    <aside className="sidebar sidebar--right">

      {/* ── Clock ── */}
      <div className="clock-block">
        <div className="clock-time">{time}</div>
        <div className="clock-date">{date}</div>
      </div>
      <div className="sidebar-divider" />

      {/* ── Hardware ── */}
      <div className="hw-section">
        <p className="section-title">HARDWARE</p>
        <StatRow label="TEMP"   value={temp} unit="°C" />
        <StatRow label="RAM"    value={ram}  unit=" GB" />
        <StatRow label="ESTADO" value={connected ? '● ONLINE' : '○ OFFLINE'} unit="" />
      </div>
      <div className="sidebar-divider" />

      {/* ── Historial ── */}
      <div className="history-section">
        <p className="section-title">ÚLTIMOS COMANDOS</p>
        {commandHistory.length === 0 ? (
          <p className="history-empty">Sin historial</p>
        ) : (
          <ul className="history-list">
            {commandHistory.slice(-5).reverse().map((cmd, i) => (
              <li key={i} className="history-item">
                <span className="history-idx">{i + 1}.</span>
                <span className="history-text">{cmd.length > 32 ? cmd.slice(0, 32) + '…' : cmd}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="sidebar-divider" />

      {/* ── Groq API Key ── */}
      <div className="apikey-section">
        <p className="section-title">GROQ API KEY</p>
        <input
          type="password"
          className="apikey-input"
          placeholder="gsk_…"
          value={inputKey}
          onChange={(e) => setInputKey(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onApiKey(inputKey.trim())}
          autoComplete="off"
        />
        <button
          className={`btn-connect ${connected ? 'btn-connect--active' : ''}`}
          onClick={() => onApiKey(inputKey.trim())}
        >
          {connected ? '● CONECTADO' : 'CONECTAR'}
        </button>
        {connected && <p className="apikey-status">llama-3.3-70b-versatile</p>}
      </div>

    </aside>
  );
}
