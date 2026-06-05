/**
 * Particles.jsx
 * Floating ambient particles rendered as fixed-position divs.
 * Pure CSS animation, no canvas — zero runtime cost.
 */
import React, { useMemo } from 'react';

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

export default function Particles() {
  const particles = useMemo(() => {
    return Array.from({ length: 35 }, (_, i) => ({
      id: i,
      x: rand(0, 100),
      y: rand(0, 100),
      size: rand(1, 3),
      duration: rand(10, 22),
      delay: rand(0, 8),
      opacity: rand(0.15, 0.55),
    }));
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            borderRadius: '50%',
            background: `rgba(200, 212, 238, ${p.opacity * 0.55})`,
            animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite alternate`,
            boxShadow: `0 0 ${p.size * 2}px rgba(200,212,238,${p.opacity * 0.35})`,
          }}
        />
      ))}
    </div>
  );
}
