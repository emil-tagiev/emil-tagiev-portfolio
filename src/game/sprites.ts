/**
 * Pre-rendered images for the canvas. Drawing a ready-made glow with
 * drawImage is far cheaper than canvas shadowBlur on every frame.
 */

const glowCache = new Map<string, HTMLCanvasElement>();

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mixes two hex colours; t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number, alpha = 1): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return alpha >= 1 ? `rgb(${r},${g},${bl})` : `rgba(${r},${g},${bl},${alpha})`;
}

export const rgba = (hex: string, a: number) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

/** A soft radial glow, cached per colour. Draw it with 'lighter' blending. */
export function glow(color: string): HTMLCanvasElement {
  const hit = glowCache.get(color);
  if (hit) return hit;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, rgba(color, 1));
  grad.addColorStop(0.22, rgba(color, 0.5));
  grad.addColorStop(0.5, rgba(color, 0.14));
  grad.addColorStop(1, rgba(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  glowCache.set(color, c);
  return c;
}

export interface StarLayer {
  tile: HTMLCanvasElement;
  size: number;
  parallax: number;
}

/** Three tiling star layers; nearer layers have fewer, brighter stars. */
export function makeStarLayers(dpr: number, rand: () => number): StarLayer[] {
  const specs = [
    { count: 110, parallax: 0.05, rMin: 0.35, rMax: 0.8, aMin: 0.25, aMax: 0.6 },
    { count: 55, parallax: 0.13, rMin: 0.5, rMax: 1.05, aMin: 0.35, aMax: 0.8 },
    { count: 22, parallax: 0.26, rMin: 0.8, rMax: 1.45, aMin: 0.55, aMax: 0.95 },
  ];
  const size = 512;
  const tints = ['#e9ebf3', '#e9ebf3', '#e9ebf3', '#a9c8ff', '#b9b0ff', '#8fe3f5'];
  return specs.map((s) => {
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(size * dpr);
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    for (let i = 0; i < s.count; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = s.rMin + rand() * (s.rMax - s.rMin);
      g.globalAlpha = s.aMin + rand() * (s.aMax - s.aMin);
      g.fillStyle = tints[Math.floor(rand() * tints.length)];
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    return { tile: c, size, parallax: s.parallax };
  });
}
