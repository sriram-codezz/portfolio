import { useCallback, useMemo, useState } from 'react';
import { ArrowUpRight, Move, Sparkles } from 'lucide-react';
import type { CursorMode, Project } from '../../types/portfolio';
import { WorldGlobeCanvas, type WorldMood } from './WorldGlobeCanvas';

export interface MotionWorldSectionProps {
  projects: Project[];
  onSelectProject: (project: Project) => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

const MOOD_OPTIONS: {
  id: WorldMood;
  label: string;
  swatchClass: string;
  auraClass: string;
}[] = [
  {
    id: 'obsidian',
    label: 'Obsidian',
    swatchClass: 'bg-gradient-to-tr from-[#3f4659] via-[#9aa0b4] to-[#f2e9da]',
    auraClass:
      'bg-[radial-gradient(circle_at_center,rgba(148,163,184,0.16)_0%,rgba(230,220,203,0.06)_36%,rgba(7,7,9,0)_72%)]',
  },
  {
    id: 'iridescent',
    label: 'Iridescent',
    swatchClass: 'bg-gradient-to-tr from-[#6366f1] via-[#c084fc] to-[#38bdf8]',
    auraClass:
      'bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.22)_0%,rgba(56,189,248,0.11)_36%,rgba(7,7,9,0)_72%)]',
  },
  {
    id: 'monochrome',
    label: 'Monochrome',
    swatchClass: 'bg-gradient-to-tr from-[#3f3f46] via-[#d4d4d8] to-[#ffffff]',
    auraClass:
      'bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.14)_0%,rgba(161,161,170,0.06)_38%,rgba(7,7,9,0)_72%)]',
  },
];

export function MotionWorldSection({
  projects,
  onSelectProject,
  setCursor,
}: MotionWorldSectionProps) {
  const [mood, setMood] = useState<WorldMood>('obsidian');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);

  const activeMoodConfig = useMemo(
    () => MOOD_OPTIONS.find((opt) => opt.id === mood) ?? MOOD_OPTIONS[0],
    [mood]
  );

  const handleSelectProject = useCallback(
    (project: Project) => {
      setCursor('default');
      onSelectProject(project);
    },
    [onSelectProject, setCursor]
  );

  return (
    <section
      id="work"
      aria-label="Builds Orbit — Interactive 3D Project Showcase"
      className="relative flex min-h-[92vh] w-full flex-col justify-between overflow-hidden border-y border-white/10 bg-[#070709] py-16 text-[#F4F3EF] sm:py-20 lg:py-24"
    >
      {/* Dynamic Mood Atmospheric Halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-all duration-700 ${activeMoodConfig.auraClass}`}
      />

      {/* Subtle Architectural Hairline Grid Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
          backgroundSize: '84px 84px',
          maskImage: 'radial-gradient(circle at center, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 20%, transparent 78%)',
        }}
      />

      {/* Top Editorial Header + Floating 3D Atmosphere Switcher */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.26em] text-white/50 sm:text-[11px]">
            <span className="inline-flex items-center gap-2 text-white/75">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F4F3EF]" />
              03 / BUILDS ORBIT
            </span>
            <span className="text-white/20">&mdash;</span>
            <span>{String(projects.length).padStart(2, '0')} REAL PROJECTS</span>
          </div>

          {/* Chromatic-Split Monumental Lockup */}
          <h2 className="flex flex-wrap items-baseline gap-x-3 gap-y-0 text-[clamp(2.4rem,6.5vw,5.6rem)] leading-[0.92] tracking-[-0.04em]">
            <span
              className="font-sans font-semibold uppercase text-[#F4F3EF] transition-all duration-500"
              style={{
                textShadow:
                  mood === 'iridescent'
                    ? '-2px 0 rgba(56,189,248,0.55), 2px 0 rgba(244,114,182,0.55)'
                    : mood === 'obsidian'
                      ? '-1.5px 0 rgba(125,165,215,0.35), 1.5px 0 rgba(235,212,188,0.32)'
                      : '-1px 0 rgba(255,255,255,0.35), 1px 0 rgba(161,161,170,0.3)',
              }}
            >
              BUILDS
            </span>
            <span className="font-serif font-light italic tracking-[-0.02em] text-white/85">
              ORBIT
            </span>
          </h2>

          <p className="max-w-xl font-sans text-sm leading-relaxed text-white/60 sm:text-[15px]">
            From an AI-powered 28-language cloud IDE and pure-ONNX voice assistant to Vulkan 120 fps
            interpolation and local LLMs — orbit in 3D and click any build to open its case study.
          </p>
        </div>

        {/* Live 3D Atmosphere Switcher */}
        <div className="flex flex-col items-start gap-2.5 lg:items-end">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">
            <Sparkles className="h-3 w-3 text-white/60" />
            <span>3D Atmosphere</span>
          </div>

          <div
            role="group"
            aria-label="3D Globe Atmosphere Mode"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] p-1 backdrop-blur-md"
          >
            {MOOD_OPTIONS.map((opt) => {
              const isActive = opt.id === mood;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMood(opt.id)}
                  onMouseEnter={() => setCursor('pointer')}
                  onMouseLeave={() => setCursor('default')}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-all duration-300 sm:gap-2 sm:px-3.5 sm:text-[11px] ${
                    isActive
                      ? 'bg-[#F4F3EF] text-[#09090B] shadow-[0_4px_20px_rgba(244,243,239,0.22)]'
                      : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ring-1 ring-black/20 ${opt.swatchClass}`}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Central Full-Bleed 3D Draggable & Two-Finger Orbital Stage */}
      <div className="relative z-10 my-2 h-[450px] w-full sm:h-[550px] lg:h-[630px]">
        <WorldGlobeCanvas
          projects={projects}
          mood={mood}
          highlightedId={highlightedId}
          onSelectProject={handleSelectProject}
          onHoverProject={setHoveredProject}
          setCursor={setCursor}
        />

        {/* Center-Bottom Micro-Prompt Pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0b0b10]/80 px-4 py-1.5 backdrop-blur-md transition-opacity duration-300">
            <Move className="h-3.5 w-3.5 shrink-0 text-white/70" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/75 sm:text-[11px]">
              {hoveredProject
                ? `Open Case Study ${hoveredProject.index} — ${hoveredProject.title}`
                : 'Drag or use two fingers to orbit · Click any build to open'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Sleek Horizontal Build Index Strip (all 5 real builds) */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pt-4 sm:px-8 lg:px-12">
        <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
          <span>Builds Index // Hover to Focus &bull; Click to Open Case Study</span>
          <span className="hidden sm:inline">Drag &middot; Two-Finger Orbit &amp; Pinch Zoom</span>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible">
          {projects.map((project) => {
            const isHighlighted =
              highlightedId === project.id || hoveredProject?.id === project.id;

            return (
              <button
                key={project.id}
                type="button"
                onClick={() => handleSelectProject(project)}
                onMouseEnter={() => {
                  setHighlightedId(project.id);
                  setCursor('explore', 'OPEN');
                }}
                onMouseLeave={() => {
                  setHighlightedId(null);
                  setCursor('default');
                }}
                onFocus={() => setHighlightedId(project.id)}
                onBlur={() => setHighlightedId(null)}
                className={`group inline-flex shrink-0 items-center gap-2.5 rounded-full border px-4 py-2 text-left transition-all duration-300 ${
                  isHighlighted
                    ? 'border-white/40 bg-white/[0.12] text-[#F4F3EF] shadow-[0_0_24px_rgba(244,243,239,0.12)]'
                    : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span
                  className={`font-mono text-[10px] tracking-[0.18em] transition-colors ${
                    isHighlighted ? 'text-white' : 'text-white/45 group-hover:text-white/80'
                  }`}
                >
                  {project.index}
                </span>
                <span className="whitespace-nowrap font-sans text-xs font-medium tracking-wide">
                  {project.title}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-55 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
