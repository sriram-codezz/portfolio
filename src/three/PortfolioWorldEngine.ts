import * as THREE from 'three';
import { LAB_ITEMS, PROJECTS } from '../data/portfolio';
import type { LabItem, Project } from '../types/portfolio';
import { createAboutChapter } from './chapters/aboutChapter';
import { createBuildsChapter } from './chapters/buildsChapter';
import { createContactChapter } from './chapters/contactChapter';
import { createCraftChapter } from './chapters/craftChapter';
import { createFaqChapter } from './chapters/faqChapter';
import { createHeroChapter } from './chapters/heroChapter';
import { createManifestoChapter } from './chapters/manifestoChapter';
import { createPhotosChapter } from './chapters/photosChapter';
import { createStudioEnvironmentMap, disposeObjectTree } from './textures';
import { CHAPTERS, MAX_JOURNEY, getChapterProximity, sampleAtmosphere } from './theme';
import type {
  ChapterCallbacks,
  ChapterModule,
  FinishMode,
  InspectTarget,
  WorldHudSnapshot,
} from './types';

function getInitialInspectFromHash(): InspectTarget {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(/^#project\/([a-z0-9-]+)$/i);
  if (!match) return null;
  const index = PROJECTS.findIndex((p) => p.slug === match[1]);
  if (index < 0) return null;
  return { kind: 'project', project: PROJECTS[index], index };
}

export interface PortfolioWorldEngineOptions {
  container: HTMLElement;
  onHudUpdate: (snapshot: WorldHudSnapshot) => void;
  onContextLost?: () => void;
}

export class PortfolioWorldEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: WorldHudSnapshot) => void;
  private onContextLost?: () => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envMap: THREE.Texture | null = null;
  private fog: THREE.Fog;

  private ambientLight: THREE.AmbientLight;
  private keyLight: THREE.DirectionalLight;
  private rimLightA: THREE.PointLight;
  private rimLightB: THREE.PointLight;
  private spineLine: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private spineTraveler: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;

  private cameraCurve: THREE.CatmullRomCurve3;
  private lookAtCurve: THREE.CatmullRomCurve3;
  private journeyCurve: THREE.CatmullRomCurve3;

  private chapters: ChapterModule[] = [];
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2(99, 99);
  private pointerTarget = { x: 0, y: 0 };
  private pointerSmooth = { x: 0, y: 0 };

  private targetJourney = 0;
  private currentJourney = 0;
  private finishMode: FinishMode = 'auto';
  private inspectTarget: InspectTarget = null;
  private hoverHint: string | null = null;
  private activeChapterIndex = 0;
  private loadingProgress = 0.25;
  private ready = false;

  private isDragging = false;
  private dragMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchMode: 'undecided' | 'vertical' | 'horizontal' = 'undecided';
  private lastHitObject: THREE.Object3D | null = null;

  private tmpCamPos = new THREE.Vector3();
  private tmpLookAt = new THREE.Vector3();
  private tmpDir = new THREE.Vector3();
  private tmpDesiredCam = new THREE.Vector3();
  private tmpDesiredLook = new THREE.Vector3();
  private currentCamPos = new THREE.Vector3(...CHAPTERS[0].cameraPos);
  private currentLookAt = new THREE.Vector3(...CHAPTERS[0].lookAt);

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudThrottle = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private prefersReducedMotion = false;

  constructor(opts: PortfolioWorldEngineOptions) {
    this.container = opts.container;
    this.onHudUpdate = opts.onHudUpdate;
    this.onContextLost = opts.onContextLost;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(this.container.clientWidth || window.innerWidth, 1);
    const height = Math.max(this.container.clientHeight || window.innerHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const isMobile = width < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const initPalette = sampleAtmosphere(0, 'auto');
    this.scene.background = new THREE.Color(initPalette.bg);
    this.fog = new THREE.Fog(initPalette.fog, initPalette.fogNear, initPalette.fogFar);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 160);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // Procedural lightweight studio reflections
    try {
      this.envMap = createStudioEnvironmentMap(this.renderer);
      this.scene.environment = this.envMap;
    } catch {
      this.envMap = null;
    }

    // Core dynamic lighting rig
    this.ambientLight = new THREE.AmbientLight(
      initPalette.ambientLight,
      initPalette.ambientIntensity
    );
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(initPalette.keyLight, initPalette.keyIntensity);
    this.keyLight.position.set(12, 18, 16);
    this.scene.add(this.keyLight);

    this.rimLightA = new THREE.PointLight(initPalette.rimLightA, initPalette.rimIntensityA, 72, 1.3);
    this.rimLightA.position.set(-10, 6, 4);
    this.scene.add(this.rimLightA);

    this.rimLightB = new THREE.PointLight(initPalette.rimLightB, initPalette.rimIntensityB, 72, 1.3);
    this.rimLightB.position.set(10, -4, -6);
    this.scene.add(this.rimLightB);

    // Smooth camera & station curves
    this.cameraCurve = new THREE.CatmullRomCurve3(
      CHAPTERS.map((c) => new THREE.Vector3(...c.cameraPos)),
      false,
      'catmullrom',
      0.38
    );
    this.lookAtCurve = new THREE.CatmullRomCurve3(
      CHAPTERS.map((c) => new THREE.Vector3(...c.lookAt)),
      false,
      'catmullrom',
      0.38
    );
    this.journeyCurve = new THREE.CatmullRomCurve3(
      CHAPTERS.map((c) => new THREE.Vector3(c.station[0], c.station[1] - 4.4, c.station[2] + 0.5)),
      false,
      'catmullrom',
      0.42
    );

    // Continuous architectural filament connecting all 8 stations through space (Lettra-inspired thread)
    const spinePoints = this.journeyCurve.getPoints(220);
    const spineGeo = new THREE.BufferGeometry().setFromPoints(spinePoints);
    const spineMat = new THREE.LineBasicMaterial({
      color: initPalette.wireColor,
      transparent: true,
      opacity: 0.16,
    });
    this.spineLine = new THREE.Line(spineGeo, spineMat);
    this.scene.add(this.spineLine);

    this.spineTraveler = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshBasicMaterial({
        color: initPalette.accentHex,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.scene.add(this.spineTraveler);

    // Build all 8 bespoke chapters
    const callbacks: ChapterCallbacks = {
      navigateToChapter: (index) => this.navigateToChapter(index),
      inspectProject: (project) => this.inspectProject(project),
      inspectPhoto: (photo) => this.inspectPhoto(photo),
      openExternalUrl: (url) => {
        if (url.startsWith('mailto:')) {
          window.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      },
      setHoverHint: (hint) => this.setHoverHint(hint),
    };

    this.chapters = [
      createHeroChapter(callbacks),
      createManifestoChapter(callbacks),
      createPhotosChapter(callbacks),
      createBuildsChapter(callbacks),
      createCraftChapter(callbacks),
      createAboutChapter(callbacks),
      createFaqChapter(callbacks),
      createContactChapter(callbacks),
    ];

    this.chapters.forEach((chapter, idx) => {
      chapter.group.position.set(...CHAPTERS[idx].station);
      this.scene.add(chapter.group);
    });

    // Honor initial #project/<slug> hash
    const initialInspect = getInitialInspectFromHash();
    if (initialInspect) {
      this.targetJourney = 3;
      this.currentJourney = 3;
      this.inspectTarget = initialInspect;
      this.activeChapterIndex = 3;
    }

    // Bind events
    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Font refresh once web fonts settle
    this.loadingProgress = 0.72;
    this.emitHud();

    const finishLoading = () => {
      if (this.disposed) return;
      this.chapters.forEach((c) => c.onRefreshFonts?.());
      this.loadingProgress = 1;
      this.ready = true;
      this.emitHud();
    };

    if (document.fonts && document.fonts.ready) {
      const timeout = window.setTimeout(finishLoading, 1800);
      document.fonts.ready.then(() => {
        window.clearTimeout(timeout);
        finishLoading();
      });
    } else {
      window.setTimeout(finishLoading, 300);
    }

    this.lastTime = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  public navigateToChapter(chapterIndex: number) {
    const clamped = Math.max(0, Math.min(MAX_JOURNEY, chapterIndex));
    if (this.inspectTarget) {
      this.closeInspect();
    }
    this.targetJourney = clamped;
    this.hoverHint = null;
    this.emitHud();
  }

  public setFinishMode(mode: FinishMode) {
    this.finishMode = mode;
    this.emitHud();
  }

  public inspectProject(project: Project) {
    const index = PROJECTS.findIndex((p) => p.id === project.id);
    if (index < 0) return;
    this.targetJourney = 3;
    this.inspectTarget = { kind: 'project', project, index };
    this.hoverHint = null;
    const nextHash = `#project/${project.slug}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
    this.emitHud();
  }

  public inspectPhoto(photo: LabItem) {
    const index = LAB_ITEMS.findIndex((p) => p.id === photo.id);
    if (index < 0) return;
    this.targetJourney = 2;
    this.inspectTarget = { kind: 'photo', photo, index };
    this.hoverHint = null;
    this.emitHud();
  }

  public stepInspect(delta: number) {
    if (!this.inspectTarget) return;
    if (this.inspectTarget.kind === 'project') {
      const next = (this.inspectTarget.index + delta + PROJECTS.length) % PROJECTS.length;
      this.inspectProject(PROJECTS[next]);
    } else {
      const next = (this.inspectTarget.index + delta + LAB_ITEMS.length) % LAB_ITEMS.length;
      this.inspectPhoto(LAB_ITEMS[next]);
    }
  }

  public closeInspect() {
    if (!this.inspectTarget) return;
    this.inspectTarget = null;
    this.hoverHint = null;
    if (window.location.hash.startsWith('#project/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    this.emitHud();
  }

  private setHoverHint(hint: string | null) {
    if (this.hoverHint === hint) return;
    this.hoverHint = hint;
    this.emitHud();
  }

  private emitHud() {
    const active = CHAPTERS[this.activeChapterIndex] ?? CHAPTERS[0];
    const palette = sampleAtmosphere(this.currentJourney, this.finishMode);
    this.onHudUpdate({
      journey: this.currentJourney,
      activeChapterIndex: this.activeChapterIndex,
      activeChapterId: active.id,
      activeChapterLabel: active.label,
      isDarkTheme: palette.isDark,
      finishMode: this.finishMode,
      inspectTarget: this.inspectTarget,
      hoverHint: this.hoverHint,
      loadingProgress: this.loadingProgress,
      ready: this.ready,
    });
  }

  private handleResize() {
    const width = Math.max(this.container.clientWidth || window.innerWidth, 1);
    const height = Math.max(this.container.clientHeight || window.innerHeight, 1);
    const isMobile = width < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (this.inspectTarget) {
      if (Math.abs(e.deltaY) > 48) {
        this.closeInspect();
      }
      return;
    }
    const scale = e.deltaMode === 1 ? 0.032 : e.deltaMode === 2 ? 0.85 : 0.00095;
    const step = e.deltaY * scale;
    this.targetJourney = Math.max(0, Math.min(MAX_JOURNEY, this.targetJourney + step));
  };

  private onPointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.dragMovedDist = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.touchMode = 'undecided';
    this.updateNdc(e.clientX, e.clientY);
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.pointerTarget.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerTarget.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }
    this.updateNdc(e.clientX, e.clientY);

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.dragMovedDist += Math.hypot(dx, dy);

      if (this.touchMode === 'undecided' && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        this.touchMode =
          Math.abs(dx) >= Math.abs(dy) && (this.activeChapterIndex === 2 || this.activeChapterIndex === 3)
            ? 'horizontal'
            : 'vertical';
      }

      if (this.touchMode === 'horizontal' || (!this.inspectTarget && e.pointerType === 'mouse' && (this.activeChapterIndex === 2 || this.activeChapterIndex === 3))) {
        const chapter = this.chapters[this.activeChapterIndex];
        chapter?.onDrag?.(dx, dy);
      } else if (!this.inspectTarget && (e.pointerType === 'touch' || this.touchMode === 'vertical')) {
        this.targetJourney = Math.max(0, Math.min(MAX_JOURNEY, this.targetJourney - dy * 0.0042));
      }
    }

    this.performRaycast(false, e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent) => {
    const wasClick = this.dragMovedDist < 8;
    this.isDragging = false;
    this.touchMode = 'undecided';
    if (wasClick) {
      this.updateNdc(e.clientX, e.clientY);
      this.performRaycast(true, e.clientX, e.clientY);
    }
  };

  private onPointerLeave = () => {
    this.isDragging = false;
    this.pointerTarget.x = 0;
    this.pointerTarget.y = 0;
    this.ndc.set(99, 99);
    this.lastHitObject = null;
    this.renderer.domElement.style.cursor = 'default';
    this.setHoverHint(null);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.inspectTarget) {
      this.closeInspect();
      return;
    }
    if (this.inspectTarget) {
      if (e.key === 'ArrowRight') this.stepInspect(1);
      if (e.key === 'ArrowLeft') this.stepInspect(-1);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      this.navigateToChapter(Math.min(MAX_JOURNEY, Math.round(this.targetJourney) + 1));
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      this.navigateToChapter(Math.max(0, Math.round(this.targetJourney) - 1));
    } else if (e.key === 'Home') {
      this.navigateToChapter(0);
    } else if (e.key === 'End') {
      this.navigateToChapter(MAX_JOURNEY);
    }
  };

  private onHashChange = () => {
    const parsed = getInitialInspectFromHash();
    if (parsed) {
      this.targetJourney = 3;
      this.inspectTarget = parsed;
      this.emitHud();
    } else if (this.inspectTarget?.kind === 'project') {
      this.inspectTarget = null;
      this.emitHud();
    }
  };

  private onWebGLContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLost?.();
  };

  private bindEvents() {
    const el = this.renderer.domElement;
    el.addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointerleave', this.onPointerLeave);
    el.addEventListener('webglcontextlost', this.onWebGLContextLost);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('hashchange', this.onHashChange);
  }

  private unbindEvents() {
    const el = this.renderer.domElement;
    el.removeEventListener('wheel', this.onWheel);
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('pointerleave', this.onPointerLeave);
    el.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('hashchange', this.onHashChange);
  }

  private updateNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private performRaycast(isClick: boolean, _clientX: number, _clientY: number) {
    if (Math.abs(this.ndc.x) > 1.2 || Math.abs(this.ndc.y) > 1.2) return;
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const activeCandidates: THREE.Object3D[] = [];
    const candidateChapterMap = new Map<THREE.Object3D, ChapterModule>();

    for (const chapter of this.chapters) {
      if (!chapter.group.visible || chapter.interactables.length === 0) continue;
      for (const obj of chapter.interactables) {
        activeCandidates.push(obj);
        candidateChapterMap.set(obj, chapter);
      }
    }

    const hits = this.raycaster.intersectObjects(activeCandidates, true);
    let resolvedObj: THREE.Object3D | null = null;
    let resolvedChapter: ChapterModule | null = null;

    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        const owner = candidateChapterMap.get(cur);
        if (owner) {
          resolvedObj = cur;
          resolvedChapter = owner;
          break;
        }
        cur = cur.parent;
      }
      if (resolvedObj) break;
    }

    // Notify active chapter(s) of hover transitions
    for (const chapter of this.chapters) {
      if (!chapter.group.visible) continue;
      chapter.onPointerMove?.(
        chapter === resolvedChapter ? resolvedObj : null,
        this.ndc,
        {
          isDragging: this.isDragging,
          dragDeltaX: 0,
          dragDeltaY: 0,
        }
      );
    }

    this.lastHitObject = resolvedObj;
    const isOrbitChapter = this.activeChapterIndex === 2 || this.activeChapterIndex === 3;
    this.renderer.domElement.style.cursor = resolvedObj
      ? 'pointer'
      : this.isDragging && isOrbitChapter
        ? 'grabbing'
        : isOrbitChapter
          ? 'grab'
          : 'default';

    if (!resolvedObj) {
      this.setHoverHint(null);
    }

    if (isClick && resolvedObj && resolvedChapter) {
      resolvedChapter.onClick?.(resolvedObj);
    }
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.tick);

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += this.prefersReducedMotion ? dt * 0.25 : dt;

    const width = this.container.clientWidth || window.innerWidth;
    const isMobile = width < 768;

    // Smooth journey interpolation
    const jLerp = this.prefersReducedMotion ? 1 : 1 - Math.exp(-dt * 5.8);
    this.currentJourney += (this.targetJourney - this.currentJourney) * jLerp;
    if (Math.abs(this.targetJourney - this.currentJourney) < 0.0004) {
      this.currentJourney = this.targetJourney;
    }

    // Smooth pointer parallax
    const pLerp = 1 - Math.exp(-dt * 5.0);
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * pLerp;
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * pLerp;

    // Resolve active chapter index
    const nearest = Math.max(0, Math.min(MAX_JOURNEY, Math.round(this.currentJourney)));
    const chapterChanged = nearest !== this.activeChapterIndex;
    if (chapterChanged) {
      this.activeChapterIndex = nearest;
    }

    // Dynamic atmosphere interpolation
    const palette = sampleAtmosphere(this.currentJourney, this.finishMode);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(palette.bg);
    }
    this.fog.color.setHex(palette.fog);
    this.fog.near = palette.fogNear;
    this.fog.far = palette.fogFar;

    this.ambientLight.color.setHex(palette.ambientLight);
    this.ambientLight.intensity = palette.ambientIntensity;
    this.keyLight.color.setHex(palette.keyLight);
    this.keyLight.intensity = palette.keyIntensity;
    this.rimLightA.color.setHex(palette.rimLightA);
    this.rimLightA.intensity = palette.rimIntensityA;
    this.rimLightB.color.setHex(palette.rimLightB);
    this.rimLightB.intensity = palette.rimIntensityB;

    this.spineLine.material.color.setHex(palette.wireColor);
    this.spineLine.material.opacity = this.inspectTarget ? 0.0 : palette.isDark ? 0.14 : 0.1;
    this.spineTraveler.visible = !this.inspectTarget && Math.abs(this.targetJourney - this.currentJourney) > 0.04;
    this.spineTraveler.material.color.setHex(palette.accentHex);

    // Camera target calculation (journey spline OR inspect close-up)
    const u = Math.max(0, Math.min(1, this.currentJourney / MAX_JOURNEY));
    this.cameraCurve.getPoint(u, this.tmpCamPos);
    this.lookAtCurve.getPoint(u, this.tmpLookAt);

    // Position traveling node along the continuous architectural filament
    this.journeyCurve.getPoint(u, this.spineTraveler.position);

    let desiredCam = this.tmpDesiredCam.copy(this.tmpCamPos);
    let desiredLook = this.tmpDesiredLook.copy(this.tmpLookAt);

    if (this.inspectTarget) {
      const targetChapterIdx = this.inspectTarget.kind === 'project' ? 3 : 2;
      const pose = this.chapters[targetChapterIdx]?.getInspectPose?.(this.inspectTarget);
      if (pose) {
        desiredCam.copy(pose.cameraPos);
        desiredLook.copy(pose.lookAt);
      }
    }

    // Gentle mobile portrait zoom-back so full 3D stages fit comfortably
    if (isMobile && this.camera.aspect < 0.85) {
      const pullback = Math.min(7.5, (0.95 - this.camera.aspect) * 14);
      this.tmpDir.copy(desiredCam).sub(desiredLook).normalize();
      desiredCam.addScaledVector(this.tmpDir, pullback);
    }

    // Subtle pointer & breathing parallax
    const parallaxScale = this.inspectTarget ? 0.22 : isMobile ? 0.3 : 0.65;
    desiredCam.x += this.pointerSmooth.x * parallaxScale + Math.sin(this.elapsed * 0.42) * 0.08;
    desiredCam.y += this.pointerSmooth.y * (parallaxScale * 0.6) + Math.cos(this.elapsed * 0.35) * 0.06;

    // Follow camera smoothly with frame-rate independent damping
    const cLerp = this.prefersReducedMotion ? 1 : 1 - Math.exp(-dt * (this.inspectTarget ? 5.2 : 6.4));
    this.currentCamPos.lerp(desiredCam, cLerp);
    this.currentLookAt.lerp(desiredLook, cLerp);

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // Keep rim lights floating near the active camera zone so every station is sculpted cinematically
    this.rimLightA.position.set(
      this.currentLookAt.x - 10,
      this.currentLookAt.y + 6,
      this.currentLookAt.z + 6
    );
    this.rimLightB.position.set(
      this.currentLookAt.x + 11,
      this.currentLookAt.y - 3,
      this.currentLookAt.z + 5
    );
    this.keyLight.position.set(
      this.currentLookAt.x + 12,
      this.currentLookAt.y + 18,
      this.currentLookAt.z + 18
    );

    // Update all chapters (cull far chapters cleanly for locked 60fps & zero background bleed)
    for (let i = 0; i < this.chapters.length; i++) {
      const chapter = this.chapters[i];
      const proximity = getChapterProximity(this.currentJourney, i, 0.92);
      const isInspectHost =
        (this.inspectTarget?.kind === 'project' && i === 3) ||
        (this.inspectTarget?.kind === 'photo' && i === 2);
      const isVisible =
        this.inspectTarget
          ? isInspectHost
          : proximity > 0.005 || Math.abs(this.currentJourney - i) < 0.92;
      chapter.group.visible = isVisible;
      if (!isVisible) continue;

      chapter.update({
        journey: this.currentJourney,
        localOffset: this.currentJourney - i,
        proximity,
        time: this.elapsed,
        dt,
        pointer: this.pointerSmooth,
        palette,
        finishMode: this.finishMode,
        inspectTarget: this.inspectTarget,
        camera: this.camera,
        isMobile,
      });
    }

    // Re-check cursor when dragging state settles
    if (!this.isDragging && this.lastHitObject === null) {
      const isOrbit = this.activeChapterIndex === 2 || this.activeChapterIndex === 3;
      this.renderer.domElement.style.cursor = isOrbit ? 'grab' : 'default';
    }

    this.renderer.render(this.scene, this.camera);

    // Throttled HUD update (~15Hz during scroll)
    this.hudThrottle += dt;
    if (chapterChanged || (Math.abs(this.targetJourney - this.currentJourney) > 0.002 && this.hudThrottle > 0.066)) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  };

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.unbindEvents();
    this.resizeObserver.disconnect();
    this.chapters.forEach((chapter) => chapter.dispose());
    this.chapters = [];
    this.envMap?.dispose();
    this.envMap = null;
    disposeObjectTree(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
