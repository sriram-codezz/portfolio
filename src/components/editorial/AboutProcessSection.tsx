import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  FileText,
  GraduationCap,
  HeartHandshake,
  Sparkles,
} from 'lucide-react';
import {
  COMMUNITY,
  EDUCATION_ITEMS,
  RECOGNITION,
  SITE_CONFIG,
} from '../../data/portfolio';
import type { CursorMode } from '../../types/portfolio';

interface AboutProcessSectionProps {
  setCursor: (mode: CursorMode, label?: string) => void;
}

const KEY_STATS = [
  { value: '28', label: 'Languages in Velora' },
  { value: '#1', label: 'Code Galatta Overall' },
  { value: '11', label: 'Original Shots' },
  { value: '2030', label: 'Class of V.S.B.' },
];

interface TimelineNode {
  id: string;
  index: string;
  kind: 'Education' | 'Community';
  period: string;
  title: string;
  org: string;
  detail: string;
}

export function AboutProcessSection({ setCursor }: AboutProcessSectionProps) {
  const timelineNodes: TimelineNode[] = [
    ...EDUCATION_ITEMS.map((edu, idx) => ({
      id: `edu-${idx}`,
      index: `0${idx + 1}`,
      kind: 'Education' as const,
      period: edu.period,
      title: edu.degree,
      org: edu.institution,
      detail: edu.detail,
    })),
    {
      id: 'community-0',
      index: `0${EDUCATION_ITEMS.length + 1}`,
      kind: 'Community' as const,
      period: COMMUNITY.year,
      title: COMMUNITY.role,
      org: COMMUNITY.org,
      detail: COMMUNITY.description,
    },
  ];

  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(0);
  const activeNode = timelineNodes[activeNodeIdx] ?? timelineNodes[0];

  return (
    <section
      id="about"
      className="relative w-full overflow-hidden bg-[#08080A] py-24 text-[#F4F3EF] sm:py-32"
    >
      {/* Subtle overhead ambient spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[960px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_top,rgba(244,243,239,0.06),transparent_68%)] blur-2xl"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
        {/* Chapter 1: About Sriram Kumar (Shree) — Dark Spotlight Portrait + Real Bio + Stats */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Architectural Glass / Spotlight Portrait Frame */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="will-change-transform lg:col-span-5"
          >
            <div
              onMouseEnter={() => setCursor('view', 'SHREE')}
              onMouseLeave={() => setCursor('default')}
              className="group relative overflow-hidden rounded-[30px] border border-white/15 bg-[#101014] p-3 shadow-[0_32px_80px_rgba(0,0,0,0.55)]"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[22px] bg-[#0B0B0E]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_18%,rgba(255,255,255,0.16),transparent_58%)]"
                />
                <img
                  src={SITE_CONFIG.portrait}
                  alt="Sriram Kumar (Shree) dark studio portrait"
                  className="h-full w-full object-cover object-[50%_18%] grayscale contrast-[1.08] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-[#08080A] via-[#08080A]/60 to-transparent"
                />

                {/* Engraved Glass Plate Caption */}
                <div className="absolute inset-x-4 bottom-4 z-20 flex items-center justify-between rounded-2xl border border-white/15 bg-black/60 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="font-sans text-sm font-medium text-white">
                      {SITE_CONFIG.displayName}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                      {SITE_CONFIG.location}
                    </p>
                  </div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Authentic Editorial Bio + Live Now Pill + 4 Real Stats */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="will-change-transform lg:col-span-7"
          >
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-white/45">
              05 — ABOUT
            </p>
            <h2 className="font-sans text-4xl font-semibold tracking-[-0.035em] text-[#F4F3EF] sm:text-5xl lg:text-[54px] lg:leading-[1.04]">
              Curious builder,{' '}
              <span className="font-serif font-light italic tracking-[-0.015em] text-white/80">
                systems to AI.
              </span>
            </h2>

            {/* Live NOW Status Pill */}
            <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur-md">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                NOW
              </span>
              <span className="text-xs text-white/80">
                Building Vela voice assistant &amp; VelFlow · Learning React
                &amp; TypeScript.
              </span>
            </div>

            <div className="mt-6 space-y-4 text-[15px] leading-[1.8] text-white/70 sm:text-base">
              <p>
                I&apos;m{' '}
                <strong className="font-medium text-white">
                  Sriram Kumar (Shree)
                </strong>
                , a first-year B.Tech AI &amp; Data Science student at V.S.B.
                Engineering College, Karur, based in Salem, Tamil Nadu. I love
                understanding the full stack from bare-metal tooling all the way
                to what people see and feel on screen.
              </p>
              <p>
                My builds span a 28-language cloud IDE backed by live Linux PTY
                sandboxes (<strong className="font-medium text-white">Velora</strong>),
                an offline English + Tanglish voice assistant on pure ONNX
                Runtime (<strong className="font-medium text-white">Vela</strong>),
                a native C + Vulkan 120 fps motion-interpolation plugin for VLC (
                <strong className="font-medium text-white">VelFlow</strong>),
                local Ollama workflows, and original photography &amp; visual
                design.
              </p>
            </div>

            {/* 4 Real Stats Strip */}
            <div className="mt-9 grid grid-cols-2 gap-6 border-y border-white/10 py-7 sm:grid-cols-4">
              {KEY_STATS.map((stat) => (
                <div key={stat.label}>
                  <p className="font-sans text-2xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/45 sm:text-[11px]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Action Row */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={SITE_CONFIG.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setCursor('pointer', 'PDF')}
                onMouseLeave={() => setCursor('default')}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#F4F3EF] px-6 py-3.5 text-sm font-medium text-[#08080A] transition-all duration-200 hover:bg-white active:scale-[0.97]"
              >
                <FileText className="h-4 w-4" />
                <span>View Résumé PDF</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
              <a
                href="https://github.com/sriram-codezz"
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setCursor('pointer', 'GITHUB')}
                onMouseLeave={() => setCursor('default')}
                className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-medium text-white/90 transition-all duration-200 hover:border-white/30 hover:bg-white/10 active:scale-[0.97]"
              >
                <span>GitHub (@sriram-codezz)</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </motion.div>
        </div>

        {/* Chapter 2: Interactive Education & Community Timeline */}
        <div className="mt-28 border-t border-white/10 pt-20 sm:mt-32 sm:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
          >
            <div>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-white/45">
                EDUCATION &amp; COMMUNITY
              </p>
              <h3 className="font-sans text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
                Foundations &amp;{' '}
                <span className="font-serif font-light italic text-white/80">
                  giving back.
                </span>
              </h3>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 font-mono text-[11px] text-white/60">
              <GraduationCap className="h-3.5 w-3.5 text-white/55" />
              <span>Select a milestone to inspect details</span>
            </div>
          </motion.div>

          {/* Interactive 3-Card Timeline */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {timelineNodes.map((node, index) => {
              const isActive = index === activeNodeIdx;
              return (
                <motion.button
                  key={node.id}
                  type="button"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => setActiveNodeIdx(index)}
                  onMouseEnter={() => {
                    setActiveNodeIdx(index);
                    setCursor('pointer', node.index);
                  }}
                  onMouseLeave={() => setCursor('default')}
                  aria-pressed={isActive}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-[24px] border p-6 text-left transition-all duration-300 ease-out will-change-transform active:scale-[0.98] ${
                    isActive
                      ? 'border-white/30 bg-[#141419] shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                      : 'border-white/10 bg-[#0D0D11] hover:border-white/20 hover:bg-[#111116]'
                  }`}
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-[2px] transition-opacity duration-300 ${
                      isActive
                        ? 'bg-gradient-to-r from-transparent via-white to-transparent opacity-90'
                        : 'opacity-0'
                    }`}
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] ${
                          isActive ? 'text-white' : 'text-white/45'
                        }`}
                      >
                        {node.kind === 'Community' ? (
                          <HeartHandshake className="h-3.5 w-3.5" />
                        ) : (
                          <GraduationCap className="h-3.5 w-3.5" />
                        )}
                        {node.kind} · {node.index}
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-white/65">
                        {node.period}
                      </span>
                    </div>

                    <h4 className="mt-6 font-sans text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
                      {node.title}
                    </h4>

                    <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-white/55">
                      {node.org}
                    </p>
                  </div>

                  <p className="mt-5 border-t border-white/10 pt-4 text-sm leading-relaxed text-white/65">
                    {node.detail}
                  </p>
                </motion.button>
              );
            })}
          </div>

          {/* Active Milestone Telemetry Bar */}
          {activeNode && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#101014] px-6 py-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeNode.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#08080A]">
                      {activeNode.kind}
                    </span>
                    <span className="font-sans text-sm font-medium text-white">
                      {activeNode.org}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] tracking-[0.08em] text-white/65">
                    {activeNode.period} — {activeNode.title}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Chapter 3: Full-Bleed Dark Editorial Competitive Milestone Banner */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-24 overflow-hidden rounded-[32px] border border-white/15 bg-[#0E0E12] px-6 py-14 will-change-transform sm:mt-28 sm:px-12 sm:py-20 lg:px-20 lg:py-24"
        >
          {/* Atmospheric dark editorial radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(244,243,239,0.11),transparent_70%)] blur-3xl"
          />

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/80">
              <Award className="h-3.5 w-3.5 text-[#D6F599]" />
              <span>
                {RECOGNITION.badge} · {RECOGNITION.subtitle}
              </span>
            </div>

            <h3 className="font-sans text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#F4F3EF] sm:text-5xl lg:text-[58px]">
              <span className="font-serif font-light italic text-[#D6F599]">
                #1
              </span>{' '}
              on the Code Galatta overall leaderboard
            </h3>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/65 sm:text-base">
              {RECOGNITION.description}
            </p>

            <div className="mt-9 flex justify-center">
              <a
                href={RECOGNITION.href}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setCursor('pointer', 'VERIFY')}
                onMouseLeave={() => setCursor('default')}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#F4F3EF] px-7 py-3.5 text-sm font-semibold text-[#08080A] transition-all duration-200 hover:bg-white active:scale-[0.97]"
              >
                <span>View Code Galatta Leaderboard</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
