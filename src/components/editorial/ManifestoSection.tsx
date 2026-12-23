import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { MARQUEE_ITEMS } from '../../data/portfolio';
import type { CursorMode } from '../../types/portfolio';

const EASE_SILK: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface ManifestoSectionProps {
  setCursor: (mode: CursorMode, label?: string) => void;
}

interface ManifestoToken {
  text: string;
  italic?: boolean;
}

const MANIFESTO_TOKENS: ManifestoToken[] = [
  { text: 'I' },
  { text: 'started' },
  { text: 'with' },
  { text: 'C' },
  { text: 'and' },
  { text: 'front-end' },
  { text: 'web,' },
  { text: 'then' },
  { text: 'got' },
  { text: 'curious' },
  { text: 'about' },
  { text: 'what' },
  { text: 'runs' },
  { text: 'underneath:', italic: true },
  { text: 'operating' },
  { text: 'systems,' },
  { text: 'local' },
  { text: 'AI,', italic: true },
  { text: 'and' },
  { text: 'the' },
  { text: 'tools' },
  { text: 'developers' },
  { text: 'use' },
  { text: 'every' },
  { text: 'day.' },
  { text: 'Velora,', italic: true },
  { text: 'Vela,', italic: true },
  { text: 'and' },
  { text: 'VelFlow', italic: true },
  { text: 'grew' },
  { text: 'out' },
  { text: 'of' },
  { text: 'that.' },
];

function DualRowMarquee({
  items,
  setCursor,
}: {
  items: string[];
  setCursor: (mode: CursorMode, label?: string) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackARef = useRef<HTMLDivElement>(null);
  const trackBRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let offsetA = 0;
    let offsetB = 0;
    let currentSpeed = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let isVisible = true;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(wrapper);

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      if (!isVisible) return;

      const targetSpeed = hoveredRef.current ? 0.22 : 1;
      currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 5.0);

      const trackA = trackARef.current;
      const trackB = trackBRef.current;

      if (trackA) {
        const halfWidthA = trackA.scrollWidth / 2;
        if (halfWidthA > 0) {
          offsetA -= 48 * currentSpeed * dt;
          if (Math.abs(offsetA) >= halfWidthA) offsetA += halfWidthA;
          trackA.style.transform = `translate3d(${offsetA}px, 0, 0)`;
        }
      }

      if (trackB) {
        const halfWidthB = trackB.scrollWidth / 2;
        if (halfWidthB > 0) {
          offsetB += 38 * currentSpeed * dt;
          if (offsetB >= 0) offsetB -= halfWidthB;
          trackB.style.transform = `translate3d(${offsetB}px, 0, 0)`;
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const rowAItems = [...items, ...items];
  const reversed = [...items].reverse();
  const rowBItems = [...reversed, ...reversed];

  return (
    <div
      ref={wrapperRef}
      onMouseEnter={() => {
        hoveredRef.current = true;
        setCursor('drag', 'BUILD');
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        setCursor('default');
      }}
      className="group relative mt-20 overflow-hidden border-y border-[#111113]/10 py-8 sm:mt-24 sm:py-10"
    >
      {/* Edge fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F2F1EC] to-transparent sm:w-32"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F2F1EC] to-transparent sm:w-32"
      />

      {/* Row 1: Bold Sans Editorial Drift Left */}
      <div
        ref={trackARef}
        className="flex w-max items-center will-change-transform"
      >
        {rowAItems.map((item, idx) => (
          <div
            key={`row-a-${idx}`}
            className="flex shrink-0 items-center gap-7 pr-7 sm:gap-10 sm:pr-10"
          >
            <span className="font-sans text-2xl font-medium tracking-[-0.03em] text-[#111113]/85 transition-colors duration-300 group-hover:text-[#111113] sm:text-4xl">
              {item}
            </span>
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rotate-45 bg-[#111113]/30"
            />
          </div>
        ))}
      </div>

      {/* Row 2: Italic Serif Editorial Drift Right */}
      <div
        ref={trackBRef}
        className="mt-4 flex w-max items-center will-change-transform sm:mt-5"
      >
        {rowBItems.map((item, idx) => (
          <div
            key={`row-b-${idx}`}
            className="flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8"
          >
            <span className="rounded-full border border-[#111113]/15 bg-white/60 px-5 py-1.5 font-serif text-xl font-light italic tracking-[-0.01em] text-[#111113]/75 sm:px-6 sm:py-2 sm:text-3xl">
              {item}
            </span>
            <span
              aria-hidden="true"
              className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#111113]/30"
            >
              ✦
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ManifestoSection({ setCursor }: ManifestoSectionProps) {
  const revealRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Zero-re-render, GPU-composited scroll progress word illumination
  useEffect(() => {
    const container = revealRef.current;
    if (!container) return;

    let isVisible = false;
    let rafPending = false;
    const total = MANIFESTO_TOKENS.length;

    const updateWords = () => {
      rafPending = false;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const startY = vh * 0.88;
      const endY = vh * 0.34;
      const span = Math.max(rect.height + (startY - endY), 1);
      const progress = Math.min(Math.max((startY - rect.top) / span, 0), 1);

      for (let i = 0; i < total; i++) {
        const el = wordRefs.current[i];
        if (!el) continue;
        const wStart = i / total;
        const wEnd = Math.min((i + 1.45) / total, 1);
        const local = Math.min(
          Math.max((progress - wStart) / Math.max(wEnd - wStart, 0.001), 0),
          1
        );
        const opacity = 0.16 + local * 0.84;
        const y = (1 - local) * 5;
        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }
    };

    const scheduleUpdate = () => {
      if (!isVisible || rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(updateWords);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
        if (isVisible) scheduleUpdate();
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0 }
    );
    observer.observe(container);

    // Initial paint
    updateWords();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  return (
    <section
      id="manifesto"
      className="relative w-full bg-[#F2F1EC] pb-20 pt-24 text-[#111113] sm:pb-28 sm:pt-32"
    >
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
        {/* Eyebrow & Index */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.65, ease: EASE_SILK }}
          className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#111113]/10 pb-5"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#111113]/55">
            01 — ORIGIN &amp; PHILOSOPHY
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#111113]/45">
            SYSTEMS × LOCAL AI × VISUAL CRAFT
          </p>
        </motion.div>

        {/* Word-by-Word Scroll-Progress Masked Reveal (Sriram's exact story) */}
        <div ref={revealRef} className="relative max-w-5xl py-4 sm:py-8">
          <p className="text-[clamp(1.85rem,4.3vw,3.95rem)] leading-[1.16] tracking-[-0.03em] text-[#111113]">
            {MANIFESTO_TOKENS.map((token, index) => (
              <span
                key={`${token.text}-${index}`}
                className="relative mr-[0.26em] inline-block"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none select-none opacity-[0.14] ${
                    token.italic
                      ? 'font-serif font-light italic'
                      : 'font-sans font-medium'
                  }`}
                >
                  {token.text}
                </span>
                <span
                  ref={(el) => {
                    wordRefs.current[index] = el;
                  }}
                  style={{ opacity: 0.16, transform: 'translate3d(0, 5px, 0)' }}
                  className={`absolute inset-0 will-change-transform ${
                    token.italic
                      ? 'font-serif font-light italic'
                      : 'font-sans font-medium'
                  }`}
                >
                  {token.text}
                </span>
              </span>
            ))}
          </p>
        </div>

        {/* Supporting Real Pillars */}
        <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[#111113]/10 pt-8 sm:grid-cols-3">
          {[
            {
              tag: '01 / SYSTEMS FIRST',
              body: 'From C fundamentals, Linux multi-boot environments, and Vulkan GPU shaders to real Linux PTY sandboxes that run 28 languages live.',
            },
            {
              tag: '02 / LOCAL-FIRST AI',
              body: 'Offline ONNX voice engines and quantized Ollama LLMs engineered to stay fast, private, and usable on everyday consumer hardware.',
            },
            {
              tag: '03 / SCREEN & LENS',
              body: 'Pairing tactile interfaces and fluid motion choreography with original photography, color grading, and visual storytelling.',
            },
          ].map((pillar, idx) => (
            <motion.div
              key={pillar.tag}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.18 }}
              transition={{ duration: 0.6, delay: idx * 0.08, ease: EASE_SILK }}
              className="will-change-transform"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#111113]/45">
                {pillar.tag}
              </span>
              <p className="mt-2 text-sm leading-relaxed text-[#111113]/75">
                {pillar.body}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Silky Dual-Row Infinite Marquee */}
      <DualRowMarquee items={MARQUEE_ITEMS} setCursor={setCursor} />
    </section>
  );
}
