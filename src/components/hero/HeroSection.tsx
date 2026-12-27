import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Camera, Terminal } from 'lucide-react';
import { HeroCanvas } from './HeroCanvas';
import { HeroPortraitCanvas } from './HeroPortraitCanvas';
import { SITE_CONFIG } from '../../data/portfolio';
import type { CursorMode } from '../../types/portfolio';

interface HeroSectionProps {
  onExploreWork: () => void;
  onOpenWorld: () => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

const VELORA_URL = 'https://velora-ide.vercel.app/';
const PORTRAIT_CUTOUT_SRC = '/assets/portrait-shree-cutout.png';

export function HeroSection({
  onExploreWork,
  onOpenWorld,
  setCursor,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = (e.clientX - rect.left) / rect.width - 0.5;
    pointerRef.current.y = (e.clientY - rect.top) / rect.height - 0.5;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#ECECE8] text-[#111113]"
    >
      {/* Layer 0: Silky 60fps Three.js luminous alabaster shader & floating depth dust */}
      <HeroCanvas />

      {/* Layer 1: Soft radial backlit studio glow behind Sriram's transparent cutout */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 46% 56% at 50% 48%, rgba(255,255,255,0.72) 0%, rgba(244,243,239,0.28) 46%, transparent 74%)',
        }}
      />

      {/* Layer 2: Seamless Transparent Full Portrait + Organic WebGL Hair-Float Shader */}
      <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <HeroPortraitCanvas
          src={PORTRAIT_CUTOUT_SRC}
          alt="Full backlit monochrome portrait of Sriram Kumar (Shree)"
          pointerRef={pointerRef}
        />

        {/* Delicate top scrim for floating navigation clarity */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#ECECE8]/75 via-[#ECECE8]/20 to-transparent" />

        {/* Compact bottom alabaster melt kept cleanly below chin (taller on mobile behind bottom dock) */}
        <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#ECECE8] via-[#ECECE8]/85 to-transparent md:h-[20%] md:via-[#ECECE8]/75" />
      </div>

      {/* Subtle architectural editorial frame hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14"
      >
        <div className="h-full w-full border-x border-[#111113]/[0.06]" />
      </div>

      {/* Layer 3: Editorial Foreground Content */}
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-col justify-between px-6 pb-8 pt-32 sm:px-10 sm:pb-10 sm:pt-32 md:pt-24 lg:px-14 lg:pb-10 lg:pt-24">
        {/* Top Editorial Eyebrow Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#111113]/10 pb-3.5"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#111113]/15 bg-[#F4F3EF]/85 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#111113]" />
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#111113]/90 sm:text-[11px]">
              SRIRAM KUMAR (SHREE) · B.TECH AI &amp; DS · SALEM, TN
            </p>
          </div>

          <div className="flex items-center gap-2.5 rounded-full border border-[#111113]/15 bg-[#F4F3EF]/85 px-3.5 py-1.5 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-65" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            <span className="font-mono text-[10px] tracking-[0.06em] text-[#111113]/90 sm:text-[11px]">
              {SITE_CONFIG.availability}
            </span>
          </div>
        </motion.div>

        {/* Center Clear Breathing Zone — keeps Sriram's full portrait, eyes & floating hair unobstructed */}
        <div
          onMouseEnter={() => setCursor('view', 'SHREE')}
          onMouseLeave={() => setCursor('default')}
          className="my-auto flex min-h-[44vh] flex-col justify-end pb-3 pt-44 sm:min-h-[46vh] md:pt-8 lg:min-h-[48vh]"
        >
          {/* Monumental Split Headline — flanking lower-left & lower-right clear of face */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 items-end gap-2 lg:grid-cols-12"
          >
            <span className="block font-serif text-[clamp(2.65rem,5.4vw,5.4rem)] font-light italic leading-[0.88] tracking-[-0.025em] text-[#111113] drop-shadow-[0_6px_28px_rgba(236,236,232,0.95)] lg:col-span-5">
              Software,
              <span className="block">from</span>
            </span>
            <span className="hidden lg:col-span-2 lg:block" aria-hidden="true" />
            <span className="block font-sans text-[clamp(2.4rem,4.9vw,4.9rem)] font-semibold leading-[0.9] tracking-[-0.045em] text-[#111113] drop-shadow-[0_6px_28px_rgba(236,236,232,0.95)] lg:col-span-5 lg:text-right">
              systems
              <span className="block">
                to screen
                <span className="font-serif font-light italic text-[#111113]/70">
                  .
                </span>
              </span>
            </span>
          </motion.h1>
        </div>

        {/* Bottom Editorial Dock: Concise Bio | Scroll Medallion | Real Action CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 items-end gap-6 border-t border-[#111113]/15 pt-5 lg:grid-cols-12"
        >
          {/* Left: Sriram's Real Bio */}
          <div className="lg:col-span-5">
            <p className="max-w-md text-sm leading-relaxed text-[#111113]/85 sm:text-[15px]">
              First-year AI &amp; DS student at V.S.B. Engineering College.
              Creator of Velora Cloud IDE, Vela offline Voice AI, and VelFlow
              Vulkan 120 fps plugin.
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#111113]/55">
              {SITE_CONFIG.coordinates} — {SITE_CONFIG.location}
            </p>
          </div>

          {/* Center: Animated Circular Scroll Medallion */}
          <div className="hidden justify-center lg:col-span-2 lg:flex">
            <button
              type="button"
              onClick={onExploreWork}
              onMouseEnter={() => setCursor('pointer', 'SCROLL')}
              onMouseLeave={() => setCursor('default')}
              aria-label="Scroll to builds orbit"
              className="group relative flex h-[82px] w-[82px] items-center justify-center rounded-full border border-[#111113]/15 bg-[#ECECE8]/80 transition-transform duration-300 ease-out hover:scale-105 active:scale-95"
            >
              <svg
                viewBox="0 0 100 100"
                className="h-[72px] w-[72px] animate-[spin_18s_linear_infinite]"
                aria-hidden="true"
              >
                <defs>
                  <path
                    id="heroMedallionPath"
                    d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                  />
                </defs>
                <text className="fill-[#111113]/75 font-mono text-[8.2px] uppercase tracking-[0.22em]">
                  <textPath href="#heroMedallionPath">
                    SCROLL TO EXPLORE • SRIRAM KUMAR •
                  </textPath>
                </text>
              </svg>
              <span className="absolute flex h-8 w-8 items-center justify-center rounded-full bg-[#111113] text-[#F4F3EF] transition-transform duration-300 group-hover:translate-y-0.5">
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>

          {/* Right: Real Magnetic Pill CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 lg:col-span-5 lg:justify-end">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={onExploreWork}
              onMouseEnter={() => setCursor('pointer', 'BUILDS')}
              onMouseLeave={() => setCursor('default')}
              className="group inline-flex items-center gap-2 rounded-full bg-[#111113] px-5 py-3 text-sm font-medium text-[#F4F3EF] shadow-[0_12px_30px_rgba(17,17,19,0.18)] transition-colors hover:bg-[#1E1E22] active:scale-[0.97]"
            >
              <span>Explore Builds</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </motion.button>

            <motion.a
              href={VELORA_URL}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setCursor('pointer', 'VELORA')}
              onMouseLeave={() => setCursor('default')}
              className="group inline-flex items-center gap-2 rounded-full border border-[#111113]/20 bg-white/80 px-4 py-3 text-sm font-medium text-[#111113] backdrop-blur-md transition-colors hover:border-[#111113]/40 hover:bg-white active:scale-[0.97]"
            >
              <Terminal className="h-3.5 w-3.5 text-[#111113]/75" />
              <span>Try Velora</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </motion.a>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={onOpenWorld}
              onMouseEnter={() => setCursor('explore', 'PHOTOS')}
              onMouseLeave={() => setCursor('default')}
              className="group inline-flex items-center gap-2 rounded-full border border-[#111113]/15 bg-[#ECECE8]/85 px-4 py-3 text-sm font-medium text-[#111113] backdrop-blur-md transition-colors hover:border-[#111113]/35 hover:bg-white active:scale-[0.97]"
            >
              <Camera className="h-3.5 w-3.5 text-[#111113]/75" />
              <span>Photography</span>
            </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
