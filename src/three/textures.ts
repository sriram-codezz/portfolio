import * as THREE from 'three';

const FONT_SERIF = '"Cormorant Garamond", Georgia, serif';
const FONT_SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const sharedTextureLoader = new THREE.TextureLoader();

export function configureCrispTexture<T extends THREE.Texture>(texture: T, maxAnisotropy = 8): T {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 20
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    if (words.length === 1 && words[0] === '') {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth || !current) {
        current = test;
      } else {
        lines.push(current);
        current = word;
        if (lines.length >= maxLines) return lines;
      }
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }
  return lines;
}

export type TextFontFamily = 'serif' | 'sans' | 'mono';

export interface TextPlaneOptions {
  text: string;
  width: number; // world width
  height?: number; // optional fixed world height
  canvasWidth?: number;
  canvasHeight?: number;
  fontSize?: number; // px on canvas
  fontFamily?: TextFontFamily;
  fontWeight?: string | number;
  italic?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number; // px
  maxLines?: number;
  paddingX?: number;
  paddingY?: number;
  shadowColor?: string;
  shadowBlur?: number;
  opacity?: number;
  depthWrite?: boolean;
}

function resolveFont(family: TextFontFamily): string {
  if (family === 'serif') return FONT_SERIF;
  if (family === 'mono') return FONT_MONO;
  return FONT_SANS;
}

function fillTextSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: 'left' | 'center' | 'right',
  letterSpacing: number
) {
  if (!letterSpacing) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + letterSpacing * Math.max(0, chars.length - 1);
  let cursorX = x;
  if (align === 'center') cursorX -= totalWidth / 2;
  else if (align === 'right') cursorX -= totalWidth;

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
}

export function drawTextCanvas(opts: TextPlaneOptions): {
  canvas: HTMLCanvasElement;
  aspect: number;
} {
  const cw = opts.canvasWidth ?? 1024;
  const fontSize = opts.fontSize ?? 72;
  const lineHeightPx = fontSize * (opts.lineHeight ?? 1.12);
  const padX = opts.paddingX ?? 24;
  const padY = opts.paddingY ?? 24;
  const align = opts.align ?? 'left';
  const family = resolveFont(opts.fontFamily ?? 'sans');
  const style = opts.italic ? 'italic ' : '';
  const weight = opts.fontWeight ?? 400;
  const fontStr = `${style}${weight} ${fontSize}px ${family}`;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  let lines = opts.text.split('\n');
  if (mctx) {
    mctx.font = fontStr;
    lines = wrapLines(mctx, opts.text, cw - padX * 2, opts.maxLines ?? 16);
  }

  const autoH = Math.max(96, Math.ceil(lines.length * lineHeightPx + padY * 2));
  const ch = opts.canvasHeight ?? autoH;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, aspect: cw / ch };

  ctx.clearRect(0, 0, cw, ch);
  ctx.font = fontStr;
  ctx.fillStyle = opts.color ?? '#111113';
  ctx.textBaseline = 'middle';

  if (opts.shadowColor) {
    ctx.shadowColor = opts.shadowColor;
    ctx.shadowBlur = opts.shadowBlur ?? 18;
  }

  const blockH = lines.length * lineHeightPx;
  const startY = ch / 2 - blockH / 2 + lineHeightPx / 2;
  const anchorX = align === 'center' ? cw / 2 : align === 'right' ? cw - padX : padX;

  lines.forEach((line, i) => {
    fillTextSpaced(ctx, line, anchorX, startY + i * lineHeightPx, align, opts.letterSpacing ?? 0);
  });

  return { canvas, aspect: cw / ch };
}

export function createTextTexture(opts: TextPlaneOptions): {
  texture: THREE.CanvasTexture;
  aspect: number;
} {
  const { canvas, aspect } = drawTextCanvas(opts);
  const texture = new THREE.CanvasTexture(canvas);
  configureCrispTexture(texture);
  return { texture, aspect };
}

export function createTextPlane(
  opts: TextPlaneOptions
): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const { texture, aspect } = createTextTexture(opts);
  const w = opts.width;
  const h = opts.height ?? w / aspect;
  const geom = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.userData.__textOpts = opts;
  return mesh;
}

/**
 * Re-renders a text plane's CanvasTexture after custom web fonts finish loading or theme swaps.
 */
export function updateTextPlane(
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>,
  patch: Partial<TextPlaneOptions>
) {
  const prevOpts = mesh.userData.__textOpts as TextPlaneOptions | undefined;
  if (!prevOpts) return;
  const nextOpts = { ...prevOpts, ...patch };
  mesh.userData.__textOpts = nextOpts;

  const { texture } = createTextTexture(nextOpts);
  const oldMap = mesh.material.map;
  mesh.material.map = texture;
  mesh.material.needsUpdate = true;
  oldMap?.dispose();
}

export interface PlaqueOptions {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  body?: string;
  tags?: string[];
  footerLeft?: string;
  footerRight?: string;
  accent?: string;
  bgColor?: string;
  borderColor?: string;
  inkColor?: string;
  mutedColor?: string;
  widthPx?: number;
  heightPx?: number;
  titleSize?: number;
  bodySize?: number;
  radius?: number;
  titleItalic?: boolean;
  align?: 'left' | 'center';
}

/**
 * Creates a crisp architectural Chawan-inspired plaque texture (eyebrow, display serif title,
 * hairline rules, body copy, and mono tag chips) ready to map onto any 3D monolith or panel.
 */
export function createPlaqueTexture(opts: PlaqueOptions): THREE.CanvasTexture {
  const w = opts.widthPx ?? 1024;
  const h = opts.heightPx ?? 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const bg = opts.bgColor ?? '#121318';
  const border = opts.borderColor ?? 'rgba(244,243,239,0.18)';
  const ink = opts.inkColor ?? '#F4F3EF';
  const muted = opts.mutedColor ?? 'rgba(244,243,239,0.62)';
  const accent = opts.accent ?? '#E6DCCB';
  const pad = Math.round(w * 0.068);
  const r = opts.radius ?? 28;
  const align = opts.align ?? 'left';

  ctx.clearRect(0, 0, w, h);

  // Base rounded card with subtle diagonal light wash
  drawRoundedRect(ctx, 2, 2, w - 4, h - 4, r);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, bg);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle top highlight sheen
  const sheen = ctx.createLinearGradient(0, 0, 0, h * 0.35);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  // Crisp hairline border
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Corner registration accent dot
  ctx.beginPath();
  ctx.arc(w - pad, pad * 0.85, 5, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  let y = pad;

  // Eyebrow (mono)
  if (opts.eyebrow) {
    ctx.font = `500 ${Math.round(w * 0.024)}px ${FONT_MONO}`;
    ctx.fillStyle = accent;
    ctx.textBaseline = 'top';
    fillTextSpaced(
      ctx,
      opts.eyebrow.toUpperCase(),
      align === 'center' ? w / 2 : pad,
      y,
      align,
      2.6
    );
    y += Math.round(w * 0.048);

    // Hairline rule under eyebrow
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
    y += Math.round(w * 0.036);
  }

  // Title (Cormorant Garamond display)
  const titleSize = opts.titleSize ?? Math.round(w * 0.078);
  ctx.font = `${opts.titleItalic ? 'italic ' : ''}500 ${titleSize}px ${FONT_SERIF}`;
  ctx.fillStyle = ink;
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  const titleLines = wrapLines(ctx, opts.title, w - pad * 2, 3);
  const titleAnchor = align === 'center' ? w / 2 : pad;
  titleLines.forEach((line) => {
    ctx.fillText(line, titleAnchor, y);
    y += titleSize * 1.04;
  });

  // Subtitle
  if (opts.subtitle) {
    y += 10;
    const subSize = Math.round(w * 0.031);
    ctx.font = `500 ${subSize}px ${FONT_SANS}`;
    ctx.fillStyle = muted;
    const subLines = wrapLines(ctx, opts.subtitle, w - pad * 2, 2);
    subLines.forEach((line) => {
      ctx.fillText(line, titleAnchor, y);
      y += subSize * 1.3;
    });
  }

  // Body text
  if (opts.body) {
    y += Math.round(w * 0.022);
    const bodySize = opts.bodySize ?? Math.round(w * 0.029);
    ctx.font = `400 ${bodySize}px ${FONT_SANS}`;
    ctx.fillStyle = muted;
    const bodyLines = wrapLines(ctx, opts.body, w - pad * 2, 8);
    bodyLines.forEach((line) => {
      ctx.fillText(line, titleAnchor, y);
      y += bodySize * 1.44;
    });
  }

  // Bottom tags row
  if (opts.tags && opts.tags.length > 0) {
    const tagFontSize = Math.round(w * 0.021);
    ctx.font = `500 ${tagFontSize}px ${FONT_MONO}`;
    const tagH = Math.round(tagFontSize * 2.0);
    const gap = 12;
    let tx = pad;
    let ty = h - pad - tagH - (opts.footerLeft || opts.footerRight ? 46 : 0);

    for (const tag of opts.tags.slice(0, 6)) {
      const tw = Math.ceil(ctx.measureText(tag).width) + 28;
      if (tx + tw > w - pad) {
        tx = pad;
        ty -= tagH + gap;
      }
      drawRoundedRect(ctx, tx, ty, tw, tagH, tagH / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = border;
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, tx + 14, ty + tagH / 2 + 1);
      tx += tw + gap;
    }
  }

  // Footer row
  if (opts.footerLeft || opts.footerRight) {
    const fy = h - pad - 4;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(pad, fy - 28);
    ctx.lineTo(w - pad, fy - 28);
    ctx.stroke();

    ctx.font = `500 ${Math.round(w * 0.021)}px ${FONT_MONO}`;
    ctx.textBaseline = 'bottom';
    if (opts.footerLeft) {
      ctx.textAlign = 'left';
      ctx.fillStyle = muted;
      ctx.fillText(opts.footerLeft.toUpperCase(), pad, fy);
    }
    if (opts.footerRight) {
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.fillText(opts.footerRight.toUpperCase(), w - pad, fy);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

export interface ButtonPillOptions {
  label: string;
  bgColor?: string;
  inkColor?: string;
  borderColor?: string;
  widthPx?: number;
  heightPx?: number;
}

export function createButtonTexture(opts: ButtonPillOptions): THREE.CanvasTexture {
  const w = opts.widthPx ?? 512;
  const h = opts.heightPx ?? 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  drawRoundedRect(ctx, 4, 4, w - 8, h - 8, (h - 8) / 2);
  ctx.fillStyle = opts.bgColor ?? '#111113';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = opts.borderColor ?? 'rgba(255,255,255,0.2)';
  ctx.stroke();

  ctx.font = `500 ${Math.round(h * 0.3)}px ${FONT_MONO}`;
  ctx.fillStyle = opts.inkColor ?? '#F4F3EF';
  ctx.textBaseline = 'middle';
  fillTextSpaced(ctx, opts.label.toUpperCase(), w / 2, h / 2 + 1, 'center', 2.2);

  const tex = new THREE.CanvasTexture(canvas);
  return configureCrispTexture(tex);
}

export function createMarqueeStripTexture(
  items: string[],
  opts?: { bg?: string; ink?: string; accent?: string }
): THREE.CanvasTexture {
  const w = 2048;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, w, h);
  if (opts?.bg) {
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, w, h);
  }

  const line = items.join('   ·   ') + '   ·   ';
  ctx.font = `italic 500 58px ${FONT_SERIF}`;
  ctx.fillStyle = opts?.ink ?? '#111113';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  let x = 24;
  while (x < w) {
    ctx.fillText(line, x, h / 2 + 2);
    x += ctx.measureText(line).width;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return configureCrispTexture(tex);
}

/**
 * Loads an image URL and renders a crisp cover-cropped CanvasTexture matching targetAspect
 * so portrait/landscape shots never stretch inside uniform 3D frames.
 */
export function loadCoverTexture(
  url: string,
  targetAspect: number,
  fallbackTitle: string,
  accentHex = '#E6DCCB'
): { texture: THREE.Texture; ready: Promise<void> } {
  // Immediate stylish fallback canvas texture
  const canvas = document.createElement('canvas');
  const cw = targetAspect >= 1 ? 1024 : Math.round(1024 * targetAspect);
  const ch = targetAspect >= 1 ? Math.round(1024 / targetAspect) : 1024;
  canvas.width = Math.max(256, cw);
  canvas.height = Math.max(256, ch);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#14151c');
    grad.addColorStop(1, '#232635');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.font = `italic 500 ${Math.round(Math.min(canvas.width, canvas.height) * 0.11)}px ${FONT_SERIF}`;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackTitle, canvas.width / 2, canvas.height / 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  configureCrispTexture(texture);

  const ready = new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!ctx) {
        resolve();
        return;
      }
      const imgAspect = img.naturalWidth / Math.max(img.naturalHeight, 1);
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > targetAspect) {
        sw = img.naturalHeight * targetAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / targetAspect;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      texture.needsUpdate = true;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  });

  return { texture, ready };
}

export function loadRawTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    sharedTextureLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

/**
 * Generates a lightweight procedural studio environment cubemap for crisp PBR reflections
 * on metallic monoliths, glass prisms, and stoneware spheres without any HDR download.
 */
export function createStudioEnvironmentMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x16171d);

  // Overhead softbox
  const topBox = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshBasicMaterial({ color: 0xfffaf0, side: THREE.DoubleSide })
  );
  topBox.position.set(0, 10, 0);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Warm key strip
  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 16),
    new THREE.MeshBasicMaterial({ color: 0xf0d8bc, side: THREE.DoubleSide })
  );
  warmStrip.position.set(12, 2, 6);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  // Cool rim strip
  const coolStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 14),
    new THREE.MeshBasicMaterial({ color: 0x7cb4ea, side: THREE.DoubleSide })
  );
  coolStrip.position.set(-12, 3, -5);
  coolStrip.lookAt(0, 0, 0);
  envScene.add(coolStrip);

  // Subtle floor bounce
  const bounce = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshBasicMaterial({ color: 0x2a2c36, side: THREE.DoubleSide })
  );
  bounce.position.set(0, -9, 0);
  bounce.rotation.x = -Math.PI / 2;
  envScene.add(bounce);

  const envRT = pmrem.fromScene(envScene, 0.04);

  // Cleanup temp geometries/materials
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();

  return envRT.texture;
}

export function disposeObjectTree(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        materials.add(m);
        for (const value of Object.values(m)) {
          if (value && value instanceof THREE.Texture) {
            textures.add(value);
          }
        }
      });
    }
  });

  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}
