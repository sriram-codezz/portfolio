import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { gyroscope } from '../../utils/gyroscope';

interface HeroPortraitCanvasProps {
  src: string;
  alt: string;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
}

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

    // 2x natural organic floating-hair displacement (multi-frequency slow-motion curls)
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

    // Deep Leica monochrome contrast curve (rich #0A0A0D ink blacks + crisp rim highlights)
    float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    float graded = clamp((luma - 0.04) * 1.16, 0.0, 1.0);
    graded = pow(graded, 1.18);
    vec3 col = vec3(graded * 0.985, graded * 0.985, graded * 0.99);

    // Subtle pointer-reactive backlit rim shimmer on fine floating hair edges
    float edgeMask = tex.a * (1.0 - tex.a) * 4.0 * hairMask;
    float rimShimmer = 0.07 * edgeMask * (0.58 + 0.42 * sin(uTime * 1.15 + uv.x * 8.0 - tipLag));
    col = clamp(col + vec3(rimShimmer), 0.0, 1.0);

    // Smooth bottom hem dissolve (stronger on mobile so collar melts cleanly above headline)
    float bottomFade = smoothstep(0.0, uBottomFade, uv.y);
    float finalAlpha = tex.a * bottomFade;

    if (finalAlpha < 0.004) discard;
    // Output premultiplied RGBA so browser WebGL compositing yields rich blacks with zero gray washout
    gl_FragColor = vec4(col * finalAlpha, finalAlpha);
  }
`;

export function HeroPortraitCanvas({
  src,
  alt,
  pointerRef,
}: HeroPortraitCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(getDpr());
    renderer.setClearColor(0x000000, 0);

    let width = Math.max(container.clientWidth || window.innerWidth, 1);
    let height = Math.max(container.clientHeight || window.innerHeight, 1);
    renderer.setSize(width, height);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      -10,
      10
    );
    camera.position.z = 5;

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uBottomFade: { value: 0.07 },
    };

    const geometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    const material = new THREE.ShaderMaterial({
      vertexShader: PORTRAIT_VERTEX_SHADER,
      fragmentShader: PORTRAIT_FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let imageAspect = 1640 / 1760;
    let textureLoaded = false;

    const layoutPortrait = () => {
      const isNarrow = width < 768;

      if (isNarrow) {
        const topOffset = Math.min(Math.max(height * 0.21, 168), 210);
        const targetW = Math.min(width * 0.94, 420);
        let drawW = targetW;
        let drawH = drawW / imageAspect;

        const maxAllowedH = height * 0.56;
        if (drawH > maxAllowedH) {
          drawH = maxAllowedH;
          drawW = drawH * imageAspect;
        }

        mesh.scale.set(drawW, drawH, 1);
        const centerY = height / 2 - topOffset - drawH / 2;
        mesh.position.set(0, centerY, 0);
        uniforms.uBottomFade.value = 0.22;
      } else {
        const topHeadroom = Math.min(height * 0.1, 92);
        const maxHeight = Math.max(height - topHeadroom, 260);
        const maxWidth = width * 0.88;

        let drawH = maxHeight;
        let drawW = drawH * imageAspect;

        if (drawW > maxWidth) {
          drawW = maxWidth;
          drawH = drawW / imageAspect;
        }

        mesh.scale.set(drawW, drawH, 1);
        mesh.position.set(0, -height / 2 + drawH / 2, 0);
        uniforms.uBottomFade.value = 0.07;
      }
    };

    layoutPortrait();

    let disposed = false;
    let loadedTexture: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(
      src,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        // Keep raw sRGB values untouched so ShaderMaterial renders exact deep monochrome blacks
        tex.colorSpace = THREE.NoColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        loadedTexture = tex;
        uniforms.uTexture.value = tex;

        const img = tex.image as HTMLImageElement | undefined;
        if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
          imageAspect = img.naturalWidth / img.naturalHeight;
        }
        textureLoaded = true;
        layoutPortrait();
        if (renderer) renderer.render(scene, camera);
      },
      undefined,
      () => {
        if (!disposed) setFallbackMode(true);
      }
    );

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || disposed) return;
      for (const entry of entries) {
        width = Math.max(entry.contentRect.width, 1);
        height = Math.max(entry.contentRect.height, 1);
        renderer.setPixelRatio(getDpr());
        renderer.setSize(width, height);
        camera.left = -width / 2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
        camera.updateProjectionMatrix();
        layoutPortrait();
      }
    });
    resizeObserver.observe(container);

    let isVisible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(container);

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    const smoothPointer = new THREE.Vector2(0, 0);

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - lastNow) / 1000, 0.033);
      lastNow = now;

      if (!isVisible || !renderer || !textureLoaded) return;

      elapsed += dt;

      const gyroActive = gyroscope.isActive();
      const targetX = gyroActive ? gyroscope.x * 0.62 : pointerRef.current.x;
      const targetY = gyroActive ? gyroscope.y * 0.56 : pointerRef.current.y;
      smoothPointer.x += (targetX - smoothPointer.x) * Math.min(1, dt * 5.2);
      smoothPointer.y += (targetY - smoothPointer.y) * Math.min(1, dt * 5.2);

      uniforms.uTime.value = elapsed;
      uniforms.uPointer.value.copy(smoothPointer);

      // Subtle stereoscopic parallax drift on desktop (and mobile when tilting phone)
      mesh.position.x = width >= 768 ? smoothPointer.x * -14 : smoothPointer.x * -18;
      if (width < 768) {
        const topOffset = Math.min(Math.max(height * 0.21, 168), 210);
        const drawH = mesh.scale.y;
        mesh.position.y = height / 2 - topOffset - drawH / 2 + smoothPointer.y * -12;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();

      geometry.dispose();
      material.dispose();
      if (loadedTexture) loadedTexture.dispose();

      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [src, pointerRef]);

  if (fallbackMode) {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-start justify-center overflow-hidden pt-44 md:items-end md:pt-16">
        <img
          src={src}
          alt={alt}
          className="max-h-[54vh] w-auto max-w-[94%] object-contain contrast-[1.12] md:h-full md:max-h-[88vh] md:object-bottom"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={alt}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
