import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Layers,
  List,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../../data/portfolio';
import type { CursorMode, LabItem } from '../../types/portfolio';
import { CoverflowCarousel } from './CoverflowCarousel';
import { KineticIndexReel } from './KineticIndexReel';

interface SelectedWorksSectionProps {
  photos: LabItem[];
  setCursor: (mode: CursorMode, label?: string) => void;
}

type ViewMode = 'coverflow' | 'index';
type LightboxFit = 'fill' | 'contain';

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function SelectedWorksSection({
  photos,
  setCursor,
}: SelectedWorksSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#index') {
      return 'index';
    }
    return 'coverflow';
  });
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxFit, setLightboxFit] = useState<LightboxFit>('fill');

  // Listen to custom event 'shree:open-index' and #index / #photos hash changes
  useEffect(() => {
    const openIndexView = () => {
      setViewMode('index');
    };

    const handleHashChange = () => {
      if (window.location.hash === '#index') {
        setViewMode('index');
      } else if (window.location.hash === '#photos') {
        setViewMode('coverflow');
      }
    };

    window.addEventListener('shree:open-index', openIndexView);
    window.addEventListener('hashchange', handleHashChange);

    return () => {
      window.removeEventListener('shree:open-index', openIndexView);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const isDark = viewMode === 'index';

  // Notify global Navigation / App shell whenever Photography switches between light 3D Flow and dark Kinetic Index
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('shree:photos-mode', {
        detail: { dark: isDark },
      })
    );
  }, [isDark]);

  const activeLightboxPhoto =
    lightboxIndex !== null && photos[lightboxIndex] ? photos[lightboxIndex] : null;

  const stepLightbox = useCallback(
    (delta: number) => {
      if (photos.length === 0) return;
      setLightboxIndex((prev) => {
        if (prev === null) return 0;
        const next = ((prev + delta) % photos.length + photos.length) % photos.length;
        setActiveIndex(next);
        return next;
      });
    },
    [photos.length]
  );

  // Lock background scroll & enable ESC + Left/Right navigation while Photo Lightbox is open
  useEffect(() => {
    if (lightboxIndex === null) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCursor('default');
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, stepLightbox, setCursor]);

  const handleOpenPhoto = useCallback(
    (_photo: LabItem, index: number) => {
      setActiveIndex(index);
      setLightboxFit('fill');
      setLightboxIndex(index);
      setCursor('default');
    },
    [setCursor]
  );

  const totalPadded = String(photos.length).padStart(2, '0');
  const activePadded = String(Math.min(activeIndex + 1, Math.max(1, photos.length))).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      id="photos"
      data-theme={isDark ? 'dark' : 'light'}
      className={`relative w-full overflow-x-clip py-24 transition-colors duration-700 ease-out md:py-32 ${
        isDark ? 'bg-[#08080A] text-[#F4F3EF]' : 'bg-[#E6E6E2] text-[#111113]'
      }`}
    >
      {/* Dedicated #index anchor target so clicking Index in global nav scrolls cleanly here */}
      <div id="index" aria-hidden="true" className="pointer-events-none absolute -top-20 left-0 h-px w-px" />

      {/* Subtle architectural top transition gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 transition-opacity duration-700"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(16,16,20,0.85) 0%, rgba(8,8,10,0) 100%)'
            : 'linear-gradient(180deg, rgba(236,236,232,0.95) 0%, rgba(230,230,226,0) 100%)',
        }}
      />

      {/* Editorial Section Header */}
      <div className="relative z-10 mx-auto mb-12 max-w-7xl px-6 md:mb-16 md:px-10">
        {/* Eyebrow + Drive Link + View-Mode Pill Toggle */}
        <div
          className={`flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-center lg:justify-between ${
            isDark ? 'border-white/[0.12]' : 'border-[#111113]/[0.12]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3.5">
            <span
              className={`h-2 w-2 rounded-full transition-colors duration-500 ${
                isDark ? 'bg-[#00F0FF]' : 'bg-[#111113]'
              }`}
            />
            <p
              className={`font-mono text-xs uppercase tracking-[0.22em] transition-colors duration-500 ${
                isDark ? 'text-white/65' : 'text-[#111113]/65'
              }`}
            >
              02 / Photography &mdash; {totalPadded} Original Shots &middot; {activePadded} / {totalPadded}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* More on Drive external link */}
            <a
              href={SITE_CONFIG.drivePhotosUrl}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => setCursor('pointer')}
              onMouseLeave={() => setCursor('default')}
              className={`group inline-flex items-center gap-1.5 rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-all duration-300 ${
                isDark
                  ? 'border-white/20 bg-white/5 text-[#F4F3EF] hover:border-white/45 hover:bg-white/10'
                  : 'border-[#111113]/15 bg-[#F4F3EF]/80 text-[#111113] hover:border-[#111113] hover:bg-[#111113] hover:text-[#F4F3EF]'
              }`}
            >
              <span>More on Drive</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>

            {/* Seamless 3D Flow / Kinetic Index Pill Toggle */}
            <div
              role="tablist"
              aria-label="Photography display mode"
              className={`relative inline-flex w-fit items-center rounded-full p-1 transition-colors duration-500 ${
                isDark
                  ? 'bg-white/[0.08] ring-1 ring-white/15'
                  : 'bg-[#111113]/[0.07] ring-1 ring-[#111113]/10'
              }`}
            >
              {(
                [
                  { id: 'coverflow' as const, label: '3D Flow', icon: Layers },
                  { id: 'index' as const, label: 'Kinetic Index', icon: List },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const selected = viewMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setViewMode(id)}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className={`relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors duration-300 ${
                      selected
                        ? isDark
                          ? 'text-[#08080A]'
                          : 'text-[#F4F3EF]'
                        : isDark
                          ? 'text-white/65 hover:text-white'
                          : 'text-[#111113]/65 hover:text-[#111113]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="works-mode-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className={`absolute inset-0 -z-10 rounded-full ${
                          isDark ? 'bg-[#F4F3EF]' : 'bg-[#111113]'
                        }`}
                      />
                    )}
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sculptural Display Title + Editorial Summary */}
        <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h2 className="font-sans text-4xl font-semibold leading-[0.98] tracking-[-0.04em] sm:text-5xl md:text-6xl">
            <span>Photography</span>{' '}
            <span className="font-serif font-light italic tracking-[-0.02em]">
              &amp; Visual Archive.
            </span>
          </h2>

          <p
            className={`max-w-lg text-sm leading-relaxed transition-colors duration-500 sm:text-base ${
              isDark ? 'text-white/60' : 'text-[#111113]/65'
            }`}
          >
            {isDark
              ? 'Eleven original frames from Salem—natural light portraits, macro flora, temple geometry, and long-exposure night skies.'
              : 'Browse all 11 vertical shot studies in tactile 3D Flow or switch to the kinetic RGB index—click any frame to inspect full-size.'}
          </p>
        </div>
      </div>

      {/* Main Showcase Canvas: Seamless Animated Transition between 3D Flow & Kinetic Index */}
      <div className="relative z-10 w-full">
        <AnimatePresence mode="wait">
          {viewMode === 'coverflow' ? (
            <motion.div
              key="coverflow-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.45, ease: EASE_SMOOTH }}
            >
              <CoverflowCarousel
                photos={photos}
                activeIndex={activeIndex}
                onChangeIndex={setActiveIndex}
                onSelectPhoto={handleOpenPhoto}
                setCursor={setCursor}
              />
            </motion.div>
          ) : (
            <motion.div
              key="index-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.45, ease: EASE_SMOOTH }}
            >
              <KineticIndexReel
                photos={photos}
                onSelectPhoto={handleOpenPhoto}
                setCursor={setCursor}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Built-in Vertical Portrait Photography Lightbox */}
      <AnimatePresence>
        {activeLightboxPhoto && (
          <motion.div
            key="photo-lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE_SMOOTH }}
            onClick={() => {
              setCursor('default');
              setLightboxIndex(null);
            }}
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeLightboxPhoto.title} photograph lightbox`}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#060608]/95 p-4 backdrop-blur-2xl sm:p-6 md:p-10"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.36, ease: EASE_SMOOTH }}
              onClick={(e) => e.stopPropagation()}
              className="relative grid max-h-[92vh] w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-[28px] border border-white/15 bg-[#0C0C10] text-[#F4F3EF] shadow-[0_40px_110px_rgba(0,0,0,0.9)] md:grid-cols-12 md:overflow-hidden"
            >
              {/* Left: Tall Vertical Portrait Frame */}
              <div className="relative flex items-center justify-center bg-[#070709] p-5 sm:p-7 md:col-span-7">
                <div className="relative aspect-[9/14] max-h-[76vh] w-full max-w-[400px] overflow-hidden rounded-[20px] border border-white/15 bg-[#101015] shadow-2xl">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={`${activeLightboxPhoto.id}-${lightboxFit}`}
                      src={activeLightboxPhoto.image}
                      alt={`${activeLightboxPhoto.title} — ${activeLightboxPhoto.subtitle}`}
                      draggable={false}
                      initial={{ opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.26, ease: EASE_SMOOTH }}
                      className={`h-full w-full ${
                        lightboxFit === 'fill' ? 'object-cover' : 'object-contain'
                      }`}
                    />
                  </AnimatePresence>

                  {/* Portrait Fill / Full Frame toggle pill */}
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxFit((prev) => (prev === 'fill' ? 'contain' : 'fill'))
                    }
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#08080A]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F3EF] backdrop-blur-md transition-colors hover:bg-[#F4F3EF] hover:text-[#08080A]"
                  >
                    {lightboxFit === 'fill' ? (
                      <>
                        <Minimize2 className="h-3 w-3" />
                        <span>Full Frame</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3 w-3" />
                        <span>Portrait Fill</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right: Editorial Shot Details & Prev/Next Controls */}
              <div className="flex flex-col justify-between border-t border-white/10 p-6 sm:p-8 md:col-span-5 md:border-l md:border-t-0">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-white/55">
                      <span>
                        SHOT {activeLightboxPhoto.index} / {totalPadded}
                      </span>
                      {(activeLightboxPhoto.index === '07' ||
                        activeLightboxPhoto.tag.toLowerCase().includes('featured')) && (
                        <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[9px] text-amber-300">
                          Featured
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCursor('default');
                        setLightboxIndex(null);
                      }}
                      onMouseEnter={() => setCursor('pointer')}
                      onMouseLeave={() => setCursor('default')}
                      aria-label="Close photograph lightbox"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/80 transition-colors hover:bg-[#F4F3EF] hover:text-[#08080A]"
                    >
                      <span>ESC</span>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">
                    {activeLightboxPhoto.tag} &middot; {activeLightboxPhoto.year}
                  </p>
                  <h3 className="mt-2 font-sans text-3xl font-semibold tracking-[-0.03em] text-[#F4F3EF]">
                    {activeLightboxPhoto.title}
                  </h3>
                  <p className="mt-1.5 font-serif text-xl italic text-white/75">
                    {activeLightboxPhoto.subtitle}
                  </p>

                  <p className="mt-5 text-sm leading-relaxed text-white/65">
                    {activeLightboxPhoto.description}
                  </p>

                  {activeLightboxPhoto.tools.length > 0 && (
                    <div className="mt-6 border-t border-white/10 pt-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                        Craft &amp; Grade
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {activeLightboxPhoto.tools.map((tool) => (
                          <span
                            key={tool}
                            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/75"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Controls: Prev / Next + Drive link */}
                <div className="mt-8 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepLightbox(-1)}
                      onMouseEnter={() => setCursor('pointer')}
                      onMouseLeave={() => setCursor('default')}
                      aria-label="Previous shot"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F4F3EF] transition-colors hover:bg-[#F4F3EF] hover:text-[#08080A]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepLightbox(1)}
                      onMouseEnter={() => setCursor('pointer')}
                      onMouseLeave={() => setCursor('default')}
                      aria-label="Next shot"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F4F3EF] transition-colors hover:bg-[#F4F3EF] hover:text-[#08080A]"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <a
                    href={SITE_CONFIG.drivePhotosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F3EF] transition-colors hover:bg-[#F4F3EF] hover:text-[#08080A]"
                  >
                    <span>More on Drive</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
