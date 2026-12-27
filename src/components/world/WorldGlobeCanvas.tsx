import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { CursorMode, Project } from '../../types/portfolio';
import { gyroscope } from '../../utils/gyroscope';

export type WorldMood = 'obsidian' | 'iridescent' | 'monochrome';

export interface WorldGlobeCanvasProps {
  projects: Project[];
  mood: WorldMood;
  highlightedId: string | null;
  onSelectProject: (project: Project) => void;
  onHoverProject: (project: Project | null) => void;
  setCursor: (mode: CursorMode, label?: string) => void;
}

interface MoodPalette {
  wireframe: number;
  meridian: number;
  ringPrimary: number;
  ringSecondary: number;
  coreColor: number;
  coreEmissive: number;
  coreEmissiveIntensity: number;
  coreMetalness: number;
  coreRoughness: number;
  coreIridescence: number;
  keyLight: number;
  rimLightA: number;
  rimLightB: number;
  particleColor: number;
  cardBorder: number;
  cardBorderHover: number;
  fogColor: number;
}

const MOOD_PALETTES: Record<WorldMood, MoodPalette> = {
  obsidian: {
    wireframe: 0x8f97ad,
    meridian: 0x5c6478,
    ringPrimary: 0xe6dccb,
    ringSecondary: 0x6b88a8,
    coreColor: 0x161822,
    coreEmissive: 0x262d42,
    coreEmissiveIntensity: 0.45,
    coreMetalness: 0.86,
    coreRoughness: 0.22,
    coreIridescence: 0.25,
    keyLight: 0xf7f2e8,
    rimLightA: 0xd9c8b4,
    rimLightB: 0x6e8fb3,
    particleColor: 0xcbd4e6,
    cardBorder: 0x7b8399,
    cardBorderHover: 0xf4f0e6,
    fogColor: 0x070709,
  },
  iridescent: {
    wireframe: 0xb794ff,
    meridian: 0x5ce1e6,
    ringPrimary: 0xf472b6,
    ringSecondary: 0x38bdf8,
    coreColor: 0x24194a,
    coreEmissive: 0x5b21b6,
    coreEmissiveIntensity: 0.72,
    coreMetalness: 0.78,
    coreRoughness: 0.14,
    coreIridescence: 1.0,
    keyLight: 0xe0f2fe,
    rimLightA: 0x38e8ff,
    rimLightB: 0xf472b6,
    particleColor: 0xd8b4fe,
    cardBorder: 0x9f7aea,
    cardBorderHover: 0x67e8f9,
    fogColor: 0x090712,
  },
  monochrome: {
    wireframe: 0xd4d4d8,
    meridian: 0x71717a,
    ringPrimary: 0xffffff,
    ringSecondary: 0xa1a1aa,
    coreColor: 0xd4d4d8,
    coreEmissive: 0x3f3f46,
    coreEmissiveIntensity: 0.35,
    coreMetalness: 0.96,
    coreRoughness: 0.12,
    coreIridescence: 0.0,
    keyLight: 0xffffff,
    rimLightA: 0xf4f4f5,
    rimLightB: 0xa1a1aa,
    particleColor: 0xf4f4f5,
    cardBorder: 0xa1a1aa,
    cardBorderHover: 0xffffff,
    fogColor: 0x070709,
  },
};

interface CardNode {
  project: Project;
  group: THREE.Group;
  plane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  backing: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  border: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  basePos: THREE.Vector3;
  targetYaw: number;
  targetPitch: number;
  currentScale: number;
  fallbackTexture: THREE.CanvasTexture;
  loadedTexture: THREE.Texture | null;
}

function createBuildFallbackTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 406;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const accent = project.accentColor || '#e8dfd1';
    const bgPairs = [
      ['#10121c', '#1e2438'],
      ['#13111c', '#261e3a'],
      ['#101820', '#1a3242'],
      ['#141914', '#223322'],
      ['#1b1614', '#33261d'],
    ];
    const [bgA, bgB] = bgPairs[index % bgPairs.length];

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, bgA);
    grad.addColorStop(1, bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle editorial drafting grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 64; x < canvas.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 64; y < canvas.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Accent bar & telemetry header
    ctx.fillStyle = accent;
    ctx.fillRect(36, 36, 48, 3);
    ctx.font = '500 18px monospace';
    ctx.fillText(`BUILD // ${project.index}`, 36, 72);

    ctx.fillStyle = 'rgba(244,243,239,0.55)';
    ctx.font = '400 16px monospace';
    ctx.fillText(project.year, canvas.width - 84, 72);

    // Title & category lockup
    ctx.fillStyle = '#F4F3EF';
    ctx.font = '600 38px sans-serif';
    ctx.fillText(project.title, 36, canvas.height - 86);

    ctx.fillStyle = 'rgba(244,243,239,0.68)';
    ctx.font = '400 16px monospace';
    ctx.fillText(project.category.toUpperCase(), 36, canvas.height - 46);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCircleLoop(radius: number, segments = 96): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

function createParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function applyCoverTextureUV(texture: THREE.Texture, planeAspect: number): void {
  const image = texture.image as { width?: number; height?: number } | undefined;
  if (!image?.width || !image?.height) return;
  const imgAspect = image.width / image.height;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  if (imgAspect > planeAspect) {
    const scaleX = planeAspect / imgAspect;
    texture.repeat.set(scaleX, 1);
    texture.offset.set((1 - scaleX) / 2, 0);
  } else {
    const scaleY = imgAspect / planeAspect;
    texture.repeat.set(1, scaleY);
    texture.offset.set(0, (1 - scaleY) / 2);
  }
  texture.needsUpdate = true;
}

function normalizeAngleDelta(target: number, current: number): number {
  let delta = (target - current) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function WorldGlobeCanvas({
  projects,
  mood,
  highlightedId,
  onSelectProject,
  onHoverProject,
  setCursor,
}: WorldGlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [tooltipProject, setTooltipProject] = useState<Project | null>(null);

  const moodRef = useRef<WorldMood>(mood);
  const highlightedIdRef = useRef<string | null>(highlightedId);
  const onSelectProjectRef = useRef(onSelectProject);
  const onHoverProjectRef = useRef(onHoverProject);
  const setCursorRef = useRef(setCursor);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    highlightedIdRef.current = highlightedId;
  }, [highlightedId]);

  useEffect(() => {
    onSelectProjectRef.current = onSelectProject;
  }, [onSelectProject]);

  useEffect(() => {
    onHoverProjectRef.current = onHoverProject;
  }, [onHoverProject]);

  useEffect(() => {
    setCursorRef.current = setCursor;
  }, [setCursor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const initialWidth = Math.max(container.clientWidth, 300);
    const initialHeight = Math.max(container.clientHeight, 360);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(initialWidth, initialHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    // Allow natural 1-finger vertical page scroll on touchscreens; 2-finger touch & horizontal swipe orbit the globe
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialPalette = MOOD_PALETTES[moodRef.current];
    const fog = new THREE.FogExp2(initialPalette.fogColor, 0.042);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(42, initialWidth / initialHeight, 0.1, 80);
    let baseCamZ = 9.4;
    let zoomOffset = 0;
    let targetZoomOffset = 0;

    const computeBaseCamZ = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      if (w < 480) return 13.0;
      if (w < 768) return 11.2;
      if (aspect < 1.25) return 10.2;
      return 9.2;
    };

    const updateCameraLayout = (w: number, h: number) => {
      camera.aspect = w / Math.max(h, 1);
      baseCamZ = computeBaseCamZ(w, h);
      camera.position.set(0, 0, baseCamZ + zoomOffset);
      camera.updateProjectionMatrix();
    };
    updateCameraLayout(initialWidth, initialHeight);

    // Lighting rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(initialPalette.keyLight, 2.2);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLightA = new THREE.PointLight(initialPalette.rimLightA, 18, 24);
    rimLightA.position.set(-5.5, 3.2, 4.2);
    scene.add(rimLightA);

    const rimLightB = new THREE.PointLight(initialPalette.rimLightB, 16, 24);
    rimLightB.position.set(5.2, -3.5, -3.5);
    scene.add(rimLightB);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const GLOBE_RADIUS = 2.48;
    const ORBIT_RADIUS = 3.42;

    // 1. Central Geodesic Wireframe Sphere
    const geodesicIco = new THREE.IcosahedronGeometry(GLOBE_RADIUS, 2);
    const geodesicEdges = new THREE.EdgesGeometry(geodesicIco);
    geodesicIco.dispose();
    const wireframeMat = new THREE.LineBasicMaterial({
      color: initialPalette.wireframe,
      transparent: true,
      opacity: 0.22,
    });
    const geodesicWire = new THREE.LineSegments(geodesicEdges, wireframeMat);
    worldGroup.add(geodesicWire);

    // 2. Sculptural Latitude & Longitude Cartographic Grid
    const meridianGroup = new THREE.Group();
    const meridianMat = new THREE.LineBasicMaterial({
      color: initialPalette.meridian,
      transparent: true,
      opacity: 0.34,
    });

    const latitudes = [-60, -30, 0, 30, 60];
    latitudes.forEach((deg) => {
      const rad = (deg * Math.PI) / 180;
      const ringRadius = Math.cos(rad) * GLOBE_RADIUS * 1.004;
      const y = Math.sin(rad) * GLOBE_RADIUS * 1.004;
      const geo = createCircleLoop(ringRadius, 88);
      const loop = new THREE.LineLoop(geo, meridianMat);
      loop.position.y = y;
      meridianGroup.add(loop);
    });

    const meridianCount = 8;
    for (let i = 0; i < meridianCount; i++) {
      const geo = createCircleLoop(GLOBE_RADIUS * 1.004, 88);
      const loop = new THREE.LineLoop(geo, meridianMat);
      loop.rotation.z = Math.PI / 2;
      loop.rotation.y = (i / meridianCount) * Math.PI;
      meridianGroup.add(loop);
    }
    worldGroup.add(meridianGroup);

    // 3. Softly Rotating Inner Crystalline Core + Orbital Halo Rings
    const coreGroup = new THREE.Group();
    worldGroup.add(coreGroup);

    const coreGeo = new THREE.IcosahedronGeometry(GLOBE_RADIUS * 0.35, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: initialPalette.coreColor,
      emissive: initialPalette.coreEmissive,
      emissiveIntensity: initialPalette.coreEmissiveIntensity,
      metalness: initialPalette.coreMetalness,
      roughness: initialPalette.coreRoughness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      iridescence: initialPalette.coreIridescence,
      iridescenceIOR: 1.45,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    const innerCageSource = new THREE.IcosahedronGeometry(GLOBE_RADIUS * 0.51, 0);
    const innerCageEdges = new THREE.EdgesGeometry(innerCageSource);
    innerCageSource.dispose();
    const innerCageMat = new THREE.LineBasicMaterial({
      color: initialPalette.ringPrimary,
      transparent: true,
      opacity: 0.45,
    });
    const innerCage = new THREE.LineSegments(innerCageEdges, innerCageMat);
    coreGroup.add(innerCage);

    const ringPrimaryGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 0.72, 0.008, 12, 120);
    const ringPrimaryMat = new THREE.MeshBasicMaterial({
      color: initialPalette.ringPrimary,
      transparent: true,
      opacity: 0.42,
    });
    const ringPrimary = new THREE.Mesh(ringPrimaryGeo, ringPrimaryMat);
    ringPrimary.rotation.x = Math.PI * 0.38;
    ringPrimary.rotation.y = Math.PI * 0.14;
    coreGroup.add(ringPrimary);

    const ringSecondaryGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 0.88, 0.006, 12, 120);
    const ringSecondaryMat = new THREE.MeshBasicMaterial({
      color: initialPalette.ringSecondary,
      transparent: true,
      opacity: 0.32,
    });
    const ringSecondary = new THREE.Mesh(ringSecondaryGeo, ringSecondaryMat);
    ringSecondary.rotation.x = -Math.PI * 0.28;
    ringSecondary.rotation.z = Math.PI * 0.22;
    coreGroup.add(ringSecondary);

    // 4. Ambient Floating Starfield / Dust Particles
    const particleCount = 300;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 4.4 + Math.random() * 7.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = r * Math.cos(phi);
      particlePositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleTex = createParticleTexture();
    const particleMat = new THREE.PointsMaterial({
      color: initialPalette.particleColor,
      map: particleTex,
      size: 0.09,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 5. 5 Real Build Showcase Cards (widescreen 1.42 x 0.90) orbiting cleanly around the sphere
    const cardWidth = 1.42;
    const cardHeight = 0.9;
    const cardAspect = cardWidth / cardHeight;
    const cardPlaneGeo = new THREE.PlaneGeometry(cardWidth, cardHeight);
    const cardBackingGeo = new THREE.PlaneGeometry(cardWidth + 0.06, cardHeight + 0.06);

    const bw = cardWidth / 2 + 0.034;
    const bh = cardHeight / 2 + 0.034;
    const borderGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-bw, -bh, 0.014),
      new THREE.Vector3(bw, -bh, 0.014),
      new THREE.Vector3(bw, bh, 0.014),
      new THREE.Vector3(-bw, bh, 0.014),
    ]);

    const textureLoader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const cardNodes: CardNode[] = [];
    const pickableMeshes: THREE.Object3D[] = [];
    let isDisposed = false;

    const totalCards = Math.max(projects.length, 1);
    const orbitalElevations = [0.24, -0.26, 0.3, -0.2, 0.06];

    projects.forEach((project, idx) => {
      // Even azimuthal distribution (72° apart for 5 builds) with balanced vertical wave
      const theta = (idx / totalCards) * Math.PI * 2 + 0.32;
      const yNorm = orbitalElevations[idx % orbitalElevations.length];
      const radial = Math.sqrt(Math.max(0.15, 1 - yNorm * yNorm));

      const basePos = new THREE.Vector3(
        Math.cos(theta) * radial * ORBIT_RADIUS,
        yNorm * ORBIT_RADIUS,
        Math.sin(theta) * radial * ORBIT_RADIUS
      );

      const targetYaw = -Math.atan2(basePos.x, basePos.z);
      const horizLen = Math.hypot(basePos.x, basePos.z);
      const targetPitch = Math.atan2(basePos.y, horizLen) * 0.7;

      const group = new THREE.Group();
      group.position.copy(basePos);

      const fallbackTexture = createBuildFallbackTexture(project, idx);
      const planeMat = new THREE.MeshBasicMaterial({
        map: fallbackTexture,
        transparent: true,
        opacity: 0.96,
      });
      const plane = new THREE.Mesh(cardPlaneGeo, planeMat);
      plane.userData = { project, cardIndex: idx };
      group.add(plane);
      pickableMeshes.push(plane);

      const backingMat = new THREE.MeshBasicMaterial({
        color: 0x0b0b10,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      });
      const backing = new THREE.Mesh(cardBackingGeo, backingMat);
      backing.position.z = -0.012;
      group.add(backing);

      const borderMat = new THREE.LineBasicMaterial({
        color: initialPalette.cardBorder,
        transparent: true,
        opacity: 0.42,
      });
      const border = new THREE.LineLoop(borderGeo, borderMat);
      group.add(border);

      worldGroup.add(group);

      const node: CardNode = {
        project,
        group,
        plane,
        backing,
        border,
        basePos,
        targetYaw,
        targetPitch,
        currentScale: 1,
        fallbackTexture,
        loadedTexture: null,
      };
      cardNodes.push(node);

      textureLoader.load(
        project.heroImage,
        (tex) => {
          if (isDisposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAnisotropy;
          applyCoverTextureUV(tex, cardAspect);
          node.loadedTexture = tex;
          node.plane.material.map = tex;
          node.plane.material.needsUpdate = true;
        },
        undefined,
        () => {
          // Keep stylized build fallback cleanly on error
        }
      );
    });

    // Interaction & inertial orbit state
    let rotY = -0.25;
    let rotX = 0.12;
    let velY = 0;
    let velX = 0;

    // Mouse drag state
    let isMouseDragging = false;
    let activeMousePointerId: number | null = null;
    let mouseStartX = 0;
    let mouseStartY = 0;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let lastMouseMoveTime = 0;
    let mouseDragDistance = 0;

    // Touch state (supports 2-finger orbit + pinch-zoom AND 1-finger horizontal drag / tap)
    let touchMode: 'none' | 'single-pending' | 'single-orbit' | 'single-scroll' | 'two-finger' =
      'none';
    let touchStartX = 0;
    let touchStartY = 0;
    let lastTouchX = 0;
    let lastTouchY = 0;
    let lastTouchTime = 0;
    let lastPinchDist = 0;
    let touchMovedDist = 0;

    let hoveredNode: CardNode | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const tempWorldPos = new THREE.Vector3();
    const tempOutward = new THREE.Vector3();
    const tempProjected = new THREE.Vector3();
    const tmpColor = new THREE.Color();

    const positionTooltipEl = (x: number, y: number, visible: boolean) => {
      const el = tooltipRef.current;
      if (!el) return;
      if (visible) {
        el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
      } else {
        el.style.opacity = '0';
      }
    };

    const pickCardAtClient = (clientX: number, clientY: number): CardNode | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);

      if (hits.length > 0) {
        const hitMesh = hits[0].object;
        const found = cardNodes.find((n) => n.plane === hitMesh) || null;
        if (found) {
          found.group.getWorldPosition(tempWorldPos);
          if (tempWorldPos.z > -ORBIT_RADIUS * 0.55) {
            return found;
          }
        }
      }
      return null;
    };

    const updateHoveredCard = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const matched = pickCardAtClient(clientX, clientY);

      if (matched !== hoveredNode) {
        hoveredNode = matched;
        onHoverProjectRef.current(matched ? matched.project : null);
        setTooltipProject(matched && !isMouseDragging ? matched.project : null);
        if (!isMouseDragging) {
          if (matched) {
            setCursorRef.current('explore', 'OPEN');
          } else {
            setCursorRef.current('drag', 'ORBIT');
          }
        }
      }

      if (matched && !isMouseDragging && rect.width > 0 && rect.height > 0) {
        matched.group.getWorldPosition(tempProjected);
        tempProjected.project(camera);
        const sx = (tempProjected.x * 0.5 + 0.5) * rect.width;
        const sy = (-tempProjected.y * 0.5 + 0.5) * rect.height;
        positionTooltipEl(
          Math.max(108, Math.min(rect.width - 108, sx)),
          Math.max(64, Math.min(rect.height - 64, sy - 60)),
          true
        );
      } else {
        positionTooltipEl(0, 0, false);
      }

      return matched;
    };

    // --- Desktop Mouse Pointer Handlers ---
    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // Handled by dedicated multi-touch handlers below
      if (e.button !== 0) return;

      isMouseDragging = true;
      activeMousePointerId = e.pointerId;
      mouseStartX = e.clientX;
      mouseStartY = e.clientY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      lastMouseMoveTime = performance.now();
      mouseDragDistance = 0;
      velX = 0;
      velY = 0;
      setTooltipProject(null);
      positionTooltipEl(0, 0, false);
      setCursorRef.current('drag', 'ORBIT');
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic event capture errors
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;

      if (isMouseDragging && e.pointerId === activeMousePointerId) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        const nowMove = performance.now();
        const moveDt = Math.max((nowMove - lastMouseMoveTime) / 1000, 0.008);
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        lastMouseMoveTime = nowMove;
        mouseDragDistance = Math.hypot(e.clientX - mouseStartX, e.clientY - mouseStartY);

        const deltaYaw = dx * 0.0062;
        const deltaPitch = dy * 0.0062;

        rotY += deltaYaw;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + deltaPitch));

        velY = THREE.MathUtils.clamp(deltaYaw / moveDt, -7.5, 7.5);
        velX = THREE.MathUtils.clamp(deltaPitch / moveDt, -5.5, 5.5);
      } else {
        updateHoveredCard(e.clientX, e.clientY);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!isMouseDragging || e.pointerId !== activeMousePointerId) return;

      isMouseDragging = false;
      activeMousePointerId = null;

      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }

      if (mouseDragDistance < 6) {
        const clickedNode = pickCardAtClient(e.clientX, e.clientY);
        if (clickedNode) {
          hoveredNode = null;
          onHoverProjectRef.current(null);
          setTooltipProject(null);
          positionTooltipEl(0, 0, false);
          onSelectProjectRef.current(clickedNode.project);
        }
      } else {
        updateHoveredCard(e.clientX, e.clientY);
      }
    };

    const handlePointerCancel = () => {
      isMouseDragging = false;
      activeMousePointerId = null;
    };

    const handlePointerEnter = () => {
      if (!isMouseDragging) {
        setCursorRef.current('drag', 'ORBIT');
      }
    };

    const handlePointerLeave = () => {
      if (!isMouseDragging) {
        hoveredNode = null;
        onHoverProjectRef.current(null);
        setTooltipProject(null);
        positionTooltipEl(0, 0, false);
        setCursorRef.current('default');
      }
    };

    // --- True Two-Finger Touch Movement (2-finger 360° orbit + pinch zoom, 1-finger horiz orbit / tap, 1-finger vert page scroll) ---
    const handleTouchStart = (e: TouchEvent) => {
      const now = performance.now();
      if (e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        touchMode = 'two-finger';
        lastTouchX = (t0.clientX + t1.clientX) * 0.5;
        lastTouchY = (t0.clientY + t1.clientY) * 0.5;
        lastPinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        lastTouchTime = now;
        velX = 0;
        velY = 0;
      } else if (e.touches.length === 1 && touchMode !== 'two-finger') {
        const t0 = e.touches[0];
        touchMode = 'single-pending';
        touchStartX = t0.clientX;
        touchStartY = t0.clientY;
        lastTouchX = t0.clientX;
        lastTouchY = t0.clientY;
        lastTouchTime = now;
        touchMovedDist = 0;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const now = performance.now();
      const moveDt = Math.max((now - lastTouchTime) / 1000, 0.008);

      if (e.touches.length === 2) {
        // Two-finger smooth X/Y orbital drag + pinch zoom
        e.preventDefault();
        e.stopPropagation();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;
        const pinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

        if (touchMode !== 'two-finger') {
          touchMode = 'two-finger';
          lastTouchX = midX;
          lastTouchY = midY;
          lastPinchDist = pinchDist;
          lastTouchTime = now;
          return;
        }

        const dx = midX - lastTouchX;
        const dy = midY - lastTouchY;
        const dPinch = pinchDist - lastPinchDist;

        lastTouchX = midX;
        lastTouchY = midY;
        lastPinchDist = pinchDist;
        lastTouchTime = now;

        const deltaYaw = dx * 0.0085;
        const deltaPitch = dy * 0.0075;
        rotY += deltaYaw;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + deltaPitch));

        velY = THREE.MathUtils.clamp(deltaYaw / moveDt, -7.5, 7.5);
        velX = THREE.MathUtils.clamp(deltaPitch / moveDt, -5.5, 5.5);

        // Smooth pinch zoom
        targetZoomOffset = THREE.MathUtils.clamp(targetZoomOffset - dPinch * 0.014, -2.2, 2.4);
      } else if (e.touches.length === 1) {
        const t0 = e.touches[0];
        const totalDx = t0.clientX - touchStartX;
        const totalDy = t0.clientY - touchStartY;
        touchMovedDist = Math.hypot(totalDx, totalDy);

        if (touchMode === 'single-pending' && touchMovedDist > 7) {
          if (Math.abs(totalDx) > Math.abs(totalDy) * 1.15) {
            touchMode = 'single-orbit';
          } else {
            // Let 1-finger vertical scroll pass naturally to page scrolling
            touchMode = 'single-scroll';
          }
        }

        if (touchMode === 'single-orbit') {
          e.preventDefault();
          e.stopPropagation();
          const dx = t0.clientX - lastTouchX;
          lastTouchX = t0.clientX;
          lastTouchY = t0.clientY;
          lastTouchTime = now;

          const deltaYaw = dx * 0.0085;
          rotY += deltaYaw;
          velY = THREE.MathUtils.clamp(deltaYaw / moveDt, -7.5, 7.5);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        if (touchMode === 'single-pending' && touchMovedDist < 8 && e.changedTouches.length > 0) {
          const tap = e.changedTouches[0];
          const tappedNode = pickCardAtClient(tap.clientX, tap.clientY);
          if (tappedNode) {
            onSelectProjectRef.current(tappedNode.project);
          }
        }
        touchMode = 'none';
      } else if (e.touches.length === 1 && touchMode === 'two-finger') {
        // Transition cleanly when lifting one of two fingers
        touchMode = 'single-scroll';
      }
    };

    // --- Trackpad Two-Finger Pan & Pinch-Zoom Wheel Handler ---
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        // Two-finger trackpad pinch-zoom
        e.preventDefault();
        e.stopPropagation();
        targetZoomOffset = THREE.MathUtils.clamp(targetZoomOffset + e.deltaY * 0.015, -2.2, 2.4);
        return;
      }

      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);

      if (absX > absY && absX > 0.5) {
        // Two-finger trackpad horizontal pan smoothly orbits the globe without blocking vertical scroll
        e.preventDefault();
        e.stopPropagation();
        const deltaYaw = -e.deltaX * 0.0042;
        const deltaPitch = -e.deltaY * 0.0022;
        rotY += deltaYaw;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + deltaPitch));
        velY = THREE.MathUtils.clamp(deltaYaw * 16, -6.5, 6.5);
        velX = THREE.MathUtils.clamp(deltaPitch * 12, -4.0, 4.0);
      } else if (e.shiftKey) {
        // Shift + two-finger scroll orbits in both X and Y
        e.preventDefault();
        e.stopPropagation();
        const deltaYaw = -(e.deltaX || e.deltaY) * 0.0042;
        rotY += deltaYaw;
        velY = THREE.MathUtils.clamp(deltaYaw * 16, -6.5, 6.5);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerup', handlePointerUp);
    domEl.addEventListener('pointercancel', handlePointerCancel);
    domEl.addEventListener('pointerenter', handlePointerEnter);
    domEl.addEventListener('pointerleave', handlePointerLeave);
    domEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    domEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    domEl.addEventListener('touchend', handleTouchEnd, { passive: true });
    domEl.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    domEl.addEventListener('wheel', handleWheel, { passive: false });
    domEl.addEventListener('webglcontextlost', handleContextLost, false);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 280);
      const h = Math.max(Math.floor(entry.contentRect.height), 320);
      renderer.setSize(w, h, false);
      updateCameraLayout(w, h);
    });
    resizeObserver.observe(container);

    let isVisible = true;
    let rafId = 0;
    let lastTime = performance.now();
    let camParallaxX = 0;
    let camParallaxY = 0;

    const animate = (now: number) => {
      if (isDisposed || !isVisible) {
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;
      const elapsed = now * 0.001;

      const palette = MOOD_PALETTES[moodRef.current];
      const colorLerp = Math.min(1, dt * 4.5);

      wireframeMat.color.lerp(tmpColor.setHex(palette.wireframe), colorLerp);
      meridianMat.color.lerp(tmpColor.setHex(palette.meridian), colorLerp);
      innerCageMat.color.lerp(tmpColor.setHex(palette.ringPrimary), colorLerp);
      ringPrimaryMat.color.lerp(tmpColor.setHex(palette.ringPrimary), colorLerp);
      ringSecondaryMat.color.lerp(tmpColor.setHex(palette.ringSecondary), colorLerp);

      coreMat.color.lerp(tmpColor.setHex(palette.coreColor), colorLerp);
      coreMat.emissive.lerp(tmpColor.setHex(palette.coreEmissive), colorLerp);
      coreMat.emissiveIntensity +=
        (palette.coreEmissiveIntensity - coreMat.emissiveIntensity) * colorLerp;
      coreMat.metalness += (palette.coreMetalness - coreMat.metalness) * colorLerp;
      coreMat.roughness += (palette.coreRoughness - coreMat.roughness) * colorLerp;
      coreMat.iridescence += (palette.coreIridescence - coreMat.iridescence) * colorLerp;

      keyLight.color.lerp(tmpColor.setHex(palette.keyLight), colorLerp);
      rimLightA.color.lerp(tmpColor.setHex(palette.rimLightA), colorLerp);
      rimLightB.color.lerp(tmpColor.setHex(palette.rimLightB), colorLerp);
      particleMat.color.lerp(tmpColor.setHex(palette.particleColor), colorLerp);
      fog.color.lerp(tmpColor.setHex(palette.fogColor), colorLerp);

      // Smooth camera zoom + mobile gyroscope stereoscopic parallax
      zoomOffset += (targetZoomOffset - zoomOffset) * Math.min(1, dt * 8);
      const gyroActive = gyroscope.isActive();
      const targetCamX = gyroActive ? gyroscope.x * 0.78 : 0;
      const targetCamY = gyroActive ? -gyroscope.y * 0.54 : 0;
      const camLerp = Math.min(1, dt * 6.5);
      camParallaxX += (targetCamX - camParallaxX) * camLerp;
      camParallaxY += (targetCamY - camParallaxY) * camLerp;
      camera.position.set(camParallaxX, camParallaxY, baseCamZ + zoomOffset);
      camera.lookAt(0, 0, 0);

      rimLightA.position.x = Math.cos(elapsed * 0.45) * 5.8;
      rimLightA.position.z = Math.sin(elapsed * 0.45) * 5.2;
      rimLightB.position.x = Math.cos(elapsed * 0.35 + Math.PI) * 5.5;
      rimLightB.position.y = Math.sin(elapsed * 0.5) * 3.8;

      const isActivelyOrbiting =
        isMouseDragging || touchMode === 'two-finger' || touchMode === 'single-orbit';
      const externalHighlightId = highlightedIdRef.current;

      if (!isActivelyOrbiting) {
        const damping = Math.exp(-4.6 * dt);
        rotY += velY * dt;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + velX * dt));
        velY *= damping;
        velX *= damping;

        if (externalHighlightId) {
          const targetNode = cardNodes.find((n) => n.project.id === externalHighlightId);
          if (targetNode) {
            const dYaw = normalizeAngleDelta(targetNode.targetYaw, rotY);
            const dPitch = targetNode.targetPitch - rotX;
            rotY += dYaw * Math.min(1, dt * 4.2);
            rotX += dPitch * Math.min(1, dt * 4.2);
          }
        } else if (!hoveredNode) {
          rotY += 0.13 * dt + (gyroActive ? gyroscope.x * 0.18 * dt : 0);
          const restingPitch = gyroActive ? 0.12 + gyroscope.y * 0.24 : 0.12;
          rotX += (restingPitch - rotX) * Math.min(1, dt * (gyroActive ? 2.4 : 0.45));
        }
      }

      worldGroup.rotation.y = rotY;
      worldGroup.rotation.x = rotX;
      worldGroup.updateMatrixWorld();

      coreMesh.rotation.y = elapsed * 0.32;
      coreMesh.rotation.x = Math.sin(elapsed * 0.25) * 0.35;
      innerCage.rotation.y = -elapsed * 0.22;
      innerCage.rotation.z = elapsed * 0.14;
      ringPrimary.rotation.z = elapsed * 0.18;
      ringSecondary.rotation.y = -elapsed * 0.24;

      particles.rotation.y = elapsed * 0.028;
      particles.rotation.x = Math.sin(elapsed * 0.06) * 0.05;

      for (let i = 0; i < cardNodes.length; i++) {
        const node = cardNodes[i];
        const isFocused =
          node === hoveredNode ||
          (externalHighlightId !== null && node.project.id === externalHighlightId);

        const liftFactor = isFocused ? 1.08 : 1.0;
        tempOutward.copy(node.basePos).multiplyScalar(liftFactor);
        node.group.position.lerp(tempOutward, Math.min(1, dt * 8));

        node.group.lookAt(camera.position);

        node.group.getWorldPosition(tempWorldPos);
        const depthNorm = THREE.MathUtils.clamp(
          (tempWorldPos.z + ORBIT_RADIUS) / (ORBIT_RADIUS * 2),
          0,
          1
        );

        const targetScale = isFocused ? 1.16 : 0.88 + depthNorm * 0.16;
        node.currentScale += (targetScale - node.currentScale) * Math.min(1, dt * 9);
        node.group.scale.setScalar(node.currentScale);

        const targetOpacity = isFocused ? 1.0 : 0.44 + depthNorm * 0.56;
        node.plane.material.opacity +=
          (targetOpacity - node.plane.material.opacity) * Math.min(1, dt * 8);
        node.backing.material.opacity = node.plane.material.opacity * 0.9;

        const targetBorderColor = isFocused ? palette.cardBorderHover : palette.cardBorder;
        node.border.material.color.lerp(tmpColor.setHex(targetBorderColor), Math.min(1, dt * 8));
        const targetBorderOpacity = isFocused ? 0.98 : 0.2 + depthNorm * 0.32;
        node.border.material.opacity +=
          (targetBorderOpacity - node.border.material.opacity) * Math.min(1, dt * 8);
      }

      renderer.render(scene, camera);
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const nowVisible = Boolean(entry?.isIntersecting);
        if (nowVisible && !isVisible) {
          isVisible = true;
          lastTime = performance.now();
          if (!rafId && !isDisposed) {
            rafId = requestAnimationFrame(animate);
          }
        } else if (!nowVisible) {
          isVisible = false;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { rootMargin: '140px 0px' }
    );
    intersectionObserver.observe(container);

    rafId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('pointercancel', handlePointerCancel);
      domEl.removeEventListener('pointerenter', handlePointerEnter);
      domEl.removeEventListener('pointerleave', handlePointerLeave);
      domEl.removeEventListener('touchstart', handleTouchStart);
      domEl.removeEventListener('touchmove', handleTouchMove);
      domEl.removeEventListener('touchend', handleTouchEnd);
      domEl.removeEventListener('touchcancel', handleTouchEnd);
      domEl.removeEventListener('wheel', handleWheel);
      domEl.removeEventListener('webglcontextlost', handleContextLost);

      geodesicEdges.dispose();
      wireframeMat.dispose();
      meridianGroup.children.forEach((child) => {
        if (child instanceof THREE.LineLoop) {
          child.geometry.dispose();
        }
      });
      meridianMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      innerCageEdges.dispose();
      innerCageMat.dispose();
      ringPrimaryGeo.dispose();
      ringPrimaryMat.dispose();
      ringSecondaryGeo.dispose();
      ringSecondaryMat.dispose();
      particleGeo.dispose();
      particleTex.dispose();
      particleMat.dispose();

      cardPlaneGeo.dispose();
      cardBackingGeo.dispose();
      borderGeo.dispose();

      cardNodes.forEach((node) => {
        node.fallbackTexture.dispose();
        if (node.loadedTexture) {
          node.loadedTexture.dispose();
        }
        node.plane.material.dispose();
        node.backing.material.dispose();
        node.border.material.dispose();
      });

      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [projects]);

  if (webglError) {
    return (
      <div className="relative flex h-full w-full items-center justify-center px-6">
        <div className="grid w-full max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => onSelectProject(project)}
              onMouseEnter={() => setCursor('explore', 'OPEN')}
              onMouseLeave={() => setCursor('default')}
              className="group relative aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] text-left transition-transform duration-300 hover:-translate-y-1 hover:border-white/30"
            >
              <img
                src={project.heroImage}
                alt={project.title}
                className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3.5">
                <p className="font-mono text-[10px] tracking-[0.2em] text-white/60">
                  {project.index} &middot; {project.category}
                </p>
                <p className="font-sans text-sm font-medium text-[#F4F3EF]">{project.title}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D orbital globe of Sriram's 5 real builds with drag and two-finger orbit controls"
    >
      {/* GPU-composited Floating HUD Tooltip anchored to hovered 3D build card */}
      <div
        ref={tooltipRef}
        className="pointer-events-none absolute left-0 top-0 z-20 opacity-0 transition-opacity duration-150 will-change-transform"
        style={{ transform: 'translate3d(0px, 0px, 0) translate(-50%, -50%)' }}
      >
        {tooltipProject && (
          <div className="flex items-center gap-2.5 rounded-full border border-white/20 bg-[#0b0b10]/90 px-3.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <span className="font-mono text-[10px] tracking-[0.18em] text-white/55">
              {tooltipProject.index}
            </span>
            <span className="h-3 w-px bg-white/15" />
            <span className="whitespace-nowrap font-sans text-xs font-medium tracking-wide text-[#F4F3EF]">
              {tooltipProject.title}
            </span>
            <span className="hidden rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white/75 sm:inline-block">
              {tooltipProject.category}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
