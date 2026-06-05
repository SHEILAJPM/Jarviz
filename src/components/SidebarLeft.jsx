/**
 * SidebarLeft.jsx
 * System panel: logo, animated metric bars, rotating log terminal,
 * message counter, and clear-chat button.
 *
 * Props:
 *   messageCount {number}
 *   onClear      {() => void}
 *   onExport     {() => void}
 *   isLoading    {boolean}
 */
import React, { useState, useEffect, useCallback } from 'react';
import { getLog } from '../utils/systemLogs';

const METRICS = [
  { label: 'Neural Net', baseValue: 78, variance: 12 },
  { label: 'Memoria',    baseValue: 63, variance: 18 },
  { label: 'CPU',        baseValue: 42, variance: 22 },
  { label: 'Latencia',   baseValue: 88, variance: 8  },
];

function MetricBar({ label, value, isLoading }) {
  const color =
    value > 80
      ? 'var(--cyan)'
      : value > 50
      ? 'var(--blue)'
      : 'var(--green)';
  return (
    <div className="metric-item">
      <div className="metric-header">
        <span className="metric-label">{label}</span>
        <span className="metric-value" style={{ color }}>{value}%</span>
      </div>
      <div className="metric-track">
        <div
          className={`metric-fill ${isLoading ? 'metric-fill--active' : ''}`}
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function SidebarLeft({ messageCount, onClear, onExport, isLoading }) {
  const [metrics, setMetrics] = useState(
    METRICS.map((m) => ({ ...m, value: m.baseValue }))
  );
  const [logIndex, setLogIndex] = useState(0);
  const [logVisible, setLogVisible] = useState(true);

  // Fluctuate metric bars every 2s
  useEffect(() => {
    const id = setInterval(() => {
      setMetrics((prev) =>
        prev.map((m) => ({
          ...m,
          value: Math.min(
            99,
            Math.max(
              10,
              m.baseValue + Math.round((Math.random() - 0.5) * m.variance * 2)
            )
          ),
        }))
      );
    }, 2000);
    return () => clearInterval(id);
  }, []);

  // Rotate log every 3s with fade
  const rotateLog = useCallback(() => {
    setLogVisible(false);
    setTimeout(() => {
      setLogIndex((i) => i + 1);
      setLogVisible(true);
    }, 400);
  }, []);

  useEffect(() => {
    const id = setInterval(rotateLog, 3000);
    return () => clearInterval(id);
  }, [rotateLog]);

  return (
    <aside className="sidebar sidebar--left">
      {/* Logo */}
      <div className="logo-block">
        <h1 className="logo-text">JARVIZ</h1>
        <p className="logo-sub">Just A Really Versatile<br />Intelligent Zone</p>
      </div>

      <div className="sidebar-divider" />

      {/* Metric bars */}
      <div className="metrics-section">
        <p className="section-title">SISTEMA</p>
        {metrics.map((m) => (
          <MetricBar
            key={m.label}
            label={m.label}
            value={m.value}
            isLoading={isLoading}
          />
        ))}
      </div>

      <div className="sidebar-divider" />

      {/* Terminal log */}
      <div className="terminal-section">
        <p className="section-title">LOG SISTEMA</p>
        <div className="terminal-box">
          <span className="terminal-prompt">{'>'}</span>
          <span
            className="terminal-log"
            style={{ opacity: logVisible ? 1 : 0, transition: 'opacity 0.4s' }}
          >
            {getLog(logIndex)}
          </span>
          <span className="terminal-cursor" />
        </div>
      </div>

      <div className="sidebar-divider" />

      {/* Stats + acciones */}
      <div className="stats-section">
        <div className="stat-row">
          <span className="stat-label">MENSAJES</span>
          <span className="stat-value">{messageCount}</span>
        </div>
        <button className="btn-export" onClick={onExport} title="Guardar conversación como .txt">
          💾 EXPORTAR CHAT
        </button>
        <button className="btn-clear" onClick={onClear}>
          LIMPIAR CHAT
        </button>
      </div>
    </aside>
  );
}
