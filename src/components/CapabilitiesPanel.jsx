/**
 * CapabilitiesPanel.jsx
 * Showcase of JARVIZ core capabilities and system performance metrics.
 */
import React from 'react';

const CAPS = [
  {
    id: 'voice',
    icon: '◎',
    title: 'Voice Assistant',
    sub: 'Reconocimiento de voz',
    desc: 'Interacción por voz usando browser speech recognition con respuestas IA en tiempo real.',
    features: ['Browser speech recognition', 'Command-based interaction', 'Language support'],
    metrics: [{ k: 'Response Time', v: '200–600ms' }, { k: 'Accuracy', v: '85–95%' }],
  },
  {
    id: 'security',
    icon: '▣',
    title: 'Security System',
    sub: 'Seguridad web nativa',
    desc: 'Seguridad implementada mediante browser sandboxing, HTTPS y lógica de acceso controlado.',
    features: ['Login / access control logic', 'Browser sandbox protection', 'Secure API communication'],
    metrics: [{ k: 'Connection Security', v: 'HTTPS' }, { k: 'Access Control', v: 'Session-Based' }],
  },
  {
    id: 'memory',
    icon: '◈',
    title: 'Memory Engine v2',
    sub: 'Sistema de memoria',
    desc: 'Memoria simulada con browser storage y variables de runtime para retener contexto de sesión.',
    features: ['Session memory', 'Local storage usage', 'Context recall (limited)'],
    metrics: [{ k: 'Local Storage', v: '5–50MB' }, { k: 'Read Speed', v: 'Instant' }],
  },
  {
    id: 'weather',
    icon: '◇',
    title: 'Weather & Climate',
    sub: 'Clima en tiempo real',
    desc: 'Visualización de clima en vivo usando APIs públicas y renderizado client-side.',
    features: ['Live weather data', 'Location-based forecasts', 'API-driven updates'],
    metrics: [{ k: 'Data Source', v: 'API-Based' }, { k: 'Refresh Rate', v: '5 min' }],
  },
  {
    id: 'satellite',
    icon: '◉',
    title: 'Satellite Visualization',
    sub: 'Rastreo orbital',
    desc: 'Visualización educativa de posición satelital usando datos TLE públicos y mapas.',
    features: ['ISS visualization', 'Orbit path display', 'Public TLE data usage'],
    metrics: [{ k: 'Tracking Mode', v: 'Visualization' }, { k: 'Accuracy', v: 'Public Data' }],
  },
  {
    id: 'holo',
    icon: '⬡',
    title: 'Holographic Interface',
    sub: 'UI futurista',
    desc: 'Simulación de interfaz futurista con animaciones HUD, efectos de glow y motion.',
    features: ['Animated HUD elements', 'Glow & motion effects', 'JARVIS-inspired design'],
    metrics: [{ k: 'UI Resolution', v: 'Full HD' }, { k: 'Frame Rate', v: 'Browser-Limited' }],
  },
  {
    id: 'diag',
    icon: '▤',
    title: 'System Diagnostics',
    sub: 'Monitoreo de sistema',
    desc: 'Indicadores de rendimiento estimados desde browser APIs y actividad de runtime.',
    features: ['Performance estimation', 'Network status check', 'UI load monitoring'],
    metrics: [{ k: 'CPU Usage', v: 'Device-Based' }, { k: 'Memory Use', v: 'Variable' }],
  },
  {
    id: 'comms',
    icon: '◫',
    title: 'Global Communication',
    sub: 'Comunicación cloud',
    desc: 'Comunicación cloud mediante APIs y HTTP requests seguros con actualizaciones en tiempo real.',
    features: ['API-based messaging', 'Secure HTTP requests', 'Real-time UI updates'],
    metrics: [{ k: 'Coverage', v: 'Internet-Based' }, { k: 'Latency', v: 'Network Dependent' }],
  },
];

const PERF = [
  { label: 'CPU Usage',      value: '18%' },
  { label: 'Memory Usage',   value: '35%' },
  { label: 'Network Uptime', value: '99.2%' },
  { label: 'Storage Use',    value: '12%' },
];

export default function CapabilitiesPanel() {
  return (
    <div className="cap-panel">
      {/* Header */}
      <div className="cap-header">
        <div className="cap-main-title">CORE CAPABILITIES</div>
        <div className="cap-main-sub">Advanced AI Functions &amp; System Abilities</div>
      </div>

      {/* Engine description */}
      <div className="cap-engine">
        <div className="cap-engine-label">◈ INTELLIGENT PROCESSING ENGINE</div>
        <p className="cap-engine-desc">
          Browser-based AI interface que combina client-side logic con cloud AI APIs
          para simular una experiencia de asistente avanzado en tiempo real.
        </p>
      </div>

      {/* Grid of capabilities */}
      <div className="cap-grid">
        {CAPS.map((c) => (
          <div key={c.id} className="cap-card">
            <div className="cap-card-header">
              <span className="cap-card-icon">{c.icon}</span>
              <div>
                <div className="cap-card-title">{c.title}</div>
                <div className="cap-card-sub">{c.sub}</div>
              </div>
            </div>
            <p className="cap-card-desc">{c.desc}</p>
            <ul className="cap-card-features">
              {c.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="cap-card-metrics">
              {c.metrics.map((m) => (
                <div key={m.k} className="cap-metric">
                  <span className="cap-metric-val">{m.v}</span>
                  <span className="cap-metric-key">{m.k}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* System performance bar */}
      <div className="cap-perf">
        <div className="cap-perf-label">SYSTEM PERFORMANCE METRICS</div>
        <div className="cap-perf-grid">
          {PERF.map((p) => (
            <div key={p.label} className="cap-perf-item">
              <span className="cap-perf-val">{p.value}</span>
              <span className="cap-perf-key">{p.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}