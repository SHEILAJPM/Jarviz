/**
 * HoloCore.jsx
 * Animated holographic nucleus — silver/white precision rings.
 *
 * Props:
 *   isThinking  {boolean}
 *   isSpeaking  {boolean}
 *   isListening {boolean}
 */
import React from 'react';

const RINGS = [
  { size: 120, duration: 7  },
  { size: 160, duration: 12 },
  { size: 200, duration: 18 },
  { size: 240, duration: 24 },
  { size: 280, duration: 30 },
];

const ELLIPTIC = [
  { size: 150, duration: 9,  tilt: 70 },
  { size: 200, duration: 14, tilt: -70 },
];

const DOTS = [
  { orbit: 80,  duration: 5,  phase: 0 },
  { orbit: 120, duration: 8,  phase: 90 },
  { orbit: 145, duration: 13, phase: 45 },
  { orbit: 175, duration: 10, phase: 180 },
];

export default function HoloCore({ isThinking = false, isSpeaking = false, isListening = false }) {
  const speedMul = isThinking ? 0.4 : isSpeaking ? 0.65 : 1;

  // Dot + nucleus color — very subtle tint for each state
  const coreColor = isSpeaking
    ? 'rgba(160, 200, 255, 0.95)'   // cool blue-white
    : isListening
    ? 'rgba(155, 230, 195, 0.92)'   // mint-white
    : 'rgba(220, 228, 245, 0.95)';  // silver-white default

  const coreGlow = isSpeaking
    ? '0 0 28px rgba(160,200,255,0.45), 0 0 70px rgba(120,170,255,0.18)'
    : isListening
    ? '0 0 28px rgba(155,230,195,0.40), 0 0 70px rgba(120,200,165,0.15)'
    : '0 0 18px rgba(255,255,255,0.28), 0 0 60px rgba(200,215,255,0.08)';

  // Ring border color — brighter when active
  const ringColor = isThinking
    ? 'rgba(255,255,255,0.50)'
    : isSpeaking
    ? 'rgba(160,200,255,0.28)'
    : isListening
    ? 'rgba(155,230,195,0.28)'
    : 'rgba(255,255,255,0.12)';

  const ellipticColor = isThinking
    ? 'rgba(255,255,255,0.40)'
    : isSpeaking
    ? 'rgba(160,200,255,0.22)'
    : isListening
    ? 'rgba(155,230,195,0.22)'
    : 'rgba(255,255,255,0.08)';

  return (
    <div className="holocore-wrap">
      {/* Elliptic atom-style rings */}
      {ELLIPTIC.map((r, i) => (
        <div
          key={`elliptic-${i}`}
          className="holo-ring holo-elliptic"
          style={{
            width: r.size,
            height: r.size * 0.38,
            animationDuration: `${r.duration * speedMul}s`,
            transform: `rotateX(${r.tilt}deg)`,
            borderColor: ellipticColor,
          }}
        />
      ))}

      {/* Circular rings */}
      {RINGS.map((r, i) => (
        <div
          key={`ring-${i}`}
          className="holo-ring"
          style={{
            width: r.size,
            height: r.size,
            animationDuration: `${r.duration * speedMul}s`,
            animationDirection: i % 2 === 0 ? 'normal' : 'reverse',
            borderColor: ringColor,
          }}
        />
      ))}

      {/* Orbital dots */}
      {DOTS.map((d, i) => (
        <div
          key={`dot-${i}`}
          className="holo-orbit"
          style={{
            width: d.orbit * 2,
            height: d.orbit * 2,
            animationDuration: `${d.duration * speedMul}s`,
            animationDelay: `-${(d.phase / 360) * d.duration * speedMul}s`,
          }}
        >
          <div
            className="holo-dot"
            style={{
              background: coreColor,
              boxShadow: `0 0 6px ${coreColor}`,
            }}
          />
        </div>
      ))}

      {/* Central nucleus */}
      <div
        className="holo-nucleus"
        style={{
          background: `radial-gradient(circle, ${coreColor} 0%, transparent 70%)`,
          boxShadow: coreGlow,
          transition: 'box-shadow 0.4s ease',
        }}
      >
        <div className="holo-nucleus-inner" />
      </div>

      {/* Label */}
      <div className="holocore-label">
        {isSpeaking   ? 'TRANSMITIENDO'
         : isListening ? 'ESCUCHANDO'
         : isThinking  ? 'PROCESANDO'
         :               'JARVIZ'}
      </div>
    </div>
  );
}
