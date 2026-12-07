import { useEffect, useRef } from 'react';
import { isTouchDevice, prefersReducedMotion } from '../../lib/hooks';

/**
 * Fixed background layers shared by every page:
 *  1. layered gradients + slowly drifting light orbs (CSS)
 *  2. a canvas of floating dots that drift, twinkle and part around the cursor
 *  3. a soft spotlight that follows the cursor (or the last touch on phones)
 *  4. a whisper of film grain for texture
 */
export function Atmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  // Spotlight
  useEffect(() => {
    const spot = spotRef.current;
    if (!spot) return;
    let raf = 0;
    let tx = window.innerWidth / 2;
    let ty = -200;
    let x = tx;
    let y = ty;
    const touch = isTouchDevice();
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      spot.style.setProperty('--sx', `${x}px`);
      spot.style.setProperty('--sy', `${y}px`);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener(touch ? 'pointerdown' : 'pointermove', move, { passive: true });
    return () => {
      window.removeEventListener(touch ? 'pointerdown' : 'pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Particle field
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = prefersReducedMotion();
    const touch = isTouchDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    let raf = 0;
    const mouse = { x: -9999, y: -9999 };

    type Dot = { x: number; y: number; vx: number; vy: number; r: number; a: number; t: number; hue: number };
    let dots: Dot[] = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(110, (w * h) / (touch ? 26000 : 17000)));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.04 - Math.random() * 0.1,
        r: Math.random() < 0.08 ? 1.6 + Math.random() * 1.2 : 0.5 + Math.random() * 0.9,
        a: 0.25 + Math.random() * 0.55,
        t: Math.random() * Math.PI * 2,
        hue: Math.random(),
      }));
      if (reduced) draw(0);
    };

    const colorFor = (hue: number, alpha: number) =>
      hue < 0.6 ? `rgba(190,205,240,${alpha})` : hue < 0.85 ? `rgba(110,165,255,${alpha})` : `rgba(160,140,255,${alpha})`;

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        if (!reduced) {
          d.x += d.vx;
          d.y += d.vy;
          const dx = d.x - mouse.x;
          const dy = d.y - mouse.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 140 * 140) {
            const f = (1 - Math.sqrt(dist2) / 140) * 0.9;
            d.x += (dx / (Math.sqrt(dist2) + 0.001)) * f;
            d.y += (dy / (Math.sqrt(dist2) + 0.001)) * f;
          }
          if (d.y < -10) {
            d.y = h + 10;
            d.x = Math.random() * w;
          }
          if (d.x < -10) d.x = w + 10;
          if (d.x > w + 10) d.x = -10;
        }
        const tw = 0.55 + 0.45 * Math.sin(time * 0.0012 + d.t);
        const alpha = d.a * tw;
        if (d.r > 1.5) {
          const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 5);
          g.addColorStop(0, colorFor(d.hue, alpha * 0.9));
          g.addColorStop(1, colorFor(d.hue, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = colorFor(d.hue, alpha);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      draw(time);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduced) raf = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <>
      <div className="atmosphere" aria-hidden="true">
        <div className="orb a" />
        <div className="orb b" />
        <div className="orb c" />
      </div>
      <canvas ref={canvasRef} className="particles" aria-hidden="true" />
      <div ref={spotRef} className="spotlight" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
