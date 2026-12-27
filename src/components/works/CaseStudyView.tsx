import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Code2, Sparkles, X } from 'lucide-react';
import type { CursorMode, Project } from '../../types/portfolio';

interface CaseStudyViewProps {
  project: Project | null;
  allProjects: Project[];
  onClose: () => void;
  onSelectProject: (project: Project) => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

const EASE_CURTAIN: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function CaseStudyView({
  project,
  allProjects,
  onClose,
  onSelectProject,
  setCursor,
}: CaseStudyViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const scrollRafRef = useRef<number>(0);
  const [focusedPlate, setFocusedPlate] = useState<string | null>(null);

  const isOpen = project !== null;
  const isPhotography = project?.id === 'photography-design';

  // Lock html scroll cleanly while Case Study overlay is open (App.tsx also pauses Lenis + body)
  useEffect(() => {
    if (!isOpen) return;

    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  // Escape key closes focused gallery plate first, then closes Case Study cleanly
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (focusedPlate) {
          setFocusedPlate(null);
        } else {
          setCursor('default');
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, focusedPlate, onClose, setCursor]);

  // Reset scroll position, GPU transforms & cursor cleanly whenever switching to another project
  useEffect(() => {
    if (!project) return;
    setCursor('default');
    setFocusedPlate(null);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
    if (heroImgRef.current) {
      heroImgRef.current.style.transform = 'translate3d(0, 0px, 0) scale(1.03)';
    }
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    return () => {
      if (scrollRafRef.current) {
        window.cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = 0;
      }
    };
  }, [project, setCursor]);

  // Compute next project for seamless handoff banner
  const nextProject = useMemo(() => {
    if (!project || allProjects.length <= 1) return null;
    const idx = allProjects.findIndex((p) => p.id === project.id);
    if (idx === -1) return allProjects[0];
    return allProjects[(idx + 1) % allProjects.length];
  }, [project, allProjects]);

  // Build gallery plates ensuring hero + complementary images have clean framing labels
  const galleryPlates = useMemo(() => {
    if (!project) return [];
    const source = project.galleryImages.length > 0 ? project.galleryImages : [project.heroImage];
    const plateNames =
      project.id === 'photography-design'
        ? [
            'SHOT 01 // ORIGINAL FRAME',
            'SHOT 02 // ORIGINAL FRAME',
            'SHOT 03 // ORIGINAL FRAME',
            'SHOT 04 // ORIGINAL FRAME',
            'SHOT 05 // ORIGINAL FRAME',
            'SHOT 06 // ORIGINAL FRAME',
          ]
        : [
            'SYSTEM OVERVIEW // 01',
            'ARCHITECTURE & UI // 02',
            'VISUAL DETAIL // 03',
            'FRAME STUDY // 04',
          ];
    return source.map((src, idx) => ({
      src,
      code: plateNames[idx % plateNames.length],
      index: String(idx + 1).padStart(2, '0'),
    }));
  }, [project]);

  // Ref-driven RAF scroll updates (zero React re-renders during scroll)
  const handleOverlayScroll = () => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const el = scrollContainerRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const progress = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
      const parallaxY = Math.min(72, el.scrollTop * 0.14) * 0.55;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (heroImgRef.current) {
        heroImgRef.current.style.transform = `translate3d(0, ${(-parallaxY).toFixed(1)}px, 0) scale(1.03)`;
      }
    });
  };

  const handleCloseClick = () => {
    setCursor('default');
    onClose();
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="case-study-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE_CURTAIN }}
          className="fixed inset-0 z-[85] bg-[#08080A] text-[#F4F3EF]"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} case study`}
        >
          {/* Cinematic Dark Curtain Wipe Reveal */}
          <motion.div
            initial={{ y: '4%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: '3%', opacity: 0 }}
            transition={{ duration: 0.55, ease: EASE_CURTAIN }}
            className="relative flex h-full w-full flex-col"
          >
            {/* Independent Lenis-isolated Scroll Container */}
            <div
              ref={scrollContainerRef}
              data-lenis-prevent
              onScroll={handleOverlayScroll}
              onWheel={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="relative h-full w-full overflow-y-auto overflow-x-clip overscroll-contain bg-[#08080A]"
            >
              {/* Sticky Obsidian Navigation Header */}
              <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08080A]/80 backdrop-blur-xl">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 md:px-10">
                  <button
                    type="button"
                    onClick={handleCloseClick}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="font-serif text-[25px] font-medium italic leading-none tracking-tight text-[#F4F3EF] transition-opacity hover:opacity-75"
                  >
                    shree.
                  </button>

                  {/* Center Breadcrumb */}
                  <div className="hidden items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-white/55 md:flex">
                    <span>PROJECTS</span>
                    <span className="text-white/25">/</span>
                    <span className="text-[#F4F3EF]">{project.title}</span>
                    <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] text-white/60">
                      {project.index} / {String(allProjects.length || 5).padStart(2, '0')}
                    </span>
                  </div>

                  {/* Close [ESC] Pill */}
                  <button
                    type="button"
                    onClick={handleCloseClick}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4F3EF] transition-all duration-300 hover:border-white/40 hover:bg-[#F4F3EF] hover:text-[#08080A]"
                  >
                    <span>Close</span>
                    <span className="hidden text-[10px] opacity-55 sm:inline">[ESC]</span>
                    <X className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90" />
                  </button>
                </div>

                {/* Live Reading Progress Hairline (pure GPU scaleX) */}
                <div className="h-[2px] w-full bg-white/[0.06]">
                  <div
                    ref={progressBarRef}
                    className="h-full w-full origin-left will-change-transform"
                    style={{
                      transform: 'scaleX(0)',
                      backgroundColor: project.accentColor,
                    }}
                  />
                </div>
              </header>

              {/* Animated Project Content Transition (Seamless Next-Project Switching) */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.52, ease: EASE_CURTAIN }}
                >
                  {/* CHAPTER 1: HERO CHAPTER */}
                  <section className="relative overflow-hidden px-5 pb-16 pt-12 sm:px-8 md:px-10 md:pb-24 md:pt-16">
                    {/* Ambient radial accent glow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full opacity-20 blur-[140px]"
                      style={{ backgroundColor: project.accentColor }}
                    />

                    <div className="relative z-10 mx-auto max-w-7xl">
                      {/* Eyebrow */}
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-white/55">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: project.accentColor }}
                        />
                        <span>PROJECTS / {project.index}</span>
                        <span className="text-white/25">&mdash;</span>
                        <span>{project.category}</span>
                      </div>

                      {/* Massive Split Display Headline */}
                      <div className="mt-6 grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
                        <div className="lg:col-span-8">
                          <h1 className="font-sans text-[clamp(2.75rem,8.4vw,7.4rem)] font-semibold uppercase leading-[0.89] tracking-[-0.045em] text-[#F4F3EF]">
                            {project.title}
                          </h1>
                          <p className="mt-4 font-serif text-[clamp(1.5rem,3.3vw,2.9rem)] font-light italic leading-[1.12] text-white/75">
                            {project.subtitle}
                          </p>
                        </div>

                        <div className="lg:col-span-4">
                          <p className="text-sm leading-relaxed text-white/65 sm:text-base">
                            {project.summary}
                          </p>

                          {(project.liveUrl || project.sourceUrl) && (
                            <div className="mt-6 flex flex-wrap items-center gap-3">
                              {project.liveUrl && (
                                <a
                                  href={project.liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onMouseEnter={() => setCursor('pointer')}
                                  onMouseLeave={() => setCursor('default')}
                                  className="group inline-flex items-center gap-2 rounded-full bg-[#F4F3EF] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#08080A] transition-all duration-300 hover:scale-[1.02] hover:bg-white"
                                >
                                  <span>Live Demo / Open</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                </a>
                              )}
                              {project.sourceUrl && (
                                <a
                                  href={project.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onMouseEnter={() => setCursor('pointer')}
                                  onMouseLeave={() => setCursor('default')}
                                  className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#F4F3EF] transition-all duration-300 hover:border-white/45 hover:bg-white/10"
                                >
                                  <Code2 className="h-3.5 w-3.5 text-white/75" />
                                  <span>View Source on GitHub</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Full-bleed Hero Plate with Subtle Parallax & Scale-in */}
                      <motion.div
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.75, ease: EASE_CURTAIN }}
                        className="relative mt-10 overflow-hidden rounded-[24px] border border-white/[0.12] bg-[#101014] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] md:mt-14 md:rounded-[30px]"
                      >
                        <div className="aspect-[16/10] max-h-[72vh] w-full overflow-hidden sm:aspect-[16/9]">
                          <img
                            ref={heroImgRef}
                            src={project.heroImage}
                            alt={`${project.title} flagship visual`}
                            draggable={false}
                            className="h-[112%] w-full object-cover will-change-transform"
                            style={{
                              transform: 'translate3d(0, 0px, 0) scale(1.03)',
                            }}
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-[24px] ring-1 ring-inset ring-white/15 md:rounded-[30px]"
                        />
                      </motion.div>

                      {/* Architectural Metadata Grid */}
                      <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-7 border-t border-white/[0.12] pt-8 sm:grid-cols-3 lg:grid-cols-5">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Client
                          </p>
                          <p className="mt-2 text-sm font-medium text-[#F4F3EF]">{project.client}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Role
                          </p>
                          <p className="mt-2 text-sm font-medium text-[#F4F3EF]">{project.role}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Year
                          </p>
                          <p className="mt-2 font-mono text-sm text-[#F4F3EF]">{project.year}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Deliverables
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-white/80">
                            {project.deliverables.slice(0, 3).join(' · ')}
                          </p>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Tools
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-white/80">
                            {project.tools.join(' · ')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* CHAPTER 2: IMPACT METRICS MOMENT */}
                  {project.metrics.length > 0 && (
                    <section className="relative border-y border-white/10 bg-[#0D0D12]/80 px-5 py-16 sm:px-8 md:px-10 md:py-24">
                      <div className="mx-auto max-w-7xl">
                        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-white/45">
                          01 &mdash; MEASURED IMPACT
                        </p>

                        <div
                          className={`mt-10 grid grid-cols-1 gap-10 sm:grid-cols-2 ${
                            project.metrics.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                          }`}
                        >
                          {project.metrics.map((metric, idx) => (
                            <div
                              key={`${metric.label}-${idx}`}
                              className="relative border-l border-white/[0.12] pl-6"
                            >
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -left-3 top-2 h-16 w-28 rounded-full opacity-20 blur-2xl"
                                style={{ backgroundColor: project.accentColor }}
                              />
                              <p className="relative font-sans text-[clamp(2.75rem,5.2vw,4.6rem)] font-light leading-none tracking-[-0.045em] text-[#F4F3EF]">
                                {metric.value}
                              </p>
                              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-white/55">
                                {metric.label}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* CHAPTER 3: NARRATIVE & MOTION DIRECTION HIGHLIGHT */}
                  <section className="px-5 py-20 sm:px-8 md:px-10 md:py-28">
                    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
                      {/* Left: Challenge vs Approach Editorial Columns */}
                      <div className="space-y-14 lg:col-span-7">
                        <div>
                          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-white/45">
                            <span>02</span>
                            <span className="h-px w-8 bg-white/20" />
                            <span>THE CHALLENGE</span>
                          </div>
                          <h2 className="mt-4 font-serif text-3xl font-light italic leading-snug text-[#F4F3EF] sm:text-4xl">
                            The engineering &amp; design problem.
                          </h2>
                          <p className="mt-5 text-base leading-[1.8] text-white/70 sm:text-lg">
                            {project.challenge}
                          </p>
                        </div>

                        <div className="border-t border-white/10 pt-12">
                          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-white/45">
                            <span>03</span>
                            <span className="h-px w-8 bg-white/20" />
                            <span>THE APPROACH</span>
                          </div>
                          <h2 className="mt-4 font-serif text-3xl font-light italic leading-snug text-[#F4F3EF] sm:text-4xl">
                            Systems architecture meets visual craft.
                          </h2>
                          <p className="mt-5 text-base leading-[1.8] text-white/70 sm:text-lg">
                            {project.approach}
                          </p>
                        </div>
                      </div>

                      {/* Right: Motion Direction Highlight Card */}
                      <div className="lg:col-span-5">
                        <div className="sticky top-28 overflow-hidden rounded-[26px] border border-white/[0.14] bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-7 shadow-[0_30px_80px_-25px_rgba(0,0,0,0.85)] sm:p-9">
                          {/* Accent top glow */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full opacity-25 blur-3xl"
                            style={{ backgroundColor: project.accentColor }}
                          />

                          <div className="relative z-10">
                            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-white/85">
                              <Sparkles
                                className="h-3.5 w-3.5"
                                style={{ color: project.accentColor }}
                              />
                              <span>Architecture &amp; Craft</span>
                            </div>

                            <h3 className="mt-6 font-sans text-2xl font-semibold tracking-[-0.03em] text-[#F4F3EF]">
                              Architecture &amp; Build Highlight
                            </h3>

                            <p className="mt-4 text-sm leading-[1.8] text-white/75 sm:text-base">
                              {project.motionHighlight}
                            </p>

                            {/* Stylized Telemetry / Response Profile Visual */}
                            <div className="mt-7 rounded-2xl border border-white/10 bg-[#08080A]/80 p-4">
                              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                                <span>SYSTEM &amp; MOTION PROFILE</span>
                                <span style={{ color: project.accentColor }}>PRODUCTION BUILD</span>
                              </div>
                              <svg
                                viewBox="0 0 280 72"
                                className="mt-3 h-16 w-full overflow-visible"
                                aria-hidden="true"
                              >
                                <line
                                  x1="8"
                                  y1="62"
                                  x2="272"
                                  y2="62"
                                  stroke="rgba(255,255,255,0.12)"
                                  strokeWidth="1"
                                />
                                <line
                                  x1="8"
                                  y1="12"
                                  x2="272"
                                  y2="12"
                                  stroke="rgba(255,255,255,0.08)"
                                  strokeDasharray="3 4"
                                  strokeWidth="1"
                                />
                                <path
                                  d="M 8 62 C 62 62, 68 12, 160 12 C 218 12, 236 12, 272 12"
                                  fill="none"
                                  stroke={project.accentColor}
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                />
                                <circle cx="8" cy="62" r="3.5" fill="#F4F3EF" />
                                <circle cx="272" cy="12" r="3.5" fill={project.accentColor} />
                              </svg>
                            </div>

                            {/* Deliverables & Stack Pills */}
                            <div className="mt-7 border-t border-white/10 pt-6">
                              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                                Deliverables &amp; Stack
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {project.deliverables.map((item) => (
                                  <span
                                    key={item}
                                    className="rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/75"
                                  >
                                    {item}
                                  </span>
                                ))}
                                {project.tools.map((tool) => (
                                  <span
                                    key={tool}
                                    className="rounded-full border border-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/50"
                                  >
                                    {tool}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* CHAPTER 4: TILTED 3D PERSPECTIVE MULTI-SCREEN GALLERY (CONTRA-INSPIRED) */}
                  <section className="relative overflow-hidden border-t border-white/10 bg-[#0A0A0E] px-5 py-20 sm:px-8 md:px-10 md:py-28">
                    <div className="mx-auto max-w-7xl">
                      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-white/45">
                            04 &mdash; VISUAL &amp; SYSTEM PLATES
                          </p>
                          <h2 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.035em] text-[#F4F3EF] sm:text-4xl md:text-5xl">
                            Interface &amp;{' '}
                            <span className="font-serif font-light italic">Visual Gallery.</span>
                          </h2>
                        </div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">
                          Hover plates to align perspective &middot; Click to inspect
                        </p>
                      </div>

                      {/* 3D Angled Perspective Stage */}
                      <div
                        className="mt-14 md:mt-16"
                        style={{ perspective: '1600px', perspectiveOrigin: '50% 45%' }}
                      >
                        <div
                          className={
                            isPhotography
                              ? 'grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-9'
                              : 'grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10'
                          }
                        >
                          {galleryPlates.map((plate, idx) => {
                            const isEven = idx % 2 === 0;
                            const tiltClass = isEven
                              ? 'md:[transform:rotateX(8deg)_rotateY(6deg)_rotateZ(-1.8deg)]'
                              : 'md:[transform:rotateX(8deg)_rotateY(-6deg)_rotateZ(1.8deg)]';

                            return (
                              <button
                                key={`${plate.src}-${idx}`}
                                type="button"
                                onClick={() => setFocusedPlate(plate.src)}
                                onMouseEnter={() => setCursor('view', 'ZOOM')}
                                onMouseLeave={() => setCursor('default')}
                                className={`group relative block w-full text-left transition-transform duration-500 ease-out will-change-transform ${tiltClass} md:hover:[transform:rotateX(0deg)_rotateY(0deg)_rotateZ(0deg)_translate3d(0,-6px,32px)_scale(1.02)]`}
                              >
                                <div className="overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#121218] shadow-[0_36px_80px_-24px_rgba(0,0,0,0.92)] transition-colors duration-500 group-hover:border-white/30">
                                  {/* Frame Header: Fine-Art Gallery Strip for Photography vs Dark Browser Chrome for Software */}
                                  <div className="flex items-center justify-between border-b border-white/10 bg-[#16161D] px-4 py-3">
                                    {isPhotography ? (
                                      <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: project.accentColor }}
                                      />
                                    ) : (
                                      <div className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-white/15 transition-colors group-hover:bg-[#FF5F56]" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-white/15 transition-colors group-hover:bg-[#FFBD2E]" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-white/15 transition-colors group-hover:bg-[#27C93F]" />
                                      </div>
                                    )}
                                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45 transition-colors group-hover:text-white/80">
                                      {plate.code}
                                    </span>
                                    <ArrowUpRight className="h-3.5 w-3.5 text-white/35 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                                  </div>

                                  {/* Screen / Portrait Frame Artwork */}
                                  <div
                                    className={`relative w-full overflow-hidden bg-[#0E0E13] ${
                                      isPhotography ? 'aspect-[3/4]' : 'aspect-[16/10]'
                                    }`}
                                  >
                                    <img
                                      src={plate.src}
                                      alt={`${project.title} plate ${plate.index}`}
                                      draggable={false}
                                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                                    />
                                    <div
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/[0.06] opacity-80 transition-opacity duration-500 group-hover:opacity-40"
                                    />
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* PROJECT EXTERNAL LINKS FOOTER BAND */}
                  {(project.liveUrl || project.sourceUrl) && (
                    <section className="border-t border-white/[0.12] bg-[#0B0B10] px-5 py-12 sm:px-8 md:px-10 md:py-16">
                      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/45">
                            EXPLORE {project.title}
                          </p>
                          <p className="mt-2 font-serif text-2xl font-light italic text-[#F4F3EF] sm:text-3xl">
                            Inspect the live build or read the source directly.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3.5">
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onMouseEnter={() => setCursor('pointer')}
                              onMouseLeave={() => setCursor('default')}
                              className="group inline-flex items-center gap-2.5 rounded-full bg-[#F4F3EF] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#08080A] transition-all duration-300 hover:scale-[1.02] hover:bg-white"
                            >
                              <span>Live Demo / Open</span>
                              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                            </a>
                          )}
                          {project.sourceUrl && (
                            <a
                              href={project.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onMouseEnter={() => setCursor('pointer')}
                              onMouseLeave={() => setCursor('default')}
                              className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.05] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F4F3EF] transition-all duration-300 hover:border-white/45 hover:bg-white/10"
                            >
                              <Code2 className="h-4 w-4 text-white/75" />
                              <span>View Source on GitHub</span>
                              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* CHAPTER 5: GIANT NEXT PROJECT HANDOFF BANNER */}
                  {nextProject && (
                    <section className="relative border-t border-white/[0.12]">
                      <button
                        type="button"
                        onClick={() => onSelectProject(nextProject)}
                        onMouseEnter={() => setCursor('view', 'NEXT')}
                        onMouseLeave={() => setCursor('default')}
                        className="group relative block w-full overflow-hidden bg-[#08080A] px-5 py-20 text-left sm:px-8 md:px-10 md:py-28"
                      >
                        {/* Subtle Next Project Artwork Peeking on Hover */}
                        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-20 transition-all duration-700 group-hover:scale-[1.03] group-hover:opacity-35">
                          <img
                            src={nextProject.heroImage}
                            alt=""
                            draggable={false}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/75 to-[#08080A]/80" />
                        </div>

                        <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-end">
                          <div>
                            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-white/55">
                              <span>NEXT PROJECT</span>
                              <span className="h-px w-8 bg-white/25" />
                              <span>{nextProject.index}</span>
                            </div>

                            <h2 className="mt-4 font-sans text-[clamp(2.5rem,7.2vw,6.2rem)] font-semibold uppercase leading-[0.9] tracking-[-0.045em] text-[#F4F3EF] transition-transform duration-500 group-hover:translate-x-2">
                              {nextProject.title}
                            </h2>

                            <p className="mt-3 font-serif text-xl italic text-white/65 sm:text-2xl">
                              {nextProject.subtitle} &mdash; {nextProject.year}
                            </p>
                          </div>

                          <div className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/[0.06] text-[#F4F3EF] backdrop-blur-md transition-all duration-500 group-hover:scale-110 group-hover:border-[#F4F3EF] group-hover:bg-[#F4F3EF] group-hover:text-[#08080A] md:h-20 md:w-20">
                            <ArrowRight className="h-6 w-6 transition-transform duration-300 group-hover:translate-x-1 md:h-7 md:w-7" />
                          </div>
                        </div>
                      </button>
                    </section>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Inline Focused Plate Lightbox (click any tilted gallery plate to inspect full-size) */}
            <AnimatePresence>
              {focusedPlate && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  onClick={() => setFocusedPlate(null)}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-5 backdrop-blur-xl sm:p-10"
                >
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE_CURTAIN }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative max-h-[88vh] max-w-5xl overflow-hidden rounded-[24px] border border-white/20 bg-[#101014] shadow-2xl"
                  >
                    <img
                      src={focusedPlate}
                      alt={`${project.title} zoomed plate`}
                      draggable={false}
                      className="max-h-[86vh] w-auto object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setFocusedPlate(null)}
                      aria-label="Close plate preview"
                      className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-black"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
