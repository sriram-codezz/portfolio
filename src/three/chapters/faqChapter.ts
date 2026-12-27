import * as THREE from 'three';
import { FAQ_ITEMS } from '../../data/portfolio';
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

interface FaqTheme {
  slatBg: string;
  answerBg: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
}

function getThemeKey(palette: PaletteTokens, isIridescent: boolean): string {
  return `${palette.isDark ? 'd' : 'l'}:${isIridescent ? 'i' : 's'}`;
}

function getFaqTheme(palette: PaletteTokens, isIridescent: boolean): FaqTheme {
  if (isIridescent) {
    return {
      slatBg: '#1a1336',
      answerBg: '#130e29',
      border: 'rgba(103, 232, 249, 0.34)',
      ink: '#F8F7FF',
      muted: 'rgba(221, 214, 254, 0.84)',
      accent: '#67E8F9',
    };
  }
  if (palette.isDark) {
    return {
      slatBg: '#23252f',
      answerBg: '#181a22',
      border: 'rgba(230, 220, 203, 0.22)',
      ink: '#F4F3EF',
      muted: 'rgba(224, 224, 230, 0.82)',
      accent: '#E6DCCB',
    };
  }
  return {
    slatBg: '#F9F8F4',
    answerBg: '#F0EDE5',
    border: 'rgba(17, 17, 19, 0.16)',
    ink: '#111113',
    muted: 'rgba(50, 50, 56, 0.86)',
    accent: '#9B7A56',
  };
}

function createQuestionTexture(index: number, question: string, theme: FaqTheme): THREE.Texture {
  const w = 1536;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, w, h);
  drawRoundedRect(ctx, 2, 2, w - 4, h - 4, 20);
  ctx.fillStyle = theme.slatBg;
  ctx.fill();

  const sheen = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // Index label on left
  ctx.font = `500 28px ${FONT_MONO}`;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`0${index + 1}`, 46, h / 2);

  // Subtle vertical separator rule
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(116, 40);
  ctx.lineTo(116, h - 40);
  ctx.stroke();

  // Question copy (reserve right side for 3D animated +/- indicator)
  ctx.font = `500 42px ${FONT_SERIF}`;
  ctx.fillStyle = theme.ink;
  const lines = wrapLines(ctx, question, w - 260, 2);
  const lineH = 48;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, 148, startY + i * lineH);
  });

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

function createAnswerTexture(answer: string, theme: FaqTheme): THREE.Texture {
  const w = 1488;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, w, h);
  drawRoundedRect(ctx, 2, 2, w - 4, h - 4, 18);
  ctx.fillStyle = theme.answerBg;
  ctx.fill();

  ctx.lineWidth = 1.8;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // Thin left accent edge
  drawRoundedRect(ctx, 24, 34, 4, h - 68, 2);
  ctx.fillStyle = theme.accent;
  ctx.fill();

  ctx.font = `400 28px ${FONT_SANS}`;
  ctx.fillStyle = theme.muted;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const lines = wrapLines(ctx, answer, w - 128, 5);
  const lineH = 41;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, 58, startY + i * lineH);
  });

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

interface FaqItemEntry {
  index: number;
  id: string;
  slotGroup: THREE.Group;
  slatPivot: THREE.Group;
  slatBody: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
  slatFace: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  slatBorder: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  plusH: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  plusV: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  answerPivot: THREE.Group;
  answerBody: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshStandardMaterial>;
  answerFace: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  openProgress: number;
  hoverAmount: number;
}

const SLAT_W = 9.75;
const SLAT_H = 0.96;
const SLAT_DEPTH = 0.2;
const SLAT_BEVEL = 0.025;
const ANSWER_W = 9.42;
const ANSWER_H = 1.56;
const ANSWER_DEPTH = 0.09;
const ANSWER_BEVEL = 0.015;
const CLOSED_GAP = 0.17;
const OPEN_EXTRA = ANSWER_H + 0.14;

function findFaqIndex(obj: THREE.Object3D | null): number {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (typeof curr.userData.faqIndex === 'number') {
      return curr.userData.faqIndex;
    }
    curr = curr.parent;
  }
  return -1;
}

export function createFaqChapter(callbacks: ChapterCallbacks): ChapterModule {
  const def = CHAPTERS[6];
  const group = new THREE.Group();
  group.name = 'chapter-faq';
  group.position.set(def.station[0], def.station[1], def.station[2]);

  const stageGroup = new THREE.Group();
  group.add(stageGroup);

  const initialPalette = def.palette;
  let lastThemeKey = getThemeKey(initialPalette, false);
  let lastPaletteRef = initialPalette;
  let lastIsIridescent = false;
  const initialTheme = getFaqTheme(initialPalette, false);

  // Floating chapter header above the louver wall
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, 4.22, -0.3);
  stageGroup.add(headerGroup);

  const eyebrowMesh = createTextPlane({
    text: '06 / QUESTIONS',
    width: 4.4,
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
    text: 'Details & Answers',
    width: 9.0,
    canvasWidth: 1600,
    canvasHeight: 280,
    fontSize: 164,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: initialTheme.ink,
    align: 'center',
  });
  titleMesh.position.set(0, 0.14, 0.06);
  headerGroup.add(titleMesh);

  const subtitleMesh = createTextPlane({
    text: 'Click any question slat to open or fold',
    width: 6.4,
    canvasWidth: 1024,
    canvasHeight: 96,
    fontSize: 32,
    fontFamily: 'mono',
    fontWeight: 400,
    color: initialTheme.muted,
    align: 'center',
    letterSpacing: 2,
  });
  subtitleMesh.position.set(0, -0.64, 0);
  headerGroup.add(subtitleMesh);

  // Subtle architectural louver guide rails left & right
  const railMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wireColor,
    metalness: 0.72,
    roughness: 0.35,
    transparent: true,
    opacity: 0.42,
  });
  const railGeo = new THREE.CylinderGeometry(0.025, 0.025, 7.2, 12);
  const leftRail = new THREE.Mesh(railGeo, railMat);
  leftRail.position.set(-(SLAT_W / 2 + 0.38), -0.85, -0.18);
  stageGroup.add(leftRail);
  const rightRail = new THREE.Mesh(railGeo, railMat);
  rightRail.position.set(SLAT_W / 2 + 0.38, -0.85, -0.18);
  stageGroup.add(rightRail);

  const dust = createDustField(120, [18, 10, 12], initialPalette.particleColor, 0.055, 0.3, 606);
  stageGroup.add(dust);

  // Accordion louver wall container
  const wallGroup = new THREE.Group();
  wallGroup.position.set(0, -0.78, 0);
  stageGroup.add(wallGroup);

  const slatGeo = createRoundedSlabGeometry(SLAT_W, SLAT_H, SLAT_DEPTH, 0.13, SLAT_BEVEL);
  const slatFaceGeo = new THREE.PlaneGeometry(SLAT_W * 0.99, SLAT_H * 0.99);
  const answerGeo = createRoundedSlabGeometry(
    ANSWER_W,
    ANSWER_H,
    ANSWER_DEPTH,
    0.11,
    ANSWER_BEVEL
  );
  const answerFaceGeo = new THREE.PlaneGeometry(ANSWER_W * 0.99, ANSWER_H * 0.99);
  const plusBarGeo = new THREE.BoxGeometry(0.32, 0.036, 0.028);

  const items: FaqItemEntry[] = [];
  const interactables: THREE.Object3D[] = [];

  // Start with faq-1 open so the answer beauty is immediately visible
  let openIndex = 0;
  let hoveredIndex = -1;

  FAQ_ITEMS.forEach((faq, idx) => {
    const slotGroup = new THREE.Group();
    wallGroup.add(slotGroup);

    const slatPivot = new THREE.Group();
    slotGroup.add(slatPivot);

    const slatBodyMat = new THREE.MeshPhysicalMaterial({
      color: initialPalette.surface,
      metalness: initialPalette.metalness,
      roughness: initialPalette.roughness,
      iridescence: initialPalette.iridescence,
      clearcoat: 0.3,
    });
    const slatBody = new THREE.Mesh(slatGeo, slatBodyMat);
    slatBody.userData.faqIndex = idx;
    slatPivot.add(slatBody);

    const slatFaceMat = new THREE.MeshBasicMaterial({
      map: createQuestionTexture(idx, faq.question, initialTheme),
      transparent: true,
    });
    const slatFace = new THREE.Mesh(slatFaceGeo, slatFaceMat);
    slatFace.position.set(0, 0, SLAT_DEPTH / 2 + SLAT_BEVEL + 0.006);
    slatFace.userData.faqIndex = idx;
    slatPivot.add(slatFace);

    const slatBorder = createRectBorderLoop(
      SLAT_W + 0.04,
      SLAT_H + 0.04,
      initialPalette.accentHex,
      idx === openIndex ? 0.55 : 0.14,
      SLAT_DEPTH / 2 + SLAT_BEVEL + 0.014
    );
    slatPivot.add(slatBorder);

    // Real 3D metallic +/- toggle indicator on the right edge of the slat
    const plusMatH = new THREE.MeshBasicMaterial({
      color: initialPalette.accentHex,
      transparent: true,
      opacity: 0.92,
    });
    const plusH = new THREE.Mesh(plusBarGeo, plusMatH);
    plusH.position.set(SLAT_W / 2 - 0.52, 0, SLAT_DEPTH / 2 + SLAT_BEVEL + 0.032);
    slatPivot.add(plusH);

    const plusMatV = new THREE.MeshBasicMaterial({
      color: initialPalette.accentHex,
      transparent: true,
      opacity: 0.92,
    });
    const plusV = new THREE.Mesh(plusBarGeo, plusMatV);
    plusV.rotation.z = Math.PI / 2;
    plusV.position.set(SLAT_W / 2 - 0.52, 0, SLAT_DEPTH / 2 + SLAT_BEVEL + 0.032);
    slatPivot.add(plusV);

    // Answer plaque hinging cleanly out below the question slat
    const answerPivot = new THREE.Group();
    answerPivot.position.set(0, -(SLAT_H / 2 + 0.06), -0.06);
    slotGroup.add(answerPivot);

    const answerBodyMat = new THREE.MeshStandardMaterial({
      color: initialPalette.surfaceAlt,
      metalness: initialPalette.metalness * 0.65,
      roughness: initialPalette.roughness,
      transparent: true,
      opacity: idx === openIndex ? 1 : 0,
    });
    const answerBody = new THREE.Mesh(answerGeo, answerBodyMat);
    answerBody.position.set(0, -ANSWER_H / 2, 0);
    answerPivot.add(answerBody);

    const answerFaceMat = new THREE.MeshBasicMaterial({
      map: createAnswerTexture(faq.answer, initialTheme),
      transparent: true,
      opacity: idx === openIndex ? 1 : 0,
    });
    const answerFace = new THREE.Mesh(answerFaceGeo, answerFaceMat);
    answerFace.position.set(0, -ANSWER_H / 2, ANSWER_DEPTH / 2 + ANSWER_BEVEL + 0.006);
    answerPivot.add(answerFace);

    interactables.push(slatBody, slatFace);

    items.push({
      index: idx,
      id: faq.id,
      slotGroup,
      slatPivot,
      slatBody,
      slatFace,
      slatBorder,
      plusH,
      plusV,
      answerPivot,
      answerBody,
      answerFace,
      openProgress: idx === openIndex ? 1 : 0,
      hoverAmount: 0,
    });
  });

  // Pre-position slats immediately so frame 0 is cleanly laid out and centered
  let initTotalH = 0;
  items.forEach((entry, idx) => {
    initTotalH += SLAT_H + entry.openProgress * OPEN_EXTRA;
    if (idx < items.length - 1) initTotalH += CLOSED_GAP;
  });
  let initCursorY = initTotalH / 2;
  items.forEach((entry) => {
    entry.slotGroup.position.x = 0;
    entry.slotGroup.position.y = initCursorY - SLAT_H / 2;
    entry.slotGroup.position.z = entry.openProgress * 0.34;
    initCursorY -= SLAT_H + entry.openProgress * OPEN_EXTRA + CLOSED_GAP;
  });

  function refreshTextures(palette: PaletteTokens, isIridescent: boolean) {
    const theme = getFaqTheme(palette, isIridescent);
    updateTextPlane(eyebrowMesh, { color: theme.accent });
    updateTextPlane(titleMesh, { color: theme.ink });
    updateTextPlane(subtitleMesh, { color: theme.muted });

    items.forEach((entry, idx) => {
      const faq = FAQ_ITEMS[idx];
      const oldQ = entry.slatFace.material.map;
      entry.slatFace.material.map = createQuestionTexture(idx, faq.question, theme);
      entry.slatFace.material.needsUpdate = true;
      oldQ?.dispose();

      const oldA = entry.answerFace.material.map;
      entry.answerFace.material.map = createAnswerTexture(faq.answer, theme);
      entry.answerFace.material.needsUpdate = true;
      oldA?.dispose();
    });
  }

  return {
    id: 'faq',
    index: 6,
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

      const damp = 1 - Math.exp(-8.5 * Math.min(dt, 0.05));
      const targetScale = isMobile ? 0.54 : 1.0;
      const nextScale = stageGroup.scale.x + (targetScale - stageGroup.scale.x) * damp;
      stageGroup.scale.setScalar(nextScale);

      headerGroup.position.x = 0;
      headerGroup.position.y = 4.22 + Math.sin(time * 0.45) * 0.03;

      railMat.color.setHex(palette.wireColor);
      railMat.opacity = (palette.isDark ? 0.42 : 0.28) * proximity;
      dust.material.color.setHex(palette.particleColor);
      dust.material.opacity = (palette.isDark ? 0.3 : 0.18) * proximity;
      dust.rotation.y = time * 0.02;

      // Update spring open/hover states first to compute dynamic total stack height
      let totalHeight = 0;
      items.forEach((entry, idx) => {
        const isOpen = idx === openIndex;
        const isHover = idx === hoveredIndex;
        entry.openProgress += ((isOpen ? 1 : 0) - entry.openProgress) * damp;
        entry.hoverAmount += ((isHover ? 1 : 0) - entry.hoverAmount) * damp;

        totalHeight += SLAT_H + entry.openProgress * OPEN_EXTRA;
        if (idx < items.length - 1) totalHeight += CLOSED_GAP;
      });

      // Lay out all slots vertically centered inside the louver wall
      let cursorY = totalHeight / 2;
      items.forEach((entry) => {
        const op = entry.openProgress;
        const hv = entry.hoverAmount;
        const targetY = cursorY - SLAT_H / 2;

        entry.slotGroup.position.y += (targetY - entry.slotGroup.position.y) * damp;
        entry.slotGroup.position.z = op * 0.34 + hv * 0.18;

        // Active louver tilts slightly forward toward viewer
        entry.slatPivot.rotation.x = -0.055 * op - hv * 0.02;
        entry.slatPivot.rotation.y = pointer.x * 0.022;

        entry.slatBody.material.color.setHex(palette.surface);
        entry.slatBody.material.metalness = palette.metalness;
        entry.slatBody.material.roughness = Math.max(0.16, palette.roughness - hv * 0.06);
        entry.slatBody.material.iridescence = Math.min(1, palette.iridescence + op * 0.14);

        const activeAccent =
          isIridescent && (hv > 0.2 || op > 0.2)
            ? palette.accentSecondary
            : palette.accentHex;
        entry.slatBorder.material.color.setHex(activeAccent);
        entry.slatBorder.material.opacity = 0.12 + op * 0.45 + hv * 0.35;

        // Morph '+' into '−' cleanly
        entry.plusH.material.color.setHex(activeAccent);
        entry.plusV.material.color.setHex(activeAccent);
        entry.plusV.scale.x = Math.max(0.001, 1 - op);
        entry.plusV.material.opacity = Math.max(0, 1 - op * 1.15);

        // Reveal hinged answer plaque smoothly below active slat
        entry.answerPivot.rotation.x = -Math.PI * 0.46 * (1 - op);
        entry.answerPivot.position.z = -0.08 + op * 0.14;
        entry.answerPivot.visible = op > 0.015;
        entry.answerBody.material.color.setHex(palette.surfaceAlt);
        entry.answerBody.material.opacity = op;
        entry.answerFace.material.opacity = op;

        cursorY -= SLAT_H + op * OPEN_EXTRA + CLOSED_GAP;
      });
    },

    onPointerMove(hitObject) {
      const nextIdx = findFaqIndex(hitObject);
      if (nextIdx !== hoveredIndex) {
        hoveredIndex = nextIdx;
        callbacks.setHoverHint(nextIdx >= 0 ? 'Toggle Answer' : null);
      }
    },

    onClick(hitObject) {
      const idx = findFaqIndex(hitObject);
      if (idx >= 0) {
        openIndex = openIndex === idx ? -1 : idx;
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
