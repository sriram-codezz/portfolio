import * as THREE from 'three';
import { PROJECTS } from '../../data/portfolio';
import type { Project } from '../../types/portfolio';
import {
  createDustField,
  createGlobeArcCurve,
  createRectBorderLoop,
  createRoundedSlabGeometry,
  latLonToVec3,
} from '../geometry';
import {
  configureCrispTexture,
  createTextPlane,
  disposeObjectTree,
  drawRoundedRect,
  loadCoverTexture,
  updateTextPlane,
  wrapLines,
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

const FONT_SERIF = '"Cormorant Garamond", Georgia, serif';
const FONT_SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const GLOBE_RADIUS = 2.08;
const GLOBE_CENTER = new THREE.Vector3(0, 0.72, -2.0);
// Rotate initial Y so Salem (11.66°N, 78.15°E) faces forward toward the viewer
const INITIAL_GLOBE_ROT_Y = 2.86;
const INITIAL_GLOBE_ROT_X = 0.24;

interface BuildPlacement {
  pos: [number, number, number];
  yaw: number;
  pitch?: number;
}

const BUILD_PLACEMENTS: BuildPlacement[] = [
  { pos: [-7.05, 1.55, 0.85], yaw: 0.28, pitch: 0.02 }, // 01 VELORA
  { pos: [-3.95, -2.08, 1.85], yaw: 0.15, pitch: -0.02 }, // 02 VELA
  { pos: [0.0, -2.58, 2.38], yaw: 0.0, pitch: -0.02 }, // 03 VELFLOW
  { pos: [3.95, -2.08, 1.85], yaw: -0.15, pitch: -0.02 }, // 04 LOCAL AI · OLLAMA
  { pos: [7.05, 1.55, 0.85], yaw: -0.28, pitch: 0.02 }, // 05 PHOTOGRAPHY & DESIGN
];

const MOBILE_PLACEMENTS: BuildPlacement[] = [
  { pos: [-5.1, 1.48, 0.2], yaw: 0.2, pitch: 0.02 },
  { pos: [-3.0, -2.08, 1.55], yaw: 0.12, pitch: -0.02 },
  { pos: [0.0, -2.72, 2.15], yaw: 0.0, pitch: -0.02 },
  { pos: [3.0, -2.08, 1.55], yaw: -0.12, pitch: -0.02 },
  { pos: [5.1, 1.48, 0.2], yaw: -0.2, pitch: 0.02 },
];

interface GlobeCity {
  name: string;
  lat: number;
  lon: number;
  isHub?: boolean;
}

const GLOBE_CITIES: GlobeCity[] = [
  { name: 'Salem', lat: 11.66, lon: 78.15, isHub: true },
  { name: 'Singapore', lat: 1.35, lon: 103.82 },
  { name: 'Tokyo', lat: 35.68, lon: 139.69 },
  { name: 'Seoul', lat: 37.57, lon: 126.98 },
  { name: 'Dubai', lat: 25.2, lon: 55.27 },
  { name: 'Berlin', lat: 52.52, lon: 13.4 },
  { name: 'London', lat: 51.51, lon: -0.13 },
  { name: 'New York', lat: 40.71, lon: -74.01 },
  { name: 'San Francisco', lat: 37.77, lon: -122.42 },
  { name: 'Sydney', lat: -33.87, lon: 151.21 },
  { name: 'Toronto', lat: 43.65, lon: -79.38 },
  { name: 'Sao Paulo', lat: -23.55, lon: -46.63 },
];

const GLOBE_ARC_PAIRS: Array<[number, number]> = [
  [0, 1], // Salem -> Singapore
  [0, 2], // Salem -> Tokyo
  [0, 4], // Salem -> Dubai
  [0, 6], // Salem -> London
  [0, 5], // Salem -> Berlin
  [0, 9], // Salem -> Sydney
  [0, 7], // Salem -> New York
  [1, 3], // Singapore -> Seoul
  [2, 8], // Tokyo -> San Francisco
  [6, 10], // London -> Toronto
  [7, 11], // New York -> Sao Paulo
];

const TELEMETRY_PILLS: Array<{
  metric: string;
  label: string;
  pos: [number, number, number];
  yaw: number;
  accent: string;
}> = [
  { metric: '05', label: 'SHIPPED BUILDS', pos: [-3.65, 2.52, -1.05], yaw: 0.16, accent: '#7DD3FC' },
  { metric: '28', label: 'IDE LANGUAGES', pos: [3.65, 2.52, -1.05], yaw: -0.16, accent: '#E6DCCB' },
  { metric: '120 FPS', label: 'VULKAN COMPUTE', pos: [-3.78, 0.96, -1.05], yaw: 0.14, accent: '#38BDF8' },
  { metric: '100%', label: 'LOCAL AI STACK', pos: [3.78, 0.96, -1.05], yaw: -0.14, accent: '#A3E635' },
];

interface ExplodePart {
  obj: THREE.Object3D;
  restPos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  restRot?: THREE.Euler;
  explodeRot?: THREE.Vector3;
}

interface SculptureRig {
  group: THREE.Group;
  parts: ExplodePart[];
  materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial>;
  wireMaterials: Array<THREE.LineBasicMaterial | THREE.MeshBasicMaterial>;
  update: (time: number, dt: number, explode: number, dim: number, palette: PaletteTokens) => void;
}

interface BuildNode {
  index: number;
  project: Project;
  accentColor: THREE.Color;
  root: THREE.Group;
  visualGroup: THREE.Group;
  frameMat: THREE.MeshStandardMaterial;
  borderLine: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  screenMat: THREE.MeshBasicMaterial;
  topBarMat: THREE.MeshBasicMaterial;
  labelMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  sculpture: SculptureRig;
  hitMesh: THREE.Mesh;
  dossierGroup: THREE.Group;
  dossierMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  dossierBackingMat: THREE.MeshStandardMaterial;
  dossierBorder: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  dossierTextureBuilt: boolean;
  dossierIsDark: boolean | null;
  hoverAmount: number;
  explodeAmount: number;
  dimAmount: number;
  dossierAlpha: number;
  currentPos: THREE.Vector3;
  currentYaw: number;
  currentPitch: number;
}

function createLatLonWireframe(radius: number): THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial> {
  const pts: THREE.Vector3[] = [];
  const latSteps = [-60, -40, -20, 0, 20, 40, 60];
  const segs = 72;

  for (const lat of latSteps) {
    for (let i = 0; i < segs; i++) {
      const lonA = (i / segs) * 360 - 180;
      const lonB = ((i + 1) / segs) * 360 - 180;
      pts.push(latLonToVec3(lat, lonA, radius), latLonToVec3(lat, lonB, radius));
    }
  }

  const lonCount = 12;
  const latSegs = 48;
  for (let m = 0; m < lonCount; m++) {
    const lon = (m / lonCount) * 360 - 180;
    for (let i = 0; i < latSegs; i++) {
      const latA = (i / latSegs) * 180 - 90;
      const latB = ((i + 1) / latSegs) * 180 - 90;
      pts.push(latLonToVec3(latA, lon, radius), latLonToVec3(latB, lon, radius));
    }
  }

  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x8ea4c8,
    transparent: true,
    opacity: 0.24,
  });
  return new THREE.LineSegments(geo, mat);
}

function createGlobeAtmosphereMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color('#7DD3FC') },
      uColorB: { value: new THREE.Color('#E6DCCB') },
      uIntensity: { value: 0.65 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float rim = pow(1.0 - ndv, 3.0);
        vec3 col = mix(uColorB, uColorA, clamp(vNormal.y * 0.5 + 0.5, 0.0, 1.0));
        gl_FragColor = vec4(col, rim * uIntensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

function createVelaPlasmaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uIsDark: { value: 1 },
      uAccent: { value: new THREE.Color('#E5E7EB') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      uniform float uTime;
      void main() {
        vLocalPos = normalize(position);
        float pulse = 0.025 * sin(position.x * 8.0 + uTime * 2.1)
                    * cos(position.y * 7.0 - uTime * 1.7)
                    * sin(position.z * 9.0 + uTime * 1.4);
        vec3 displaced = position + normal * pulse;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uIsDark;
      uniform vec3 uAccent;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec3(0.31, -0.47, 0.23);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 p = vLocalPos * 2.6 + vec3(uTime * 0.28, -uTime * 0.22, uTime * 0.19);
        float n1 = fbm(p);
        float n2 = fbm(p * 1.4 - vec3(uTime * 0.34, uTime * 0.16, -uTime * 0.25) + n1 * 1.3);
        float swirls = smoothstep(0.28, 0.82, n2);

        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.3);

        vec3 darkCore = vec3(0.06, 0.065, 0.08);
        vec3 lightCore = vec3(0.18, 0.19, 0.22);
        vec3 core = mix(lightCore, darkCore, uIsDark);
        vec3 plasma = mix(core, uAccent, swirls * 0.85 + fresnel * 0.6);
        plasma += vec3(0.96, 0.97, 1.0) * fresnel * 0.52;

        float alpha = clamp((0.86 + fresnel * 0.14) * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(plasma, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

function createTerminalScreenTexture(): THREE.Texture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, w, h);

    // Subtle editor header bar
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, 34);
    const dotCols = ['#FB7185', '#FBBF24', '#34D399'];
    dotCols.forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(20 + i * 16, 17, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });

    ctx.font = `500 13px ${FONT_MONO}`;
    ctx.fillStyle = '#7DD3FC';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('PTY + SSE · 28 LANG', w - 16, 17);

    // Procedural code syntax bars
    const rows = [
      { indent: 20, segs: [[48, '#7DD3FC'], [88, '#E2E8F0'], [54, '#38BDF8']] },
      { indent: 38, segs: [[70, '#C084FC'], [120, '#E2E8F0']] },
      { indent: 38, segs: [[52, '#34D399'], [156, '#94A3B8'], [34, '#7DD3FC']] },
      { indent: 56, segs: [[84, '#FBBF24'], [92, '#E2E8F0']] },
      { indent: 38, segs: [[42, '#C084FC'], [104, '#7DD3FC']] },
      { indent: 20, segs: [[60, '#94A3B8']] },
    ] as const;

    rows.forEach((row, idx) => {
      let x = row.indent;
      const y = 62 + idx * 28;
      ctx.fillStyle = '#334155';
      ctx.fillRect(10, y, 4, 8);
      for (const [len, color] of row.segs) {
        drawRoundedRect(ctx, x, y, len, 8, 4);
        ctx.fillStyle = color;
        ctx.fill();
        x += len + 10;
      }
    });

    // Bottom terminal prompt strip
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, h - 72, w, 72);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, h - 72);
    ctx.lineTo(w, h - 72);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `500 16px ${FONT_MONO}`;
    ctx.fillStyle = '#34D399';
    ctx.fillText('$ velora run main.c', 22, h - 46);
    ctx.fillStyle = '#7DD3FC';
    ctx.fillText('> compiled in 42ms · stdin ready _', 22, h - 22);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

function buildVeloraSculpture(): SculptureRig {
  const group = new THREE.Group();
  const parts: ExplodePart[] = [];
  const materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = [];
  const wireMaterials: Array<THREE.LineBasicMaterial | THREE.MeshBasicMaterial> = [];

  const accent = 0x7dd3fc;

  // Rear sandbox shell brackets
  const bracketMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.45,
    metalness: 0.72,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  materials.push(bracketMat);

  const leftBracket = new THREE.Group();
  const lbV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.05), bracketMat);
  const lbT = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.05), bracketMat);
  lbT.position.set(0.075, 0.402, 0);
  const lbB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.05), bracketMat);
  lbB.position.set(0.075, -0.402, 0);
  leftBracket.add(lbV, lbT, lbB);
  leftBracket.position.set(-0.74, 0, -0.18);
  group.add(leftBracket);
  parts.push({
    obj: leftBracket,
    restPos: leftBracket.position.clone(),
    explodeOffset: new THREE.Vector3(-0.36, 0.04, -0.34),
  });

  const rightBracket = new THREE.Group();
  const rbV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.05), bracketMat);
  const rbT = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.05), bracketMat);
  rbT.position.set(-0.075, 0.402, 0);
  const rbB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.05), bracketMat);
  rbB.position.set(-0.075, -0.402, 0);
  rightBracket.add(rbV, rbT, rbB);
  rightBracket.position.set(0.74, 0, -0.18);
  group.add(rightBracket);
  parts.push({
    obj: rightBracket,
    restPos: rightBracket.position.clone(),
    explodeOffset: new THREE.Vector3(0.36, -0.04, -0.34),
  });

  // Base terminal monolith slab
  const slabMat = new THREE.MeshStandardMaterial({
    color: 0x111521,
    metalness: 0.78,
    roughness: 0.24,
    transparent: true,
    opacity: 0.96,
  });
  materials.push(slabMat);
  const baseSlab = new THREE.Group();
  const slabMesh = new THREE.Mesh(createRoundedSlabGeometry(1.24, 0.78, 0.055, 0.06, 0.018), slabMat);
  baseSlab.add(slabMesh);

  const termTex = createTerminalScreenTexture();
  const termMat = new THREE.MeshBasicMaterial({ map: termTex, transparent: true, opacity: 0.96 });
  wireMaterials.push(termMat);
  const termPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.69), termMat);
  termPlane.position.z = 0.048;
  baseSlab.add(termPlane);

  group.add(baseSlab);
  parts.push({
    obj: baseSlab,
    restPos: new THREE.Vector3(0, 0, -0.04),
    explodeOffset: new THREE.Vector3(0, -0.06, -0.16),
  });

  // Translucent glass code-editor pane hovering in front
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbde8ff,
    metalness: 0.1,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 0.6,
    transparent: true,
    opacity: 0.22,
  });
  materials.push(glassMat);
  const glassPane = new THREE.Group();
  const paneMesh = new THREE.Mesh(createRoundedSlabGeometry(1.06, 0.56, 0.016, 0.04, 0.008), glassMat);
  glassPane.add(paneMesh);
  const paneBorder = createRectBorderLoop(1.08, 0.58, accent, 0.72, 0.018);
  wireMaterials.push(paneBorder.material);
  glassPane.add(paneBorder);
  glassPane.position.set(0.08, 0.06, 0.11);
  group.add(glassPane);
  parts.push({
    obj: glassPane,
    restPos: glassPane.position.clone(),
    explodeOffset: new THREE.Vector3(0.08, 0.14, 0.34),
  });

  // Floating cyan accent status bar
  const barMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.85,
    metalness: 0.4,
    roughness: 0.2,
    transparent: true,
    opacity: 0.95,
  });
  materials.push(barMat);
  const accentBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.042, 0.036), barMat);
  accentBar.position.set(-0.18, 0.45, 0.17);
  group.add(accentBar);
  parts.push({
    obj: accentBar,
    restPos: accentBar.position.clone(),
    explodeOffset: new THREE.Vector3(-0.12, 0.3, 0.48),
  });

  // Three tiny floating compiler cubes
  const cubes: THREE.Mesh[] = [];
  const cubeGeo = new THREE.OctahedronGeometry(0.055, 0);
  const cubePositions = [
    new THREE.Vector3(0.46, 0.38, 0.2),
    new THREE.Vector3(0.56, 0.24, 0.16),
    new THREE.Vector3(-0.56, -0.34, 0.22),
  ];
  cubePositions.forEach((p, idx) => {
    const c = new THREE.Mesh(cubeGeo, bracketMat);
    c.position.copy(p);
    group.add(c);
    cubes.push(c);
    parts.push({
      obj: c,
      restPos: p.clone(),
      explodeOffset: new THREE.Vector3((idx === 2 ? -0.25 : 0.28), (idx === 2 ? -0.18 : 0.24), 0.38),
    });
  });

  return {
    group,
    parts,
    materials,
    wireMaterials,
    update(time, _dt, explode, dim) {
      const targetOpacity = 1 - dim;
      group.rotation.y = Math.sin(time * 0.65) * 0.18;
      group.rotation.x = Math.cos(time * 0.45) * 0.06;
      cubes.forEach((c, idx) => {
        c.rotation.x = time * (0.9 + idx * 0.22);
        c.rotation.y = time * (1.1 + idx * 0.18);
      });
      bracketMat.opacity = 0.9 * targetOpacity;
      slabMat.opacity = 0.96 * targetOpacity;
      termMat.opacity = 0.96 * targetOpacity;
      glassMat.opacity = (0.2 + explode * 0.1) * targetOpacity;
      barMat.opacity = 0.95 * targetOpacity;
      paneBorder.material.opacity = (0.58 + explode * 0.32) * targetOpacity;
    },
  };
}

function buildVelaSculpture(): SculptureRig {
  const group = new THREE.Group();
  const parts: ExplodePart[] = [];
  const materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = [];
  const wireMaterials: Array<THREE.LineBasicMaterial | THREE.MeshBasicMaterial> = [];

  // Custom GLSL monochrome plasma orb core
  const orbMat = createVelaPlasmaMaterial();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.41, 48, 48), orbMat);
  group.add(orb);
  parts.push({
    obj: orb,
    restPos: new THREE.Vector3(0, 0, 0),
    explodeOffset: new THREE.Vector3(0, 0.04, 0.12),
  });

  // 3 concentric acoustic / voiceprint safety gate rings
  const ringConfigs = [
    { r: 0.56, tube: 0.018, rot: [0.45, 0.2, 0.1], explode: new THREE.Vector3(0, 0.05, 0.26), color: 0xf4f3ef },
    { r: 0.72, tube: 0.014, rot: [-0.62, 0.55, 0.3], explode: new THREE.Vector3(0, -0.05, -0.26), color: 0xd4d4d8 },
    { r: 0.88, tube: 0.011, rot: [1.18, -0.35, 0.5], explode: new THREE.Vector3(0, 0.16, -0.45), color: 0xa1a1aa },
  ] as const;

  const rings: THREE.Mesh[] = [];
  const ringMats: THREE.MeshStandardMaterial[] = [];

  ringConfigs.forEach((cfg) => {
    const rMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: 0.22,
      metalness: 0.88,
      roughness: 0.18,
      transparent: true,
      opacity: 0.9,
    });
    materials.push(rMat);
    ringMats.push(rMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 14, 96), rMat);
    ring.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    group.add(ring);
    rings.push(ring);
    parts.push({
      obj: ring,
      restPos: new THREE.Vector3(0, 0, 0),
      explodeOffset: cfg.explode,
    });
  });

  // Acoustic notch ticks on outermost ring
  const tickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe5e7eb,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.9,
  });
  materials.push(tickMat);
  const tickGeo = new THREE.BoxGeometry(0.032, 0.08, 0.025);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0);
    tick.rotation.z = a + Math.PI / 2;
    rings[2].add(tick);
  }

  // Flanking voice-amplitude equalizer bars
  const eqBars: THREE.Mesh[] = [];
  const eqGeo = new THREE.BoxGeometry(0.032, 0.24, 0.032);
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(eqGeo, tickMat);
      const x = side * (0.64 + i * 0.11);
      bar.position.set(x, -0.04, 0.18);
      group.add(bar);
      eqBars.push(bar);
      parts.push({
        obj: bar,
        restPos: bar.position.clone(),
        explodeOffset: new THREE.Vector3(side * (0.28 + i * 0.14), (i - 1) * 0.1, 0.34),
      });
    }
  });

  return {
    group,
    parts,
    materials,
    wireMaterials,
    update(time, _dt, explode, dim, palette) {
      const targetOpacity = 1 - dim;
      orbMat.uniforms.uTime.value = time;
      orbMat.uniforms.uOpacity.value = targetOpacity;
      orbMat.uniforms.uIsDark.value = palette.isDark ? 1.0 : 0.0;

      const scaleBoost = 1 + explode * 0.18;
      rings[0].scale.setScalar(scaleBoost);
      rings[1].scale.setScalar(1 + explode * 0.3);
      rings[2].scale.setScalar(1 + explode * 0.42);

      rings[0].rotation.z = time * 0.45;
      rings[0].rotation.x = 0.45 + Math.sin(time * 0.35) * 0.16;
      rings[1].rotation.y = -time * 0.38;
      rings[2].rotation.z = -time * 0.24;

      eqBars.forEach((bar, i) => {
        const wave = 0.45 + Math.abs(Math.sin(time * (2.8 + i * 0.4) + i * 1.1)) * 1.2;
        bar.scale.y = wave;
      });

      ringMats.forEach((m) => {
        m.opacity = 0.88 * targetOpacity;
      });
      tickMat.opacity = 0.9 * targetOpacity;
    },
  };
}

function buildVelFlowSculpture(): SculptureRig {
  const group = new THREE.Group();
  const parts: ExplodePart[] = [];
  const materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = [];
  const wireMaterials: Array<THREE.LineBasicMaterial | THREE.MeshBasicMaterial> = [];

  const accent = 0x38bdf8;

  // Optical-flow glass prism core
  const prismMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
    metalness: 0.14,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    iridescence: 0.95,
    iridescenceIOR: 1.5,
    transparent: true,
    opacity: 0.84,
  });
  materials.push(prismMat);

  const prismGroup = new THREE.Group();
  const prismOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), prismMat);
  prismOuter.scale.set(0.95, 1.22, 0.95);
  prismGroup.add(prismOuter);

  const prismWireMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.78 });
  wireMaterials.push(prismWireMat);
  const prismEdges = new THREE.LineSegments(new THREE.EdgesGeometry(prismOuter.geometry), prismWireMat);
  prismEdges.scale.copy(prismOuter.scale).multiplyScalar(1.03);
  prismGroup.add(prismEdges);

  group.add(prismGroup);
  parts.push({
    obj: prismGroup,
    restPos: new THREE.Vector3(0, 0.02, 0.04),
    explodeOffset: new THREE.Vector3(0, 0.12, 0.34),
  });

  // HDR -> SDR glowing light spine
  const spineCurve = new THREE.LineCurve3(
    new THREE.Vector3(-0.92, -0.22, -0.18),
    new THREE.Vector3(0.92, 0.26, 0.18)
  );
  const spineMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: accent,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  materials.push(spineMat);
  const spineMesh = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 12, 0.02, 8, false), spineMat);
  group.add(spineMesh);
  parts.push({
    obj: spineMesh,
    restPos: new THREE.Vector3(0, 0, 0),
    explodeOffset: new THREE.Vector3(0, -0.1, 0.22),
  });

  // 4 staggered translucent frame-interpolation blades
  const bladeMats: THREE.MeshPhysicalMaterial[] = [];
  const bladeBorders: THREE.LineBasicMaterial[] = [];
  const bladeOffsets = [-0.54, -0.18, 0.18, 0.54];
  const bladeTints = [0xf59e0b, 0x7dd3fc, 0x38bdf8, 0xe0f2fe];

  bladeOffsets.forEach((bx, idx) => {
    const bMat = new THREE.MeshPhysicalMaterial({
      color: bladeTints[idx],
      metalness: 0.18,
      roughness: 0.16,
      clearcoat: 0.9,
      transparent: true,
      opacity: idx === 0 ? 0.28 : 0.24,
    });
    materials.push(bMat);
    bladeMats.push(bMat);

    const bladeGroup = new THREE.Group();
    const blade = new THREE.Mesh(createRoundedSlabGeometry(0.46, 0.64, 0.018, 0.04, 0.008), bMat);
    bladeGroup.add(blade);
    const border = createRectBorderLoop(0.48, 0.66, bladeTints[idx], 0.72, 0.02);
    wireMaterials.push(border.material);
    bladeBorders.push(border.material);
    bladeGroup.add(border);

    bladeGroup.position.set(bx, (idx - 1.5) * 0.05, -0.16 + idx * 0.07);
    bladeGroup.rotation.y = -0.22;
    group.add(bladeGroup);
    parts.push({
      obj: bladeGroup,
      restPos: bladeGroup.position.clone(),
      explodeOffset: new THREE.Vector3((idx - 1.5) * 0.34, (idx % 2 === 0 ? 1 : -1) * 0.14, (idx - 1.5) * 0.12),
    });
  });

  return {
    group,
    parts,
    materials,
    wireMaterials,
    update(time, _dt, explode, dim) {
      const targetOpacity = 1 - dim;
      prismGroup.rotation.y = time * 0.72;
      prismGroup.rotation.z = Math.sin(time * 0.6) * 0.15;
      spineMat.emissive.setHex(explode > 0.3 ? 0x38bdf8 : 0xf59e0b).lerp(
        new THREE.Color(0x38bdf8),
        0.5 + 0.5 * Math.sin(time * 1.8)
      );
      prismMat.opacity = 0.84 * targetOpacity;
      prismWireMat.opacity = 0.78 * targetOpacity;
      spineMat.opacity = 0.9 * targetOpacity;
      bladeMats.forEach((m, i) => {
        const wave = 0.5 + 0.5 * Math.sin(time * 3.0 - i * 0.9);
        m.opacity = (0.18 + wave * 0.16) * targetOpacity;
      });
      bladeBorders.forEach((m) => {
        m.opacity = (0.62 + explode * 0.3) * targetOpacity;
      });
    },
  };
}

function buildOllamaSculpture(): SculptureRig {
  const group = new THREE.Group();
  const parts: ExplodePart[] = [];
  const materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = [];
  const wireMaterials: Array<THREE.LineBasicMaterial | THREE.MeshBasicMaterial> = [];

  const accent = 0xa3e635;

  // Central quantized icosahedron neural core
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x18211b,
    emissive: 0x365314,
    emissiveIntensity: 0.55,
    metalness: 0.82,
    roughness: 0.22,
    transparent: true,
    opacity: 0.95,
  });
  materials.push(coreMat);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.29, 0), coreMat);
  group.add(core);

  const coreWireMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 });
  wireMaterials.push(coreWireMat);
  const coreWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.32, 0)), coreWireMat);
  core.add(coreWire);

  // 6 orbiting quantized octahedron weight nodes connected by crisp dynamic lines
  const nodeGeo = new THREE.OctahedronGeometry(0.105, 0);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.42,
    metalness: 0.65,
    roughness: 0.25,
    transparent: true,
    opacity: 0.92,
  });
  materials.push(nodeMat);

  const dirs = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
  ];

  const weightNodes: THREE.Mesh[] = [];
  dirs.forEach((d) => {
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    const rest = d.clone().multiplyScalar(0.62);
    node.position.copy(rest);
    group.add(node);
    weightNodes.push(node);
    parts.push({
      obj: node,
      restPos: rest,
      explodeOffset: d.clone().multiplyScalar(0.46),
    });
  });

  // Dynamic synapse line segments connecting core -> each weight node
  const linePositions = new Float32Array(dirs.length * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.62 });
  wireMaterials.push(lineMat);
  const synapses = new THREE.LineSegments(lineGeo, lineMat);
  group.add(synapses);

  // Dual GPU / CPU rings
  const gpuRingMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.28,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  const cpuRingMat = new THREE.MeshStandardMaterial({
    color: 0xe4e4e7,
    metalness: 0.86,
    roughness: 0.22,
    transparent: true,
    opacity: 0.78,
  });
  materials.push(gpuRingMat, cpuRingMat);

  const gpuRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.022, 12, 80), gpuRingMat);
  gpuRing.rotation.set(1.22, 0.25, 0);
  group.add(gpuRing);
  parts.push({
    obj: gpuRing,
    restPos: new THREE.Vector3(0, 0, 0),
    explodeOffset: new THREE.Vector3(0, 0.24, 0.14),
  });

  const cpuRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.011, 10, 80), cpuRingMat);
  cpuRing.rotation.set(0.32, 0.7, 0.15);
  group.add(cpuRing);
  parts.push({
    obj: cpuRing,
    restPos: new THREE.Vector3(0, 0, 0),
    explodeOffset: new THREE.Vector3(0, -0.24, -0.14),
  });

  return {
    group,
    parts,
    materials,
    wireMaterials,
    update(time, _dt, explode, dim) {
      const targetOpacity = 1 - dim;
      group.rotation.y = time * 0.42;
      core.rotation.x = time * 0.55;
      core.rotation.z = -time * 0.32;
      gpuRing.rotation.z = time * 0.5;
      cpuRing.rotation.y = -time * 0.38;

      const posAttr = lineGeo.getAttribute('position') as THREE.BufferAttribute;
      weightNodes.forEach((n, idx) => {
        n.rotation.x = time * 1.1 + idx;
        n.rotation.y = time * 0.8 + idx;
        const baseIdx = idx * 6;
        posAttr.array[baseIdx] = 0;
        posAttr.array[baseIdx + 1] = 0;
        posAttr.array[baseIdx + 2] = 0;
        posAttr.array[baseIdx + 3] = n.position.x;
        posAttr.array[baseIdx + 4] = n.position.y;
        posAttr.array[baseIdx + 5] = n.position.z;
      });
      posAttr.needsUpdate = true;

      coreMat.opacity = 0.95 * targetOpacity;
      coreWireMat.opacity = 0.85 * targetOpacity;
      nodeMat.opacity = 0.92 * targetOpacity;
      lineMat.opacity = (0.55 + explode * 0.3) * targetOpacity;
      gpuRingMat.opacity = 0.88 * targetOpacity;
      cpuRingMat.opacity = 0.78 * targetOpacity;
    },
  };
}

function buildPhotographySculpture(): SculptureRig {
  const group = new THREE.Group();
  const parts: ExplodePart[] = [];
  const materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = [];
  const wireMaterials: Array<THREE.LineBasicMaterial | THREE.MeshBasicMaterial> = [];

  const accent = 0xf5b971;

  // 3 staggered mini contact-sheet frames using real photographs
  const shotUrls = [
    { url: '/assets/photos/shot-06.webp', title: 'Golden Dusk', x: -0.34, y: 0.02, z: -0.18, rz: 0.09, ex: -0.58, ey: 0.06, ez: -0.18 },
    { url: '/assets/photos/shot-07.webp', title: 'Sunset Lantern', x: 0.0, y: 0.07, z: -0.06, rz: 0.0, ex: 0.0, ey: 0.2, ez: -0.08 },
    { url: '/assets/photos/shot-11.webp', title: 'Light in Hand', x: 0.34, y: -0.01, z: -0.16, rz: -0.09, ex: 0.58, ey: -0.04, ez: -0.16 },
  ];

  const photoFrameMat = new THREE.MeshStandardMaterial({
    color: 0x161412,
    metalness: 0.7,
    roughness: 0.28,
    transparent: true,
    opacity: 0.95,
  });
  materials.push(photoFrameMat);

  const photoMats: THREE.MeshBasicMaterial[] = [];
  shotUrls.forEach((shot) => {
    const fGroup = new THREE.Group();
    const back = new THREE.Mesh(createRoundedSlabGeometry(0.56, 0.72, 0.024, 0.03, 0.01), photoFrameMat);
    fGroup.add(back);

    const { texture } = loadCoverTexture(shot.url, 0.78, shot.title, '#F5B971');
    const pMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.96 });
    wireMaterials.push(pMat);
    photoMats.push(pMat);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.63), pMat);
    front.position.z = 0.025;
    fGroup.add(front);

    fGroup.position.set(shot.x, shot.y, shot.z);
    fGroup.rotation.z = shot.rz;
    group.add(fGroup);
    parts.push({
      obj: fGroup,
      restPos: fGroup.position.clone(),
      explodeOffset: new THREE.Vector3(shot.ex, shot.ey, shot.ez),
    });
  });

  // Metallic camera aperture torus ring + 6 iris blade fins
  const apertureGroup = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe6dccb,
    metalness: 0.9,
    roughness: 0.18,
    transparent: true,
    opacity: 0.92,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x262320,
    emissive: 0x451a03,
    emissiveIntensity: 0.22,
    metalness: 0.85,
    roughness: 0.26,
    transparent: true,
    opacity: 0.9,
  });
  const dotMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 1.0,
  });
  materials.push(metalMat, irisMat, dotMat);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.032, 16, 64), metalMat);
  apertureGroup.add(outerRing);

  const regDot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), dotMat);
  regDot.position.set(0, 0.44, 0.038);
  apertureGroup.add(regDot);

  const irisBlades: THREE.Mesh[] = [];
  const bladeGeo = new THREE.BoxGeometry(0.24, 0.08, 0.012);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, irisMat);
    blade.position.set(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.01);
    blade.rotation.z = a + 0.62;
    apertureGroup.add(blade);
    irisBlades.push(blade);
  }

  apertureGroup.position.set(0, 0.02, 0.22);
  group.add(apertureGroup);
  parts.push({
    obj: apertureGroup,
    restPos: apertureGroup.position.clone(),
    explodeOffset: new THREE.Vector3(0, 0.06, 0.46),
  });

  return {
    group,
    parts,
    materials,
    wireMaterials,
    update(time, _dt, explode, dim) {
      const targetOpacity = 1 - dim;
      group.rotation.y = Math.sin(time * 0.52) * 0.14;
      apertureGroup.rotation.z = time * 0.16;

      // Smoothly open iris blades on hover/inspection
      const bladeRadius = 0.29 + explode * 0.095;
      irisBlades.forEach((b, i) => {
        const a = (i / 6) * Math.PI * 2;
        b.position.x = Math.cos(a) * bladeRadius;
        b.position.y = Math.sin(a) * bladeRadius;
        b.rotation.z = a + 0.62 - explode * 0.34;
      });

      photoFrameMat.opacity = 0.95 * targetOpacity;
      photoMats.forEach((m) => {
        m.opacity = 0.96 * targetOpacity;
      });
      metalMat.opacity = 0.92 * targetOpacity;
      irisMat.opacity = 0.9 * targetOpacity;
      dotMat.opacity = targetOpacity;
    },
  };
}

function buildSculptureForProject(projectId: string): SculptureRig {
  switch (projectId) {
    case 'velora':
      return buildVeloraSculpture();
    case 'vela':
      return buildVelaSculpture();
    case 'velflow':
      return buildVelFlowSculpture();
    case 'local-ollama':
      return buildOllamaSculpture();
    default:
      return buildPhotographySculpture();
  }
}

function createBuildLabelTexture(project: Project, isDark: boolean): THREE.Texture {
  const w = 680;
  const h = 156;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const bg = isDark ? 'rgba(13, 15, 22, 0.94)' : 'rgba(247, 246, 242, 0.96)';
  const border = isDark ? 'rgba(244, 243, 239, 0.18)' : 'rgba(17, 17, 19, 0.16)';
  const ink = isDark ? '#F4F3EF' : '#111113';
  const muted = isDark ? 'rgba(244, 243, 239, 0.82)' : 'rgba(17, 17, 19, 0.78)';
  const subLabelMuted = isDark ? 'rgba(244, 243, 239, 0.72)' : 'rgba(17, 17, 19, 0.68)';
  const accent = isDark ? project.accentColor : '#18181B';

  drawRoundedRect(ctx, 3, 3, w - 6, h - 6, 24);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Accent vertical notch
  drawRoundedRect(ctx, 20, 32, 6, h - 64, 3);
  ctx.fillStyle = project.accentColor;
  ctx.fill();

  // Eyebrow + Title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = accent;
  ctx.fillText(`${project.index} / ${project.category.toUpperCase()}`, 44, 22);

  ctx.font = `600 36px ${FONT_SERIF}`;
  ctx.fillStyle = ink;
  ctx.fillText(project.title, 44, 48, w - 230);

  ctx.font = `500 22px ${FONT_SANS}`;
  ctx.fillStyle = muted;
  ctx.fillText(project.subtitle, 44, 98, w - 230);

  // Right metric pill
  const topMetric = project.metrics[0];
  if (topMetric) {
    const pillW = 154;
    const pillH = 68;
    const px = w - pillW - 22;
    const py = Math.round((h - pillH) / 2);
    drawRoundedRect(ctx, px, py, pillW, pillH, 16);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(17,17,19,0.05)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 22px ${FONT_MONO}`;
    ctx.fillStyle = ink;
    ctx.fillText(topMetric.value, px + pillW / 2, py + 25, pillW - 18);

    ctx.font = `500 12px ${FONT_MONO}`;
    ctx.fillStyle = subLabelMuted;
    const shortLabel = topMetric.label.split(' ').slice(0, 2).join(' ').toUpperCase();
    ctx.fillText(shortLabel, px + pillW / 2, py + 50, pillW - 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

function createTelemetryPillTexture(
  metric: string,
  label: string,
  accentColor: string,
  isDark: boolean
): THREE.Texture {
  const w = 420;
  const h = 92;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const bg = isDark ? 'rgba(12, 14, 21, 0.88)' : 'rgba(247, 246, 242, 0.92)';
  const border = isDark ? 'rgba(244, 243, 239, 0.16)' : 'rgba(17, 17, 19, 0.15)';
  const ink = isDark ? '#F4F3EF' : '#111113';
  const muted = isDark ? 'rgba(244, 243, 239, 0.6)' : 'rgba(17, 17, 19, 0.6)';

  drawRoundedRect(ctx, 2, 2, w - 4, h - 4, 44);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Status dot
  ctx.beginPath();
  ctx.arc(34, h / 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 28px ${FONT_MONO}`;
  ctx.fillStyle = ink;
  ctx.fillText(metric, 58, h / 2 + 1);

  const mw = ctx.measureText(metric).width;
  ctx.font = `500 16px ${FONT_MONO}`;
  ctx.fillStyle = muted;
  ctx.fillText(label, 72 + mw, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

/**
 * Renders the razor-sharp in-canvas 3D Case Study Dossier panel displayed on the right
 * side whenever a visitor clicks any build to inspect it.
 */
function createCaseStudyDossierTexture(project: Project, isDark: boolean): THREE.Texture {
  const w = 1280;
  const h = 1240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const bg = isDark ? '#0D1017' : '#F8F7F3';
  const cardAlt = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(17,17,19,0.04)';
  const border = isDark ? 'rgba(244,243,239,0.16)' : 'rgba(17,17,19,0.14)';
  const ink = isDark ? '#F4F3EF' : '#111113';
  const muted = isDark ? 'rgba(244,243,239,0.72)' : 'rgba(17,17,19,0.68)';
  const subtle = isDark ? 'rgba(244,243,239,0.48)' : 'rgba(17,17,19,0.48)';
  const accent = isDark ? project.accentColor : '#18181B';
  const pad = 64;
  const innerW = w - pad * 2;

  ctx.clearRect(0, 0, w, h);
  drawRoundedRect(ctx, 4, 4, w - 8, h - 8, 32);
  ctx.fillStyle = bg;
  ctx.fill();

  // Top subtle accent glow wash
  const sheen = ctx.createLinearGradient(0, 0, w, 260);
  sheen.addColorStop(0, isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.65)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Accent hairline strip along top
  drawRoundedRect(ctx, pad, 0, 180, 6, 3);
  ctx.fillStyle = project.accentColor;
  ctx.fill();

  let y = 52;

  // Eyebrow + category
  ctx.textBaseline = 'top';
  ctx.font = `500 21px ${FONT_MONO}`;
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.fillText(`${project.index} / CASE STUDY · ${project.year}`, pad, y);

  ctx.textAlign = 'right';
  ctx.fillStyle = subtle;
  ctx.fillText(project.category.toUpperCase(), w - pad, y);
  y += 40;

  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(w - pad, y);
  ctx.stroke();
  y += 28;

  // Title + subtitle
  ctx.textAlign = 'left';
  ctx.font = `italic 500 72px ${FONT_SERIF}`;
  ctx.fillStyle = ink;
  ctx.fillText(project.title, pad, y);
  y += 80;

  ctx.font = `500 28px ${FONT_SANS}`;
  ctx.fillStyle = accent;
  ctx.fillText(project.subtitle, pad, y);
  y += 48;

  // Summary
  ctx.font = `400 23px ${FONT_SANS}`;
  ctx.fillStyle = muted;
  const sumLines = wrapLines(ctx, project.summary, innerW, 4);
  sumLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += 33;
  });
  y += 24;

  // 4 Metrics grid
  const gap = 16;
  const colW = (innerW - gap * 3) / 4;
  const cardH = 112;
  project.metrics.slice(0, 4).forEach((m, i) => {
    const mx = pad + i * (colW + gap);
    drawRoundedRect(ctx, mx, y, colW, cardH, 16);
    ctx.fillStyle = cardAlt;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `600 30px ${FONT_MONO}`;
    ctx.fillStyle = ink;
    ctx.fillText(m.value, mx + 18, y + 20, colW - 36);

    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillStyle = subtle;
    const ml = wrapLines(ctx, m.label, colW - 36, 2);
    ml.forEach((line, li) => {
      ctx.fillText(line, mx + 18, y + 66 + li * 20);
    });
  });
  y += cardH + 34;

  // Two-column Challenge & Approach
  const halfGap = 36;
  const halfW = (innerW - halfGap) / 2;

  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = accent;
  ctx.fillText('01 / CHALLENGE', pad, y);
  ctx.fillText('02 / APPROACH', pad + halfW + halfGap, y);
  y += 30;

  ctx.font = `400 20px ${FONT_SANS}`;
  ctx.fillStyle = muted;
  const chalLines = wrapLines(ctx, project.challenge, halfW, 7);
  const appLines = wrapLines(ctx, project.approach, halfW, 7);
  const maxBlockLines = Math.max(chalLines.length, appLines.length);

  chalLines.forEach((line, i) => {
    ctx.fillText(line, pad, y + i * 28);
  });
  appLines.forEach((line, i) => {
    ctx.fillText(line, pad + halfW + halfGap, y + i * 28);
  });
  y += maxBlockLines * 28 + 30;

  // Deliverables
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(w - pad, y);
  ctx.stroke();
  y += 24;

  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = accent;
  ctx.fillText('DELIVERABLES', pad, y);
  y += 32;

  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.fillStyle = ink;
  project.deliverables.slice(0, 4).forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const dx = pad + col * (halfW + halfGap);
    const dy = y + row * 40;

    ctx.beginPath();
    ctx.arc(dx + 7, dy + 11, 5, 0, Math.PI * 2);
    ctx.fillStyle = project.accentColor;
    ctx.fill();

    const clipped = wrapLines(ctx, item, halfW - 24, 1)[0] ?? item;
    ctx.fillText(clipped, dx + 22, dy);
  });
  y += 98;

  // Tools chip row
  ctx.font = `500 17px ${FONT_MONO}`;
  let tx = pad;
  const chipH = 38;
  for (const tool of project.tools.slice(0, 8)) {
    const cw = Math.ceil(ctx.measureText(tool).width) + 28;
    if (tx + cw > w - pad) break;
    drawRoundedRect(ctx, tx, y, cw, chipH, 19);
    ctx.fillStyle = cardAlt;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tool, tx + 14, y + chipH / 2 + 1);
    tx += cw + 10;
  }

  // Footer
  const fy = h - 46;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, fy - 34);
  ctx.lineTo(w - pad, fy - 34);
  ctx.stroke();

  ctx.textBaseline = 'bottom';
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = subtle;
  ctx.fillText(project.role.toUpperCase(), pad, fy);

  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.fillText(project.client.toUpperCase(), w - pad, fy);

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function createBuildsChapter(callbacks: ChapterCallbacks): ChapterModule {
  const def = CHAPTERS[3];
  const group = new THREE.Group();
  group.position.set(def.station[0], def.station[1], def.station[2]);
  group.name = 'chapter-builds';

  const interactables: THREE.Object3D[] = [];
  let lastIsDark: boolean | null = null;
  let lastIsMobile = false;

  // --- Ambient star/dust cloud ---
  const dust = createDustField(260, [24, 13, 14], 0x9fb0cc, 0.065, 0.48, 303);
  dust.position.set(0, 0.2, -2.5);
  group.add(dust);

  // --- Chapter header above globe ---
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, 4.35, -1.6);
  group.add(headerGroup);

  const eyebrow = createTextPlane({
    text: '03 / SELECTED BUILDS',
    width: 4.8,
    canvasWidth: 1024,
    fontSize: 38,
    fontFamily: 'mono',
    fontWeight: 500,
    color: '#E6DCCB',
    align: 'center',
    letterSpacing: 6,
  });
  eyebrow.position.set(0, 0.62, 0);
  headerGroup.add(eyebrow);

  const heading = createTextPlane({
    text: 'Systems to Screen',
    width: 7.4,
    canvasWidth: 1400,
    fontSize: 132,
    fontFamily: 'serif',
    fontWeight: 500,
    italic: true,
    color: '#F4F3EF',
    align: 'center',
  });
  heading.position.set(0, -0.02, 0.05);
  headerGroup.add(heading);

  const subheading = createTextPlane({
    text: '5 Open-Source & Visual Works · Drag globe · Click any build to inspect',
    width: 7.6,
    canvasWidth: 1400,
    fontSize: 32,
    fontFamily: 'sans',
    fontWeight: 400,
    color: '#A1A1AA',
    align: 'center',
  });
  subheading.position.set(0, -0.78, 0.04);
  headerGroup.add(subheading);

  const headerRuleGeo = new THREE.PlaneGeometry(2.4, 0.012);
  const headerRuleMat = new THREE.MeshBasicMaterial({
    color: 0xe6dccb,
    transparent: true,
    opacity: 0.45,
  });
  const headerRule = new THREE.Mesh(headerRuleGeo, headerRuleMat);
  headerRule.position.set(0, -0.5, 0.02);
  headerGroup.add(headerRule);

  // --- Centerpiece BFCM-style Live Orbital Globe ---
  const globeAssembly = new THREE.Group();
  globeAssembly.position.copy(GLOBE_CENTER);
  group.add(globeAssembly);

  const globePivot = new THREE.Group();
  globePivot.rotation.set(INITIAL_GLOBE_ROT_X, INITIAL_GLOBE_ROT_Y, 0);
  globeAssembly.add(globePivot);

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d1018,
    emissive: 0x081320,
    emissiveIntensity: 0.45,
    metalness: 0.84,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
    iridescence: 0.35,
    iridescenceIOR: 1.4,
    transparent: true,
    opacity: 1,
  });
  const globeCore = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48), coreMat);
  globePivot.add(globeCore);

  // Subtle geodesic facet lattice just above surface
  const latticeMat = new THREE.MeshBasicMaterial({
    color: 0x4b5c78,
    wireframe: true,
    transparent: true,
    opacity: 0.09,
  });
  const globeLattice = new THREE.Mesh(new THREE.IcosahedronGeometry(GLOBE_RADIUS * 1.006, 2), latticeMat);
  globePivot.add(globeLattice);

  // Crisp latitude / longitude wireframe shell
  const latLonWire = createLatLonWireframe(GLOBE_RADIUS * 1.012);
  globePivot.add(latLonWire);

  // Fresnel rim glow shell (non-rotating view-aligned around assembly)
  const atmoMat = createGlobeAtmosphereMaterial();
  const atmoShell = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS * 1.075, 48, 36), atmoMat);
  globeAssembly.add(atmoShell);

  // City / system nodes + pulsing surface rings
  const cityVecs = GLOBE_CITIES.map((c) => latLonToVec3(c.lat, c.lon, GLOBE_RADIUS * 1.018));
  const nodePulseRings: Array<{ mesh: THREE.Mesh; phase: number; isHub: boolean }> = [];
  const cityDotMat = new THREE.MeshBasicMaterial({ color: 0xe6dccb, transparent: true, opacity: 1 });
  const hubDotMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 1 });

  GLOBE_CITIES.forEach((city, idx) => {
    const p = cityVecs[idx];
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(city.isHub ? 0.055 : 0.032, 12, 12),
      city.isHub ? hubDotMat : cityDotMat
    );
    dot.position.copy(p);
    globePivot.add(dot);

    const ringMat = new THREE.MeshBasicMaterial({
      color: city.isHub ? 0x7dd3fc : 0xe6dccb,
      transparent: true,
      opacity: city.isHub ? 0.85 : 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.052, 0.072, 24), ringMat);
    pulseRing.position.copy(p).multiplyScalar(1.006);
    pulseRing.lookAt(p.clone().multiplyScalar(2));
    globePivot.add(pulseRing);
    nodePulseRings.push({ mesh: pulseRing, phase: idx * 0.55, isHub: Boolean(city.isHub) });
  });

  // Animated Great-Circle Data Arcs + traveling glowing pulse dots
  const arcMaterials: THREE.MeshBasicMaterial[] = [];
  const arcPulses: Array<{
    curve: THREE.QuadraticBezierCurve3;
    dot: THREE.Mesh;
    tail: THREE.Mesh;
    dotMat: THREE.MeshBasicMaterial;
    tailMat: THREE.MeshBasicMaterial;
    speed: number;
    offset: number;
  }> = [];

  const arcColors = [0x7dd3fc, 0x38bdf8, 0xe6dccb, 0xa3e635, 0xf5b971];
  const pulseGeo = new THREE.SphereGeometry(0.038, 10, 10);
  const tailGeo = new THREE.SphereGeometry(0.024, 8, 8);

  GLOBE_ARC_PAIRS.forEach(([ai, bi], idx) => {
    const color = arcColors[idx % arcColors.length];
    const curve = createGlobeArcCurve(cityVecs[ai], cityVecs[bi], GLOBE_RADIUS, 0.14 + (idx % 3) * 0.08);
    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.008, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    arcMaterials.push(tubeMat);
    const arcMesh = new THREE.Mesh(tubeGeo, tubeMat);
    globePivot.add(arcMesh);

    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96 });
    const tMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65 });
    const dot = new THREE.Mesh(pulseGeo, pMat);
    const tail = new THREE.Mesh(tailGeo, tMat);
    globePivot.add(dot, tail);
    arcPulses.push({
      curve,
      dot,
      tail,
      dotMat: pMat,
      tailMat: tMat,
      speed: 0.16 + (idx % 4) * 0.045,
      offset: idx * 0.19,
    });
  });

  // Two tilted precision orbital halo rings with drifting tick nodes
  const haloRingAMat = new THREE.MeshStandardMaterial({
    color: 0xe6dccb,
    emissive: 0x3b4d66,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.56,
  });
  const haloRingBMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.3,
    metalness: 0.82,
    roughness: 0.22,
    transparent: true,
    opacity: 0.4,
  });

  const haloPivotA = new THREE.Group();
  haloPivotA.rotation.set(1.18, 0.22, 0.18);
  const haloRingA = new THREE.Mesh(new THREE.TorusGeometry(GLOBE_RADIUS + 0.64, 0.012, 10, 128), haloRingAMat);
  haloPivotA.add(haloRingA);
  const tickBallGeo = new THREE.SphereGeometry(0.032, 10, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(tickBallGeo, cityDotMat);
    b.position.set(Math.cos(a) * (GLOBE_RADIUS + 0.64), Math.sin(a) * (GLOBE_RADIUS + 0.64), 0);
    haloPivotA.add(b);
  }
  globeAssembly.add(haloPivotA);

  const haloPivotB = new THREE.Group();
  haloPivotB.rotation.set(1.42, -0.46, -0.28);
  const haloRingB = new THREE.Mesh(new THREE.TorusGeometry(GLOBE_RADIUS + 1.0, 0.0085, 8, 128), haloRingBMat);
  haloPivotB.add(haloRingB);
  const beaconGeo = new THREE.OctahedronGeometry(0.044, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const b = new THREE.Mesh(beaconGeo, hubDotMat);
    b.position.set(Math.cos(a) * (GLOBE_RADIUS + 1.0), Math.sin(a) * (GLOBE_RADIUS + 1.0), 0);
    haloPivotB.add(b);
  }
  globeAssembly.add(haloPivotB);

  // Invisible drag collider on the globe core so users clearly orbit when dragging over globe
  let globeVelY = 0;
  let globeVelX = 0;

  // --- Floating Telemetry Strip Plaques around globe ---
  const telemetryMeshes: Array<{
    mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    basePos: THREE.Vector3;
    metric: string;
    label: string;
    accent: string;
  }> = [];

  TELEMETRY_PILLS.forEach((pill) => {
    const tex = createTelemetryPillTexture(pill.metric, pill.label, pill.accent, true);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.43), mat);
    mesh.position.set(pill.pos[0], pill.pos[1], pill.pos[2]);
    mesh.rotation.y = pill.yaw;
    group.add(mesh);
    telemetryMeshes.push({
      mesh,
      basePos: mesh.position.clone(),
      metric: pill.metric,
      label: pill.label,
      accent: pill.accent,
    });
  });

  // --- 5 Orbiting Builds with Screenshot + Bespoke Exploded 3D Sculpture + Dossier ---
  const buildNodes: BuildNode[] = PROJECTS.map((project, index) => {
    const placement = BUILD_PLACEMENTS[index];
    const root = new THREE.Group();
    root.position.set(placement.pos[0], placement.pos[1], placement.pos[2]);
    root.rotation.set(placement.pitch ?? 0, placement.yaw, 0);
    group.add(root);

    const visualGroup = new THREE.Group();
    root.add(visualGroup);

    const accentColor = new THREE.Color(project.accentColor);

    // Beveled frame slab
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x13151d,
      metalness: 0.72,
      roughness: 0.28,
      transparent: true,
      opacity: 0.96,
    });
    const frameSlab = new THREE.Mesh(createRoundedSlabGeometry(2.58, 1.66, 0.075, 0.08, 0.024), frameMat);
    frameSlab.position.z = -0.02;
    visualGroup.add(frameSlab);

    // Real screenshot plane (1.6 aspect)
    const { texture: screenTex } = loadCoverTexture(project.heroImage, 1.6, project.title, project.accentColor);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, opacity: 0.98 });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.525), screenMat);
    screenPlane.position.z = 0.046;
    visualGroup.add(screenPlane);

    // Crisp hairline border loop
    const borderLine = createRectBorderLoop(2.54, 1.62, accentColor.getHex(), 0.45, 0.052);
    visualGroup.add(borderLine);

    // Top edge glowing accent index strip
    const topBarMat = new THREE.MeshBasicMaterial({
      color: accentColor.getHex(),
      transparent: true,
      opacity: 0.85,
    });
    const topBar = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.028), topBarMat);
    topBar.position.set(-0.84, 0.86, 0.052);
    visualGroup.add(topBar);

    // Crisp floating title/index plaque beneath frame
    const labelTex = createBuildLabelTexture(project, true);
    const labelMat = new THREE.MeshBasicMaterial({
      map: labelTex,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
    });
    const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 0.56), labelMat);
    labelMesh.position.set(0, -1.16, 0.07);
    visualGroup.add(labelMesh);

    // Bespoke procedural Chawan-style exploded 3D sculpture hovering above screenshot
    const sculpture = buildSculptureForProject(project.id);
    sculpture.group.position.set(0, 1.38, 0.12);
    sculpture.group.scale.setScalar(0.88);
    visualGroup.add(sculpture.group);

    // Generous invisible raycast hit plane covering screenshot + sculpture + label
    const hitMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.85, 3.65),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    hitMesh.position.set(0, 0.28, 0.15);
    hitMesh.userData.buildIndex = index;
    visualGroup.add(hitMesh);
    interactables.push(hitMesh);

    // In-Canvas 3D Case Study Dossier panel (right side when inspecting)
    const dossierGroup = new THREE.Group();
    dossierGroup.position.set(3.45, 0.36, 0.24);
    dossierGroup.rotation.y = -0.06;
    dossierGroup.visible = false;
    root.add(dossierGroup);

    const dossierBackingMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e15,
      metalness: 0.65,
      roughness: 0.32,
      transparent: true,
      opacity: 0,
    });
    const dossierBacking = new THREE.Mesh(
      createRoundedSlabGeometry(3.68, 3.58, 0.055, 0.1, 0.022),
      dossierBackingMat
    );
    dossierBacking.position.z = -0.04;
    dossierGroup.add(dossierBacking);

    const dossierMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const dossierMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.49), dossierMat);
    dossierMesh.position.z = 0.02;
    dossierGroup.add(dossierMesh);

    const dossierBorder = createRectBorderLoop(3.66, 3.56, accentColor.getHex(), 0, 0.024);
    dossierGroup.add(dossierBorder);

    return {
      index,
      project,
      accentColor,
      root,
      visualGroup,
      frameMat,
      borderLine,
      screenMat,
      topBarMat,
      labelMesh,
      sculpture,
      hitMesh,
      dossierGroup,
      dossierMesh,
      dossierBackingMat,
      dossierBorder,
      dossierTextureBuilt: false,
      dossierIsDark: null,
      hoverAmount: 0,
      explodeAmount: 0,
      dimAmount: 0,
      dossierAlpha: 0,
      currentPos: new THREE.Vector3(...placement.pos),
      currentYaw: placement.yaw,
      currentPitch: placement.pitch ?? 0,
    };
  });

  function ensureDossierTexture(node: BuildNode, isDark: boolean) {
    if (node.dossierTextureBuilt && node.dossierIsDark === isDark) return;
    const oldMap = node.dossierMesh.material.map;
    const nextTex = createCaseStudyDossierTexture(node.project, isDark);
    node.dossierMesh.material.map = nextTex;
    node.dossierMesh.material.needsUpdate = true;
    oldMap?.dispose();
    node.dossierTextureBuilt = true;
    node.dossierIsDark = isDark;
  }

  function refreshAllThemeTextures(palette: PaletteTokens) {
    const isDark = palette.isDark;
    const ink = isDark ? '#F4F3EF' : '#111113';
    const muted = isDark ? '#A1A1AA' : '#58585F';
    const eyebrowColor = isDark ? '#E6DCCB' : '#7C5D3D';

    updateTextPlane(eyebrow, { color: eyebrowColor });
    updateTextPlane(heading, { color: ink });
    updateTextPlane(subheading, { color: muted });
    headerRuleMat.color.setHex(isDark ? 0xe6dccb : 0x18181b);

    telemetryMeshes.forEach((pill) => {
      const oldMap = pill.mesh.material.map;
      pill.mesh.material.map = createTelemetryPillTexture(pill.metric, pill.label, pill.accent, isDark);
      pill.mesh.material.needsUpdate = true;
      oldMap?.dispose();
    });

    buildNodes.forEach((node) => {
      const oldLabel = node.labelMesh.material.map;
      node.labelMesh.material.map = createBuildLabelTexture(node.project, isDark);
      node.labelMesh.material.needsUpdate = true;
      oldLabel?.dispose();

      if (node.dossierTextureBuilt) {
        ensureDossierTexture(node, isDark);
      }
    });
  }

  function resolveBuildIndex(obj: THREE.Object3D | null): number | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (typeof cur.userData.buildIndex === 'number') {
        return cur.userData.buildIndex as number;
      }
      cur = cur.parent;
    }
    return null;
  }

  let hoveredBuildIndex: number | null = null;
  let overviewAlpha = 1;
  let lastInspectingIndex: number | null = null;
  const tmpVec = new THREE.Vector3();
  const tmpTail = new THREE.Vector3();
  const tmpCamPos = new THREE.Vector3();
  const tmpLookAt = new THREE.Vector3();

  return {
    id: 'work',
    index: 3,
    group,
    interactables,

    update(params: ChapterUpdateParams) {
      const { dt, time, pointer, palette, inspectTarget, isMobile } = params;
      lastIsMobile = isMobile;

      const inspectingIndex = inspectTarget && inspectTarget.kind === 'project' ? inspectTarget.index : null;
      const isInspecting = inspectingIndex !== null;

      if (inspectingIndex !== lastInspectingIndex) {
        lastInspectingIndex = inspectingIndex;
        hoveredBuildIndex = null;
        if (!isInspecting) {
          callbacks.setHoverHint(null);
        }
      }

      // Only rebuild CanvasTextures when theme dark/light mode actually flips
      if (lastIsDark !== palette.isDark) {
        lastIsDark = palette.isDark;
        refreshAllThemeTextures(palette);
      }

      // Smoothly isolate Case Study view: fade out globe, rings, telemetry, header, and non-selected builds
      overviewAlpha = damp(overviewAlpha, isInspecting ? 0 : 1, isInspecting ? 9 : 6.5, dt);
      const showOverview = overviewAlpha > 0.015;
      globeAssembly.visible = showOverview;
      headerGroup.visible = showOverview;

      // Sync metallic globe core & atmosphere with current finish palette
      coreMat.color.setHex(palette.isDark ? palette.surface : 0xd9d6ce);
      coreMat.emissive.setHex(palette.isDark ? palette.accentSecondary : 0x6b6f76);
      coreMat.emissiveIntensity = palette.isDark ? (palette.iridescence > 0.5 ? 0.42 : 0.22) : 0.08;
      coreMat.metalness = Math.max(0.32, palette.metalness);
      coreMat.roughness = Math.min(0.42, palette.roughness);
      coreMat.iridescence = Math.max(0.18, palette.iridescence);
      coreMat.opacity = overviewAlpha;
      coreMat.depthWrite = overviewAlpha > 0.5;

      cityDotMat.opacity = overviewAlpha;
      hubDotMat.opacity = overviewAlpha;

      const latMat = latLonWire.material;
      latMat.color.setHex(palette.isDark ? palette.accentHex : 0x3f3f46);
      latMat.opacity = (palette.isDark ? 0.28 : 0.22) * overviewAlpha;

      latticeMat.color.setHex(palette.wireColor);
      latticeMat.opacity = (palette.isDark ? 0.09 : 0.1) * overviewAlpha;

      atmoMat.uniforms.uColorA.value.setHex(palette.accentHex);
      atmoMat.uniforms.uColorB.value.setHex(palette.accentSecondary);
      atmoMat.uniforms.uIntensity.value =
        (palette.isDark ? (palette.iridescence > 0.5 ? 0.85 : 0.56) : 0.18) * overviewAlpha;

      haloRingAMat.color.setHex(palette.isDark ? 0xe6dccb : 0x27272a);
      haloRingAMat.opacity = (palette.isDark ? 0.52 : 0.34) * overviewAlpha;
      haloRingBMat.color.setHex(palette.isDark ? palette.accentHex : 0x52525b);
      haloRingBMat.opacity = (palette.isDark ? 0.36 : 0.24) * overviewAlpha;

      dust.material.color.setHex(palette.particleColor);
      dust.material.opacity = (palette.isDark ? 0.48 : 0.28) * (0.3 + 0.7 * overviewAlpha);
      dust.rotation.y = time * 0.015;

      // Subtle globe rotation + drag inertia damping (pauses auto-orbit while inspecting)
      const autoSpeed = isInspecting ? 0 : 0.09;
      globePivot.rotation.y += (autoSpeed + globeVelY) * dt;
      globePivot.rotation.x = THREE.MathUtils.clamp(
        globePivot.rotation.x + globeVelX * dt,
        -0.62,
        0.62
      );
      const decay = Math.exp(-4.2 * dt);
      globeVelY *= decay;
      globeVelX *= decay;

      // Orbiting halo rings drift gently
      haloPivotA.rotation.z = 0.18 + time * 0.08;
      haloPivotB.rotation.z = -0.28 - time * 0.055;

      // Animate city pulse rings
      nodePulseRings.forEach((nr) => {
        const cycle = (time * (nr.isHub ? 0.95 : 0.65) + nr.phase) % 1;
        const s = 0.8 + cycle * (nr.isHub ? 2.4 : 1.7);
        nr.mesh.scale.setScalar(s);
        const mat = nr.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - cycle) * (nr.isHub ? 0.9 : 0.58) * overviewAlpha;
      });

      // Animate traveling pulse dots along great-circle data arcs
      arcPulses.forEach((ap) => {
        const t = (time * ap.speed + ap.offset) % 1;
        const tTail = (t - 0.03 + 1) % 1;
        ap.curve.getPointAt(t, tmpVec);
        ap.curve.getPointAt(tTail, tmpTail);
        ap.dot.position.copy(tmpVec);
        ap.tail.position.copy(tmpTail);
        ap.dotMat.opacity = 0.96 * overviewAlpha;
        ap.tailMat.opacity = 0.65 * overviewAlpha;
      });
      arcMaterials.forEach((m) => {
        m.opacity = (palette.isDark ? 0.44 : 0.34) * overviewAlpha;
      });

      // Header fades out cleanly during Case Study inspection
      eyebrow.material.opacity = overviewAlpha;
      heading.material.opacity = overviewAlpha;
      subheading.material.opacity = overviewAlpha;
      headerRuleMat.opacity = overviewAlpha * 0.45;

      telemetryMeshes.forEach((pill, i) => {
        pill.mesh.visible = showOverview;
        pill.mesh.position.y = pill.basePos.y + Math.sin(time * 0.9 + i * 1.4) * 0.055;
        pill.mesh.material.opacity = 0.96 * overviewAlpha;
      });

      // Responsive placements
      const placements = isMobile ? MOBILE_PLACEMENTS : BUILD_PLACEMENTS;

      buildNodes.forEach((node) => {
        const targetPlacement = placements[node.index];
        node.currentPos.x = damp(node.currentPos.x, targetPlacement.pos[0], 5.5, dt);
        node.currentPos.y = damp(node.currentPos.y, targetPlacement.pos[1], 5.5, dt);
        node.currentPos.z = damp(node.currentPos.z, targetPlacement.pos[2], 5.5, dt);
        node.currentYaw = damp(node.currentYaw, targetPlacement.yaw, 5.5, dt);
        node.currentPitch = damp(node.currentPitch, targetPlacement.pitch ?? 0, 5.5, dt);

        node.root.position.copy(node.currentPos);
        node.root.rotation.set(node.currentPitch, node.currentYaw, 0);

        const isSelected = inspectingIndex === node.index;
        const isHovered = !isInspecting && hoveredBuildIndex === node.index;
        const targetDim = isInspecting && !isSelected ? 1 : 0;
        const targetExplode = isSelected ? 1 : isHovered ? 0.44 : 0;
        const targetHover = isHovered ? 1 : 0;

        node.hoverAmount = damp(node.hoverAmount, targetHover, 8, dt);
        node.explodeAmount = damp(node.explodeAmount, targetExplode, 6.5, dt);
        node.dimAmount = damp(node.dimAmount, targetDim, isInspecting ? 9 : 6.5, dt);

        // Hover / inspection poise on visualGroup
        const bobY = isInspecting ? 0 : Math.sin(time * 0.85 + node.index * 1.25) * 0.048;
        const liftY = node.hoverAmount * 0.14 + (isSelected ? -0.45 : 0);
        const liftZ = node.hoverAmount * 0.3 + (isSelected ? 0.18 : 0);
        const targetScale = isSelected ? 0.94 : 1 + node.hoverAmount * 0.055;

        node.visualGroup.position.set(0, bobY + liftY, liftZ);
        node.visualGroup.scale.setScalar(damp(node.visualGroup.scale.x, targetScale, 7, dt));
        node.visualGroup.rotation.y = damp(
          node.visualGroup.rotation.y,
          isSelected ? 0.06 : pointer.x * 0.065 * (0.35 + node.hoverAmount),
          6,
          dt
        );
        node.visualGroup.rotation.x = damp(
          node.visualGroup.rotation.x,
          isSelected ? -0.02 : -pointer.y * 0.04 * (0.35 + node.hoverAmount),
          6,
          dt
        );

        // Resting scale 0.88 keeps generous sky clearance around neighboring badges; expands cleanly on inspect
        const sculTargetY = isSelected ? 1.80 : 1.38 + node.hoverAmount * 0.16;
        const sculTargetZ = isSelected ? 0.46 : 0.12 + node.hoverAmount * 0.14;
        const sculTargetScale = isSelected ? 1.14 : 0.88 + node.hoverAmount * 0.12;
        const sculY = damp(node.sculpture.group.position.y, sculTargetY, 6, dt);
        const sculZ = damp(node.sculpture.group.position.z, sculTargetZ, 6, dt);
        const sculScale = damp(node.sculpture.group.scale.x, sculTargetScale, 6, dt);
        node.sculpture.group.position.set(0, sculY, sculZ);
        node.sculpture.group.scale.setScalar(sculScale);

        // Apply exploded offsets to every sub-part of the bespoke sculpture
        for (const part of node.sculpture.parts) {
          part.obj.position.lerpVectors(
            part.restPos,
            tmpVec.copy(part.restPos).add(part.explodeOffset),
            node.explodeAmount
          );
        }
        node.sculpture.update(time, dt, node.explodeAmount, node.dimAmount, palette);

        // Completely fade & hide non-selected builds during Case Study inspection
        const visAlpha = Math.max(0, 1 - node.dimAmount);
        node.visualGroup.visible = visAlpha > 0.015;
        node.frameMat.color.setHex(palette.isDark ? 0x13151d : 0xe9e6de);
        node.frameMat.opacity = 0.96 * visAlpha;
        node.frameMat.depthWrite = visAlpha > 0.5;
        node.screenMat.opacity = 0.98 * visAlpha;
        node.topBarMat.opacity = (0.72 + node.hoverAmount * 0.28) * visAlpha;
        node.borderLine.material.opacity =
          (isSelected ? 0.92 : isHovered ? 0.85 : 0.36) * visAlpha;

        // Hide small card label gently when full dossier is open right next to it
        const labelTargetOpacity = isSelected ? 0 : visAlpha * 0.98;
        node.labelMesh.material.opacity = damp(node.labelMesh.material.opacity, labelTargetOpacity, 7, dt);

        // Lazy dossier creation & crisp fade/slide animation
        if (isSelected) {
          ensureDossierTexture(node, palette.isDark);
        }
        const dossierTarget = isSelected ? 1 : 0;
        node.dossierAlpha = damp(node.dossierAlpha, dossierTarget, 6, dt);
        node.dossierGroup.visible = node.dossierAlpha > 0.01;
        if (node.dossierGroup.visible) {
          node.dossierGroup.position.x = 3.50 + node.dossierAlpha * 0.24;
          node.dossierMesh.material.opacity = node.dossierAlpha;
          node.dossierBackingMat.color.setHex(palette.isDark ? 0x0b0e15 : 0xe8e5dd);
          node.dossierBackingMat.opacity = node.dossierAlpha * 0.95;
          node.dossierBorder.material.opacity = node.dossierAlpha * 0.6;
        }
      });
    },

    onPointerMove(hitObject: THREE.Object3D | null) {
      const idx = resolveBuildIndex(hitObject);
      if (idx !== hoveredBuildIndex) {
        hoveredBuildIndex = idx;
        if (idx !== null) {
          callbacks.setHoverHint(`Inspect · ${PROJECTS[idx].title}`);
        } else {
          callbacks.setHoverHint(null);
        }
      }
    },

    onClick(hitObject: THREE.Object3D): boolean {
      const idx = resolveBuildIndex(hitObject);
      if (idx === null) return false;
      callbacks.inspectProject(PROJECTS[idx]);
      return true;
    },

    onDrag(dx: number, dy: number) {
      globeVelY += dx * 0.0085;
      globeVelX += dy * 0.0055;
      globeVelY = THREE.MathUtils.clamp(globeVelY, -2.4, 2.4);
      globeVelX = THREE.MathUtils.clamp(globeVelX, -1.2, 1.2);
    },

    getInspectPose(target: NonNullable<InspectTarget>): ChapterInspectPose | null {
      if (target.kind !== 'project') return null;
      const node = buildNodes.find((b) => b.index === target.index || b.project.id === target.project.id);
      if (!node) return null;

      group.updateMatrixWorld(true);

      // Frame left: exploded sculpture + screenshot | right: razor-sharp 3D dossier panel
      const dist = lastIsMobile ? 9.8 : 7.05;
      tmpLookAt.set(2.02, 0.36, 0.24);
      tmpCamPos.set(2.02, 0.42, 0.24 + dist);

      node.root.localToWorld(tmpLookAt);
      node.root.localToWorld(tmpCamPos);

      return {
        cameraPos: tmpCamPos.clone(),
        lookAt: tmpLookAt.clone(),
      };
    },

    onRefreshFonts() {
      const isDark = lastIsDark ?? true;
      updateTextPlane(eyebrow, {});
      updateTextPlane(heading, {});
      updateTextPlane(subheading, {});

      telemetryMeshes.forEach((pill) => {
        const oldMap = pill.mesh.material.map;
        pill.mesh.material.map = createTelemetryPillTexture(pill.metric, pill.label, pill.accent, isDark);
        pill.mesh.material.needsUpdate = true;
        oldMap?.dispose();
      });

      buildNodes.forEach((node) => {
        const oldLabel = node.labelMesh.material.map;
        node.labelMesh.material.map = createBuildLabelTexture(node.project, isDark);
        node.labelMesh.material.needsUpdate = true;
        oldLabel?.dispose();

        if (node.dossierTextureBuilt) {
          node.dossierIsDark = null;
          ensureDossierTexture(node, isDark);
        }
      });
    },

    dispose() {
      disposeObjectTree(group);
    },
  };
}
