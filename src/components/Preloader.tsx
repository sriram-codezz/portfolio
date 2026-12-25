import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ambientAudio } from '../utils/ambientAudio';

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const duration = 920; // Fast editorial reveal (< 1.1s)
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      // Ease-out quart for crisp deceleration near 100
      const eased = 1 - Math.pow(1 - t, 3.2);
      const value = Math.round(eased * 100);
      setProgress(value);

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setExiting(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        ambientAudio.unlockNow();
        setProgress(100);
        setExiting(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSkip = () => {
    ambientAudio.unlockNow();
    setProgress(100);
    setExiting(true);
  };

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {!exiting && (
        <motion.div
          key="editorial-preloader"
          initial={{ y: 0 }}
          exit={{
            y: '-100%',
            transition: { duration: 0.58, ease: [0.76, 0, 0.24, 1] },
          }}
          onClick={handleSkip}
          role="dialog"
          aria-label="Loading Sriram Kumar (Shree) portfolio"
          className="fixed inset-0 z-[100] flex cursor-pointer flex-col justify-between bg-[#08080A] px-6 py-7 text-[#F4F3EF] md:px-12 md:py-10"
        >
          {/* Top editorial rail */}
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#F4F3EF]/55">
            <span>SRIRAM KUMAR (SHREE)</span>
            <span>SYSTEMS TO SCREEN · 2026</span>
          </div>

          {/* Centerpiece wordmark & live counter */}
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center text-center"
            >
              <span className="font-serif text-5xl italic font-light tracking-tight text-[#F4F3EF] sm:text-6xl md:text-7xl">
                sriram kumar <span className="text-[#F4F3EF]/45">(shree)</span>
              </span>
              <span className="mt-2 font-mono text-[11px] uppercase tracking-[0.26em] text-[#F4F3EF]/45">
                Sriram Kumar (Shree) · Systems to Screen
              </span>
            </motion.div>

            {/* Hairline progress meter */}
            <div className="w-full max-w-md">
              <div className="relative h-[1px] w-full overflow-hidden bg-[#F4F3EF]/15">
                <div
                  className="h-full bg-[#F4F3EF] transition-[width] duration-75 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F4F3EF]/40">
                  Calibrating Space
                </span>
                <span className="font-mono text-2xl font-normal tabular-nums tracking-tight text-[#F4F3EF] sm:text-3xl">
                  {String(progress).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom skip hint */}
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#F4F3EF]/35">
            <span>Salem, Tamil Nadu · 11.66° N</span>
            <span>Tap anywhere to enter with sound</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
