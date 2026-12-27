import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { CursorMode, LabItem } from '../../types/portfolio';
import { gyroscope } from '../../utils/gyroscope';

interface CoverflowCarouselProps {
  photos: LabItem[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onSelectPhoto: (photo: LabItem, index: number) => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function circularDelta(cardIndex: number, virtualIndex: number, length: number): number {
  if (length <= 1) return 0;
  let d = (cardIndex - virtualIndex) % length;
  if (d > length / 2) d -= length;
  if (d < -length / 2) d += length;
  return d;
}

export function CoverflowCarousel({
  photos,
  activeIndex,
  onChangeIndex,
  onSelectPhoto,
  setCursor,
}: CoverflowCarouselProps) {
  const count = photos.length;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastRenderedPosRef = useRef<number>(Number.NaN);
  const lastRenderedWidthRef = useRef<number>(0);

  const [stageWidth, setStageWidth] = useState<number>(1200);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  // Continuous physics state stored in refs for silky 60-120fps RAF updates without React re-renders
  const currentPosRef = useRef<number>(activeIndex);
  const targetPosRef = useRef<number>(activeIndex);
  const velocityRef = useRef<number>(0);
  const stageWidthRef = useRef<number>(1200);
  const activeIndexRef = useRef<number>(activeIndex);

  // Pointer drag tracking
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    lastX: number;
    lastTime: number;
    startTarget: number;
    velocityCardsPerSec: number;
    totalMovePx: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    startTarget: 0,
    velocityCardsPerSec: 0,
    totalMovePx: 0,
  });

  const lastWheelStepRef = useRef<number>(0);

  // Sync external activeIndex changes into continuous targetPosRef along shortest circular path
  useEffect(() => {
    if (count === 0) return;
    activeIndexRef.current = activeIndex;
    const currentWrapped = wrapIndex(Math.round(targetPosRef.current), count);
    if (currentWrapped !== activeIndex) {
      let delta = activeIndex - currentWrapped;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      targetPosRef.current = Math.round(targetPosRef.current) + delta;
    }
  }, [activeIndex, count]);

  // Observe stage width for responsive 3D geometry
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.clientWidth || 1200;
      stageWidthRef.current = w;
      setStageWidth(w);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stepBy = useCallback(
    (delta: number) => {
      if (count === 0) return;
      const nextTarget = Math.round(targetPosRef.current) + delta;
      targetPosRef.current = nextTarget;
      const wrapped = wrapIndex(nextTarget, count);
      activeIndexRef.current = wrapped;
      onChangeIndex(wrapped);
    },
    [count, onChangeIndex]
  );

  // Keyboard Left / Right arrow navigation when carousel stage is visible
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const stage = stageRef.current;
      if (!stage) return;

      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.body.style.overflow === 'hidden') {
        return;
      }

      const rect = stage.getBoundingClientRect();
      const inViewport = rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.15;
      if (!inViewport) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stepBy]);

  // Frame-rate-independent RAF spring integrator with IntersectionObserver pause + zero-filter GPU updates
  useEffect(() => {
    if (count === 0) return;
    let rafId = 0;
    let isVisible = true;
    let lastTime = performance.now();

    const applyCardTransforms = (vPos: number, w: number, gyroX: number, gyroY: number) => {
      const isCompact = w < 640;
      const isTablet = w >= 640 && w < 1024;
      // Tuned for tall vertical portrait cards (~260-304px wide) with 5 visible cards flanking cleanly
      const baseGap = isCompact ? Math.min(w * 0.44, 172) : isTablet ? 210 : Math.min(w * 0.195, 250);
      const outerGap = isCompact ? 112 : isTablet ? 148 : 178;
      const depthStep = isCompact ? 110 : 148;
      const angleStep = isCompact ? 26 : 31;

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const d = circularDelta(i, vPos, count);
        const absD = Math.abs(d);
        const sign = d === 0 ? 0 : d > 0 ? 1 : -1;
        const focusWeight = Math.max(0, 1 - absD * 0.35);

        const translateX =
          sign * (Math.min(absD, 1) * baseGap + Math.max(0, Math.min(absD, 3) - 1) * outerGap) +
          gyroX * -14 * focusWeight;
        const translateY = gyroY * -10 * focusWeight;
        const translateZ = -Math.min(absD, 3) * depthStep;
        const rotateY = -sign * Math.min(absD, 2.2) * angleStep + gyroX * 7.5 * focusWeight;
        const rotateX = -gyroY * 6.5 * focusWeight;
        const scale = 1 - Math.min(absD, 2.6) * (isCompact ? 0.13 : 0.115);
        // Keep all 5 visible cards (d = -2..+2) 100% opaque; fade cleanly beyond ±2.05 so wrap is invisible
        const opacity =
          absD <= 2.05 ? 1 : absD >= 2.55 ? 0 : Math.max(0, 1 - (absD - 2.05) / 0.5);
        const dimOpacity = Math.min(0.36, absD * 0.15);
        const zIndex = Math.round(60 - absD * 12);

        el.style.transform = `perspective(1400px) translate3d(${translateX.toFixed(
          2
        )}px, ${translateY.toFixed(2)}px, ${translateZ.toFixed(2)}px) rotateX(${rotateX.toFixed(
          2
        )}deg) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.visibility = absD > 2.65 ? 'hidden' : 'visible';
        el.style.pointerEvents = absD > 2.15 ? 'none' : 'auto';

        const dimEl = dimRefs.current[i];
        if (dimEl) {
          dimEl.style.opacity = dimOpacity.toFixed(3);
        }

        const sheenEl = sheenRefs.current[i];
        if (sheenEl) {
          const sheenShift = Math.max(-45, Math.min(45, d * 24 + gyroX * 26));
          sheenEl.style.opacity = String(Math.max(0.12, 0.68 - absD * 0.2));
          sheenEl.style.transform = `translate3d(${sheenShift.toFixed(1)}%, 0, 0)`;
        }
      }

      lastRenderedPosRef.current = vPos;
      lastRenderedWidthRef.current = w;
    };

    let lastGyroX = 0;
    let lastGyroY = 0;
    applyCardTransforms(currentPosRef.current, stageWidthRef.current, 0, 0);

    const renderFrame = (now: number) => {
      rafId = 0;
      if (!isVisible) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.033);
      lastTime = now;
      const step = dt * 60;

      const drag = dragStateRef.current;
      const current = currentPosRef.current;
      const target = targetPosRef.current;

      if (drag.active) {
        const follow = 1 - Math.pow(1 - 0.34, step);
        currentPosRef.current = current + (target - current) * follow;
        velocityRef.current = 0;
      } else {
        const stiffness = 0.14 * step;
        const damping = Math.pow(0.72, step);
        const force = (target - current) * stiffness;
        velocityRef.current = (velocityRef.current + force) * damping;
        currentPosRef.current = current + velocityRef.current * step;

        if (Math.abs(target - currentPosRef.current) < 0.0005 && Math.abs(velocityRef.current) < 0.0005) {
          currentPosRef.current = target;
          velocityRef.current = 0;
        }
      }

      const vPos = currentPosRef.current;
      const w = stageWidthRef.current;
      const gyroX = gyroscope.isActive() ? gyroscope.x : 0;
      const gyroY = gyroscope.isActive() ? gyroscope.y : 0;
      if (
        Math.abs(vPos - lastRenderedPosRef.current) > 0.0002 ||
        w !== lastRenderedWidthRef.current ||
        Math.abs(gyroX - lastGyroX) > 0.002 ||
        Math.abs(gyroY - lastGyroY) > 0.002
      ) {
        lastGyroX = gyroX;
        lastGyroY = gyroY;
        applyCardTransforms(vPos, w, gyroX, gyroY);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const stageEl = stageRef.current;
    let observer: IntersectionObserver | null = null;
    if (stageEl && typeof IntersectionObserver !== 'undefined') {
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
      observer.observe(stageEl);
    }

    startLoop();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [count]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || count === 0) return;
    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: now,
      startTarget: currentPosRef.current,
      velocityCardsPerSec: 0,
      totalMovePx: 0,
    };
    setIsDraggingUI(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture failures
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime) / 1000;
    const dx = e.clientX - drag.lastX;
    const pxPerCard = Math.max(175, Math.min(280, stageWidthRef.current * 0.22));

    drag.totalMovePx += Math.abs(dx);
    drag.velocityCardsPerSec = drag.velocityCardsPerSec * 0.5 + (-dx / pxPerCard / dt) * 0.5;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    const totalDragCards = -(e.clientX - drag.startX) / pxPerCard;
    targetPosRef.current = drag.startTarget + totalDragCards;

    const liveNearest = wrapIndex(Math.round(targetPosRef.current), count);
    if (liveNearest !== activeIndexRef.current) {
      activeIndexRef.current = liveNearest;
      onChangeIndex(liveNearest);
    }
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    drag.active = false;
    setIsDraggingUI(false);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (drag.totalMovePx > 8) {
      const momentumOffset = Math.max(-2.2, Math.min(2.2, drag.velocityCardsPerSec * 0.2));
      const snapped = Math.round(targetPosRef.current + momentumOffset);
      targetPosRef.current = snapped;
      const wrapped = wrapIndex(snapped, count);
      activeIndexRef.current = wrapped;
      onChangeIndex(wrapped);
    } else {
      const snapped = Math.round(targetPosRef.current);
      targetPosRef.current = snapped;
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (count === 0) return;
    const horizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15 && Math.abs(e.deltaX) > 10;
    const shiftVertical = e.shiftKey && Math.abs(e.deltaY) > 10;
    if (!horizontalIntent && !shiftVertical) return;

    e.preventDefault();
    const now = performance.now();
    if (now - lastWheelStepRef.current < 260) return;

    const dominant = horizontalIntent ? e.deltaX : e.deltaY;
    lastWheelStepRef.current = now;
    stepBy(dominant > 0 ? 1 : -1);
  };

  const handleCardClick = (photo: LabItem, index: number) => {
    if (dragStateRef.current.totalMovePx > 9) return;

    const d = circularDelta(index, currentPosRef.current, count);
    if (Math.abs(d) < 0.35) {
      setCursor('default');
      onSelectPhoto(photo, index);
    } else {
      stepBy(Math.round(d));
    }
  };

  if (count === 0) return null;

  const activePhoto = photos[activeIndex] ?? photos[0];
  // Tall vertical portrait card dimensions (~9:14 editorial ratio)
  const cardWidthPx = stageWidth < 640 ? 256 : stageWidth < 1024 ? 284 : 304;
  const cardHeightPx = Math.round(cardWidthPx * (14 / 9));

  return (
    <div className="relative w-full select-none">
      {/* 3D Perspective Portrait Gallery Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        onMouseEnter={() => setCursor('drag', 'DRAG')}
        onMouseLeave={() => setCursor('default')}
        role="region"
        aria-label="Photography 3D flow carousel"
        aria-roledescription="carousel"
        className={`relative w-full overflow-hidden touch-pan-y ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          height: `${cardHeightPx + 124}px`,
        }}
      >
        {/* Subtle gallery overhead spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-full"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 44%, rgba(255,255,255,0.6) 0%, rgba(230,230,226,0) 72%)',
          }}
        />

        {/* Soft architectural radial floor shadow beneath center portrait card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full blur-2xl"
          style={{
            bottom: '22px',
            width: `${Math.round(cardWidthPx * 1.05)}px`,
            height: '40px',
            background:
              'radial-gradient(ellipse at center, rgba(17,17,19,0.28) 0%, rgba(17,17,19,0.12) 48%, rgba(17,17,19,0) 78%)',
          }}
        />

        {/* 3D Vertical Portrait Card Planes */}
        <div className="relative flex h-full w-full items-center justify-center">
          {photos.map((photo, index) => {
            const isCenter = index === activeIndex;
            const isFeatured =
              photo.index === '07' || photo.tag.toLowerCase().includes('featured');
            return (
              <div
                key={photo.id}
                ref={(node) => {
                  cardRefs.current[index] = node;
                }}
                onClick={() => handleCardClick(photo, index)}
                onMouseEnter={() => {
                  if (isCenter) {
                    setCursor('view', 'VIEW');
                  } else {
                    setCursor('pointer');
                  }
                }}
                onMouseLeave={() => setCursor('drag', 'DRAG')}
                className="group absolute left-1/2 top-1/2 isolate will-change-transform"
                style={{
                  width: `${cardWidthPx}px`,
                  height: `${cardHeightPx}px`,
                  marginLeft: `${-cardWidthPx / 2}px`,
                  marginTop: `${-cardHeightPx / 2 - 12}px`,
                  backfaceVisibility: 'hidden',
                }}
              >
                <article
                  className={`relative h-full w-full overflow-hidden rounded-[26px] bg-[#111114] transition-shadow duration-500 ${
                    isCenter
                      ? 'shadow-[0_38px_80px_-24px_rgba(17,17,19,0.48),0_12px_28px_-10px_rgba(17,17,19,0.24)] ring-1 ring-white/55'
                      : 'shadow-[0_22px_50px_-20px_rgba(17,17,19,0.3)] ring-1 ring-black/15'
                  }`}
                >
                  {/* Full-bleed vertical portrait photograph */}
                  <img
                    src={photo.image}
                    alt={`${photo.title} — ${photo.subtitle}`}
                    draggable={false}
                    className={`h-full w-full object-cover transition-transform duration-700 ease-out ${
                      isCenter ? 'group-hover:scale-[1.035]' : ''
                    }`}
                  />

                  {/* Subtle specular glass sheen */}
                  <div
                    ref={(node) => {
                      sheenRefs.current[index] = node;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 will-change-transform"
                    style={{
                      background:
                        'linear-gradient(125deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.03) 34%, rgba(17,17,19,0.06) 66%, rgba(17,17,19,0.32) 100%)',
                    }}
                  />

                  {/* GPU-composited depth dimming scrim for receding side cards */}
                  <div
                    ref={(node) => {
                      dimRefs.current[index] = node;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#08080A] opacity-0"
                  />

                  {/* Crisp inner specular hairline */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/25"
                  />

                  {/* Top floating shot index + tag pills on center card */}
                  <div
                    className={`pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between transition-opacity duration-500 ${
                      isCenter ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08080A]/65 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F3EF] backdrop-blur-md ring-1 ring-white/15">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isFeatured ? 'bg-amber-400' : 'bg-[#F4F3EF]'
                        }`}
                      />
                      SHOT {photo.index}
                    </span>

                    <span className="rounded-full bg-[#08080A]/65 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F3EF]/90 backdrop-blur-md ring-1 ring-white/15">
                      {photo.tag}
                    </span>
                  </div>

                  {/* Frosted dark caption dock at bottom of centered portrait */}
                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-500 ${
                      isCenter ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="h-12 w-full bg-gradient-to-t from-[#08080A]/95 via-[#08080A]/60 to-transparent"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-white/15 bg-[#08080A]/90 px-4 py-3 backdrop-blur-xl">
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-semibold tracking-[-0.02em] text-[#F4F3EF]">
                          {photo.title}
                        </p>
                        <p className="mt-0.5 truncate font-serif text-xs italic text-white/75">
                          {photo.subtitle}
                        </p>
                      </div>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>

      {/* Editorial Stage Footer: Active Shot Identity, Pagination & Lightbox Trigger */}
      <div className="mx-auto mt-2 grid max-w-6xl grid-cols-1 items-center gap-6 px-6 md:grid-cols-12 md:px-10">
        {/* Left: Prev / Next magnetic buttons & compact 11-dot indicator */}
        <div className="order-2 flex items-center justify-between gap-3 md:order-1 md:col-span-4 md:justify-start">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              onMouseEnter={() => setCursor('pointer')}
              onMouseLeave={() => setCursor('default')}
              aria-label="Previous photograph"
              className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#111113]/15 bg-[#F4F3EF]/85 text-[#111113] transition-all duration-300 hover:scale-105 hover:border-[#111113] hover:bg-[#111113] hover:text-[#F4F3EF] active:scale-95"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              onMouseEnter={() => setCursor('pointer')}
              onMouseLeave={() => setCursor('default')}
              aria-label="Next photograph"
              className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#111113]/15 bg-[#F4F3EF]/85 text-[#111113] transition-all duration-300 hover:scale-105 hover:border-[#111113] hover:bg-[#111113] hover:text-[#F4F3EF] active:scale-95"
            >
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 pl-1" role="tablist" aria-label="Select photograph">
            {photos.map((p, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show ${p.title}`}
                  onClick={() => {
                    const d = circularDelta(idx, currentPosRef.current, count);
                    stepBy(Math.round(d));
                  }}
                  onMouseEnter={() => setCursor('pointer')}
                  onMouseLeave={() => setCursor('default')}
                  className="group py-2"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-6 bg-[#111113]'
                        : 'w-1.5 bg-[#111113]/25 group-hover:bg-[#111113]/55'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Active Photograph Title & Caption */}
        <div className="order-1 text-center md:order-2 md:col-span-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePhoto.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
            >
              <div className="flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#111113]/55">
                <span>SHOT {activePhoto.index}</span>
                <span className="h-1 w-1 rounded-full bg-[#111113]/30" />
                <span className="truncate">{activePhoto.tag}</span>
                <span className="h-1 w-1 rounded-full bg-[#111113]/30" />
                <span>{activePhoto.year}</span>
              </div>
              <h3 className="mt-1 font-sans text-2xl font-semibold tracking-[-0.03em] text-[#111113] sm:text-3xl">
                {activePhoto.title}
              </h3>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right: Open Lightbox CTA Pill */}
        <div className="order-3 flex justify-center md:col-span-4 md:justify-end">
          <button
            type="button"
            onClick={() => {
              setCursor('default');
              onSelectPhoto(activePhoto, activeIndex);
            }}
            onMouseEnter={() => setCursor('view', 'OPEN')}
            onMouseLeave={() => setCursor('default')}
            className="group inline-flex items-center gap-3 rounded-full bg-[#111113] px-6 py-3.5 text-sm font-medium tracking-[-0.01em] text-[#F4F3EF] shadow-[0_14px_32px_-12px_rgba(17,17,19,0.5)] transition-all duration-300 hover:scale-[1.02] hover:bg-[#1C1C20] active:scale-[0.98]"
          >
            <span>Open Lightbox</span>
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-1">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </div>

      {/* Subtle interaction micro-hint */}
      <p className="mt-7 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-[#111113]/45">
        Drag to glide &middot; Click any side portrait to focus &middot; Click center shot for Lightbox
      </p>
    </div>
  );
}
