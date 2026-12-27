import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { CHAPTERS } from '../three/theme';
import type { FinishMode, WorldHudSnapshot } from '../three/types';

interface MinimalHudProps {
  hud: WorldHudSnapshot;
  onNavigate: (chapterIndex: number) => void;
  onFinishChange: (mode: FinishMode) => void;
  onCloseInspect: () => void;
  onStepInspect: (delta: number) => void;
}

const FINISH_OPTIONS: { id: FinishMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'alabaster', label: 'Alabaster' },
  { id: 'obsidian', label: 'Obsidian' },
  { id: 'iridescent', label: 'Iridescent' },
];

export function MinimalHud({
  hud,
  onNavigate,
  onFinishChange,
  onCloseInspect,
  onStepInspect,
}: MinimalHudProps) {
  const dark = hud.isDarkTheme;
  const fg = dark ? 'text-[#F4F3EF]' : 'text-[#111113]';
  const muted = dark ? 'text-[#F4F3EF]/60' : 'text-[#111113]/55';
  const surface = dark
    ? 'bg-[#0C0D12]/65 border-white/15 text-[#F4F3EF]'
    : 'bg-[#F4F3EF]/70 border-black/10 text-[#111113]';
  const pillActive = dark ? 'bg-[#F4F3EF] text-[#09090B]' : 'bg-[#111113] text-[#F4F3EF]';
  const pillIdle = dark
    ? 'text-[#F4F3EF]/65 hover:text-[#F4F3EF]'
    : 'text-[#111113]/60 hover:text-[#111113]';

  const chapterIndexStr = String(hud.activeChapterIndex).padStart(2, '0');
  const inspectProject = hud.inspectTarget?.kind === 'project' ? hud.inspectTarget.project : null;
  const inspectPhoto = hud.inspectTarget?.kind === 'photo' ? hud.inspectTarget.photo : null;

  return (
    <>
      {/* Minimal loading veil */}
      <div
        aria-hidden={hud.ready}
        className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#ECECE8] text-[#111113] transition-opacity duration-700 ${
          hud.ready ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <p className="font-serif text-5xl italic tracking-tight">shree.</p>
        <div className="mt-5 h-px w-36 overflow-hidden bg-black/10">
          <div
            className="h-full bg-[#111113] transition-all duration-300"
            style={{ width: `${Math.round(hud.loadingProgress * 100)}%` }}
          />
        </div>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-black/50">
          Initializing 3D World
        </p>
      </div>

      {/* Top minimal chrome */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-4 sm:px-7 sm:py-5">
        <button
          type="button"
          onClick={() => onNavigate(0)}
          className={`pointer-events-auto flex items-baseline gap-3 transition-colors duration-300 ${fg}`}
          aria-label="Return to introduction"
        >
          <span className="font-serif text-2xl italic leading-none tracking-tight sm:text-[26px]">
            shree.
          </span>
          <span className={`hidden font-mono text-[10px] uppercase tracking-[0.22em] sm:inline ${muted}`}>
            {chapterIndexStr} / {hud.activeChapterLabel}
          </span>
        </button>

        {/* Live 3D Finish Switcher (Chawan-inspired) */}
        <div
          role="group"
          aria-label="3D material finish"
          className={`pointer-events-auto flex items-center gap-0.5 rounded-full border p-1 backdrop-blur-md transition-colors duration-300 ${surface}`}
        >
          {FINISH_OPTIONS.map((opt) => {
            const active = hud.finishMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onFinishChange(opt.id)}
                className={`rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-all duration-200 sm:px-3 sm:text-[10px] ${
                  active ? pillActive : pillIdle
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Right vertical chapter quick-jump rail */}
      {!hud.inspectTarget && (
        <nav
          aria-label="3D chapters"
          className="fixed right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-2.5 sm:right-6"
        >
          {CHAPTERS.map((chapter) => {
            const active = hud.activeChapterIndex === chapter.index;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onNavigate(chapter.index)}
                className="group flex items-center gap-2 py-0.5"
                aria-label={`Jump to ${chapter.label}`}
                aria-current={active ? 'step' : undefined}
              >
                <span
                  className={`hidden font-mono text-[9px] uppercase tracking-[0.2em] transition-all duration-200 sm:inline ${
                    active
                      ? `${fg} opacity-100`
                      : `${muted} opacity-0 group-hover:opacity-100`
                  }`}
                >
                  {chapter.shortLabel}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    active
                      ? dark
                        ? 'h-5 w-1.5 bg-[#F4F3EF]'
                        : 'h-5 w-1.5 bg-[#111113]'
                      : dark
                        ? 'h-1.5 w-1.5 bg-[#F4F3EF]/30 group-hover:bg-[#F4F3EF]/80'
                        : 'h-1.5 w-1.5 bg-[#111113]/25 group-hover:bg-[#111113]/80'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      )}

      {/* Bottom contextual status / inspect bar */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-4 py-4 sm:px-7 sm:py-5">
        {hud.inspectTarget ? (
          <div
            className={`pointer-events-auto mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 rounded-full border px-3 py-2 backdrop-blur-md transition-colors duration-300 sm:px-4 ${surface}`}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepInspect(-1)}
                className={`rounded-full p-1.5 transition-colors ${pillIdle}`}
                aria-label="Previous item"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <span className="max-w-[160px] truncate font-mono text-[10px] uppercase tracking-[0.18em] sm:max-w-[220px]">
                {inspectProject ? `${inspectProject.index} · ${inspectProject.title}` : `${inspectPhoto?.index} · ${inspectPhoto?.title}`}
              </span>
              <button
                type="button"
                onClick={() => onStepInspect(1)}
                className={`rounded-full p-1.5 transition-colors ${pillIdle}`}
                aria-label="Next item"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {inspectProject?.liveUrl && (
                <a
                  href={inspectProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 rounded-full border border-current/20 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-opacity hover:opacity-75`}
                >
                  Live <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
              {inspectProject?.sourceUrl && (
                <a
                  href={inspectProject.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 rounded-full border border-current/20 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-opacity hover:opacity-75`}
                >
                  Code <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                onClick={onCloseInspect}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-opacity hover:opacity-85 ${pillActive}`}
              >
                <X className="h-3 w-3" /> Close
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className={`font-mono text-[9px] uppercase tracking-[0.22em] transition-colors duration-300 sm:text-[10px] ${muted}`}>
              {hud.hoverHint
                ? hud.hoverHint
                : hud.activeChapterIndex === 2 || hud.activeChapterIndex === 3
                  ? 'Drag to orbit · Scroll to travel · Click to inspect'
                  : hud.activeChapterIndex === 7
                    ? 'Sriram Kumar · Salem, IN · 2026'
                    : 'Scroll to travel · Click chapters to jump'}
            </p>
            <span className={`hidden font-mono text-[10px] tabular-nums tracking-[0.2em] sm:inline ${muted}`}>
              {String(Math.round((hud.journey / (CHAPTERS.length - 1)) * 100)).padStart(3, '0')}%
            </span>
          </>
        )}
      </footer>
    </>
  );
}
