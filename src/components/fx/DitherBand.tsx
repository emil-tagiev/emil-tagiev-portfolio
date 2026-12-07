import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/hooks';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/**
 * The halftone "static" strip from the reference video: flowing noise,
 * ordered-dithered into a dot matrix. Rendered at low resolution on a
 * canvas and scaled up with crisp pixels; animates only while visible.
 */
const DEFAULT_TINT: [number, number, number] = [205, 215, 240];

export function DitherBand({ height = 56, tint = DEFAULT_TINT }: { height?: number; tint?: [number, number, number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tintKey = tint.join(',');

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const CELL = 3;
    let cols = 0;
    let rows = 0;
    let img: ImageData;
    let raf = 0;
    let visible = false;
    let last = 0;
    const reduced = prefersReducedMotion();

    const resize = () => {
      const w = canvas.clientWidth || 800;
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(height / CELL);
      canvas.width = cols;
      canvas.height = rows;
      img = ctx.createImageData(cols, rows);
      render(performance.now());
    };

    const field = (x: number, y: number, t: number) => {
      const a = Math.sin(x * 0.045 + t * 0.9 + Math.sin(y * 0.11 + t * 0.4) * 2.2);
      const b = Math.sin(y * 0.16 - t * 0.7 + Math.cos(x * 0.021 - t * 0.3) * 3.1);
      const c = Math.sin((x + y) * 0.028 + t * 0.5);
      return (a * 0.5 + b * 0.35 + c * 0.35) * 0.5 + 0.5;
    };

    const render = (now: number) => {
      const t = now * 0.00045;
      const d = img.data;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const v = field(x, y, t);
          const edge = Math.min(1, x / 40, (cols - x) / 40);
          const on = v * (0.65 + 0.35 * edge) > BAYER[(y & 3) * 4 + (x & 3)] + 0.12;
          const i = (y * cols + x) * 4;
          const bright = on ? 0.55 + v * 0.45 : 0;
          d[i] = tint[0] * bright;
          d[i + 1] = tint[1] * bright;
          d[i + 2] = tint[2] * bright;
          d[i + 3] = on ? 255 : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    const loop = (now: number) => {
      if (now - last > 55) {
        render(now);
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, tintKey]);

  return (
    <div className="dither" style={{ height }} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
