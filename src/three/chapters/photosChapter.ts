import * as THREE from 'three';
import { LAB_ITEMS, SITE_CONFIG } from '../../data/portfolio';
import type { LabItem } from '../../types/portfolio';
import {
  createDustField,
  createRectBorderLoop,
  createRoundedRectShape,
  createRoundedSlabGeometry,
} from '../geometry';
import {
  createButtonTexture,
  createPlaqueTexture,
  createTextPlane,
  disposeObjectTree,
  loadCoverTexture,
  updateTextPlane,
} from '../textures';
import { CHAPTERS } from '../theme';
import type {
  ChapterCallbacks,
  ChapterInspectPose,
  ChapterModule,
  ChapterUpdateParams,
  InspectTarget,
  PaletteTokens,
} from '../types';

const CAROUSEL_RADIUS = 5.65;
const CAROUSEL_Y = -0.22;
const INSPECT_PULL_Z = 0.72;
const HOVER_PULL_Z = 0.32;
const BEZEL_DEPTH = 0.085;
const BEZEL_BEVEL = 0.022;
const BEZEL_FRONT_Z = BEZEL_DEPTH / 2 + BEZEL_BEVEL;

const PLAQUE_W = 1.94;
const PLAQUE_H = 2.46;
const PLAQUE_GAP = 0.34;
const PLAQUE_DEPTH = 0.07;
const PLAQUE_BEVEL = 0.018;
const PLAQUE_FRONT_Z = PLAQUE_DEPTH / 2 + PLAQUE_BEVEL;

const TWO_PI = Math.PI * 2;
const STEP_ANGLE = TWO_PI / LAB_ITEMS.length;

interface FrameDimensions {
  frameAspect: number;
  photoW: number;
  photoH: number;
  bezelW: number;
  bezelH: number;
  inspectDistDesktop: number;
  inspectDistMobile: number;
}

/**
 * Picks cohesive museum-grade frame proportions matching each photograph's natural orientation
 * so landscape shot-08 (1.777) and tall shot-09 (0.45) never suffer destructive cropping.
 */
function getFrameDimensions(photo: LabItem): FrameDimensions {
  if (photo.id === 'shot-08') {
    // Landscape cat portrait (1400x788)
    const photoW = 2.46;
    const photoH = 1.52;
    return {
      frameAspect: photoW / photoH,
      photoW,
      photoH,
      bezelW: photoW + 0.24,
      bezelH: photoH + 0.30,
      inspectDistDesktop: 5.65,
      inspectDistMobile: 3.9,
    };
  }
  if (photo.id === 'shot-09') {
    // Tall botanical frame (630x1400)
    const photoW = 1.58;
    const photoH = 2.62;
    return {
      frameAspect: photoW / photoH,
      photoW,
      photoH,
      bezelW: photoW + 0.24,
      bezelH: photoH + 0.30,
      inspectDistDesktop: 5.85,
      inspectDistMobile: 4.35,
    };
  }
  // Standard editorial portrait (0.677 - 0.800 natural aspect)
  const photoW = 1.82;
  const photoH = 2.42;
  return {
    frameAspect: photoW / photoH,
    photoW,
    photoH,
    bezelW: photoW + 0.24,
    bezelH: photoH + 0.30,
    inspectDistDesktop: 5.45,
    inspectDistMobile: 4.15,
  };
}

function shortestAngleDelta(from: number, to: number): number {
  let diff = (to - from) % TWO_PI;
  if (diff > Math.PI) diff -= TWO_PI;
  if (diff < -Math.PI) diff += TWO_PI;
  return diff;
}

function createHorizontalRingLoop(
  radius: number,
  segments: number,
  color: number,
  opacity: number,
  y: number
): THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial> {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * TWO_PI;
    pts.push(new THREE.Vector3(Math.sin(a) * radius, y, Math.cos(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  return new THREE.LineLoop(geo, mat);
}

function createRadialTicks(
  radius: number,
  count: number,
  tickLen: number,
  color: number,
  opacity: number,
  y: number
): THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial> {
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TWO_PI;
    const isMajor = i % 4 === 0;
    const len = isMajor ? tickLen * 1.65 : tickLen;
    const r0 = radius;
    const r1 = radius + len;
    const sx = Math.sin(a);
    const cz = Math.cos(a);
    positions[i * 6] = sx * r0;
    positions[i * 6 + 1] = y;
    positions[i * 6 + 2] = cz * r0;
    positions[i * 6 + 3] = sx * r1;
    positions[i * 6 + 4] = y;
    positions[i * 6 + 5] = cz * r1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  return new THREE.LineSegments(geo, mat);
}

function buildPlaqueTextureForPhoto(photo: LabItem, palette: PaletteTokens): THREE.CanvasTexture {
  const isDark = palette.isDark;
  return createPlaqueTexture({
    eyebrow: `${photo.index} / ${photo.tag.toUpperCase()} · ${photo.year}`,
    title: photo.title,
    subtitle: photo.subtitle,
    body: photo.description,
    tags: photo.tools,
    footerLeft: `FRAME ${photo.index} OF ${String(LAB_ITEMS.length).padStart(2, '0')}`,
    footerRight: 'SALEM · 11.66° N',
    accent: isDark ? palette.accent : '#8F6F4C',
    bgColor: isDark ? 'rgba(16, 17, 23, 0.96)' : 'rgba(248, 246, 241, 0.96)',
    borderColor: isDark ? 'rgba(244, 243, 239, 0.22)' : 'rgba(17, 17, 19, 0.18)',
    inkColor: isDark ? '#F4F3EF' : '#111113',
    mutedColor: isDark ? 'rgba(244, 243, 239, 0.68)' : 'rgba(17, 17, 19, 0.66)',
    widthPx: 760,
    heightPx: 960,
    titleSize: 70,
    bodySize: 28,
    radius: 30,
    titleItalic: true,
    align: 'left',
  });
}

function buildDriveButtonTexture(palette: PaletteTokens): THREE.CanvasTexture {
  const isDark = palette.isDark;
  return createButtonTexture({
    label: 'Full Drive Archive ↗',
    bgColor: isDark ? 'rgba(24, 25, 34, 0.92)' : 'rgba(17, 17, 19, 0.92)',
    inkColor: isDark ? '#F4F3EF' : '#F7F6F2',
    borderColor: isDark ? 'rgba(230, 220, 203, 0.34)' : 'rgba(17, 17, 19, 0.28)',
    widthPx: 680,
    heightPx: 120,
  });
}

function resolveInteractTarget(obj: THREE.Object3D): {
  kind: 'photo' | 'drive-button' | null;
  photoIndex: number;
} {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const kind = curr.userData.__photosInteractKind as 'photo' | 'drive-button' | undefined;
    if (kind === 'photo') {
      return { kind: 'photo', photoIndex: (curr.userData.__photoIndex as number) ?? -1 };
    }
    if (kind === 'drive-button') {
      return { kind: 'drive-button', photoIndex: -1 };
    }
    curr = curr.parent;
  }
  return { kind: null, photoIndex: -1 };
}

interface PhotoFrameEntry {
  index: number;
  photo: LabItem;
  dims: FrameDimensions;
  baseAngle: number;
  anchor: THREE.Group;
  frameRoot: THREE.Group;
  bezelMesh: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshPhysicalMaterial>;
  matBacking: THREE.MeshBasicMaterial;
  photoMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  borderLoop: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  rearCoverMat: THREE.MeshBasicMaterial;
  backStripMat: THREE.MeshBasicMaterial;
  labelMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  pullOffset: number;
  scaleValue: number;
  tiltX: number;
  tiltY: number;
  dimFactor: number;
}

export function createPhotosChapter(callbacks: ChapterCallbacks): ChapterModule {
  const def = CHAPTERS[2];
  const group = new THREE.Group();
  group.name = 'chapter-photos';
  group.position.set(def.station[0], def.station[1], def.station[2]);

  const interactables: THREE.Object3D[] = [];
  const tmpColor = new THREE.Color();
  const tmpAccent = new THREE.Color();
  const tmpLocalCam = new THREE.Vector3();
  const tmpLocalLook = new THREE.Vector3();

  // State
  let currentRotation = 0;
  let targetRotation = 0;
  let dragVelocity = 0;
  let idleTime = 0;
  let hoveredIndex = -1;
  let hoveredDrive = false;
  let activeInspectIndex = -1;
  let lastPlaqueIndex = 0;
  let plaquePhotoId: string | null = null;
  let plaqueOpacity = 0;
  let plaqueSlide = 0.28;
  let lastIsDark: boolean | null = null;
  let lastPalette: PaletteTokens = def.palette;
  let lastIsMobile = false;
  let lastHoverHint: string | null = null;

  // Ambient dust field
  const dust = createDustField(150, [20, 12, 18], def.palette.particleColor, 0.055, 0.36, 202);
  group.add(dust);

  // Subtle architectural base disc under the turntable
  const floorDiscGeo = new THREE.CylinderGeometry(CAROUSEL_RADIUS + 1.15, CAROUSEL_RADIUS + 1.35, 0.06, 72);
  const floorDiscMat = new THREE.MeshPhysicalMaterial({
    color: def.palette.surface,
    metalness: 0.45,
    roughness: 0.65,
    transparent: true,
    opacity: 0.32,
  });
  const floorDisc = new THREE.Mesh(floorDiscGeo, floorDiscMat);
  floorDisc.position.set(0, CAROUSEL_Y - 2.18, 0);
  group.add(floorDisc);

  // Delicate inner meridian cylinder wireframe defining the drum volume
  const coreCylGeo = new THREE.CylinderGeometry(2.55, 2.55, 3.6, 28, 3, true);
  const coreCylMat = new THREE.MeshBasicMaterial({
    color: def.palette.wireColor,
    wireframe: true,
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
  });
  const coreCyl = new THREE.Mesh(coreCylGeo, coreCylMat);
  coreCyl.position.set(0, CAROUSEL_Y, 0);
  group.add(coreCyl);

  // Header floating cleanly above the cylindrical arc
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, 3.05, 1.25);
  group.add(headerGroup);

  const eyebrowMesh = createTextPlane({
    text: '02 / VISUAL ARCHIVE',
    width: 4.4,
    canvasWidth: 1024,
    fontSize: 38,
    fontFamily: 'mono',
    fontWeight: 500,
    letterSpacing: 8,
    color: def.palette.accent,
    align: 'center',
    opacity: 0.92,
  });
  eyebrowMesh.position.set(0, 0.78, 0);
  headerGroup.add(eyebrowMesh);

  const titleMesh = createTextPlane({
    text: 'Photography & Light',
    width: 7.4,
    canvasWidth: 1400,
    fontSize: 132,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: def.palette.ink,
    align: 'center',
    opacity: 0.98,
  });
  titleMesh.position.set(0, 0.08, 0);
  headerGroup.add(titleMesh);

  const subtitleMesh = createTextPlane({
    text: `${LAB_ITEMS.length} Original Frames  ·  Drag to orbit  ·  Click to inspect`,
    width: 6.4,
    canvasWidth: 1400,
    fontSize: 34,
    fontFamily: 'mono',
    fontWeight: 400,
    letterSpacing: 2.4,
    color: def.palette.inkMuted,
    align: 'center',
    opacity: 0.85,
  });
  subtitleMesh.position.set(0, -0.64, 0);
  headerGroup.add(subtitleMesh);

  // Clickable 3D Pill Button: Full Drive Archive ↗
  const driveBtnGroup = new THREE.Group();
  driveBtnGroup.position.set(0, -2.62, 2.85);
  driveBtnGroup.rotation.x = -0.05;
  group.add(driveBtnGroup);

  const driveBtnSlabGeo = createRoundedSlabGeometry(3.16, 0.56, 0.065, 0.28, 0.018);
  const driveBtnSlabMat = new THREE.MeshPhysicalMaterial({
    color: def.palette.surface,
    metalness: 0.55,
    roughness: 0.28,
    transparent: true,
    opacity: 0.96,
  });
  const driveBtnSlab = new THREE.Mesh(driveBtnSlabGeo, driveBtnSlabMat);
  driveBtnSlab.userData.__photosInteractKind = 'drive-button';
  driveBtnGroup.add(driveBtnSlab);
  interactables.push(driveBtnSlab);

  let driveBtnTex = buildDriveButtonTexture(def.palette);
  const driveBtnFaceGeo = new THREE.PlaneGeometry(3.04, 0.50);
  const driveBtnFaceMat = new THREE.MeshBasicMaterial({
    map: driveBtnTex,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
  });
  const driveBtnFace = new THREE.Mesh(driveBtnFaceGeo, driveBtnFaceMat);
  driveBtnFace.position.z = 0.065 / 2 + 0.018 + 0.008;
  driveBtnFace.userData.__photosInteractKind = 'drive-button';
  driveBtnGroup.add(driveBtnFace);
  interactables.push(driveBtnFace);

  let driveBtnLift = 0;
  let driveBtnScale = 1;

  // Carousel Pivot + Leica-style Hairline Track Rings
  const carouselPivot = new THREE.Group();
  carouselPivot.position.set(0, CAROUSEL_Y, 0);
  group.add(carouselPivot);

  const upperRingOuter = createHorizontalRingLoop(CAROUSEL_RADIUS + 0.28, 96, def.palette.wireColor, 0.34, 1.56);
  const upperRingInner = createHorizontalRingLoop(CAROUSEL_RADIUS - 0.14, 96, def.palette.wireColor, 0.18, 1.56);
  const lowerRingOuter = createHorizontalRingLoop(CAROUSEL_RADIUS + 0.28, 96, def.palette.wireColor, 0.34, -1.94);
  const lowerRingInner = createHorizontalRingLoop(CAROUSEL_RADIUS - 0.14, 96, def.palette.wireColor, 0.18, -1.94);
  const lowerTicks = createRadialTicks(CAROUSEL_RADIUS + 0.28, 44, 0.14, def.palette.wireColor, 0.28, -1.94);
  const upperTicks = createRadialTicks(CAROUSEL_RADIUS + 0.28, 44, 0.10, def.palette.wireColor, 0.20, 1.56);
  carouselPivot.add(
    upperRingOuter,
    upperRingInner,
    lowerRingOuter,
    lowerRingInner,
    lowerTicks,
    upperTicks
  );

  // Subtle floor concentric ring beneath turntable
  const floorRing = createHorizontalRingLoop(CAROUSEL_RADIUS + 1.15, 96, def.palette.wireColor, 0.22, -2.14);
  carouselPivot.add(floorRing);

  // Build all 11 framed photographs around the cylindrical arc
  const frames: PhotoFrameEntry[] = [];

  LAB_ITEMS.forEach((photo, index) => {
    const dims = getFrameDimensions(photo);
    const baseAngle = index * STEP_ANGLE;

    const anchor = new THREE.Group();
    anchor.rotation.y = baseAngle;
    carouselPivot.add(anchor);

    const frameRoot = new THREE.Group();
    frameRoot.position.set(0, 0, CAROUSEL_RADIUS);
    anchor.add(frameRoot);

    // Chawan-style rounded bezel slab
    const bezelGeo = createRoundedSlabGeometry(
      dims.bezelW,
      dims.bezelH,
      BEZEL_DEPTH,
      0.068,
      BEZEL_BEVEL
    );
    const bezelMat = new THREE.MeshPhysicalMaterial({
      color: def.palette.surface,
      metalness: def.palette.metalness,
      roughness: def.palette.roughness,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
      transparent: false,
      depthWrite: true,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.userData.__photosInteractKind = 'photo';
    bezelMesh.userData.__photoIndex = index;
    frameRoot.add(bezelMesh);
    interactables.push(bezelMesh);

    // Subtle opaque passe-partout backing behind the photograph
    const backingGeo = new THREE.PlaneGeometry(dims.photoW + 0.08, dims.photoH + 0.08);
    const matBacking = new THREE.MeshBasicMaterial({
      color: def.palette.surfaceAlt,
      transparent: false,
      depthWrite: true,
      side: THREE.FrontSide,
    });
    const backingMesh = new THREE.Mesh(backingGeo, matBacking);
    backingMesh.position.z = BEZEL_FRONT_Z + 0.005;
    frameRoot.add(backingMesh);

    // Cover-cropped photograph texture (never stretched!)
    const { texture } = loadCoverTexture(
      photo.image,
      dims.frameAspect,
      photo.title,
      def.palette.accent
    );
    const photoGeo = new THREE.PlaneGeometry(dims.photoW, dims.photoH);
    const photoMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: false,
      depthWrite: true,
      side: THREE.FrontSide,
    });
    const photoMesh = new THREE.Mesh(photoGeo, photoMat);
    photoMesh.position.z = BEZEL_FRONT_Z + 0.013;
    photoMesh.userData.__photosInteractKind = 'photo';
    photoMesh.userData.__photoIndex = index;
    frameRoot.add(photoMesh);
    interactables.push(photoMesh);

    // Crisp hairline frame border
    const borderLoop = createRectBorderLoop(
      dims.photoW + 0.08,
      dims.photoH + 0.08,
      def.palette.wireColor,
      0.42,
      BEZEL_FRONT_Z + 0.022
    );
    frameRoot.add(borderLoop);

    // Solid opaque rounded rear cover plate occluding front layers when viewed from behind
    const rearCoverGeo = new THREE.ShapeGeometry(
      createRoundedRectShape(dims.bezelW - 0.04, dims.bezelH - 0.04, 0.056),
      12
    );
    const rearCoverMat = new THREE.MeshBasicMaterial({
      color: def.palette.surfaceAlt,
      transparent: false,
      depthWrite: true,
      side: THREE.FrontSide,
    });
    const rearCover = new THREE.Mesh(rearCoverGeo, rearCoverMat);
    rearCover.rotation.y = Math.PI;
    rearCover.position.set(0, 0, -(BEZEL_FRONT_Z + 0.002));
    frameRoot.add(rearCover);

    // Clean architectural backplate strip so rear-arc silhouettes feel crafted
    const backStripGeo = new THREE.PlaneGeometry(dims.bezelW * 0.62, 0.045);
    const backStripMat = new THREE.MeshBasicMaterial({
      color: def.palette.wireColor,
      transparent: true,
      opacity: 0.34,
      side: THREE.FrontSide,
    });
    const backStrip = new THREE.Mesh(backStripGeo, backStripMat);
    backStrip.rotation.y = Math.PI;
    backStrip.position.set(0, -dims.bezelH * 0.28, -(BEZEL_FRONT_Z + 0.008));
    frameRoot.add(backStrip);

    // Small crisp index label beneath each frame (FrontSide only so rear frames never show mirrored text)
    const labelMesh = createTextPlane({
      text: `${photo.index} · ${photo.title.toUpperCase()}`,
      width: Math.max(dims.bezelW, 1.98),
      canvasWidth: 768,
      fontSize: 34,
      fontFamily: 'mono',
      fontWeight: 500,
      letterSpacing: 3,
      color: def.palette.inkMuted,
      align: 'center',
      opacity: 0.85,
    });
    labelMesh.material.side = THREE.FrontSide;
    labelMesh.position.set(0, -dims.bezelH / 2 - 0.22, BEZEL_FRONT_Z + 0.012);
    frameRoot.add(labelMesh);

    frames.push({
      index,
      photo,
      dims,
      baseAngle,
      anchor,
      frameRoot,
      bezelMesh,
      matBacking,
      photoMesh,
      borderLoop,
      rearCoverMat,
      backStripMat,
      labelMesh,
      pullOffset: 0,
      scaleValue: 1,
      tiltX: 0,
      tiltY: 0,
      dimFactor: 1,
    });
  });

  // Sleek 3D Inspect Caption Plaque (lives in group space beside front-center frame)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.visible = false;
  group.add(plaqueGroup);

  const plaqueSlabGeo = createRoundedSlabGeometry(PLAQUE_W, PLAQUE_H, PLAQUE_DEPTH, 0.08, PLAQUE_BEVEL);
  const plaqueSlabMat = new THREE.MeshPhysicalMaterial({
    color: def.palette.surface,
    metalness: 0.55,
    roughness: 0.30,
    clearcoat: 0.28,
    transparent: true,
    opacity: 0,
  });
  const plaqueSlab = new THREE.Mesh(plaqueSlabGeo, plaqueSlabMat);
  plaqueGroup.add(plaqueSlab);

  let plaqueTex = buildPlaqueTextureForPhoto(LAB_ITEMS[0], def.palette);
  const plaqueFaceGeo = new THREE.PlaneGeometry(PLAQUE_W - 0.04, PLAQUE_H - 0.04);
  const plaqueFaceMat = new THREE.MeshBasicMaterial({
    map: plaqueTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const plaqueFace = new THREE.Mesh(plaqueFaceGeo, plaqueFaceMat);
  plaqueFace.position.z = PLAQUE_FRONT_Z + 0.008;
  plaqueGroup.add(plaqueFace);

  const plaqueBorder = createRectBorderLoop(
    PLAQUE_W + 0.02,
    PLAQUE_H + 0.02,
    def.palette.accentHex,
    0,
    PLAQUE_FRONT_Z + 0.015
  );
  plaqueGroup.add(plaqueBorder);

  function setHoverHintSafe(hint: string | null) {
    if (hint !== lastHoverHint) {
      lastHoverHint = hint;
      callbacks.setHoverHint(hint);
    }
  }

  function refreshPlaqueTexture(photo: LabItem, palette: PaletteTokens) {
    const nextTex = buildPlaqueTextureForPhoto(photo, palette);
    const oldTex = plaqueTex;
    plaqueTex = nextTex;
    plaqueFaceMat.map = nextTex;
    plaqueFaceMat.needsUpdate = true;
    oldTex.dispose();
    plaquePhotoId = photo.id;
  }

  function applyThemeTextures(palette: PaletteTokens) {
    const accentCss = palette.isDark ? palette.accent : '#8F6F4C';
    updateTextPlane(eyebrowMesh, { color: accentCss });
    updateTextPlane(titleMesh, { color: palette.ink });
    updateTextPlane(subtitleMesh, { color: palette.inkMuted });

    for (const f of frames) {
      updateTextPlane(f.labelMesh, { color: palette.inkMuted });
    }

    const nextBtnTex = buildDriveButtonTexture(palette);
    const oldBtnTex = driveBtnTex;
    driveBtnTex = nextBtnTex;
    driveBtnFaceMat.map = nextBtnTex;
    driveBtnFaceMat.needsUpdate = true;
    oldBtnTex.dispose();

    const activePhoto = activeInspectIndex >= 0 ? LAB_ITEMS[activeInspectIndex] : LAB_ITEMS[0];
    refreshPlaqueTexture(activePhoto, palette);
  }

  function findPhotoIndex(target: NonNullable<InspectTarget>): number {
    if (target.kind !== 'photo') return -1;
    const byId = LAB_ITEMS.findIndex((p) => p.id === target.photo.id);
    if (byId >= 0) return byId;
    if (target.index >= 0 && target.index < LAB_ITEMS.length) return target.index;
    return -1;
  }

  function getInspectPose(target: NonNullable<InspectTarget>): ChapterInspectPose | null {
    const idx = findPhotoIndex(target);
    if (idx < 0) return null;

    const frame = frames[idx];
    const frontZ = CAROUSEL_RADIUS + INSPECT_PULL_Z;

    // Orient carousel smoothly so the inspected frame glides dead-center at angle 0 (+Z)
    targetRotation = currentRotation + shortestAngleDelta(currentRotation, -frame.baseAngle);
    dragVelocity = 0;

    if (lastIsMobile) {
      const mobileScale = 0.72;
      const plaqueH = PLAQUE_H * mobileScale;
      const plaqueY = CAROUSEL_Y - frame.dims.bezelH / 2 - 0.22 - plaqueH / 2;
      const topEdge = CAROUSEL_Y + frame.dims.bezelH / 2;
      const bottomEdge = plaqueY - plaqueH / 2;
      const midY = (topEdge + bottomEdge) / 2;

      tmpLocalLook.set(0, midY, frontZ);
      tmpLocalCam.set(0, midY + 0.08, frontZ + frame.dims.inspectDistMobile);
    } else {
      const plaqueX = frame.dims.bezelW / 2 + PLAQUE_GAP + PLAQUE_W / 2;
      const leftEdge = -frame.dims.bezelW / 2;
      const rightEdge = plaqueX + PLAQUE_W / 2;
      const midX = (leftEdge + rightEdge) / 2;

      tmpLocalLook.set(midX, CAROUSEL_Y - 0.04, frontZ);
      tmpLocalCam.set(midX, CAROUSEL_Y + 0.06, frontZ + frame.dims.inspectDistDesktop);
    }

    group.updateWorldMatrix(true, false);
    const cameraPos = group.localToWorld(tmpLocalCam.clone());
    const lookAt = group.localToWorld(tmpLocalLook.clone());
    return { cameraPos, lookAt };
  }

  function update(params: ChapterUpdateParams) {
    const { dt, time, pointer, palette, inspectTarget, proximity, isMobile } = params;
    const clampedDt = Math.min(dt, 0.05);
    lastPalette = palette;
    lastIsMobile = isMobile;

    // Rebuild CanvasTextures ONLY when dark/light polarity flips
    if (lastIsDark !== palette.isDark) {
      lastIsDark = palette.isDark;
      applyThemeTextures(palette);
    }

    // Track inspected photo state
    const nextInspectIdx =
      inspectTarget && inspectTarget.kind === 'photo' ? findPhotoIndex(inspectTarget) : -1;
    const isInspecting = nextInspectIdx >= 0;

    if (nextInspectIdx !== activeInspectIndex) {
      activeInspectIndex = nextInspectIdx;
      if (isInspecting) {
        const photo = LAB_ITEMS[activeInspectIndex];
        lastPlaqueIndex = activeInspectIndex;
        targetRotation = currentRotation + shortestAngleDelta(currentRotation, -frames[activeInspectIndex].baseAngle);
        dragVelocity = 0;
        plaqueSlide = 0.28;
        if (plaquePhotoId !== photo.id) {
          refreshPlaqueTexture(photo, palette);
        }
        setHoverHintSafe(null);
      } else {
        idleTime = 0;
      }
    }

    // Carousel rotation physics: inertia + gentle idle auto-drift
    if (isInspecting) {
      const snapLerp = 1 - Math.exp(-8.5 * clampedDt);
      currentRotation += shortestAngleDelta(currentRotation, targetRotation) * snapLerp;
      dragVelocity = 0;
    } else {
      if (Math.abs(dragVelocity) > 0.0001) {
        targetRotation += dragVelocity * clampedDt;
        dragVelocity *= Math.exp(-4.8 * clampedDt);
      }
      idleTime += clampedDt;
      if (idleTime > 2.4 && hoveredIndex < 0 && proximity > 0.15) {
        targetRotation -= 0.068 * clampedDt;
      }
      const rotLerp = 1 - Math.exp(-7.2 * clampedDt);
      currentRotation += (targetRotation - currentRotation) * rotLerp;
    }

    carouselPivot.rotation.y = currentRotation;

    // Gentle floating motion on ambient particles & wireframe core
    dust.rotation.y = time * 0.025;
    dust.position.y = Math.sin(time * 0.35) * 0.18;
    dust.material.color.setHex(palette.particleColor);
    dust.material.opacity = 0.32 * (0.35 + proximity * 0.65);

    coreCyl.rotation.y = -time * 0.055;
    coreCylMat.color.setHex(palette.wireColor);
    coreCylMat.opacity = (palette.isDark ? 0.085 : 0.06) * (isInspecting ? 0.35 : 1);

    floorDiscMat.color.setHex(palette.surface);
    floorDiscMat.opacity = (palette.isDark ? 0.36 : 0.42) * (isInspecting ? 0.55 : 1);

    const ringColor = palette.wireColor;
    const ringScale = isInspecting ? 0.38 : 1;
    upperRingOuter.material.color.setHex(ringColor);
    upperRingOuter.material.opacity = 0.34 * ringScale;
    upperRingInner.material.color.setHex(ringColor);
    upperRingInner.material.opacity = 0.18 * ringScale;
    lowerRingOuter.material.color.setHex(ringColor);
    lowerRingOuter.material.opacity = 0.34 * ringScale;
    lowerRingInner.material.color.setHex(ringColor);
    lowerRingInner.material.opacity = 0.18 * ringScale;
    lowerTicks.material.color.setHex(ringColor);
    lowerTicks.material.opacity = 0.30 * ringScale;
    upperTicks.material.color.setHex(ringColor);
    upperTicks.material.opacity = 0.22 * ringScale;
    floorRing.material.color.setHex(ringColor);
    floorRing.material.opacity = 0.20 * ringScale;

    // Smoothly fade header and Drive button down when inspecting a photograph
    const headerTargetOpacity = isInspecting ? 0.08 : 1;
    const fadeLerp = 1 - Math.exp(-7 * clampedDt);
    eyebrowMesh.material.opacity += (0.92 * headerTargetOpacity - eyebrowMesh.material.opacity) * fadeLerp;
    titleMesh.material.opacity += (0.98 * headerTargetOpacity - titleMesh.material.opacity) * fadeLerp;
    subtitleMesh.material.opacity += (0.85 * headerTargetOpacity - subtitleMesh.material.opacity) * fadeLerp;

    // Subtle pointer parallax on floating header
    headerGroup.position.x += (pointer.x * 0.22 - headerGroup.position.x) * (1 - Math.exp(-5 * clampedDt));
    headerGroup.position.y += (3.05 + pointer.y * 0.12 - headerGroup.position.y) * (1 - Math.exp(-5 * clampedDt));

    // Drive Archive button hover spring
    const targetLift = hoveredDrive && !isInspecting ? 0.14 : 0;
    const targetScale = hoveredDrive && !isInspecting ? 1.045 : 1;
    const springLerp = 1 - Math.exp(-10 * clampedDt);
    driveBtnLift += (targetLift - driveBtnLift) * springLerp;
    driveBtnScale += (targetScale - driveBtnScale) * springLerp;
    driveBtnGroup.position.z = 2.85 + driveBtnLift;
    driveBtnGroup.scale.setScalar(driveBtnScale);
    driveBtnSlabMat.color.setHex(palette.surface);
    driveBtnSlabMat.opacity += ((isInspecting ? 0.06 : 0.95) - driveBtnSlabMat.opacity) * fadeLerp;
    driveBtnFaceMat.opacity += ((isInspecting ? 0.06 : 0.98) - driveBtnFaceMat.opacity) * fadeLerp;

    // Update all 11 framed photographs
    const fastLerp = 1 - Math.exp(-9 * clampedDt);
    tmpAccent.setHex(palette.accentHex);

    for (const f of frames) {
      const isHovered = !isInspecting && hoveredIndex === f.index;
      const isActive = isInspecting && activeInspectIndex === f.index;

      // Compute normalized facing score (-1 back .. +1 front)
      const worldAngle = f.baseAngle + currentRotation;
      const facing = Math.cos(worldAngle);
      const frontNorm = Math.max(0, Math.min(1, (facing + 0.65) / 1.65));

      const targetPull = isActive ? INSPECT_PULL_Z : isHovered ? HOVER_PULL_Z : 0;
      const targetScaleF = isActive ? 1.0 : isHovered ? 1.045 : isInspecting ? 0.93 : 1.0;
      const targetTiltY = isHovered ? pointer.x * 0.12 : isActive ? pointer.x * 0.03 : 0;
      const targetTiltX = isHovered ? -pointer.y * 0.08 : isActive ? -pointer.y * 0.025 : 0;

      const baseDim = 0.56 + frontNorm * 0.44;
      const targetDim = isActive ? 1.0 : isInspecting ? 0.28 : isHovered ? 1.0 : baseDim;

      f.pullOffset += (targetPull - f.pullOffset) * fastLerp;
      f.scaleValue += (targetScaleF - f.scaleValue) * fastLerp;
      f.tiltX += (targetTiltX - f.tiltX) * fastLerp;
      f.tiltY += (targetTiltY - f.tiltY) * fastLerp;
      f.dimFactor += (targetDim - f.dimFactor) * fastLerp;

      const floatY = isActive ? 0 : Math.sin(time * 0.9 + f.index * 0.85) * 0.045;
      f.frameRoot.position.set(0, floatY, CAROUSEL_RADIUS + f.pullOffset);
      f.frameRoot.scale.setScalar(f.scaleValue);
      f.frameRoot.rotation.set(f.tiltX, f.tiltY, 0);

      // Update opaque bezel material smoothly to match atmosphere finish & dim cleanly during inspect
      const surfaceDim = isActive ? 1.0 : isInspecting ? 0.34 : 0.72 + frontNorm * 0.28;
      f.bezelMesh.material.color.setHex(palette.surface).multiplyScalar(surfaceDim);
      f.bezelMesh.material.metalness = palette.metalness * 0.85;
      f.bezelMesh.material.roughness = Math.max(0.18, palette.roughness);
      f.bezelMesh.material.clearcoat = 0.28 + palette.iridescence * 0.55;

      f.matBacking.color.setHex(palette.surfaceAlt).multiplyScalar(surfaceDim);
      f.rearCoverMat.color.setHex(palette.surfaceAlt).multiplyScalar(surfaceDim);

      // Dim photo luminosity gently for depth separation & inspection focus
      const lum = f.dimFactor;
      f.photoMesh.material.color.setRGB(lum, lum, lum);

      // Hairline border lights up on hover or inspection
      tmpColor.setHex(palette.wireColor);
      if (isHovered || isActive) {
        tmpColor.lerp(tmpAccent, isActive ? 0.85 : 0.72);
      }
      f.borderLoop.material.color.copy(tmpColor);
      f.borderLoop.material.opacity = isActive
        ? 0.92
        : isHovered
          ? 0.88
          : isInspecting
            ? 0.14
            : 0.22 + frontNorm * 0.30;

      f.backStripMat.color.setHex(palette.wireColor);
      f.backStripMat.opacity = isInspecting ? 0.05 : 0.20;

      // Label is strictly hidden on the rear arc so no mirrored text can ever bleed through
      const labelFrontVis = Math.max(0, Math.min(1, (facing - 0.14) / 0.86));
      const targetLabelOp = isActive
        ? 0
        : isInspecting
          ? 0
          : isHovered
            ? 1.0
            : Math.pow(labelFrontVis, 1.35) * 0.92;
      f.labelMesh.material.opacity += (targetLabelOp - f.labelMesh.material.opacity) * fastLerp;
      f.labelMesh.visible = f.labelMesh.material.opacity > 0.015;
    }

    // Animate 3D Inspect Caption Plaque beside the inspected frame
    const targetPlaqueOp = isInspecting ? 1 : 0;
    plaqueOpacity += (targetPlaqueOp - plaqueOpacity) * (1 - Math.exp(-8 * clampedDt));
    plaqueSlide += ((isInspecting ? 0 : 0.28) - plaqueSlide) * (1 - Math.exp(-8 * clampedDt));

    const plaqueIdx = activeInspectIndex >= 0 ? activeInspectIndex : lastPlaqueIndex;
    if (plaqueOpacity > 0.01 && plaqueIdx >= 0 && plaqueIdx < frames.length) {
      const activeFrame = frames[plaqueIdx];
      const frontZ = CAROUSEL_RADIUS + INSPECT_PULL_Z;
      plaqueGroup.visible = true;

      if (isMobile) {
        const mobileScale = 0.72;
        const plaqueH = PLAQUE_H * mobileScale;
        const plaqueY = CAROUSEL_Y - activeFrame.dims.bezelH / 2 - 0.22 - plaqueH / 2;
        plaqueGroup.scale.setScalar(mobileScale);
        plaqueGroup.position.set(0, plaqueY - plaqueSlide * 0.5, frontZ);
        plaqueGroup.rotation.set(0, 0, 0);
      } else {
        const plaqueX = activeFrame.dims.bezelW / 2 + PLAQUE_GAP + PLAQUE_W / 2;
        plaqueGroup.scale.setScalar(1);
        plaqueGroup.position.set(plaqueX + plaqueSlide, CAROUSEL_Y, frontZ - 0.03);
        plaqueGroup.rotation.set(-pointer.y * 0.018, -0.045 + pointer.x * 0.025, 0);
      }

      plaqueSlabMat.color.setHex(palette.surface);
      plaqueSlabMat.metalness = palette.metalness * 0.6;
      plaqueSlabMat.roughness = Math.max(0.24, palette.roughness);
      plaqueSlabMat.clearcoat = 0.24 + palette.iridescence * 0.5;
      plaqueSlabMat.opacity = plaqueOpacity * 0.94;
      plaqueFaceMat.opacity = plaqueOpacity;
      plaqueBorder.material.color.setHex(palette.accentHex);
      plaqueBorder.material.opacity = plaqueOpacity * 0.42;
    } else if (plaqueOpacity <= 0.01) {
      plaqueGroup.visible = false;
    }
  }

  function onPointerMove(hitObject: THREE.Object3D | null) {
    if (!hitObject) {
      hoveredIndex = -1;
      hoveredDrive = false;
      setHoverHintSafe(null);
      return;
    }

    const hit = resolveInteractTarget(hitObject);
    if (hit.kind === 'photo' && hit.photoIndex >= 0 && hit.photoIndex < LAB_ITEMS.length) {
      hoveredIndex = hit.photoIndex;
      hoveredDrive = false;
      if (activeInspectIndex !== hit.photoIndex) {
        setHoverHintSafe(`Inspect · ${LAB_ITEMS[hit.photoIndex].title}`);
      } else {
        setHoverHintSafe(null);
      }
      return;
    }

    if (hit.kind === 'drive-button' && activeInspectIndex < 0) {
      hoveredIndex = -1;
      hoveredDrive = true;
      setHoverHintSafe('Open Google Drive Archive ↗');
      return;
    }

    hoveredIndex = -1;
    hoveredDrive = false;
    setHoverHintSafe(null);
  }

  function onClick(hitObject: THREE.Object3D): boolean {
    const hit = resolveInteractTarget(hitObject);
    if (hit.kind === 'photo' && hit.photoIndex >= 0 && hit.photoIndex < LAB_ITEMS.length) {
      callbacks.inspectPhoto(LAB_ITEMS[hit.photoIndex]);
      return true;
    }
    if (hit.kind === 'drive-button' && activeInspectIndex < 0) {
      callbacks.openExternalUrl(SITE_CONFIG.drivePhotosUrl);
      return true;
    }
    return false;
  }

  function onDrag(dx: number) {
    if (activeInspectIndex >= 0) return;
    idleTime = 0;
    const impulse = THREE.MathUtils.clamp(dx * 0.0056, -0.35, 0.35);
    targetRotation += impulse;
    dragVelocity = THREE.MathUtils.clamp(dx * 0.065, -3.2, 3.2);
  }

  function onRefreshFonts() {
    applyThemeTextures(lastPalette);
  }

  function dispose() {
    disposeObjectTree(group);
  }

  return {
    id: 'photos',
    index: 2,
    group,
    interactables,
    update,
    onPointerMove,
    onClick,
    onDrag,
    getInspectPose,
    onRefreshFonts,
    dispose,
  };
}
