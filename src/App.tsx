import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LAB_ITEMS, PROJECTS } from './data/portfolio';
import type { CursorMode, CursorState, Project } from './types/portfolio';
import { ambientAudio } from './utils/ambientAudio';
import { gyroscope, type GyroStatus } from './utils/gyroscope';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { ClickRipple } from './components/ClickRipple';
import { Navigation } from './components/Navigation';
import { HeroSection } from './components/hero/HeroSection';
import { ManifestoSection } from './components/editorial/ManifestoSection';
import { SelectedWorksSection } from './components/works/SelectedWorksSection';
import { CapabilitiesBento } from './components/editorial/CapabilitiesBento';
import { MotionWorldSection } from './components/world/MotionWorldSection';
import { AboutProcessSection } from './components/editorial/AboutProcessSection';
import { FaqSection } from './components/editorial/FaqSection';
import { ContactFooter } from './components/editorial/ContactFooter';
import { CaseStudyView } from './components/works/CaseStudyView';

gsap.registerPlugin(ScrollTrigger);

const DARK_SECTION_IDS = new Set(['work', 'about', 'faq']);
const TRACKED_SECTION_IDS = [
  'top',
  'manifesto',
  'photos',
  'work',
  'craft',
  'about',
  'faq',
  'contact',
];

function getProjectFromHash(): Project | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(/^#project\/([a-z0-9-]+)$/i);
  if (!match) return null;
  return PROJECTS.find((p) => p.slug === match[1]) ?? null;
}

export default function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeProject, setActiveProject] = useState<Project | null>(() => getProjectFromHash());
  const [cursorState, setCursorState] = useState<CursorState>({ mode: 'default' });
  const [soundOn, setSoundOn] = useState(false);
  const [gyroStatus, setGyroStatus] = useState<GyroStatus>('unsupported');
  const [activeSection, setActiveSection] = useState('top');
  const [photosDarkMode, setPhotosDarkMode] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);
  const activeSectionRef = useRef('top');
  const navLockRef = useRef<{ targetId: string; until: number } | null>(null);

  const setCursor = useCallback((mode: CursorMode, label?: string) => {
    setCursorState((prev) =>
      prev.mode === mode && prev.label === label ? prev : { mode, label }
    );
  }, []);

  const commitActiveSection = useCallback((nextId: string) => {
    if (activeSectionRef.current === nextId) return;
    activeSectionRef.current = nextId;
    setActiveSection(nextId);
  }, []);

  // Initialize Lenis smooth scroll synced with GSAP ScrollTrigger
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.12,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.25,
    });

    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', onLenisScroll);

    const onGsapTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onGsapTick);
    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      gsap.ticker.remove(onGsapTick);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock background scrolling when Case Study overlay is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (activeProject) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      lenis?.start();
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [activeProject]);

  // Sync activeProject with URL hash (#project/<slug>) and listen for Photography view mode
  useEffect(() => {
    const onHashChange = () => {
      setActiveProject(getProjectFromHash());
    };
    const onPhotosMode = (event: Event) => {
      const detail = (event as CustomEvent<{ dark?: boolean }>).detail;
      if (typeof detail?.dark === 'boolean') {
        setPhotosDarkMode(detail.dark);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('shree:photos-mode', onPhotosMode);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('shree:photos-mode', onPhotosMode);
    };
  }, []);

  // Deterministic RAF-throttled viewport-center section resolver + programmatic scroll lock
  useEffect(() => {
    let rafId: number | null = null;

    const resolveActiveSection = () => {
      rafId = null;

      // Keep locked target while programmatic nav scroll is gliding smoothly
      const lock = navLockRef.current;
      if (lock) {
        if (performance.now() < lock.until) {
          const targetEl = document.getElementById(lock.targetId);
          if (targetEl) {
            const rect = targetEl.getBoundingClientRect();
            const probeY = window.innerHeight * 0.42;
            const arrived =
              (rect.top <= probeY && rect.bottom >= probeY) ||
              (Math.abs(rect.top) < 24 && rect.bottom > 80);
            if (arrived) {
              navLockRef.current = null;
            } else {
              commitActiveSection(lock.targetId);
              return;
            }
          }
        } else {
          navLockRef.current = null;
        }
      }

      const probeY = window.innerHeight * 0.42;
      let resolved = TRACKED_SECTION_IDS[0];
      let bestDist = Number.POSITIVE_INFINITY;

      // Special-case near bottom so Contact always highlights reliably
      const docEl = document.documentElement;
      if (window.scrollY + window.innerHeight >= docEl.scrollHeight - 24) {
        commitActiveSection('contact');
        return;
      }

      for (let i = 0; i < TRACKED_SECTION_IDS.length; i++) {
        const id = TRACKED_SECTION_IDS[i];
        const el = document.getElementById(id);
        if (!el) continue;

        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          resolved = id;
          bestDist = 0;
          break;
        }

        const dist = rect.top > probeY ? rect.top - probeY : probeY - rect.bottom;
        if (dist < bestDist) {
          bestDist = dist;
          resolved = id;
        }
      }

      commitActiveSection(resolved);
    };

    const scheduleResolve = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(resolveActiveSection);
    };

    const clearLockOnUserInput = () => {
      if (navLockRef.current) {
        navLockRef.current = null;
      }
    };

    const onKeyScroll = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageDown' ||
        e.key === 'PageUp' ||
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === ' '
      ) {
        clearLockOnUserInput();
      }
    };

    window.addEventListener('scroll', scheduleResolve, { passive: true });
    window.addEventListener('resize', scheduleResolve, { passive: true });
    window.addEventListener('wheel', clearLockOnUserInput, { passive: true });
    window.addEventListener('touchstart', clearLockOnUserInput, { passive: true });
    window.addEventListener('keydown', onKeyScroll, { passive: true });

    // Initial resolution once layout settles
    scheduleResolve();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleResolve);
      window.removeEventListener('resize', scheduleResolve);
      window.removeEventListener('wheel', clearLockOnUserInput);
      window.removeEventListener('touchstart', clearLockOnUserInput);
      window.removeEventListener('keydown', onKeyScroll);
    };
  }, [commitActiveSection, preloaderDone]);

  // Auto-play background music on open (falls back to first gesture if browser blocks autoplay)
  useEffect(() => {
    ambientAudio.startAutoplay(setSoundOn);
    return () => {
      ambientAudio.dispose();
    };
  }, []);

  // Initialize mobile gyroscope / tilt motion (desktop & reduced-motion stay cleanly untouched)
  useEffect(() => {
    const unsubscribe = gyroscope.subscribe(setGyroStatus);
    gyroscope.init();
    return () => {
      unsubscribe();
      gyroscope.dispose();
    };
  }, []);

  const handleToggleGyro = useCallback(async () => {
    await gyroscope.toggle();
  }, []);

  const handleToggleSound = useCallback(async () => {
    const next = !soundOn;
    const active = await ambientAudio.setEnabled(next);
    setSoundOn(active);
  }, [soundOn]);

  const handleSelectProject = useCallback(
    (project: Project) => {
      setActiveProject(project);
      setCursor('default');
      ambientAudio.playChime(659.25);
      const nextHash = `#project/${project.slug}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    },
    [setCursor]
  );

  const handleCloseProject = useCallback(() => {
    setActiveProject(null);
    setCursor('default');
    if (window.location.hash.startsWith('#project/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [setCursor]);

  const handleNavigate = useCallback(
    (sectionId: string, opts?: { openIndex?: boolean }) => {
      const wasCaseStudyOpen = Boolean(activeProject);
      if (wasCaseStudyOpen) {
        handleCloseProject();
      }

      if (opts?.openIndex) {
        setPhotosDarkMode(true);
        window.dispatchEvent(new CustomEvent('shree:open-index'));
      }

      // Immediately update active section & lock scroll tracking so nav pill glides smoothly without flicker
      commitActiveSection(sectionId);
      navLockRef.current = {
        targetId: sectionId,
        until: performance.now() + 1450,
      };

      const performScroll = () => {
        const target = document.getElementById(sectionId);
        if (!target) {
          navLockRef.current = null;
          return;
        }

        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, {
            offset: 0,
            duration: 1.05,
            onComplete: () => {
              navLockRef.current = null;
            },
          });
        } else {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };

      if (wasCaseStudyOpen) {
        window.setTimeout(performScroll, 60);
      } else {
        performScroll();
      }
    },
    [activeProject, commitActiveSection, handleCloseProject]
  );

  const isDarkHeader =
    DARK_SECTION_IDS.has(activeSection) || (activeSection === 'photos' && photosDarkMode);

  return (
    <div className="relative min-h-screen bg-[#ECECE8] text-[#111113]">
      {/* Subtle full-viewport film grain texture */}
      <div className="editorial-grain fixed inset-0 z-[80]" aria-hidden="true" />

      {/* Editorial Preloader */}
      {!preloaderDone && <Preloader onComplete={() => setPreloaderDone(true)} />}

      {/* Custom Desktop Spring Cursor */}
      <CustomCursor cursor={cursorState} />

      {/* Universal Click/Tap Ripple (Mouse + Touch + Stylus) */}
      <ClickRipple />

      {/* Floating Adaptive Header + Quick Drawer */}
      <Navigation
        activeSection={activeSection}
        isDarkHeader={isDarkHeader}
        photosDarkMode={photosDarkMode}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        gyroStatus={gyroStatus}
        onToggleGyro={handleToggleGyro}
        onNavigate={handleNavigate}
        onSelectProject={handleSelectProject}
        setCursor={setCursor}
        isHidden={Boolean(activeProject)}
      />

      {/* Narrative Portfolio Flow */}
      <main>
        <HeroSection
          onExploreWork={() => handleNavigate('work')}
          onOpenWorld={() => handleNavigate('photos')}
          setCursor={setCursor}
        />

        <ManifestoSection setCursor={setCursor} />

        {/* Photography Archive (11 real shots): 3D Flow + Kinetic Index */}
        <SelectedWorksSection photos={LAB_ITEMS} setCursor={setCursor} />

        {/* Real Software Builds (5 projects): 3D Orbital World */}
        <MotionWorldSection
          projects={PROJECTS}
          onSelectProject={handleSelectProject}
          setCursor={setCursor}
        />

        <CapabilitiesBento setCursor={setCursor} />

        <AboutProcessSection setCursor={setCursor} />

        <FaqSection setCursor={setCursor} />

        <ContactFooter setCursor={setCursor} />
      </main>

      {/* Immersive Dark-Mode Case Study Overlay */}
      <CaseStudyView
        project={activeProject}
        allProjects={PROJECTS}
        onClose={handleCloseProject}
        onSelectProject={handleSelectProject}
        setCursor={setCursor}
      />
    </div>
  );
}
