import type * as THREE from 'three';
import type { LabItem, Project } from '../types/portfolio';

export type FinishMode = 'auto' | 'alabaster' | 'obsidian' | 'iridescent';

export type ChapterId =
  | 'top'
  | 'manifesto'
  | 'photos'
  | 'work'
  | 'craft'
  | 'about'
  | 'faq'
  | 'contact';

export interface PaletteTokens {
  isDark: boolean;
  bg: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  ink: string;
  inkMuted: string;
  inkHex: number;
  surface: number;
  surfaceHex: string;
  surfaceBorder: string;
  surfaceAlt: number;
  accent: string;
  accentHex: number;
  accentSecondary: number;
  ambientLight: number;
  ambientIntensity: number;
  keyLight: number;
  keyIntensity: number;
  rimLightA: number;
  rimIntensityA: number;
  rimLightB: number;
  rimIntensityB: number;
  particleColor: number;
  wireColor: number;
  metalness: number;
  roughness: number;
  iridescence: number;
}

export interface ChapterDef {
  index: number;
  id: ChapterId;
  label: string;
  shortLabel: string;
  station: [number, number, number];
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  palette: PaletteTokens;
}

export type InspectTarget =
  | { kind: 'project'; project: Project; index: number }
  | { kind: 'photo'; photo: LabItem; index: number }
  | null;

export interface InteractionHit {
  id: string;
  cursor?: 'pointer' | 'grab' | 'default';
  onClick?: () => void;
  onHover?: (hovered: boolean) => void;
}

export interface ChapterCallbacks {
  navigateToChapter: (chapterIndex: number) => void;
  inspectProject: (project: Project) => void;
  inspectPhoto: (photo: LabItem) => void;
  openExternalUrl: (url: string) => void;
  setHoverHint: (hint: string | null) => void;
}

export interface ChapterUpdateParams {
  journey: number;
  localOffset: number; // journey - chapter.index
  proximity: number; // 0..1 smoothly peaking at chapter center
  time: number;
  dt: number;
  pointer: { x: number; y: number }; // smoothed -1..1
  palette: PaletteTokens;
  finishMode: FinishMode;
  inspectTarget: InspectTarget;
  camera: THREE.PerspectiveCamera;
  isMobile: boolean;
}

export interface ChapterInspectPose {
  cameraPos: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export interface ChapterModule {
  id: ChapterId;
  index: number;
  group: THREE.Group;
  interactables: THREE.Object3D[];
  update: (params: ChapterUpdateParams) => void;
  onPointerMove?: (
    hitObject: THREE.Object3D | null,
    ndc: THREE.Vector2,
    params: { isDragging: boolean; dragDeltaX: number; dragDeltaY: number }
  ) => void;
  onClick?: (hitObject: THREE.Object3D) => boolean;
  onDrag?: (dx: number, dy: number) => void;
  getInspectPose?: (target: NonNullable<InspectTarget>) => ChapterInspectPose | null;
  onRefreshFonts?: () => void;
  dispose: () => void;
}

export interface WorldHudSnapshot {
  journey: number;
  activeChapterIndex: number;
  activeChapterId: ChapterId;
  activeChapterLabel: string;
  isDarkTheme: boolean;
  finishMode: FinishMode;
  inspectTarget: InspectTarget;
  hoverHint: string | null;
  loadingProgress: number;
  ready: boolean;
}
