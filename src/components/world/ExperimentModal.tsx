import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Camera, X } from 'lucide-react';
import type { CursorMode, LabItem } from '../../types/portfolio';

const DRIVE_PHOTOS_URL =
  'https://drive.google.com/drive/folders/1yYzlCDctVVEM1MGWtIilyjEvL0kNcN3H?usp=sharing';

export interface ExperimentModalProps {
  item: LabItem | null;
  totalCount: number;
  currentNumber: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

export function ExperimentModal({
  item,
  totalCount,
  currentNumber,
  onClose,
  onPrev,
  onNext,
  setCursor,
}: ExperimentModalProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [fitMode, setFitMode] = useState<'fill' | 'fit'>('fill');

  // Brief (~260ms) shutter/scanline reveal on lightbox open & shot switch
  useEffect(() => {
    if (!item) return;
    setImageFailed(false);
    setFitMode('fill');
    setIsScanning(true);
    const timer = window.setTimeout(() => {
      setIsScanning(false);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [item]);

  // Keyboard shortcuts (Escape to close, ArrowLeft / ArrowRight to browse shots) + body scroll lock
  useEffect(() => {
    if (!item) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose, onPrev, onNext]);

  if (!item) return null;

  const formattedIndex = item.index.padStart(2, '0');
  const formattedTotal = String(totalCount).padStart(2, '0');
  const formattedCurrent = String(currentNumber).padStart(2, '0');
  const isFeatured =
    formattedIndex === '07' ||
    item.tag.toLowerCase().includes('featured') ||
    item.title.toLowerCase().includes('sunset lantern');

  return (
    <div
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="photography-lightbox-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#040406]/90 p-3 backdrop-blur-xl sm:p-6 md:p-10"
      onClick={onClose}
    >
      {/* Photography Lightbox Shell */}
      <div
        className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#09090d]/95 text-[#F4F3EF] shadow-[0_30px_120px_rgba(0,0,0,0.88)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Viewfinder Telemetry Bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F4F3EF]" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/75 sm:text-[11px]">
              SHOT {formattedCurrent} / {formattedTotal}
              {isFeatured ? ' · FEATURED' : ''}
            </span>
            <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 sm:inline-block">
              ORIGINAL PHOTOGRAPHY &bull; {item.year}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={() => setCursor('pointer')}
            onMouseLeave={() => setCursor('default')}
            aria-label="Close photography lightbox"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lightbox Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left Stage: Tall Vertical Portrait Photograph Frame */}
          <div className="relative flex min-h-[340px] items-center justify-center border-b border-white/10 bg-[#050508] p-5 sm:p-8 md:col-span-7 md:border-b-0 md:border-r">
            {/* Viewfinder corner reticles */}
            <span className="pointer-events-none absolute left-4 top-4 h-3 w-3 border-l border-t border-white/25" />
            <span className="pointer-events-none absolute right-4 top-4 h-3 w-3 border-r border-t border-white/25" />
            <span className="pointer-events-none absolute bottom-4 left-4 h-3 w-3 border-b border-l border-white/25" />
            <span className="pointer-events-none absolute bottom-4 right-4 h-3 w-3 border-b border-r border-white/25" />

            {/* Subtle Fill / Fit framing toggle */}
            <button
              type="button"
              onClick={() => setFitMode((prev) => (prev === 'fill' ? 'fit' : 'fill'))}
              onMouseEnter={() => setCursor('pointer')}
              onMouseLeave={() => setCursor('default')}
              className="absolute right-6 top-6 z-20 rounded-full border border-white/15 bg-[#09090d]/80 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-white/75 backdrop-blur-md transition-colors hover:border-white/40 hover:text-white"
            >
              {fitMode === 'fill' ? 'Portrait Fill' : 'Full Frame'}
            </button>

            <div className="relative aspect-[9/14] max-h-[64vh] w-full max-w-[360px] overflow-hidden rounded-xl border border-white/15 bg-[#0c0c11] shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:max-w-[390px]">
              {!imageFailed ? (
                <img
                  src={item.image}
                  alt={item.subtitle || item.title}
                  onError={() => setImageFailed(true)}
                  className={`h-full w-full transition-[transform,opacity] duration-500 will-change-transform ${
                    fitMode === 'fill' ? 'object-cover object-center' : 'object-contain p-2'
                  } ${isScanning ? 'scale-[1.03] opacity-25' : 'scale-100 opacity-100'}`}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#14141d] to-[#0a0a0f] p-6 text-center">
                  <Camera className="h-7 w-7 text-white/40" />
                  <p className="font-mono text-xs tracking-[0.2em] text-white/50">
                    SHOT {formattedIndex}
                  </p>
                  <p className="font-serif text-2xl italic text-white/85">{item.title}</p>
                </div>
              )}

              {/* Subtle CRT / film grain scanline sheen */}
              <div
                className="pointer-events-none absolute inset-0 opacity-15"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 4px)',
                }}
              />

              {/* Brief ~260ms Frame Loading Telemetry Overlay */}
              <div
                className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#06060a]/90 px-6 text-center transition-opacity duration-200 ${
                  isScanning ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#F4F3EF]">
                  LOADING FRAME // {formattedIndex}
                </div>
                <div className="h-[2px] w-40 overflow-hidden rounded-full bg-white/15">
                  <div
                    className={`h-full bg-[#F4F3EF] transition-all duration-300 ease-out ${
                      isScanning ? 'w-4/5' : 'w-full'
                    }`}
                  />
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-white/45">
                  CALIBRATING EXPOSURE
                </div>
              </div>
            </div>
          </div>

          {/* Right Stage: Caption, Story, Editing Tools & Drive Link */}
          <div className="flex flex-col justify-between p-5 sm:p-8 md:col-span-5">
            <div className="space-y-6">
              {/* Tag & Featured Indicator (deduplicated when tag is already Featured) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {item.tag.toLowerCase() === 'featured' ? (
                    <span className="inline-flex items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-200">
                      {item.tag}
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/85">
                        {item.tag}
                      </span>
                      {isFeatured && (
                        <span className="inline-flex items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-amber-200">
                          Featured
                        </span>
                      )}
                    </>
                  )}
                </div>
                <span className="font-mono text-xs tracking-[0.2em] text-white/45">
                  {formattedCurrent} / {formattedTotal}
                </span>
              </div>

              {/* Monumental Title & Exact Lightbox Caption */}
              <div className="space-y-2">
                <h3
                  id="photography-lightbox-title"
                  className="font-sans text-2xl font-medium tracking-[-0.03em] text-[#F4F3EF] sm:text-3xl"
                >
                  {item.title}
                </h3>
                <p className="font-serif text-xl italic leading-snug text-white/75 sm:text-2xl">
                  {item.subtitle}
                </p>
              </div>

              <div className="h-px w-full bg-gradient-to-r from-white/15 via-white/10 to-transparent" />

              {/* Story / Frame Notes */}
              <p className="font-sans text-sm leading-relaxed text-white/75 sm:text-[15px]">
                {item.description}
              </p>

              {/* Editing Tools */}
              <div className="space-y-2.5 pt-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/45">
                  Editing &amp; Post-Processing
                </p>
                <div className="flex flex-wrap gap-2">
                  {item.tools.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] tracking-wide text-white/80"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              {/* Full Collection Drive Link */}
              <div className="pt-1">
                <a
                  href={DRIVE_PHOTOS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={() => setCursor('pointer')}
                  onMouseLeave={() => setCursor('default')}
                  className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white/80 transition-all hover:border-white/40 hover:bg-white/10 hover:text-white"
                >
                  <span>Full Album on Drive</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>

            {/* Footer Prev / Next Shot Navigation */}
            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={onPrev}
                onMouseEnter={() => setCursor('pointer')}
                onMouseLeave={() => setCursor('default')}
                className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white/80 transition-all hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                <span>Prev</span>
              </button>

              <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-white/35 sm:inline">
                ESC &bull; &larr; &rarr;
              </span>

              <button
                type="button"
                onClick={onNext}
                onMouseEnter={() => setCursor('pointer')}
                onMouseLeave={() => setCursor('default')}
                className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white/80 transition-all hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
