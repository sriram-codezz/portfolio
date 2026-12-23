import { useEffect, useRef, useState } from 'react';
import type { CursorState } from '../types/portfolio';

interface CustomCursorProps {
  cursor: CursorState;
}

const DEFAULT_LABELS: Record<CursorState['mode'], string> = {
  default: '',
  pointer: '',
  view: 'VIEW',
  drag: 'DRAG',
  explore: 'EXPLORE',
  play: 'PLAY',
};

export function CustomCursor({ cursor }: CustomCursorProps) {
  const [enabled, setEnabled] = useState(false);

  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: -120, y: -120 });
  const currentRef = useRef({ x: -120, y: -120 });
  const scaleRef = useRef(1);
  const targetScaleRef = useRef(1);
  const visibleRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)');
    const updateEnabled = () => setEnabled(finePointer.matches);
    updateEnabled();
    finePointer.addEventListener('change', updateEnabled);
    return () => finePointer.removeEventListener('change', updateEnabled);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const setVisibility = (show: boolean) => {
      if (visibleRef.current === show) return;
      visibleRef.current = show;
      const opacity = show ? '1' : '0';
      if (ringRef.current) ringRef.current.style.opacity = opacity;
      if (dotRef.current) dotRef.current.style.opacity = opacity;
    };

    const writeRingTransform = (x: number, y: number, scale: number) => {
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate3d(-50%, -50%, 0) scale(${scale.toFixed(3)})`;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - (lastTimeRef.current || now)) / 1000, 0.033);
      lastTimeRef.current = now;

      const posAlpha = 1 - Math.exp(-18 * dt);
      const scaleAlpha = 1 - Math.exp(-22 * dt);
      const cur = currentRef.current;
      const tgt = targetRef.current;

      cur.x += (tgt.x - cur.x) * posAlpha;
      cur.y += (tgt.y - cur.y) * posAlpha;
      scaleRef.current += (targetScaleRef.current - scaleRef.current) * scaleAlpha;

      writeRingTransform(cur.x, cur.y, scaleRef.current);

      const dx = Math.abs(tgt.x - cur.x);
      const dy = Math.abs(tgt.y - cur.y);
      const ds = Math.abs(targetScaleRef.current - scaleRef.current);

      if (dx > 0.08 || dy > 0.08 || ds > 0.002) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        cur.x = tgt.x;
        cur.y = tgt.y;
        scaleRef.current = targetScaleRef.current;
        writeRingTransform(cur.x, cur.y, scaleRef.current);
        rafRef.current = null;
      }
    };

    const ensureLoop = () => {
      if (rafRef.current === null) {
        lastTimeRef.current = performance.now();
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    const onMove = (e: MouseEvent) => {
      const x = e.clientX;
      const y = e.clientY;
      targetRef.current.x = x;
      targetRef.current.y = y;

      // Snap immediately on first entrance so cursor never flies in from offscreen
      if (!visibleRef.current) {
        currentRef.current.x = x;
        currentRef.current.y = y;
        writeRingTransform(x, y, scaleRef.current);
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0) scale(${targetScaleRef.current < 1 ? 0.72 : 1})`;
      }

      setVisibility(true);
      ensureLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetScaleRef.current = 0.82;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetRef.current.x}px, ${targetRef.current.y}px, 0) translate3d(-50%, -50%, 0) scale(0.72)`;
      }
      ensureLoop();
    };

    const onPointerUp = () => {
      targetScaleRef.current = 1;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetRef.current.x}px, ${targetRef.current.y}px, 0) translate3d(-50%, -50%, 0) scale(1)`;
      }
      ensureLoop();
    };

    const onLeave = () => setVisibility(false);
    const onEnter = () => setVisibility(true);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isPill =
    cursor.mode === 'view' ||
    cursor.mode === 'drag' ||
    cursor.mode === 'explore' ||
    cursor.mode === 'play';

  const isPointer = cursor.mode === 'pointer';
  const label = cursor.label ?? DEFAULT_LABELS[cursor.mode];

  return (
    <>
      {/* Outer ring / contextual pill (pure ref translate3d + press scale, zero mousemove state churn) */}
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          transform: 'translate3d(-120px, -120px, 0) translate3d(-50%, -50%, 0) scale(1)',
          willChange: 'transform',
        }}
        className={`pointer-events-none fixed left-0 top-0 z-[9999] flex items-center justify-center rounded-full transition-[width,height,background-color,border-color,padding] duration-200 ease-out ${
          isPill
            ? 'h-9 border border-white/20 bg-[#111113]/90 px-4 text-[#F4F3EF] shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-md'
            : isPointer
              ? 'h-[42px] w-[42px] border border-white/80 bg-transparent mix-blend-difference'
              : 'h-6 w-6 border border-white/80 bg-transparent mix-blend-difference'
        }`}
      >
        {isPill && (
          <span className="flex items-center gap-1.5 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.22em]">
            {cursor.mode === 'drag' && <span className="opacity-65">←</span>}
            <span>{label}</span>
            {cursor.mode === 'drag' && <span className="opacity-65">→</span>}
            {cursor.mode === 'view' && <span className="opacity-75">↗</span>}
            {cursor.mode === 'explore' && <span className="opacity-75">✦</span>}
          </span>
        )}
      </div>

      {/* Center micro-dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          transform: 'translate3d(-120px, -120px, 0) translate3d(-50%, -50%, 0) scale(1)',
          willChange: 'transform',
        }}
        className={`pointer-events-none fixed left-0 top-0 z-[9999] h-1.5 w-1.5 rounded-full bg-white mix-blend-difference transition-opacity duration-150 ${
          isPill ? 'invisible' : isPointer ? 'scale-50' : 'scale-100'
        }`}
      />
    </>
  );
}
