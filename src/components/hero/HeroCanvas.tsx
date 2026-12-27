import { useEffect, useRef } from 'react';
import { gyroscope } from '../../utils/gyroscope';

interface BokehParticle {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  phase: number;
  twinkleSpeed: number;
  baseAlpha: number;
  depth: number;
}

/**
 * Ultra-lightweight GPU radial alabaster atmosphere + Canvas2D drifting bokeh dust.
 * Keeps the Hero at a SINGLE WebGL context (HeroPortraitCanvas) for locked 60fps.
 */
export function HeroCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = Math.max(container.clientWidth || window.innerWidth, 1);
    let height = Math.max(container.clientHeight || window.innerHeight, 1);
    const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = Math.max(container.clientWidth || window.innerWidth, 1);
      height = Math.max(container.clientHeight || window.innerHeight, 1);
      const dpr = getDpr();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particleCount = 46;
    const particles: BokehParticle[] = Array.from({ length: particleCount }, () => {
      const depth = 0.25 + Math.random() * 0.75;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: (0.9 + Math.random() * 2.4) * depth,
        speedX: (Math.random() - 0.5) * 9 * depth,
        speedY: (-4 - Math.random() * 8) * depth,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.7 + Math.random() * 0.9,
        baseAlpha: 0.08 + Math.random() * 0.16,
        depth,
      };
    });

    const targetMouse = { x: 0.5, y: 0.5 };
    const currentMouse = { x: 0.5, y: 0.5 };

    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
      targetMouse.y = e.clientY / Math.max(window.innerHeight, 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(container);

    let isVisible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(container);

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - lastNow) / 1000, 0.033);
      lastNow = now;
      if (!isVisible) return;

      elapsed += dt;
      if (gyroscope.isActive()) {
        targetMouse.x = 0.5 + gyroscope.x * 0.45;
        targetMouse.y = 0.5 + gyroscope.y * 0.45;
      }
      const lerp = Math.min(1, dt * 4.2);
      currentMouse.x += (targetMouse.x - currentMouse.x) * lerp;
      currentMouse.y += (targetMouse.y - currentMouse.y) * lerp;

      if (glow) {
        const gx = (currentMouse.x - 0.5) * 140;
        const gy = (currentMouse.y - 0.5) * 100;
        glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
      }

      ctx.clearRect(0, 0, width, height);

      const parallaxX = (currentMouse.x - 0.5) * 28;
      const parallaxY = (currentMouse.y - 0.5) * 22;

      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        p.x += p.speedX * dt;
        p.y += p.speedY * dt;

        // Gentle horizontal drift wave
        const driftX = Math.sin(elapsed * 0.55 + p.phase) * 10 * p.depth;
        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const px = p.x + driftX + parallaxX * p.depth;
        const py = p.y + parallaxY * p.depth;
        const alpha = p.baseAlpha * (0.55 + 0.45 * Math.sin(elapsed * p.twinkleSpeed + p.phase));

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(28, 28, 34, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#ECECE8]"
    >
      {/* Lightweight GPU radial alabaster atmospheric base */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 60% at 50% 44%, rgba(252,251,247,0.92) 0%, rgba(240,238,232,0.55) 45%, rgba(226,225,219,0.38) 82%, rgba(214,213,207,0.52) 100%), radial-gradient(ellipse 52% 48% at 16% 80%, rgba(244,240,232,0.6) 0%, transparent 72%), radial-gradient(ellipse 46% 42% at 86% 24%, rgba(255,255,255,0.62) 0%, transparent 70%)',
        }}
      />

      {/* Pointer-following soft ambient backlight sheen (GPU translate3d only) */}
      <div
        ref={glowRef}
        className="absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.52) 0%, rgba(248,246,240,0.22) 40%, transparent 72%)',
        }}
      />

      {/* Subtle architectural edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 92% 88% at 50% 50%, transparent 56%, rgba(17,17,19,0.045) 100%)',
        }}
      />

      {/* Ultra-light Canvas2D drifting dust bokeh */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
