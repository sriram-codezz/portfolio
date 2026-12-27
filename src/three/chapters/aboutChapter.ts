import * as THREE from 'three';
import {
  COMMUNITY,
  EDUCATION_ITEMS,
  PROCESS_STEPS,
  RECOGNITION,
} from '../../data/portfolio';
import {
  createDustField,
  createRectBorderLoop,
  createRoundedSlabGeometry,
} from '../geometry';
import {
  configureCrispTexture,
  createTextPlane,
  disposeObjectTree,
  drawRoundedRect,
  updateTextPlane,
  wrapLines,
} from '../textures';
import { CHAPTERS } from '../theme';
import type {
  ChapterCallbacks,
  ChapterModule,
  ChapterUpdateParams,
  PaletteTokens,
} from '../types';

const FONT_SERIF = '"Cormorant Garamond", Georgia, serif';
const FONT_SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

interface CardTheme {
  bg: string;
  bgAccent: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  highlightHex: number;
}

function getThemeKey(palette: PaletteTokens, isIridescent: boolean): string {
  return `${palette.isDark ? 'd' : 'l'}:${isIridescent ? 'i' : 's'}`;
}

function getCardTheme(palette: PaletteTokens, isIridescent: boolean): CardTheme {
  if (isIridescent) {
    return {
      bg: '#17112f',
      bgAccent: '#22174a',
      border: 'rgba(103, 232, 249, 0.34)',
      ink: '#F8F7FF',
      muted: 'rgba(221, 214, 254, 0.78)',
      accent: '#67E8F9',
      highlightHex: 0x67e8f9,
    };
  }
  if (palette.isDark) {
    return {
      bg: '#14151c',
      bgAccent: '#1b1d28',
      border: 'rgba(230, 220, 203, 0.22)',
      ink: '#F4F3EF',
      muted: 'rgba(212, 212, 220, 0.74)',
      accent: '#E6DCCB',
      highlightHex: 0xe6dccb,
    };
  }
  return {
    bg: '#F8F7F2',
    bgAccent: '#F0EDE4',
    border: 'rgba(17, 17, 19, 0.16)',
    ink: '#111113',
    muted: 'rgba(58, 58, 65, 0.78)',
    accent: '#9B7A56',
    highlightHex: 0x9b7a56,
  };
}

function createHorizontalCardTexture(opts: {
  widthPx: number;
  heightPx: number;
  eyebrow: string;
  eyebrowRight?: string;
  title: string;
  body: string;
  footer?: string;
  theme: CardTheme;
  isAccent?: boolean;
  titleSize?: number;
  bodySize?: number;
  showArrow?: boolean;
}): THREE.Texture {
  const { widthPx: w, heightPx: h, theme } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const padX = Math.round(w * 0.048);
  const padY = Math.round(h * 0.13);

  ctx.clearRect(0, 0, w, h);
  drawRoundedRect(ctx, 2, 2, w - 4, h - 4, 28);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, opts.isAccent ? theme.bgAccent : theme.bg);
  grad.addColorStop(1, theme.bg);
  ctx.fillStyle = grad;
  ctx.fill();

  const sheen = ctx.createLinearGradient(0, 0, 0, h * 0.4);
  sheen.addColorStop(0, opts.isAccent ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.lineWidth = opts.isAccent ? 3 : 2;
  ctx.strokeStyle = opts.isAccent ? theme.accent : theme.border;
  ctx.stroke();

  // Left indicator stripe on accent card
  if (opts.isAccent) {
    drawRoundedRect(ctx, 18, padY, 6, h - padY * 2, 3);
    ctx.fillStyle = theme.accent;
    ctx.fill();
  }

  const contentX = opts.isAccent ? padX + 10 : padX;

  // Eyebrow row with collision guard
  const eyeSize = Math.max(20, Math.round(h * 0.088));
  ctx.font = `500 ${eyeSize}px ${FONT_MONO}`;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  const leftEye = opts.eyebrow.toUpperCase();
  ctx.fillText(leftEye, contentX, padY);
  const leftEyeEnd = contentX + ctx.measureText(leftEye).width;

  if (opts.eyebrowRight) {
    const maxRightW = Math.max(0, w - padX - (leftEyeEnd + 36));
    let rightEye = opts.eyebrowRight.toUpperCase();
    if (maxRightW > 40) {
      while (ctx.measureText(rightEye).width > maxRightW && rightEye.length > 4) {
        rightEye = rightEye.slice(0, -2) + '…';
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.muted;
      ctx.fillText(rightEye, w - padX, padY);
    }
  }

  // Title
  const titleSize = opts.titleSize ?? Math.round(h * 0.22);
  let y = padY + eyeSize + Math.round(h * 0.06);
  ctx.font = `500 ${titleSize}px ${FONT_SERIF}`;
  ctx.fillStyle = theme.ink;
  ctx.textAlign = 'left';
  const titleLines = wrapLines(ctx, opts.title, w - contentX - padX, 2);
  titleLines.forEach((line) => {
    ctx.fillText(line, contentX, y);
    y += titleSize * 1.06;
  });

  // Body
  const bodySize = opts.bodySize ?? Math.max(22, Math.round(h * 0.095));
  y += Math.round(h * 0.035);
  ctx.font = `400 ${bodySize}px ${FONT_SANS}`;
  ctx.fillStyle = theme.muted;
  const bodyLines = wrapLines(ctx, opts.body, w - contentX - padX, 3);
  bodyLines.forEach((line) => {
    ctx.fillText(line, contentX, y);
    y += bodySize * 1.32;
  });

  // Optional footer
  if (opts.footer) {
    const footSize = Math.max(18, Math.round(h * 0.075));
    ctx.font = `500 ${footSize}px ${FONT_MONO}`;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accent;
    ctx.fillText(opts.footer.toUpperCase(), contentX, h - padY * 0.72);
  }

  if (opts.showArrow) {
    ctx.font = `500 ${Math.round(h * 0.085)}px ${FONT_MONO}`;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.accent;
    ctx.fillText('LEADERBOARD ↗', w - padX, h - padY * 0.72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

interface ProcessPlaqueEntry {
  pivot: THREE.Group;
  body: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
  face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  border: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  collar: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
  stepIndex: number;
  basePos: THREE.Vector3;
  baseRotY: number;
  phase: number;
}

interface PulseNode {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  offset: number;
  speed: number;
}

export function createAboutChapter(callbacks: ChapterCallbacks): ChapterModule {
  const def = CHAPTERS[5];
  const group = new THREE.Group();
  group.name = 'chapter-about';
  group.position.set(def.station[0], def.station[1], def.station[2]);

  const stageGroup = new THREE.Group();
  group.add(stageGroup);

  const initialPalette = def.palette;
  let lastThemeKey = getThemeKey(initialPalette, false);
  let lastPaletteRef = initialPalette;
  let lastIsIridescent = false;
  const initialTheme = getCardTheme(initialPalette, false);

  // Floating chapter header above the two-column architectural layout
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, 4.18, -0.35);
  stageGroup.add(headerGroup);

  const eyebrowMesh = createTextPlane({
    text: '05 / ABOUT & PROCESS',
    width: 5.4,
    canvasWidth: 1024,
    canvasHeight: 112,
    fontSize: 38,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialTheme.accent,
    align: 'center',
    letterSpacing: 8,
  });
  eyebrowMesh.position.set(0, 0.88, 0);
  headerGroup.add(eyebrowMesh);

  const titleMesh = createTextPlane({
    text: 'Engineering Calm',
    width: 9.2,
    canvasWidth: 1600,
    canvasHeight: 280,
    fontSize: 164,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: initialTheme.ink,
    align: 'center',
  });
  titleMesh.position.set(0, 0.12, 0.06);
  headerGroup.add(titleMesh);

  // Ambient dust field & architectural base rings
  const dust = createDustField(140, [20, 12, 12], initialPalette.particleColor, 0.06, 0.34, 505);
  stageGroup.add(dust);

  const baseArcMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.18,
  });
  const baseArc = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.015, 8, 128), baseArcMat);
  baseArc.rotation.x = Math.PI / 2;
  baseArc.position.set(0, -4.05, 0);
  stageGroup.add(baseArc);

  // Left column: Exploded Process Timeline Tower
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-3.45, -0.35, 0.25);
  stageGroup.add(towerGroup);

  const spineHeight = 6.2;
  const spineMat = new THREE.MeshStandardMaterial({
    color: initialPalette.accentHex,
    emissive: initialPalette.accentHex,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.72,
  });
  const spineMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, spineHeight, 16),
    spineMat
  );
  spineMesh.position.set(-2.95, 0, -0.05);
  towerGroup.add(spineMesh);

  // Spine end caps
  const capGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 24);
  const topCap = new THREE.Mesh(capGeo, spineMat);
  topCap.position.set(-2.95, spineHeight / 2, -0.05);
  towerGroup.add(topCap);
  const botCap = new THREE.Mesh(capGeo, spineMat);
  botCap.position.set(-2.95, -spineHeight / 2, -0.05);
  towerGroup.add(botCap);

  // Drifting pulse nodes traveling along the vertical luminous spine
  const pulseNodes: PulseNode[] = [];
  const pulseGeo = new THREE.SphereGeometry(0.085, 16, 16);
  for (let i = 0; i < 4; i++) {
    const pMat = new THREE.MeshBasicMaterial({
      color: initialPalette.accentHex,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(pulseGeo, pMat);
    mesh.position.set(-2.95, 0, -0.05);
    towerGroup.add(mesh);
    pulseNodes.push({
      mesh,
      offset: i * 0.25,
      speed: 0.11 + (i % 2) * 0.03,
    });
  }

  const processW = 5.45;
  const processH = 1.38;
  const processDepth = 0.16;
  const processBevel = 0.024;
  const processSlabGeo = createRoundedSlabGeometry(
    processW,
    processH,
    processDepth,
    0.14,
    processBevel
  );
  const processFaceGeo = new THREE.PlaneGeometry(processW * 0.99, processH * 0.99);
  const collarGeo = new THREE.TorusGeometry(0.14, 0.022, 10, 28);
  const connectorGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8);

  const processEntries: ProcessPlaqueEntry[] = [];
  const stepSpacing = 1.62;

  function buildProcessMap(idx: number, theme: CardTheme) {
    const step = PROCESS_STEPS[idx];
    return createHorizontalCardTexture({
      widthPx: 1120,
      heightPx: 320,
      eyebrow: `PROCESS ${step.number}`,
      eyebrowRight: `0${idx + 1} / 0${PROCESS_STEPS.length}`,
      title: step.title,
      body: step.description,
      footer: step.detail,
      theme,
      titleSize: 60,
      bodySize: 27,
    });
  }

  PROCESS_STEPS.forEach((_, idx) => {
    const y = (1.5 - idx) * stepSpacing;
    const xStagger = (idx % 2 === 0 ? 0.0 : 0.22);
    const zStagger = (idx % 2 === 0 ? 0.16 : -0.14);

    // Collar node mounted directly on the spine
    const collarMat = new THREE.MeshStandardMaterial({
      color: initialPalette.accentHex,
      emissive: initialPalette.accentHex,
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.2,
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(-2.95, y, -0.05);
    towerGroup.add(collar);

    // Horizontal strut from spine to exploded slab
    const strut = new THREE.Mesh(connectorGeo, spineMat);
    strut.rotation.z = Math.PI / 2;
    strut.position.set(-2.72 + xStagger * 0.5, y, zStagger * 0.4);
    towerGroup.add(strut);

    const pivot = new THREE.Group();
    pivot.position.set(0.22 + xStagger, y, zStagger);
    pivot.rotation.y = 0.14;
    towerGroup.add(pivot);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: initialPalette.surface,
      metalness: initialPalette.metalness,
      roughness: initialPalette.roughness,
      iridescence: initialPalette.iridescence,
      clearcoat: 0.3,
    });
    const body = new THREE.Mesh(processSlabGeo, bodyMat);
    pivot.add(body);

    const faceMat = new THREE.MeshBasicMaterial({
      map: buildProcessMap(idx, initialTheme),
      transparent: true,
    });
    const face = new THREE.Mesh(processFaceGeo, faceMat);
    face.position.set(0, 0, processDepth / 2 + processBevel + 0.005);
    pivot.add(face);

    const border = createRectBorderLoop(
      processW + 0.04,
      processH + 0.04,
      initialPalette.accentHex,
      0.16,
      processDepth / 2 + processBevel + 0.014
    );
    pivot.add(border);

    processEntries.push({
      pivot,
      body,
      face,
      border,
      collar,
      stepIndex: idx,
      basePos: new THREE.Vector3(0.22 + xStagger, y, zStagger),
      baseRotY: 0.14,
      phase: idx * 0.9,
    });
  });

  // Right column: Recognition Monument + Education Plaques + Community Plaque
  const rightGroup = new THREE.Group();
  rightGroup.position.set(3.55, -0.35, 0.2);
  rightGroup.rotation.y = -0.14;
  stageGroup.add(rightGroup);

  // Subtle vertical axis line linking the right column stack
  const rightLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 2.7, -0.25),
    new THREE.Vector3(0, -3.45, -0.25),
  ]);
  const rightLineMat = new THREE.LineBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.28,
  });
  rightGroup.add(new THREE.Line(rightLineGeo, rightLineMat));

  // Recognition Monument (#1 on Code Galatta leaderboard — clickable!)
  const recW = 5.95;
  const recH = 2.48;
  const recDepth = 0.24;
  const recBevel = 0.032;
  const recPivot = new THREE.Group();
  recPivot.position.set(0, 1.48, 0.28);
  rightGroup.add(recPivot);

  const recSlabGeo = createRoundedSlabGeometry(recW, recH, recDepth, 0.18, recBevel);
  const recBodyMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.surfaceAlt,
    metalness: Math.min(0.92, initialPalette.metalness + 0.15),
    roughness: Math.max(0.14, initialPalette.roughness - 0.08),
    iridescence: Math.min(1, initialPalette.iridescence + 0.18),
    clearcoat: 0.55,
  });
  const recBody = new THREE.Mesh(recSlabGeo, recBodyMat);
  recBody.userData.isRecognition = true;
  recPivot.add(recBody);

  function buildRecognitionMap(theme: CardTheme) {
    return createHorizontalCardTexture({
      widthPx: 1200,
      heightPx: 500,
      eyebrow: RECOGNITION.badge,
      eyebrowRight: RECOGNITION.subtitle,
      title: RECOGNITION.title,
      body: RECOGNITION.description,
      footer: `Code Galatta · ${RECOGNITION.date}`,
      theme,
      isAccent: true,
      titleSize: 70,
      bodySize: 31,
      showArrow: true,
    });
  }

  const recFaceMat = new THREE.MeshBasicMaterial({
    map: buildRecognitionMap(initialTheme),
    transparent: true,
  });
  const recFace = new THREE.Mesh(new THREE.PlaneGeometry(recW * 0.99, recH * 0.99), recFaceMat);
  recFace.position.set(0, 0, recDepth / 2 + recBevel + 0.006);
  recFace.userData.isRecognition = true;
  recPivot.add(recFace);

  const recBorder = createRectBorderLoop(
    recW + 0.06,
    recH + 0.06,
    initialPalette.accentHex,
    0.34,
    recDepth / 2 + recBevel + 0.016
  );
  recPivot.add(recBorder);

  // Subtle warm brass/silver halo ring orbiting behind the Recognition Monument
  const haloMatOuter = new THREE.MeshStandardMaterial({
    color: initialPalette.accentHex,
    emissive: initialPalette.accentHex,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.18,
    transparent: true,
    opacity: 0.46,
  });
  const recHaloOuter = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.022, 12, 96), haloMatOuter);
  recHaloOuter.position.set(0, 0.06, -0.34);
  recPivot.add(recHaloOuter);

  const recHaloInner = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.013, 10, 96), haloMatOuter);
  recHaloInner.position.set(0, 0.06, -0.28);
  recPivot.add(recHaloInner);

  // Education Plaques (2 items)
  const eduW = 5.95;
  const eduH = 1.24;
  const eduDepth = 0.15;
  const eduBevel = 0.022;
  const eduSlabGeo = createRoundedSlabGeometry(eduW, eduH, eduDepth, 0.14, eduBevel);
  const eduFaceGeo = new THREE.PlaneGeometry(eduW * 0.99, eduH * 0.99);

  function buildEducationMap(idx: number, theme: CardTheme) {
    const item = EDUCATION_ITEMS[idx];
    return createHorizontalCardTexture({
      widthPx: 1200,
      heightPx: 256,
      eyebrow: `EDUCATION · ${item.period}`,
      title: item.institution,
      body: `${item.degree} — ${item.detail}`,
      theme,
      titleSize: 52,
      bodySize: 23,
    });
  }

  const eduEntries: Array<{
    pivot: THREE.Group;
    body: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
    face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    border: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
    baseY: number;
  }> = [];

  EDUCATION_ITEMS.forEach((_, idx) => {
    const baseY = -0.68 - idx * 1.44;
    const pivot = new THREE.Group();
    pivot.position.set(0, baseY, 0.05 - idx * 0.05);
    rightGroup.add(pivot);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: initialPalette.surface,
      metalness: initialPalette.metalness,
      roughness: initialPalette.roughness,
      iridescence: initialPalette.iridescence,
      clearcoat: 0.25,
    });
    const body = new THREE.Mesh(eduSlabGeo, bodyMat);
    pivot.add(body);

    const faceMat = new THREE.MeshBasicMaterial({
      map: buildEducationMap(idx, initialTheme),
      transparent: true,
    });
    const face = new THREE.Mesh(eduFaceGeo, faceMat);
    face.position.set(0, 0, eduDepth / 2 + eduBevel + 0.005);
    pivot.add(face);

    const border = createRectBorderLoop(
      eduW + 0.03,
      eduH + 0.03,
      initialPalette.wireColor,
      0.2,
      eduDepth / 2 + eduBevel + 0.012
    );
    pivot.add(border);

    eduEntries.push({ pivot, body, face, border, baseY });
  });

  // Community Plaque
  const comW = 5.95;
  const comH = 1.06;
  const comDepth = 0.14;
  const comBevel = 0.02;
  const comPivot = new THREE.Group();
  comPivot.position.set(0, -3.44, -0.04);
  rightGroup.add(comPivot);

  const comBodyMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.surface,
    metalness: initialPalette.metalness,
    roughness: initialPalette.roughness,
    iridescence: initialPalette.iridescence,
    clearcoat: 0.25,
  });
  const comBody = new THREE.Mesh(
    createRoundedSlabGeometry(comW, comH, comDepth, 0.14, comBevel),
    comBodyMat
  );
  comPivot.add(comBody);

  function buildCommunityMap(theme: CardTheme) {
    return createHorizontalCardTexture({
      widthPx: 1200,
      heightPx: 238,
      eyebrow: `COMMUNITY · ${COMMUNITY.role}`,
      eyebrowRight: COMMUNITY.year,
      title: COMMUNITY.org,
      body: COMMUNITY.description,
      theme,
      titleSize: 52,
      bodySize: 25,
    });
  }

  const comFaceMat = new THREE.MeshBasicMaterial({
    map: buildCommunityMap(initialTheme),
    transparent: true,
  });
  const comFace = new THREE.Mesh(new THREE.PlaneGeometry(comW * 0.99, comH * 0.99), comFaceMat);
  comFace.position.set(0, 0, comDepth / 2 + comBevel + 0.005);
  comPivot.add(comFace);

  const comBorder = createRectBorderLoop(
    comW + 0.03,
    comH + 0.03,
    initialPalette.wireColor,
    0.2,
    comDepth / 2 + comBevel + 0.012
  );
  comPivot.add(comBorder);

  const interactables: THREE.Object3D[] = [recBody, recFace];
  let isRecognitionHovered = false;
  let recHoverAmount = 0;

  function isRecognitionHit(obj: THREE.Object3D | null): boolean {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.userData.isRecognition) return true;
      curr = curr.parent;
    }
    return false;
  }

  function refreshTextures(palette: PaletteTokens, isIridescent: boolean) {
    const theme = getCardTheme(palette, isIridescent);
    updateTextPlane(eyebrowMesh, { color: theme.accent });
    updateTextPlane(titleMesh, { color: theme.ink });

    processEntries.forEach((entry) => {
      const oldMap = entry.face.material.map;
      entry.face.material.map = buildProcessMap(entry.stepIndex, theme);
      entry.face.material.needsUpdate = true;
      oldMap?.dispose();
    });

    const oldRec = recFace.material.map;
    recFace.material.map = buildRecognitionMap(theme);
    recFace.material.needsUpdate = true;
    oldRec?.dispose();

    eduEntries.forEach((entry, idx) => {
      const oldMap = entry.face.material.map;
      entry.face.material.map = buildEducationMap(idx, theme);
      entry.face.material.needsUpdate = true;
      oldMap?.dispose();
    });

    const oldCom = comFace.material.map;
    comFace.material.map = buildCommunityMap(theme);
    comFace.material.needsUpdate = true;
    oldCom?.dispose();
  }

  return {
    id: 'about',
    index: 5,
    group,
    interactables,

    update(params: ChapterUpdateParams) {
      const { dt, time, pointer, palette, finishMode, proximity, isMobile } = params;
      const isIridescent = finishMode === 'iridescent';
      const themeKey = getThemeKey(palette, isIridescent);
      lastPaletteRef = palette;
      lastIsIridescent = isIridescent;

      if (themeKey !== lastThemeKey) {
        lastThemeKey = themeKey;
        refreshTextures(palette, isIridescent);
      }

      const damp = 1 - Math.exp(-7.5 * Math.min(dt, 0.05));
      const targetScale = isMobile ? 0.52 : 1.0;
      const nextScale = stageGroup.scale.x + (targetScale - stageGroup.scale.x) * damp;
      stageGroup.scale.setScalar(nextScale);

      // Header parallax
      headerGroup.position.x = pointer.x * -0.22;
      headerGroup.position.y = 4.18 + Math.sin(time * 0.48) * 0.04;

      // Sync spine & dust colors
      spineMat.color.setHex(palette.accentHex);
      spineMat.emissive.setHex(palette.accentHex);
      baseArcMat.color.setHex(palette.wireColor);
      baseArcMat.opacity = (palette.isDark ? 0.2 : 0.14) * proximity;
      rightLineMat.color.setHex(palette.wireColor);
      dust.material.color.setHex(palette.particleColor);
      dust.material.opacity = (palette.isDark ? 0.34 : 0.2) * proximity;
      dust.rotation.y = time * 0.025;

      // Drifting pulse nodes traveling along vertical timeline spine
      pulseNodes.forEach((node) => {
        const t = (time * node.speed + node.offset) % 1;
        node.mesh.position.y = spineHeight / 2 - t * spineHeight;
        node.mesh.material.color.setHex(
          isIridescent ? palette.accentSecondary : palette.accentHex
        );
        const fade = Math.sin(t * Math.PI);
        node.mesh.material.opacity = 0.25 + fade * 0.72;
        node.mesh.scale.setScalar(0.75 + fade * 0.55);
      });

      // Animate exploded process slabs
      processEntries.forEach((entry) => {
        entry.pivot.position.y = entry.basePos.y + Math.sin(time * 0.7 + entry.phase) * 0.045;
        entry.pivot.rotation.y = entry.baseRotY + pointer.x * 0.04;
        entry.body.material.color.setHex(palette.surface);
        entry.body.material.metalness = palette.metalness;
        entry.body.material.roughness = palette.roughness;
        entry.body.material.iridescence = palette.iridescence;
        entry.border.material.color.setHex(palette.accentHex);
        entry.collar.material.color.setHex(palette.accentHex);
        entry.collar.material.emissive.setHex(palette.accentHex);
      });

      // Recognition monument hover & brass/silver halo ring spin
      recHoverAmount += ((isRecognitionHovered ? 1 : 0) - recHoverAmount) * damp;
      recPivot.position.y = 1.48 + Math.sin(time * 0.65) * 0.055 + recHoverAmount * 0.14;
      recPivot.position.z = 0.28 + recHoverAmount * 0.52;
      recPivot.scale.setScalar(1 + recHoverAmount * 0.04);
      recPivot.rotation.x = -pointer.y * 0.04;
      recPivot.rotation.y = pointer.x * 0.05;

      recBody.material.color.setHex(palette.surfaceAlt);
      recBody.material.metalness = Math.min(0.92, palette.metalness + 0.14);
      recBody.material.roughness = Math.max(0.14, palette.roughness - 0.08);
      recBody.material.iridescence = Math.min(1, palette.iridescence + 0.18 + recHoverAmount * 0.2);

      recBorder.material.color.setHex(
        isIridescent && isRecognitionHovered ? palette.accentSecondary : palette.accentHex
      );
      recBorder.material.opacity = 0.32 + recHoverAmount * 0.58;

      haloMatOuter.color.setHex(isIridescent ? palette.accentSecondary : palette.accentHex);
      haloMatOuter.emissive.setHex(isIridescent ? palette.accentSecondary : palette.accentHex);
      haloMatOuter.emissiveIntensity = 0.36 + recHoverAmount * 0.55;
      haloMatOuter.opacity = 0.38 + recHoverAmount * 0.35;

      recHaloOuter.rotation.z = time * 0.18;
      recHaloOuter.rotation.x = Math.sin(time * 0.32) * 0.18;
      recHaloInner.rotation.z = -time * 0.26;
      recHaloInner.rotation.y = Math.cos(time * 0.28) * 0.22;

      // Sync education & community slabs
      eduEntries.forEach((entry, idx) => {
        entry.pivot.position.y = entry.baseY + Math.sin(time * 0.6 + idx * 1.1 + 1.5) * 0.03;
        entry.body.material.color.setHex(palette.surface);
        entry.body.material.metalness = palette.metalness;
        entry.body.material.roughness = palette.roughness;
        entry.body.material.iridescence = palette.iridescence;
        entry.border.material.color.setHex(palette.wireColor);
      });

      comPivot.position.y = -3.44 + Math.sin(time * 0.55 + 3.2) * 0.03;
      comBody.material.color.setHex(palette.surface);
      comBody.material.metalness = palette.metalness;
      comBody.material.roughness = palette.roughness;
      comBody.material.iridescence = palette.iridescence;
      comBorder.material.color.setHex(palette.wireColor);
    },

    onPointerMove(hitObject) {
      const hovered = isRecognitionHit(hitObject);
      if (hovered !== isRecognitionHovered) {
        isRecognitionHovered = hovered;
        callbacks.setHoverHint(hovered ? 'Open Code Galatta Leaderboard ↗' : null);
      }
    },

    onClick(hitObject) {
      if (isRecognitionHit(hitObject)) {
        callbacks.openExternalUrl(RECOGNITION.href);
        return true;
      }
      return false;
    },

    onRefreshFonts() {
      refreshTextures(lastPaletteRef, lastIsIridescent);
    },

    dispose() {
      disposeObjectTree(group);
    },
  };
}
