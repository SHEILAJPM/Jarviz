/**
 * WaveCanvas.jsx
 * HTML5 Canvas sine-wave visualiser.
 * Reacts to isLoading and isListening states.
 *
 * Props:
 *   isLoading   {boolean}
 *   isListening {boolean}
 */
import React, { useRef, useEffect } from 'react';

export default function WaveCanvas({ isLoading = false, isListening = false }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      const centerY = H / 2;
      timeRef.current += 0.04;

      // Dynamic params
      let amplitude, freq, colorStr, lineW;
      if (isListening) {
        amplitude = 25;
        freq = 0.035;
        colorStr = 'rgba(155, 230, 195, 0.80)';
        lineW = 1.8;
      } else if (isLoading) {
        amplitude = 35;
        freq = 0.05;
        colorStr = 'rgba(220, 228, 248, 0.90)';
        lineW = 2;
      } else {
        amplitude = 14;
        freq = 0.025;
        colorStr = 'rgba(180, 192, 220, 0.40)';
        lineW = 1.2;
      }

      ctx.clearRect(0, 0, W, H);

      // Main wave
      ctx.beginPath();
      ctx.strokeStyle = colorStr;
      ctx.lineWidth = lineW;
      ctx.shadowColor = colorStr;
      ctx.shadowBlur = isLoading ? 12 : 6;

      for (let x = 0; x <= W; x++) {
        const y =
          centerY +
          amplitude * Math.sin(x * freq + timeRef.current) +
          (amplitude * 0.4) * Math.sin(x * freq * 2.3 - timeRef.current * 1.5);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Mirror wave (subtle)
      ctx.beginPath();
      ctx.strokeStyle = colorStr.replace(/[\d.]+\)$/, '0.2)');
      ctx.lineWidth = 1;
      ctx.shadowBlur = 0;
      for (let x = 0; x <= W; x++) {
        const y =
          centerY -
          amplitude * 0.5 * Math.sin(x * freq * 1.5 + timeRef.current * 0.8);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isLoading, isListening]);

  // Resize observer to keep canvas pixel-crisp
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resizeObserver = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    });
    resizeObserver.observe(canvas);
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="wave-canvas"
      style={{ width: '100%', height: '80px', display: 'block' }}
    />
  );
}
