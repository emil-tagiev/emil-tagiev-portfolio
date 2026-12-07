import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../lib/hooks';
import { Icon } from '../ui/Icon';

type Mode = 'onoff' | 'smooth';

/**
 * Concept simulation of the line-following problem from Project 03.
 * "On/off" steering always turns hard left or right — the robot wobbles and
 * keeps re-correcting. "Proportional" steering turns only as much as the
 * error demands, so the path is smooth. This is an illustration of the idea,
 * not the code that ran on the EV3.
 */
export function LineFollower() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('onoff');
  const [running, setRunning] = useState(() => !prefersReducedMotion());
  const [corrections, setCorrections] = useState(0);
  const modeRef = useRef(mode);
  const runningRef = useRef(running);
  const resetRef = useRef<() => void>(() => {});
  modeRef.current = mode;
  runningRef.current = running;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0;
    let H = 0;
    let track: { x: number; y: number }[] = [];
    let raf = 0;
    let visible = false;
    const bot = { x: 0, y: 0, th: 0 };
    let trail: { x: number; y: number }[] = [];
    let lastSign = 0;
    let flips: number[] = [];
    let lastReport = 0;

    const build = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cx = W / 2;
      const cy = H / 2;
      const R = Math.min(W * 0.4, H * 0.75);
      track = Array.from({ length: 480 }, (_, i) => {
        const a = (i / 480) * Math.PI * 2;
        const wob = 1 + 0.12 * Math.sin(3 * a) + 0.05 * Math.cos(5 * a);
        return { x: cx + Math.cos(a) * R * wob, y: cy + Math.sin(a) * R * 0.52 * wob };
      });
      reset();
    };

    const reset = () => {
      const p = track[0];
      const q = track[3];
      bot.x = p.x;
      bot.y = p.y + 6;
      bot.th = Math.atan2(q.y - p.y, q.x - p.x);
      trail = [];
      flips = [];
      lastSign = 0;
      lastE = 0;
      w = 0;
      draw();
    };
    resetRef.current = reset;

    /** Signed distance from point to the track (positive = left of travel direction). */
    const signedDist = (x: number, y: number) => {
      let best = Infinity;
      let sign = 1;
      for (let i = 0; i < track.length; i++) {
        const a = track[i];
        const b = track[(i + 1) % track.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
        const px = a.x + dx * t;
        const py = a.y + dy * t;
        const d = Math.hypot(x - px, y - py);
        if (d < best) {
          best = d;
          sign = dx * (y - a.y) - dy * (x - a.x) > 0 ? 1 : -1;
        }
      }
      return best * sign;
    };

    // The controller reads the sensor ~12 times a second (like a robot's
    // control loop) and holds its steering command in between.
    const CONTROL_DT = 0.085;
    const SENSOR = 26; // light sensor distance ahead of the wheels, px
    const MAX_TURN = 3.2; // rad/s
    const KP = 0.3; // proportional gain
    let sinceControl = CONTROL_DT;
    let w = 0;
    let lastE = 0;
    const step = (dt: number, now: number) => {
      const v = Math.min(W, 700) * 0.2;
      sinceControl += dt;
      if (sinceControl >= CONTROL_DT) {
        sinceControl = 0;
        const sx = bot.x + Math.cos(bot.th) * SENSOR;
        const sy = bot.y + Math.sin(bot.th) * SENSOR;
        const e = signedDist(sx, sy);
        lastE = e;
        if (modeRef.current === 'onoff') {
          w = e > 0 ? -MAX_TURN : MAX_TURN;
        } else {
          w = Math.max(-MAX_TURN, Math.min(MAX_TURN, -e * KP));
        }
        const s = Math.abs(w) < 0.35 ? 0 : Math.sign(w);
        if (s !== 0 && s !== lastSign) {
          if (lastSign !== 0) flips.push(now);
          lastSign = s;
        }
      }
      bot.th += w * dt;
      bot.x += Math.cos(bot.th) * v * dt;
      bot.y += Math.sin(bot.th) * v * dt;
      if (Math.abs(lastE) > 60) reset();
      trail.push({ x: bot.x, y: bot.y });
      if (trail.length > 260) trail.shift();
      flips = flips.filter((t) => now - t < 2000);
      if (now - lastReport > 400) {
        lastReport = now;
        setCorrections(Math.round(flips.length / 2));

      }
    };

    const SENSOR_DRAW = 22;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      // track
      ctx.lineJoin = 'round';
      ctx.beginPath();
      track.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.strokeStyle = 'rgba(210,222,255,0.08)';
      ctx.lineWidth = 26;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(225,232,255,0.85)';
      ctx.lineWidth = 7;
      ctx.stroke();
      // trail
      for (let i = 1; i < trail.length; i++) {
        ctx.strokeStyle = `rgba(63,208,201,${(i / trail.length) * 0.9})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      // robot
      ctx.save();
      ctx.translate(bot.x, bot.y);
      ctx.rotate(bot.th);
      ctx.fillStyle = '#121a2c';
      ctx.strokeStyle = '#3fd0c9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-11, -9, 22, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9ff7f1';
      ctx.fillRect(-9, -11, 7, 3);
      ctx.fillRect(-9, 8, 7, 3);
      const g = ctx.createRadialGradient(SENSOR_DRAW, 0, 0, SENSOR_DRAW, 0, 12);
      g.addColorStop(0, 'rgba(160,255,245,0.95)');
      g.addColorStop(1, 'rgba(160,255,245,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(SENSOR_DRAW, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (runningRef.current) {
        // sub-steps keep the controller stable
        for (let k = 0; k < 4; k++) step(dt / 4, now);
      }
      draw();
      raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    io.observe(canvas);
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="lf">
      <div className="lf-bar">
        <div className="seg" role="radiogroup" aria-label="Steering strategy">
          {(
            [
              ['onoff', 'On/off steering'],
              ['smooth', 'Proportional steering'],
            ] as [Mode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              className={mode === m ? 'is-on' : undefined}
              onClick={() => {
                setMode(m);
                resetRef.current();
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="lf-actions">
          <button type="button" className="icon-btn" onClick={() => setRunning((r) => !r)} aria-label={running ? 'Pause simulation' : 'Play simulation'}>
            {running ? (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            ) : (
              <Icon name="play" size={16} />
            )}
          </button>
          <button type="button" className="icon-btn" onClick={() => resetRef.current()} aria-label="Restart simulation">
            <Icon name="loader" size={16} />
          </button>
        </div>
      </div>
      <canvas ref={canvasRef} className="lf-canvas" role="img" aria-label="Simulated robot following a line, leaving a trail that shows how much it wobbles." />
      <div className="lf-foot">
        <span>
          Direction changes: <b>{corrections}</b> per second
        </span>
        <span className="faint">Concept simulation, not the EV3 code</span>
      </div>
    </div>
  );
}
