import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibleFallback } from './components/AccessibleFallback';
import { MinimalHud } from './components/MinimalHud';
import { PortfolioWorldEngine } from './three/PortfolioWorldEngine';
import { CHAPTERS } from './three/theme';
import type { FinishMode, WorldHudSnapshot } from './three/types';

const INITIAL_HUD: WorldHudSnapshot = {
  journey: 0,
  activeChapterIndex: 0,
  activeChapterId: CHAPTERS[0].id,
  activeChapterLabel: CHAPTERS[0].label,
  isDarkTheme: false,
  finishMode: 'auto',
  inspectTarget: null,
  hoverHint: null,
  loadingProgress: 0.1,
  ready: false,
};

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PortfolioWorldEngine | null>(null);
  const [hud, setHud] = useState<WorldHudSnapshot>(INITIAL_HUD);
  const [webglUnavailable, setWebglUnavailable] = useState(() => !hasWebGLSupport());

  useEffect(() => {
    if (webglUnavailable) return;
    const container = mountRef.current;
    if (!container) return;

    let engine: PortfolioWorldEngine | null = null;
    try {
      engine = new PortfolioWorldEngine({
        container,
        onHudUpdate: (snapshot) => setHud(snapshot),
        onContextLost: () => setWebglUnavailable(true),
      });
      engineRef.current = engine;
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [webglUnavailable]);

  const handleNavigate = useCallback((chapterIndex: number) => {
    engineRef.current?.navigateToChapter(chapterIndex);
  }, []);

  const handleFinishChange = useCallback((mode: FinishMode) => {
    engineRef.current?.setFinishMode(mode);
  }, []);

  const handleCloseInspect = useCallback(() => {
    engineRef.current?.closeInspect();
  }, []);

  const handleStepInspect = useCallback((delta: number) => {
    engineRef.current?.stepInspect(delta);
  }, []);

  if (webglUnavailable) {
    return <AccessibleFallback visible />;
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#ECECE8] text-[#111113]">
      {/* Persistent full-viewport unified Three.js world */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 h-full w-full select-none"
        aria-label="Interactive 3D portfolio world for Sriram Kumar (Shree)"
      />

      {/* Ultra-subtle tactile film grain over canvas (Chawan / Leica feel) */}
      <div className="editorial-grain pointer-events-none fixed inset-0 z-10" aria-hidden="true" />

      {/* Ultra-minimal HTML chrome (top finish switcher, chapter dots, inspect bar) */}
      <MinimalHud
        hud={hud}
        onNavigate={handleNavigate}
        onFinishChange={handleFinishChange}
        onCloseInspect={handleCloseInspect}
        onStepInspect={handleStepInspect}
      />

      {/* Semantic screen-reader layer */}
      <AccessibleFallback visible={false} />
    </div>
  );
}
