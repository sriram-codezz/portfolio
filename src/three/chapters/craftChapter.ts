import * as THREE from 'three';
import { CAPABILITIES } from '../../data/portfolio';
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

interface CraftSlabEntry {
  index: number;
  id: string;
  title: string;
  firstTag: string;
  pivot: THREE.Group;
  bodyMesh: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
  faceMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  border: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  topTrim: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
  accentDot: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  basePos: THREE.Vector3;
  baseRotY: number;
  baseRotZ: number;
  hoverAmount: number;
  selectedPulse: number;
  phase: number;
}

const SLAB_W = 2.68;
const SLAB_H = 3.74;
const SLAB_DEPTH = 0.22;
const SLAB_RADIUS = 0.2;
const SLAB_BEVEL = 0.03;
const FACE_Z = SLAB_DEPTH / 2 + SLAB_BEVEL + 0.006;

function getThemeKey(palette: PaletteTokens, isIridescent: boolean): string {
  return `${palette.isDark ? 'd' : 'l'}:${isIridescent ? 'i' : 's'}`;
}

function getPlaqueColors(palette: PaletteTokens, isIridescent: boolean) {
  if (isIridescent) {
    return {
      bgColor: '#17112e',
      tagBg: 'rgba(103, 232, 249, 0.12)',
      borderColor: 'rgba(103, 232, 249, 0.36)',
      inkColor: '#F8F7FF',
      mutedColor: 'rgba(228, 220, 255, 0.84)',
      accent: '#67E8F9',
    };
  }
  if (palette.isDark) {
    return {
      bgColor: '#181a23',
      tagBg: 'rgba(230, 220, 203, 0.09)',
      borderColor: 'rgba(230, 220, 203, 0.24)',
      inkColor: '#F4F3EF',
      mutedColor: 'rgba(222, 222, 230, 0.84)',
      accent: '#E6DCCB',
    };
  }
  return {
    bgColor: '#F8F7F3',
    tagBg: 'rgba(17, 17, 19, 0.06)',
    borderColor: 'rgba(17, 17, 19, 0.18)',
    inkColor: '#111113',
    mutedColor: 'rgba(46, 46, 52, 0.86)',
    accent: '#9B7A56',
  };
}

function createCraftPlaqueTexture(opts: {
  eyebrow: string;
  title: string;
  body: string;
  tags: string[];
  footerLeft: string;
  footerRight: string;
  colors: ReturnType<typeof getPlaqueColors>;
}): THREE.Texture {
  const w = 768;
  const h = 1072;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const { colors } = opts;
  const pad = 54;

  ctx.clearRect(0, 0, w, h);
  drawRoundedRect(ctx, 2, 2, w - 4, h - 4, 34);
  ctx.fillStyle = colors.bgColor;
  ctx.fill();

  const sheen = ctx.createLinearGradient(0, 0, 0, h * 0.36);
  sheen.addColorStop(0, 'rgba(255,255,255,0.065)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colors.borderColor;
  ctx.stroke();

  // Registration dot
  ctx.beginPath();
  ctx.arc(w - pad, pad + 11, 6, 0, Math.PI * 2);
  ctx.fillStyle = colors.accent;
  ctx.fill();

  // Eyebrow
  let y = pad;
  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = colors.accent;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(opts.eyebrow.toUpperCase(), pad, y);
  y += 40;

  ctx.strokeStyle = colors.borderColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(w - pad, y);
  ctx.stroke();
  y += 38;

  // Title (large editorial display serif)
  ctx.font = `500 112px ${FONT_SERIF}`;
  ctx.fillStyle = colors.inkColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  const titleLines = wrapLines(ctx, opts.title, w - pad * 2, 2);
  titleLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += 110;
  });
  y += 18;

  // Body description — crisp & legible with tight rhythm
  const bodySize = 33;
  ctx.font = `400 ${bodySize}px ${FONT_SANS}`;
  ctx.fillStyle = colors.mutedColor;
  const bodyLines = wrapLines(ctx, opts.body, w - pad * 2, 7);
  bodyLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += 48;
  });

  // Subtle divider above tags so there is zero awkward blank gap
  const footerLineY = h - pad - 44;
  const tagFontSize = 23;
  const tagH = 48;
  const tagGap = 12;
  ctx.font = `500 ${tagFontSize}px ${FONT_MONO}`;

  // Measure tag rows from top-down starting right after body (clamped above footer)
  const tagStartY = Math.min(Math.max(y + 42, h * 0.56), footerLineY - 190);
  ctx.strokeStyle = colors.borderColor;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(pad, tagStartY - 24);
  ctx.lineTo(w - pad, tagStartY - 24);
  ctx.stroke();

  let tx = pad;
  let ty = tagStartY;
  for (const tag of opts.tags.slice(0, 6)) {
    const maxTagW = w - pad * 2;
    let label = tag;
    while (ctx.measureText(label).width + 32 > maxTagW && label.length > 6) {
      label = label.slice(0, -2) + '…';
    }
    const tw = Math.ceil(ctx.measureText(label).width) + 32;
    if (tx + tw > w - pad && tx > pad) {
      tx = pad;
      ty += tagH + tagGap;
    }
    if (ty + tagH > footerLineY - 14) break;

    drawRoundedRect(ctx, tx, ty, tw, tagH, tagH / 2);
    ctx.fillStyle = colors.tagBg;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = colors.borderColor;
    ctx.stroke();

    ctx.fillStyle = colors.inkColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx + 16, ty + tagH / 2 + 1);
    tx += tw + tagGap;
  }

  // Footer row
  ctx.strokeStyle = colors.borderColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad, footerLineY);
  ctx.lineTo(w - pad, footerLineY);
  ctx.stroke();

  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';
  ctx.fillStyle = colors.mutedColor;
  ctx.fillText(opts.footerLeft.toUpperCase(), pad, h - pad + 4);

  ctx.textAlign = 'right';
  ctx.fillStyle = colors.accent;
  ctx.fillText(opts.footerRight.toUpperCase(), w - pad, h - pad + 4);

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

function findSlabIndex(obj: THREE.Object3D | null): number {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (typeof curr.userData.craftSlabIndex === 'number') {
      return curr.userData.craftSlabIndex;
    }
    curr = curr.parent;
  }
  return -1;
}

export function createCraftChapter(callbacks: ChapterCallbacks): ChapterModule {
  const def = CHAPTERS[4];
  const group = new THREE.Group();
  group.name = 'chapter-craft';
  group.position.set(def.station[0], def.station[1], def.station[2]);

  const stageGroup = new THREE.Group();
  group.add(stageGroup);

  const initialPalette = def.palette;
  const initialColors = getPlaqueColors(initialPalette, false);
  let lastThemeKey = getThemeKey(initialPalette, false);

  // Floating chapter header above the curved arc (nudged slightly left to harmonize with rail clearance)
  const headerGroup = new THREE.Group();
  headerGroup.position.set(-0.55, 3.62, -0.8);
  stageGroup.add(headerGroup);

  const eyebrowMesh = createTextPlane({
    text: '04 / CAPABILITIES',
    width: 4.8,
    canvasWidth: 1024,
    canvasHeight: 112,
    fontSize: 38,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialColors.accent,
    align: 'center',
    letterSpacing: 8,
  });
  eyebrowMesh.position.set(0, 0.92, 0);
  headerGroup.add(eyebrowMesh);

  const titleMesh = createTextPlane({
    text: 'Tools & Craft',
    width: 8.4,
    canvasWidth: 1600,
    canvasHeight: 280,
    fontSize: 166,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: initialColors.inkColor,
    align: 'center',
  });
  titleMesh.position.set(0, 0.14, 0.08);
  headerGroup.add(titleMesh);

  const subtitleMesh = createTextPlane({
    text: 'Low-level C & Linux foundations paired with local AI and visual design',
    width: 8.6,
    canvasWidth: 1400,
    canvasHeight: 112,
    fontSize: 36,
    fontFamily: 'sans',
    fontWeight: 400,
    color: initialColors.mutedColor,
    align: 'center',
  });
  subtitleMesh.position.set(0, -0.66, 0);
  headerGroup.add(subtitleMesh);

  // Curved horizon rings framing the Chawan monolith arc
  const ringMatOuter = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.22,
  });
  const ringMatInner = new THREE.MeshBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.26,
  });

  const lowerRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(8.6, 0.018, 8, 128),
    ringMatOuter
  );
  lowerRingOuter.rotation.x = Math.PI / 2;
  lowerRingOuter.position.set(-0.55, -2.85, -0.2);
  stageGroup.add(lowerRingOuter);

  const lowerRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(6.6, 0.015, 8, 128),
    ringMatInner
  );
  lowerRingInner.rotation.x = Math.PI / 2;
  lowerRingInner.position.set(-0.55, -2.78, -0.2);
  stageGroup.add(lowerRingInner);

  const upperHaloArc = new THREE.Mesh(
    new THREE.TorusGeometry(9.0, 0.014, 8, 96, Math.PI * 0.72),
    ringMatOuter
  );
  upperHaloArc.rotation.x = Math.PI / 2;
  upperHaloArc.rotation.z = Math.PI * 1.14;
  upperHaloArc.position.set(-0.55, 2.35, 0.1);
  stageGroup.add(upperHaloArc);

  const floorDiscMat = new THREE.MeshBasicMaterial({
    color: 0x050609,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(5.8, 64), floorDiscMat);
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.set(-0.55, -3.02, -0.4);
  stageGroup.add(floorDisc);

  const dust = createDustField(150, [20, 10, 14], initialPalette.particleColor, 0.065, 0.34, 404);
  stageGroup.add(dust);

  // Gracefully narrowed semi-circular arc shifted slightly left so right-hand chapter rail has generous margin
  const arcGroup = new THREE.Group();
  arcGroup.position.set(-0.62, -0.44, -0.35);
  stageGroup.add(arcGroup);

  const slabGeo = createRoundedSlabGeometry(SLAB_W, SLAB_H, SLAB_DEPTH, SLAB_RADIUS, SLAB_BEVEL);
  const faceGeo = new THREE.PlaneGeometry(SLAB_W * 0.985, SLAB_H * 0.985);
  const topTrimGeo = new THREE.BoxGeometry(SLAB_W * 0.56, 0.036, 0.045);
  const dotGeo = new THREE.SphereGeometry(0.052, 16, 16);

  const interactables: THREE.Object3D[] = [];
  const slabs: CraftSlabEntry[] = [];

  const arcRadius = 11.4;
  const maxAngle = 0.53;
  const count = CAPABILITIES.length;

  function buildPlaqueMap(capIndex: number, palette: PaletteTokens, isIridescent: boolean) {
    const cap = CAPABILITIES[capIndex];
    const colors = getPlaqueColors(palette, isIridescent);
    return createCraftPlaqueTexture({
      eyebrow: cap.metric,
      title: cap.title,
      body: cap.description,
      tags: cap.tags,
      footerLeft: 'CAPABILITY',
      footerRight: `0${capIndex + 1} / 0${count}`,
      colors,
    });
  }

  CAPABILITIES.forEach((cap, idx) => {
    const t = count > 1 ? idx / (count - 1) : 0.5;
    const angle = (t - 0.5) * 2 * maxAngle;
    const x = Math.sin(angle) * arcRadius;
    const z = -Math.cos(angle) * arcRadius + arcRadius - 1.25;
    const y = Math.cos(angle * 1.6) * 0.24 - 0.06;

    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.rotation.y = -angle * 0.62;
    pivot.rotation.z = (t - 0.5) * -0.018;
    arcGroup.add(pivot);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: initialPalette.surface,
      metalness: initialPalette.metalness,
      roughness: initialPalette.roughness,
      iridescence: initialPalette.iridescence,
      iridescenceIOR: 1.35,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
    });

    const bodyMesh = new THREE.Mesh(slabGeo, bodyMat);
    bodyMesh.userData.craftSlabIndex = idx;
    pivot.add(bodyMesh);

    const plaqueTex = buildPlaqueMap(idx, initialPalette, false);
    const faceMat = new THREE.MeshBasicMaterial({
      map: plaqueTex,
      transparent: true,
    });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, 0, FACE_Z);
    faceMesh.userData.craftSlabIndex = idx;
    pivot.add(faceMesh);

    const border = createRectBorderLoop(
      SLAB_W + 0.055,
      SLAB_H + 0.055,
      initialPalette.accentHex,
      0.16,
      FACE_Z + 0.012
    );
    pivot.add(border);

    const topTrimMat = new THREE.MeshStandardMaterial({
      color: initialPalette.accentHex,
      emissive: initialPalette.accentHex,
      emissiveIntensity: 0.14,
      metalness: 0.85,
      roughness: 0.2,
    });
    const topTrim = new THREE.Mesh(topTrimGeo, topTrimMat);
    topTrim.position.set(0, SLAB_H / 2 + SLAB_BEVEL + 0.024, 0.02);
    pivot.add(topTrim);

    const dotMat = new THREE.MeshBasicMaterial({
      color: initialPalette.accentHex,
      transparent: true,
      opacity: 0.85,
    });
    const accentDot = new THREE.Mesh(dotGeo, dotMat);
    accentDot.position.set(SLAB_W / 2 - 0.32, SLAB_H / 2 + SLAB_BEVEL + 0.024, 0.06);
    pivot.add(accentDot);

    interactables.push(bodyMesh, faceMesh);

    slabs.push({
      index: idx,
      id: cap.id,
      title: cap.title,
      firstTag: cap.tags[0] ?? 'Craft',
      pivot,
      bodyMesh,
      faceMesh,
      border,
      topTrim,
      accentDot,
      basePos: new THREE.Vector3(x, y, z),
      baseRotY: -angle * 0.62,
      baseRotZ: (t - 0.5) * -0.018,
      hoverAmount: 0,
      selectedPulse: 0,
      phase: idx * 1.25,
    });
  });

  let hoveredIndex = -1;
  let lastPaletteRef: PaletteTokens = initialPalette;
  let lastIsIridescent = false;
  const pointerNdc = new THREE.Vector2(0, 0);

  function refreshTextures(palette: PaletteTokens, isIridescent: boolean) {
    const colors = getPlaqueColors(palette, isIridescent);
    updateTextPlane(eyebrowMesh, { color: colors.accent });
    updateTextPlane(titleMesh, { color: colors.inkColor });
    updateTextPlane(subtitleMesh, { color: colors.mutedColor });

    slabs.forEach((entry) => {
      const oldMap = entry.faceMesh.material.map;
      entry.faceMesh.material.map = buildPlaqueMap(entry.index, palette, isIridescent);
      entry.faceMesh.material.needsUpdate = true;
      oldMap?.dispose();
    });
  }

  return {
    id: 'craft',
    index: 4,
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

      const damp = 1 - Math.exp(-8.0 * Math.min(dt, 0.05));

      const targetScale = isMobile ? 0.52 : 1.0;
      const currentScale = stageGroup.scale.x + (targetScale - stageGroup.scale.x) * damp;
      stageGroup.scale.setScalar(currentScale);

      const targetArcX = isMobile ? 0 : -0.62;
      arcGroup.position.x += (targetArcX - arcGroup.position.x) * damp;
      const targetHeaderX = (isMobile ? 0 : -0.55) + pointer.x * -0.2;
      headerGroup.position.x += (targetHeaderX - headerGroup.position.x) * damp;
      headerGroup.position.y = 3.62 + Math.sin(time * 0.5) * 0.04 + pointer.y * 0.08;

      ringMatOuter.color.setHex(palette.wireColor);
      ringMatOuter.opacity = (palette.isDark ? 0.22 : 0.18) * (0.4 + 0.6 * proximity);
      ringMatInner.color.setHex(palette.accentHex);
      ringMatInner.opacity = (palette.isDark ? 0.28 : 0.24) * (0.4 + 0.6 * proximity);
      floorDiscMat.opacity = (palette.isDark ? 0.34 : 0.1) * proximity;

      lowerRingOuter.rotation.z = time * 0.055;
      lowerRingInner.rotation.z = -time * 0.08;
      upperHaloArc.rotation.z = Math.PI * 1.14 + Math.sin(time * 0.25) * 0.08;

      dust.material.color.setHex(palette.particleColor);
      dust.material.opacity = (palette.isDark ? 0.36 : 0.22) * proximity;
      dust.rotation.y = time * 0.03;
      dust.position.y = Math.sin(time * 0.22) * 0.16;

      slabs.forEach((slab) => {
        const isHovered = hoveredIndex === slab.index;
        const targetHover = isHovered ? 1 : 0;
        slab.hoverAmount += (targetHover - slab.hoverAmount) * damp;
        slab.selectedPulse = Math.max(0, slab.selectedPulse - dt * 2.2);

        const floatY = Math.sin(time * 0.68 + slab.phase) * 0.09;
        const pulseLift = Math.sin(slab.selectedPulse * Math.PI) * 0.22;
        const elev = slab.hoverAmount * 0.34 + pulseLift;
        const forwardZ = slab.hoverAmount * 0.72 + pulseLift * 0.45;

        slab.pivot.position.x = slab.basePos.x * (1 - slab.hoverAmount * 0.025);
        slab.pivot.position.y = slab.basePos.y + floatY + elev;
        slab.pivot.position.z = slab.basePos.z + forwardZ;

        const targetRotY =
          slab.baseRotY + pointer.x * 0.05 + slab.hoverAmount * (pointerNdc.x * 0.07);
        const targetRotX =
          -pointer.y * 0.035 - slab.hoverAmount * (pointerNdc.y * 0.055);
        slab.pivot.rotation.y += (targetRotY - slab.pivot.rotation.y) * damp;
        slab.pivot.rotation.x += (targetRotX - slab.pivot.rotation.x) * damp;
        slab.pivot.rotation.z = slab.baseRotZ * (1 - slab.hoverAmount * 0.6);

        const s = 1 + slab.hoverAmount * 0.045 + Math.sin(slab.selectedPulse * Math.PI) * 0.025;
        slab.pivot.scale.setScalar(s);

        const bm = slab.bodyMesh.material;
        bm.color.setHex(palette.surface);
        bm.metalness = palette.metalness;
        bm.roughness = Math.max(0.12, palette.roughness - slab.hoverAmount * 0.1);
        bm.iridescence = Math.min(1, palette.iridescence + slab.hoverAmount * 0.22);

        slab.border.material.color.setHex(
          isIridescent && isHovered ? palette.accentSecondary : palette.accentHex
        );
        slab.border.material.opacity = 0.14 + slab.hoverAmount * 0.68;

        slab.topTrim.material.color.setHex(palette.accentHex);
        slab.topTrim.material.emissive.setHex(palette.accentHex);
        slab.topTrim.material.emissiveIntensity = 0.14 + slab.hoverAmount * 0.85;

        slab.accentDot.material.color.setHex(
          isIridescent ? palette.accentSecondary : palette.accentHex
        );
        const dotPulse = 0.92 + Math.sin(time * 2.4 + slab.phase) * 0.18 + slab.hoverAmount * 0.35;
        slab.accentDot.scale.setScalar(dotPulse);
      });
    },

    onPointerMove(hitObject, ndc) {
      pointerNdc.copy(ndc);
      const nextIdx = findSlabIndex(hitObject);
      if (nextIdx !== hoveredIndex) {
        hoveredIndex = nextIdx;
        if (nextIdx >= 0) {
          const slab = slabs[nextIdx];
          callbacks.setHoverHint(`${slab.title} · ${slab.firstTag}`);
        } else {
          callbacks.setHoverHint(null);
        }
      }
    },

    onClick(hitObject) {
      const idx = findSlabIndex(hitObject);
      if (idx >= 0) {
        slabs[idx].selectedPulse = 1.0;
        callbacks.setHoverHint(`${slabs[idx].title} · ${CAPABILITIES[idx].tags.join(' · ')}`);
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
