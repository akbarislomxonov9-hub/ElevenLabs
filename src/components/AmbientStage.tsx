import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'amber' | 'sky' | 'warm';
  phase: number;
}

/**
 * Full-viewport ambient living backdrop:
 * - Soft drifting aurora orbs (CSS GPU-composited)
 * - Floating golden acoustic dust particles with gentle cursor parallax
 * - Flowing subtle soundwave ribbons along the lower horizon
 */
export function AmbientStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: 0.5, y: 0.35, tx: 0.5, ty: 0.35 };

    const particles: Particle[] = [];
    const COUNT = 44;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    for (let i = 0; i < COUNT; i++) {
      const roll = Math.random();
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.14 - Math.random() * 0.28,
        radius: 0.8 + Math.random() * 1.9,
        alpha: 0.16 + Math.random() * 0.42,
        hue: roll < 0.65 ? 'amber' : roll < 0.88 ? 'warm' : 'sky',
        phase: Math.random() * Math.PI * 2,
      });
    }

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / Math.max(1, width);
      pointer.ty = e.clientY / Math.max(1, height);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let t = 0;
    const render = () => {
      t += 0.012;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // Subtle flowing soundwave lines across the viewport background
      const waveConfigs = [
        { baseY: height * 0.28, amp: 24, freq: 0.0042, speed: 0.9, color: 'rgba(245, 158, 11, 0.055)' },
        { baseY: height * 0.62, amp: 32, freq: 0.0034, speed: -0.75, color: 'rgba(56, 189, 248, 0.04)' },
        { baseY: height * 0.84, amp: 18, freq: 0.0056, speed: 1.15, color: 'rgba(252, 211, 77, 0.045)' },
      ];

      for (const wc of waveConfigs) {
        ctx.beginPath();
        const parallaxY = (pointer.y - 0.5) * 18;
        for (let x = 0; x <= width; x += 28) {
          const y =
            wc.baseY +
            parallaxY +
            Math.sin(x * wc.freq + t * wc.speed) * wc.amp +
            Math.cos(x * wc.freq * 0.5 - t * wc.speed * 0.7) * (wc.amp * 0.45);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wc.color;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Soft cursor-following ambient spotlight
      const spotX = pointer.x * width;
      const spotY = pointer.y * height;
      const spot = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, 260);
      spot.addColorStop(0, 'rgba(245, 158, 11, 0.065)');
      spot.addColorStop(0.5, 'rgba(245, 158, 11, 0.015)');
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(spotX - 260, spotY - 260, 520, 520);

      // Floating glowing acoustic particles
      for (const p of particles) {
        p.x += p.vx + Math.sin(t + p.phase) * 0.14;
        p.y += p.vy;

        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.55 + Math.sin(t * 2.2 + p.phase) * 0.45;
        const a = p.alpha * twinkle;
        const px = p.x + (pointer.x - 0.5) * -14 * p.radius;
        const py = p.y + (pointer.y - 0.5) * -10 * p.radius;

        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 'amber'
            ? `rgba(245, 158, 11, ${a.toFixed(3)})`
            : p.hue === 'sky'
              ? `rgba(125, 211, 252, ${(a * 0.85).toFixed(3)})`
              : `rgba(254, 243, 199, ${(a * 0.9).toFixed(3)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* Slow drifting aurora ambient light orbs */}
      <div
        className="ambient-orb-a absolute -top-36 left-1/4 w-[560px] h-[360px] rounded-full blur-[110px]"
        style={{ background: 'radial-gradient(circle, rgba(245, 158, 11, 0.22) 0%, transparent 70%)' }}
      />
      <div
        className="ambient-orb-b absolute top-1/3 -right-32 w-[480px] h-[420px] rounded-full blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, transparent 70%)' }}
      />
      <div
        className="ambient-orb-c absolute -bottom-32 -left-24 w-[520px] h-[380px] rounded-full blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(251, 146, 60, 0.16) 0%, transparent 70%)' }}
      />
      {/* Interactive particle & harmonic wave canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
