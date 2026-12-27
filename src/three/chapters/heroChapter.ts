import * as THREE from 'three';
import { SITE_CONFIG } from '../../data/portfolio';
import {
  createDustField,
  createRoundedSlabGeometry,
  mulberry32,
} from '../geometry';
import {
  createButtonTexture,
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
  FinishMode,
  PaletteTokens,
} from '../types';

type HeroAction = 'builds' | 'photos';

const PORTRAIT_ASPECT_FALLBACK = 1640 / 1760;

const PORTRAIT_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTRAIT_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uBottomFade;
  uniform float uDarkMode;
  uniform vec3 uRimColor;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;

    // Protective ellipse centered over Sriram's eyes, nose, mouth, and inner face
    // Guarantees 0.0 displacement over facial features (100% sharp & distortion-free)
    vec2 faceDelta = (uv - vec2(0.50, 0.45)) / vec2(0.215, 0.205);
    float faceProtect = smoothstep(0.78, 1.22, length(faceDelta));

    // Hair crown + side curls mask (upper silhouette & outer fluffy strands)
    float hairBand = smoothstep(0.45, 0.66, uv.y);
    float sideHair = smoothstep(0.35, 0.54, uv.y) * smoothstep(0.20, 0.34, abs(uv.x - 0.50));
    float hairMask = clamp(max(hairBand, sideHair), 0.0, 1.0) * faceProtect;

    // Progressive tip weight so outer crown curls float noticeably freer than roots
    float radialDist = length((uv - vec2(0.50, 0.56)) * vec2(1.15, 0.95));
    float outerCurl = smoothstep(0.16, 0.44, radialDist);
    float tipWeight = clamp(max(smoothstep(0.52, 0.88, uv.y), outerCurl * 0.9), 0.0, 1.0);

    // Slow, billowing cinema wind gusts modulating amplitude organically
    float gust = 0.72 + 0.38 * sin(uTime * 0.42 + uv.x * 2.1) + 0.16 * cos(uTime * 0.27);

    // Curl-tip phase lag: upper/outer tips trail behind base waves like real hair in slow motion
    float tipLag = tipWeight * 1.15 + abs(uv.x - 0.50) * 1.65;

    // Natural organic floating-hair displacement (multi-frequency slow-motion curls)
    float waveA = sin(uv.x * 9.0 + uv.y * 5.2 - uTime * 0.98 + tipLag * 0.55);
    float waveB = cos(uv.x * 15.5 - uv.y * 8.4 + uTime * 0.74 - tipLag * 0.40);
    float waveC = sin((uv.x * 1.15 - uv.y) * 21.0 - uTime * 1.32 + tipLag * 0.75);
    float gustDrift = sin(uTime * 0.55 + uv.y * 3.8 - tipLag * 0.50);

    vec2 hairDisplacement = vec2(
      (waveA * 0.0102 + waveB * 0.0056 + gustDrift * 0.0044 + uPointer.x * 0.0128)
        * gust * (0.46 + 0.68 * tipWeight),
      (waveB * 0.0068 + waveC * 0.0038 + cos(uTime * 0.64 + uv.x * 6.5 - tipLag) * 0.0026 + uPointer.y * 0.0066)
        * gust * (0.42 + 0.72 * tipWeight)
    ) * hairMask;

    // Ultra-subtle breathing micro-sway anchored cleanly at bottom hem
    float anchorFade = smoothstep(0.0, 0.30, uv.y);
    vec2 breathOffset = vec2(
      sin(uTime * 0.58) * 0.0014 + uPointer.x * 0.0024,
      cos(uTime * 0.48) * 0.0009
    ) * anchorFade * (0.30 + 0.70 * faceProtect);

    vec2 sampleUv = uv - hairDisplacement - breathOffset;

    if (sampleUv.x <= 0.001 || sampleUv.x >= 0.999 || sampleUv.y <= 0.001 || sampleUv.y >= 0.999) {
      discard;
    }

    vec4 tex = texture2D(uTexture, sampleUv);

    // Deep Leica monochrome contrast curve adapting gently to light vs dark finishes
    float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    float lightGrade = pow(clamp((luma - 0.04) * 1.16, 0.0, 1.0), 1.18);
    float darkGrade = pow(clamp((luma + 0.025) * 1.12, 0.0, 1.0), 1.04);
    float graded = mix(lightGrade, darkGrade, uDarkMode);

    vec3 lightCol = vec3(graded * 0.985, graded * 0.985, graded * 0.99);
    vec3 darkCol = mix(vec3(0.075, 0.078, 0.092), vec3(0.97, 0.96, 0.94), graded);
    vec3 col = mix(lightCol, darkCol, uDarkMode);

    // Subtle backlit rim shimmer on fine floating hair edges + studio edge lift in dark modes
    float edgeBand = tex.a * (1.0 - tex.a) * 4.0;
    float hairShimmer = (0.07 + 0.14 * uDarkMode) * edgeBand * hairMask *
      (0.58 + 0.42 * sin(uTime * 1.15 + uv.x * 8.0 - tipLag));
    float studioRim = uDarkMode * edgeBand * 0.22 * smoothstep(0.18, 0.85, uv.y);
    col = clamp(col + uRimColor * (hairShimmer + studioRim), 0.0, 1.0);

    // Smooth bottom hem dissolve
    float bottomFade = smoothstep(0.0, uBottomFade, uv.y);
    float finalAlpha = tex.a * bottomFade * uOpacity;

    if (finalAlpha < 0.004) discard;
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

function createRadialShadowTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5);
    if (isDark) {
      g.addColorStop(0, 'rgba(230, 220, 203, 0.22)');
      g.addColorStop(0.45, 'rgba(130, 165, 210, 0.08)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      g.addColorStop(0, 'rgba(17, 17, 19, 0.24)');
      g.addColorStop(0.48, 'rgba(17, 17, 19, 0.08)');
      g.addColorStop(1, 'rgba(17, 17, 19, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDialTicks(radius: number, count: number, color: number): THREE.LineSegments {
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = radius + 0.06;
    const r1 = radius + (isMajor ? 0.23 : 0.14);
    positions.push(
      Math.cos(angle) * r0,
      Math.sin(angle) * r0,
      0,
      Math.cos(angle) * r1,
      Math.sin(angle) * r1,
      0
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.42,
  });
  return new THREE.LineSegments(geo, mat);
}

function createRegistrationFrame(
  width: number,
  height: number,
  cornerLen: number,
  color: number
): THREE.LineSegments {
  const hw = width / 2;
  const hh = height / 2;
  const l = cornerLen;
  const pts = [
    // Top-left
    -hw, hh, 0, -hw + l, hh, 0,
    -hw, hh, 0, -hw, hh - l, 0,
    // Top-right
    hw, hh, 0, hw - l, hh, 0,
    hw, hh, 0, hw, hh - l, 0,
    // Bottom-left
    -hw, -hh, 0, -hw + l, -hh, 0,
    -hw, -hh, 0, -hw, -hh + l, 0,
    // Bottom-right
    hw, -hh, 0, hw - l, -hh, 0,
    hw, -hh, 0, hw, -hh + l, 0,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.26,
  });
  return new THREE.LineSegments(geo, mat);
}

interface PillButtonRig {
  action: HeroAction;
  label: string;
  variant: 'primary' | 'secondary';
  hint: string;
  group: THREE.Group;
  slabMat: THREE.MeshPhysicalMaterial;
  faceMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  hitMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  hoverAmount: number;
  basePos: THREE.Vector3;
}

function createPillButton(
  action: HeroAction,
  label: string,
  variant: 'primary' | 'secondary',
  hint: string,
  width: number,
  height: number,
  palette: PaletteTokens
): PillButtonRig {
  const btnGroup = new THREE.Group();
  btnGroup.userData.heroAction = action;

  const slabGeo = createRoundedSlabGeometry(width, height, 0.06, height * 0.46, 0.018);
  const slabMat = new THREE.MeshPhysicalMaterial({
    color: variant === 'primary' ? palette.accentHex : palette.surface,
    metalness: variant === 'primary' ? 0.35 : palette.metalness * 0.5,
    roughness: variant === 'primary' ? 0.36 : palette.roughness,
    iridescence: palette.iridescence * 0.4,
    transparent: true,
    opacity: 0.94,
  });
  const slabMesh = new THREE.Mesh(slabGeo, slabMat);
  slabMesh.userData.heroAction = action;
  btnGroup.add(slabMesh);

  const tex = createButtonTexture({
    label,
    bgColor: variant === 'primary' ? (palette.isDark ? '#F4F3EF' : '#111113') : palette.surfaceHex,
    inkColor: variant === 'primary' ? (palette.isDark ? '#0A0A0D' : '#F4F3EF') : palette.ink,
    borderColor: variant === 'primary'
      ? (palette.isDark ? 'rgba(244,243,239,0.4)' : 'rgba(17,17,19,0.25)')
      : palette.surfaceBorder,
    widthPx: 640,
    heightPx: 156,
  });
  const faceGeo = new THREE.PlaneGeometry(width + 0.02, height + 0.02);
  const faceMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = 0.055;
  faceMesh.renderOrder = 8;
  faceMesh.userData.heroAction = action;
  btnGroup.add(faceMesh);

  // Slightly generous invisible raycast target for effortless pointer/touch clicking
  const hitGeo = new THREE.PlaneGeometry(width + 0.24, height + 0.24);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.z = 0.07;
  hitMesh.userData.heroAction = action;
  btnGroup.add(hitMesh);

  return {
    action,
    label,
    variant,
    hint,
    group: btnGroup,
    slabMat,
    faceMesh,
    hitMesh,
    hoverAmount: 0,
    basePos: new THREE.Vector3(),
  };
}

function getHeroAction(obj: THREE.Object3D | null): HeroAction | null {
  let cursor: THREE.Object3D | null = obj;
  while (cursor) {
    const action = cursor.userData.heroAction as HeroAction | undefined;
    if (action === 'builds' || action === 'photos') return action;
    cursor = cursor.parent;
  }
  return null;
}

export function createHeroChapter(callbacks: ChapterCallbacks): ChapterModule {
  const group = new THREE.Group();
  group.name = 'chapter-hero';
  const station = CHAPTERS[0].station;
  group.position.set(station[0], station[1], station[2]);

  const initialPalette = CHAPTERS[0].palette;
  const interactables: THREE.Object3D[] = [];

  let disposed = false;
  let portraitAspect = PORTRAIT_ASPECT_FALLBACK;
  let portraitLoaded = false;
  let hoveredAction: HeroAction | null = null;
  let lastThemeKey = '';
  let layoutSnapped = false;

  const tmpColor = new THREE.Color();
  const tmpTargetPos = new THREE.Vector3();

  // ── 1. Giant parallax italic serif watermark ("shree.") behind portrait ──
  const watermarkMesh = createTextPlane({
    text: SITE_CONFIG.wordmark,
    width: 11.4,
    canvasWidth: 1600,
    canvasHeight: 500,
    fontSize: 380,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: initialPalette.ink,
    align: 'left',
    letterSpacing: -6,
    opacity: 0.09,
    depthWrite: false,
  });
  watermarkMesh.position.set(-1.35, 0.25, -2.0);
  watermarkMesh.renderOrder = 1;
  group.add(watermarkMesh);

  // ── 2. Architectural registration corners (subtle Leica viewfinder frame) ──
  const regFrame = createRegistrationFrame(12.2, 6.9, 0.55, initialPalette.wireColor);
  regFrame.position.set(0, 0.05, -2.35);
  group.add(regFrame);

  // ── 3. Chawan double-ring halo + dial ticks + tilted orbital meridian ──
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.2, -1.12);
  group.add(haloGroup);

  const innerRingMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.wireColor,
    metalness: 0.72,
    roughness: 0.28,
    transparent: true,
    opacity: 0.55,
  });
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.015, 16, 128), innerRingMat);
  haloGroup.add(innerRing);

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.28,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.008, 12, 128), outerRingMat);
  haloGroup.add(outerRing);

  const dialTicks = createDialTicks(2.68, 48, initialPalette.wireColor);
  haloGroup.add(dialTicks);

  // Gently tilted orbital meridian ring framing head & shoulders cleanly BEHIND the portrait
  const meridianPivot = new THREE.Group();
  meridianPivot.position.z = -0.18;
  meridianPivot.rotation.set(0.16, -0.18, 0.08);
  haloGroup.add(meridianPivot);

  const meridianMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentSecondary,
    transparent: true,
    opacity: 0.42,
  });
  const meridianRing = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.009, 12, 128), meridianMat);
  meridianPivot.add(meridianRing);

  const beadGeo = new THREE.SphereGeometry(0.052, 14, 14);
  const beadMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.85,
  });
  const meridianBeads: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const bead = new THREE.Mesh(beadGeo, beadMat);
    const angle = (i / 3) * Math.PI * 2;
    bead.position.set(Math.cos(angle) * 3.02, Math.sin(angle) * 3.02, 0);
    meridianPivot.add(bead);
    meridianBeads.push(bead);
  }

  // Secondary whisper-thin counter meridian ring (also strictly behind portrait plane)
  const subMeridianPivot = new THREE.Group();
  subMeridianPivot.position.z = -0.34;
  subMeridianPivot.rotation.set(-0.18, 0.14, -0.1);
  haloGroup.add(subMeridianPivot);
  const subMeridianMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.22,
  });
  const subMeridianRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.34, 0.006, 8, 128),
    subMeridianMat
  );
  subMeridianPivot.add(subMeridianRing);

  // Subtle architectural plinth disc + radial studio shadow beneath portrait
  const floorGroup = new THREE.Group();
  floorGroup.position.set(0, -2.55, -0.15);
  group.add(floorGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: createRadialShadowTexture(initialPalette.isDark),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.8), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  floorGroup.add(shadowDisc);

  const floorRingMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.26,
  });
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.008, 8, 96), floorRingMat);
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.01;
  floorGroup.add(floorRing);

  // ── 4. Centerpiece Cutout Portrait with Hair-Wave Monochrome GLSL Shader ──
  const portraitUniforms = {
    uTexture: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uBottomFade: { value: 0.1 },
    uDarkMode: { value: initialPalette.isDark ? 1.0 : 0.0 },
    uRimColor: { value: new THREE.Color(0xe6dccb) },
    uOpacity: { value: 0.0 },
  };

  const portraitMat = new THREE.ShaderMaterial({
    vertexShader: PORTRAIT_VERTEX_SHADER,
    fragmentShader: PORTRAIT_FRAGMENT_SHADER,
    uniforms: portraitUniforms,
    transparent: true,
    premultipliedAlpha: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const portraitMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), portraitMat);
  portraitMesh.position.set(0, -0.05, 0.05);
  portraitMesh.scale.set(5.05 * PORTRAIT_ASPECT_FALLBACK, 5.05, 1);
  portraitMesh.renderOrder = 4;
  portraitMesh.visible = false;
  group.add(portraitMesh);

  let loadedPortraitTex: THREE.Texture | null = null;
  const loader = new THREE.TextureLoader();
  loader.load('/assets/portrait-shree-cutout.png', (tex) => {
    if (disposed) {
      tex.dispose();
      return;
    }
    // Keep raw sRGB values untouched so shader produces deep monochrome ink blacks
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    loadedPortraitTex = tex;
    portraitUniforms.uTexture.value = tex;

    const img = tex.image as HTMLImageElement | undefined;
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      portraitAspect = img.naturalWidth / img.naturalHeight;
    }
    portraitLoaded = true;
    portraitMesh.visible = true;
  });

  // ── 5. Editorial Spatial Typography (Left Block: coords + name) ──
  const leftTextGroup = new THREE.Group();
  leftTextGroup.position.set(-3.72, -1.48, 0.66);
  leftTextGroup.rotation.y = 0.06;
  group.add(leftTextGroup);

  const eyebrowMesh = createTextPlane({
    text: `00 / ${SITE_CONFIG.location.split(',')[0].toUpperCase()} · ${SITE_CONFIG.coordinates}`,
    width: 3.7,
    canvasWidth: 1024,
    canvasHeight: 112,
    fontSize: 30,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialPalette.inkMuted,
    align: 'left',
    letterSpacing: 3.0,
    paddingX: 16,
  });
  eyebrowMesh.position.set(0, 0.56, 0);
  eyebrowMesh.renderOrder = 6;
  leftTextGroup.add(eyebrowMesh);

  const nameDividerMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wireColor,
    transparent: true,
    opacity: 0.45,
  });
  const nameDivider = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 0.012), nameDividerMat);
  nameDivider.position.set(-0.2, 0.34, 0);
  leftTextGroup.add(nameDivider);

  const nameMesh = createTextPlane({
    text: SITE_CONFIG.name,
    width: 4.0,
    canvasWidth: 1200,
    canvasHeight: 220,
    fontSize: 132,
    fontFamily: 'serif',
    fontWeight: 500,
    color: initialPalette.ink,
    align: 'left',
    letterSpacing: -1,
    paddingX: 16,
  });
  nameMesh.position.set(0.14, -0.18, 0.02);
  nameMesh.renderOrder = 6;
  leftTextGroup.add(nameMesh);

  const roleLeftMeta = createTextPlane({
    text: 'OPEN SOURCE · AI & SYSTEMS',
    width: 3.35,
    canvasWidth: 960,
    canvasHeight: 96,
    fontSize: 26,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialPalette.inkMuted,
    align: 'left',
    letterSpacing: 2.6,
    paddingX: 16,
    opacity: 0.85,
  });
  roleLeftMeta.position.set(-0.18, -0.78, 0);
  roleLeftMeta.renderOrder = 6;
  leftTextGroup.add(roleLeftMeta);

  // ── 6. Right Editorial Block (tagline + subtitle + availability plaque) ──
  const rightTextGroup = new THREE.Group();
  rightTextGroup.position.set(3.48, -0.26, 0.62);
  rightTextGroup.rotation.y = -0.06;
  group.add(rightTextGroup);

  const taglineMesh = createTextPlane({
    text: 'Software,\nfrom systems\nto screen.',
    width: 3.8,
    canvasWidth: 1120,
    canvasHeight: 420,
    fontSize: 112,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: false,
    lineHeight: 0.98,
    color: initialPalette.ink,
    align: 'left',
    paddingX: 18,
    paddingY: 16,
  });
  taglineMesh.position.set(0, 0.78, 0);
  taglineMesh.renderOrder = 6;
  rightTextGroup.add(taglineMesh);

  const subtitleMesh = createTextPlane({
    text: SITE_CONFIG.role,
    width: 3.74,
    canvasWidth: 1120,
    canvasHeight: 140,
    fontSize: 36,
    fontFamily: 'sans',
    fontWeight: 400,
    lineHeight: 1.35,
    color: initialPalette.inkMuted,
    align: 'left',
    paddingX: 18,
    maxLines: 2,
  });
  subtitleMesh.position.set(-0.02, -0.34, 0);
  subtitleMesh.renderOrder = 6;
  rightTextGroup.add(subtitleMesh);

  // Availability beacon plaque
  const availGroup = new THREE.Group();
  availGroup.position.set(-0.14, -1.02, 0.04);
  rightTextGroup.add(availGroup);

  const availW = 3.48;
  const availH = 0.54;
  const availMat = new THREE.MeshBasicMaterial({
    map: createPlaqueTexture({
      title: '',
      bgColor: initialPalette.surfaceHex,
      borderColor: initialPalette.surfaceBorder,
      inkColor: initialPalette.ink,
      mutedColor: initialPalette.inkMuted,
      accent: initialPalette.accent,
      widthPx: 760,
      heightPx: 112,
      radius: 56,
    }),
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  const availBg = new THREE.Mesh(new THREE.PlaneGeometry(availW, availH), availMat);
  availBg.renderOrder = 5;
  availGroup.add(availBg);

  const availDotMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.95,
  });
  const availDot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), availDotMat);
  availDot.position.set(-availW / 2 + 0.28, 0, 0.03);
  availDot.renderOrder = 7;
  availGroup.add(availDot);

  const availHaloMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.32,
  });
  const availHalo = new THREE.Mesh(new THREE.RingGeometry(0.062, 0.11, 24), availHaloMat);
  availHalo.position.set(-availW / 2 + 0.28, 0, 0.028);
  availHalo.renderOrder = 6;
  availGroup.add(availHalo);

  const availTextMesh = createTextPlane({
    text: SITE_CONFIG.availability,
    width: availW - 0.5,
    canvasWidth: 960,
    canvasHeight: 110,
    fontSize: 32,
    fontFamily: 'mono',
    fontWeight: 500,
    color: initialPalette.ink,
    align: 'left',
    letterSpacing: 0.6,
    paddingX: 12,
  });
  availTextMesh.position.set(0.2, 0, 0.035);
  availTextMesh.renderOrder = 7;
  availGroup.add(availTextMesh);

  // ── 7. Two Tactile Clickable 3D Pill Buttons ──
  const buttonsGroup = new THREE.Group();
  buttonsGroup.position.set(3.42, -1.96, 0.72);
  buttonsGroup.rotation.y = -0.06;
  group.add(buttonsGroup);

  const buildsBtn = createPillButton(
    'builds',
    'Explore Builds →',
    'primary',
    'Jump to Software Builds',
    2.02,
    0.5,
    initialPalette
  );
  buildsBtn.basePos.set(-1.02, 0, 0);
  buildsBtn.group.position.copy(buildsBtn.basePos);
  buttonsGroup.add(buildsBtn.group);
  interactables.push(buildsBtn.hitMesh);

  const photosBtn = createPillButton(
    'photos',
    'Photography ↓',
    'secondary',
    'Jump to Photography Archive',
    1.86,
    0.5,
    initialPalette
  );
  photosBtn.basePos.set(1.04, 0, 0);
  photosBtn.group.position.copy(photosBtn.basePos);
  buttonsGroup.add(photosBtn.group);
  interactables.push(photosBtn.hitMesh);

  const buttons: PillButtonRig[] = [buildsBtn, photosBtn];

  // ── 8. Floating Ambient Dust & Outer Architectural Crystals (kept behind typography) ──
  const dust = createDustField(120, [18, 9.5, 5.0], initialPalette.particleColor, 0.052, 0.34, 101);
  dust.position.set(0, 0, -3.4);
  group.add(dust);

  const accentOrbRng = mulberry32(707);
  const accentOrbs: Array<{
    mesh: THREE.Mesh;
    base: THREE.Vector3;
    speed: number;
    phase: number;
  }> = [];
  const accentOrbGeo = new THREE.OctahedronGeometry(0.08, 0);
  const accentOrbMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.surfaceAlt,
    metalness: 0.6,
    roughness: 0.25,
    transparent: true,
    opacity: 0.62,
  });
  const outerOrbCoords: Array<[number, number, number]> = [
    [-5.8, 2.5, -2.9],
    [-6.1, -0.2, -3.4],
    [-4.9, 3.1, -3.6],
    [5.7, 2.6, -2.8],
    [6.1, 1.4, -3.5],
    [-2.4, 3.25, -3.2],
  ];
  for (const [ox, oy, oz] of outerOrbCoords) {
    const mesh = new THREE.Mesh(accentOrbGeo, accentOrbMat);
    const base = new THREE.Vector3(ox, oy, oz);
    mesh.position.copy(base);
    mesh.scale.setScalar(0.65 + accentOrbRng() * 0.55);
    group.add(mesh);
    accentOrbs.push({
      mesh,
      base,
      speed: 0.38 + accentOrbRng() * 0.45,
      phase: accentOrbRng() * Math.PI * 2,
    });
  }

  // ── Theme rebuild helper (called ONLY on discrete theme flip or font refresh) ──
  let lastPaletteRef: PaletteTokens = initialPalette;
  let lastFinishRef: FinishMode = 'auto';

  function rebuildButtonTexture(btn: PillButtonRig, palette: PaletteTokens) {
    const isPrimary = btn.variant === 'primary';
    const nextTex = createButtonTexture({
      label: btn.label,
      bgColor: isPrimary ? (palette.isDark ? '#F4F3EF' : '#111113') : palette.surfaceHex,
      inkColor: isPrimary ? (palette.isDark ? '#0A0A0D' : '#F4F3EF') : palette.ink,
      borderColor: isPrimary
        ? (palette.isDark ? 'rgba(244,243,239,0.42)' : 'rgba(17,17,19,0.28)')
        : palette.surfaceBorder,
      widthPx: 640,
      heightPx: 156,
    });
    const oldTex = btn.faceMesh.material.map;
    btn.faceMesh.material.map = nextTex;
    btn.faceMesh.material.needsUpdate = true;
    oldTex?.dispose();
  }

  function rebuildAvailabilityPlaque(palette: PaletteTokens) {
    const nextBg = createPlaqueTexture({
      title: '',
      bgColor: palette.surfaceHex,
      borderColor: palette.surfaceBorder,
      inkColor: palette.ink,
      mutedColor: palette.inkMuted,
      accent: palette.accent,
      widthPx: 760,
      heightPx: 112,
      radius: 56,
    });
    const oldBg = availMat.map;
    availMat.map = nextBg;
    availMat.needsUpdate = true;
    oldBg?.dispose();
    updateTextPlane(availTextMesh, { color: palette.ink });
  }

  function rebuildShadowTexture(isDark: boolean) {
    const nextTex = createRadialShadowTexture(isDark);
    const oldTex = shadowMat.map;
    shadowMat.map = nextTex;
    shadowMat.needsUpdate = true;
    oldTex?.dispose();
  }

  function applyDiscreteThemeTextures(palette: PaletteTokens, finishMode: FinishMode) {
    const isIridescent = finishMode === 'iridescent';
    updateTextPlane(watermarkMesh, { color: palette.ink });
    updateTextPlane(eyebrowMesh, { color: palette.inkMuted });
    updateTextPlane(nameMesh, { color: palette.ink });
    updateTextPlane(roleLeftMeta, { color: palette.inkMuted });
    updateTextPlane(taglineMesh, { color: palette.ink });
    updateTextPlane(subtitleMesh, { color: palette.inkMuted });
    rebuildAvailabilityPlaque(palette);
    rebuildShadowTexture(palette.isDark);
    for (const btn of buttons) {
      rebuildButtonTexture(btn, palette);
    }

    // Slight rim accent shift for iridescent vs obsidian/alabaster
    portraitUniforms.uRimColor.value.setHex(
      isIridescent ? 0x67e8f9 : palette.isDark ? 0xe6dccb : 0xffffff
    );
  }

  function applyLayoutTargets(isMobile: boolean, dt: number, snap: boolean) {
    const lerpK = snap ? 1 : Math.min(1, dt * 6);

    const portraitH = isMobile ? 3.8 : 5.15;
    const portraitW = portraitH * portraitAspect;
    portraitMesh.scale.x += (portraitW - portraitMesh.scale.x) * lerpK;
    portraitMesh.scale.y += (portraitH - portraitMesh.scale.y) * lerpK;
    portraitUniforms.uBottomFade.value = isMobile ? 0.2 : 0.085;

    // Halo scale & pos
    const targetHaloScale = isMobile ? 0.72 : 1.0;
    const targetHaloY = isMobile ? 1.1 : 0.22;
    haloGroup.scale.setScalar(
      haloGroup.scale.x + (targetHaloScale - haloGroup.scale.x) * lerpK
    );
    haloGroup.position.y += (targetHaloY - haloGroup.position.y) * lerpK;

    // Watermark
    const wmScale = isMobile ? 0.56 : 1.0;
    watermarkMesh.scale.setScalar(
      watermarkMesh.scale.x + (wmScale - watermarkMesh.scale.x) * lerpK
    );
    tmpTargetPos.set(isMobile ? 0.0 : -1.35, isMobile ? 1.15 : 0.22, -2.0);
    watermarkMesh.position.lerp(tmpTargetPos, lerpK);

    // Registration frame
    const regTargetScaleX = isMobile ? 0.42 : 1.0;
    const regTargetScaleY = isMobile ? 1.04 : 1.0;
    regFrame.scale.x += (regTargetScaleX - regFrame.scale.x) * lerpK;
    regFrame.scale.y += (regTargetScaleY - regFrame.scale.y) * lerpK;

    // Floor shadow
    const targetFloorY = isMobile ? -0.68 : -2.55;
    floorGroup.position.y += (targetFloorY - floorGroup.position.y) * lerpK;
    floorGroup.scale.setScalar(
      floorGroup.scale.x + ((isMobile ? 0.65 : 1.0) - floorGroup.scale.x) * lerpK
    );

    // Left text block (coords + Sriram Kumar)
    tmpTargetPos.set(isMobile ? 0.0 : -3.72, isMobile ? -0.82 : -1.48, 0.66);
    leftTextGroup.position.lerp(tmpTargetPos, lerpK);
    const ltScale = isMobile ? 0.72 : 0.92;
    leftTextGroup.scale.setScalar(leftTextGroup.scale.x + (ltScale - leftTextGroup.scale.x) * lerpK);
    leftTextGroup.rotation.y += ((isMobile ? 0 : 0.06) - leftTextGroup.rotation.y) * lerpK;

    // Right text block (tagline + role + availability)
    tmpTargetPos.set(isMobile ? 0.0 : 3.48, isMobile ? -2.05 : -0.26, 0.62);
    rightTextGroup.position.lerp(tmpTargetPos, lerpK);
    const rtScale = isMobile ? 0.54 : 0.88;
    rightTextGroup.scale.setScalar(
      rightTextGroup.scale.x + (rtScale - rightTextGroup.scale.x) * lerpK
    );
    rightTextGroup.rotation.y += ((isMobile ? 0 : -0.06) - rightTextGroup.rotation.y) * lerpK;

    // Buttons row (generous right margin inside 1440x900)
    tmpTargetPos.set(isMobile ? 0.0 : 3.42, isMobile ? -3.15 : -1.96, 0.72);
    buttonsGroup.position.lerp(tmpTargetPos, lerpK);
    const btnScale = isMobile ? 0.78 : 0.88;
    buttonsGroup.scale.setScalar(buttonsGroup.scale.x + (btnScale - buttonsGroup.scale.x) * lerpK);
    buttonsGroup.rotation.y += ((isMobile ? 0 : -0.06) - buttonsGroup.rotation.y) * lerpK;
  }

  function update(params: ChapterUpdateParams) {
    const { proximity, time, dt, pointer, palette, finishMode, isMobile } = params;
    lastPaletteRef = palette;
    lastFinishRef = finishMode;

    // Visibility optimization when far away
    group.visible = proximity > 0.01;
    if (!group.visible) return;

    // Check discrete theme flip (never rebuild textures every frame!)
    const themeKey = `${palette.isDark ? 'd' : 'l'}:${finishMode === 'iridescent' ? 'i' : 'n'}`;
    if (themeKey !== lastThemeKey) {
      lastThemeKey = themeKey;
      applyDiscreteThemeTextures(palette, finishMode);
    }

    // Smooth responsive layout
    applyLayoutTargets(isMobile, dt, !layoutSnapped);
    layoutSnapped = true;

    // Portrait shader uniforms & subtle stereoscopic drift
    portraitUniforms.uTime.value = time;
    portraitUniforms.uPointer.value.x += (pointer.x - portraitUniforms.uPointer.value.x) * Math.min(1, dt * 6);
    portraitUniforms.uPointer.value.y += (pointer.y - portraitUniforms.uPointer.value.y) * Math.min(1, dt * 6);
    const targetDark = palette.isDark ? 1.0 : 0.0;
    portraitUniforms.uDarkMode.value += (targetDark - portraitUniforms.uDarkMode.value) * Math.min(1, dt * 5);

    const fadeTarget = portraitLoaded ? Math.min(1, proximity * 1.15) : 0;
    portraitUniforms.uOpacity.value += (fadeTarget - portraitUniforms.uOpacity.value) * Math.min(1, dt * 6.5);

    const pBaseY = isMobile ? 1.15 : -0.05;
    portraitMesh.position.x = pointer.x * (isMobile ? -0.12 : -0.22);
    portraitMesh.position.y = pBaseY + Math.sin(time * 0.72) * 0.035 + pointer.y * 0.08;

    // Watermark subtle counter-parallax
    watermarkMesh.position.x =
      (isMobile ? -0.1 : -1.35) + pointer.x * 0.36;
    watermarkMesh.material.opacity = (palette.isDark ? 0.085 : 0.1) * proximity;

    // Smooth material tint interpolation
    const colorLerp = Math.min(1, dt * 5);
    tmpColor.setHex(palette.wireColor);
    innerRingMat.color.lerp(tmpColor, colorLerp);
    outerRingMat.color.lerp(tmpColor, colorLerp);
    subMeridianMat.color.lerp(tmpColor, colorLerp);
    floorRingMat.color.lerp(tmpColor, colorLerp);
    nameDividerMat.color.lerp(tmpColor, colorLerp);
    (dialTicks.material as THREE.LineBasicMaterial).color.lerp(tmpColor, colorLerp);
    (regFrame.material as THREE.LineBasicMaterial).color.lerp(tmpColor, colorLerp);

    tmpColor.setHex(palette.accentSecondary);
    meridianMat.color.lerp(tmpColor, colorLerp);

    tmpColor.setHex(palette.accentHex);
    beadMat.color.lerp(tmpColor, colorLerp);

    tmpColor.setHex(palette.particleColor);
    dust.material.color.lerp(tmpColor, colorLerp);
    dust.material.opacity = 0.34 * proximity;

    tmpColor.setHex(palette.surfaceAlt);
    accentOrbMat.color.lerp(tmpColor, colorLerp);
    accentOrbMat.metalness = palette.metalness;
    accentOrbMat.roughness = palette.roughness;

    innerRingMat.metalness = palette.metalness;
    innerRingMat.roughness = palette.roughness;
    innerRingMat.iridescence = palette.iridescence;

    // Ambient halo & meridian orbital choreography (kept strictly behind face plane)
    haloGroup.position.x = pointer.x * -0.12;
    haloGroup.rotation.z = Math.sin(time * 0.16) * 0.035;
    dialTicks.rotation.z = time * 0.025;
    meridianPivot.rotation.z = time * 0.12 + pointer.x * 0.08;
    meridianPivot.rotation.x = 0.16 + pointer.y * 0.05;
    meridianPivot.rotation.y = -0.18 + pointer.x * 0.05;
    subMeridianPivot.rotation.z = -time * 0.08 - pointer.x * 0.06;

    // Pulsing availability beacon
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.8);
    availHalo.scale.setScalar(1.0 + pulse * 0.65);
    availHaloMat.opacity = (0.38 - pulse * 0.28) * proximity;

    // Subtle floating dust & accent crystals
    dust.rotation.y = time * 0.018;
    dust.position.y = Math.sin(time * 0.24) * 0.22;
    for (const orb of accentOrbs) {
      orb.mesh.position.y = orb.base.y + Math.sin(time * orb.speed + orb.phase) * 0.24;
      orb.mesh.rotation.x = time * orb.speed * 0.5 + orb.phase;
      orb.mesh.rotation.y = time * orb.speed * 0.7;
    }

    // Tactile button hover springs
    for (const btn of buttons) {
      const targetHover = hoveredAction === btn.action ? 1 : 0;
      btn.hoverAmount += (targetHover - btn.hoverAmount) * Math.min(1, dt * 11);
      btn.group.position.z = btn.basePos.z + btn.hoverAmount * 0.28;
      btn.group.position.y = btn.basePos.y + btn.hoverAmount * 0.06;
      const s = 1 + btn.hoverAmount * 0.055;
      btn.group.scale.setScalar(s);
      btn.group.rotation.x = -btn.hoverAmount * 0.09;

      tmpColor.setHex(btn.variant === 'primary' ? palette.accentHex : palette.surface);
      btn.slabMat.color.lerp(tmpColor, colorLerp);
      btn.slabMat.iridescence = palette.iridescence * 0.45 + btn.hoverAmount * 0.35;
    }
  }

  function onPointerMove(hitObject: THREE.Object3D | null) {
    const nextAction = getHeroAction(hitObject);
    if (nextAction !== hoveredAction) {
      hoveredAction = nextAction;
      if (nextAction === 'builds') {
        callbacks.setHoverHint('Jump to Software Builds');
      } else if (nextAction === 'photos') {
        callbacks.setHoverHint('Jump to Photography Archive');
      } else {
        callbacks.setHoverHint(null);
      }
    }
  }

  function onClick(hitObject: THREE.Object3D): boolean {
    const action = getHeroAction(hitObject);
    if (action === 'builds') {
      callbacks.navigateToChapter(3);
      return true;
    }
    if (action === 'photos') {
      callbacks.navigateToChapter(2);
      return true;
    }
    return false;
  }

  function onRefreshFonts() {
    applyDiscreteThemeTextures(lastPaletteRef, lastFinishRef);
  }

  function dispose() {
    disposed = true;
    if (loadedPortraitTex) {
      loadedPortraitTex.dispose();
      loadedPortraitTex = null;
    }
    disposeObjectTree(group);
  }

  return {
    id: 'top',
    index: 0,
    group,
    interactables,
    update,
    onPointerMove,
    onClick,
    onRefreshFonts,
    dispose,
  };
}
