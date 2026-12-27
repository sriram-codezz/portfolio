import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Play, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import { CAPABILITIES } from '../../data/portfolio';
import type { CursorMode } from '../../types/portfolio';

interface CapabilitiesBentoProps {
  setCursor: (mode: CursorMode, label?: string) => void;
}

interface EasingPreset {
  id: string;
  name: string;
  tagline: string;
  bezier: [number, number, number, number];
  accent: string;
}

const DRIVE_PHOTOS_URL =
  'https://drive.google.com/drive/folders/1yYzlCDctVVEM1MGWtIilyjEvL0kNcN3H?usp=sharing';

const EASING_PRESETS: EasingPreset[] = [
  {
    id: 'silk',
    name: 'Silk Editorial',
    tagline: 'Weightless gallery deceleration',
    bezier: [0.16, 1, 0.3, 1],
    accent: '#E8E4D9',
  },
  {
    id: 'magnetic',
    name: 'Magnetic Snap',
    tagline: 'Crisp tactile interface settle',
    bezier: [0.65, 0, 0.2, 1],
    accent: '#D6F599',
  },
  {
    id: 'liquid',
    name: 'Liquid Spring',
    tagline: 'Elastic overshoot with momentum',
    bezier: [0.34, 1.48, 0.64, 1],
    accent: '#B9E2FF',
  },
  {
    id: 'cinematic',
    name: 'Cinematic Slow',
    tagline: 'Measured theatrical choreography',
    bezier: [0.77, 0, 0.175, 1],
    accent: '#F5C6D6',
  },
];

function cubicAxis(u: number, p1: number, p2: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u;
}

function solveCubicBezier(
  t: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  let lo = 0;
  let hi = 1;
  let u = t;
  for (let i = 0; i < 14; i++) {
    u = (lo + hi) * 0.5;
    const x = cubicAxis(u, x1, x2);
    if (Math.abs(x - t) < 0.0004) break;
    if (x < t) lo = u;
    else hi = u;
  }
  return cubicAxis(u, y1, y2);
}

export function CapabilitiesBento({ setCursor }: CapabilitiesBentoProps) {
  const [selectedPreset, setSelectedPreset] = useState<EasingPreset>(
    EASING_PRESETS[0]
  );
  const [duration, setDuration] = useState<number>(0.9);
  const [runKey, setRunKey] = useState<number>(0);
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [rawProgress, setRawProgress] = useState<number>(0);
  const [easedProgress, setEasedProgress] = useState<number>(0);
  const [velocity, setVelocity] = useState<number>(0);

  const rafRef = useRef<number>(0);
  const labCardRef = useRef<HTMLDivElement>(null);
  const [labVisible, setLabVisible] = useState<boolean>(false);

  const triggerReplay = useCallback(() => {
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const el = labCardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setLabVisible(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!labVisible) return;
    const [x1, y1, x2, y2] = selectedPreset.bezier;
    const durationMs = duration * 1000;
    const holdMs = 520;
    const totalCycleMs = durationMs + holdMs;
    let startTime: number | null = null;
    let prevEased = 0;
    let prevTime = 0;

    const step = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
        prevTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const cycleElapsed = autoLoop ? elapsed % totalCycleMs : elapsed;
      const t = Math.min(Math.max(cycleElapsed / durationMs, 0), 1);
      const y = solveCubicBezier(t, x1, y1, x2, y2);

      const dt = Math.min(Math.max((timestamp - prevTime) / 1000, 0.008), 0.033);
      const instantVelocity = Math.min(Math.abs((y - prevEased) / dt) * 0.45, 1);

      setRawProgress(t);
      setEasedProgress(y);
      setVelocity(t >= 1 ? 0 : instantVelocity);

      prevEased = y;
      prevTime = timestamp;

      if (autoLoop || elapsed < durationMs + 40) {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [selectedPreset, duration, runKey, autoLoop, labVisible]);

  const [bx1, by1, bx2, by2] = selectedPreset.bezier;
  const mapX = (v: number) => 28 + v * 184;
  const mapY = (v: number) => 132 - v * 104;

  const curvePath = `M ${mapX(0)} ${mapY(0)} C ${mapX(bx1)} ${mapY(by1)}, ${mapX(bx2)} ${mapY(by2)}, ${mapX(1)} ${mapY(1)}`;
  const tracerX = mapX(rawProgress);
  const tracerY = mapY(easedProgress);

  const topCapabilities = CAPABILITIES.slice(0, 2);
  const bottomCapabilities = CAPABILITIES.slice(2);

  return (
    <section
      id="craft"
      className="relative w-full bg-[#ECECE8] py-24 text-[#111113] sm:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
        {/* Editorial Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-14 flex flex-col justify-between gap-6 border-b border-[#111113]/10 pb-10 lg:flex-row lg:items-end"
        >
          <div>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[#111113]/55">
              03 / SKILLS &amp; CRAFT
            </p>
            <h2 className="max-w-2xl font-sans text-4xl font-semibold tracking-[-0.035em] text-[#111113] sm:text-5xl lg:text-[56px] lg:leading-[1.03]">
              Tools, systems &amp;{' '}
              <span className="font-serif font-light italic tracking-[-0.015em]">
                what I&apos;m learning.
              </span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[#111113]/70 sm:text-[15px]">
            From C, Linux multi-boot tooling, and local AI models to creative
            editing—plus an interactive UI/Motion curve playground below.
          </p>
        </motion.div>

        {/* Tactile Rounded Bento Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Signature Card: MOTION & EASING LAB */}
          <motion.div
            ref={labCardRef}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/10 bg-[#0C0C0F] p-6 text-[#F4F3EF] shadow-[0_24px_60px_rgba(17,17,19,0.14)] will-change-transform sm:p-8 lg:col-span-7"
          >
            {/* Subtle top specular aura */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl transition-colors duration-700"
              style={{ backgroundColor: `${selectedPreset.accent}1A` }}
            />

            {/* Header */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1">
                  <Sparkles className="h-3 w-3 text-[#D6F599]" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/80">
                    UI / MOTION PLAYGROUND
                  </span>
                </div>
                <h3 className="font-sans text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                  Motion &amp; Easing Lab
                </h3>
                <p className="mt-1 text-sm text-white/60">
                  {selectedPreset.tagline}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoLoop((v) => !v)}
                  onMouseEnter={() => setCursor('pointer')}
                  onMouseLeave={() => setCursor('default')}
                  className={`rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-all active:scale-[0.97] ${
                    autoLoop
                      ? 'border-white/25 bg-white/15 text-white'
                      : 'border-white/10 bg-transparent text-white/50 hover:text-white'
                  }`}
                >
                  {autoLoop ? 'Loop On' : 'Loop Off'}
                </button>
                <button
                  type="button"
                  onClick={triggerReplay}
                  onMouseEnter={() => setCursor('play', 'PLAY')}
                  onMouseLeave={() => setCursor('default')}
                  aria-label="Replay motion curve"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-transform hover:scale-105 hover:bg-white/20 active:scale-[0.94]"
                >
                  {autoLoop ? (
                    <RotateCcw className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Preset Pills */}
            <div className="relative z-10 mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {EASING_PRESETS.map((preset) => {
                const active = preset.id === selectedPreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(preset);
                      triggerReplay();
                    }}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className={`rounded-2xl border px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.97] ${
                      active
                        ? 'border-white/30 bg-white text-[#0C0C0F] shadow-sm'
                        : 'border-white/10 bg-white/5 text-white/75 hover:border-white/20 hover:bg-white/10'
                    }`}
                  >
                    <span className="block text-xs font-semibold tracking-tight">
                      {preset.name}
                    </span>
                    <span
                      className={`mt-0.5 block font-mono text-[9px] ${
                        active ? 'text-[#0C0C0F]/65' : 'text-white/40'
                      }`}
                    >
                      {preset.bezier.join(', ')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live Bezier Curve + Live Motion Preview Stage */}
            <div className="relative z-10 mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* SVG Bezier Graph */}
              <div className="rounded-2xl border border-white/10 bg-[#131318] p-4 md:col-span-6">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
                  <span>CUBIC-BEZIER</span>
                  <span style={{ color: selectedPreset.accent }}>
                    ({bx1}, {by1}, {bx2}, {by2})
                  </span>
                </div>

                <svg
                  viewBox="0 0 240 160"
                  className="h-40 w-full overflow-visible"
                  role="img"
                  aria-label={`Bezier curve for ${selectedPreset.name}`}
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((step) => (
                    <g key={step}>
                      <line
                        x1={mapX(0)}
                        y1={mapY(step)}
                        x2={mapX(1)}
                        y2={mapY(step)}
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth="1"
                      />
                      <line
                        x1={mapX(step)}
                        y1={mapY(0)}
                        x2={mapX(step)}
                        y2={mapY(1)}
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth="1"
                      />
                    </g>
                  ))}

                  <line
                    x1={mapX(0)}
                    y1={mapY(0)}
                    x2={mapX(1)}
                    y2={mapY(1)}
                    stroke="rgba(255,255,255,0.14)"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />

                  <line
                    x1={mapX(0)}
                    y1={mapY(0)}
                    x2={mapX(bx1)}
                    y2={mapY(by1)}
                    stroke="rgba(255,255,255,0.3)"
                    strokeDasharray="2 3"
                    strokeWidth="1"
                  />
                  <line
                    x1={mapX(1)}
                    y1={mapY(1)}
                    x2={mapX(bx2)}
                    y2={mapY(by2)}
                    stroke="rgba(255,255,255,0.3)"
                    strokeDasharray="2 3"
                    strokeWidth="1"
                  />

                  <path
                    d={curvePath}
                    fill="none"
                    stroke={selectedPreset.accent}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  <circle
                    cx={mapX(bx1)}
                    cy={mapY(by1)}
                    r="4"
                    fill="#0C0C0F"
                    stroke={selectedPreset.accent}
                    strokeWidth="2"
                  />
                  <circle
                    cx={mapX(bx2)}
                    cy={mapY(by2)}
                    r="4"
                    fill="#0C0C0F"
                    stroke={selectedPreset.accent}
                    strokeWidth="2"
                  />

                  <circle
                    cx={tracerX}
                    cy={tracerY}
                    r="9"
                    fill={selectedPreset.accent}
                    opacity="0.22"
                  />
                  <circle cx={tracerX} cy={tracerY} r="4.5" fill="#FFFFFF" />
                </svg>
              </div>

              {/* Live Motion Preview Stage */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131318] p-4 md:col-span-6">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
                  <span>LIVE KINETIC STAGE</span>
                  <span>{Math.round(easedProgress * 100)}%</span>
                </div>

                {/* Sphere Translation Track */}
                <div className="my-4">
                  <div className="relative h-12 w-full overflow-hidden rounded-full border border-white/10 bg-black/40 p-1.5">
                    <div className="relative h-full w-full">
                      <div
                        className="absolute top-0 h-9 w-9 rounded-full shadow-[0_0_24px_rgba(255,255,255,0.35)]"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, #FFFFFF, ${selectedPreset.accent})`,
                          left: `calc(${Math.max(-0.02, Math.min(1.02, easedProgress))} * (100% - 2.25rem))`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Responsive Preview Card */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 font-mono text-xs font-semibold text-white"
                    style={{
                      transform: `scale(${0.86 + easedProgress * 0.18}) rotate(${(easedProgress - 0.5) * 14}deg)`,
                      borderColor: `${selectedPreset.accent}66`,
                    }}
                  >
                    UI
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between font-mono text-[10px] text-white/55">
                      <span>VELOCITY</span>
                      <span>{(velocity * 100).toFixed(0)} px/f</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-[width] duration-75"
                        style={{
                          width: `${Math.min(100, Math.max(6, velocity * 100))}%`,
                          backgroundColor: selectedPreset.accent,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Duration Slider Footer */}
            <div className="relative z-10 mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-white/75">
                <Sliders className="h-4 w-4 text-white/50" />
                <label
                  htmlFor="motion-duration-slider"
                  className="font-mono text-[11px] uppercase tracking-[0.16em]"
                >
                  Duration
                </label>
                <span
                  className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs font-medium"
                  style={{ color: selectedPreset.accent }}
                >
                  {duration.toFixed(2)}s
                </span>
              </div>

              <div className="flex flex-1 items-center gap-3 sm:max-w-xs">
                <span className="font-mono text-[10px] text-white/40">0.3s</span>
                <input
                  id="motion-duration-slider"
                  type="range"
                  min={0.3}
                  max={1.8}
                  step={0.05}
                  value={duration}
                  onChange={(e) => {
                    setDuration(parseFloat(e.target.value));
                    triggerReplay();
                  }}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
                />
                <span className="font-mono text-[10px] text-white/40">1.8s</span>
              </div>
            </div>
          </motion.div>

          {/* First 2 Real Skill Cards (Code, AI) */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {topCapabilities.map((cap, idx) => (
              <motion.article
                key={cap.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onMouseEnter={() => setCursor('pointer')}
                onMouseLeave={() => setCursor('default')}
                className="group flex flex-col justify-between rounded-[28px] border border-[#111113]/10 bg-[#F5F4F0] p-6 transition-all duration-300 ease-out will-change-transform hover:-translate-y-1 hover:border-[#111113]/20 hover:bg-white hover:shadow-[0_20px_50px_rgba(17,17,19,0.07)] sm:p-7"
              >
                <div>
                  <div className="mb-5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#111113]/45">
                      0{idx + 1}
                    </span>
                    <span className="rounded-full border border-[#111113]/10 bg-[#ECECE8] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#111113]/75">
                      {cap.metric}
                    </span>
                  </div>
                  <h3 className="font-sans text-xl font-semibold tracking-[-0.025em] text-[#111113] sm:text-2xl">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#111113]/70">
                    {cap.description}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-1.5">
                  {cap.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#111113]/10 bg-white/80 px-3 py-1 font-mono text-[10px] tracking-[0.06em] text-[#111113]/75 transition-colors group-hover:border-[#111113]/20"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.article>
            ))}
          </div>

          {/* Remaining 3 Real Skill Cards (Systems, Creative + Drive Link, Learning) in 3-column balanced row */}
          {bottomCapabilities.map((cap, idx) => {
            const isCreative =
              cap.id.toLowerCase().includes('creative') ||
              cap.title.toLowerCase().includes('creative');
            return (
              <motion.article
                key={cap.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onMouseEnter={() => setCursor('pointer')}
                onMouseLeave={() => setCursor('default')}
                className={`group flex flex-col justify-between rounded-[28px] border border-[#111113]/10 bg-[#F5F4F0] p-6 transition-all duration-300 ease-out will-change-transform hover:-translate-y-1 hover:border-[#111113]/20 hover:bg-white hover:shadow-[0_20px_50px_rgba(17,17,19,0.07)] sm:p-7 ${
                  bottomCapabilities.length === 3
                    ? 'lg:col-span-4'
                    : 'lg:col-span-6'
                }`}
              >
                <div>
                  <div className="mb-5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#111113]/45">
                      0{idx + 3}
                    </span>
                    <span className="rounded-full border border-[#111113]/10 bg-[#ECECE8] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#111113]/75">
                      {cap.metric}
                    </span>
                  </div>
                  <h3 className="font-sans text-xl font-semibold tracking-[-0.025em] text-[#111113] sm:text-2xl">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#111113]/70">
                    {cap.description}
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {cap.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#111113]/10 bg-white/80 px-3 py-1 font-mono text-[10px] tracking-[0.06em] text-[#111113]/75 transition-colors group-hover:border-[#111113]/20"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {isCreative && (
                    <a
                      href={DRIVE_PHOTOS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onMouseEnter={() => setCursor('pointer', 'DRIVE')}
                      onMouseLeave={() => setCursor('default')}
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#111113] underline decoration-[#111113]/30 underline-offset-4 transition-colors hover:decoration-[#111113]"
                    >
                      <span>Browse Photography Drive</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
