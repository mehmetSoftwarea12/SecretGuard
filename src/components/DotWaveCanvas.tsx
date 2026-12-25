import React, { useEffect, useRef } from 'react';

interface DotWaveCanvasProps {
  intensity?: 'ambient' | 'active';
}

export const DotWaveCanvas: React.FC<DotWaveCanvasProps> = ({ intensity = 'ambient' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const spacing = 22;
    const wavePeriodSec = 1.65; // Sends a fresh diagonal wave every ~1.65 seconds (1-2s range)
    const isActive = intensity === 'active';
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = prefersReducedMotion ? 0.65 : (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;
      const safeW = Math.max(1, width);
      const safeH = Math.max(1, height);

      // Wave travels diagonally from bottom-right (s = 0) to top-left (s = 1)
      const cyclePos = (elapsed / wavePeriodSec) % 1;
      const frontA = -0.22 + cyclePos * 1.44;
      // Secondary trailing echo wave for richer ocean ripple feel
      const cyclePosB = ((elapsed + wavePeriodSec * 0.5) / wavePeriodSec) % 1;
      const frontB = -0.22 + cyclePosB * 1.44;

      const sigmaA = 0.075;
      const sigmaB = 0.095;
      const twoSigmaASq = 2 * sigmaA * sigmaA;
      const twoSigmaBSq = 2 * sigmaB * sigmaB;

      for (let r = 0; r < rows; r++) {
        const baseY = r * spacing;
        const normFromBottom = 1 - baseY / safeH;

        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing;
          const normFromRight = 1 - baseX / safeW;

          // 0 at bottom-right corner -> 1 at top-left corner
          const diagProgress = (normFromRight + normFromBottom) * 0.5;

          const distA = diagProgress - frontA;
          const pulseA = Math.exp(-(distA * distA) / twoSigmaASq);

          const distB = diagProgress - frontB;
          const pulseB = Math.exp(-(distB * distB) / twoSigmaBSq) * 0.55;

          // Subtle background micro-undulation across all dots
          const ambientRipple =
            Math.sin((c + r) * 0.22 - elapsed * 2.2) * 0.5 + 0.5;

          const waveStrength = Math.min(1, Math.max(pulseA, pulseB));

          // Prominent displacement along the diagonal direction (bottom-right -> top-left)
          const lift = waveStrength * (isActive ? 11 : 7.5);
          const x = baseX - lift * 0.72;
          const y = baseY - lift * 0.95;

          const baseRadius = isActive ? 1.25 : 1.05;
          const radius =
            baseRadius +
            ambientRipple * (isActive ? 0.35 : 0.2) +
            waveStrength * (isActive ? 2.95 : 2.15);

          const restAlpha = isActive
            ? 0.14 + ambientRipple * 0.08
            : 0.10 + ambientRipple * 0.06;

          if (waveStrength > 0.04) {
            const crestAlpha = Math.min(
              isActive ? 0.96 : 0.72,
              restAlpha + waveStrength * (isActive ? 0.82 : 0.6)
            );
            // Bright emerald-mint wave crest transitioning toward crisp white at peak
            const whiteMix = Math.max(0, (waveStrength - 0.55) / 0.45);
            const rCol = Math.round(52 + whiteMix * (240 - 52));
            const gCol = Math.round(211 + whiteMix * (253 - 211));
            const bCol = Math.round(153 + whiteMix * (244 - 153));
            ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${crestAlpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(244, 244, 245, ${restAlpha.toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(drawFrame);
      }
    };

    animationFrameId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
};
