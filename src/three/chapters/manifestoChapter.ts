import * as THREE from 'three';
import { MARQUEE_ITEMS, PROCESS_STEPS } from '../../data/portfolio';
import {
  createDustField,
  createRectBorderLoop,
  createRoundedSlabGeometry,
  mulberry32,
} from '../geometry';
import {
  createButtonTexture,
  createMarqueeStripTexture,
  createPlaqueTexture,
  createTextPlane,
  disposeObjectTree,
  updateTextPlane,
} from '../textures';
import { CHAPTERS } from '../theme';
import type {
  ChapterCallbacks,
  ChapterModule,
  ChapterUpdateParams,
  PaletteTokens,
} from '../types';

interface EthosPlaqueRig {
  stepIndex: number;
  number: string;
  title: string;
  description: string;
  detail: string;
  group: THREE.Group;
  slabMat: THREE.MeshPhysicalMaterial;
  faceMat: THREE.MeshBasicMaterial;
  borderLoop: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  trimMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  hoverAmount: number;
  desktopPos: THREE.Vector3;
  desktopRotY: number;
  mobilePos: THREE.Vector3;
}

interface MarqueeBandRig {
  group: THREE.Group;
  mesh: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  rimTopMat: THREE.MeshBasicMaterial;
  rimBottomMat: THREE.MeshBasicMaterial;
  direction: 1 | -1;
  speed: number;
}

function createMarqueeBand(
  radius: number,
  height: number,
  direction: 1 | -1,
  speed: number,
  palette: PaletteTokens
): MarqueeBandRig {
  const bandGroup = new THREE.Group();

  const tex = createMarqueeStripTexture(MARQUEE_ITEMS, {
    ink: palette.ink,
    accent: palette.accent,
  });
  tex.repeat.set(3, 1);

  const geo = new THREE.CylinderGeometry(radius, radius, height, 96, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: palette.isDark ? 0.13 : 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  bandGroup.add(mesh);

  const rimGeo = new THREE.TorusGeometry(radius, 0.007, 8, 128);
  const rimTopMat = new THREE.MeshBasicMaterial({
    color: palette.wireColor,
    transparent: true,
    opacity: 0.14,
  });
  const rimTop = new THREE.Mesh(rimGeo, rimTopMat);
  rimTop.rotation.x = Math.PI / 2;
  rimTop.position.y = height / 2;
  bandGroup.add(rimTop);

  const rimBottomMat = new THREE.MeshBasicMaterial({
    color: palette.wireColor,
    transparent: true,
    opacity: 0.14,
  });
  const rimBottom = new THREE.Mesh(rimGeo.clone(), rimBottomMat);
  rimBottom.rotation.x = Math.PI / 2;
  rimBottom.position.y = -height / 2;
  bandGroup.add(rimBottom);

  return {
    group: bandGroup,
    mesh,
    rimTopMat,
    rimBottomMat,
    direction,
    speed,
  };
}

function buildPlaqueTexture(
  step: { number: string; title: string; description: string; detail: string },
  palette: PaletteTokens
): THREE.CanvasTexture {
  const isDark = palette.isDark;
  return createPlaqueTexture({
    eyebrow: `${step.number} / PRINCIPLE`,
    title: step.title,
    body: step.description,
    tags: step.detail.split('·').map((s) => s.trim()).slice(0, 3),
    footerLeft: `ETHOS ${step.number}`,
    footerRight: 'SYSTEMS -> SCREEN',
    accent: isDark ? palette.accent : '#6E5232',
    bgColor: isDark ? palette.surfaceHex : '#FAF9F5',
    borderColor: isDark ? 'rgba(244,243,239,0.24)' : 'rgba(17,17,19,0.26)',
    inkColor: isDark ? '#FFFFFF' : '#0A0A0D',
    mutedColor: isDark ? '#D4D4DC' : '#2E2E34',
    widthPx: 960,
    heightPx: 620,
    titleSize: 80,
    bodySize: 34,
    radius: 28,
    align: 'left',
  });
}

function readHitMeta(obj: THREE.Object3D | null): { kind: 'plaque'; index: number } | { kind: 'archive' } | null {
  let cursor: THREE.Object3D | null = obj;
  while (cursor) {
    if (cursor.userData.manifestoAction === 'archive') {
      return { kind: 'archive' };
    }
    if (typeof cursor.userData.manifestoPlaqueIndex === 'number') {
      return { kind: 'plaque', index: cursor.userData.manifestoPlaqueIndex as number };
    }
    cursor = cursor.parent;
  }
  return null;
}

export function createManifestoChapter(callbacks: ChapterCallbacks): ChapterModule {
  const group = new THREE.Group();
  group.name = 'chapter-manifesto';
  const station = CHAPTERS[1].station;
  group.position.set(station[0], station[1], station[2]);

  const initialPalette = CHAPTERS[1].palette;
  const interactables: THREE.Object3D[] = [];

  let lastThemeKey = '';
  let lastPaletteRef: PaletteTokens = initialPalette;
  let layoutSnapped = false;
  let hoveredPlaque: number | null = null;
  let hoveredArchive = false;

  const tmpColor = new THREE.Color();
  const tmpTargetPos = new THREE.Vector3();

  // ── 1. Two Counter-Rotating Kinetic 3D Curved Marquee Cylinders (quiet & wide behind headline) ──
  const upperBand = createMarqueeBand(8.4, 0.86, 1, 0.055, initialPalette);
  upperBand.group.position.set(0, 2.85, -4.1);
  upperBand.group.rotation.set(0.08, 0, -0.035);
  group.add(upperBand.group);

  const lowerBand = createMarqueeBand(8.1, 0.82, -1, 0.048, initialPalette);
  lowerBand.group.position.set(0, -3.05, -4.2);
  lowerBand.group.rotation.set(-0.08, 0, 0.03);
  group.add(lowerBand.group);

  const marqueeBands: MarqueeBandRig[] = [upperBand, lowerBand];

  // ── 2. Concentric Architectural Hairline Rings Behind Headline ──
  const bgRingsGroup = new THREE.Group();
  bgRingsGroup.position.set(0, 0.15, -3.6);
  group.add(bgRingsGroup);

  const bgRingMatA = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.2,
  });
  const bgRingA = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.01, 8, 128), bgRingMatA);
  bgRingsGroup.add(bgRingA);

  const bgRingMatB = new THREE.MeshBasicMaterial({
    color: initialPalette.accentSecondary,
    transparent: true,
    opacity: 0.18,
  });
  const bgRingB = new THREE.Mesh(new THREE.TorusGeometry(5.95, 0.008, 8, 128), bgRingMatB);
  bgRingB.rotation.set(0.28, -0.22, 0);
  bgRingsGroup.add(bgRingB);

  // ── 3. Floating Background Stone Bevel Monoliths (Chawan spatial depth) ──
  const monolithRng = mulberry32(2026);
  const monoliths: Array<{
    mesh: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
    basePos: THREE.Vector3;
    rotSpeed: number;
    phase: number;
  }> = [];
  const monolithGeo = createRoundedSlabGeometry(1.15, 2.35, 0.22, 0.1, 0.035);
  const monolithMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.surfaceAlt,
    metalness: initialPalette.metalness,
    roughness: initialPalette.roughness + 0.1,
    iridescence: initialPalette.iridescence * 0.5,
    transparent: true,
    opacity: 0.56,
  });
  const monolithCoords: Array<[number, number, number, number]> = [
    [-6.9, 1.4, -5.2, 0.9],
    [7.2, 1.1, -5.6, 1.05],
    [-5.8, -2.1, -6.5, 0.78],
    [6.1, -1.9, -6.0, 0.85],
    [0.2, 2.6, -7.8, 1.2],
  ];
  for (const [x, y, z, scale] of monolithCoords) {
    const mesh = new THREE.Mesh(monolithGeo, monolithMat);
    const basePos = new THREE.Vector3(x, y, z);
    mesh.position.copy(basePos);
    mesh.scale.setScalar(scale);
    mesh.rotation.set(
      (monolithRng() - 0.5) * 0.3,
      (monolithRng() - 0.5) * 0.7,
      (monolithRng() - 0.5) * 0.22
    );
    group.add(mesh);
    monoliths.push({
      mesh,
      basePos,
      rotSpeed: 0.18 + monolithRng() * 0.22,
      phase: monolithRng() * Math.PI * 2,
    });
  }

  // ── 4. Central Spatial Editorial Typography (Lettra parallax stack) ──
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, 1.38, 0.45);
  group.add(headerGroup);

  const eyebrowMesh = createTextPlane({
    text: '01 / ETHOS — SYSTEMS TO SCREEN',
    width: 6.4,
    canvasWidth: 1280,
    canvasHeight: 112,
    fontSize: 34,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialPalette.isDark ? '#D4D4DC' : '#2E2E34',
    align: 'center',
    letterSpacing: 4.5,
  });
  eyebrowMesh.position.set(0, 1.15, 0.22);
  eyebrowMesh.renderOrder = 6;
  headerGroup.add(eyebrowMesh);

  const headlineMesh = createTextPlane({
    text: 'Building tools that run close to the metal —\nand feel quiet on screen.',
    width: 10.6,
    canvasWidth: 1800,
    canvasHeight: 360,
    fontSize: 88,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: false,
    lineHeight: 1.08,
    color: initialPalette.isDark ? '#FFFFFF' : '#0A0A0D',
    align: 'center',
    paddingX: 48,
    paddingY: 20,
    maxLines: 4,
  });
  headlineMesh.position.set(0, 0.18, 0.05);
  headlineMesh.renderOrder = 6;
  headerGroup.add(headlineMesh);

  // Subtle horizontal divider rule with centered accent diamond
  const dividerMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.4,
  });
  const dividerLine = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.012), dividerMat);
  dividerLine.position.set(0, -0.78, 0.06);
  headerGroup.add(dividerLine);

  const diamondMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentSecondary,
    transparent: true,
    opacity: 0.9,
  });
  const diamond = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), diamondMat);
  diamond.position.set(0, -0.78, 0.08);
  diamond.rotation.z = Math.PI / 4;
  headerGroup.add(diamond);

  // ── 5. Three Layered Chawan-Style Floating Index Plaques ──
  const plaquesGroup = new THREE.Group();
  group.add(plaquesGroup);

  const plaqueW = 3.38;
  const plaqueH = 2.18;
  const plaqueSlabGeo = createRoundedSlabGeometry(plaqueW, plaqueH, 0.09, 0.11, 0.025);
  const plaqueFaceGeo = new THREE.PlaneGeometry(plaqueW - 0.02, plaqueH - 0.02);
  const plaqueTrimGeo = new THREE.BoxGeometry(plaqueW * 0.42, 0.024, 0.032);
  const plaqueHitGeo = new THREE.PlaneGeometry(plaqueW + 0.1, plaqueH + 0.1);

  const desktopSlots: Array<{ pos: [number, number, number]; rotY: number }> = [
    { pos: [-3.72, -1.1, 0.2], rotY: 0.14 },
    { pos: [0, -0.96, 0.72], rotY: 0 },
    { pos: [3.72, -1.1, 0.25], rotY: -0.14 },
  ];
  const mobileSlots: Array<[number, number, number]> = [
    [0, 0.25, 0.15],
    [0, -1.25, 0.45],
    [0, -2.75, 0.25],
  ];

  const plaques: EthosPlaqueRig[] = PROCESS_STEPS.slice(0, 3).map((step, i) => {
    const pGroup = new THREE.Group();
    pGroup.userData.manifestoPlaqueIndex = i;

    const slabMat = new THREE.MeshPhysicalMaterial({
      color: initialPalette.surface,
      metalness: initialPalette.metalness * 0.45,
      roughness: initialPalette.roughness,
      iridescence: initialPalette.iridescence * 0.35,
      transparent: true,
      opacity: 0.99,
    });
    const slabMesh = new THREE.Mesh(plaqueSlabGeo, slabMat);
    slabMesh.userData.manifestoPlaqueIndex = i;
    pGroup.add(slabMesh);

    const faceMat = new THREE.MeshBasicMaterial({
      map: buildPlaqueTexture(step, initialPalette),
      transparent: true,
      depthWrite: false,
    });
    const faceMesh = new THREE.Mesh(plaqueFaceGeo, faceMat);
    faceMesh.position.z = 0.078;
    faceMesh.renderOrder = 7;
    faceMesh.userData.manifestoPlaqueIndex = i;
    pGroup.add(faceMesh);

    const borderLoop = createRectBorderLoop(
      plaqueW + 0.09,
      plaqueH + 0.09,
      initialPalette.wireColor,
      0.26,
      0.076
    );
    pGroup.add(borderLoop);

    const trimMat = new THREE.MeshStandardMaterial({
      color: initialPalette.accentSecondary,
      metalness: 0.78,
      roughness: 0.28,
    });
    const trimBar = new THREE.Mesh(plaqueTrimGeo, trimMat);
    trimBar.position.set(0, plaqueH / 2 + 0.036, 0.045);
    pGroup.add(trimBar);

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const hitMesh = new THREE.Mesh(plaqueHitGeo, hitMat);
    hitMesh.position.z = 0.085;
    hitMesh.userData.manifestoPlaqueIndex = i;
    pGroup.add(hitMesh);

    const dSlot = desktopSlots[i];
    const mSlot = mobileSlots[i];
    pGroup.position.set(dSlot.pos[0], dSlot.pos[1], dSlot.pos[2]);
    pGroup.rotation.y = dSlot.rotY;

    plaquesGroup.add(pGroup);
    interactables.push(hitMesh);

    return {
      stepIndex: i,
      number: step.number,
      title: step.title,
      description: step.description,
      detail: step.detail,
      group: pGroup,
      slabMat,
      faceMat,
      borderLoop,
      trimMat,
      hitMesh,
      hoverAmount: 0,
      desktopPos: new THREE.Vector3(dSlot.pos[0], dSlot.pos[1], dSlot.pos[2]),
      desktopRotY: dSlot.rotY,
      mobilePos: new THREE.Vector3(mSlot[0], mSlot[1], mSlot[2]),
    };
  });

  // ── 6. Clickable "View Archive →" 3D Pill Button ──
  const archiveBtnGroup = new THREE.Group();
  archiveBtnGroup.position.set(0, -2.72, 0.86);
  archiveBtnGroup.userData.manifestoAction = 'archive';
  group.add(archiveBtnGroup);

  const btnW = 2.68;
  const btnH = 0.56;
  const btnSlabMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.accentHex,
    metalness: 0.35,
    roughness: 0.36,
    iridescence: initialPalette.iridescence * 0.4,
    transparent: true,
    opacity: 0.96,
  });
  const btnSlab = new THREE.Mesh(
    createRoundedSlabGeometry(btnW, btnH, 0.065, btnH * 0.46, 0.018),
    btnSlabMat
  );
  btnSlab.userData.manifestoAction = 'archive';
  archiveBtnGroup.add(btnSlab);

  const btnFaceMat = new THREE.MeshBasicMaterial({
    map: createButtonTexture({
      label: 'View Archive →',
      bgColor: initialPalette.isDark ? '#F4F3EF' : '#111113',
      inkColor: initialPalette.isDark ? '#0A0A0D' : '#F4F3EF',
      borderColor: initialPalette.isDark
        ? 'rgba(244,243,239,0.42)'
        : 'rgba(17,17,19,0.28)',
      widthPx: 680,
      heightPx: 148,
    }),
    transparent: true,
    depthWrite: false,
  });
  const btnFace = new THREE.Mesh(new THREE.PlaneGeometry(btnW + 0.02, btnH + 0.02), btnFaceMat);
  btnFace.position.z = 0.058;
  btnFace.renderOrder = 8;
  btnFace.userData.manifestoAction = 'archive';
  archiveBtnGroup.add(btnFace);

  const btnHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const btnHit = new THREE.Mesh(new THREE.PlaneGeometry(btnW + 0.25, btnH + 0.25), btnHitMat);
  btnHit.position.z = 0.072;
  btnHit.userData.manifestoAction = 'archive';
  archiveBtnGroup.add(btnHit);
  interactables.push(btnHit);

  let archiveHoverAmount = 0;

  // ── 7. Ambient Dust Cloud ──
  const dust = createDustField(140, [18, 9, 12], initialPalette.particleColor, 0.06, 0.38, 202);
  group.add(dust);

  // ── Discrete Texture Rebuild Helper ──
  function applyDiscreteThemeTextures(palette: PaletteTokens) {
    updateTextPlane(eyebrowMesh, { color: palette.isDark ? '#D4D4DC' : '#2E2E34' });
    updateTextPlane(headlineMesh, { color: palette.isDark ? '#FFFFFF' : '#0A0A0D' });

    for (const band of marqueeBands) {
      const nextTex = createMarqueeStripTexture(MARQUEE_ITEMS, {
        ink: palette.ink,
        accent: palette.accent,
      });
      nextTex.repeat.set(3, 1);
      const oldTex = band.mesh.material.map;
      band.mesh.material.map = nextTex;
      band.mesh.material.needsUpdate = true;
      oldTex?.dispose();
    }

    for (const p of plaques) {
      const nextTex = buildPlaqueTexture(
        {
          number: p.number,
          title: p.title,
          description: p.description,
          detail: p.detail,
        },
        palette
      );
      const oldTex = p.faceMat.map;
      p.faceMat.map = nextTex;
      p.faceMat.needsUpdate = true;
      oldTex?.dispose();
    }

    const nextBtnTex = createButtonTexture({
      label: 'View Archive →',
      bgColor: palette.isDark ? '#F4F3EF' : '#111113',
      inkColor: palette.isDark ? '#0A0A0D' : '#F4F3EF',
      borderColor: palette.isDark ? 'rgba(244,243,239,0.42)' : 'rgba(17,17,19,0.28)',
      widthPx: 680,
      heightPx: 148,
    });
    const oldBtnTex = btnFaceMat.map;
    btnFaceMat.map = nextBtnTex;
    btnFaceMat.needsUpdate = true;
    oldBtnTex?.dispose();
  }

  function update(params: ChapterUpdateParams) {
    const { proximity, time, dt, pointer, palette, finishMode, isMobile } = params;
    lastPaletteRef = palette;

    group.visible = proximity > 0.01;
    if (!group.visible) return;

    const themeKey = `${palette.isDark ? 'd' : 'l'}:${finishMode === 'iridescent' ? 'i' : 'n'}`;
    if (themeKey !== lastThemeKey) {
      lastThemeKey = themeKey;
      applyDiscreteThemeTextures(palette);
    }

    const snap = !layoutSnapped;
    const lerpK = snap ? 1 : Math.min(1, dt * 6);
    layoutSnapped = true;

    // Responsive framing for header & marquee bands
    const headerScale = isMobile ? 0.56 : 1.0;
    headerGroup.scale.setScalar(headerGroup.scale.x + (headerScale - headerGroup.scale.x) * lerpK);
    tmpTargetPos.set(0, isMobile ? 2.15 : 1.48, 0.45);
    headerGroup.position.lerp(tmpTargetPos, lerpK);

    // Subtle spatial parallax drift on headline stack
    eyebrowMesh.position.x = pointer.x * -0.18;
    headlineMesh.position.x = pointer.x * -0.09;

    // Counter-rotating kinetic marquee ribbons (quiet behind headline)
    for (const band of marqueeBands) {
      band.mesh.rotation.y += band.direction * band.speed * dt;
      band.mesh.material.opacity = (palette.isDark ? 0.13 : 0.11) * proximity;
      const targetBandScale = isMobile ? 0.72 : 1.0;
      band.group.scale.setScalar(
        band.group.scale.x + (targetBandScale - band.group.scale.x) * lerpK
      );
    }
    upperBand.group.position.y += ((isMobile ? 3.5 : 2.85) - upperBand.group.position.y) * lerpK;
    lowerBand.group.position.y += ((isMobile ? -3.7 : -3.05) - lowerBand.group.position.y) * lerpK;

    // Background rings & stone monoliths
    const colorLerp = Math.min(1, dt * 5);
    tmpColor.setHex(palette.wireColor);
    bgRingMatA.color.lerp(tmpColor, colorLerp);
    dividerMat.color.lerp(tmpColor, colorLerp);
    for (const band of marqueeBands) {
      band.rimTopMat.color.lerp(tmpColor, colorLerp);
      band.rimBottomMat.color.lerp(tmpColor, colorLerp);
    }

    tmpColor.setHex(palette.accentSecondary);
    bgRingMatB.color.lerp(tmpColor, colorLerp);
    diamondMat.color.lerp(tmpColor, colorLerp);

    tmpColor.setHex(palette.surfaceAlt);
    monolithMat.color.lerp(tmpColor, colorLerp);
    monolithMat.metalness = palette.metalness;
    monolithMat.roughness = palette.roughness + 0.08;
    monolithMat.iridescence = palette.iridescence * 0.5;

    tmpColor.setHex(palette.particleColor);
    dust.material.color.lerp(tmpColor, colorLerp);
    dust.material.opacity = 0.38 * proximity;

    bgRingA.rotation.z = time * 0.025;
    bgRingB.rotation.z = -time * 0.032;
    bgRingB.rotation.x = 0.28 + pointer.y * 0.08;
    bgRingsGroup.position.x = pointer.x * 0.22;

    for (const m of monoliths) {
      m.mesh.position.y = m.basePos.y + Math.sin(time * m.rotSpeed + m.phase) * 0.28;
      m.mesh.rotation.y += dt * 0.06 * (m.phase > Math.PI ? 1 : -1);
    }

    // Three staggered floating ethos plaques with tactile hover lift & tilt
    for (const p of plaques) {
      const targetHover = hoveredPlaque === p.stepIndex ? 1 : 0;
      p.hoverAmount += (targetHover - p.hoverAmount) * Math.min(1, dt * 10);

      const base = isMobile ? p.mobilePos : p.desktopPos;
      const targetScale = isMobile ? 0.68 : 1.0;
      const floatY = Math.sin(time * 0.85 + p.stepIndex * 1.45) * 0.055;

      tmpTargetPos.set(
        base.x + pointer.x * (p.stepIndex - 1) * 0.05,
        base.y + floatY + p.hoverAmount * 0.14,
        base.z + p.hoverAmount * 0.36
      );
      p.group.position.lerp(tmpTargetPos, snap ? 1 : Math.min(1, dt * 8));

      const s = targetScale * (1 + p.hoverAmount * 0.045);
      p.group.scale.setScalar(p.group.scale.x + (s - p.group.scale.x) * lerpK);

      const targetRotY = (isMobile ? 0 : p.desktopRotY) + pointer.x * 0.045 * (1 + p.hoverAmount);
      const targetRotX = -pointer.y * 0.04 - p.hoverAmount * 0.06;
      p.group.rotation.y += (targetRotY - p.group.rotation.y) * Math.min(1, dt * 8);
      p.group.rotation.x += (targetRotX - p.group.rotation.x) * Math.min(1, dt * 8);

      tmpColor.setHex(palette.surface);
      p.slabMat.color.lerp(tmpColor, colorLerp);
      p.slabMat.metalness = palette.metalness * 0.45;
      p.slabMat.roughness = palette.roughness;
      p.slabMat.iridescence = palette.iridescence * 0.35 + p.hoverAmount * 0.25;

      tmpColor.setHex(p.hoverAmount > 0.15 ? palette.accentHex : palette.wireColor);
      p.borderLoop.material.color.lerp(tmpColor, colorLerp);
      p.borderLoop.material.opacity = 0.24 + p.hoverAmount * 0.56;

      tmpColor.setHex(palette.accentSecondary);
      p.trimMat.color.lerp(tmpColor, colorLerp);
    }

    // View Archive pill button
    const targetBtnHover = hoveredArchive ? 1 : 0;
    archiveHoverAmount += (targetBtnHover - archiveHoverAmount) * Math.min(1, dt * 11);
    tmpTargetPos.set(0, (isMobile ? -3.62 : -2.72) + archiveHoverAmount * 0.06, 0.86 + archiveHoverAmount * 0.28);
    archiveBtnGroup.position.lerp(tmpTargetPos, snap ? 1 : Math.min(1, dt * 10));
    const btnS = (isMobile ? 0.82 : 1.0) * (1 + archiveHoverAmount * 0.055);
    archiveBtnGroup.scale.setScalar(btnS);
    archiveBtnGroup.rotation.x = -archiveHoverAmount * 0.08;
    tmpColor.setHex(palette.accentHex);
    btnSlabMat.color.lerp(tmpColor, colorLerp);
    btnSlabMat.iridescence = palette.iridescence * 0.4 + archiveHoverAmount * 0.35;

    // Gentle dust rotation
    dust.rotation.y = -time * 0.015;
    dust.position.y = Math.cos(time * 0.22) * 0.18;
  }

  function onPointerMove(hitObject: THREE.Object3D | null) {
    const meta = readHitMeta(hitObject);
    const nextPlaque = meta?.kind === 'plaque' ? meta.index : null;
    const nextArchive = meta?.kind === 'archive';

    if (nextPlaque !== hoveredPlaque || nextArchive !== hoveredArchive) {
      hoveredPlaque = nextPlaque;
      hoveredArchive = nextArchive;
      if (nextArchive) {
        callbacks.setHoverHint('Open Photography Archive');
      } else if (nextPlaque !== null) {
        const step = plaques[nextPlaque];
        callbacks.setHoverHint(`${step.number} · ${step.title} → Builds`);
      } else {
        callbacks.setHoverHint(null);
      }
    }
  }

  function onClick(hitObject: THREE.Object3D): boolean {
    const meta = readHitMeta(hitObject);
    if (meta?.kind === 'archive') {
      callbacks.navigateToChapter(2);
      return true;
    }
    if (meta?.kind === 'plaque') {
      callbacks.navigateToChapter(3);
      return true;
    }
    return false;
  }

  function onRefreshFonts() {
    applyDiscreteThemeTextures(lastPaletteRef);
  }

  function dispose() {
    disposeObjectTree(group);
  }

  return {
    id: 'manifesto',
    index: 1,
    group,
    interactables,
    update,
    onPointerMove,
    onClick,
    onRefreshFonts,
    dispose,
  };
}
