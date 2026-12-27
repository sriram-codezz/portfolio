import { useEffect, useRef } from 'react';

function parseRgb(value: string): { r: number; g: number; b: number; a: number } | null {
  const match = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i);
  if (!match) return null;
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] !== undefined ? Number(match[4]) : 1,
  };
}

function isDarkSurface(target: EventTarget | null): boolean {
  let el: HTMLElement | null =
    target instanceof HTMLElement
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;

  while (el) {
    const theme = el.getAttribute('data-theme');
    if (theme === 'dark') return true;
    if (theme === 'light') return false;

    const bg = parseRgb(window.getComputedStyle(el).backgroundColor);
    if (bg && bg.a >= 0.45) {
      const luminance = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
      return luminance < 0.45;
    }

    el = el.parentElement;
  }

  return false;
}

/**
 * Universal GPU-only click/tap ripple for both mouse (cursor) and touch/stylus users.
 * Uses pure DOM + Web Animations API so clicks never trigger React state re-renders.
 */
export function ClickRipple() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const spawnRipple = (e: PointerEvent) => {
      if (reducedMotion.matches) return;
      // Ignore secondary/right-clicks on mouse
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const x = e.clientX;
      const y = e.clientY;
      const dark = isDarkSurface(e.target);

      const strokeColor = dark ? 'rgba(244, 243, 239, 0.72)' : 'rgba(17, 17, 19, 0.58)';
      const outerStroke = dark ? 'rgba(210, 214, 224, 0.38)' : 'rgba(92, 92, 99, 0.34)';
      const dotColor = dark ? 'rgba(244, 243, 239, 0.92)' : 'rgba(17, 17, 19, 0.78)';

      const host = document.createElement('div');
      host.style.position = 'fixed';
      host.style.left = '0';
      host.style.top = '0';
      host.style.width = '0';
      host.style.height = '0';
      host.style.pointerEvents = 'none';
      host.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      host.style.willChange = 'transform';

      // Inner crisp editorial ring
      const innerRing = document.createElement('span');
      innerRing.style.cssText = `
        position:absolute;
        left:0;
        top:0;
        width:36px;
        height:36px;
        border-radius:9999px;
        border:1.5px solid ${strokeColor};
        box-sizing:border-box;
        transform:translate3d(-50%,-50%,0) scale(0.25);
        transform-origin:center;
        opacity:0.95;
        will-change:transform,opacity;
      `;

      // Outer subtle chrome echo ring
      const outerRing = document.createElement('span');
      outerRing.style.cssText = `
        position:absolute;
        left:0;
        top:0;
        width:60px;
        height:60px;
        border-radius:9999px;
        border:1px solid ${outerStroke};
        box-sizing:border-box;
        transform:translate3d(-50%,-50%,0) scale(0.18);
        transform-origin:center;
        opacity:0.8;
        will-change:transform,opacity;
      `;

      // Center micro-dot burst
      const dot = document.createElement('span');
      dot.style.cssText = `
        position:absolute;
        left:0;
        top:0;
        width:5px;
        height:5px;
        border-radius:9999px;
        background:${dotColor};
        transform:translate3d(-50%,-50%,0) scale(1);
        transform-origin:center;
        opacity:0.9;
        will-change:transform,opacity;
      `;

      host.appendChild(outerRing);
      host.appendChild(innerRing);
      host.appendChild(dot);
      layer.appendChild(host);

      const animations: Animation[] = [];

      animations.push(
        innerRing.animate(
          [
            { transform: 'translate3d(-50%,-50%,0) scale(0.22)', opacity: 0.95 },
            { transform: 'translate3d(-50%,-50%,0) scale(1.25)', opacity: 0 },
          ],
          { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        )
      );

      animations.push(
        outerRing.animate(
          [
            { transform: 'translate3d(-50%,-50%,0) scale(0.16)', opacity: 0.72 },
            { transform: 'translate3d(-50%,-50%,0) scale(1.38)', opacity: 0 },
          ],
          { duration: 640, delay: 45, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        )
      );

      animations.push(
        dot.animate(
          [
            { transform: 'translate3d(-50%,-50%,0) scale(1.1)', opacity: 0.95 },
            { transform: 'translate3d(-50%,-50%,0) scale(0.1)', opacity: 0 },
          ],
          { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        )
      );

      // Subtle 4 micro-particle burst for tactile polish
      const particleCount = 4;
      const baseAngle = Math.random() * (Math.PI * 0.5);
      for (let i = 0; i < particleCount; i++) {
        const angle = baseAngle + (i * Math.PI * 2) / particleCount;
        const dist = 16 + (i % 2) * 8;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist;

        const speck = document.createElement('span');
        speck.style.cssText = `
          position:absolute;
          left:0;
          top:0;
          width:2.5px;
          height:2.5px;
          border-radius:9999px;
          background:${dotColor};
          transform:translate3d(-50%,-50%,0) scale(1);
          opacity:0.75;
          will-change:transform,opacity;
        `;
        host.appendChild(speck);
        animations.push(
          speck.animate(
            [
              { transform: 'translate3d(-50%,-50%,0) translate3d(0,0,0) scale(1)', opacity: 0.78 },
              {
                transform: `translate3d(-50%,-50%,0) translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(0.2)`,
                opacity: 0,
              },
            ],
            { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
          )
        );
      }

      const lastAnim = animations[1]; // outerRing finishes last (685ms)
      let removed = false;
      const cleanup = () => {
        if (removed) return;
        removed = true;
        host.remove();
      };
      lastAnim.onfinish = cleanup;
      lastAnim.oncancel = cleanup;
      window.setTimeout(cleanup, 780);
    };

    window.addEventListener('pointerdown', spawnRipple, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', spawnRipple, { capture: true });
      layer.innerHTML = '';
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden"
    />
  );
}
