import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Compass, Copy, MoreHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { PROJECTS, SITE_CONFIG } from '../data/portfolio';
import type { CursorMode, Project } from '../types/portfolio';
import type { GyroStatus } from '../utils/gyroscope';

interface NavigationProps {
  activeSection: string;
  isDarkHeader: boolean;
  photosDarkMode?: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  gyroStatus?: GyroStatus;
  onToggleGyro?: () => void;
  onNavigate: (sectionId: string, opts?: { openIndex?: boolean }) => void;
  onSelectProject: (project: Project) => void;
  setCursor: (mode: CursorMode, label?: string) => void;
  isHidden?: boolean;
}

const NAV_ITEMS: Array<{ label: string; target: string; openIndex?: boolean }> = [
  { label: 'Photos', target: 'photos' },
  { label: 'Index', target: 'photos', openIndex: true },
  { label: 'Builds', target: 'work' },
  { label: 'Skills', target: 'craft' },
  { label: 'About', target: 'about' },
  { label: 'Contact', target: 'contact' },
];

const PILL_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32 };

export function Navigation({
  activeSection,
  isDarkHeader,
  photosDarkMode = false,
  soundOn,
  onToggleSound,
  gyroStatus = 'unsupported',
  onToggleGyro,
  onNavigate,
  onSelectProject,
  setCursor,
  isHidden = false,
}: NavigationProps) {
  const showGyroControl =
    Boolean(onToggleGyro) &&
    (gyroStatus === 'active' ||
      gyroStatus === 'needs-permission' ||
      gyroStatus === 'paused' ||
      gyroStatus === 'denied');
  const gyroActive = gyroStatus === 'active';
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleNavClick = (target: string, openIndex?: boolean) => {
    setDrawerOpen(false);
    onNavigate(target, { openIndex });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${SITE_CONFIG.email}`;
    }
  };

  if (isHidden) return null;

  const isNavItemActive = (item: { label: string; target: string; openIndex?: boolean }) => {
    if (item.openIndex) {
      return activeSection === 'photos' && photosDarkMode;
    }
    if (item.target === 'photos') {
      return activeSection === 'photos' && !photosDarkMode;
    }
    return activeSection === item.target;
  };

  return (
    <>
      {/* Floating adaptive editorial header — all 6 links visible at every screen width */}
      <header className="pointer-events-none fixed left-0 right-0 top-3 z-50 flex justify-center px-3 md:top-6 md:px-8">
        <nav
          aria-label="Primary navigation"
          style={{
            color: isDarkHeader ? '#F4F3EF' : '#111113',
          }}
          className={`pointer-events-auto flex w-full max-w-[1320px] flex-col rounded-[22px] border backdrop-blur-xl transition-[background-color,color,border-color,box-shadow] duration-300 ease-out md:flex-row md:items-center md:justify-between md:rounded-full md:px-5 md:py-2.5 lg:px-6 ${
            isDarkHeader
              ? 'border-[#F4F3EF]/20 bg-[#0E0E12]/85 text-[#F4F3EF] shadow-[0_16px_40px_rgba(0,0,0,0.45)]'
              : 'border-[#111113]/10 bg-[#F4F3EF]/85 text-[#111113] shadow-[0_14px_36px_rgba(17,17,19,0.08)]'
          }`}
        >
          {/* Row 1 (Mobile/Narrow) / Main Row (md+) */}
          <div className="flex w-full items-center justify-between px-3.5 py-2 md:px-0 md:py-0">
            {/* Left Wordmark */}
            <button
              type="button"
              onClick={() => handleNavClick('top')}
              onMouseEnter={() => setCursor('pointer')}
              onMouseLeave={() => setCursor('default')}
              style={{ color: isDarkHeader ? '#F4F3EF' : '#111113' }}
              className={`group flex items-center gap-2.5 text-left focus:outline-none ${
                isDarkHeader ? 'text-[#F4F3EF]' : 'text-[#111113]'
              }`}
            >
              <span
                className={`font-serif text-[23px] italic font-medium leading-none tracking-tight md:text-[25px] ${
                  isDarkHeader ? 'text-[#F4F3EF]' : 'text-[#111113]'
                }`}
              >
                {SITE_CONFIG.wordmark}
              </span>
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] lg:inline-flex ${
                  isDarkHeader
                    ? 'border-[#F4F3EF]/20 bg-[#F4F3EF]/10 text-[#F4F3EF]/80'
                    : 'border-[#111113]/10 bg-[#111113]/[0.04] text-[#111113]/65'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>2026</span>
              </span>
            </button>

            {/* Desktop Links + Right Controls */}
            <div className="flex items-center gap-1 lg:gap-2">
              <ul className="hidden items-center gap-0.5 md:flex lg:gap-1">
                {NAV_ITEMS.map((item) => {
                  const isActive = isNavItemActive(item);

                  return (
                    <li key={item.label} className="relative">
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.target, item.openIndex)}
                        onMouseEnter={() => setCursor('pointer')}
                        onMouseLeave={() => setCursor('default')}
                        style={{
                          color: isActive
                            ? isDarkHeader
                              ? '#111113'
                              : '#F4F3EF'
                            : isDarkHeader
                              ? 'rgba(244, 243, 239, 0.88)'
                              : 'rgba(17, 17, 19, 0.78)',
                        }}
                        className={`relative rounded-full px-2.5 py-1.5 text-[12px] font-medium tracking-[-0.01em] transition-[color,background-color] duration-300 ease-out lg:px-3.5 lg:text-[13px] ${
                          isActive
                            ? isDarkHeader
                              ? 'text-[#111113]'
                              : 'text-[#F4F3EF]'
                            : isDarkHeader
                              ? 'text-[#F4F3EF]/90 hover:bg-[#F4F3EF]/10 hover:text-white'
                              : 'text-[#111113]/80 hover:bg-[#111113]/[0.06] hover:text-[#111113]'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="desktop-nav-pill"
                            transition={PILL_SPRING}
                            className={`absolute inset-0 -z-10 rounded-full transition-colors duration-300 ${
                              isDarkHeader ? 'bg-[#F4F3EF]' : 'bg-[#111113]'
                            }`}
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Mobile Gyroscope Tilt Toggle (only shown on gyro-capable mobile/touch devices) */}
              {showGyroControl && onToggleGyro && (
                <button
                  type="button"
                  onClick={onToggleGyro}
                  aria-label={
                    gyroActive
                      ? 'Disable gyroscope tilt motion'
                      : gyroStatus === 'needs-permission'
                        ? 'Enable gyroscope tilt motion'
                        : 'Resume gyroscope tilt motion'
                  }
                  aria-pressed={gyroActive}
                  style={{ color: isDarkHeader ? '#F4F3EF' : '#111113' }}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition-[background-color,color,border-color] duration-300 ease-out md:h-9 md:w-auto md:gap-1.5 md:px-2.5 ${
                    gyroActive
                      ? isDarkHeader
                        ? 'border-[#F4F3EF]/45 bg-[#F4F3EF]/20 text-[#F4F3EF]'
                        : 'border-[#111113]/35 bg-[#111113]/15 text-[#111113]'
                      : isDarkHeader
                        ? 'border-[#F4F3EF]/25 bg-[#F4F3EF]/10 text-[#F4F3EF]/85 hover:bg-[#F4F3EF]/15'
                        : 'border-[#111113]/15 bg-[#111113]/5 text-[#111113]/85 hover:bg-[#111113]/10'
                  }`}
                >
                  <Compass
                    className={`h-3.5 w-3.5 transition-transform duration-500 ${
                      gyroActive ? 'animate-[spin_12s_linear_infinite]' : ''
                    }`}
                  />
                  <span className="hidden font-mono text-[9px] uppercase tracking-[0.16em] md:inline">
                    {gyroActive ? 'Gyro' : gyroStatus === 'needs-permission' ? 'Motion' : 'Gyro Off'}
                  </span>
                </button>
              )}

              {/* Integrated Sound Toggle (desktop pill with waveform bars + compact narrow toggle) */}
              <button
                type="button"
                data-sound-toggle="true"
                onClick={onToggleSound}
                onMouseEnter={() => setCursor('play', soundOn ? 'MUTE' : 'SOUND')}
                onMouseLeave={() => setCursor('default')}
                aria-label={soundOn ? 'Mute ambient soundscape' : 'Enable ambient soundscape'}
                aria-pressed={soundOn}
                style={{ color: isDarkHeader ? '#F4F3EF' : '#111113' }}
                className={`ml-1 flex h-8 items-center gap-2 rounded-full border px-2.5 transition-[background-color,color,border-color] duration-300 ease-out md:h-9 md:px-3 ${
                  isDarkHeader
                    ? 'border-[#F4F3EF]/25 bg-[#F4F3EF]/10 text-[#F4F3EF] hover:border-[#F4F3EF]/45 hover:bg-[#F4F3EF]/15'
                    : 'border-[#111113]/15 bg-[#111113]/5 text-[#111113] hover:border-[#111113]/30 hover:bg-[#111113]/10'
                }`}
              >
                <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                  {[0, 0.22, 0.45, 0.14].map((delay, idx) => (
                    <span
                      key={idx}
                      style={{
                        animationDelay: `${delay}s`,
                        height: soundOn ? '12px' : '4px',
                      }}
                      className={`w-[2px] rounded-full transition-all duration-200 ${
                        isDarkHeader ? 'bg-[#F4F3EF]' : 'bg-[#111113]'
                      } ${soundOn ? 'sound-bar' : 'opacity-60'}`}
                    />
                  ))}
                </span>
                <span
                  className={`font-mono text-[9px] uppercase tracking-[0.16em] sm:text-[10px] sm:tracking-[0.18em] ${
                    isDarkHeader ? 'text-[#F4F3EF]' : 'text-[#111113]'
                  }`}
                >
                  {soundOn ? 'On' : 'Sound'}
                </span>
              </button>

              {/* Quick Drawer Button (•••) */}
              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                onMouseEnter={() => setCursor('pointer')}
                onMouseLeave={() => setCursor('default')}
                aria-label="Open quick navigation drawer"
                aria-expanded={drawerOpen}
                style={{ color: isDarkHeader ? '#F4F3EF' : '#111113' }}
                className={`ml-1 flex h-8 w-10 items-center justify-center rounded-full border transition-[background-color,color,border-color] duration-300 ease-out md:h-9 md:w-11 ${
                  isDarkHeader
                    ? 'border-[#F4F3EF]/25 bg-[#F4F3EF]/10 text-[#F4F3EF] hover:border-[#F4F3EF]/45 hover:bg-[#F4F3EF]/20'
                    : 'border-[#111113]/15 bg-[#111113]/5 text-[#111113] hover:border-[#111113]/30 hover:bg-[#111113]/15'
                }`}
              >
                {drawerOpen ? <X className="h-4 w-4" /> : <MoreHorizontal className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Row 2 (Narrow screens <768px): All 6 nav links always visible & tappable */}
          <ul
            className={`flex w-full items-center justify-between border-t px-2 py-1.5 transition-[border-color] duration-300 ease-out md:hidden ${
              isDarkHeader ? 'border-[#F4F3EF]/15' : 'border-[#111113]/10'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const isActive = isNavItemActive(item);

              return (
                <li key={`mobile-${item.label}`} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.target, item.openIndex)}
                    style={{
                      color: isActive
                        ? isDarkHeader
                          ? '#111113'
                          : '#F4F3EF'
                        : isDarkHeader
                          ? 'rgba(244, 243, 239, 0.88)'
                          : 'rgba(17, 17, 19, 0.78)',
                    }}
                    className={`relative rounded-full px-2 py-1 text-[11px] font-medium leading-none tracking-[-0.01em] transition-[color,background-color] duration-300 ease-out sm:px-3 sm:text-[12px] ${
                      isActive
                        ? isDarkHeader
                          ? 'text-[#111113]'
                          : 'text-[#F4F3EF]'
                        : isDarkHeader
                          ? 'text-[#F4F3EF]/90 hover:bg-[#F4F3EF]/10 hover:text-white'
                          : 'text-[#111113]/80 hover:bg-[#111113]/[0.06] hover:text-[#111113]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobile-nav-pill"
                        transition={PILL_SPRING}
                        className={`absolute inset-0 -z-10 rounded-full transition-colors duration-300 ${
                          isDarkHeader ? 'bg-[#F4F3EF]' : 'bg-[#111113]'
                        }`}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      {/* Editorial Quick Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-[60] bg-[#08080A]/65 backdrop-blur-sm"
            />
            <motion.aside
              key="drawer-panel"
              data-lenis-prevent
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Quick portfolio index"
              className="fixed bottom-3 right-3 top-3 z-[70] flex w-[min(92vw,440px)] flex-col justify-between overflow-y-auto rounded-[28px] border border-[#F4F3EF]/15 bg-[#0C0C10]/95 p-7 text-[#F4F3EF] shadow-[0_32px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl md:p-9"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between border-b border-[#F4F3EF]/10 pb-5">
                  <div>
                    <p className="font-serif text-2xl italic">{SITE_CONFIG.wordmark}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F4F3EF]/45">
                      {SITE_CONFIG.displayName} · {SITE_CONFIG.location}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    aria-label="Close navigation drawer"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F4F3EF]/15 text-[#F4F3EF]/80 transition-colors hover:bg-[#F4F3EF] hover:text-[#111113]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Primary Section Links */}
                <div className="mt-7">
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#F4F3EF]/40">
                    Chapters
                  </p>
                  <ul className="space-y-1.5">
                    {[
                      { label: 'Overview', target: 'top' },
                      { label: 'Manifesto', target: 'manifesto' },
                      { label: 'Photos (3D Flow)', target: 'photos' },
                      { label: 'Kinetic Index', target: 'photos', openIndex: true },
                      { label: 'Builds (3D Orbit)', target: 'work' },
                      { label: 'Skills & Craft', target: 'craft' },
                      { label: 'About & Education', target: 'about' },
                      { label: 'FAQ', target: 'faq' },
                      { label: 'Contact', target: 'contact' },
                    ].map((item, idx) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.target, item.openIndex)}
                          onMouseEnter={() => setCursor('pointer')}
                          onMouseLeave={() => setCursor('default')}
                          className="group flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#F4F3EF]/[0.06]"
                        >
                          <span className="flex items-baseline gap-3">
                            <span className="font-mono text-[10px] text-[#F4F3EF]/35">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-serif text-[23px] font-light tracking-tight text-[#F4F3EF]/90 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-white">
                              {item.label}
                            </span>
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-[#F4F3EF]/35 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F4F3EF]" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Direct Selected Projects */}
                <div className="mt-7 border-t border-[#F4F3EF]/10 pt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F4F3EF]/40">
                      Featured Builds
                    </p>
                    <a
                      href={SITE_CONFIG.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onMouseEnter={() => setCursor('pointer')}
                      onMouseLeave={() => setCursor('default')}
                      className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F3EF]/75 transition-colors hover:text-white"
                    >
                      <span>Résumé</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PROJECTS.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onSelectProject(proj);
                        }}
                        onMouseEnter={() => setCursor('view', 'OPEN')}
                        onMouseLeave={() => setCursor('default')}
                        className="rounded-full border border-[#F4F3EF]/15 bg-[#F4F3EF]/[0.04] px-3 py-1.5 font-mono text-[11px] text-[#F4F3EF]/80 transition-colors hover:border-[#F4F3EF]/40 hover:bg-[#F4F3EF] hover:text-[#111113]"
                      >
                        {proj.index} · {proj.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Drawer Footer Controls */}
              <div className="mt-8 space-y-4 border-t border-[#F4F3EF]/10 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="flex items-center gap-2 rounded-full border border-[#F4F3EF]/15 px-3.5 py-2 text-xs text-[#F4F3EF]/85 transition-colors hover:bg-[#F4F3EF]/10"
                  >
                    {copiedEmail ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#F4F3EF]/60" />
                    )}
                    <span>{copiedEmail ? 'Email Copied' : SITE_CONFIG.email}</span>
                  </button>

                  <button
                    type="button"
                    data-sound-toggle="true"
                    onClick={onToggleSound}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="flex items-center gap-1.5 rounded-full border border-[#F4F3EF]/15 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F3EF]/80 transition-colors hover:bg-[#F4F3EF]/10"
                  >
                    {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{soundOn ? 'On' : 'Off'}</span>
                  </button>
                </div>

                {showGyroControl && onToggleGyro && (
                  <button
                    type="button"
                    onClick={onToggleGyro}
                    className="flex w-full items-center justify-between rounded-full border border-[#F4F3EF]/15 bg-[#F4F3EF]/[0.04] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F3EF]/85 transition-colors hover:bg-[#F4F3EF]/10"
                  >
                    <span className="flex items-center gap-2">
                      <Compass className="h-3.5 w-3.5" />
                      <span>Gyroscope Tilt Motion</span>
                    </span>
                    <span className={gyroActive ? 'text-emerald-400' : 'text-[#F4F3EF]/50'}>
                      {gyroActive
                        ? 'Active'
                        : gyroStatus === 'needs-permission'
                          ? 'Enable'
                          : gyroStatus === 'denied'
                            ? 'Blocked'
                            : 'Off'}
                    </span>
                  </button>
                )}

                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F3EF]/45">
                  {SITE_CONFIG.socials.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors hover:text-[#F4F3EF]"
                    >
                      {social.label}
                    </a>
                  ))}
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
