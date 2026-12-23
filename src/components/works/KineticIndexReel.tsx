import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { CursorMode, LabItem } from '../../types/portfolio';

interface KineticIndexReelProps {
  photos: LabItem[];
  onSelectPhoto: (photo: LabItem, index: number) => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

const EASE_KINETIC: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function KineticIndexReel({
  photos,
  onSelectPhoto,
  setCursor,
}: KineticIndexReelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);

  const physicsRef = useRef({
    lastScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    splitX: 0,
    splitY: 0,
    skewY: 0,
    impulseX: 0,
    impulseY: 0,
    targetPx: 0,
    targetPy: 0,
    curPx: 0,
    curPy: 0,
    velPx: 0,
    pointerInside: false,
    initializedPreview: false,
  });

  useEffect(() => {
    hoveredIndexRef.current = hoveredIndex;
  }, [hoveredIndex]);

  useEffect(() => {
    let rafId = 0;
    let isVisible = true;
    let lastTime = performance.now();
    let prevRgbKey = '';
    let prevPreviewKey = '';

    const tick = (now: number) => {
      rafId = 0;
      if (!isVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.033);
      lastTime = now;
      const step = dt * 60;

      const p = physicsRef.current;
      const nowScrollY = window.scrollY;
      const scrollDelta = nowScrollY - p.lastScrollY;
      p.lastScrollY = nowScrollY;

      const clampedScroll = Math.max(-55, Math.min(55, scrollDelta));
      const targetSplitY = clampedScroll * 0.24 + p.impulseY;
      const targetSplitX = Math.abs(clampedScroll) * 0.22 + p.impulseX;
      const targetSkew = Math.max(-3.5, Math.min(3.5, clampedScroll * 0.055));

      const splitBlend = 1 - Math.pow(1 - 0.22, step);
      const skewBlend = 1 - Math.pow(1 - 0.18, step);
      const impulseDecay = Math.pow(0.82, step);

      p.splitX += (targetSplitX - p.splitX) * splitBlend;
      p.splitY += (targetSplitY - p.splitY) * splitBlend;
      p.skewY += (targetSkew - p.skewY) * skewBlend;

      p.impulseX *= impulseDecay;
      p.impulseY *= impulseDecay;

      if (Math.abs(p.splitX) < 0.06) p.splitX = 0;
      if (Math.abs(p.splitY) < 0.06) p.splitY = 0;
      if (Math.abs(p.skewY) < 0.02) p.skewY = 0;

      const magnitude = Math.min(1, (Math.abs(p.splitX) + Math.abs(p.splitY)) / 10);
      const rgbXStr = `${p.splitX.toFixed(2)}px`;
      const rgbYStr = `${p.splitY.toFixed(2)}px`;
      const rgbAlphaStr = (magnitude * 0.92).toFixed(3);
      const skewStr = `${p.skewY.toFixed(2)}deg`;
      const rgbKey = `${rgbXStr}|${rgbYStr}|${rgbAlphaStr}|${skewStr}`;

      const containerEl = containerRef.current;
      if (containerEl && rgbKey !== prevRgbKey) {
        prevRgbKey = rgbKey;
        containerEl.style.setProperty('--rgb-x', rgbXStr);
        containerEl.style.setProperty('--rgb-y', rgbYStr);
        containerEl.style.setProperty('--rgb-alpha', rgbAlphaStr);
        containerEl.style.setProperty('--reel-skew', skewStr);
      }

      const previewEl = previewRef.current;
      if (previewEl) {
        const follow = 1 - Math.pow(1 - 0.14, step);
        const velBlend = 1 - Math.pow(1 - 0.24, step);
        const dx = p.targetPx - p.curPx;
        const dy = p.targetPy - p.curPy;
        p.curPx += dx * follow;
        p.curPy += dy * follow;
        p.velPx += (dx - p.velPx) * velBlend;

        const tiltDeg = Math.max(-10, Math.min(10, p.velPx * 0.11 - 3));
        const visible = p.pointerInside && hoveredIndexRef.current !== null;
        const previewKey = `${p.curPx.toFixed(1)}|${p.curPy.toFixed(1)}|${tiltDeg.toFixed(1)}|${
          visible ? 1 : 0
        }`;

        if (previewKey !== prevPreviewKey) {
          prevPreviewKey = previewKey;
          previewEl.style.transform = `translate3d(${p.curPx.toFixed(1)}px, ${p.curPy.toFixed(
            1
          )}px, 0px) rotate(${tiltDeg.toFixed(2)}deg) scale(${visible ? 1 : 0.9})`;
          previewEl.style.opacity = visible ? '1' : '0';
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        lastTime = performance.now();
        physicsRef.current.lastScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const el = containerRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
          if (isVisible) {
            startLoop();
          } else if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: '220px 0px' }
      );
      observer.observe(el);
    }

    startLoop();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  const handleContainerMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    // Clamp vertical portrait hover preview cleanly inside container bounds
    const x = Math.min(rawX, Math.max(24, rect.width - 290));
    const y = Math.max(190, Math.min(rawY, Math.max(200, rect.height - 210)));

    const p = physicsRef.current;
    if (!p.initializedPreview) {
      p.curPx = x;
      p.curPy = y;
      p.initializedPreview = true;
    }

    const vx = x - p.targetPx;
    const vy = y - p.targetPy;
    p.targetPx = x;
    p.targetPy = y;
    p.pointerInside = true;

    p.impulseX = Math.max(-14, Math.min(14, p.impulseX + vx * 0.16));
    p.impulseY = Math.max(-8, Math.min(8, p.impulseY + vy * 0.08));
  };

  const handleContainerMouseLeave = () => {
    physicsRef.current.pointerInside = false;
    setHoveredIndex(null);
    setCursor('default');
  };

  const handleRowEnter = (index: number) => {
    setHoveredIndex(index);
    setCursor('view', 'OPEN');
    const dir = index % 2 === 0 ? 1 : -1;
    physicsRef.current.impulseX = dir * 9.5;
    physicsRef.current.impulseY = -2.5;
  };

  if (photos.length === 0) return null;

  const activeHoveredPhoto = hoveredIndex !== null ? photos[hoveredIndex] : photos[0];

  const containerStyle = {
    '--rgb-x': '0px',
    '--rgb-y': '0px',
    '--rgb-alpha': '0',
    '--reel-skew': '0deg',
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      style={containerStyle}
      onMouseMove={handleContainerMouseMove}
      onMouseLeave={handleContainerMouseLeave}
      className="relative mx-auto w-full max-w-7xl px-6 pb-10 pt-2 md:px-10"
    >
      {/* Subtle atmospheric chromatic glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 top-1/2 h-[420px] -translate-y-1/2 rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(0,240,255,0.07) 0%, rgba(255,42,95,0.05) 45%, rgba(8,8,10,0) 75%)',
        }}
      />

      {/* Index Column Header */}
      <div className="relative z-10 mb-3 flex items-center justify-between border-b border-white/15 pb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-white/45 sm:text-[11px]">
        <div className="flex items-center gap-6">
          <span>SHOT</span>
          <span>PHOTOGRAPHY ARCHIVE</span>
        </div>
        <div className="hidden items-center gap-8 md:flex">
          <span>THEME</span>
          <span>YEAR</span>
        </div>
      </div>

      {/* Monumental Stacked RGB-Split Photography List (All 11 Real Shots) */}
      <div
        className="relative z-10 divide-y divide-white/10"
        style={{
          transform: 'skewY(var(--reel-skew))',
          willChange: 'transform',
        }}
      >
        {photos.map((photo, index) => {
          const isItalicSerif = index % 2 === 1;
          const isHovered = hoveredIndex === index;
          const isDimmed = hoveredIndex !== null && hoveredIndex !== index;
          const isFeatured =
            photo.index === '07' || photo.tag.toLowerCase().includes('featured');

          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                setCursor('default');
                onSelectPhoto(photo, index);
              }}
              onMouseEnter={() => handleRowEnter(index)}
              onFocus={() => handleRowEnter(index)}
              onBlur={() => setHoveredIndex(null)}
              className="group relative flex w-full flex-col gap-3 py-5 text-left transition-colors duration-300 focus:outline-none md:flex-row md:items-center md:justify-between md:py-6"
            >
              {/* Illuminated row sheen on hover */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-x-4 inset-y-0 rounded-2xl transition-opacity duration-300 ${
                  isHovered ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.015) 60%, rgba(255,255,255,0) 100%)',
                }}
              />

              {/* Left: Shot Index + Monumental RGB Chromatic Title */}
              <div className="relative flex items-baseline gap-4 sm:gap-7">
                <span className="flex shrink-0 items-center gap-2 font-mono text-xs tracking-[0.2em] text-white/45 transition-colors duration-300 group-hover:text-white">
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-transform duration-300 ${
                      isFeatured ? 'bg-amber-400' : 'bg-[#00F0FF]'
                    } ${isHovered ? 'scale-125' : 'scale-75 opacity-45'}`}
                  />
                  {photo.index}
                </span>

                {/* 3-Layer RGB Chromatic Aberration Text Stack */}
                <span
                  className={`relative inline-block select-none transition-all duration-300 ${
                    isItalicSerif
                      ? 'font-serif text-[clamp(2rem,5.2vw,4.5rem)] font-light italic leading-[0.95] tracking-[-0.02em]'
                      : 'font-sans text-[clamp(1.85rem,4.7vw,4.15rem)] font-semibold uppercase leading-[0.95] tracking-[-0.04em]'
                  } ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                >
                  {/* Cyan Chromatic Ghost Layer */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 text-[#00F0FF] mix-blend-screen"
                    style={{
                      transform: isHovered
                        ? 'translate3d(calc(var(--rgb-x) * -1.45), calc(var(--rgb-y) * -1.35), 0)'
                        : 'translate3d(calc(var(--rgb-x) * -0.85), calc(var(--rgb-y) * -0.85), 0)',
                      opacity: isHovered
                        ? 'calc(0.22 + var(--rgb-alpha) * 0.78)'
                        : 'var(--rgb-alpha)',
                      willChange: 'transform, opacity',
                    }}
                  >
                    {photo.title}
                  </span>

                  {/* Crimson Chromatic Ghost Layer */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 text-[#FF2A5F] mix-blend-screen"
                    style={{
                      transform: isHovered
                        ? 'translate3d(calc(var(--rgb-x) * 1.45), calc(var(--rgb-y) * 1.35), 0)'
                        : 'translate3d(calc(var(--rgb-x) * 0.85), calc(var(--rgb-y) * 0.85), 0)',
                      opacity: isHovered
                        ? 'calc(0.22 + var(--rgb-alpha) * 0.78)'
                        : 'var(--rgb-alpha)',
                      willChange: 'transform, opacity',
                    }}
                  >
                    {photo.title}
                  </span>

                  {/* Razor-sharp Primary Ivory Text */}
                  <span className="relative z-10 inline-block text-[#F4F3EF] transition-transform duration-300 group-hover:translate-x-2">
                    {photo.title}
                  </span>
                </span>
              </div>

              {/* Right: Editorial Shot Metadata + Mobile Vertical Thumbnail */}
              <div className="relative flex items-center justify-between gap-4 pl-10 md:justify-end md:gap-8 md:pl-0">
                <div className="text-left md:text-right">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/60 transition-colors duration-300 group-hover:text-white/95">
                    {photo.tag}
                  </p>
                  <p className="mt-0.5 font-serif text-sm italic text-white/45 transition-colors duration-300 group-hover:text-white/75">
                    {photo.subtitle} &middot; {photo.year}
                  </p>
                </div>

                {/* Mobile-only vertical portrait thumbnail */}
                <div className="h-16 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#141418] md:hidden">
                  <img
                    src={photo.image}
                    alt={photo.title}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Desktop open cue */}
                <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/60 transition-all duration-300 group-hover:border-white group-hover:bg-[#F4F3EF] group-hover:text-[#08080A] md:inline-flex">
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop Floating Tall Vertical Portrait Preview Card following pointer */}
      <div
        ref={previewRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-30 hidden opacity-0 transition-opacity duration-200 md:absolute md:block"
        style={{
          width: '232px',
          marginLeft: '28px',
          marginTop: '-185px',
          willChange: 'transform, opacity',
        }}
      >
        <div className="overflow-hidden rounded-[22px] border border-white/20 bg-[#101014] p-2 shadow-[0_32px_70px_-15px_rgba(0,0,0,0.85)] backdrop-blur-md">
          <div className="relative aspect-[9/14] w-full overflow-hidden rounded-[16px] bg-[#16161C]">
            <AnimatePresence mode="wait">
              <motion.img
                key={activeHoveredPhoto.id}
                src={activeHoveredPhoto.image}
                alt=""
                draggable={false}
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24, ease: EASE_KINETIC }}
                className="h-full w-full object-cover"
              />
            </AnimatePresence>

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, rgba(0,240,255,0.06) 0%, rgba(255,255,255,0) 45%, rgba(255,42,95,0.1) 100%)',
              }}
            />
          </div>

          <div className="flex items-center justify-between px-2 pb-1 pt-2.5">
            <span className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-white/80">
              {activeHoveredPhoto.index} &middot; {activeHoveredPhoto.title}
            </span>
            <ArrowUpRight className="h-3 w-3 shrink-0 text-white/55" />
          </div>
        </div>
      </div>

      {/* Bottom footer hint */}
      <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
        <span>Scroll or glide across titles for kinetic chromatic dispersion</span>
        <span>01 — {String(photos.length).padStart(2, '0')} ORIGINAL SHOTS</span>
      </div>
    </div>
  );
}
