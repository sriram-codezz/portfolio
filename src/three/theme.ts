import * as THREE from 'three';
import type { ChapterDef, FinishMode, PaletteTokens } from './types';

export const ALABASTER_PALETTE: PaletteTokens = {
  isDark: false,
  bg: 0xecece8,
  fog: 0xecece8,
  fogNear: 15,
  fogFar: 33,
  ink: '#111113',
  inkMuted: '#58585f',
  inkHex: 0x111113,
  surface: 0xf7f6f2,
  surfaceHex: '#F7F6F2',
  surfaceBorder: 'rgba(17, 17, 19, 0.16)',
  surfaceAlt: 0xe1dfd8,
  accent: '#18181b',
  accentHex: 0x18181b,
  accentSecondary: 0x9b7a56,
  ambientLight: 0xffffff,
  ambientIntensity: 0.78,
  keyLight: 0xfffdf8,
  keyIntensity: 1.55,
  rimLightA: 0xd8cec0,
  rimIntensityA: 0.9,
  rimLightB: 0xc2ccd6,
  rimIntensityB: 0.65,
  particleColor: 0x2f2f35,
  wireColor: 0x626269,
  metalness: 0.28,
  roughness: 0.42,
  iridescence: 0.08,
};

const WARM_BONE_PALETTE: PaletteTokens = {
  ...ALABASTER_PALETTE,
  bg: 0xe3e0d8,
  fog: 0xe3e0d8,
  surface: 0xf3f1eb,
  surfaceHex: '#F3F1EB',
  surfaceAlt: 0xd5d0c4,
  accentSecondary: 0x8f6f4c,
  keyLight: 0xfff7ea,
  rimLightA: 0xd4c2a8,
};

export const OBSIDIAN_PALETTE: PaletteTokens = {
  isDark: true,
  bg: 0x08080b,
  fog: 0x08080b,
  fogNear: 16,
  fogFar: 35,
  ink: '#F4F3EF',
  inkMuted: '#A1A1AA',
  inkHex: 0xf4f3ef,
  surface: 0x13141a,
  surfaceHex: '#13141A',
  surfaceBorder: 'rgba(244, 243, 239, 0.16)',
  surfaceAlt: 0x1c1e27,
  accent: '#E6DCCB',
  accentHex: 0xe6dccb,
  accentSecondary: 0x6e9bc5,
  ambientLight: 0x8a92a6,
  ambientIntensity: 0.55,
  keyLight: 0xfaf6ef,
  keyIntensity: 1.75,
  rimLightA: 0xe6dccb,
  rimIntensityA: 1.1,
  rimLightB: 0x5c8ab8,
  rimIntensityB: 1.0,
  particleColor: 0xcbd4e6,
  wireColor: 0x6d758c,
  metalness: 0.84,
  roughness: 0.22,
  iridescence: 0.28,
};

const TWILIGHT_SLATE_PALETTE: PaletteTokens = {
  ...OBSIDIAN_PALETTE,
  bg: 0x14151c,
  fog: 0x14151c,
  surface: 0x1e202a,
  surfaceHex: '#1E202A',
  surfaceAlt: 0x282b38,
  ambientIntensity: 0.65,
  keyLight: 0xf4f2ec,
  rimLightA: 0xd9c8b4,
  rimLightB: 0x7ea6cf,
  metalness: 0.72,
  roughness: 0.28,
};

const COOL_STONE_PALETTE: PaletteTokens = {
  ...OBSIDIAN_PALETTE,
  bg: 0x1b1c22,
  fog: 0x1b1c22,
  surface: 0x252730,
  surfaceHex: '#252730',
  surfaceAlt: 0x2f323e,
  ambientIntensity: 0.72,
  keyLight: 0xf7f5f0,
  rimLightA: 0xe6e2d8,
  rimLightB: 0x8fa3ba,
  metalness: 0.56,
  roughness: 0.34,
};

export const IRIDESCENT_PALETTE: PaletteTokens = {
  isDark: true,
  bg: 0x090714,
  fog: 0x090714,
  fogNear: 16,
  fogFar: 36,
  ink: '#F8F7FF',
  inkMuted: '#C4B5FD',
  inkHex: 0xf8f7ff,
  surface: 0x1a1333,
  surfaceHex: '#1A1333',
  surfaceBorder: 'rgba(196, 181, 253, 0.28)',
  surfaceAlt: 0x271d4b,
  accent: '#67E8F9',
  accentHex: 0x67e8f9,
  accentSecondary: 0xf472b6,
  ambientLight: 0xa78bfa,
  ambientIntensity: 0.68,
  keyLight: 0xe0f2fe,
  keyIntensity: 1.9,
  rimLightA: 0x38e8ff,
  rimIntensityA: 1.5,
  rimLightB: 0xf472b6,
  rimIntensityB: 1.35,
  particleColor: 0xd8b4fe,
  wireColor: 0x8b5cf6,
  metalness: 0.8,
  roughness: 0.14,
  iridescence: 1.0,
};

export const CHAPTERS: ChapterDef[] = [
  {
    index: 0,
    id: 'top',
    label: 'Introduction',
    shortLabel: '00 Intro',
    station: [0, 0, 0],
    cameraPos: [0, 0.22, 10.6],
    lookAt: [0, 0.05, 0],
    palette: ALABASTER_PALETTE,
  },
  {
    index: 1,
    id: 'manifesto',
    label: 'Manifesto',
    shortLabel: '01 Ethos',
    station: [0, -2.2, -26],
    cameraPos: [0, -1.5, -13.2],
    lookAt: [0, -2.2, -26],
    palette: WARM_BONE_PALETTE,
  },
  {
    index: 2,
    id: 'photos',
    label: 'Photography Archive',
    shortLabel: '02 Photos',
    station: [13, -4.0, -54],
    cameraPos: [13, -3.1, -40.2],
    lookAt: [13, -4.0, -54],
    palette: OBSIDIAN_PALETTE,
  },
  {
    index: 3,
    id: 'work',
    label: 'Software Builds',
    shortLabel: '03 Builds',
    station: [-13, -1.6, -84],
    cameraPos: [-13, 0.1, -67.5],
    lookAt: [-13, -1.6, -84],
    palette: OBSIDIAN_PALETTE,
  },
  {
    index: 4,
    id: 'craft',
    label: 'Capabilities',
    shortLabel: '04 Craft',
    station: [8, -0.8, -114],
    cameraPos: [8, 0.35, -99.5],
    lookAt: [8, -0.8, -114],
    palette: TWILIGHT_SLATE_PALETTE,
  },
  {
    index: 5,
    id: 'about',
    label: 'About & Process',
    shortLabel: '05 About',
    station: [-8, -2.8, -142],
    cameraPos: [-8, -1.5, -126.4],
    lookAt: [-8, -2.8, -142],
    palette: OBSIDIAN_PALETTE,
  },
  {
    index: 6,
    id: 'faq',
    label: 'Questions',
    shortLabel: '06 FAQ',
    station: [0, -3.0, -170],
    cameraPos: [0, -2.25, -156.2],
    lookAt: [0, -3.0, -170],
    palette: COOL_STONE_PALETTE,
  },
  {
    index: 7,
    id: 'contact',
    label: 'Contact',
    shortLabel: '07 Contact',
    station: [0, -1.4, -198],
    cameraPos: [0, -0.35, -184.5],
    lookAt: [0, -1.4, -198],
    palette: ALABASTER_PALETTE,
  },
];

export const MAX_JOURNEY = CHAPTERS.length - 1;

const tmpColorA = new THREE.Color();
const tmpColorB = new THREE.Color();

function lerpColorHex(a: number, b: number, t: number): number {
  tmpColorA.setHex(a);
  tmpColorB.setHex(b);
  tmpColorA.lerp(tmpColorB, t);
  return tmpColorA.getHex();
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Computes interpolated atmosphere tokens for the current continuous journey float
 * and finish override mode (auto / alabaster / obsidian / iridescent).
 */
export function sampleAtmosphere(journey: number, finishMode: FinishMode): PaletteTokens {
  if (finishMode === 'alabaster') return ALABASTER_PALETTE;
  if (finishMode === 'obsidian') return OBSIDIAN_PALETTE;
  if (finishMode === 'iridescent') return IRIDESCENT_PALETTE;

  const clamped = Math.max(0, Math.min(MAX_JOURNEY, journey));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(MAX_JOURNEY, i0 + 1);
  const t = smoothstep(clamped - i0);

  const a = CHAPTERS[i0].palette;
  const b = CHAPTERS[i1].palette;
  const dom = t < 0.5 ? a : b;

  return {
    isDark: dom.isDark,
    bg: lerpColorHex(a.bg, b.bg, t),
    fog: lerpColorHex(a.fog, b.fog, t),
    fogNear: lerpNum(a.fogNear, b.fogNear, t),
    fogFar: lerpNum(a.fogFar, b.fogFar, t),
    ink: dom.ink,
    inkMuted: dom.inkMuted,
    inkHex: lerpColorHex(a.inkHex, b.inkHex, t),
    surface: lerpColorHex(a.surface, b.surface, t),
    surfaceHex: dom.surfaceHex,
    surfaceBorder: dom.surfaceBorder,
    surfaceAlt: lerpColorHex(a.surfaceAlt, b.surfaceAlt, t),
    accent: dom.accent,
    accentHex: lerpColorHex(a.accentHex, b.accentHex, t),
    accentSecondary: lerpColorHex(a.accentSecondary, b.accentSecondary, t),
    ambientLight: lerpColorHex(a.ambientLight, b.ambientLight, t),
    ambientIntensity: lerpNum(a.ambientIntensity, b.ambientIntensity, t),
    keyLight: lerpColorHex(a.keyLight, b.keyLight, t),
    keyIntensity: lerpNum(a.keyIntensity, b.keyIntensity, t),
    rimLightA: lerpColorHex(a.rimLightA, b.rimLightA, t),
    rimIntensityA: lerpNum(a.rimIntensityA, b.rimIntensityA, t),
    rimLightB: lerpColorHex(a.rimLightB, b.rimLightB, t),
    rimIntensityB: lerpNum(a.rimIntensityB, b.rimIntensityB, t),
    particleColor: lerpColorHex(a.particleColor, b.particleColor, t),
    wireColor: lerpColorHex(a.wireColor, b.wireColor, t),
    metalness: lerpNum(a.metalness, b.metalness, t),
    roughness: lerpNum(a.roughness, b.roughness, t),
    iridescence: lerpNum(a.iridescence, b.iridescence, t),
  };
}

/**
 * Returns 0..1 chapter visibility proximity peaking at 1.0 when journey === chapterIndex.
 */
export function getChapterProximity(journey: number, chapterIndex: number, radius = 1.45): number {
  const dist = Math.abs(journey - chapterIndex);
  if (dist >= radius) return 0;
  return smoothstep(1 - dist / radius);
}
