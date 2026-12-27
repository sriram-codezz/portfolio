import * as THREE from 'three';
import { SITE_CONFIG } from '../../data/portfolio';
import {
  createDustField,
  createRectBorderLoop,
  createRoundedSlabGeometry,
} from '../geometry';
import {
  createButtonTexture,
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

interface ContactButtonDef {
  id: string;
  label: string;
  hint: string;
  url?: string;
  action?: 'top';
  pos: [number, number, number];
  width: number;
  isPrimary?: boolean;
}

interface ContactButtonEntry {
  def: ContactButtonDef;
  pivot: THREE.Group;
  body: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
  face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  border: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  hoverAmount: number;
  pulseAmount: number;
}

interface ContactTheme {
  ink: string;
  muted: string;
  accent: string;
  btnBg: string;
  btnInk: string;
  btnBorder: string;
  btnPrimaryBg: string;
  btnPrimaryInk: string;
  btnPrimaryBorder: string;
  beaconColor: number;
}

function getThemeKey(palette: PaletteTokens, isIridescent: boolean): string {
  return `${palette.isDark ? 'd' : 'l'}:${isIridescent ? 'i' : 's'}`;
}

function getContactTheme(palette: PaletteTokens, isIridescent: boolean): ContactTheme {
  if (isIridescent) {
    return {
      ink: '#F8F7FF',
      muted: 'rgba(221, 214, 254, 0.8)',
      accent: '#67E8F9',
      btnBg: '#1c153a',
      btnInk: '#F8F7FF',
      btnBorder: 'rgba(103, 232, 249, 0.42)',
      btnPrimaryBg: '#67E8F9',
      btnPrimaryInk: '#090714',
      btnPrimaryBorder: 'rgba(103, 232, 249, 0.9)',
      beaconColor: 0x34d399,
    };
  }
  if (palette.isDark) {
    return {
      ink: '#F4F3EF',
      muted: 'rgba(212, 212, 220, 0.78)',
      accent: '#E6DCCB',
      btnBg: '#181a23',
      btnInk: '#F4F3EF',
      btnBorder: 'rgba(230, 220, 203, 0.28)',
      btnPrimaryBg: '#E6DCCB',
      btnPrimaryInk: '#111113',
      btnPrimaryBorder: 'rgba(230, 220, 203, 0.85)',
      beaconColor: 0x34d399,
    };
  }
  return {
    ink: '#111113',
    muted: 'rgba(56, 56, 62, 0.82)',
    accent: '#9B7A56',
    btnBg: '#F9F8F4',
    btnInk: '#111113',
    btnBorder: 'rgba(17, 17, 19, 0.22)',
    btnPrimaryBg: '#111113',
    btnPrimaryInk: '#F7F6F2',
    btnPrimaryBorder: 'rgba(17, 17, 19, 0.9)',
    beaconColor: 0x16a34a,
  };
}

function getSocialHref(label: string, fallback: string): string {
  const match = SITE_CONFIG.socials.find(
    (s) => s.label.toLowerCase() === label.toLowerCase()
  );
  return match?.href ?? fallback;
}

function findButtonIndex(obj: THREE.Object3D | null): number {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (typeof curr.userData.contactBtnIndex === 'number') {
      return curr.userData.contactBtnIndex;
    }
    curr = curr.parent;
  }
  return -1;
}

export function createContactChapter(callbacks: ChapterCallbacks): ChapterModule {
  const def = CHAPTERS[7];
  const group = new THREE.Group();
  group.name = 'chapter-contact';
  group.position.set(def.station[0], def.station[1], def.station[2]);

  const stageGroup = new THREE.Group();
  group.add(stageGroup);

  const initialPalette = def.palette;
  let lastThemeKey = getThemeKey(initialPalette, false);
  let lastPaletteRef = initialPalette;
  let lastIsIridescent = false;
  const initialTheme = getContactTheme(initialPalette, false);

  // Subtle ambient dust & framing concentric gallery rings
  const dust = createDustField(130, [19, 11, 14], initialPalette.particleColor, 0.055, 0.26, 707);
  stageGroup.add(dust);

  const ringMatOuter = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.16,
  });
  const ringMatInner = new THREE.MeshBasicMaterial({
    color: initialPalette.accentSecondary,
    transparent: true,
    opacity: 0.2,
  });

  const plinthRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(7.8, 0.015, 8, 128),
    ringMatOuter
  );
  plinthRingOuter.rotation.x = Math.PI / 2;
  plinthRingOuter.position.set(0, -2.72, 0.15);
  stageGroup.add(plinthRingOuter);

  const plinthRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(6.15, 0.012, 8, 128),
    ringMatInner
  );
  plinthRingInner.rotation.x = Math.PI / 2;
  plinthRingInner.position.set(0, -2.68, 0.15);
  stageGroup.add(plinthRingInner);

  // Eyebrow at top
  const eyebrowMesh = createTextPlane({
    text: '07 / CONTACT & LINKS',
    width: 5.0,
    canvasWidth: 1024,
    canvasHeight: 112,
    fontSize: 38,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialTheme.accent,
    align: 'center',
    letterSpacing: 8,
  });
  eyebrowMesh.position.set(0, 3.85, -0.35);
  stageGroup.add(eyebrowMesh);

  // Giant monumental `shree.` 3D wordmark floating right above the plinth
  const wordmarkGroup = new THREE.Group();
  wordmarkGroup.position.set(0, 2.02, -0.3);
  stageGroup.add(wordmarkGroup);

  const wordmarkShadow = createTextPlane({
    text: SITE_CONFIG.wordmark,
    width: 9.6,
    canvasWidth: 1600,
    canvasHeight: 520,
    fontSize: 390,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: initialTheme.muted,
    align: 'center',
    opacity: 0.14,
  });
  wordmarkShadow.position.set(0.08, -0.06, -0.38);
  wordmarkGroup.add(wordmarkShadow);

  const wordmarkMain = createTextPlane({
    text: SITE_CONFIG.wordmark,
    width: 9.6,
    canvasWidth: 1600,
    canvasHeight: 520,
    fontSize: 390,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: initialTheme.ink,
    align: 'center',
  });
  wordmarkMain.position.set(0, 0, 0);
  wordmarkGroup.add(wordmarkMain);

  // Sculptural Chawan stoneware / obsidian plinth slab
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, -1.32, 0.0);
  stageGroup.add(plinthGroup);

  const plinthW = 10.8;
  const plinthH = 2.48;
  const plinthDepth = 1.85;
  const plinthBevel = 0.065;
  const plinthGeo = createRoundedSlabGeometry(
    plinthW,
    plinthH,
    plinthDepth,
    0.26,
    plinthBevel
  );
  const plinthMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.surface,
    metalness: initialPalette.metalness,
    roughness: initialPalette.roughness,
    iridescence: initialPalette.iridescence,
    iridescenceIOR: 1.38,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
  });
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthGroup.add(plinthMesh);

  // Crisp metallic inlay rim across upper front face of plinth
  const trimMat = new THREE.MeshStandardMaterial({
    color: initialPalette.accentSecondary,
    emissive: initialPalette.accentSecondary,
    emissiveIntensity: 0.16,
    metalness: 0.85,
    roughness: 0.22,
  });
  const upperTrim = new THREE.Mesh(new THREE.BoxGeometry(plinthW * 0.94, 0.024, 0.03), trimMat);
  upperTrim.position.set(0, plinthH / 2 + plinthBevel - 0.06, plinthDepth / 2 + plinthBevel + 0.008);
  plinthGroup.add(upperTrim);

  // Signature / copyright baked onto the bottom front edge of the plinth
  const signaturePlane = createTextPlane({
    text: `${SITE_CONFIG.name} · © 2026`,
    width: 5.2,
    canvasWidth: 1200,
    canvasHeight: 96,
    fontSize: 34,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialTheme.muted,
    align: 'center',
    letterSpacing: 6,
  });
  signaturePlane.position.set(0, -1.02, plinthDepth / 2 + plinthBevel + 0.012);
  plinthGroup.add(signaturePlane);

  // Availability beacon & status readout above the plinth
  const statusGroup = new THREE.Group();
  statusGroup.position.set(0, 0.56, 1.05);
  stageGroup.add(statusGroup);

  const beaconMat = new THREE.MeshBasicMaterial({
    color: initialTheme.beaconColor,
  });
  const beaconDot = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 20), beaconMat);
  beaconDot.position.set(-2.82, 0.16, 0.02);
  statusGroup.add(beaconDot);

  const beaconRingMat = new THREE.MeshBasicMaterial({
    color: initialTheme.beaconColor,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
  });
  const beaconRing = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 32), beaconRingMat);
  beaconRing.position.set(-2.82, 0.16, 0.02);
  statusGroup.add(beaconRing);

  const availabilityMesh = createTextPlane({
    text: SITE_CONFIG.availability,
    width: 5.75,
    canvasWidth: 1200,
    canvasHeight: 100,
    fontSize: 40,
    fontFamily: 'sans',
    fontWeight: 500,
    color: initialTheme.ink,
    align: 'left',
  });
  availabilityMesh.position.set(0.24, 0.16, 0);
  statusGroup.add(availabilityMesh);

  const locationMesh = createTextPlane({
    text: `${SITE_CONFIG.location} · ${SITE_CONFIG.coordinates}`,
    width: 6.4,
    canvasWidth: 1200,
    canvasHeight: 92,
    fontSize: 32,
    fontFamily: 'mono',
    fontWeight: 400,
    color: initialTheme.muted,
    align: 'center',
    letterSpacing: 3,
  });
  locationMesh.position.set(0, -0.22, 0);
  statusGroup.add(locationMesh);

  // Tactile clickable 3D link plaques mounted cleanly in front of the plinth face
  const buttonDefs: ContactButtonDef[] = [
    {
      id: 'email',
      label: 'Email ↗',
      hint: `Email · ${SITE_CONFIG.email}`,
      url: `mailto:${SITE_CONFIG.email}`,
      pos: [-2.85, -0.68, 1.18],
      width: 2.55,
      isPrimary: true,
    },
    {
      id: 'github',
      label: 'GitHub ↗',
      hint: 'Open GitHub Profile ↗',
      url: getSocialHref('GitHub', 'https://github.com/sriram-codezz'),
      pos: [0, -0.68, 1.18],
      width: 2.55,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn ↗',
      hint: 'Open LinkedIn Profile ↗',
      url: getSocialHref('LinkedIn', 'https://www.linkedin.com/in/sriram-kumar-1178a7454'),
      pos: [2.85, -0.68, 1.18],
      width: 2.55,
    },
    {
      id: 'velora',
      label: 'Velora ↗',
      hint: 'Launch Velora Cloud IDE ↗',
      url: getSocialHref('Velora', 'https://velora-ide.vercel.app/'),
      pos: [-2.85, -1.52, 1.18],
      width: 2.55,
    },
    {
      id: 'photos',
      label: 'Photos Drive ↗',
      hint: 'Open Full Photography Drive ↗',
      url: SITE_CONFIG.drivePhotosUrl,
      pos: [0, -1.52, 1.18],
      width: 2.7,
    },
    {
      id: 'resume',
      label: 'Résumé PDF ↗',
      hint: 'Open Résumé PDF ↗',
      url: SITE_CONFIG.resumeUrl,
      pos: [2.85, -1.52, 1.18],
      width: 2.55,
    },
    {
      id: 'top',
      label: 'Back to Top ↑',
      hint: 'Return to Introduction ↑',
      action: 'top',
      pos: [0, -3.15, 1.28],
      width: 2.85,
      isPrimary: true,
    },
  ];

  const btnH = 0.62;
  const btnDepth = 0.1;
  const btnBevel = 0.02;
  const buttonEntries: ContactButtonEntry[] = [];
  const interactables: THREE.Object3D[] = [];

  function buildBtnTexture(bDef: ContactButtonDef, theme: ContactTheme): THREE.CanvasTexture {
    return createButtonTexture({
      label: bDef.label,
      bgColor: bDef.isPrimary ? theme.btnPrimaryBg : theme.btnBg,
      inkColor: bDef.isPrimary ? theme.btnPrimaryInk : theme.btnInk,
      borderColor: bDef.isPrimary ? theme.btnPrimaryBorder : theme.btnBorder,
      widthPx: 540,
      heightPx: 132,
    });
  }

  buttonDefs.forEach((bDef, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(bDef.pos[0], bDef.pos[1], bDef.pos[2]);
    stageGroup.add(pivot);

    const bodyGeo = createRoundedSlabGeometry(
      bDef.width - 0.04,
      btnH - 0.04,
      btnDepth,
      (btnH - 0.04) / 2,
      btnBevel
    );
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bDef.isPrimary ? initialPalette.inkHex : initialPalette.surface,
      metalness: initialPalette.metalness * 0.6,
      roughness: 0.3,
      iridescence: initialPalette.iridescence * 0.6,
      clearcoat: 0.35,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.userData.contactBtnIndex = idx;
    pivot.add(body);

    const faceMat = new THREE.MeshBasicMaterial({
      map: buildBtnTexture(bDef, initialTheme),
      transparent: true,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(bDef.width, btnH), faceMat);
    face.position.set(0, 0, btnDepth / 2 + btnBevel + 0.008);
    face.userData.contactBtnIndex = idx;
    pivot.add(face);

    const border = createRectBorderLoop(
      bDef.width + 0.04,
      btnH + 0.04,
      initialPalette.accentHex,
      0.0,
      btnDepth / 2 + btnBevel + 0.012
    );
    pivot.add(border);

    interactables.push(body, face);
    buttonEntries.push({
      def: bDef,
      pivot,
      body,
      face,
      border,
      hoverAmount: 0,
      pulseAmount: 0,
    });
  });

  // Subtle floor shadow disc under plinth
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b0b0e,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(6.8, 64), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(0, -2.78, 0.1);
  stageGroup.add(shadowDisc);

  let hoveredIndex = -1;

  function refreshTextures(palette: PaletteTokens, isIridescent: boolean) {
    const theme = getContactTheme(palette, isIridescent);
    updateTextPlane(eyebrowMesh, { color: theme.accent });
    updateTextPlane(wordmarkMain, { color: theme.ink });
    updateTextPlane(wordmarkShadow, { color: theme.muted });
    updateTextPlane(availabilityMesh, { color: theme.ink });
    updateTextPlane(locationMesh, { color: theme.muted });
    updateTextPlane(signaturePlane, { color: theme.muted });

    beaconMat.color.setHex(theme.beaconColor);
    beaconRingMat.color.setHex(theme.beaconColor);

    buttonEntries.forEach((entry) => {
      const oldMap = entry.face.material.map;
      entry.face.material.map = buildBtnTexture(entry.def, theme);
      entry.face.material.needsUpdate = true;
      oldMap?.dispose();
    });
  }

  return {
    id: 'contact',
    index: 7,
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
      const targetScale = isMobile ? 0.56 : 1.0;
      const nextScale = stageGroup.scale.x + (targetScale - stageGroup.scale.x) * damp;
      stageGroup.scale.setScalar(nextScale);

      // Atmospheric rings & dust
      ringMatOuter.color.setHex(palette.wireColor);
      ringMatOuter.opacity = (palette.isDark ? 0.22 : 0.14) * proximity;
      ringMatInner.color.setHex(isIridescent ? palette.accentSecondary : palette.accentHex);
      ringMatInner.opacity = (palette.isDark ? 0.26 : 0.18) * proximity;
      plinthRingOuter.rotation.z = time * 0.04;
      plinthRingInner.rotation.z = -time * 0.06;

      shadowMat.opacity = (palette.isDark ? 0.36 : 0.12) * proximity;

      dust.material.color.setHex(palette.particleColor);
      dust.material.opacity = (palette.isDark ? 0.34 : 0.18) * proximity;
      dust.rotation.y = time * 0.025;

      // Monumental wordmark subtle tilt & float
      wordmarkGroup.position.y = 2.02 + Math.sin(time * 0.62) * 0.08;
      wordmarkGroup.rotation.y = pointer.x * 0.07;
      wordmarkGroup.rotation.x = -pointer.y * 0.045;
      wordmarkShadow.position.x = 0.08 - pointer.x * 0.18;
      wordmarkShadow.position.y = -0.06 + pointer.y * 0.1;

      eyebrowMesh.position.x = pointer.x * -0.18;

      // Tactile stoneware/obsidian plinth subtly tilts & shifts sheen with pointer
      plinthGroup.rotation.y = pointer.x * 0.055;
      plinthGroup.rotation.x = -pointer.y * 0.035;
      plinthMat.color.setHex(palette.surface);
      plinthMat.metalness = palette.metalness;
      plinthMat.roughness = palette.roughness;
      plinthMat.iridescence = palette.iridescence;

      trimMat.color.setHex(isIridescent ? palette.accentHex : palette.accentSecondary);
      trimMat.emissive.setHex(isIridescent ? palette.accentHex : palette.accentSecondary);
      trimMat.emissiveIntensity = isIridescent ? 0.55 : 0.18;

      // Live pulsing availability beacon
      const pulsePhase = (time * 0.9) % 1;
      const dotScale = 0.94 + Math.sin(time * 2.8) * 0.08;
      beaconDot.scale.setScalar(dotScale);
      beaconRing.scale.setScalar(0.85 + pulsePhase * 1.45);
      beaconRingMat.opacity = (1 - pulsePhase) * 0.65;

      // Tactile link buttons hover lift & scale spring
      buttonEntries.forEach((entry, idx) => {
        const isHovered = idx === hoveredIndex;
        entry.hoverAmount += ((isHovered ? 1 : 0) - entry.hoverAmount) * damp;
        entry.pulseAmount = Math.max(0, entry.pulseAmount - dt * 2.6);

        const lift = entry.hoverAmount * 0.09 + Math.sin(entry.pulseAmount * Math.PI) * 0.05;
        entry.pivot.position.y = entry.def.pos[1] + lift;
        entry.pivot.position.z = entry.def.pos[2] + entry.hoverAmount * 0.24;
        entry.pivot.scale.setScalar(1 + entry.hoverAmount * 0.055);
        entry.pivot.rotation.x = -entry.hoverAmount * 0.04;

        entry.body.material.color.setHex(
          entry.def.isPrimary ? palette.accentHex : palette.surface
        );
        entry.body.material.metalness = palette.metalness * 0.55;
        entry.body.material.iridescence = Math.min(1, palette.iridescence * 0.6 + entry.hoverAmount * 0.2);

        entry.border.material.color.setHex(
          isIridescent ? palette.accentSecondary : palette.accentHex
        );
        entry.border.material.opacity = entry.hoverAmount * 0.55;
      });
    },

    onPointerMove(hitObject) {
      const nextIdx = findButtonIndex(hitObject);
      if (nextIdx !== hoveredIndex) {
        hoveredIndex = nextIdx;
        callbacks.setHoverHint(nextIdx >= 0 ? buttonEntries[nextIdx].def.hint : null);
      }
    },

    onClick(hitObject) {
      const idx = findButtonIndex(hitObject);
      if (idx < 0) return false;

      const entry = buttonEntries[idx];
      entry.pulseAmount = 1.0;

      if (entry.def.action === 'top') {
        callbacks.navigateToChapter(0);
      } else if (entry.def.url) {
        callbacks.openExternalUrl(entry.def.url);
      }
      return true;
    },

    onRefreshFonts() {
      refreshTextures(lastPaletteRef, lastIsIridescent);
    },

    dispose() {
      disposeObjectTree(group);
    },
  };
}
